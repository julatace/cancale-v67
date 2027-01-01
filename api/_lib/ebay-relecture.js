// api/_lib/ebay-relecture.js
// ────────────────────────────────────────────────────────────────────────────
// RELIRE LES COMMANDES eBAY SANS AUCUN GESTE (20 octobre).
// Julien : « pour eBay ça doit se relire tout seul ou se rafraîchir à
// l'ouverture de l'app, mais je dois rien avoir à faire ».
//
// UNE lecture (la page 0 de l'API Fulfillment, exactement celle de la synchro
// complète `handleSync`), rangée de la MÊME façon (`fusionCommandesEbay` en
// comparer-et-échanger : une lecture ratée de la ligne n'écrit rien, une
// commande déjà rangée garde ce qu'on en savait). Deux appelants :
//   · `api/ebay.js` action `relire` (l'app, à l'ouverture et toutes les ~10 min
//     tant qu'elle est ouverte et visible) ;
//   · `api/ship-reminders.js` (le cron du matin, app fermée), AVANT de compter
//     les colis à poster : le rappel compte les ventes eBay de la nuit.
// Aucune règle d'argent ni de colis ici (`colisEbay`, `montantRecuEbay` ne
// bougent pas) : on ne fait que déclencher la lecture.
// « Pas su » (eBay ou la base qui ne répond pas) ⇒ rien n'est écrit, la
// dernière capture reste — jamais une liste vide à sa place.
// ────────────────────────────────────────────────────────────────────────────
import crypto from 'crypto';
import { accessToken, modifierDonnee, lireDonnee, lireComptes, comptesActifs, keysReady } from './ebay.js';
import { fusionPageCommandesEbay } from './ebay-synchronisation.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { commandesASuivre, suivisDeFulfillments, fusionSuivis } from './ebay-livraison.js';   // (11 nov.) chaque appel sortant a un délai
import { relireAchatsCompte } from './ebay-achats.js';   // (1er déc., tout-compter-2) ses ACHATS eBay rangés
import { appelTrading } from './ebay-crm.js';
import { lectureProjetee } from './ebay-alertes.js';
import { portee } from './ebay.js';
import { sbCle } from './cle.js';
import { retirerFreresEurope } from './ebay-europe.js';   // (9 déc., lot ebay-europe) une vente sur un site retire les autres copies
import { marcheDuCompte, MARCHE_DEFAUT } from './ebay-marches.js';
import { lireReglageVendeur } from './ebay.js';

