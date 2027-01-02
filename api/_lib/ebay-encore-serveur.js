// ════════════════════════════════════════════════════════════════════════════
//  VENDU AILLEURS, ENCORE EN VENTE SUR eBAY — LE CONTRÔLE DU SERVEUR, APP FERMÉE
//  (11 déc. 2026, lot ebay-vendue-ailleurs-serveur — décision de Julien : « oui au contrôle côté serveur, app fermée »)
//  Récit : docs/passation/2026-12-11-ebay-apres-vente.md (§ « Côté serveur »).
//
//  Le contrôle de Ma journée (« Vendues ailleurs, encore sur eBay », src/ebay/apresVente.js `encoreSurEbay`) ne tournait
//  qu'app OUVERTE. Ici, CHAQUE HEURE (`api/ship-reminders.js?moment=ebayauto`, le passage GitHub déjà en place — aucune
//  13e fonction), pour chaque vendeur qui a un eBay relié :
//    1. la liste publiée par l'app (`main.vrm_retirer_partout`, PROJETÉE : vente PROUVÉE ailleurs, IDENTITÉ seulement —
//       l'itemId de CETTE annonce ; jamais un titre) ; sans annonce eBay dedans ⇒ rien n'est lu chez eBay ; liste de plus
//       de 48 h (la règle de l'extension, `RP_AGE_MAX_MS`) ⇒ rien d'automatique, noté ;
//    2. une lecture COMPLÈTE et FRAÎCHE des annonces en ligne de CHAQUE compte, faite ICI avec SON jeton sur SON marché
//       (GetMyeBaySelling, ActiveList, toutes les pages, `PAGES_MAX` au plus) — une page ratée ⇒ lecture incomplète
//       (« une absence n'y prouve rien ») ; un compte pas lu ⇒ « à vérifier », jamais « retiré » ;
//    3. LA RÈGLE DE L'APP, recopiée par script (api/_lib/ebay-encore-regle.js, jamais à la main, §5) ;
//    4. un écart PROUVÉ (achetable, quantité ≥ 1) ⇒ la règle du 9 déc. (api/_lib/ebay-pause.js `retirerOuPauser`) si SON
//       réglage `vrm_ebay_retrait_auto` est LU allumé : EN PAUSE (quantité 0) si « en rupture de stock » est LU activé,
//       sinon terminée — après une relecture GetItem : encore Active, SON SKU traduit (013) = le N° de la liste, une seule
//       quantité, pas de variantes ; sinon RIEN d'automatique (la raison au journal). « Pas sûr » (`pasSurs`,
//       `aVerifier`) ⇒ jamais un geste ;
//    5. UNE notification par article (par annonce), jamais deux : le mémo est écrit en comparer-et-échanger AVANT l'envoi
//       (écriture ratée ⇒ rien ne part) ; elle dit le N°, l'article, où il est vendu et ce qui a été fait, et ouvre la liste
//       (Ma journée, `cible=ebayencore`) ;
//    6. LE JOURNAL (`ebay_encore_controle`, ligne du serveur) : le dernier passage (nombres, raisons) — une lecture ratée
//       y est dite, rien d'autre n'est fait.
//  CHARGE BORNÉE (milliers de vendeurs) : l'ordre tourne à chaque passage (`ordreDuJour`), un budget de temps, un budget
//  d'appels eBay par passage et par vendeur, au plus `GESTES_VENDEUR` retraits par vendeur, lectures projetées (§4.4).
//  §2.8 : aucun champ de livraison, aucune étiquette. Toutes les lectures et écritures passent par `deps` (le banc sert un
//  faux eBay et une fausse base : scripts/audit-ebay-vendue-ailleurs-serveur.cjs EXÉCUTE ce passage, loi 10).
// ════════════════════════════════════════════════════════════════════════════
import { encoreSurEbay } from './ebay-encore-regle.js';
import { journalEbayParId } from './retrait-guide.js';
import { retraitEbayAllume, retirerOuPauser } from './ebay-pause.js';
import { lireQuantite } from './ebay-variations.js';
import { numDeSku } from './double-vente.js';
import { numeroExterne, cleNum } from './numerotation.js';
import { marcheDuCompte } from './ebay-marches.js';
import { clientEbay } from './ebay-automatismes.js';
import { avecAppelsEbay } from './ebay-appels.js';   // (22 déc., ebay-poli) chaque vendeur, SON compteur d'appels eBay
import { vendeursAvecEbay } from './ebay-veille.js';
import { ordreDuJour, creneauPassage } from './cron-lots.js';
import { texteEbayEncore } from './notif-apercus.js';
import { DESTINATIONS } from './lien-notif.js';
import { lireVentesVinted, joindreListe } from './vente-vinted-ebay.js';   // (31 déc., v19-ebay) les ventes Vinted captées, lues par le serveur : VRM n'a plus besoin d'être ouvert

