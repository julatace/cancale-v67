// ── src/natif/pisteBanc.js — les TROIS PISTES visuelles proposées à Julien (4 déc. 2026), derrière un drapeau de BANC ─────────
// Julien : « tu vas me corriger ce style, le site est moche et ne ressemble à rien, je veux que ça soit mieux ».
// Étape 1 seulement : trois pistes nettement différentes, appliquées au VRAI code, à regarder sur captures avant qu'il choisisse.
// Une piste = `data-piste` ∈ { a, b, c } sur la racine, posé SEULEMENT si `localStorage.vrm_piste_banc` le dit. Aucun écran,
// aucun réglage ne pose cette clé : en production rien ne change et aucune feuille de piste n'est chargée (import à la demande).
// Bancs : scripts/bancs/style-pistes.cjs ; captures : docs/lancement/style-pistes/.
export const CLE_PISTE = 'vrm_piste_banc';
export const PISTES = Object.freeze(['a', 'b', 'c']);
let lue = null;
export function pisteBanc() {
  if (lue !== null) return lue;
  try { const v = localStorage.getItem(CLE_PISTE); lue = PISTES.includes(v) ? v : ''; } catch (_) { lue = ''; }
  return lue;
}
const FEUILLES = {
  a: () => Promise.all([import('./pistes/communs.css'), import('./pistes/piste-a.css')]),
  b: () => Promise.all([import('./pistes/communs.css'), import('./pistes/piste-b.css')]),
  c: () => Promise.all([import('./pistes/communs.css'), import('./pistes/piste-c.css')]),
};
if (typeof document !== 'undefined') {
  const p = pisteBanc();
  if (p) { try { document.documentElement.setAttribute('data-piste', p); FEUILLES[p]().catch(() => {}); } catch (_) { /* sans document */ } }
}
