// ── src/ebay/espace.js — L'ONGLET eBAY : SES RUBRIQUES ET SES DEUX CHIFFRES NEUFS (9 déc., lot espace-ebay) ─────────────────
// Julien veut un onglet eBay dédié. L'écran (src/ecrans/EspaceEbay.jsx) ne refait AUCUNE règle : chaque rubrique est l'écran eBay
// qui existe déjà (Annonces, Offres, Commandes, Argent, Acheteurs, Retours, Automatismes…), rendu par l'app (`rendreEbay`).
// Ici, seulement ce qui n'avait pas de propriétaire :
//   · RUBRIQUES : la clé de l'onglet ⇒ la section de l'espace eBay de l'app (une table, la même pour l'écran et son banc) ;
//   · `observateursAnnonce(it)` : le nombre d'observateurs d'UNE annonce (`WatchCount`), la règle qui vivait en ligne dans
//     src/ecrans/Ebay.jsx (déplacée ici, il la consomme) ;
//   · `observateursDe(lu, ref)` : le total d'un compte, AVEC sa couverture (§5 : un total partiel se dit partiel) ;
//   · `reperesOffre(parNum, num)` : le prix mini et le prix d'achat d'un N°, lus dans la publication des planchers
//     (`planchersAPublier`, src/ebay/automatismes.js : le propriétaire) — jamais devinés, jamais par le titre (§5).
// Trois états partout : undefined = en cours · null = pas su · valeur.
export const PREFIXE = 'espace:';

// `sec` : la section de l'espace eBay de l'app (`rendreEbay(sec)`). `liste` : une rangée de la liste de l'onglet (icône + UN mot,
// Julien, 9 déc. : « assez brouillon ») ; les autres s'ouvrent par une case (Offres, Messages) ou par un lien d'un écran eBay
// (Santé, Trafic, Promotion — aussi dans Ventes · eBay et Annonces · eBay). `v3` : l'icône de la v4 (src/natif/v3.jsx `IconeV3`).
export const RUBRIQUES = Object.freeze([
  Object.freeze({ cle: 'annonces', sec: 'annonces', icone: 'tag', v3: 'chaussure', liste: true }),
  Object.freeze({ cle: 'commandes', sec: 'ventes', icone: 'truck', v3: 'camion', liste: true }),
  Object.freeze({ cle: 'argent', sec: 'argent', icone: 'wallet', v3: 'euro', liste: true }),
  Object.freeze({ cle: 'acheteurs', sec: 'clients', icone: 'users', v3: 'personne', liste: true }),
  Object.freeze({ cle: 'retours', sec: 'retours', icone: 'undo', liste: true }),
  Object.freeze({ cle: 'auto', sec: 'auto', icone: 'eclair', liste: true }),
  Object.freeze({ cle: 'analyse', sec: 'analyse', icone: 'ampoule', v3: 'stats', liste: true }),   // (9 déc., lot ebay-analyse) src/ebay/AnalyseEbay.jsx
  Object.freeze({ cle: 'stats', sec: 'stats', icone: 'chart', v3: 'stats', liste: true }),   // (22 déc., lot ebay-stats) src/ebay/stats/StatsEbay.jsx
  Object.freeze({ cle: 'gerer', sec: 'gerer', icone: 'curseurs', liste: true }),   // (23 déc., lot ebay-gestion) src/ebay/gerer/GererEbay.jsx
  Object.freeze({ cle: 'outils', sec: 'outils', icone: 'pile', liste: true }),      // (22 déc., lot ebay-complet) src/ebay/EbayComplet.jsx
  Object.freeze({ cle: 'offres', sec: 'offres', icone: 'offreAuto' }),
  Object.freeze({ cle: 'messages', sec: 'messages', icone: 'chat' }),
  Object.freeze({ cle: 'sante', sec: 'sante', icone: 'pulse' }),
  Object.freeze({ cle: 'trafic', sec: 'trafic', icone: 'chart' }),
  Object.freeze({ cle: 'promo', sec: 'promo', icone: 'cadeau' }),
]);
const PAR_CLE = new Map(RUBRIQUES.map((r) => [r.cle, r]));
const PAR_SEC = new Map(RUBRIQUES.map((r) => [r.sec, r]));

