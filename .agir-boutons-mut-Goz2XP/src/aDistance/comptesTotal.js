// (13 déc., constat 30) LE NOMBRE DE COMPTES a UN propriétaire : la liste « Mes comptes » (src/aDistance/EcranADistance.jsx,
// `listeComptes` : Vinted + Leboncoin + Vestiaire + eBay + comptes ajoutés + comptes lus sur l'outil). Elle PUBLIE son total
// ici, une fois toutes ses sources LUES ; Paramètres → Plateformes le CONSOMME (avant : la table `vinted_accounts` seule,
// « 1 compte » là où « Mes comptes » en disait 2). Rien de publié, ou un autre compte VRM ⇒ `null` (pas su : rien d'affiché).
// Une commodité de CET appareil (localStorage), jamais une donnée de la base.
export const CLE_COMPTES_TOTAL = 'vrm_comptes_total';
export const EVT_COMPTES_TOTAL = 'vrm-comptes-total';

export function publierNombreComptes(owner, n, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!stockage || !owner || !Number.isInteger(n) || n < 0) return false;
  try {
    const avant = lireNombreComptes(owner, stockage);
    if (avant === n) return true;
    stockage.setItem(CLE_COMPTES_TOTAL, JSON.stringify({ owner: String(owner), n, at: Date.now() }));
    try { window.dispatchEvent(new Event(EVT_COMPTES_TOTAL)); } catch (_) {}
    return true;
  } catch (_) { return false; }
}

export function lireNombreComptes(owner, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!stockage || !owner) return null;
  try {
    const o = JSON.parse(stockage.getItem(CLE_COMPTES_TOTAL) || 'null');
    return o && o.owner === String(owner) && Number.isInteger(o.n) && o.n >= 0 ? o.n : null;
  } catch (_) { return null; }
}
