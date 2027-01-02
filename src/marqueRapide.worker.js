// (1er janv. 2027, v25-publier) La lecture rapide de la marque, hors de l'interface : src/marqueRapide.js. Aucun réseau, rien de gardé.
import { lireMarqueV3 } from './enAttente/filigraneCle.js';
const COTE = 1600;   // = COTE_RAPIDE (src/marqueRapide.js)
self.onmessage = async (ev) => {
  const m = ev.data || {}; let r = null;
  try {
    const bm = await createImageBitmap(m.blob); const k = Math.min(1, COTE / Math.max(bm.width, bm.height));
    const w = Math.round(bm.width * k), h = Math.round(bm.height * k); const c = new OffscreenCanvas(w, h); const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bm, 0, 0, w, h); try { bm.close(); } catch (_) {}
    const x = lireMarqueV3(g.getImageData(0, 0, w, h).data, w, h, m.cle, { recadrage: false, rotations: false });
    r = x && x.etat === 'lu' ? { etat: 'lu', id: Number(x.id) } : { etat: 'rien' };
  } catch (_) { r = null; }
  self.postMessage({ n: m.n, r });
};
