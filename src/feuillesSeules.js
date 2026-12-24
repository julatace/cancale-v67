// ── src/feuillesSeules.js — une feuille qui s'ouvre SEULE attend qu'aucune autre ne soit ouverte (22 déc., finitions) ──
// Train 5 : à 390, sur Argent, « Bravo ! … compte professionnel » s'ouvrait PAR-DESSUS la Déclaration : deux feuilles empilées.
// `retenu` : une feuille de la coque (bienvenue, parcours, visite…) ; `autres` : le nombre de feuilles ouvertes (la pile de
// `FermeAuRetour`) ; `montree` : elle est déjà ouverte (sa propre feuille compte alors dans `autres` : elle ne se ferme pas pour ça).
export function doitAttendre({ retenu = false, autres = 0, montree = false } = {}) {
  if (retenu) return true;
  if (montree) return false;
  return Number(autres) > 0;
}
