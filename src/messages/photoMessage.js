// ═══════════════════════════════════════════════════════════════════════════
// UNE PHOTO POUR UNE CONVERSATION (23 déc., ext. 5.784 `photomessage` — Julien : « envoyer une photo, absolument tout »)
// ═══════════════════════════════════════════════════════════════════════════
// Chargé à la demande (le choix d'une photo), jamais au démarrage. Dans le NAVIGATEUR seulement (§2.9 : aucune clé, aucun
// service) : l'image est redessinée (orientation de l'appareil respectée), réduite à 1 600 px de côté au plus, en JPEG, la
// qualité baissée par paliers jusqu'à tenir sous `PHOTO_OCTETS_MAX` ; son empreinte SHA-256 voyage avec la commande
// (l'extension vérifie que la ligne n'a pas changé). Une image illisible ou trop lourde même compressée ⇒ une erreur NOMMÉE.
export const PHOTO_COTE_MAX = 1600;
export const PHOTO_OCTETS_MAX = 1200000;   // sous la borne de la règle (1 500 000, src/aDistance.js `ADIST_PHOTO_OCTETS`)
const QUALITES = [0.82, 0.72, 0.62, 0.52];

export async function sha256Hex(u8) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', u8));
  return Array.from(h, (x) => x.toString(16).padStart(2, '0')).join('');
}
export function base64DeOctets(u8) {
  let s = '';
  for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
  return btoa(s);
}
// La taille qui tient dans `max` de côté, proportions gardées (jamais agrandie).
export function tailleReduite(w, h, max = PHOTO_COTE_MAX) {
  const W = Math.max(1, Math.round(Number(w) || 0)), H = Math.max(1, Math.round(Number(h) || 0));
  const k = Math.min(1, max / Math.max(W, H));
  return { w: Math.max(1, Math.round(W * k)), h: Math.max(1, Math.round(H * k)) };
}
async function decoder(fichier) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(fichier, { imageOrientation: 'from-image' }); } catch (_) { /* Safari ancien : l'élément image */ }
  }
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
const versBlob = (c, q) => new Promise((ok) => { try { c.toBlob((b) => ok(b), 'image/jpeg', q); } catch (_) { ok(null); } });

// Rend { b64, t, n, h, w, hPx } ou lève Error('illisible' | 'trop-lourde').
export async function compresserPhoto(fichier) {
  if (!fichier || !/^image\//.test(String(fichier.type || 'image/'))) throw new Error('illisible');
  let img = null;
  try { img = await decoder(fichier); } catch (_) { img = null; }
  const w0 = img && (img.width || img.naturalWidth), h0 = img && (img.height || img.naturalHeight);
  if (!img || !w0 || !h0) throw new Error('illisible');
  const { w, h } = tailleReduite(w0, h0);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('illisible');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);   // une photo PNG transparente : fond blanc (le JPEG n'a pas d'alpha)
  g.drawImage(img, 0, 0, w, h);
  try { if (img.close) img.close(); } catch (_) {}
  for (const q of QUALITES) {
    const b = await versBlob(c, q);
    if (!b) continue;
    if (b.size <= PHOTO_OCTETS_MAX) {
      const u8 = new Uint8Array(await b.arrayBuffer());
      return { b64: base64DeOctets(u8), t: 'image/jpeg', n: u8.length, h: await sha256Hex(u8), w, hPx: h };
    }
  }
  throw new Error('trop-lourde');
}
// Une photo d'annonce que l'EXTENSION ira lire (vinted.net seulement — la même règle que la commande).
export const RE_PHOTO_ANNONCE = /^https:\/\/[a-z0-9-]+\.vinted\.net\/[^\s"'<>\\]{4,500}$/i;
export function photosAnnonceSures(liste) {
  const out = [];
  for (const p of Array.isArray(liste) ? liste : []) {
    const u = typeof p === 'string' ? p : (p && (p.full_size_url || p.url)) || '';
    if (RE_PHOTO_ANNONCE.test(u) && !out.includes(u)) out.push(u);
    if (out.length >= 12) break;
  }
  return out;
}
