// ═══════════════════════════════════════════════════════════════════════════
// « TON PREMIER RÉSULTAT » — LA RÈGLE (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (conseil d'une vidéo qu'il veut appliquer) : « Dans un SaaS, une règle passe avant tout : donner un premier
// résultat avant de demander quoi que ce soit (avant le paywall). » Mesuré avant (docs/passation/2026-12-22-premier-
// resultat.md) : « Ton offre » était l'étape 2 sur 4 de « Bien démarrer », AVANT l'extension et avant tout chiffre.
//
// Désormais : dès que la première lecture de Vinted a abouti, « Bien démarrer » montre CE qu'elle a lu, puis seulement
// l'offre. Chaque chiffre est LU sur SES lignes par les règles de toujours (§11, aucune seconde règle ici) :
//   · en ligne = la règle « en ligne » de l'app (`lireLignesEnLigne`, App.jsx), passée déjà tranchée : `enLigne` ;
//   · vendu ce mois = VENDU (`ventesFaites`, api/_lib/ventes-regle.js — la recopie exacte d'App.jsx), mois de Paris ;
//   · dorment = parmi les annonces EN LIGNE, celles mises en ligne il y a plus de 30 jours (date Vinted de l'annonce,
//     `created_at_ts`, sinon l'heure de sa photo : les sources de `dateMiseEnLigneMs`) ;
//   · mis en favori = parmi les annonces EN LIGNE, celles qui ont au moins un favori (`favourite_count`). VRM ne sait
//     pas si une offre est déjà partie : il ne dit pas « sans offre » (un chiffre qu'on ne peut pas vérifier, §2.7) ;
//   · argent en attente = le porte-monnaie lu (`fetchWalletEscrow`, App.jsx : `escrow`, sinon `pending_balance`).
// Trois états partout (§5) : `undefined` on lit · `null` pas su (« — ») · un nombre lu. Un total partiel le dit
// (`auMoins`), jamais présenté complet. Rien n'est jamais inventé : 0 n'est écrit que s'il est LU.
// JS pur, sans React ni lecture : scripts/audit-premier-resultat.cjs l'exécute (et le mute).
// ═══════════════════════════════════════════════════════════════════════════
import { ventesFaites, ymDeTs } from '../../api/_lib/ventes-regle.js';
import { LIMITES_OFFRES } from '../../api/_lib/plan-offres.js';
import { colisEbay } from '../../api/_lib/ebay-a-expedier.js';   // (24 déc.) LA règle « à poster » eBay (Colis, Ma journée, widget)
import { cleNum } from '../../api/_lib/numerotation.js';

export const JOURS_DORT = 30;
const JOUR_MS = 864e5;
export const CHIFFRES_RESULTAT = Object.freeze(['enLigne', 'vendu', 'dorment', 'favoris', 'attente']);

const nombreLu = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const ms = (v) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };

// La date de mise en ligne d'une annonce Vinted : les sources de `dateMiseEnLigneMs` (App.jsx), dans le même ordre.
export function dateEnLigne(it) {
  if (!it || typeof it !== 'object') return null;
  const t = ms(it.created_at_ts) ?? ms(it.createdTs);
  if (t != null) return t;
  const hr = it.photo && it.photo.high_resolution;
  return hr ? ms(hr.timestamp) : null;
}
// Les favoris d'une annonce, LUS (`null` = le champ n'est pas là : pas su, jamais 0).
export function favorisDe(it) {
  if (!it || typeof it !== 'object') return null;
  const v = Number.isFinite(it.favourite_count) ? it.favourite_count : (Number.isFinite(it.favourites_count) ? it.favourites_count : null);
  return v != null && v >= 0 ? v : null;
}