export const ID_ENCORE = 'ebay_encore_controle';
export const LISTE_AGE_MAX_MS = 48 * 3600000;        // la règle de l'extension (`RP_AGE_MAX_MS`, src/retirerPartout.js)
export const PAGES_MAX = 10;                          // 2 000 annonces en ligne par compte au plus ; au-delà : incomplète
export const APPELS_VENDEUR_MAX = 40;
export const APPELS_PASSAGE_MAX = 800;
export const GESTES_VENDEUR = 5;
export const TEMPS_VENDEUR_MS = 20000;              // un vendeur ne commence plus d'appel eBay après 20 s
export const POUSSEES_MAX = 5;
export const DITS_GARDE_MS = 30 * 24 * 3600000;
const ID_EBAY = /^\d{9,19}$/;
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };
const sansVariations = (xml) => String(xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
const refDe = (c) => (c && !c.principal && !c.implicite && c.cle ? String(c.cle) : 'principal');
const json = (t) => { if (t === undefined) return undefined; if (!t) return null; try { return JSON.parse(t); } catch (_) { return null; } };

// ── CE QU'eBAY REND (pur) ────────────────────────────────────────────────────
// Les annonces d'une page d'ActiveList : { itemId, qty (QuantityAvailable, texte tel que lu), sku, variantes } ;
// `pages` : TotalNumberOfPages (Infinity = page pleine sans pagination dite : pas su) ; null = conteneur illisible.
export function pageActives(xml) {
  const c = /<ActiveList>([\s\S]*?)<\/ActiveList>/.exec(String(xml || ''));
  if (!c) return /<Ack>(Success|Warning)<\/Ack>/i.test(String(xml || '')) ? { items: [], pages: 1 } : null;   // aucune annonce en ligne
  const items = []; const re = /<Item>([\s\S]*?)<\/Item>/g; let m;
  while ((m = re.exec(c[1]))) {
    const x = sansVariations(m[1]);
    const itemId = balise(x, 'ItemID');
    if (!ID_EBAY.test(itemId)) continue;
    items.push({ itemId, qty: balise(x, 'QuantityAvailable'), sku: balise(x, 'SKU'), ...(/<Variations>/.test(m[1]) ? { variantes: true } : {}) });
  }
  const n = Number((/<TotalNumberOfPages>(\d+)<\/TotalNumberOfPages>/.exec(c[1]) || [])[1]);
  return { items, pages: Number.isFinite(n) && n > 0 ? n : items.length >= 200 ? Infinity : 1 };
}

// La lecture COMPLÈTE d'un compte : { items, complet } ; `items` undefined ⇒ pas lu (page 1 ratée, jeton, marché).
export async function lireActivesCompte(client, { pagesMax = PAGES_MAX, appel = () => true } = {}) {
  const items = []; let pages = 1;
  for (let p = 1; p <= pages; p++) {
    if (p > pagesMax || !appel()) return p === 1 ? { items: undefined } : { items, complet: false };
    const r = await client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
    const lu = r && r.ok ? pageActives(r.xml) : null;
    if (!lu || lu.pages === Infinity) return p === 1 && !lu ? { items: undefined } : { items, complet: false };
    pages = lu.pages;
    items.push(...lu.items);
  }
  return { items, complet: true };
}

// Le mémo des notifications : un article (itemId) n'est dit qu'une fois. Rend les écarts à dire (pur).
export function aDire(ecarts, dits, maintenant = Date.now()) {
  const d = dits && typeof dits === 'object' ? dits : {};
  return (ecarts || []).filter((e) => e && ID_EBAY.test(String(e.itemId)) && !(Number(d[e.itemId]) > maintenant - DITS_GARDE_MS));
}

// ── UN RETRAIT, AVEC LES GARDES DU 9 DÉC. ────────────────────────────────────
// Rend { fait: 'pause'|'fin', rupture, quantiteAvant } · { raison } (rien n'est parti, ou eBay n'a pas confirmé).
export async function retirerEcart(client, e, { mk, appel = () => true }) {
  if (!appel()) return { raison: 'budget' };
  const g = await client.trading('GetItem', `<ItemID>${e.itemId}</ItemID>`);
  if (!g || g.status === 0 || !g.ok) return { raison: 'relecture' };
  const x = sansVariations(g.xml);
  if (balise(x, 'ListingStatus') !== 'Active') return { raison: 'deja-finie' };
  if (/<Variations>/.test(g.xml)) return { raison: 'variantes' };
  const n = cleNum(e.num), sans = !n && /^\d{4,15}$/.test(String(e.parLien || ''));   // (1er janv. 2027) sans N° : l'identité est l'annonce eBay elle-même, reliée à l'annonce Vinted vendue
  const debut = Date.parse(balise(x, 'StartTime') || '');
  if (e.venteLe && !(debut < Date.parse(e.venteLe))) return { raison: 'mise-en-ligne-apres' };   // (31 déc.) remise en ligne après la vente : pas la même mise en vente
  const lu = numeroExterne(numDeSku(balise(x, 'SKU')), e.itemId, 'ebayAnnonces', Number.isFinite(debut) ? debut : null, mk || null);
  if (sans ? !!lu : (!n || !lu || lu !== n)) return { raison: 'sku-different' };            // identité : SON SKU = le N° de la liste, sinon rien
  const q = lireQuantite(g.xml);
  if (q.dispo == null) return { raison: 'quantite-pas-lue' };
  if (q.dispo === 0) return { raison: 'deja-zero' };
  if (q.dispo > 1) return { raison: 'plusieurs-exemplaires' };             // un lot : − 1 se décide à la vente (e-mail), pas ici
  if (!appel() || !appel() || !appel()) return { raison: 'budget' };       // préférences, écriture (+ GetItem déjà lu)
  const r = await retirerOuPauser((nom, inner) => client.trading(nom, inner, nom !== 'GetUserPreferences' && nom !== 'GetItem'), e.itemId, { xmlItem: g.xml });
  if (r.incertain) return { raison: 'incertain' };
  if (!r.ok) return { raison: 'refus', message: String(r.err || '').slice(0, 160) };
  if (r.deja) return { raison: 'deja-zero' };
  return { fait: r.mode, rupture: r.rupture, quantiteAvant: r.quantiteAvant };
}

// ── UN VENDEUR ───────────────────────────────────────────────────────────────
// deps : { lireReglageVendeur(cle, owner), lireComptes(owner), comptesActifs(reg), accessToken(owner, suffixe),
//          lireProjection(owner, chemin), lireDonnee(id, owner), modifierDonnee(id, owner, fn), pousser(owner, notif),
//          fetcher, maintenant, appel() → bool (le budget du passage) }
export async function controleVendeur(owner, deps) {
  const maintenant = Number(deps.maintenant) || Date.now();
  let appels = 0;
  const horloge = deps.horloge || (() => Date.now());
  const finA = Number(deps.finA) || (horloge() + TEMPS_VENDEUR_MS);
  const appel = () => (appels < APPELS_VENDEUR_MAX && horloge() < finA && (deps.appel ? deps.appel() : true) ? (appels++, true) : false);
  const b = { owner, lu: 0, comptes: 0, ecarts: 0, aVerifier: 0, pasSurs: 0, retires: 0, poussees: 0, raisons: {}, appels: 0 };
  const raison = (r) => { b.raisons[r] = (b.raisons[r] || 0) + 1; };
  const brut = await deps.lireReglageVendeur('vrm_retirer_partout', owner);
  if (brut === undefined) return { ...b, raison: 'liste-pas-su' };           // rien lu : rien fait, rien écrit
  // (31 déc., v19-ebay) LES VENTES VINTED CAPTÉES par l'extension, jugées ici par identité : la liste de l'app ne vit que VRM ouvert.
  // `vues` : les ventes déjà jugées (mémo) ⇒ aucune lecture lourde quand rien n'est nouveau. Pas su ⇒ la liste de l'app seule.
  const memo0 = await deps.lireDonnee(ID_ENCORE, owner);
  const numTot = await deps.lireReglageVendeur('vrm_numerotation', owner);
  const vuesAvant = memo0 && memo0.ventesVues && typeof memo0.ventesVues === 'object' ? memo0.ventesVues : {};
  let vv = null;
  if (memo0 !== undefined && numTot !== undefined) { try { vv = await lireVentesVinted(owner, { lireProjection: deps.lireProjection, mk: json(numTot), vues: vuesAvant, maintenant }); } catch (_) { vv = undefined; } }
  if (vv === undefined) raison('ventes-vinted-pas-su');
  // `nouvelles` (toutes les 15 min, et à la capture d'une vente) : seulement une vente Vinted pas encore jugée qui touche eBay — sinon aucun appel.
  if (deps.nouvelles && !(vv && vv.plan && (vv.plan.items.length || vv.plan.pasSurs.length))) {
    if (vv && vv.tx.length) await deps.modifierDonnee(ID_ENCORE, owner, (d) => ({ ...(d || {}), ventesVues: { ...((d && d.ventesVues) || {}), ...Object.fromEntries(vv.tx.map((t) => [t, maintenant])) } }));
    return { ...b, raison: 'rien' };
  }
  const listeApp = json(brut), frais0 = listeApp && maintenant - Number(listeApp.at) <= LISTE_AGE_MAX_MS && maintenant - Number(listeApp.at) >= -120000;
  const liste = vv && vv.plan ? joindreListe(frais0 ? listeApp : null, vv.plan, { depuisMs: vv.depuisMs, maintenant }) || listeApp : listeApp;
  const parIdListe = new Map([...((liste && liste.items) || []), ...((liste && liste.pasSurs) || [])].filter((e) => e && e.site === 'ebay').map((e) => [String(e.id), e]));
  const surEbay = (l) => Array.isArray(l) && l.some((e) => e && e.site === 'ebay' && ID_EBAY.test(String(e.id)));
  // Une vente jugée n'est plus relue (7 jours) ; celle dont l'annonce n'est pas réglée (eBay muet, refus) l'est à nouveau l'heure suivante.
  const ventesVues = (txs) => { const g = {}; for (const [k, at] of Object.entries(vuesAvant)) if (Number(at) > maintenant - 7 * 24 * 3600000) g[k] = Number(at); for (const t of txs || []) g[t] = maintenant; return g; };
  if (!liste || !(surEbay(liste.items) || surEbay(liste.pasSurs))) {
    if (vv && vv.tx.length) await deps.modifierDonnee(ID_ENCORE, owner, (d) => ({ ...(d || {}), ventesVues: ventesVues(vv.tx) }));
    return { ...b, raison: 'rien' };
  }
  const noter = (dernier, dits = null, plus = null) => deps.modifierDonnee(ID_ENCORE, owner, (d) => {
    const avant = d && d.dits && typeof d.dits === 'object' ? d.dits : {};
    const garde = {};
    for (const [k, at] of Object.entries(avant)) if (Number(at) > maintenant - DITS_GARDE_MS) garde[k] = Number(at);
    for (const k of dits || []) garde[k] = maintenant;
    return { ...(d || {}), dits: garde, dernier, ...(plus || {}) };
  });
  const age = maintenant - Number(liste.at);
  if (!(age <= LISTE_AGE_MAX_MS && age >= -120000)) { await noter({ at: maintenant, raison: 'liste-ancienne' }); return { ...b, raison: 'liste-ancienne' }; }
  const num = numTot;
  const [reglage, reg, jr] = await Promise.all([deps.lireReglageVendeur('vrm_ebay_retrait_auto', owner),
    deps.lireComptes(owner), deps.lireProjection(owner, 'app_data?id=like.ebay_retraits_auto*&select=id,items:data->items')]);
  if (reg === undefined || jr === undefined) { await noter({ at: maintenant, raison: reg === undefined ? 'comptes-pas-su' : 'journal-pas-su' }); return { ...b, raison: 'lecture' }; }
  const mk = json(num);
  const allume = retraitEbayAllume(reglage);
  // Les lectures, faites ICI : chaque compte actif, avec SON jeton, sur SON marché.
  const lectures = [], clients = new Map(), coupes = new Set();
  for (const c of deps.comptesActifs(reg) || []) {
    const ref = refDe(c), suffixe = String((c && c.suffixe) || '');
    b.comptes++;
    const marche = marcheDuCompte(c);
    const at = marche && !c.siteInconnu ? await deps.accessToken(owner, suffixe) : null;
    if (!at || !at.ok) {
      if (c.implicite && at && at.reason === 'not-connected') { b.comptes--; continue; }   // pas de principal relié : rien à lire
      if (at && /^(reconnecter|not-connected|refuse-ebay)$/.test(String(at.reason || ''))) coupes.add(ref);   // eBay a fermé la porte : attendre n'y changera rien
      lectures.push({ compte: ref, items: undefined }); raison('compte-pas-lu'); continue;
    }
    const client = clientEbay({ fetcher: deps.fetcher, token: at.token, marche });
    const l = await lireActivesCompte(client, { appel });
    if (l.items === undefined) raison('compte-pas-lu'); else { b.lu++; if (!l.complet) raison('lecture-incomplete'); }
    lectures.push({ compte: ref, items: l.items, at: maintenant, complet: l.complet === true });
    clients.set(ref, { client, suffixe });
  }
  const journal = journalEbayParId(jr.flatMap((x) => (Array.isArray(x && x.items) ? x.items : [])));
  const r = encoreSurEbay({ liste, lectures, journal, maintenant });
  if (!r) { await noter({ at: maintenant, raison: 'regle-pas-su' }); return { ...b, raison: 'regle-pas-su' }; }
  b.ecarts = r.ecarts.length; b.aVerifier = r.aVerifier.length; b.pasSurs = r.pasSurs.length;
  for (const v of r.aVerifier) raison(v.raison);
  // Les écarts PROUVÉS : la règle du 9 déc., seulement réglage LU allumé et numérotation LUE.
  const faits = new Map();
  let gestes = 0;
  for (const e of r.ecarts) {
    if (allume !== true) { raison(allume === false ? 'eteint' : 'reglage-pas-su'); continue; }
    if (mk === undefined) { raison('numerotation-pas-sue'); continue; }
    if (gestes >= GESTES_VENDEUR) { raison('plafond'); continue; }
    const k = clients.get(e.compte);
    if (!k) { raison('compte-pas-lu'); continue; }
    gestes++;
    const x = await retirerEcart(k.client, { ...e, venteLe: (parIdListe.get(e.itemId) || {}).venteLe, parLien: (parIdListe.get(e.itemId) || {}).parLien }, { mk, appel });
    if (!x.fait) { raison(x.raison); continue; }
    if (x.fait === 'fin') await deps.modifierDonnee('ebay_listings' + k.suffixe, owner, (d) => (!d || !Array.isArray(d.items) || !d.items.some((y) => y && String(y.itemId) === e.itemId)) ? undefined : { ...d, items: d.items.filter((y) => !(y && String(y.itemId) === e.itemId)) });
    const entree = { itemId: e.itemId, sku: cleNum(e.num) ? 'VRM-' + cleNum(e.num) : '', titre: String(e.titre || '').slice(0, 140), at: maintenant, ou: String(e.venduSur || ''), par: 'serveur-controle', mode: x.fait, rupture: x.rupture,
      ...(x.fait === 'pause' ? { quantiteAvant: x.quantiteAvant } : {}) };
    await deps.modifierDonnee('ebay_retraits_auto' + k.suffixe, owner, (d) => ({ ...(d || {}), items: [entree, ...((d && Array.isArray(d.items)) ? d.items : [])].slice(0, 50) }));
    faits.set(e.itemId, x.fait);
    b.retires++;
  }
  b.appels = appels;
  // UNE notification par article : le mémo D'ABORD (comparer-et-échanger), puis l'envoi. Mémo illisible ou pas écrit ⇒ rien.
  const avant = await deps.lireDonnee(ID_ENCORE, owner);
  const dire = avant === undefined ? [] : aDire(r.ecarts, avant && avant.dits, maintenant).slice(0, POUSSEES_MAX);
  // (31 déc., Julien : « ou alors une notification urgente comme quoi il faut retirer ») PAS SÛR ⇒ rien d'automatique, mais DIT, une fois :
  //   · `pasSurs` encore achetables (N° double, remis en vente, deux annonces eBay, date pas sue) — une vente vue par e-mail a déjà la sienne ;
  //   · un compte eBay pas lu : tout de suite si eBay a fermé la porte (à reconnecter), sinon au 2e passage de suite (une panne d'une heure se tait).
  const d0 = avant && avant.dits && typeof avant.dits === 'object' ? avant.dits : {}, doutes0 = avant && avant.doutes && typeof avant.doutes === 'object' ? avant.doutes : {};
  const nouveau = (cle) => !(Number(d0[cle]) > maintenant - DITS_GARDE_MS), doutes = {};
  const urgents = [];
  if (avant !== undefined) {
    for (const e of r.pasSurs) if ((parIdListe.get(e.itemId) || {}).raison !== 'email' && e.qty !== 0 && lectures.some((l) => l.compte === e.compte && l.complet && l.items.some((a) => String(a.itemId) === e.itemId)) && nouveau('p' + e.itemId)) urgents.push({ e, cle: 'p' + e.itemId, fait: 'pasSur' });
    for (const e of r.aVerifier) if (e.raison === 'compte-pas-lu') { doutes[e.itemId] = Number(doutes0[e.itemId]) || maintenant; if (nouveau('l' + e.itemId) && (coupes.has(e.compte) || doutes[e.itemId] < maintenant - 45 * 60000)) urgents.push({ e, cle: 'l' + e.itemId, fait: 'pasLu' }); }
  }
  const direU = urgents.slice(0, Math.max(0, POUSSEES_MAX - dire.length));
  const ouverts = new Set([...r.ecarts.filter((e) => !faits.has(e.itemId)), ...r.aVerifier].map((e) => e.itemId));
  const reglees = vv ? vv.tx.filter((t) => !(vv.plan && [...vv.plan.items, ...vv.plan.pasSurs].some((e) => e.tx === t && ouverts.has(e.id)))) : null;
  const dernier = { at: maintenant, lu: b.lu, comptes: b.comptes, ecarts: b.ecarts, retires: b.retires, aVerifier: b.aVerifier, pasSurs: b.pasSurs, raisons: b.raisons, appels };
  const w = await noter(dernier, [...dire.map((e) => e.itemId), ...direU.map((u) => u.cle)], { doutes, ...(reglees ? { ventesVues: ventesVues(reglees) } : {}) });
  if (w === true) {
    for (const e of dire) {
      const t = texteEbayEncore({ numero: e.num, titre: e.titre, venduSur: e.venduSur, fait: faits.get(e.itemId) || '' });
      await deps.pousser(owner, { ...t, cat: 'capture', urgent: !faits.has(e.itemId), tag: ('vrm-ebay-encore-' + e.itemId).slice(0, 80), url: DESTINATIONS.ebayEncore() });
      b.poussees++;
    }
    for (const { e, cle, fait } of direU) {
      await deps.pousser(owner, { ...texteEbayEncore({ numero: e.num, titre: e.titre, venduSur: e.venduSur, fait }), cat: 'capture', urgent: true, tag: ('vrm-ebay-encore-' + cle).slice(0, 80), url: DESTINATIONS.ebayEncore() });
      b.poussees++;
    }
  } else if (dire.length || direU.length) raison('memo-pas-ecrit');
  return b;
}

// ── LE PASSAGE (api/ship-reminders.js?moment=ebayauto, chaque heure) ─────────
// La réponse ne porte que des NOMBRES (aucun vendeur, aucun N°, aucun titre).
export async function passageEncoreEbay({ lire, parallele = 4, budgetMs = 60000, appelsMax = APPELS_PASSAGE_MAX, exclus = [], horloge = () => Date.now(), acces = async () => true, ...deps } = {}) {
  const debut = horloge();
  const maintenant = Number(deps.maintenant) || Date.now();
  const lignes = await lire('app_data?or=(id.eq.ebay_tokens,id.eq.ebay_comptes)&select=owner,id');
  const owners = vendeursAvecEbay(lignes, exclus);
  if (!owners) return { fait: false, raison: 'pas-su' };
  const ordre = ordreDuJour(owners, 'ebayencore|' + creneauPassage(maintenant, 3600000));
  let restants = appelsMax;
  const appel = () => (restants > 0 ? (restants--, true) : false);
  const t = { fait: true, vendeurs: owners.length, visites: 0, avecEbay: 0, lus: 0, ecarts: 0, retires: 0, aVerifier: 0, pasSurs: 0, poussees: 0, echecs: 0, budgetAtteint: false };
  for (let i = 0; i < ordre.length; i += parallele) {
    if (horloge() - debut > budgetMs || restants <= 0) { t.budgetAtteint = true; break; }
    const lot = ordre.slice(i, i + parallele);
    const res = await Promise.all(lot.map(async (o) => {
      try {
        if ((await acces(o)) === false) return null;
        return await avecAppelsEbay(o, () => controleVendeur(o, { ...deps, maintenant, appel, horloge, finA: Math.min(debut + budgetMs, horloge() + TEMPS_VENDEUR_MS) }));
      } catch (_) { return { raison: 'erreur' }; }
    }));
    for (const r of res) {
      if (!r) continue;
      t.visites++;
      if (r.raison === 'rien') continue;
      if (['liste-pas-su', 'lecture', 'regle-pas-su', 'erreur'].includes(r.raison)) { t.echecs++; continue; }
      if (r.raison) continue;
      t.avecEbay++; t.lus += r.lu; t.ecarts += r.ecarts; t.retires += r.retires; t.aVerifier += r.aVerifier; t.pasSurs += r.pasSurs; t.poussees += r.poussees;
    }
  }
  t.appels = appelsMax - restants;
  return t;
}
