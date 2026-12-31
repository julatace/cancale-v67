// (31 déc. — Julien : « je suis sur Vinted et ça me montre eBay », « dès que je clique sur Vinted, ça ouvre eBay ») LA COPIE D'UN ÉCRAN
// EST CELLE D'UN SITE. Ventes, Annonces, Messages et Achats sont UN écran commun filtré sur un site : leur copie (src/copieEcran.js),
// rangée par écran seulement, montrait la dernière image d'eBay dans Vinted pendant toute la relecture. Elle porte maintenant le site
// montré quand elle a été prise ; elle ne se montre que pour CE site. Sans ce champ (prise avant) ⇒ jamais sur un écran commun.
// Petit et sans import : lu AVANT React (budget-vitesse). La même règle que `ongletDeLEcran` (src/navigation/espaces.js) — scripts/
// audit-copie-site.cjs joue les deux sur toutes les combinaisons.
const SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
const DEFAUT = { ventes: 'toutes', messages: 'toutes', annonces: 'vinted', achats: 'vinted' };
export function siteDeCopie(ecran, sub) {
  if (!Object.prototype.hasOwnProperty.call(DEFAUT, ecran)) return '';
  const s = typeof sub === 'string' ? sub.split('.')[0] : '';
  return SITES.includes(s) ? s : DEFAUT[ecran];
}
export const copieDuSite = (copie, site) => (copie && String(copie.site || '') === String(site || '') ? copie : null);
