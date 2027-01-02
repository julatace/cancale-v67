// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LIRE VITE LA MARQUE DE VRM SUR UNE PHOTO (1er janv. 2027, v25-publier)
//  Julien : « il faut aussi que ça puisse reconnaître avec le filigrane ». Des centaines de photos en vrac : la lecture complète (tours,
//  recadrages : src/enAttente/filigraneCle.js `lireMarqueCle`) prend plusieurs secondes par photo SANS marque. Ici la photo entière
//  seule, droite ou réduite : ~0,1 s. Rien lu n'est jamais une preuve d'absence ; un identifiant lu, lui, en est une (borne 10^−10).
//  Dans un worker (l'écran ne gèle pas), sinon dans la page, la main rendue entre deux photos.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { lireMarqueV3 } from './enAttente/filigraneCle.js';

export const COTE_RAPIDE = 1600;
export function lireOctets(data, w, h, cle) { const r = lireMarqueV3(data, w, h, cle, { recadrage: false, rotations: false }); return r && r.etat === 'lu' ? { etat: 'lu', id: Number(r.id) } : { etat: 'rien' }; }

let _w; let _n = 0; const attentes = new Map();
function travailleur() {
  if (_w !== undefined) return _w;
  _w = null;
  try {
    if (typeof Worker === 'function' && typeof OffscreenCanvas !== 'undefined') {
      _w = new Worker(new URL('./marqueRapide.worker.js', import.meta.url), { type: 'module' });
      _w.onmessage = (e) => { const d = e.data || {}; const f = attentes.get(d.n); if (f) { attentes.delete(d.n); f(d.r); } };
      // Le worker ne répond plus : chaque photo en attente est relue DANS la page (undefined), jamais comptée « sans marque ».
      _w.onerror = () => { const l = [...attentes.values()]; attentes.clear(); try { _w.terminate(); } catch (_) {} _w = null; for (const f of l) f(undefined); };
    }
  } catch (_) { _w = null; }
  return _w;
}
async function ici(blob, cle) {
  let url = '';
  try {
    url = URL.createObjectURL(blob);
    const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const k = Math.min(1, COTE_RAPIDE / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
    await new Promise((ok) => setTimeout(ok, 0));
    return lireOctets(g.getImageData(0, 0, w, h).data, w, h, cle);
  } catch (_) { return null; } finally { try { if (url) URL.revokeObjectURL(url); } catch (_) {} }
}
// `source` : un fichier, un Blob ou une dataURL. Rend { etat: 'lu', id } · { etat: 'rien' } · null (photo illisible : pas su).
export async function lireMarqueRapide(source, cle) {
  let blob = source;
  if (typeof source === 'string') { try { blob = await (await fetch(source)).blob(); } catch (_) { return null; } }
  if (!blob || typeof blob.size !== 'number') return null;
  const w = travailleur();
  if (w) {
    const r = await new Promise((ok) => { const n = ++_n; attentes.set(n, ok); try { w.postMessage({ n, blob, cle }); } catch (_) { attentes.delete(n); ok(undefined); } });
    if (r !== undefined) return r;
  }
  return ici(blob, cle);
}
