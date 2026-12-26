// ════════════════════════════════════════════════════════════════════════════
//  LES PHOTOS VÉRIFIÉES AVANT L'ENVOI (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « photos vérifiées avant l'envoi (netteté, carré, principale sur fond neutre — traitement LOCAL) ».
//  · Tout se calcule DANS le navigateur, sur les pixels (aucun envoi, aucune IA payante, §2.9).
//  · Taille : eBay demande au moins 500 px sur le plus grand côté (règles photos d'eBay :
//    https://www.ebay.com/help/policies/listing-policies/picture-policy?id=4370).
//  · Netteté : variance du laplacien sur l'image réduite à 256 px (mesure classique de flou) ; en dessous du seuil,
//    « peut-être floue » — un CONSEIL, jamais un blocage (une photo sombre peut tromper la mesure : c'est dit « à vérifier »).
//  · Carré : rapport des côtés entre 0,95 et 1,05.
//  · Fond neutre (photo principale seulement) : la bordure (8 % de chaque côté) est peu saturée et peu contrastée.
// Les fonctions de mesure sont PURES (elles reçoivent des pixels RGBA) ; `verifierPhoto` lit une image avec un canvas.
// ════════════════════════════════════════════════════════════════════════════

export const COTE_MIN_EBAY = 500;
export const SEUIL_NETTETE = 60;          // variance du laplacien (niveaux 0–255) sur 256 px
export const SEUIL_SATURATION = 0.18;
export const SEUIL_ECART_FOND = 28;
export const COTE_ANALYSE = 256;

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

// Variance du laplacien (4 voisins) d'une image RGBA w×h.
export function nettete(px, w, h) {
  if (!px || w < 3 || h < 3) return null;
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = lum(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
  let s = 0, s2 = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
    s += l; s2 += l * l; n++;
  }
  const m = s / n;
  return s2 / n - m * m;
}

// Le fond (la bordure) : saturation moyenne et écart-type de la luminance.
export function fond(px, w, h, part = 0.08) {
  if (!px || w < 4 || h < 4) return null;
  const bx = Math.max(1, Math.round(w * part)), by = Math.max(1, Math.round(h * part));
  let sat = 0, s = 0, s2 = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x >= bx && x < w - bx && y >= by && y < h - by) continue;
    const i = (y * w + x) * 4; const r = px[i], g = px[i + 1], b = px[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sat += mx === 0 ? 0 : (mx - mn) / mx;
    const L = lum(r, g, b); s += L; s2 += L * L; n++;
  }
  const m = s / n;
  return { saturation: sat / n, ecart: Math.sqrt(Math.max(0, s2 / n - m * m)) };
}

// Le verdict d'UNE photo à partir de ses mesures. `principale` : la 1re photo (le fond n'est jugé que pour elle).
export function verdictPhoto({ largeur, hauteur, nettete: nt = null, fond: fd = null, principale = false } = {}) {
  const points = [];
  const w = Number(largeur), h = Number(hauteur);
  if (!(w > 0 && h > 0)) return { ok: null, points: [{ cle: 'illisible' }] };
  if (Math.max(w, h) < COTE_MIN_EBAY) points.push({ cle: 'petite', valeur: Math.max(w, h) });
  const r = w / h;
  if (r < 0.95 || r > 1.05) points.push({ cle: 'pasCarree' });
  if (nt != null && nt < SEUIL_NETTETE) points.push({ cle: 'floue' });
  if (principale && fd && (fd.saturation > SEUIL_SATURATION || fd.ecart > SEUIL_ECART_FOND)) points.push({ cle: 'fond' });
  return { ok: points.length === 0, points };
}

// Lit une image (URL, Blob, ImageBitmap) et rend son verdict, ou { ok: null } si elle n'a pas pu être lue (jamais « bonne »).
export async function verifierPhoto(source, { principale = false } = {}) {
  try {
    if (typeof document === 'undefined') return { ok: null, points: [{ cle: 'illisible' }] };
    let bm = source;
    if (typeof source === 'string') {
      const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async'; img.src = source;
      await img.decode(); bm = img;
    } else if (source && typeof source.width !== 'number' && typeof createImageBitmap === 'function') bm = await createImageBitmap(source);
    const W = bm.naturalWidth || bm.width, H = bm.naturalHeight || bm.height;
    const k = Math.min(1, COTE_ANALYSE / Math.max(W, H));
    const c = document.createElement('canvas'); c.width = Math.max(3, Math.round(W * k)); c.height = Math.max(3, Math.round(H * k));
    const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(bm, 0, 0, c.width, c.height);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    return verdictPhoto({ largeur: W, hauteur: H, nettete: nettete(px, c.width, c.height), fond: principale ? fond(px, c.width, c.height) : null, principale });
  } catch (_) { return { ok: null, points: [{ cle: 'illisible' }] }; }
}