// `enLigne` : { items: [...annonces en ligne], partiel: bool } tel que la règle « en ligne » le rend ; `null` = pas su ;
// `undefined` = on lit. Rend { enLigne, dorment, favoris }, chacun { n, auMoins } · null · undefined.
export function resumerAnnonces(enLigne, maintenant = Date.now()) {
  if (enLigne === undefined) return { enLigne: undefined, dorment: undefined, favoris: undefined };
  if (!enLigne || typeof enLigne !== 'object' || !Array.isArray(enLigne.items)) return { enLigne: null, dorment: null, favoris: null };
  const items = enLigne.items.filter((it) => it && typeof it === 'object');
  const partiel = enLigne.partiel === true;
  let dort = 0, sansDate = 0, fav = 0, sansFav = 0;
  for (const it of items) {
    const t = dateEnLigne(it);
    if (t == null) sansDate += 1; else if (maintenant - t > JOURS_DORT * JOUR_MS) dort += 1;
    const f = favorisDe(it);
    if (f == null) sansFav += 1; else if (f > 0) fav += 1;
  }
  // Toutes les dates manquent ⇒ « pas su » (jamais « 0 qui dorment ») ; quelques-unes ⇒ « au moins ».
  const juge = (n, manque) => (items.length && manque === items.length ? null : { n, auMoins: partiel || manque > 0 });
  return { enLigne: { n: items.length, auMoins: partiel }, dorment: juge(dort, sansDate), favoris: juge(fav, sansFav) };
}

// VENDU ce mois-ci (mois de Paris), par LA règle des ventes faites. `commandes` : les ventes Vinted lues (`_acc` posé) ;
// `null` pas su · `undefined` on lit. `importEnCours` : l'import du passé n'a pas fini ⇒ « au moins ».
export function venduDuMois(commandes, { maintenant = Date.now(), importEnCours = false } = {}) {
  if (commandes === undefined) return undefined;
  if (!Array.isArray(commandes)) return null;
  const ym = ymDeTs(maintenant);
  const r = ventesFaites({ vinted: commandes });
  let eur = 0, n = 0;
  for (const l of r.lignes || []) if (l && l.plateforme === 'Vinted' && ymDeTs(l.ts) === ym) { eur += Number(l.eur) || 0; n += 1; }
  const manque = (r.nonComptees || []).some((x) => x && (x.ts == null || ymDeTs(x.ts) === ym));
  return { eur: Math.round(eur * 100) / 100, n, auMoins: !!importEnCours || manque };
}

// L'argent en attente : le résultat de `fetchWalletEscrow` ({ total, accounts, autreDevise }). Aucun porte-monnaie LU
// (`accounts` 0, ou lecture ratée) ⇒ `null` (« — »), jamais 0 €. Un solde en autre devise : écarté, « au moins ».
export function attenteDe(w, nComptes = null) {
  if (w === undefined) return undefined;
  if (!w || typeof w !== 'object' || !(Number(w.accounts) > 0) || nombreLu(Number(w.total)) == null) return null;
  const autre = Array.isArray(w.autreDevise) && w.autreDevise.length > 0;
  const manque = Number.isInteger(nComptes) && nComptes > Number(w.accounts);
  return { eur: Math.round(Number(w.total) * 100) / 100, auMoins: autre || manque };
}

// Quand le montrer : la première lecture de Vinted a ABOUTI (`donneesArrivees(...).etat === 'fait'`, src/parcoursNouveau/
// regle.js) — rien d'autre.
// (24 déc., proposition 51 — Julien : « un vendeur qui n'a QUE eBay doit avoir le même moment ») Sans Vinted, eBay décide :
// `ebay` = l'état de SA première lecture eBay (`etatLectureEbay`) — 'lu' · 'attend' · 'passu' · undefined (on lit). Un vendeur
// qui a les deux : Vinted décide comme avant (ses chiffres eBay arrivent à côté, « … » tant qu'eBay n'est pas lu).
// Ni Vinted ni eBay (Leboncoin, Vestiaire seuls) : `inutile`.
export function etatResultat(donnees, sites = ['vinted'], ebay = undefined) {
  const s = Array.isArray(sites) && sites.length ? sites : ['vinted'];
  if (!s.includes('vinted')) {
    if (!s.includes('ebay')) return 'inutile';
    return ebay === 'lu' ? 'lu' : ebay === 'passu' ? 'passu' : 'attend';
  }
  if (!donnees || typeof donnees !== 'object') return 'attend';
  if (donnees.etat === 'fait') return 'lu';
  if (donnees.etat === 'passu') return 'passu';
  return 'attend';
}