const EBAY_API = 'https://api.ebay.com';
// ⚠️⚠️ (30 nov., lot ebay-complet-lecture) LA CAUSE DES VENTES eBAY INVISIBLES. La documentation de
// `getOrders` (Fulfillment API) : sans filtre, les commandes des 90 derniers jours, 50 par page par défaut
// (200 au plus), et « by default, orders are returned according to creation date (oldest to newest) ».
// VRM ne lisait QUE la page 0 (`limit=50`) : au-delà de 50 commandes en 90 jours, elle rendait les 50 PLUS
// ANCIENNES, et une vente du jour n'était jamais lue — ni Ventes, ni Aujourd'hui, ni « Vendu ! ».
// ⇒ 200 par page et les pages SUIVIES jusqu'au bout (au plus `PAGES_MAX` = 1 000 commandes), fusionnées dans
// l'ordre par la même règle que la synchro (`fusionPageCommandesEbay`).
export const URL_COMMANDES = `${EBAY_API}/sell/fulfillment/v1/order?limit=200`;
export const PAGES_MAX = 5;
// ── (22 déc., lot ebay-poli) NE PLUS TOUT RELIRE À CHAQUE PASSAGE ──────────────────────────────────────────
// La veille (chaque heure, et toutes les 15 min pour un compte pas « en direct ») relisait les 90 jours ENTIERS (jusqu'à
// 5 pages de 200) de chaque compte, à chaque passage : le quota d'eBay est commun à tout VRM. Maintenant, dans la veille
// seulement (`increment: true`) : une lecture COMPLÈTE au plus toutes les `PLEINE_MS` (rangée `pleineA` dans
// `ebay_connexion`), et entre deux, les seules commandes MODIFIÉES depuis la dernière lecture réussie (moins une marge),
// par le filtre documenté de `getOrders` (`lastmodifieddate:[début..]`). La fusion AJOUTE sans rien effacer (la même règle,
// `fusionPageCommandesEbay`) ; le total et « complet » restent ceux de la dernière lecture complète (une lecture partielle
// ne se présente jamais comme complète). État pas lu, jamais de lecture complète, ou trop vieille ⇒ lecture complète.
// L'app (ouverte) relit toujours tout. Tenu par scripts/audit-ebay-appels.cjs (I1-I5).
export const PLEINE_MS = 12 * 3600 * 1000;
export const RATTRAPAGE_MS = 3 * 24 * 3600 * 1000;   // (29 déc.) la fenêtre du rattrapage d'une lecture complète tronquée
export const MARGE_INCREMENT_MS = 30 * 60 * 1000;
export function depuisIncrement(etat, maintenant = Date.now()) {
  if (!etat || typeof etat !== 'object') return null;
  const pleine = Number(etat.pleineA), ok = Number(etat.okA);
  if (!(pleine > 0) || !(ok > 0) || etat.complet !== true) return null;
  if (maintenant - pleine > PLEINE_MS || maintenant - ok > PLEINE_MS || ok < pleine) return null;
  return new Date(ok - MARGE_INCREMENT_MS).toISOString();
}
export const urlCommandes = (depuis) => (depuis ? `${URL_COMMANDES}&filter=${encodeURIComponent(`lastmodifieddate:[${depuis}..]`)}` : URL_COMMANDES);

