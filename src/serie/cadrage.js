// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE CADRAGE D'UNE PHOTO D'ANNONCE — redressée, centrée sur l'article, au format de Vinted (22 déc., annonce-complete)
//  Julien : l'app vue sur TikTok « détoure, met le produit en valeur » — ici, sur l'appareil, sans aucun service.
//  Calculs PURS sur des pixels RGBA (aucun canvas) : src/serie/traitement.js les applique ; scripts/bancs/annonce-complete.cjs
//  les EXÉCUTE sur des photos dessinées (horizon penché, article décentré).
//  Ce qui ne change JAMAIS : l'article lui-même (aucun pixel de l'article n'est modifié ici : on tourne, on recadre, rien d'autre).
//   · `angleRedressement` : l'inclinaison des lignes fortes (sol, mur, bord de table) — histogramme des directions des contours,
//     repliées sur ±45° ; un pic net entre 0,8° et 12° ⇒ l'angle qui la corrige ; sinon 0 (une photo de biais voulue reste).
//   · `boiteProduit` : l'article = ce qui se distingue de la couleur du BORD ; rien de net (fond chargé, article qui remplit tout)
//     ⇒ null (on ne recadre pas au hasard).
//   · `cadreFormat` : le plus grand cadre au format voulu (4:5 ou carré) qui garde l'article entier, centré sur lui, avec une marge.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const FORMATS = Object.freeze({ '4:5': 4 / 5, '1:1': 1, '3:4': 3 / 4 });
export const FORMAT_DEFAUT = '4:5';
export const ANGLE_MIN = 0.8, ANGLE_MAX = 12;
export const SORTIE_H = 1200;
export const tailleSortie = (format) => { const r = FORMATS[format] || FORMATS[FORMAT_DEFAUT]; return r >= 1 ? { w: SORTIE_H, h: Math.round(SORTIE_H / r) } : { w: Math.round(SORTIE_H * r), h: SORTIE_H }; };

const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

// L'angle (degrés) dont il faut TOURNER la photo pour remettre ses lignes droites ; 0 si rien de net.
export function angleRedressement(rgba, w, h) {
  if (!rgba || w < 16 || h < 16) return 0;
  const L0 = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L0[i] = lum(rgba, i * 4);
  // Un flou 3×3 d'abord : un contour en escalier (photo réduite, sans lissage) ne doit pas passer pour une horizontale.
  const L = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0, n = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const yy = y + j, xx = x + k; if (yy >= 0 && yy < h && xx >= 0 && xx < w) { v += L0[yy * w + xx]; n++; } } L[y * w + x] = v / n; }
  const PAS = 0.25, N = Math.round(90 / PAS); const hist = new Float64Array(N);
  let total = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = (L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1]) - (L[i - w - 1] + 2 * L[i - 1] + L[i + w - 1]);
    const gy = (L[i + w - 1] + 2 * L[i + w] + L[i + w + 1]) - (L[i - w - 1] + 2 * L[i - w] + L[i - w + 1]);
    const m = Math.hypot(gx, gy); if (m < 40) continue;
    let a = Math.atan2(gy, gx) * 180 / Math.PI + 90;          // la direction du CONTOUR (perpendiculaire au gradient)
    a = ((a % 90) + 135) % 90 - 45;                             // repliée sur [-45, 45) : horizontales et verticales ensemble
    const b = Math.min(N - 1, Math.max(0, Math.floor((a + 45) / PAS)));
    hist[b] += m; total += m;
  }
  if (!total) return 0;
  // Lissage (±1°) puis le pic.
  const R = Math.round(1 / PAS); const lisse = new Float64Array(N);
  for (let b = 0; b < N; b++) { let v = 0; for (let k = -R; k <= R; k++) v += hist[(b + k + N) % N] * (1 - Math.abs(k) / (R + 1)); lisse[b] = v; }
  let best = 0; for (let b = 1; b < N; b++) if (lisse[b] > lisse[best]) best = b;
  const angle = best * PAS - 45 + PAS / 2;
  // Le pic doit être NET : au moins 2,5 × la moyenne (sinon : photo sans lignes droites, rien n'est tourné).
  const moyenne = lisse.reduce((a, v) => a + v, 0) / N;
  if (!(lisse[best] >= 2.5 * moyenne)) return 0;
  const abs = Math.abs(angle);
  if (abs < ANGLE_MIN || abs > ANGLE_MAX) return 0;
  return Math.round(-angle * 10) / 10;
}