// ── eBAY (24 déc.) ─────────────────────────────────────────────────────────────────────────────────────────────
// Tout est lu sur les données eBay DÉJÀ importées (aucun appel à eBay ici) :
//   · `ebay_listings{suffixe}` (l'import des annonces ou la synchro) — une annonce terminée ou épuisée n'est pas en ligne ;
//   · `ebay_orders{suffixe}` — « à expédier » = `colisEbay(...).aPoster`, LA règle de Colis (api/_lib/ebay-a-expedier.js) ;
//   · `ebay_offres{suffixe}` — `offresFaites`, le nombre d'offres d'acheteurs qu'eBay dit sur l'annonce (BestOfferCount),
//     seulement quand la lecture est `lu: true` (sinon pas su) ;
//   · le N° de l'annonce : la lecture de l'app (`numEbayLu` : lien posé, N° donné par VRM, SKU `VRM-{n°}`), passée déjà lue.
// L'état de la lecture, par compte eBay actif : `lu` = sa ligne d'annonces existe ET aucun import d'annonces n'est en cours
// (ligne d'import absente ou `fini`). Un compte lu sur deux ⇒ « au moins ». Aucun lu ⇒ 'attend' (rien n'est montré).
//   comptes : [{ ref, implicite }] (null = registre illisible) ;
//   lignes  : Map ref → { annonces: objet | null | undefined, importFini: true | false | null (pas de ligne) | undefined (illisible) }
export function etatLectureEbay(comptes, lignes) {
  if (comptes === undefined) return { etat: undefined, lus: [], partiel: false };
  if (!Array.isArray(comptes)) return { etat: 'passu', lus: [], partiel: false };
  const lus = [], attendus = [];
  for (const c of comptes) {
    if (!c || !c.ref) continue;
    const l = lignes && typeof lignes.get === 'function' ? lignes.get(c.ref) : undefined;
    // Le principal sous-entendu (registre sans principal) qui n'a jamais rien rangé n'est pas un compte qu'on attend.
    if (c.implicite && (!l || l.annonces == null)) continue;
    attendus.push(c.ref);
    if (l && l.annonces && typeof l.annonces === 'object' && (l.importFini === true || l.importFini === null)) lus.push(c.ref);
  }
  if (!lus.length) return { etat: 'attend', lus, partiel: false };
  return { etat: 'lu', lus, partiel: lus.length < attendus.length };
}

const entierLu = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
// Une annonce de la liste eBay est-elle EN LIGNE ? Terminée (fin passée) ou épuisée (vendus ≥ quantité, LUS) ⇒ non.
export function annonceEbayEnLigne(a, maintenant = Date.now()) {
  if (!a || typeof a !== 'object' || a.itemId == null || String(a.itemId) === '') return false;
  const fin = Date.parse(String(a.fin || ''));
  if (Number.isFinite(fin) && fin < maintenant) return false;
  const q = entierLu(a.qty), v = entierLu(a.vendus);
  if (q != null && v != null && v > 0 && q - v <= 0) return false;
  return true;
}

// Les chiffres eBay. `e` : { annonces: [{ itemId, titre, numero, vintedId, offresFaites, fin, qty, vendus }] · null · undefined,
// annoncesPartiel, commandes: [commandes rangées, `_compte` posé] · null · undefined, commandesPartiel }.
// Rend { enLigne, aExpedier, offres, numeros } — chacun { n, auMoins } (numeros : + `sur`) · null (« — ») · undefined (on lit).
export function resumerEbay(e, maintenant = Date.now()) {
  if (e === undefined) return { enLigne: undefined, aExpedier: undefined, offres: undefined, numeros: undefined };
  if (!e || typeof e !== 'object') return { enLigne: null, aExpedier: null, offres: null, numeros: null };
  let enLigne = e.annonces === undefined ? undefined : null, offres = enLigne, numeros = enLigne;
  if (Array.isArray(e.annonces)) {
    const vus = new Set(), items = [];
    for (const a of e.annonces) { if (!annonceEbayEnLigne(a, maintenant) || vus.has(String(a.itemId))) continue; vus.add(String(a.itemId)); items.push(a); }
    const partiel = e.annoncesPartiel === true;
    enLigne = { n: items.length, auMoins: partiel };
    const avecNum = items.filter((a) => cleNum(a.numero || '')).length;
    numeros = { n: avecNum, sur: items.length, auMoins: partiel };
    const lues = items.filter((a) => typeof a.offresFaites === 'number' && Number.isFinite(a.offresFaites) && a.offresFaites >= 0);
    // Des annonces dont aucune n'a sa lecture d'offres ⇒ pas su (jamais « 0 offre ») ; quelques-unes ⇒ « au moins ».
    offres = items.length && !lues.length ? null : { n: lues.reduce((s, a) => s + a.offresFaites, 0), auMoins: partiel || lues.length < items.length };
  }
  let aExpedier = e.commandes === undefined ? undefined : null;
  if (Array.isArray(e.commandes)) {
    const c = colisEbay(e.commandes, maintenant);
    aExpedier = c ? { n: c.aPoster.length, auMoins: e.commandesPartiel === true || (c.aVerifier || []).length > 0 } : null;
  }
  return { enLigne, aExpedier, offres, numeros };
}

