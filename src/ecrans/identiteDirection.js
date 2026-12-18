// ── LA DIRECTION D'IDENTITÉ DES ESPACES DE SITE (18 déc.) — module sans dépendance, lu aussi par la coque (App.jsx) ───────────
// Trois propositions à Julien (src/ecrans/IdentiteSite.jsx) : A « Enseigne », B « Carte de membre », C « Vitrine ». Une branche par
// direction (claude/identite-sites-{a,b,c}-18dec) ; le réglage de banc `vrm_identite_banc` (a | b | c | aucune) choisit pour les captures.
export const DIRECTIONS_IDENTITE = Object.freeze(['a', 'b', 'c']);
export const DIRECTION_IDENTITE = 'a';
export function directionIdentite() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem('vrm_identite_banc') : null; if (v === 'aucune') return ''; if (DIRECTIONS_IDENTITE.includes(v)) return v; } catch (_) { /* rien */ }
  return DIRECTION_IDENTITE;
}
