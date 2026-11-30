// ── src/natif/directionChoix.js — la DIRECTION visuelle à l'essai (30 nov. 2026, docs/design/DIRECTIONS.md) ─────────
// Julien : « il y a bcp de design trop simple et moche je veux que ça soit amélioré ». Trois directions à comparer sur
// l'app rendue (A « Velours », B « Vitrine », C « Coffre ») : une direction = un attribut `data-vrm-direction` sur la
// racine + UNE feuille (src/natif/directions/<X>.css) chargée SEULEMENT quand elle est posée. Sans choix (le défaut) :
// aucun attribut, aucune feuille, l'app reste identique. Rangé sur CET appareil (`vrm_direction`), comme `vrm_style`.
// Étape 1 (choisir) : aucun réglage visible ; on l'essaie par `localStorage.vrm_direction = '"A"'` (banc directions-choix).
export const CLE_DIRECTION = 'vrm_direction';
export const DIRECTIONS = Object.freeze(['A', 'B', 'C']);
const FEUILLES = {
  A: () => import('./directions/A.css'),
  B: () => import('./directions/B.css'),
  C: () => import('./directions/C.css'),
};
const chargees = new Set();
export function directionLue() {
  try { const v = JSON.parse(localStorage.getItem(CLE_DIRECTION) || 'null'); return DIRECTIONS.includes(v) ? v : ''; } catch (_) { return ''; }
}
export function poserDirection(id) {
  const v = DIRECTIONS.includes(id) ? id : '';
  if (v && !chargees.has(v)) { chargees.add(v); try { FEUILLES[v]().catch(() => chargees.delete(v)); } catch (_) { chargees.delete(v); } }
  try { const r = document.documentElement; if (v) r.setAttribute('data-vrm-direction', v); else r.removeAttribute('data-vrm-direction'); } catch (_) { /* sans document */ }
  return v;
}
export function choisirDirection(id) {
  const v = poserDirection(id);
  try { if (v) localStorage.setItem(CLE_DIRECTION, JSON.stringify(v)); else localStorage.removeItem(CLE_DIRECTION); } catch (_) { /* navigation privée */ }
  return v;
}
if (typeof document !== 'undefined') poserDirection(directionLue());