async function ebayJson(url, token) {
  try {
    const r = await fetchAvecDelai(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    const txt = await r.text();
    let j = null; try { j = JSON.parse(txt); } catch (_) {}
    return { status: r.status, ok: r.ok, data: j };
  } catch (e) { return { status: 0, ok: false, data: null }; }
}

// ── (30 nov., lot ebay-complet-lecture) L'ÉTAT DE LA CONNEXION, RANGÉ À CHAQUE LECTURE ──────────────
// Julien : « je sais même pas si j'ai fait des ventes ». Une connexion eBay refusée (`invalid_grant` : mot
// de passe changé, accès retiré) ou un droit manquant ne se voyait NULLE PART : le registre disait « relié »
// (le jeton de renouvellement existe toujours), l'app reculait en silence. ⇒ chaque lecture des commandes
// (app ouverte, cron du matin et du soir, veille de chaque heure) range `ebay_connexion{suffixe}` :
// { okA, essaiA, raison, statut, echecs, depuis, lues, total, complet } — des dates, des nombres et un mot,
// jamais un jeton ni un acheteur. La carte de l'app (src/ebay/santeConnexion.js) le lit en scalaires.
// Ne sont PAS rangées : une base injoignable (`store-unreachable`, `base`, `ecriture` : ce n'est pas eBay),
// et « aucun compte relié » (`not-connected` : le registre le dit ; une ligne créerait un eBay fantôme).
export const LIGNE_CONNEXION = 'ebay_connexion';
const RAISONS_NON_RANGEES = new Set(['store-unreachable', 'base', 'ecriture', 'not-connected']);
export function etatConnexionApres(avant, r, maintenant = Date.now()) {
  if (!r || RAISONS_NON_RANGEES.has(r.reason)) return undefined;
  const a = avant && typeof avant === 'object' ? avant : {};
  const ent = (v) => (Number.isInteger(v) ? v : null);
  const pleineAvant = Number(a.pleineA) > 0 ? Number(a.pleineA) : null;
  if (r.ok === true && r.increment) return { v: 1, okA: maintenant, essaiA: maintenant, raison: null, statut: 200, echecs: 0, depuis: null, lues: ent(a.lues), total: ent(a.total), complet: a.complet === true, pleineA: pleineAvant, incrementLues: ent(r.lues) };
  if (r.ok === true) return { v: 1, okA: maintenant, essaiA: maintenant, raison: null, statut: 200, echecs: 0, depuis: null, lues: ent(r.lues), total: ent(r.total), complet: r.complet === true, pleineA: r.complet === true ? maintenant : pleineAvant };
  return { v: 1, pleineA: pleineAvant, okA: Number(a.okA) > 0 ? Number(a.okA) : null, essaiA: maintenant, raison: String(r.reason || 'ebay').slice(0, 40), statut: ent(r.status),
    echecs: (Number.isInteger(a.echecs) ? a.echecs : 0) + 1, depuis: Number(a.depuis) > 0 && a.raison ? Number(a.depuis) : maintenant,
    lues: ent(a.lues), total: ent(a.total), complet: a.complet === true };
}
export async function rangerEtatConnexion(owner, suffixe, r, modifier = modifierDonnee) {
  try {
    if (etatConnexionApres(null, r) === undefined) return null;
    return await modifier(LIGNE_CONNEXION + (suffixe || ''), owner, (d) => etatConnexionApres(d, r));
  } catch (_) { return false; }
}

// Les PAGES de commandes, lues l'une après l'autre ; la pagination est validée par la même fusion que la
// synchro (`fusionPageCommandesEbay` refuse une page qui ne suit pas). Rend `{ ok, pages:[{offset,data}], status }` ;
// une page suivante ratée ARRÊTE la lecture (les pages lues sont rangées, `complet` faux : « au moins »).
export async function lirePagesCommandes(jeton, { json = ebayJson, pagesMax = PAGES_MAX, maintenant = Date.now(), depuis = null } = {}) {
  const base = urlCommandes(depuis);
  const pages = [];
  let prec = null, offset = 0, status = 0, tronque = false;
  const gen = 'essai-' + maintenant;
  for (let i = 0; i < pagesMax; i++) {
    const r = await json(offset ? `${base}&offset=${offset}` : base, jeton);
    if (!r.ok || !r.data || !Array.isArray(r.data.orders)) { if (i === 0) return { ok: false, status: r.status, pages }; break; }
    const f = fusionPageCommandesEbay(prec, r.data, offset, maintenant, gen);
    if (!f) { if (i === 0) return { ok: false, status: r.status, forme: true, pages }; break; }
    status = r.status;
    pages.push({ offset, data: r.data });
    prec = f;
    if (f.pagination.nextOffset == null) break;
    offset = f.pagination.nextOffset;
    if (i === pagesMax - 1) tronque = true;   // (29 déc.) il RESTE des pages : les plus récentes ne sont pas lues
  }
  return { ok: true, status, pages, tronque };
}
// Les pages lues, rejouées sur la ligne rangée (`d`), dans l'ordre. `null` si la 1re page est refusée.
export function fusionPages(d, pages, at, gen) {
  let f = null, prec = d;
  for (const p of pages) {
    const g = fusionPageCommandesEbay(prec, p.data, p.offset, at, gen);
    if (!g) break;
    f = g; prec = g;
  }
  return f;
}

// Les commandes d'UN compte eBay de CE vendeur. `token` facultatif (la route
// a déjà le sien). Rend `{ ok, range, reason?, status? }` : `range === true`
// seulement si la base a CONFIRMÉ l'écriture. L'état de la connexion est rangé à chaque fois.
export async function relireCommandesCompte({ owner, compte, token, increment = false }) {
  const suffixe = (compte && compte.suffixe) || '';
  let depuis = null;
  if (increment) { let e; try { e = await lireDonnee(LIGNE_CONNEXION + suffixe, owner); } catch (_) { e = undefined; } depuis = depuisIncrement(e); }
  const r = await relireCommandesCompteBrut({ owner, suffixe, token, compte, depuis });
  await rangerEtatConnexion(owner, suffixe, r);
  return r;
}
async function relireCommandesCompteBrut({ owner, suffixe, token, compte, depuis = null }) {
  let jeton = token;
  if (!jeton) {
    let at;
    try { at = await accessToken(owner, suffixe); } catch (_) { at = { ok: false, status: 502, reason: 'refresh-failed' }; }
    if (!at.ok) return { ok: false, range: false, reason: at.reason || 'jeton', status: at.status || 502 };
    jeton = at.token;
  }
  const lu = await lirePagesCommandes(jeton, { depuis });
  if (!lu.ok) {
    // 401 / 403 sur les commandes : eBay refuse CE jeton ou ce droit (`sell.fulfillment`) — le geste est de reconnecter.
    const reason = lu.forme ? 'forme' : lu.status === 0 ? 'ebay-injoignable' : (lu.status === 401 || lu.status === 403) ? 'refuse-ebay' : 'ebay';
    return { ok: false, range: false, reason, status: lu.status >= 400 ? lu.status : 502 };
  }
  const at2 = Date.now();
  const gen = crypto.randomUUID();
  const toutes = lu.pages.flatMap((p) => p.data.orders);
  let res = null;
  const r = await modifierDonnee('ebay_orders' + suffixe, owner, (d) => {
    const f = fusionPages(d, lu.pages, at2, gen);
    // Une lecture des seules commandes modifiées : les commandes AJOUTÉES, le total et « complet » de la dernière lecture complète.
    const g = f && depuis && d && typeof d === 'object' ? { ...f, total: d.total ?? null, complet: d.complet === true, pagination: d.pagination || f.pagination, increment: { at: at2, depuis, lues: f.lues } } : f;
    res = g;
    return g ? { ...g, status: lu.status } : undefined;
  });
  // (29 déc., revue eBay) PLUS DE 1 000 COMMANDES EN 90 JOURS : `getOrders` rend les plus ANCIENNES d'abord, la lecture
  // complète s'arrête à `PAGES_MAX` et la vente du jour n'y est pas. Alors une page de plus, des seules commandes MODIFIÉES
  // depuis `RATTRAPAGE_MS` (le filtre de la veille), AJOUTÉE sans rien effacer ; le total et « complet » restent ceux lus.
  if (r === true && !depuis && lu.tronque) {
    try {
      const d2 = new Date(at2 - RATTRAPAGE_MS).toISOString();
      const lu2 = await lirePagesCommandes(jeton, { depuis: d2, pagesMax: 1 });
      if (lu2.ok && lu2.pages.length) {
        const at3 = Date.now(), gen3 = crypto.randomUUID();
        const r2 = await modifierDonnee('ebay_orders' + suffixe, owner, (d) => {
          if (!d || typeof d !== 'object') return undefined;
          const f = fusionPages(d, lu2.pages, at3, gen3);
          return f ? { ...f, total: d.total ?? null, complet: d.complet === true, pagination: d.pagination || f.pagination, status: lu.status, rattrapage: { at: at3, depuis: d2, lues: f.lues } } : undefined;
        });
        if (r2 === true) { const vus = new Set(toutes.map((o) => o && o.orderId)); for (const p of lu2.pages) for (const o of p.data.orders) if (o && !vus.has(o.orderId)) toutes.push(o); }
      }
    } catch (_) { /* le rattrapage est un plus : la lecture complète est rangée */ }
  }
  // (28 nov., ebay-livraison) LES N° DE SUIVI des commandes parties, sans geste : après les commandes rangées.
  // Un échec ici ne change rien à la relecture (les commandes sont rangées) : il est seulement dit (`suivis`).
  let suivis = null;
  if (r === true) { try { suivis = await relireSuivisCompte({ owner, suffixe, token: jeton, orders: toutes }); } catch (_) { suivis = { ok: false, reason: 'erreur' }; } }
  if (r === true) { try { await relireMotifsAnnulation({ owner, suffixe, token: jeton, orders: res && res.orders }); } catch (_) { /* le motif reste « pas su » */ } }
  // (1er déc., tout-compter-2 — Julien : « comptabilise toutes les ventes, les achats ») SES ACHATS eBAY, rangés
  // (`ebay_achats{suffixe}`, api/_lib/ebay-achats.js) au plus toutes les 3 h par compte, sur LE MÊME jeton. Un échec ici
  // ne change rien aux commandes rangées : il est seulement dit (`achats`).
  let achats = null;
  if (r === true) { try { achats = await relireAchatsCompte({ owner, suffixe, token: jeton }, depsAchats()); } catch (_) { achats = { ok: false, reason: 'erreur' }; } }
  // (9 déc., lot ebay-europe) UNE VENTE SUR UN SITE (eBay.fr, .de, .it, .es) ⇒ les autres copies de la MÊME paire terminées
  // (api/_lib/ebay-europe.js : vente payée et pas annulée, l'ItemID de la commande dans une famille rangée à SA publication).
  let europe = null;
  if (r === true) { try { europe = await retirerFreresEurope({ owner, suffixe, token: jeton, orders: toutes, marche: marcheDuCompte(compte) || MARCHE_DEFAUT, lireDonnee, modifierDonnee, lireReglageVendeur, fetcher: (...a) => fetchAvecDelai(...a), apiOrigin: EBAY_API }); } catch (_) { europe = { faits: [], echecs: [], erreur: true }; } }
  return { ok: r === true, range: r === true, reason: r === true ? undefined : (r === null ? 'base' : 'ecriture'), status: r === true ? 200 : 503,
    ...(europe && (europe.faits.length || europe.echecs.length) ? { europe: { faits: europe.faits.length, echecs: europe.echecs.length } } : {}),
    ...(depuis ? { increment: true } : {}), lues: toutes.length, pages: lu.pages.length, total: res && Number.isInteger(res.total) ? res.total : null, complet: !!(res && res.complet), capturedAt: at2, ...(suivis ? { suivis } : {}), ...(achats ? { achats: { ok: achats.ok, range: achats.range, reason: achats.reason } } : {}) };
}

// ── (1er janv. 2027, v24) QUI A ANNULÉ, ET POURQUOI ─────────────────────────────
// `getOrders` rend toujours `cancelRequests` vide : le motif d'une annulation (Ventes annulées, src/ventesAnnulees.js) restait
// « pas su » pour toutes les commandes eBay. `getOrder` le remplit : au plus `MOTIFS_MAX` commandes par relecture, relues
// seulement quand leur état d'annulation a changé. Un échec ne change rien et n'est pas noté (réessayé au passage d'après).
export const MOTIFS_MAX = 4;
export function annulationsALire(orders) {
  const etat = (o) => String((o && o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase();
  return (Array.isArray(orders) ? orders : []).filter((o) => o && o.orderId && etat(o) && etat(o) !== 'NONE_REQUESTED' && o._annulationEtat !== etat(o))
    .sort((a, b) => (Date.parse(b.creationDate || '') || 0) - (Date.parse(a.creationDate || '') || 0)).slice(0, MOTIFS_MAX);
}
export async function relireMotifsAnnulation({ owner, suffixe = '', token, orders }) {
  const lus = new Map();
  for (const o of annulationsALire(orders)) {
    const r = await ebayJson(`${EBAY_API}/sell/fulfillment/v1/order/${encodeURIComponent(o.orderId)}`, token);
    const c = r.ok && r.data && r.data.orderId === o.orderId ? r.data.cancelStatus : null;
    if (c && Array.isArray(c.cancelRequests)) lus.set(o.orderId, c);
  }
  if (!lus.size) return { ok: true, lus: 0 };
  const w = await modifierDonnee('ebay_orders' + suffixe, owner, (d) => (!d || !Array.isArray(d.orders) ? undefined : { ...d, orders: d.orders.map((o) => {
    const c = o && lus.get(o.orderId);
    return c ? { ...o, cancelStatus: { ...o.cancelStatus, ...c }, _annulationEtat: String(c.cancelState || (o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase() } : o;
  }) }));
  return { ok: w === true, lus: lus.size };
}

// Les dépendances de la relecture des achats (exportées pour la route `achats`, qui range ce qu'elle lit).
export const depsAchats = () => ({ appel: appelTrading, modifierDonnee, lireProjection: lectureProjetee({ portee, cle: () => process.env.SUPABASE_SERVICE_KEY || '', sbCle }) });

// ── (28 nov., ebay-livraison) LE SUIVI AUTOMATIQUE ─────────────────────────────
// Julien : « n° de suivi lu chez eBay ⇒ En route puis Livrée, sans geste ». Pour les commandes PARTIES (au plus 6
// par relecture, les plus récentes, jamais relues une fois leur n° rangé — `commandesASuivre`), `getShippingFulfillments`
// (`GET /sell/fulfillment/v1/order/{id}/shipping_fulfillment`, LECTURE seule) ; les n° (scalaires, aucune adresse)
// sont rangés dans `ebay_suivis{suffixe}` en comparer-et-échanger. Une lecture ratée (eBay muet, forme inconnue)
// ne remplace rien ; la ligne illisible ⇒ rien n'est lu ni écrit (« pas su »).
export async function relireSuivisCompte({ owner, suffixe = '', token, orders, maintenant = Date.now() }) {
  const id = 'ebay_suivis' + suffixe;
  const d = await lireDonnee(id, owner);
  if (d === undefined) return { ok: false, reason: 'base', lus: 0 };
  const aLire = commandesASuivre(orders, (d && d.parCommande) || {}, maintenant);
  if (!aLire.length) return { ok: true, lus: 0 };
  const lus = [];
  for (const o of aLire) {
    const f = await ebayJson(`${EBAY_API}/sell/fulfillment/v1/order/${encodeURIComponent(o.orderId)}/shipping_fulfillment`, token);
    const s = f.ok ? suivisDeFulfillments(f.data) : null;
    if (s) lus.push({ orderId: String(o.orderId), suivis: s, n: Array.isArray(o.fulfillmentHrefs) ? o.fulfillmentHrefs.length : 0 });
  }
  if (!lus.length) return { ok: false, reason: 'ebay', lus: 0 };
  const w = await modifierDonnee(id, owner, (dd) => fusionSuivis(dd, lus, maintenant));
  return { ok: w === true, lus: lus.length, reason: w === true ? undefined : (w === null ? 'base' : 'ecriture') };
}

// Toutes les commandes eBay d'UN vendeur (ses comptes ACTIFS, chacun avec SON
// jeton), l'un après l'autre (quelques comptes au plus par vendeur). Un compte
// qui échoue n'empêche pas les autres. Rend `{ fait, comptes: [{suffixe, ok,
// reason}] }` — `fait:false` si le registre est illisible ou eBay pas
// configuré (rien n'a été tenté).
export async function relireCommandesVendeur(owner) {
  if (!keysReady()) return { fait: false, reason: 'no-key', comptes: [] };
  let reg;
  try { reg = await lireComptes(owner); } catch (_) { reg = undefined; }
  if (reg === undefined) return { fait: false, reason: 'registre', comptes: [] };
  const comptes = comptesActifs(reg);
  const out = [];
  for (const c of comptes) {
    let r;
    try { r = await relireCommandesCompte({ owner, compte: c }); } catch (_) { r = { ok: false, reason: 'erreur' }; }
    // Un principal sous-entendu sans jeton : aucun compte eBay relié — pas un échec.
    if (!r.ok && r.reason === 'not-connected') { out.push({ suffixe: c.suffixe || '', ok: null, reason: 'not-connected' }); continue; }
    out.push({ suffixe: c.suffixe || '', ok: r.ok === true, reason: r.reason });
  }
  return { fait: true, comptes: out };
}
