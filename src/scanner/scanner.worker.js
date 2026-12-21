// ════════════════════════════════════════════════════════════════════════════
//  « SCANNER UNE PHOTO » — LA LECTURE HORS DE L'INTERFACE (20 déc. 2026, lot scanner-filigrane)
// ════════════════════════════════════════════════════════════════════════════
// Le décodage de la marque à clé compare 2^20 mots de code par essai : une à deux secondes par photo sans marque. Ce Web
// Worker (module) décode la photo (OffscreenCanvas) et lit LA règle (src/scanner/regle.js `lirePhoto`) : l'écran ne gèle
// jamais. Aucun réseau, aucune donnée gardée : un message, une réponse.
import { lirePhoto } from './regle.js';

self.onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    const bm = await createImageBitmap(m.blob);
    const w = bm.width, h = bm.height;
    const c = new OffscreenCanvas(w, h); const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bm, 0, 0); try { bm.close(); } catch (_) {}
    self.postMessage({ n: m.n, ok: true, lecture: lirePhoto(g.getImageData(0, 0, w, h).data, w, h, m.cle) });
  } catch (e) { self.postMessage({ n: m.n, ok: true, lecture: { erreur: 'illisible' } }); }
};
