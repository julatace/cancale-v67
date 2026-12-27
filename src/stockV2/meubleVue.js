// ── src/stockV2/meubleVue.js — OÙ EST LA PLANCHE, ET CE QUE DISENT LES RÈGLES D'UN MEUBLE (27 déc. 2026) ─────────────────────────
// Julien : « Dans le meuble, je veux vraiment qu'on voit visuellement le meuble […]. Qu'on puisse appliquer les règles qu'il y avait
// d'habitude. » Le dessin (téléphone, ordinateur) et la ligne des règles lisent les MÊMES réponses ici. PUR : rien n'est écrit, aucun N°.
//
// LA PLANCHE. `m.planches` (src/stockRegles.js) = les rangées, ou les cases « rangée:colonne », SOUS lesquelles il y a une planche ;
// le bas du meuble en est toujours une. Un meuble EMPILÉ (ou une colonne en pile) ne tient que sur celles qu'il a posées. Un meuble
// pas empilé dont il n'a jamais réglé les planches en a une à chaque rangée (chaque article tient dans SA case : elle existe) ;
// `planchesReglees` = il a choisi lui-même, même « aucune ».
import { planchesCases } from '../stockRegles.js';
import { colonneEnPile, colonnesEnPile } from '../stockEtageres.js';
import { placesCase } from '../caseCapacite.js';
import { caseUtilisable } from '../stockPlaces.js';
import { dimsMeuble, estPortant } from './casesV4.js';

export const planchesParDefaut = (m) => !!m && !m.gravite && !m.planchesReglees && !(Array.isArray(m.planches) && m.planches.length);
// (r, c) ⇒ y a-t-il une planche sous la case de la rangée r, colonne c (1 = en haut, à gauche) ?
export function plancheSous(m) {
  const { cols, rows } = dimsMeuble(m);
  const defaut = planchesParDefaut(m), set = planchesCases(m && m.planches, cols, rows);
  return (r, c) => r >= rows || (defaut && !colonneEnPile(m, c)) || set.has(r + ':' + c);
}
// Les planches telles que l'éditeur les montre (la forme rangée de `m.planches`).
export function planchesVues(m) {
  const { rows } = dimsMeuble(m);
  return planchesParDefaut(m) ? Array.from({ length: rows - 1 }, (_, i) => i + 1) : (Array.isArray(m && m.planches) ? m.planches : []);
}
// Le résumé des règles : { cols, rows, portant, max: n | null (cases différentes), planches: 'toutes'|'aucune'|n, piles: 'non'|'oui'|n }.
export function reglesDuMeuble(m) {
  const { cols, rows } = dimsMeuble(m); const portant = estPortant(m);
  let max; for (let i = 0; i < cols * rows; i++) { if (!caseUtilisable(m, i)) continue; const n = placesCase(m, i); if (max === undefined) max = n; else if (max !== n) { max = null; break; } }
  const sous = plancheSous(m); let n = 0, pleines = 0;
  for (let r = 1; r < rows; r++) { let k = 0; for (let c = 1; c <= cols; c++) if (sous(r, c)) k++; if (k) n++; if (k === cols) pleines++; }
  const p = colonnesEnPile(m).size;
  return { cols, rows, portant, max: max === undefined ? 1 : max, planches: rows < 2 || pleines === rows - 1 ? 'toutes' : n === 0 ? 'aucune' : n, piles: p === 0 ? 'non' : p >= cols ? 'oui' : p };
}
