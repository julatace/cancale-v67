// ══════════════════════════════════════════════════════════════════════════════
//  LES PHOTOS UNIQUES PASSENT AUSSI PAR LA CAMÉRA DE VRM (31 déc. 2026, écran blanc de Julien)
// ══════════════════════════════════════════════════════════════════════════════
// Un ticket, un carton, une dépense, une photo dans un message, la recherche par photo : ces écrans gardent leur champ
// `<input type="file" capture>`. Au téléphone, l'ouvrir met la page derrière l'appareil d'iOS (« Utiliser la photo », et parfois une page blanche
// au retour). UNE règle, posée une fois (src/main.jsx) : au téléphone, si la page a sa caméra, le toucher ouvre le viseur du studio ; la photo est
// remise AU MÊME champ, qui la traite comme avant. Caméra refusée ⇒ le viseur le dit et propose la photothèque. À l'ordinateur, rien ne change.
import { cameraNative, cameraDirectPossible } from './camera.js';

let rate = false, ouvert = false;   // `rate` : le viseur n'a pas pu se charger (réseau coupé) ⇒ le champ d'origine s'ouvre au toucher suivant
export const aIntercepter = (champ) => !!(champ && champ.matches && champ.matches('input[type="file"][capture]') && !champ.disabled && !rate && cameraNative() && cameraDirectPossible());

export function remettre(champ, blobs) {
  const dt = new window.DataTransfer();
  blobs.forEach((b, i) => dt.items.add(b instanceof File ? b : new File([b], `photo-${i + 1}.jpg`, { type: b.type || 'image/jpeg', lastModified: Date.now() })));
  champ.files = dt.files;
  champ.dispatchEvent(new Event('change', { bubbles: true }));
}
async function ouvrir(champ) {
  if (ouvert) return; ouvert = true;
  const hote = document.createElement('div'); hote.setAttribute('data-appareil-partout', ''); hote.style.cssText = 'position:fixed;inset:0;z-index:19199;background:#000';
  document.body.appendChild(hote);
  let racine = null;
  const fin = () => { ouvert = false; try { if (racine) racine.unmount(); } catch (_) {} hote.remove(); };
  try {
    const [R, D, S] = await Promise.all([import('react'), import('react-dom/client'), import('./Studio.jsx').catch(() => import('./Studio.jsx'))]);
    racine = D.createRoot(hote);
    racine.render(R.createElement(S.Viseur, { ouvert: true, reste: champ.multiple ? Infinity : 1, onFermer: () => setTimeout(fin, 0),
      onTerminer: (l) => { const b = (l || []).map((x) => x && x.blob).filter(Boolean); setTimeout(() => { fin(); if (b.length) remettre(champ, b); }, 0); } }));
  } catch (_) { rate = true; fin(); }
}
export function poserAppareilPartout(doc = document) {
  const f = (e) => { if (!aIntercepter(e.target)) return; e.preventDefault(); ouvrir(e.target); };
  doc.addEventListener('click', f, true);
  return () => doc.removeEventListener('click', f, true);
}
