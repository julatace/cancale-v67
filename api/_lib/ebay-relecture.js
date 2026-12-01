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
import { commandesASuivre, suivisDeFulfillments, fusionSuivis, commandesALivrer, xmlGetOrdersLivraison, livraisonsDeGetOrders, fusionLivraisons } from './ebay-livraison.js';   // (11 nov.) chaque appel sortant a un délai
import { relireAchatsCompte } from './ebay-achats.js';   // (1er déc., tout-compter-2) ses ACHATS eBay rangés
import { appelTrading } from './ebay-crm.js';
import { lectureProjetee } from './ebay-alertes.js';
import { portee } from './ebay.js';
import { sbCle } from './cle.js';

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
  if (r.ok === true) return { v: 1, okA: maintenant, essaiA: maintenant, raison: null, statut: 200, echecs: 0, depuis: null, lues: ent(r.lues), total: ent(r.total), complet: r.complet === true };
  return { v: 1, okA: Number(a.okA) > 0 ? Number(a.okA) : null, essaiA: maintenant, raison: String(r.reason || 'ebay').slice(0, 40), statut: ent(r.status),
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
export async function lirePagesCommandes(jeton, { json = ebayJson, pagesMax = PAGES_MAX, maintenant = Date.now() } = {}) {
  const pages = [];
  let prec = null, offset = 0, status = 0;
  const gen = 'essai-' + maintenant;
  for (let i = 0; i < pagesMax; i++) {
    const r = await json(offset ? `${URL_COMMANDES}&offset=${offset}` : URL_COMMANDES, jeton);
    if (!r.ok || !r.data || !Array.isArray(r.data.orders)) { if (i === 0) return { ok: false, status: r.status, pages }; break; }
    const f = fusionPageCommandesEbay(prec, r.data, offset, maintenant, gen);
    if (!f) { if (i === 0) return { ok: false, status: r.status, forme: true, pages }; break; }
    status = r.status;
    pages.push({ offset, data: r.data });
    prec = f;
    if (f.pagination.nextOffset == null) break;
    offset = f.pagination.nextOffset;
  }
  return { ok: true, status, pages };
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
export async function relireCommandesCompte({ owner, compte, token }) {
  const suffixe = (compte && compte.suffixe) || '';
  const r = await relireCommandesCompteBrut({ owner, suffixe, token });
  await rangerEtatConnexion(owner, suffixe, r);
  return r;
}
async function relireCommandesCompteBrut({ owner, suffixe, token }) {
  let jeton = token;
  if (!jeton) {
    let at;
    try { at = await accessToken(owner, suffixe); } catch (_) { at = { ok: false, status: 502, reason: 'refresh-failed' }; }
    if (!at.ok) return { ok: false, range: false, reason: at.reason || 'jeton', status: at.status || 502 };
    jeton = at.token;
  }
  const lu = await lirePagesCommandes(jeton);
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
    res = f;
    return f ? { ...f, status: lu.status } : undefined;
  });
  // (28 nov., ebay-livraison) LES N° DE SUIVI des commandes parties, sans geste : après les commandes rangées.
  // Un échec ici ne change rien à la relecture (les commandes sont rangées) : il est seulement dit (`suivis`).
  let suivis = null;
  if (r === true) { try { suivis = await relireSuivisCompte({ owner, suffixe, token: jeton, orders: toutes }); } catch (_) { suivis = { ok: false, reason: 'erreur' }; } }
  // (1er déc., tout-compter-2 — Julien : « comptabilise toutes les ventes, les achats ») SES ACHATS eBAY, rangés
  // (`ebay_achats{suffixe}`, api/_lib/ebay-achats.js) au plus toutes les 3 h par compte, sur LE MÊME jeton. Un échec ici
  // ne change rien aux commandes rangées : il est seulement dit (`achats`).
  let achats = null;
  if (r === true) { try { achats = await relireAchatsCompte({ owner, suffixe, token: jeton }, depsAchats()); } catch (_) { achats = { ok: false, reason: 'erreur' }; } }
  return { ok: r === true, range: r === true, reason: r === true ? undefined : (r === null ? 'base' : 'ecriture'), status: r === true ? 200 : 503,
    lues: toutes.length, pages: lu.pages.length, total: res && Number.isInteger(res.total) ? res.total : null, complet: !!(res && res.complet), capturedAt: at2, ...(suivis ? { suivis } : {}), ...(achats ? { achats: { ok: achats.ok, range: achats.range, reason: achats.reason } } : {}) };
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
  const deja = (d && d.parCommande) || {};
  const aLire = commandesASuivre(orders, deja, maintenant);
  const lus = [];
  for (const o of aLire) {
    const f = await ebayJson(`${EBAY_API}/sell/fulfillment/v1/order/${encodeURIComponent(o.orderId)}/shipping_fulfillment`, token);
    const s = f.ok ? suivisDeFulfillments(f.data) : null;
    if (s) lus.push({ orderId: String(o.orderId), suivis: s, n: Array.isArray(o.fulfillmentHrefs) ? o.fulfillmentHrefs.length : 0 });
  }
  // (1er déc., ebay-envoi) « LIVRÉE » DITE PAR eBAY : un `GetOrders` (Trading, LECTURE, par n° de commande, au plus
  // 20, chacune au plus une fois par heure tant qu'elle n'est pas livrée) ⇒ `ActualDeliveryTime` (api/_lib/ebay-livraison.js).
  // eBay muet ou réponse illisible ⇒ rien n'est écrit pour la livraison (« pas su »).
  const aLivrer = commandesALivrer(orders, deja, maintenant);
  let livs = null;
  if (aLivrer.length) livs = await ebayLivraisons(aLivrer.map((o) => String(o.orderId)), token);
  if (!lus.length && !livs) return aLire.length || aLivrer.length ? { ok: false, reason: 'ebay', lus: 0 } : { ok: true, lus: 0 };
  const w = await modifierDonnee(id, owner, (dd) => {
    const a = lus.length ? fusionSuivis(dd, lus, maintenant) : undefined;
    const b = livs ? fusionLivraisons(a || dd, livs, aLivrer.map((o) => String(o.orderId)), maintenant) : undefined;
    return b || a;
  });
  return { ok: w === true, lus: lus.length, livraisons: livs ? Object.values(livs).filter((x) => x && x.livreLe).length : null, reason: w === true ? undefined : (w === null ? 'base' : 'ecriture') };
}
// Le seul appel Trading de la relecture : `GetOrders` en lecture. Rend la carte des livraisons, ou null.
async function ebayLivraisons(ids, token) {
  try {
    const r = await fetchAvecDelai(`${EBAY_API}/ws/api.dll`, { method: 'POST', headers: { 'X-EBAY-API-CALL-NAME': 'GetOrders', 'X-EBAY-API-SITEID': '71', 'X-EBAY-API-COMPATIBILITY-LEVEL': '1149', 'X-EBAY-API-IAF-TOKEN': token, 'Content-Type': 'text/xml' }, body: xmlGetOrdersLivraison(ids) });
    if (!r.ok) return null;
    return livraisonsDeGetOrders(await r.text());
  } catch (_) { return null; }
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
