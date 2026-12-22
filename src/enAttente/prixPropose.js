// ── LE PRIX PROPOSÉ AU « NOUVEAU → PUBLIER » (21 déc., publier-refonte) ──────────────────────────────────────────────────
// Julien (21 déc., le parcours qu'il décrit, étape 8 : « il propose un prix ») — remplace, pour CE geste seul, le refus du
// 11 oct. (« prix conseillé à la mise en ligne », CLAUDE.md §3) : décision à confirmer par lui, dite dans la passation.
// La règle, PURE et vérifiable : le prix vient de SES articles (vrm_fiches_neuves) de la MÊME marque ET du MÊME modèle
// (à la casse et aux accents près), au moins DEUX qui portent un prix ; la proposition = leur médiane, arrondie à l'euro.
// Aucun prix de marché, aucun site interrogé, aucune IA : moins de deux ⇒ null (rien n'est proposé, jamais inventé).
// Une PROPOSITION seulement : elle ne s'écrit jamais seule, c'est SON toucher (« Prendre ce prix ») qui la pose.
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export function prixPropose(fiches, { marque, modele } = {}, idSauf = '') {
  const m = norm(marque), md = norm(modele);
  if (!m || !md) return null;
  const l = (Array.isArray(fiches) ? fiches : Object.values(fiches || {}))
    .filter((f) => f && typeof f === 'object' && !(idSauf && String(f.id || '') === String(idSauf)) && norm(f.marque) === m && norm(f.modele) === md)
    .map((f) => Number(String(f.prix == null ? '' : f.prix).replace(',', '.')))
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);
  if (l.length < 2) return null;
  const mi = Math.floor(l.length / 2);
  const med = l.length % 2 ? l[mi] : (l[mi - 1] + l[mi]) / 2;
  return { prix: Math.round(med), n: l.length, min: l[0], max: l[l.length - 1] };
}
