// ── src/clavierVisible.js — LE CLAVIER EST-IL VRAIMENT LÀ ? (2 janv., capture iPhone de Julien : « on ne comprend rien ») ──
// Safari peut garder la zone visible RÉDUITE (`visualViewport.height`) une fois le clavier refermé, sans plus rien annoncer : la
// conversation restait à la moitié de l'écran, la liste dépassait dessous, les feuilles flottaient. Le clavier n'est donc cru que si
// un champ à clavier a le focus ET que la zone visible a vraiment perdu de la hauteur. Une seule règle, tous la lisent.
const SANS_CLAVIER = /^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i;
export function champAClavier(el) {
  if (!el) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  return el.tagName === 'INPUT' && !SANS_CLAVIER.test(el.type || '');
}
// { h, y } (px de la zone visible) tant que le clavier est là ; null sinon.
export function zoneAuDessusDuClavier(seuil = 80) {
  if (typeof window === 'undefined') return null;
  const vv = window.visualViewport; if (!vv || !champAClavier(document.activeElement)) return null;
  const h = Math.round(vv.height), y = Math.max(0, Math.round(vv.offsetTop || 0));
  return (window.innerHeight || 0) - h > seuil ? { h, y } : null;
}
// Hauteur masquée en bas par le clavier, 0 sans clavier.
export function hauteurClavier() {
  const z = zoneAuDessusDuClavier(); if (!z) return 0;
  const bas = Math.round(window.innerHeight - z.h - z.y);
  return bas > 80 ? bas : 0;
}
// `f` est rappelé à chaque changement possible : zone visible, focus pris ou rendu. Rend la fonction d'arrêt.
export function suivreClavier(f) {
  if (typeof window === 'undefined') return () => {};
  const vv = window.visualViewport; let t = 0;
  const tard = () => { clearTimeout(t); t = setTimeout(f, 60); };   // (le focus passe d'un champ à l'autre : on juge après)
  if (vv) { vv.addEventListener('resize', f); vv.addEventListener('scroll', f); }
  document.addEventListener('focusin', f, true); document.addEventListener('focusout', tard, true);
  f();
  return () => { clearTimeout(t); if (vv) { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); }
    document.removeEventListener('focusin', f, true); document.removeEventListener('focusout', tard, true); };
}