// La boîte de l'article (ce qui diffère du bord), ou null. Rend { x, y, w, h } en pixels de CETTE image.
export function boiteProduit(rgba, w, h, { seuil = 42 } = {}) {
  if (!rgba || w < 8 || h < 8) return null;
  const bx = Math.max(1, Math.round(w * 0.06)), by = Math.max(1, Math.round(h * 0.06));
  const rs = [], gs = [], bs = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!(x < bx || x >= w - bx || y < by || y >= h - by)) continue;
    if ((x + y) % 3) continue;
    const i = (y * w + x) * 4; rs.push(rgba[i]); gs.push(rgba[i + 1]); bs.push(rgba[i + 2]);
  }
  // (23 déc.) la vraie médiane (deux du milieu moyennés si le nombre est pair) des PIXELS du bord — pas un montant.
  const med = (a) => { if (!a.length) return 0; a.sort((p, q) => p - q); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const fr = med(rs), fg = med(gs), fb = med(bs);
  // Le bord doit être à peu près uni : sinon (fond chargé) on ne sait pas où est l'article.
  let ecart = 0, n = 0;
  for (let k = 0; k < rs.length; k += 7) { ecart += Math.hypot(rs[k] - fr, gs[k] - fg, bs[k] - fb); n++; }
  if (n && ecart / n > seuil * 0.9) return null;
  const col = new Uint32Array(w), lig = new Uint32Array(h); let dedans = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.hypot(rgba[i] - fr, rgba[i + 1] - fg, rgba[i + 2] - fb) > seuil) { col[x]++; lig[y]++; dedans++; }
  }
  const part = dedans / (w * h);
  if (part < 0.015 || part > 0.9) return null;
  // Les bornes à 1 % de la masse de chaque côté (un grain isolé ne tire pas le cadre).
  const bornes = (t, nb) => { const q = dedans * 0.01; let a = 0, s0 = 0; while (a < nb - 1 && s0 + t[a] <= q) { s0 += t[a]; a++; } let b = nb - 1, s1 = 0; while (b > a && s1 + t[b] <= q) { s1 += t[b]; b--; } return [a, b]; };
  const [x0, x1] = bornes(col, w), [y0, y1] = bornes(lig, h);
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Le cadre (dans une image sw × sh) au rapport `ratio` (largeur / hauteur) : l'article entier, centré, avec `marge` autour ;
// sans article lu : le plus grand cadre centré. Toujours DANS l'image.
export function cadreFormat(sw, sh, boite, ratio = FORMATS[FORMAT_DEFAUT], marge = 0.14) {
  const maxW = Math.min(sw, sh * ratio), maxH = maxW / ratio;
  if (!boite || !(boite.w > 0) || !(boite.h > 0)) return { x: Math.round((sw - maxW) / 2), y: Math.round((sh - maxH) / 2), w: Math.round(maxW), h: Math.round(maxH) };
  const besoinW = boite.w * (1 + 2 * marge), besoinH = boite.h * (1 + 2 * marge);
  let w = Math.max(besoinW, besoinH * ratio); let h = w / ratio;
  if (w > maxW) { w = maxW; h = maxH; }
  // Jamais plus petit que la moitié de l'image : un recadrage trop serré abîmerait la netteté.
  const minW = Math.min(maxW, sw * 0.5); if (w < minW) { w = minW; h = w / ratio; }
  const cx = boite.x + boite.w / 2, cy = boite.y + boite.h / 2;
  const x = Math.min(sw - w, Math.max(0, cx - w / 2)), y = Math.min(sh - h, Math.max(0, cy - h / 2));
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

// L'agrandissement qui évite les coins vides après une rotation de `deg` (le cadre reste plein).
export function echelleSansCoins(w, h, deg) {
  const t = Math.abs(deg) * Math.PI / 180; if (!t) return 1;
  const r = Math.max(w / h, h / w);
  return Math.cos(t) + Math.sin(t) * r;
}
