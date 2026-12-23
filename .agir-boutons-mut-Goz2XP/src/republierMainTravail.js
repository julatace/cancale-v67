// ════════════════════════════════════════════════════════════════════════════
//  LE TRAVAIL LOURD DE « REPUBLIER À LA MAIN », HORS DE L'INTERFACE (1er déc. 2026, republier-main)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « une application belle et pratique » — la préparation montre l'avancée en direct et l'interface ne gèle
// jamais. Ce Web Worker (module) fait les deux gestes coûteux, sur les octets que la page lui TRANSFÈRE :
//   · 'marquer'  : pose la marque à clé (src/enAttente/filigraneCle.js, LA règle — aucune copie) sur l'image DÉJÀ réglée ;
//   · 'verifier' : RELIT la marque sur le JPEG PRODUIT (décodé de nouveau : ce que le téléphone enregistrera) — une vraie
//                  relecture : { etat: 'lu', id } seulement si la somme de contrôle de SA clé est juste, sinon 'rien'.
// Aucun réseau, aucune donnée gardée : un message, une réponse.
import { poserMarqueCle, lireMarqueCle } from './enAttente/filigraneCle.js';
import { reechantillonnerNet } from './republierReglages.js';

self.onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    if (m.op === 'marquer') {
      const px = new Uint8ClampedArray(m.rgba);
      const ok = poserMarqueCle(px, m.w, m.h, { cle: m.cle, id: Number(m.id) });
      self.postMessage({ n: m.n, ok, rgba: px.buffer }, [px.buffer]);
      return;
    }
    // (16 déc.) 'net' : la rotation et le zoom refaits en pixels, filtre de Lanczos (`reechantillonnerNet`) — jamais le flou
    //   bilinéaire de la toile.
    if (m.op === 'net') {
      const px = reechantillonnerNet(new Uint8ClampedArray(m.rgba), m.w, m.h, m.r);
      if (!px) { self.postMessage({ n: m.n, ok: false, erreur: 'rien' }); return; }
      self.postMessage({ n: m.n, ok: true, rgba: px.buffer }, [px.buffer]);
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
