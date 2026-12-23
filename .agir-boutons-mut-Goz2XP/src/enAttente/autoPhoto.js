// ── LA PRÉPARATION AUTOMATIQUE D'UNE PHOTO AJOUTÉE (2 déc., lot attente-photos, 2e passe) ─────────────────────────────
// Julien (2 déc., sur la 1re version) : « on ne doit pas retoucher nous, c'est l'app qui doit faire, et ça ne doit pas gâcher
// la photo ». Une photo ajoutée au dossier (Rafale, Photothèque) passe par l'analyse du studio (src/ameliorerPhoto.js
// `analyser` / `niveaux` : la lumière) en mode PRUDENT, sans geste de sa part :
//   · la LUMIÈRE seulement, sur la luminance (le même décalage pour les trois canaux : teinte et saturation restent), pente bornée à GAIN_AUTO (×1,25 :
//     une photo terne est éclaircie, jamais « poussée »), le milieu des tons gardé à sa place ;
//   · JAMAIS de recadrage, jamais de fond blanchi, jamais de netteté ajoutée (c'est ce qui se voit et gâche) ;
//   · la GARDE, mesurée sur l'image elle-même : la retouche n'est gardée que si elle ne brûle presque rien de neuf
//     (CLIP_MAX de pixels nouvellement à 0 ou 255), garde la structure (SSIM des formes ≥ SSIM_MIN) et la couleur (saturation
//     moyenne dans SAT_BORNES, teinte moyenne déplacée de moins de TEINTE_MAX°). Sinon la photo reste telle qu'elle est.
// L'original est gardé à côté (« Original » le remet). PUR : exécuté tel quel par scripts/audit-attente-photos.cjs.
import { analyser, niveaux } from '../ameliorerPhoto.js';

export const GAIN_AUTO = 1.25;
export const CLIP_MAX = 0.004;          // 0,4 % des pixels au plus nouvellement écrasés au noir ou au blanc
export const SSIM_MIN = 0.985;          // la structure (formes, textures) presque identique
export const SAT_BORNES = [0.9, 1.1];   // la saturation (écart entre canaux) ne bouge presque pas : aucune couleur « poussée »
export const TEINTE_MAX = 4;            // degrés
export const DECALAGE_MAX = 18;         // la luminosité moyenne bouge de 18 niveaux (sur 255) au plus

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// La table de la lumière prudente, ou null (rien à faire : déjà étalée, ou presque rien à gagner). L'analyse du studio
// (`analyser` : les 1 % les plus sombres et les 1 % les plus clairs ; `niveaux` : « déjà étalée ? ») donne l'étirement complet
// e(v) = (v − bas) × 255 / (haut − bas) ; il n'est appliqué qu'EN PARTIE : f(v) = v + α·(e(v) − v), α choisi pour que la pente
// ne dépasse jamais GAIN_AUTO. Chaque ton se rapproche d'un pas borné de sa place étalée : une photo claire reste claire.
export function tableAuto(img) {
  const A = analyser(img);
  if (!niveaux(A)) return null;
  const G = 255 / (A.haut - A.bas);
  if (!(G > 1)) return null;
  const alpha = Math.min(1, (GAIN_AUTO - 1) / (G - 1));
  const pente = 1 + alpha * (G - 1);
  if (pente < 1.03) return null;
  const t = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) { const e = Math.max(0, Math.min(255, (v - A.bas) * G)); t[v] = Math.round(v + alpha * (e - v)); }
  return { t, gain: pente, alpha };
}

