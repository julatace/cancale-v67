// ── src/natif/clavierMenus.js — un `role="menu"` se parcourt aux FLÈCHES, partout (12 déc., lot accessibilite) ──────────
// WAI-ARIA, motif « menu » : ↓ ↑ passent au choix suivant / précédent (en boucle), Début / Fin au premier / dernier. Mesuré
// avant : dans les menus de la barre d'outils (Annonces → « Ancienneté », « Trier », « Plus »…), ↓ ne bougeait pas — seul Tab
// avançait, alors que le lecteur d'écran annonce « menu » et invite aux flèches. Un écouteur sur le document (une fois) : un
// menu qui gère déjà ses flèches les annule (`preventDefault`) et n'est pas touché ici.
export function flechesMenu(e) {
  if (!e || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return false;
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return false;
  const t = e.target;
  const menu = t && t.closest ? t.closest('[role="menu"], [role="menubar"]') : null; if (!menu) return false;
  if (t.matches && t.matches('input, textarea, select, [contenteditable="true"]')) return false;
  const xs = [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]')]
    .filter((x) => x.closest('[role="menu"], [role="menubar"]') === menu && x.getClientRects().length && x.getAttribute('aria-disabled') !== 'true' && !x.disabled);
  if (!xs.length) return false;
  e.preventDefault();
  const i = xs.indexOf(document.activeElement);
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? xs.length - 1 : e.key === 'ArrowDown' ? (i + 1) % xs.length : (i <= 0 ? xs.length - 1 : i - 1);
  try { xs[j].focus(); } catch (_) {}
  return true;
}

let pose = false;
export function poserFlechesMenus() {
  if (pose || typeof document === 'undefined') return;
  pose = true;
  document.addEventListener('keydown', flechesMenu);
}
poserFlechesMenus();
