// (13 déc., constat 30) LE NOMBRE DE COMPTES a UN propriétaire : la liste « Mes comptes » (src/aDistance/EcranADistance.jsx,
// `listeComptes` : Vinted + Leboncoin + Vestiaire + eBay + comptes ajoutés + comptes lus sur l'outil). Elle PUBLIE son total
// ici, une fois toutes ses sources LUES ; Paramètres → Plateformes le CONSOMME (avant : la table `vinted_accounts` seule,
// « 1 compte » là où « Mes comptes » en disait 2). Rien de publié, ou un autre compte VRM ⇒ `null` (pas su : rien d'affiché).
// Une commodité de CET appareil (localStorage), jamais une donnée de la base.
export const CLE_COMPTES_TOTAL = 'vrm_comptes_total';
export const EVT_COMPTES_TOTAL = 'vrm-comptes-total';

// (17 déc., sites-suite — audit : la barre latérale disait « 3 comptes Vinted » et ignorait les autres sites) `sites` : combien de
// SITES portent ces comptes (Vinted, Leboncoin, eBay, Vestiaire), publié avec le total par le même propriétaire.
export function publierNombreComptes(owner, n, stockage = (typeof localStorage !== 'undefined' ? localStorage : null), sites = null) {
  if (!stockage || !owner || !Number.isInteger(n) || n < 0) return false;
  const k = Number.isInteger(sites) && sites >= 0 && sites <= 4 ? sites : null;
  try {
    const avant = lireTotalComptes(owner, stockage);
    if (avant && avant.n === n && avant.sites === k) return true;
    stockage.setItem(CLE_COMPTES_TOTAL, JSON.stringify({ owner: String(owner), n, sites: k, at: Date.now() }));
    try { window.dispatchEvent(new Event(EVT_COMPTES_TOTAL)); } catch (_) {}
    return true;
  } catch (_) { return false; }
}

export function lireNombreComptes(owner, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  const t = lireTotalComptes(owner, stockage);
  return t ? t.n : null;
}
// { n, sites } — `sites` null quand la publication est d'avant le 17 déc. (pas su : la barre ne le dit pas).
export function lireTotalComptes(owner, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!stockage || !owner) return null;
  try {
    const o = JSON.parse(stockage.getItem(CLE_COMPTES_TOTAL) || 'null');
    if (!(o && o.owner === String(owner) && Number.isInteger(o.n) && o.n >= 0)) return null;
    return { n: o.n, sites: Number.isInteger(o.sites) && o.sites >= 0 && o.sites <= 4 ? o.sites : null };
  } catch (_) { return null; }
}
// La phrase de la barre latérale : « 5 comptes · 3 sites » (clés `lat.comptesTous`, `lat.sites`) ; la publication absente ⇒ le
// nombre de comptes Vinted LU (« 3 comptes Vinted », `lat.comptes`, l'ancienne phrase, vraie) ; rien de su ⇒ ''.
// (29 déc., revue coque) Le total publié compte TOUS les sites : s'il compte moins de comptes que les comptes Vinted LUS (un compte relié
// depuis un autre appareil, « Mes comptes » pas rouvert ici), il est périmé ⇒ le nombre lu, jamais un total faux présenté comme vrai.
export function phraseComptesLaterale(total, nVinted, tr) {
  const perime = total && Number.isInteger(total.n) && Number.isInteger(nVinted) && nVinted > total.n;
  if (!perime && total && Number.isInteger(total.n) && total.n > 0) return [tr('lat.comptesTous', { n: total.n }), Number.isInteger(total.sites) && total.sites > 0 ? tr('lat.sites', { n: total.sites }) : ''].filter(Boolean).join(' · ');
  return Number.isInteger(nVinted) && nVinted > 0 ? tr('lat.comptes', { n: nVinted }) : '';
}