// UN ARTICLE, PLUSIEURS SITES (§5, §2.11) : les annonces Vinted et eBay réunies par IDENTITÉ seulement — le N° (la fiche Vinted,
// `_num` ; le N° lu de l'annonce eBay) et le lien posé (`vintedId` d'une annonce eBay = l'id de l'annonce Vinted). Jamais par
// titre, marque ou taille. Une annonce sans identité ne rejoint rien : le nombre d'articles sur les deux sites est alors un
// minimum (« au moins »). Rend { deux: { n, auMoins }, exemples: [{ numero, titre }] } · null (une des deux listes pas lue).
export function regrouperArticles(vinted, ebay, maintenant = Date.now()) {
  if (!Array.isArray(vinted) || !Array.isArray(ebay)) return null;
  const A = [];
  for (const it of vinted) if (it && it.id != null) A.push({ site: 'vinted', cles: ['v#' + it.id, ...(cleNum(it._num || '') ? ['n#' + cleNum(it._num)] : [])], titre: String(it.title || ''), num: cleNum(it._num || '') });
  for (const a of ebay) if (annonceEbayEnLigne(a, maintenant)) A.push({ site: 'ebay', cles: ['e#' + a.itemId, ...(cleNum(a.numero || '') ? ['n#' + cleNum(a.numero)] : []), ...(a.vintedId ? ['v#' + a.vintedId] : [])], titre: String(a.titre || ''), num: cleNum(a.numero || '') });
  const parent = A.map((_, i) => i);
  const racine = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const vu = new Map();
  A.forEach((a, i) => { for (const k of a.cles) { if (vu.has(k)) { const r1 = racine(i), r2 = racine(vu.get(k)); if (r1 !== r2) parent[r1] = r2; } else vu.set(k, i); } });
  const groupes = new Map();
  A.forEach((a, i) => { const r = racine(i); if (!groupes.has(r)) groupes.set(r, []); groupes.get(r).push(a); });
  const deux = [...groupes.values()].filter((g) => g.some((a) => a.site === 'vinted') && g.some((a) => a.site === 'ebay'));
  const sansIdentite = A.some((a) => a.cles.length === 1);
  const exemples = deux.slice(0, 3).map((g) => { const v = g.find((a) => a.site === 'vinted'); const n = g.find((a) => a.num); return { numero: n ? n.num : '', titre: (v && v.titre) || g[0].titre }; });
  return { deux: { n: deux.length, auMoins: sansIdentite }, exemples };
}

// Ce que VRM peut faire de SES chiffres, et ce que chaque offre en fait (les nombres viennent de LIMITES_OFFRES, jamais
// écrits ici). Une ligne seulement pour un chiffre LU et non nul : « 12 articles dorment : VRM peut les republier ».
//   gratuit : le quota de l'offre Gratuit (par mois) ; abo : 'tous' (Extension et Tout VRM : sans limite).
export function actionsPossibles(chiffres) {
  const L = LIMITES_OFFRES.gratuit;
  const out = [];
  const d = chiffres && chiffres.dorment;
  if (d && d.n > 0) out.push({ cle: 'republier', n: d.n, auMoins: !!d.auMoins, gratuit: Math.min(d.n, L.republications), quota: L.republications, abo: LIMITES_OFFRES.extension.republications == null ? 'tous' : LIMITES_OFFRES.extension.republications });
  const f = chiffres && chiffres.favoris;
  if (f && f.n > 0) out.push({ cle: 'favoris', n: f.n, auMoins: !!f.auMoins, gratuit: Math.min(f.n, L.favoris), quota: L.favoris, abo: LIMITES_OFFRES.extension.favoris == null ? 'tous' : LIMITES_OFFRES.extension.favoris });
  return out;
}
// (24 déc.) Ce que VRM fait déjà de SES chiffres eBay (des gestes qui existent : Colis, le N° donné seul ou à relier, le seuil
// d'acceptation natif d'eBay posé sur SON clic §3). Une ligne seulement pour un chiffre LU et non nul.
export function actionsEbay(e, { aVinted = false } = {}) {
  const out = [];
  const x = e && e.aExpedier;
  if (x && x.n > 0) out.push({ cle: 'ebayExpedier', n: x.n, auMoins: !!x.auMoins });
  const nu = e && e.numeros;
  if (nu && nu.sur - nu.n > 0) out.push({ cle: aVinted ? 'ebayRelier' : 'ebayNumeros', n: nu.sur - nu.n, auMoins: !!nu.auMoins });
  const o = e && e.offres;
  if (o && o.n > 0) out.push({ cle: 'ebayOffres', n: o.n, auMoins: !!o.auMoins });
  return out;
}