// Les mesures entre deux images de même taille (RGBA) : SSIM des formes (luminance centrée-réduite par fenêtre 8×8 : la
// structure, pas l'éclairage), PSNR brut, pixels nouvellement écrasés, saturation et teinte moyennes.
export function mesurer(a, b) {
  const { width: w, height: h } = a; const A = a.data, B = b.data;
  let se = 0, la0 = 0, lb0 = 0, clipA = 0, clipB = 0, satA = 0, satB = 0, n = 0, sxA = 0, syA = 0, sxB = 0, syB = 0;
  for (let i = 0; i < A.length; i += 4) {
    for (let c = 0; c < 3; c++) { const d = A[i + c] - B[i + c]; se += d * d; }
    la0 += lum(A[i], A[i + 1], A[i + 2]); lb0 += lum(B[i], B[i + 1], B[i + 2]);
    const ea = A[i] <= 1 || A[i] >= 254 || A[i + 1] <= 1 || A[i + 1] >= 254 || A[i + 2] <= 1 || A[i + 2] >= 254;
    const eb = B[i] <= 1 || B[i] >= 254 || B[i + 1] <= 1 || B[i + 1] >= 254 || B[i + 2] <= 1 || B[i + 2] >= 254;
    if (ea) clipA++; if (eb && !ea) clipB++;
    const sa = Math.max(A[i], A[i + 1], A[i + 2]) - Math.min(A[i], A[i + 1], A[i + 2]); const sb = Math.max(B[i], B[i + 1], B[i + 2]) - Math.min(B[i], B[i + 1], B[i + 2]);
    satA += sa; satB += sb;
    // la teinte moyenne, pondérée par la saturation (vecteur sur le cercle chromatique)
    const ha = Math.atan2(Math.sqrt(3) * (A[i + 1] - A[i + 2]), 2 * A[i] - A[i + 1] - A[i + 2]); const hb = Math.atan2(Math.sqrt(3) * (B[i + 1] - B[i + 2]), 2 * B[i] - B[i + 1] - B[i + 2]);
    sxA += sa * Math.cos(ha); syA += sa * Math.sin(ha); sxB += sb * Math.cos(hb); syB += sb * Math.sin(hb);
    n++;
  }
  const mse = se / (n * 3);
  let dt = Math.abs(Math.atan2(syA, sxA) - Math.atan2(syB, sxB)) * 180 / Math.PI; if (dt > 180) dt = 360 - dt;
  const peuColore = satA / n < 6;   // une photo presque grise : sa « teinte moyenne » ne veut rien dire
  // SSIM des FORMES (le terme de structure : corrélation par fenêtre 8×8, sur la luminance) — un éclaircissement régulier ne la
  // change pas ; un écrasement (noirs bouchés, blancs brûlés), un flou, un bruit ajouté la font baisser.
  let s = 0, k = 0;
  for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) {
    let ma = 0, mb = 0; const la = new Float32Array(64), lb = new Float32Array(64);
    for (let j = 0; j < 8; j++) for (let q = 0; q < 8; q++) { const i = ((y + j) * w + x + q) * 4; la[j * 8 + q] = lum(A[i], A[i + 1], A[i + 2]); lb[j * 8 + q] = lum(B[i], B[i + 1], B[i + 2]); ma += la[j * 8 + q]; mb += lb[j * 8 + q]; }
    ma /= 64; mb /= 64; let va = 0, vb = 0, cv = 0;
    for (let z = 0; z < 64; z++) { const da = la[z] - ma, db = lb[z] - mb; va += da * da; vb += db * db; cv += da * db; }
    const C = 58.5 * 64 / 2;   // (0,03 × 255)² / 2, sur la somme des 64 pixels : une fenêtre plate compte comme identique
    s += (cv + C) / (Math.sqrt(va * vb) + C); k++;
  }
  return { ssim: k ? s / k : 1, psnr: mse ? 10 * Math.log10(255 * 255 / mse) : Infinity, clipNeuf: clipB / n, decalage: Math.abs(lb0 - la0) / n, sat: satA ? satB / satA : 1, teinte: peuColore ? 0 : dt };
}
export const mesureSure = (m) => !!m && m.clipNeuf <= CLIP_MAX && m.decalage <= DECALAGE_MAX && m.ssim >= SSIM_MIN && m.sat >= SAT_BORNES[0] && m.sat <= SAT_BORNES[1] && m.teinte <= TEINTE_MAX;

// LA PRÉPARATION : { image (nouvelle, ou l'originale telle quelle), change, raison, mesure }. `img` n'est pas modifiée.
export function preparerAuto(img) {
  const T = tableAuto(img);
  if (!T) return { image: img, change: false, raison: 'deja' };
  const d = new Uint8ClampedArray(img.data);
  // La courbe s'applique à la LUMINANCE ; chaque canal reçoit le même décalage (les écarts entre canaux — la couleur — ne sont
  // pas étirés : la saturation reste celle de la photo, aucune couleur « poussée »).
  for (let i = 0; i < d.length; i += 4) { const L = lum(d[i], d[i + 1], d[i + 2]); const dl = T.t[Math.max(0, Math.min(255, Math.round(L)))] - L; d[i] += dl; d[i + 1] += dl; d[i + 2] += dl; }
  const out = { data: d, width: img.width, height: img.height };
  const m = mesurer(img, out);
  if (!mesureSure(m)) return { image: img, change: false, raison: 'garde', mesure: m };
  return { image: out, change: true, raison: 'lumiere', mesure: m, gain: T.gain };
}
