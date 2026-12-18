// ── LA DIRECTION D'IDENTITÉ DES ESPACES DE SITE (18 déc.) — module sans dépendance, lu aussi par la coque (App.jsx) ───────────
// A « Enseigne » est la direction choisie (B et C, proposées le 18 déc., sont retirées). Le réglage de banc `vrm_identite_banc`
// (a | aucune) choisit pour les captures : « aucune » montre l'écran sans bloc d'identité (l'avant).
export const DIRECTIONS_IDENTITE = Object.freeze(['a']);
export const DIRECTION_IDENTITE = 'a';
export function directionIdentite() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem('vrm_identite_banc') : null; if (v === 'aucune') return ''; if (DIRECTIONS_IDENTITE.includes(v)) return v; } catch (_) { /* rien */ }
  return DIRECTION_IDENTITE;
}