// Le premier résultat entier. `lu` : { enLigne, commandes, wallet, nComptes } (les lectures, trois états chacune) ;
// `lu.commandesPartiel` : un compte n'a pas encore de ventes lues ; `importEnCours` (bool) : l'import du passé avance. Rend { etat, chiffres: { enLigne, vendu, dorment, favoris, attente }, actions }.
// (24 déc.) `sites` : SES sites (« Tu vends où ? ») ; `lu.ebay` : la lecture eBay (forme de `resumerEbay`). Rend en plus
// `vinted` / `ebay` (montrés ou non), `chiffresEbay`, `articles` (les deux sites, réunis par identité) — même ton, mêmes états.
export function premierResultat({ etat = 'lu', lu = {}, importEnCours = false, maintenant = Date.now(), sites = ['vinted'] } = {}) {
  const s = Array.isArray(sites) && sites.length ? sites : ['vinted'];
  const vinted = s.includes('vinted'), ebay = s.includes('ebay');
  const a = resumerAnnonces(lu.enLigne, maintenant);
  const chiffres = { enLigne: a.enLigne, vendu: venduDuMois(lu.commandes, { maintenant, importEnCours: !!importEnCours || lu.commandesPartiel === true }), dorment: a.dorment, favoris: a.favoris, attente: attenteDe(lu.wallet, lu.nComptes) };
  const chiffresEbay = ebay ? resumerEbay(lu.ebay, maintenant) : null;
  const annE = lu.ebay === undefined ? undefined : lu.ebay && typeof lu.ebay === 'object' ? lu.ebay.annonces : null;
  const articles = !(vinted && ebay) ? null
    : lu.enLigne === undefined || annE === undefined ? undefined
      : regrouperArticles(lu.enLigne && lu.enLigne.items, annE, maintenant);
  const actions = [...(vinted ? actionsPossibles(chiffres) : []), ...(ebay ? actionsEbay(chiffresEbay, { aVinted: vinted }) : [])];
  return { etat, vinted, ebay, chiffres, chiffresEbay, articles, actions };
}

// Le texte d'un chiffre, pour l'écran : `undefined` ⇒ « … » (on lit) ; `null` ⇒ « — » ; sinon le nombre (ou le montant)
// formaté par `fmt`, précédé de « au moins » quand c'est partiel (la clé `pres.auMoins`).
export function texteChiffre(c, { montant = false, fmtNombre = String, fmtMontant = String, tr = (k, v) => k } = {}) {
  if (c === undefined) return { texte: '…', etat: 'lecture' };
  if (c === null) return { texte: '—', etat: 'passu' };
  // « Au moins 0,00 € » ne se dit jamais (§5) : un montant partiel à zéro n'est pas su.
  if (montant && c.auMoins && !(c.eur > 0)) return { texte: '—', etat: 'passu' };
  // (30 déc., revue onboarding) …ni « au moins 0 » pour un nombre (14 déc. : « jamais au moins 0 ») : partiel à zéro = pas su.
  if (!montant && c.auMoins && !(c.n > 0)) return { texte: '—', etat: 'passu' };
  // (24 déc.) « 12 sur 20 » : une part (les annonces eBay qui portent un N° VRM).
  const v = montant ? fmtMontant(c.eur) : Number.isInteger(c.sur) ? tr('pres.sur', { n: fmtNombre(c.n), sur: fmtNombre(c.sur) }) : fmtNombre(c.n);
  return { texte: c.auMoins ? tr('pres.auMoins', { v }) : v, etat: 'lu' };
}