// La sous-section rangée par l'app (`platSub`) ⇒ la rubrique ouverte, ou null (le tableau du jour).
export function rubriqueDe(sub) {
  const s = String(sub == null ? '' : sub);
  return s.startsWith(PREFIXE) ? PAR_CLE.get(s.slice(PREFIXE.length)) || null : null;
}
// Une section de l'app (« ventes », « clients »…, celles que les écrans eBay demandent) ⇒ la sous-section de l'onglet.
// Une section inconnue (« compte », « agent ») ⇒ null : l'app la mène où elle allait.
export function subDeSection(sec) {
  const r = PAR_SEC.get(String(sec || '')) || PAR_CLE.get(String(sec || ''));
  return r ? PREFIXE + r.cle : null;
}

// ── LES OBSERVATEURS ────────────────────────────────────────────────────────────────────────────────────────────────────
// `WatchCount` d'eBay. Les captures d'avant le rangeaient sous `vues` (le mot était faux : ce sont des personnes qui SUIVENT
// l'annonce, pas des vues). Absent ⇒ null (on ne donne pas de nombre, jamais 0).
export function observateursAnnonce(it) {
  if (!it || typeof it !== 'object') return null;
  if (Number.isFinite(it.observateurs) && it.observateurs >= 0) return it.observateurs;
  return /^\d+$/.test(String(it.vues == null ? '' : it.vues)) ? Number(it.vues) : null;
}
// `lu` : ce que `lireEbayTous('ebay_listings', …, 'items')` rend ({ items, illisibles }), null (registre illisible) ou undefined
// (en cours). `ref` : le compte eBay. Rend undefined · null (pas su, avec `raison`) · { n, connus, total, partiel }.
// Un compte illisible n'est JAMAIS compté vide ; une annonce sans le nombre rend le total « au moins » (partiel).
export function observateursDe(lu, ref = 'principal') {
  if (lu === undefined) return undefined;
  if (!lu || !Array.isArray(lu.items)) return null;
  const r = String(ref || 'principal');
  const du = (x) => (x && x._compte ? String(x._compte) : 'principal') === r;
  if (Array.isArray(lu.illisibles) && lu.illisibles.some((c) => c && String(c.ref || 'principal') === r)) return null;
  const items = lu.items.filter((x) => x && typeof x === 'object' && x.itemId != null && du(x));
  let n = 0, connus = 0;
  for (const it of items) { const o = observateursAnnonce(it); if (o != null) { n += o; connus += 1; } }
  if (items.length && !connus) return null;   // aucune annonce ne porte le nombre : « pas su », jamais « 0 »
  return { n, connus, total: items.length, partiel: connus < items.length };
}

// (10 déc., onglet eBay — case « En ligne ») Le nombre d'annonces ACTIVES d'un compte (`ebay_listings` : les annonces en vente
// lues chez eBay). Rend undefined (en cours) · null (pas su : registre ou compte illisible — jamais 0) · { n }.
export function annoncesEnLigneDe(lu, ref = 'principal') {
  if (lu === undefined) return undefined;
  if (!lu || !Array.isArray(lu.items)) return null;
  const r = String(ref || 'principal');
  if (Array.isArray(lu.illisibles) && lu.illisibles.some((c) => c && String(c.ref || 'principal') === r)) return null;
  const n = lu.items.filter((x) => x && typeof x === 'object' && x.itemId != null && (x._compte ? String(x._compte) : 'principal') === r).length;
  return { n };
}

// ── LES REPÈRES D'UNE OFFRE : prix mini et prix d'achat de SON N° ───────────────────────────────────────────────────────
// `parNum` : `planchersAPublier(...).parNum` ({ [cleNum]: [miniC|null, achatC|null] }), ou null (pas su).
// `num` : le N° de l'annonce par IDENTITÉ (`numEbayLu(null, itemId)` de l'app : le lien posé, jamais le titre), '' / null = pas relié.
// Rend undefined (en cours) · { num: null } (pas reliée : rien à montrer) · { num, miniC, achatC } (null = pas saisi).
export function reperesOffre(parNum, num) {
  if (parNum === undefined) return undefined;
  const k = String(num == null ? '' : num).trim();
  if (!k) return { num: null, miniC: null, achatC: null };
  const e = parNum && typeof parNum === 'object' ? parNum[k] : null;
  const ok = (v) => (Number.isInteger(v) && v > 0 ? v : null);
  return { num: k, miniC: Array.isArray(e) ? ok(e[0]) : null, achatC: Array.isArray(e) ? ok(e[1]) : null };
}

