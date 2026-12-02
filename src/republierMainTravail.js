// ════════════════════════════════════════════════════════════════════════════
//  LE TRAVAIL LOURD DE « REPUBLIER À LA MAIN », HORS DE L'INTERFACE (1er déc. 2026, republier-main)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « une application belle et pratique » — la préparation montre l'avancée en direct et l'interface ne gèle
// jamais. Ce Web Worker (module) fait les deux gestes coûteux, sur les octets que la page lui TRANSFÈRE :
//   · 'marquer'  : pose la marque à clé (src/enAttente/filigraneCle.js, LA règle — aucune copie) sur l'image DÉJÀ réglée, EN
//                  DERNIER, et la relit sur l'export et les formes des sites (2 déc. : `marquerPixelsVerifies`, renforcée si besoin) ;
//   · 'verifier' : RELIT la marque sur le JPEG PRODUIT (décodé de nouveau : ce que le téléphone enregistrera) — une vraie
//                  relecture : { etat: 'lu', id } seulement si la somme de contrôle de SA clé est juste, sinon 'rien'.
// Aucun réseau, aucune donnée gardée : un message, une réponse.
import { lireMarqueCle } from './enAttente/filigraneCle.js';
import { marquerPixelsVerifies } from './enAttente/marqueVerifiee.js';

self.onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    if (m.op === 'marquer') {
      if (typeof OffscreenCanvas !== 'function' || typeof createImageBitmap !== 'function') { self.postMessage({ n: m.n, ok: false, erreur: 'worker' }); return; }
      const px = new Uint8ClampedArray(m.rgba);
      const v = await marquerPixelsVerifies(px, m.w, m.h, { cle: m.cle, id: Number(m.id), qExport: Number(m.qExport) || 0.92 });
      if (!v.ok) { self.postMessage({ n: m.n, ok: false, erreur: 'marque ' + v.raison }); return; }
      self.postMessage({ n: m.n, ok: true, pas: v.pas, rgba: px.buffer }, [px.buffer]);
      return;
    }
    if (m.op === 'verifier') {
      const bm = await createImageBitmap(m.blob);
      const w = bm.width, h = bm.height;
      const c = new OffscreenCanvas(w, h); const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(bm, 0, 0); try { bm.close(); } catch (_) {}
      const r = lireMarqueCle(g.getImageData(0, 0, w, h).data, w, h, m.cle);
      self.postMessage({ n: m.n, ok: true, lu: r && r.etat === 'lu' ? Number(r.id) : null });
      return;
    }
    self.postMessage({ n: m.n, ok: false, erreur: 'op' });
  } catch (e) { self.postMessage({ n: m.n, ok: false, erreur: String(e && e.message || e).slice(0, 80) }); }
};
