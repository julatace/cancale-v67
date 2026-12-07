// ══════════════════════════════════════════════════════════════════════════════
//  LA MARQUE POSÉE EN DERNIER, PUIS RELUE SUR CE QUE LE SITE SERVIRA (2 déc. 2026, lot marque-irreprochable)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (2 déc.) : l'APP fait les retouches, la marque se pose EN DERNIER, juste avant l'envoi, puis se RELIT. Après elle, il
// ne reste que la recompression du site. Ce module fournit le simulateur du NAVIGATEUR (page ou Web Worker) que
// `marquerVerifie` (src/enAttente/filigraneCle.js, LA règle) appelle : l'export de l'app (JPEG à SA qualité), puis chaque forme
// servie par les sites — Vinted f800 JPEG ≈ 80 (mesuré en base : grand côté 800), Leboncoin ≈ 640 et Vestiaire WebP w=1024
// (hypothèses : hôtes d'images injoignables depuis la machine de travail). Un navigateur qui n'encode pas le WebP (Safari)
// saute cette forme (mesuré : le WebP est la forme qui demande le plus de renfort). Une photo qui ne se relit pas sur TOUTES ces formes, même renforcée, n'est pas
// rendue marquée (l'appelant le dit) : jamais une photo « marquée » sans preuve.
import { marquerVerifie, cleValide, idValide } from './filigraneCle.js';

// (7 déc.) Relues à 0,70, SOUS la qualité supposée des sites (≈ 80, non mesurée) : une marge contre l'encodeur du site, qui n'est pas
// celui du navigateur (mesuré au banc : relue à 0,80/0,75, 2 photos « Améliorer » sur 24 tombaient sous Pillow q70 / WebP 75).
export const FORMES_SITES_MARQUE = Object.freeze([Object.freeze({ long: 800, q: 0.7 }), Object.freeze({ long: 640, q: 0.7 }), Object.freeze({ court: 1024, q: 0.7, type: 'image/webp' })]);

const toile = (w, h) => {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
const enBlob = (c, q, type = 'image/jpeg') => (typeof c.convertToBlob === 'function' ? c.convertToBlob({ type, quality: q }) : new Promise((ok) => c.toBlob(ok, type, q)));
async function decoder(blob) {
  const bm = await createImageBitmap(blob);
  const w = bm.width, h = bm.height, c = toile(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bm, 0, 0); try { bm.close && bm.close(); } catch (_) {}
  return { c, w, h, rgba: g.getImageData(0, 0, w, h).data };
}
// (7 déc.) La MARGE de bruit : chaque forme est relue après un bruit uniforme d'écart-type BRUIT_MARGE niveaux (tiré d'une
// graine fixe, le même à chaque fois). L'encodeur et le redimensionnement du site ne sont pas ceux du navigateur (mesuré au banc :
// une photo relue juste au-dessus du seuil dans Chrome tombait sous Pillow) : une photo qui ne se relit qu'au ras du seuil est
// renforcée au pas suivant.
export const BRUIT_MARGE = 2.5;
export function bruiter(rgba, sigma = BRUIT_MARGE) {
  if (!(sigma > 0)) return rgba;
  const a = sigma * Math.sqrt(3); let x = 0x9e3779b9 | 0;
  for (let i = 0; i < rgba.length; i++) {
    if ((i & 3) === 3) continue;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    rgba[i] = Math.max(0, Math.min(255, Math.round(rgba[i] + ((x >>> 0) / 4294967296 * 2 - 1) * a)));
  }
  return rgba;
}
// Le simulateur : (px, w, h) ⇒ [{ rgba, w, h }] — l'export de l'app à `qExport`, puis chaque forme du site.
export function simulateurSites(qExport = 0.86, formes = FORMES_SITES_MARQUE) {
  return async (px, w, h) => {
    const c = toile(w, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0);
    const exp = await decoder(await enBlob(c, qExport));
    const out = [];
    for (const f of formes) {
      const k = Math.min(1, f.court ? f.court / Math.min(exp.w, exp.h) : f.long / Math.max(exp.w, exp.h)), W = Math.max(1, Math.round(exp.w * k)), H = Math.max(1, Math.round(exp.h * k));
      const s = toile(W, H), g = s.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(exp.c, 0, 0, W, H);
      const b = await enBlob(s, f.q, f.type || 'image/jpeg');
      if (!b || (f.type && b.type !== f.type)) continue;   // forme que ce navigateur n'encode pas
      const v = await decoder(b);
      out.push({ rgba: bruiter(v.rgba), w: v.w, h: v.h });
    }
    return out;
  };
}
// Marque des pixels FINIS (en place) et la vérifie sur l'export et les formes des sites. Rend le résultat de `marquerVerifie`.
export async function marquerPixelsVerifies(px, w, h, { cle, id, qExport = 0.86, geometrie = null } = {}) {
  if (!cleValide(cle) || !idValide(Number(id))) return { ok: false, raison: 'parametres' };
  return marquerVerifie(px, w, h, { cle, id: Number(id), geometrie, simuler: simulateurSites(qExport) });
}