// ── LE REÇU PAR COMMANDE (l'onglet eBay, rubrique Argent) ───────────────────────────────────────────────────────────────
// `recuDe` : la règle `montantRecuEbay` de l'app (totalDueSeller − totalMarketplaceFee, le port de l'acheteur retiré, §2.8),
// PASSÉE par l'app : jamais recopiée ici. `ledger` : les commandes lues dans les finances d'eBay ({ [orderId]: { versement… } }),
// reliées par le n° de commande (identité). Montant, frais ou devise illisibles ⇒ ÉCARTÉE (avec sa raison), le total « au moins ».
// `recu` : { de(o) ⇒ { eur, raison } (montantRecuEbay), garder(o) ⇒ la commande est une vente (payée, pas annulée :
// la règle du CA eBay de l'app) } ; une commande qui n'est pas une vente n'est ni comptée ni « à part ». Remboursée (lu dans
// les finances d'eBay) ⇒ à part (« remboursée »).
export function recuParCommande(commandes, recu, ledger = null) {
  const recuDe = recu && typeof recu.de === 'function' ? recu.de : null;
  if (!Array.isArray(commandes) || !recuDe) return null;
  const garder = recu && typeof recu.garder === 'function' ? recu.garder : () => true;
  const lignes = [], ecartees = [];
  for (const o of commandes) {
    if (!o || !o.orderId) continue;
    // ⚠️ (29 déc., revue) Remboursée EN PARTIE : ni sommée ni oubliée — à part, NOMMÉE (le total devient « au moins »), comme le Bilan et le CA.
    if (!garder(o)) { if (String(o.orderPaymentStatus || '').toUpperCase() === 'PARTIALLY_REFUNDED') ecartees.push({ id: String(o.orderId), o, raison: 'rembourse-partiel' }); continue; }
    const r = recuDe(o) || { eur: null, raison: '' };
    const l = ledger && ledger[o.orderId] ? ledger[o.orderId] : null;
    if (l && l.rembourse) { ecartees.push({ id: String(o.orderId), o, raison: 'rembourse' }); continue; }
    if (r.eur == null) { ecartees.push({ id: String(o.orderId), o, raison: r.raison || '' }); continue; }
    const fv = o.totalMarketplaceFee && o.totalMarketplaceFee.value != null ? Math.round(Number(o.totalMarketplaceFee.value) * 100) / 100 : null;
    lignes.push({ id: String(o.orderId), o, eur: r.eur, frais: Number.isFinite(fv) ? fv : null, versement: l && l.versement ? l.versement : null, statut: l ? l.statut || '' : '', lu: !!l, pub: l && l.autresFrais ? l.autresFrais : 0, quand: Date.parse(o.creationDate || '') || 0 });
  }
  lignes.sort((a, b) => b.quand - a.quand || a.id.localeCompare(b.id));
  const c = (v) => Math.round(v * 100);
  return { lignes, ecartees, total: lignes.reduce((t, x) => t + c(x.eur), 0) / 100, frais: lignes.reduce((t, x) => t + c(x.frais || 0), 0) / 100, partiel: ecartees.length > 0 };
}

// (29 déc., coutures — « un toucher dans eBay reste dans eBay ») « Publier » d'un écran eBay rendu DANS l'onglet eBay (Ventes vide,
// Gérer sans annonce) : l'onglet ouvre SON formulaire (Annonces · Brouillons, `vrm:ebe-publier`, src/ecrans/EspaceEbay.jsx) ;
// ailleurs (Ventes · eBay, Paramètres), le chemin d'avant (`?tab=plat_ebay&section=annonces`). Avant, depuis l'onglet eBay, il
// partait sur l'écran Annonces de tous les sites.
export function publierEbayIci() {
  try {
    if (typeof document !== 'undefined' && document.querySelector('[data-espace-ebay]')) { window.dispatchEvent(new Event('vrm:ebe-publier')); return 'espace'; }
    window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=plat_ebay&section=annonces' }));
    return 'annonces';
  } catch (_) { return null; }
}
