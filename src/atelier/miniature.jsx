// ══════════════════════════════════════════════════════════════════════════════
//  LES VIGNETTES DES PHOTOS PRISES (31 déc. 2026, écran blanc de Julien après l'appareil photo)
// ══════════════════════════════════════════════════════════════════════════════
// Une photo de téléphone (12 millions de points et plus) montrée telle quelle dans une case de 48 px se décode EN ENTIER :
// largeur × hauteur × 4 octets, soit 48 Mo par photo de 4032 × 3024. Quinze cases ⇒ plus de 700 Mo pour des timbres, sur un
// appareil où le système coupe une page trop lourde. Chaque case montre donc une copie de 240 px (≈ 0,2 Mo décodée), faite UNE
// fois par photo, une à la fois, gardée avec la photo (WeakMap : elle part avec elle). La photo d'origine n'est jamais touchée.
import React from 'react';

export const COTE_MINI = 240;
const minis = new WeakMap();      // Blob -> Promise<dataURL | ''>
let file = Promise.resolve();     // une photo décodée à la fois

const parImage = (blob) => new Promise((ok) => {
  const u = URL.createObjectURL(blob); const i = new Image();
  const fin = (x) => { clearTimeout(t); URL.revokeObjectURL(u); ok(x); };
  const t = setTimeout(() => fin(null), 15000);
  i.onload = () => fin(i); i.onerror = () => fin(null); i.src = u;
});
async function fabriquer(blob) {
  let src = null;
  try {
    if (typeof createImageBitmap === 'function') {
      // `resizeWidth` seul garde le rapport. Un décodage qui ne répond jamais (vu sur iPhone) retombe sur <img>.
      src = await Promise.race([createImageBitmap(blob, { resizeWidth: COTE_MINI, resizeQuality: 'medium', imageOrientation: 'from-image' }).catch(() => null), new Promise((r) => setTimeout(() => r(null), 8000))]);
    }
  } catch (_) { src = null; }
  if (!src) src = await parImage(blob);
  if (!src) return '';
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight; if (!(w > 0 && h > 0)) return '';
  const k = Math.min(1, COTE_MINI / Math.min(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  try { const g = cv.getContext('2d', { alpha: false }); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.8); }
  catch (_) { return ''; } finally { try { if (src.close) src.close(); } catch (_) {} cv.width = 0; cv.height = 0; }
}
// La vignette d'une photo : une dataURL, ou '' (illisible). Jamais une exception.
export function miniatureDe(blob) {
  if (!(blob instanceof Blob)) return Promise.resolve('');
  let p = minis.get(blob);
  if (!p) { p = file.then(() => fabriquer(blob)).catch(() => ''); file = p; minis.set(blob, p); }
  return p;
}
// `<Miniature blob={photo} secours={adresse}/>` : la vignette dès qu'elle est prête ; `secours` seulement si elle est impossible.
export function Miniature({ blob, secours = '', ...reste }) {
  const [vue, setVue] = React.useState({ blob: null, src: '' });
  React.useEffect(() => {
    let vivant = true;
    if (blob instanceof Blob) miniatureDe(blob).then((u) => { if (vivant) setVue({ blob, src: u || secours || '' }); });
    return () => { vivant = false; };
  }, [blob]); // eslint-disable-line react-hooks/exhaustive-deps
  const src = blob instanceof Blob ? (vue.blob === blob ? vue.src : '') : secours;
  return src ? <img src={src} alt="" draggable="false" decoding="async" data-miniature="" {...reste}/> : <span className="vrm-mini-attente" aria-hidden="true" data-miniature-attente=""/>;
}
