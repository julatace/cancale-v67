// « PHOTOS EN VRAC » — LA LECTURE D'UNE PHOTO HORS DE L'INTERFACE (23 déc. 2026). Un message (le fichier), trois réponses au
// rythme des VRAIS calculs : 'vignette' (la miniature), 'empreinte', 'marque'. Aucun réseau, rien de gardé.
import { calculerEmpreinte, lireSeparateur } from './calculs.js';

const octets = (bm, w, h) => { const c = new OffscreenCanvas(w, h); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, w, h); return { c, data: g.getImageData(0, 0, w, h).data, w, h }; };
self.onmessage = async (ev) => {
  const m = ev.data || {};
  const dire = (etape, x) => self.postMessage({ n: m.n, etape, ...x });
  try {
    const bm = await createImageBitmap(m.blob);
    const W = bm.width, H = bm.height;
    const kv = Math.min(1, 240 / Math.max(W, H)); const v = octets(bm, Math.max(1, Math.round(W * kv)), Math.max(1, Math.round(H * kv)));
    const vig = await v.c.convertToBlob({ type: 'image/jpeg', quality: 0.78 });
    dire('vignette', { vignette: vig, w: W, h: H });
    const kp = Math.min(1, 96 / Math.max(W, H)); const p = octets(bm, Math.max(3, Math.round(W * kp)), Math.max(3, Math.round(H * kp)));
    dire('empreinte', { emp: calculerEmpreinte(p) });
    const kg = Math.min(1, 1600 / Math.max(W, H)); const g = octets(bm, Math.round(W * kg), Math.round(H * kg));
    try { bm.close(); } catch (_) {}
    dire('marque', { sep: lireSeparateur(g), fin: true });
  } catch (_) { dire('erreur', { fin: true }); }
};
