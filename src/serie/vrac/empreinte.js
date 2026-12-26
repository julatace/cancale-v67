// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — L'EMPREINTE D'UNE PHOTO, CALCULÉE ICI (23 déc. 2026, photos-en-vrac)
//  Module PUR (aucun DOM) : les octets RGBA d'une PETITE copie de la photo (≈ 96 px) ⇒ une empreinte, sans IA ni clé :
//   · `hash`  : l'empreinte de forme (dHash 9×8 ⇒ 64 bits, en deux entiers) — deux vues proches d'un même article se ressemblent ;
//   · `hist`  : les couleurs de l'ARTICLE (le fond lu sur les bords est écarté) — 16 teintes × 2 saturations + 4 gris ;
//   · `uni`   : une photo quasi uniforme (une feuille blanche, la main sur l'objectif) — l'« intercalaire » qui sépare deux articles.
//  Rien n'est envoyé : ces nombres restent dans le navigateur (et dans le brouillon de l'appareil).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const COTE_EMPREINTE = 96;
const NB_TEINTES = 16, NB = NB_TEINTES * 2 + 4;
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

function rgbVersHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 1e-6) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, mx > 0 ? d / mx : 0, mx];
}

export function empreinte(rgba, w, h) {
  if (!rgba || !(w > 2) || !(h > 2)) return null;
  // 1. dHash : 9×8 moyennes de luminance, chaque case comparée à sa voisine de droite.
  const G = new Float32Array(72); const nG = new Float32Array(72);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const gx = Math.min(8, Math.floor((x * 9) / w)), gy = Math.min(7, Math.floor((y * 8) / h));
    G[gy * 9 + gx] += lum(rgba[i], rgba[i + 1], rgba[i + 2]); nG[gy * 9 + gx]++;
  }
  for (let k = 0; k < 72; k++) G[k] = nG[k] ? G[k] / nG[k] : 0;
  let h0 = 0, h1 = 0;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const bit = G[y * 9 + x] > G[y * 9 + x + 1] ? 1 : 0; const k = y * 8 + x; if (k < 32) h0 |= bit << k; else h1 |= bit << (k - 32); }
  // 2. Le fond : la médiane des bords (4 %) ; un pixel proche du fond n'entre pas dans les couleurs de l'article.
  const bord = Math.max(1, Math.round(Math.min(w, h) * 0.04)); const R = [], Gr = [], B = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x >= bord && x < w - bord && y >= bord && y < h - bord) continue; const i = (y * w + x) * 4; R.push(rgba[i]); Gr.push(rgba[i + 1]); B.push(rgba[i + 2]); }
  const med = (l) => { const s = l.slice().sort((a, b) => a - b); return s[s.length >> 1] || 0; };
  const fond = [med(R), med(Gr), med(B)];
  const hist = new Float32Array(NB); let n = 0, sL = 0, sL2 = 0, tot = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    const L = lum(r, g, b); sL += L; sL2 += L * L; tot++;
    if (Math.abs(r - fond[0]) + Math.abs(g - fond[1]) + Math.abs(b - fond[2]) < 60) continue;
    const [hh, s, v] = rgbVersHsv(r, g, b);
    let k; if (s < 0.18 || v < 0.12) k = NB_TEINTES * 2 + Math.min(3, Math.floor(v * 4)); else k = Math.min(NB_TEINTES - 1, Math.floor(hh * NB_TEINTES)) * 2 + (s > 0.55 ? 1 : 0);
    hist[k]++; n++;
  }
  const part = tot ? n / tot : 0;
  if (n) for (let k = 0; k < NB; k++) hist[k] /= n;
  const moy = tot ? sL / tot : 0; const ecart = tot ? Math.sqrt(Math.max(0, sL2 / tot - moy * moy)) : 0;
  // 3. L'intercalaire : presque rien ne se distingue du fond ET la lumière est uniforme.
  // (une paire toute noire en gros plan est uniforme aussi : seules une feuille CLAIRE ou une photo presque NOIRE comptent)
  const uni = ecart < 12 && part < 0.08 && (moy > 175 || moy < 22);
  return { hash: [h0 >>> 0, h1 >>> 0], hist: Array.from(hist, (x) => Math.round(x * 1e4) / 1e4), part: Math.round(part * 1000) / 1000, uni, lum: Math.round(moy) };
}

const bits = (x) => { x >>>= 0; let c = 0; while (x) { x &= x - 1; c++; } return c; };
export const distanceHash = (a, b) => (a && b ? (bits(a[0] ^ b[0]) + bits(a[1] ^ b[1])) / 64 : 1);
// 1 − coefficient de Bhattacharyya (0 : mêmes couleurs ; 1 : rien en commun). Une photo sans article lisible ⇒ 1.
export function distanceCouleurs(a, b) {
  if (!a || !b) return 1; let s = 0, sa = 0, sb = 0;
  for (let k = 0; k < a.length; k++) { s += Math.sqrt(a[k] * b[k]); sa += a[k]; sb += b[k]; }
  if (!(sa > 0) || !(sb > 0)) return 1;
  return Math.max(0, Math.min(1, 1 - s));
}
// La ressemblance de deux photos, combinée (0 : pareilles, 1 : rien à voir). Les couleurs de l'article pèsent plus que la forme
// (deux angles d'une même paire n'ont pas la même silhouette, mais les mêmes couleurs).
export function distanceVisuelle(e1, e2) {
  if (!e1 || !e2) return null;
  return 0.7 * distanceCouleurs(e1.hist, e2.hist) + 0.3 * distanceHash(e1.hash, e2.hash);
}
