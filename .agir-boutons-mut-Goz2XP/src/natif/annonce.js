// ── src/natif/annonce.js — dire un résultat au lecteur d'écran QUAND une feuille modale est ouverte (12 déc., lot accessibilite) ──
// L'île (src/natif/Ile.jsx) annonce par SA zone `role="status"` posée hors des feuilles. Une feuille `aria-modal="true"` rend tout
// ce qui est dehors inerte pour le lecteur d'écran (Chrome et VoiceOver l'élaguent de l'arbre d'accessibilité) : « Envoyé »,
// « Copié », une erreur, dits pendant qu'une feuille est ouverte, n'étaient JAMAIS lus. Ici : une zone `role="status"` cachée à
// l'œil (`vrm-sr-seul`) posée DANS la feuille du dessus, vide d'abord (une zone créée avec son texte n'est pas annoncée), puis
// remplie. Rien ne change à l'écran.
const MODALE = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';

export function modaleDuDessus() {
  if (typeof document === 'undefined') return null;
  try {
    const xs = [...document.querySelectorAll(MODALE)].filter((x) => x.getClientRects().length && !x.closest('[inert]'));
    return xs[xs.length - 1] || null;
  } catch (_) { return null; }
}

export function annoncerDansModale(texte) {
  const t = String(texte || '').trim();
  const m = t ? modaleDuDessus() : null;
  if (!m) return false;
  let z = null;
  try { z = [...m.children].find((x) => x.hasAttribute('data-n-annonce')) || null; } catch (_) { z = null; }
  const poser = () => { if (!z) return; z.textContent = ''; setTimeout(() => { if (z.isConnected) z.textContent = t; }, 60); };
  if (z) { poser(); return true; }
  try {
    z = document.createElement('div');
    z.setAttribute('data-n-annonce', '');
    z.setAttribute('role', 'status');
    z.setAttribute('aria-live', 'polite');
    z.setAttribute('aria-atomic', 'true');
    z.className = 'vrm-sr-seul';
    m.appendChild(z);
    setTimeout(poser, 120);
    return true;
  } catch (_) { return false; }
}
