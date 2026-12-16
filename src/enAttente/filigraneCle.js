// ══════════════════════════════════════════════════════════════════════════════
//  LA MARQUE D'IDENTIFICATION, PAR VENDEUR (1er déc. 2026, lot etagere-a-poster — renforce src/enAttente/filigrane.js)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : une marque invisible sur chaque photo d'un dossier pour reconnaître SES paires une fois publiées —
// mais SANS motif commun à tous les utilisateurs de VRM, et SANS contenu qui se suit (pas le N°, pas un compteur).
// C'est une MARQUE D'IDENTIFICATION de ses propres photos (§3 : aucun maquillage anti-doublon ; elle ne change rien d'autre).
//
// CE QUI CHANGE PAR RAPPORT À LA MARQUE DU 29 NOV. (filigrane.js, gardée pour RELIRE les photos déjà marquées) :
//   · LA CLÉ DU VENDEUR (32 octets aléatoires, `vrm_cle_marque`, rangée dans SA ligne, jamais partagée) décide de TOUT le
//     signal : la taille de la case (3 à 5 px normés), la taille de la tuile (14 à 19 cases), les 41 motifs et le motif de
//     synchronisation. Aucune constante commune à VRM n'entre dans le signal (le 29 nov. : graine fixe « VRM1 », tuile de
//     64 px pour tout le monde) — deux vendeurs ont des marques sans rapport (mesuré : scripts/bancs/marque-cle.cjs).
//   · LE CONTENU est un IDENTIFIANT OPAQUE de 20 bits tiré au hasard par dossier (`marqueId` sur la fiche), jamais le N° ni
//     un compteur ; la correspondance identifiant → N° vit dans SES données (la fiche). Sa somme de contrôle (20 bits) est
//     elle aussi tirée de la clé : une photo marquée par un AUTRE vendeur ne se lit pas chez lui.
//   · LA LECTURE cherche aussi l'échelle (recadrage léger : 0 à 10 %), en plus des deux orientations.
// LA MÉTHODE reste l'étalement de spectre de filigrane.js (tuile répétée, motifs orthonormés, passe-haut, repli, recherche du
// décalage, seuil + somme de contrôle) : mêmes mesures de qualité (PSNR / SSIM) et même règle — une marque LUE avec sa somme
// juste est une identité, pas lue ⇒ rien n'est deviné (proposition par l'empreinte + SON toucher).
// JS PUR, SANS IMPORT (aucun DOM) : l'app, le banc et — demain — l'extension exécutent les MÊMES fonctions.

export const COTE_NORME_CLE = 512;
export const BITS_ID = 20;
export const BITS_SOMME_CLE = 20;
export const NB_BITS_CLE = BITS_ID + BITS_SOMME_CLE;
// (1er déc., republier-main — décision de Julien : « renforce avant la mise en ligne ») 2,5 → 3,2 : mesuré par
// scripts/bancs/republier-main-marque*.cjs — invisible (SSIM ≥ 0,99, PSNR ≥ 44 dB sur l'image ET sur les aplats), lue
// bien mieux sur la forme servie par Vinted (f800 WebP). Une case plus grosse a été ESSAYÉE et lit MOINS bien (moins de
// répétitions de la tuile à replier) : la forme tirée de la clé ne change pas.
export const AMPLITUDE_CLE = 3.2;
export const POIDS_SYNC_CLE = 2;
export const SEUIL_SYNC_CLE = 0.45;
// Les échelles essayées à la lecture : photo entière, puis recadrée de 3, 5, 7, 10 % (le petit côté a rétréci).
export const ECHELLES_CLE = [1, 1 / 0.97, 1 / 0.95, 1 / 0.93, 1 / 0.9];

// ── LA CLÉ ────────────────────────────────────────────────────────────────────
export const cleValide = (c) => typeof c === 'string' && /^[0-9a-f]{64}$/.test(c);
// Un mot de 32 bits de la clé, pour un USAGE donné (« motifs », « somme »…) : la clé passée dans un mélange (murmur3 fmix).
const fmix = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16; return h >>> 0; };
function motsCle(cle, usage) {
  const out = [];
  let u = 0; for (let i = 0; i < usage.length; i++) u = fmix(u ^ usage.charCodeAt(i) ^ (i << 8));
  for (let k = 0; k < 4; k++) {
    let h = fmix(u ^ (k * 0x9E3779B9));
    for (let i = 0; i < 8; i++) h = fmix(h ^ parseInt(cle.slice(i * 8, i * 8 + 8), 16) ^ Math.imul(i + 1, 0x27D4EB2F) ^ k);
    out.push(h);
  }
  return out;
}
// xoshiro128** amorcé par la clé.
function hasard(m) {
  let [a, b, c, d] = m.map((x) => x >>> 0); if (!(a | b | c | d)) a = 1;
  return () => { const r = Math.imul(((Math.imul(b, 5) << 7) | (Math.imul(b, 5) >>> 25)), 9) >>> 0; const t = b << 9;
    c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = (d << 11) | (d >>> 21); return r / 4294967296; };
}

// LA FORME DU SIGNAL, tirée de la clé : { cas (px normés), grille (cases par côté), sync, bits } — mémorisée par clé.
const _formes = new Map();
export function formeDe(cle) {
  if (!cleValide(cle)) return null;
  if (_formes.has(cle)) return _formes.get(cle);
  const r = hasard(motsCle(cle, 'forme'));
  const cas = 3 + Math.floor(r() * 3);                 // 3, 4 ou 5
  const grille = 14 + Math.floor(r() * 6);             // 14 à 19
  const D = grille * grille;
  const rm = hasard(motsCle(cle, 'motifs'));
  const v = [];
  for (let k = 0; k <= NB_BITS_CLE; k++) {
    const p = new Float64Array(D);
    for (let i = 0; i < D; i++) p[i] = rm() < 0.5 ? -1 : 1;
    let m = 0; for (let i = 0; i < D; i++) m += p[i]; m /= D; for (let i = 0; i < D; i++) p[i] -= m;
    for (const q of v) { let s = 0; for (let i = 0; i < D; i++) s += p[i] * q[i]; for (let i = 0; i < D; i++) p[i] -= s * q[i]; }
    let n = 0; for (let i = 0; i < D; i++) n += p[i] * p[i]; n = Math.sqrt(n); for (let i = 0; i < D; i++) p[i] /= n;
    v.push(p);
  }
  const f = { cas, grille, D, sync: v[0], bits: v.slice(1), somme: motsCle(cle, 'somme') };
  if (_formes.size > 8) _formes.clear();
  _formes.set(cle, f);
  return f;
}

// ── L'IDENTIFIANT OPAQUE ──────────────────────────────────────────────────────
export const idValide = (id) => Number.isInteger(id) && id > 0 && id < (1 << BITS_ID);
// Tiré au hasard (`alea` : () => [0, 1[, crypto par défaut), jamais l'un de `pris` (les identifiants déjà donnés à SES dossiers).
export function nouvelId(pris = new Set(), alea = null) {
  const tirer = alea || (() => { try { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; } catch (_) { return Math.random(); } });
  const deja = new Set([...pris].map(Number));
  for (let essai = 0; essai < 64; essai++) { const id = 1 + Math.floor(tirer() * ((1 << BITS_ID) - 1)); if (idValide(id) && !deja.has(id)) return id; }
  return null;
}
const sommeCle = (f, id) => fmix((id ^ f.somme[0]) + f.somme[1]) & ((1 << BITS_SOMME_CLE) - 1);
function bitsId(f, id) {
  const c = sommeCle(f, id), b = [];
  for (let i = 0; i < BITS_ID; i++) b.push((id >>> i) & 1 ? 1 : -1);
  for (let i = 0; i < BITS_SOMME_CLE; i++) b.push((c >>> i) & 1 ? 1 : -1);
  return b;
}
function lireId(f, b) {
  let id = 0, c = 0;
  for (let i = 0; i < BITS_ID; i++) if (b[i] > 0) id |= (1 << i);
  for (let i = 0; i < BITS_SOMME_CLE; i++) if (b[BITS_ID + i] > 0) c |= (1 << i);
  id >>>= 0;
  return idValide(id) && sommeCle(f, id) === c ? id : null;
}
export function tuileCle(f, id) {
  const b = bitsId(f, id), t = new Float64Array(f.D);
  for (let i = 0; i < f.D; i++) { let s = POIDS_SYNC_CLE * f.sync[i]; for (let k = 0; k < NB_BITS_CLE; k++) s += b[k] * f.bits[k][i]; t[i] = s; }
  let e = 0; for (let i = 0; i < f.D; i++) e += t[i] * t[i]; e = Math.sqrt(e / f.D);
  for (let i = 0; i < f.D; i++) t[i] /= e;
  return t;
}

// ── POSER ─────────────────────────────────────────────────────────────────────
// `rgba` modifié EN PLACE. Rend true si la marque est posée (clé et identifiant valides).
export function poserMarqueCleV1(rgba, w, h, { cle, id, amplitude = AMPLITUDE_CLE } = {}) {
  const f = formeDe(cle);
  if (!f || !idValide(id) || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  const t = tuileCle(f, id), G = f.grille;
  const pasCase = f.cas * Math.min(w, h) / COTE_NORME_CLE;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  for (let y = 0; y < h; y++) {
    const gy = y / pasCase - 0.5, y0 = Math.floor(gy), fy = gy - y0;
    const r0 = ((y0 % G) + G) % G, r1 = (r0 + 1) % G;
    for (let x = 0; x < w; x++) {
      const gx = x / pasCase - 0.5, x0 = Math.floor(gx), fx = gx - x0;
      const c0 = ((x0 % G) + G) % G, c1 = (c0 + 1) % G;
      const v = (t[r0 * G + c0] * (1 - fx) + t[r0 * G + c1] * fx) * (1 - fy) + (t[r1 * G + c0] * (1 - fx) + t[r1 * G + c1] * fx) * fy;
      const i = y * w + x; let s = 0, m = 0;
      if (x > 0) { s += Math.abs(lum[i] - lum[i - 1]); m++; } if (x < w - 1) { s += Math.abs(lum[i] - lum[i + 1]); m++; }
      if (y > 0) { s += Math.abs(lum[i] - lum[i - w]); m++; } if (y < h - 1) { s += Math.abs(lum[i] - lum[i + w]); m++; }
      const mod = Math.max(0.6, Math.min(1.6, 0.6 + (m ? s / m : 0) / 6));
      const d = amplitude * mod * v, o = i * 4;
      for (let c = 0; c < 3; c++) { const z = rgba[o + c] + d; rgba[o + c] = z < 0 ? 0 : z > 255 ? 255 : Math.round(z); }
    }
  }
  return true;
}

// ── LIRE ──────────────────────────────────────────────────────────────────────
// La luminance ramenée à « côté de référence = 512 » (moyenne de surface ; au plus proche si l'image est plus petite).
export function grisNormeCle(rgba, w, h, reference) {
  const k = COTE_NORME_CLE / reference;
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  const out = new Float32Array(W * H);
  if (k > 1) {
    for (let Y = 0; Y < H; Y++) { const y = Math.min(h - 1, Math.floor(Y / k)); for (let X = 0; X < W; X++) { const x = Math.min(w - 1, Math.floor(X / k)), i = (y * w + x) * 4; out[Y * W + X] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; } }
    return { gris: out, w: W, h: H };
  }
  const cnt = new Float32Array(W * H);
  for (let y = 0; y < h; y++) { const Y = Math.min(H - 1, Math.floor(y * k));
    for (let x = 0; x < w; x++) { const X = Math.min(W - 1, Math.floor(x * k)), i = (y * w + x) * 4; out[Y * W + X] += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; cnt[Y * W + X]++; } }
  for (let i = 0; i < W * H; i++) out[i] = cnt[i] ? out[i] / cnt[i] : 0;
  return { gris: out, w: W, h: H };
}
// Lit une luminance DÉJÀ normée. Rend { etat: 'lu', id, score } · { etat: 'rien', score }.
export function lireMarqueCleNorme(gris, w, h, cle) {
  const f = formeDe(cle);
  if (!f || !gris || !(w >= 64) || !(h >= 64)) return { etat: 'rien', score: 0 };
  const R = 6, W1 = w + 1, I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += gris[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  const hp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) { const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1);
      let v = gris[y * w + x] - (I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa]) / ((yb - ya) * (xb - xa));
      hp[y * w + x] = v > 12 ? 12 : v < -12 ? -12 : v; } }
  const C = f.cas, G = f.grille, D = f.D, tous = [f.sync, ...f.bits];
  let meilleur = { score: -1, proj: null };
  for (let sy = 0; sy < C; sy++) for (let sx = 0; sx < C; sx++) {
    const S0 = new Float64Array(D), N = new Float64Array(D);
    for (let y = sy; y + C <= h; y += C) { const by = Math.floor((y - sy) / C) % G;
      for (let x = sx; x + C <= w; x += C) { const bx = Math.floor((x - sx) / C) % G;
        let s = 0; for (let yy = 0; yy < C; yy++) for (let xx = 0; xx < C; xx++) s += hp[(y + yy) * w + x + xx];
        S0[by * G + bx] += s; N[by * G + bx]++; } }
    let m = 0; for (let i = 0; i < D; i++) { S0[i] = N[i] ? S0[i] / N[i] : 0; m += S0[i]; } m /= D;
    let e = 0; for (let i = 0; i < D; i++) { S0[i] -= m; e += S0[i] * S0[i]; } e = Math.sqrt(e) || 1;
    const S = new Float64Array(D), proj = new Float64Array(tous.length);
    for (let dy = 0; dy < G; dy++) for (let dx = 0; dx < G; dx++) {
      for (let r = 0; r < G; r++) { const rr = ((r + dy) % G) * G; for (let c = 0; c < G; c++) S[r * G + c] = S0[rr + (c + dx) % G]; }
      let part = 0;
      for (let k = 0; k < tous.length; k++) { const p = tous[k]; let v = 0; for (let q = 0; q < D; q++) v += S[q] * p[q]; proj[k] = v; part += v * v; }
      part /= e * e;
      if (proj[0] > 0 && part > meilleur.score) meilleur = { score: part, proj: Float64Array.from(proj) };
    }
  }
  const score = Math.round(meilleur.score * 1000) / 1000;
  // (1er déc., republier-main) Les coefficients du meilleur décalage, ramenés à l'énergie de la tuile : ils servent la
  // lecture COMBINÉE de plusieurs photos de la même annonce (`accordMarques`), jamais une lecture seule.
  const pr = meilleur.proj ? (() => { const n = Math.sqrt(meilleur.proj.reduce((a, b) => a + b * b, 0)) || 1; return Array.from(meilleur.proj, (v) => Math.round(v / n * 1e4) / 1e4); })() : null;
  if (!(meilleur.score >= SEUIL_SYNC_CLE)) return { etat: 'rien', score, proj: pr };
  const id = lireId(f, Array.from(meilleur.proj).slice(1));
  return id == null ? { etat: 'rien', score, somme: 'fausse', proj: pr } : { etat: 'lu', id, score, proj: pr };
}
// LIRE une image (octets `rgba`, `w` × `h`) avec SA clé : les deux orientations × les échelles de recadrage, dans cet ordre ;
// la première lecture juste gagne. Chaque essai garde son seuil ET sa somme de contrôle (20 bits, tirée de la clé).
export function lireMarqueCleV1(rgba, w, h, cle) {
  if (!formeDe(cle) || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const refs = w === h ? [w] : [Math.min(w, h), Math.max(w, h)];
  let dernier = { etat: 'rien', score: 0 };
  for (const e of ECHELLES_CLE) for (let i = 0; i < refs.length; i++) {
    const n = grisNormeCle(rgba, w, h, refs[i] * e);
    const r = lireMarqueCleNorme(n.gris, n.w, n.h, cle);
    if (r.etat === 'lu') return { ...r, echelle: e, orientation: i ? 'grand' : 'petit', version: 1 };
    if (r.score > dernier.score) dernier = r;
  }
  return dernier;
}

// ══════════════════════════════════════════════════════════════════════════════
//  LA MARQUE, VERSION 2 (9 déc. 2026, lot filigrane-v2 — Julien : « améliore la mise en place du filigrane et la
//  reconnaissance de l'article »)
// ══════════════════════════════════════════════════════════════════════════════
// Mesuré avant (bancs du 1er déc.) : la version 1 ne se lisait qu'à 53 % par photo sur la forme servie par Vinted (f800
// WebP), à 58 % après un recadrage de 2 % — ses 40 bits devaient TOUS être justes (aucun codage correcteur) et son échelle
// était cherchée en 5 pas grossiers. La version 2 garde l'idée (étalement de spectre, tuile répétée tirée de SA clé,
// identifiant opaque de 20 bits par article, jamais le N°) et change ce qui la faisait échouer :
//   · LE CODAGE : l'identifiant n'est plus écrit bit à bit. Chaque identifiant a SON mot de code de 64 éléments (± 1),
//     pseudo-aléatoire, tiré de la clé et de l'identifiant ; la lecture compare la tuile repliée aux 1 048 575 mots de code
//     possibles (décodage au maximum de vraisemblance, 8 consultations de table par mot) et garde le meilleur. Une erreur
//     sur quelques éléments ne coûte plus rien : c'est la somme qui décide.
//   · LA CONFIANCE est un CHIFFRE : z = corrélation du meilleur mot / bruit mesuré sur la PARTIE NON UTILISÉE de la tuile
//     (D − 65 dimensions : le bruit est mesuré sur la photo elle-même). Une photo sans marque donne, pour chaque mot, z ≈
//     loi normale centrée réduite : le meilleur des 2^20 mots dépasse 5,3 en moyenne. La marque n'est LUE que si z ≥
//     SEUIL_Z_V2 ET si le second mot est à au moins ECART_Z_V2 derrière — sinon « pas su » (jamais un identifiant deviné).
//     Le seuil est réglé sur les photos SANS marque du banc (scripts/bancs/filigrane-v2.cjs), pas à l'estime.
//   · L'ÉCHELLE : la case n'est plus un entier de pixels tiré parmi trois : sa taille est un RÉEL tiré de la clé (3,6 à
//     5,6 px normés) — deux vendeurs n'ont ni la même période, ni les mêmes motifs. À la lecture, l'image est ramenée pour
//     qu'une case fasse 4 px, puis repliée en UNE passe (accumulateur de 4·G × 4·G px) ; l'échelle est cherchée par pas
//     de 1,5 % (recadrage jusqu'à 12 %), dans les deux orientations ; puis les rotations d'un quart de tour et le miroir.
//   · LE DÉCALAGE est trouvé par le motif de synchronisation (16 sous-phases × G² décalages, une corrélation chacun), les
//     8 meilleurs départagés par la part d'énergie expliquée par les 65 motifs.
// La VERSION est dans la marque : les motifs de la version 2 sont tirés de la clé avec l'usage « v2 » — une photo marquée
// en version 1 ne corrèle avec aucun d'eux, et inversement. `lireMarqueCle` lit la version 2 puis, sans lecture, la
// version 1 (les photos déjà marquées restent lisibles) ; elle rend `version`.
// Sans SA clé, rien n'est commun à deux vendeurs : période, motifs, mots de code et synchronisation sont tirés de la clé
// (banc : spectre moyen, corrélation croisée, statistiques DCT de photos de deux vendeurs).
// §3 : c'est une marque d'IDENTIFICATION de ses propres photos ; elle ne rend aucune photo « différente » pour Vinted.

export const VERSION_MARQUE = 3; // (16 déc. : la version 3, plus bas ; la 2 reste posable et lisible)
export const CHIPS_V2 = 64;
export const CASE_LUE_V2 = 4;
export const POIDS_SYNC_V2 = 4;
export const AMPLITUDE_V2 = 3.2;
// (15 déc., numeros-filigrane — Julien : « le filigrane ne doit pas rendre la photo plus claire, ça doit vraiment être
// invisible et seulement détectable par VRM ») Mesuré (scripts/audit-numeros-filigrane.cjs) : la marque d'avant ÉCLAIRCISSAIT
// le noir — sa moitié négative écrêtée à 0, seule la positive restait (fond noir pur : +0,46 niveau en moyenne, jusqu'à +5 par
// point). Elle est désormais bornée, près du noir, des DEUX côtés par le canal le plus sombre : le noir reste noir, aucune
// zone ne s'éclaircit (luminance moyenne déplacée de moins de 0,1 %, jamais vers le clair). Ce que le noir pur (et, à moitié,
// le blanc pur) ne porte plus, l'ARTICLE le porte : l'amplitude y monte de 1/√(part porteuse), au plus ×RENFORT_V2, là où son
// grain la cache. L'amplitude d'ensemble ne baisse PAS : mesuré, à 2,6 ou moins la vignette de 300 px (WebP, e-mails de
// Vinted) ne se lit plus — la reconnaissance passe d'abord (sa priorité). La LECTURE ne change pas.
export const RENFORT_V2 = 3;
export function renfortV2(rgba, w, h) {
  const n = w * h; let p = 0;
  for (let i = 0; i < n; i++) { const o = i * 4, lo = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]), hi = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]); if (lo >= 2) p += hi <= 253 ? 1 : 0.5; }
  p = n ? p / n : 1;
  return Math.min(RENFORT_V2, 1 / Math.sqrt(Math.max(p, 1e-6)));
}
export const SEUIL_Z_V2 = 8;
export const ECART_Z_V2 = 1.5;
// Recadrage de 0 à 12 % par pas de 0,75 % (le petit côté a rétréci de ce facteur). (11 déc., studio-photo-11dec) Le pas était
// de 1,5 % : un recadrage tombé ENTRE deux échelles, puis réduit à 800 px et passé en WebP 75, se perdait (1 sur 3 au banc
// scripts/bancs/studio-marque-100.cjs) ; au pas de 0,75 % : 198 / 198. Le nombre d'essais double (17 échelles au lieu de 9) :
// la borne de fausse lecture passe de ≈ 2,9 × 10⁻¹¹ à ≈ 5,5 × 10⁻¹¹ par image (même seuil, même somme).
export const ECHELLES_V2 = Array.from({ length: 17 }, (_, i) => 1 / (1 - i * 0.0075));
const TOP_V2 = 8;
export const ENERGIE_MIN_V2 = 96;
const R_PASSE_HAUT_V2 = 6;

const _formesV2 = new Map();
export function formeV2(cle) {
  if (!cleValide(cle)) return null;
  if (_formesV2.has(cle)) return _formesV2.get(cle);
  const r = hasard(motsCle(cle, 'forme-v2'));
  const cas = 3.6 + r() * 2;                           // un réel de 3,6 à 5,6 px normés
  const grille = 14 + Math.floor(r() * 6);             // 14 à 19
  const D = grille * grille;
  const rm = hasard(motsCle(cle, 'motifs-v2'));
  const v = [];
  for (let k = 0; k <= CHIPS_V2; k++) {
    const p = new Float64Array(D);
    for (let i = 0; i < D; i++) p[i] = rm() < 0.5 ? -1 : 1;
    let m = 0; for (let i = 0; i < D; i++) m += p[i]; m /= D; for (let i = 0; i < D; i++) p[i] -= m;
    for (const q of v) { let s = 0; for (let i = 0; i < D; i++) s += p[i] * q[i]; for (let i = 0; i < D; i++) p[i] -= s * q[i]; }
    let n = 0; for (let i = 0; i < D; i++) n += p[i] * p[i]; n = Math.sqrt(n); for (let i = 0; i < D; i++) p[i] /= n;
    v.push(p);
  }
  const f = { version: 2, cas, grille, D, sync: v[0], chips: v.slice(1), code: motsCle(cle, 'code-v2') };
  if (_formesV2.size > 8) _formesV2.clear();
  _formesV2.set(cle, f);
  return f;
}
// Le mot de code (64 éléments ± 1, rendus en deux mots de 32 bits) d'un identifiant.
function motV2(f, id) {
  const h = fmix((fmix((id ^ f.code[0]) >>> 0) + f.code[1]) >>> 0);
  const a = fmix((h ^ f.code[2]) >>> 0);
  const b = fmix(((a + f.code[3]) ^ Math.imul(id, 0x9E3779B1)) >>> 0);
  return [a, b];
}
export function tuileV2(f, id) {
  const [a, b] = motV2(f, id), t = new Float64Array(f.D);
  for (let i = 0; i < f.D; i++) {
    let s = POIDS_SYNC_V2 * f.sync[i];
    for (let k = 0; k < CHIPS_V2; k++) s += (((k < 32 ? a >>> k : b >>> (k - 32)) & 1) ? 1 : -1) * f.chips[k][i];
    t[i] = s;
  }
  let e = 0; for (let i = 0; i < f.D; i++) e += t[i] * t[i]; e = Math.sqrt(e / f.D);
  for (let i = 0; i < f.D; i++) t[i] /= e;
  return t;
}
// POSER (version 2) : `rgba` modifié EN PLACE, interpolé (aucun bord de case), modulé par le grain local.
export function poserMarqueV2(rgba, w, h, { cle, id, amplitude = AMPLITUDE_V2 } = {}) {
  const f = formeV2(cle);
  if (!f || !idValide(id) || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  const t = tuileV2(f, id), G = f.grille;
  const pasCase = f.cas * Math.min(w, h) / COTE_NORME_CLE;
  const lum = luminance(rgba, w, h);
  // (15 déc.) La part de la photo qui PEUT porter la marque : le noir pur (rien n'y est posé, il ne s'éclaircit jamais) n'en
  // porte rien, le blanc pur la moitié (écrêtée). Un fond noir ou blanc uni laisse l'article seul la porter : l'amplitude y
  // monte d'autant (1/√part, au plus ×RENFORT_V2), là où le grain de l'article la cache — la lecture reste celle d'avant.
  const amp = amplitude * renfortV2(rgba, w, h);
  for (let y = 0; y < h; y++) {
    const gy = y / pasCase - 0.5, y0 = Math.floor(gy), fy = gy - y0;
    const r0 = ((y0 % G) + G) % G, r1 = (r0 + 1) % G;
    for (let x = 0; x < w; x++) {
      const gx = x / pasCase - 0.5, x0 = Math.floor(gx), fx = gx - x0;
      const c0 = ((x0 % G) + G) % G, c1 = (c0 + 1) % G;
      const v = (t[r0 * G + c0] * (1 - fx) + t[r0 * G + c1] * fx) * (1 - fy) + (t[r1 * G + c0] * (1 - fx) + t[r1 * G + c1] * fx) * fy;
      const i = y * w + x; let s = 0, m = 0;
      if (x > 0) { s += Math.abs(lum[i] - lum[i - 1]); m++; } if (x < w - 1) { s += Math.abs(lum[i] - lum[i + 1]); m++; }
      if (y > 0) { s += Math.abs(lum[i] - lum[i - w]); m++; } if (y < h - 1) { s += Math.abs(lum[i] - lum[i + w]); m++; }
      const mod = Math.max(0.6, Math.min(1.6, 0.6 + (m ? s / m : 0) / 6));
      const o = i * 4; let d = amp * mod * v;
      // Près du noir, bornée des DEUX côtés par le canal le plus sombre : rien n'est écrêté à 0, donc rien ne remonte.
      const b = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]); if (d > b) d = b; else if (d < -b) d = -b;
      for (let c = 0; c < 3; c++) { const z = rgba[o + c] + d; rgba[o + c] = z < 0 ? 0 : z > 255 ? 255 : Math.round(z); }
    }
  }
  return true;
}
// LE DÉCODAGE : `y` = les 64 coefficients en unités de bruit (z). Rend { id, z, z2 } — le meilleur des 2^20 mots de code
// et le second (z = corrélation / 8 : loi normale centrée réduite pour un mot qui n'est pas dans la photo).
export function decoderV2(f, y) {
  if (!f || !y || y.length !== CHIPS_V2) return { id: null, z: 0, z2: 0 };
  const passe = (y, sauf) => {
    const T = new Float64Array(8 * 256);
    for (let k = 0; k < 8; k++) for (let b = 0; b < 256; b++) { let s = 0; for (let j = 0; j < 8; j++) s += ((b >>> j) & 1 ? 1 : -1) * y[8 * k + j]; T[k * 256 + b] = s; }
    let best = -Infinity, best2 = -Infinity, bid = 0;
    const lim = 1 << BITS_ID, [c0, c1, c2, c3] = f.code;
    for (let id = 1; id < lim; id++) {
      if (id === sauf) continue;
      // (motV2, sans tableau : 2^20 fois)
      const hh = fmix((fmix((id ^ c0) >>> 0) + c1) >>> 0), a = fmix((hh ^ c2) >>> 0), b = fmix(((a + c3) ^ Math.imul(id, 0x9E3779B1)) >>> 0);
      const s = T[a & 255] + T[256 + ((a >>> 8) & 255)] + T[512 + ((a >>> 16) & 255)] + T[768 + (a >>> 24)]
        + T[1024 + (b & 255)] + T[1280 + ((b >>> 8) & 255)] + T[1536 + ((b >>> 16) & 255)] + T[1792 + (b >>> 24)];
      if (s > best) { best2 = best; best = s; bid = id; } else if (s > best2) best2 = s;
    }
    return { id: bid, z: best / Math.sqrt(CHIPS_V2), z2: best2 / Math.sqrt(CHIPS_V2) };
  };
  const d = passe(y, 0);
  // Une SECONDE marque ? Le mot gagnant retiré des coefficients, ce qui reste est redécodé : seul, ce reste n'est que du
  // bruit (sous le seuil) ; une deuxième marque (deux photos mêlées, un montage) y passe le seuil ⇒ `zr`, et c'est « pas su ».
  if (d.z >= SEUIL_Z_V2) {
    const [a, b] = motV2(f, d.id), c = (k) => (((k < 32 ? a >>> k : b >>> (k - 32)) & 1) ? 1 : -1);
    let p = 0; for (let k = 0; k < CHIPS_V2; k++) p += c(k) * y[k]; p /= CHIPS_V2;
    const r = Array.from(y, (v, k) => v - p * c(k));
    d.zr = passe(r, d.id).z;
  }
  return d;
}
// La décision, la MÊME pour une photo et pour l'accord de plusieurs : seuil ET écart, sinon rien. Et si le reste, le mot
// gagnant retiré, passe lui aussi le seuil, la photo porte deux marques : « pas su », jamais l'une des deux.
export function decisionV2(d) {
  return d && idValide(d.id) && d.z >= SEUIL_Z_V2 && d.z - d.z2 >= ECART_Z_V2 && !(d.zr >= SEUIL_Z_V2) ? d.id : null;
}
// La luminance d'une image, une fois.
export function luminance(rgba, w, h) {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return lum;
}
// Une luminance ramenée par le facteur `k` (moyenne de surface ; au plus proche si k > 1).
function reechantillonner(lum, w, h, k) {
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), out = new Float32Array(W * H);
  if (k > 1) {
    for (let Y = 0; Y < H; Y++) { const y = Math.min(h - 1, Math.floor(Y / k)); for (let X = 0; X < W; X++) out[Y * W + X] = lum[y * w + Math.min(w - 1, Math.floor(X / k))]; }
    return { gris: out, w: W, h: H };
  }
  const cnt = new Float32Array(W * H), cx = new Int32Array(w);
  for (let x = 0; x < w; x++) cx[x] = Math.min(W - 1, Math.floor(x * k));
  for (let y = 0; y < h; y++) { const o = Math.min(H - 1, Math.floor(y * k)) * W, r = y * w; for (let x = 0; x < w; x++) { out[o + cx[x]] += lum[r + x]; cnt[o + cx[x]]++; } }
  for (let i = 0; i < W * H; i++) out[i] = cnt[i] ? out[i] / cnt[i] : 0;
  return { gris: out, w: W, h: H };
}
// Le quart de tour (q = 1, 2, 3) et le miroir d'une luminance.
function tourner(g, w, h, q, miroir) {
  const W = q % 2 ? h : w, H = q % 2 ? w : h, out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xs = miroir ? w - 1 - x : x;
    let X, Y;
    if (q === 1) { X = h - 1 - y; Y = xs; } else if (q === 2) { X = w - 1 - xs; Y = h - 1 - y; } else if (q === 3) { X = y; Y = w - 1 - xs; } else { X = xs; Y = y; }
    out[Y * W + X] = g[y * w + x];
  }
  return { gris: out, w: W, h: H };
}
// LIRE une luminance déjà ramenée à « une case = 4 px ». Rend { etat, id?, confiance, ecart, score, soft }.
export function lireMarqueV2Norme(gris, w, h, f) {
  const C = CASE_LUE_V2, G = f && f.grille, P = C * G;
  if (!f || !gris || !(w >= P * 2) || !(h >= P * 2)) return { etat: 'rien', confiance: 0, score: 0, version: 2 };
  const R = R_PASSE_HAUT_V2, W1 = w + 1, I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += gris[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  // Passe-haut (image − moyenne locale, bornée : un bord franc n'emporte pas tout), replié en UNE passe sur P × P px.
  const A = new Float64Array(P * P), N = new Float64Array(P * P);
  for (let y = 0; y < h; y++) { const ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1), ry = (y % P) * P;
    for (let x = 0; x < w; x++) { const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1);
      let v = gris[y * w + x] - (I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa]) / ((yb - ya) * (xb - xa));
      v = v > 12 ? 12 : v < -12 ? -12 : v;
      A[ry + (x % P)] += v; N[ry + (x % P)]++; } }
  for (let i = 0; i < P * P; i++) A[i] = N[i] ? A[i] / N[i] : 0;
  const D = f.D, sync = f.sync;
  // Pour chaque sous-phase : la tuile des cases, puis la corrélation du motif de synchronisation à chaque décalage.
  const tuiles = [], cands = [];
  for (let sy = 0; sy < C; sy++) for (let sx = 0; sx < C; sx++) {
    const S0 = new Float64Array(D);
    for (let by = 0; by < G; by++) for (let bx = 0; bx < G; bx++) { let s = 0;
      for (let yy = 0; yy < C; yy++) { const r = ((sy + by * C + yy) % P) * P; for (let xx = 0; xx < C; xx++) s += A[r + (sx + bx * C + xx) % P]; }
      S0[by * G + bx] = s; }
    let m = 0; for (let i = 0; i < D; i++) m += S0[i]; m /= D;
    let e = 0; for (let i = 0; i < D; i++) { S0[i] -= m; e += S0[i] * S0[i]; } e = Math.sqrt(e) || 1;
    const t = tuiles.length; tuiles.push({ S0, e });
    // La tuile doublée (2G × 2G) : chaque décalage se lit sans modulo.
    const G2 = 2 * G, S2 = new Float64Array(G2 * G2);
    for (let r = 0; r < G2; r++) for (let c = 0; c < G2; c++) S2[r * G2 + c] = S0[(r % G) * G + (c % G)];
    for (let dy = 0; dy < G; dy++) for (let dx = 0; dx < G; dx++) {
      let v = 0;
      for (let r = 0; r < G; r++) { const o = (r + dy) * G2 + dx, rs = r * G; for (let c = 0; c < G; c++) v += S2[o + c] * sync[rs + c]; }
      cands.push(v / e, t, dy, dx);
    }
  }
  // Les TOP_V2 meilleurs décalages (sélection partielle : 16 · G² candidats).
  const nC = cands.length / 4, ordre = [];
  for (let i = 0; i < nC; i++) {
    const v = cands[i * 4];
    if (ordre.length < TOP_V2 || v > cands[ordre[ordre.length - 1] * 4]) {
      let j = ordre.length < TOP_V2 ? ordre.length : ordre.length - 1;
      while (j > 0 && cands[ordre[j - 1] * 4] < v) { ordre[j] = ordre[j - 1]; j--; }
      ordre[j] = i; if (ordre.length > TOP_V2) ordre.length = TOP_V2;
    }
  }
  const tous = [sync, ...f.chips], K = tous.length;
  // Chacun des TOP_V2 décalages est jugé SANS avoir été choisi sur ses 64 coefficients (choisi sur la synchronisation
  // seule, orthogonale à eux) : sans marque, ses coefficients restent du bruit centré réduit — le seuil se compte juste
  // (TOP_V2 × 2^20 mots essayés par lecture).
  const S = new Float64Array(D), r2 = (x) => Math.round(x * 100) / 100;
  let garde = null;
  for (const i of ordre) {
    const t = cands[i * 4 + 1], dy = cands[i * 4 + 2], dx = cands[i * 4 + 3];
    const { S0, e } = tuiles[t];
    for (let r = 0; r < G; r++) { const rr = ((r + dy) % G) * G; for (let c = 0; c < G; c++) S[r * G + c] = S0[rr + (c + dx) % G]; }
    const proj = new Float64Array(K); let pe = 0;
    for (let k = 0; k < K; k++) { const p = tous[k]; let v = 0; for (let q = 0; q < D; q++) v += S[q] * p[q]; proj[k] = v; pe += v * v; }
    if (!(proj[0] > 0)) continue;
    // Le bruit : l'énergie de la tuile HORS des 65 motifs, par dimension restante (la moyenne retirée en ôte une).
    const sigma = Math.sqrt(Math.max(1e-12, e * e - pe) / (D - 1 - K));
    const soft = Array.from(proj, (v) => v / sigma);
    // Porte rapide : l'énergie des 64 coefficients (≈ 64 ± 11 sans marque, ≈ 64 + z² avec) ; sous ENERGIE_MIN_V2 aucun mot
    // ne peut atteindre le seuil : le décodage (2^20 mots) n'est pas lancé.
    let energie = 0; for (let k = 1; k < K; k++) energie += soft[k] * soft[k];
    const d = energie >= ENERGIE_MIN_V2 ? decoderV2(f, soft.slice(1)) : { id: null, z: 0, z2: 0 };
    const id = decisionV2(d);
    const out = { confiance: r2(d.z), ecart: r2(d.z - d.z2), energie: Math.round(energie), score: Math.round(pe / (e * e) * 1000) / 1000, soft: soft.map((v) => Math.round(v * 1000) / 1000), version: 2 };
    if (id != null) return { etat: 'lu', id, ...out };
    // Sans lecture : les coefficients rendus (pour l'accord de plusieurs photos) sont ceux du décalage de MEILLEURE
    // synchronisation (le premier) — jamais ceux choisis sur leur énergie, qui ne seraient plus du bruit centré réduit.
    if (!garde) garde = { etat: 'rien', ...out };
    else if (out.confiance > garde.confiance) garde = { ...garde, confiance: out.confiance, ecart: out.ecart };
  }
  return garde || { etat: 'rien', confiance: 0, score: 0, version: 2 };
}
// LIRE une image (octets `rgba`, `w` × `h`) en version 2 : les deux orientations × les échelles de recadrage, puis les
// quarts de tour et le miroir (petites échelles seulement). La première lecture juste gagne ; sinon la plus confiante est
// rendue (« rien », avec ses coefficients pour l'accord de plusieurs photos).
export function lireMarqueV2(rgba, w, h, cle, { lum = null, rotations = true } = {}) {
  const f = formeV2(cle);
  if (!f || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', confiance: 0, score: 0, version: 2 };
  const L = lum || luminance(rgba, w, h);
  const cible = COTE_NORME_CLE * CASE_LUE_V2 / f.cas;
  let dernier = { etat: 'rien', confiance: -Infinity, score: 0, version: 2 }, premier = null;
  const essai = (g, gw, gh, ref, e, extra) => {
    const n = reechantillonner(g, gw, gh, cible / (ref * e));
    const r = lireMarqueV2Norme(n.gris, n.w, n.h, f);
    if (r.etat === 'lu') return { ...r, echelle: e, ...extra };
    if (!premier) premier = r;
    if (r.confiance > dernier.confiance) dernier = r;
    return null;
  };
  const refs = w === h ? [w] : [Math.min(w, h), Math.max(w, h)];
  for (const e of ECHELLES_V2) for (let i = 0; i < refs.length; i++) { const r = essai(L, w, h, refs[i], e, { orientation: i ? 'grand' : 'petit' }); if (r) return r; }
  if (rotations) for (const [q, mir] of [[1, false], [2, false], [3, false], [0, true]]) {
    const t = tourner(L, w, h, q, mir);
    for (const e of [1, ECHELLES_V2[1], ECHELLES_V2[2]]) { const r = essai(t.gris, t.w, t.h, Math.min(w, h), e, { tour: q, miroir: mir, orientation: 'petit' }); if (r) return r; }
  }
  if (!Number.isFinite(dernier.confiance)) dernier.confiance = 0;
  // Les coefficients rendus pour l'accord : ceux du PREMIER essai (échelle entière, petit côté), fixé d'avance — jamais
  // ceux de l'essai le plus confiant, choisi parmi 30 (ils ne seraient plus du bruit centré réduit).
  return { ...dernier, soft: premier && premier.soft ? premier.soft : null };
}

// ══════════════════════════════════════════════════════════════════════════════
//  LA MARQUE, VERSION 3 (16 déc. 2026, lot filigrane-irregulier — Julien : « trouve une solution parfaite irrégulière pour
//  le filigrane », « tu es sûr que tu vas pouvoir reconnaître dans tous les cas »)
// ══════════════════════════════════════════════════════════════════════════════
// À QUOI ELLE SERT — ET À QUOI ELLE NE SERT PAS (§3 de CLAUDE.md) : c'est la marque d'IDENTIFICATION que VRM pose sur les
// photos de SES paires pour les RECONNAÎTRE lui-même (vente reçue par e-mail, annonce en ligne) — rien d'autre. Elle ne
// cherche pas à faire voir à Vinted (ni à aucun site) une photo « différente » : elle ne change ni le cadrage, ni les
// couleurs, ni la netteté, elle ne déjoue AUCUNE détection de doublon, et la même photo marquée deux fois du même article
// porte la même marque. Tout maquillage anti-doublon reste refusé.
//
// CE QUI NE VA PAS AVEC LA VERSION 2 (mesuré le 16 déc.) :
//   · elle est PÉRIODIQUE : une tuile de G × G cases répétée sur toute la photo — son spectre (FFT du résidu) montre une
//     grille de pics, et un œil attentif peut y voir une texture répétée ;
//   · sur la vignette de l'e-mail de vente (150 × 210 px, JPEG), sa case (≈ 1,3 px de la vignette) est en grande partie
//     effacée : 31/36 lues en JPEG 90, 20/36 en JPEG 70.
//
// LA MÉTHODE (étalement de spectre « informé », classique ; JS pur, sans IA ni clé payante — §2.9) :
//   · UNE BANDE QUI SURVIT À LA VIGNETTE : la photo est vue comme une grille de cases dont la taille est fixée par la boîte
//     de la vignette de Vinted (150 × 210) : case = max(largeur / 50, hauteur / 70), soit 3 px de la vignette. Chaque case
//     porte une bosse douce (cos², aucun bord), sans motif qui se répète : la valeur de CHAQUE case est tirée de SA clé et de
//     sa position (jamais une tuile) — le spectre n'a aucun pic, la texture ne se répète nulle part ;
//   · 97 DIRECTIONS tirées de la clé (± 1 par case, sur TOUTE la photo) : une de synchronisation, 96 pour le mot de code ;
//   · LE MOT DE CODE de l'identifiant (96 éléments ± 1, tiré de la clé et de l'identifiant), en 12 octets dont VRM choisit le
//     SIGNE de chacun, photo par photo, pour s'accorder au contenu (moins d'énergie à poser) — la lecture le sait ;
//   · LA POSE « INFORMÉE » : VRM lit la photo comme la lira la vignette (même chaîne de lecture), puis choisit la plus petite
//     retouche qui amène chaque direction au bon signe avec une marge (le contenu de la photo ne brouille plus la lecture :
//     on le compense au lieu de le combattre) — système linéaire résolu, vérifié par une vraie relecture ;
//   · LE MASQUE PERCEPTUEL : la retouche va là où la photo a du grain (texture, matière), presque rien sur les aplats (fond
//     de studio, ciel) ; le noir reste noir, le blanc reste blanc ; la retouche est répartie sur R, V, B selon leur poids dans
//     la luminance (le plus petit changement des pixels pour un changement de luminosité donné) ;
//   · L'AMPLITUDE s'adapte : la plus forte qui garde le PSNR ≥ CIBLE_PSNR_V3 dB (jamais plus que τ max) ;
//   · LIRE : la photo ramenée à la grille (3 px par case), passe-haut, filtre adapté à la bosse, blanchiment (laplacien),
//     normalisation locale (une arête franche n'emporte rien), projections, décodage au maximum de vraisemblance sur les 2^20
//     identifiants × 2^12 signes. LA DÉCISION est une BORNE, pas une estimation : sans marque, les signes des 96 projections
//     sont des pile-ou-face indépendants de leurs amplitudes (les directions sont tirées de la clé, pas de la photo) ; la borne
//     de Chernoff 2^32 · inf_λ e^{−λt} Π cosh(λ|y_k|) majore la probabilité qu'un mot quelconque atteigne le score t. Lue
//     seulement si cette borne est ≤ 10^−10 ET si le second identifiant n'est pas lui-même significatif (≥ 10^−4 : sinon
//     deux marques mêlées ⇒ « pas su »). Une synchronisation trop faible n'est même pas décodée.
//   · GÉOMÉTRIE : photo entière (et les arrondis de la vignette, ± ½ px par axe), quarts de tour, miroir ; puis recadrages
//     (0 à 12 %, et un carré pris dans une photo 3:4) retrouvés par la synchronisation.
// La version 3 est lue d'abord ; sans lecture, la version 2 puis la version 1 (les photos déjà marquées restent lisibles).
// Mesures : scripts/audit-filigrane-v3.cjs (spectre, vignette JPEG 90/80/70, témoins, invisibilité, compatibilité).

export const NC_V3 = 50;               // cases sur la largeur de la boîte de la vignette (150 px ⇒ 3 px par case)
export const BOITE_V3 = 1.4;           // 210 / 150
export const R_V3 = 3;                 // px de lecture par case
export const K_V3 = 96;                // éléments du mot de code (12 octets)
const D_V3 = K_V3 + 1;                 // + la synchronisation
const P_V3 = 128;                      // grille absolue des directions (cases)
export const TAU_MIN_V3 = 0.1, TAU_MAX_V3 = 0.45, TAU_SYNC_V3 = 3;
export const CIBLE_PSNR_V3 = 43.5;
export const PSNR_PLANCHER_V3 = 42.2;  // jamais sous ce PSNR réel (garde : ≥ 42 dB)
const SOMBRE_V3 = 64, BANDES_V3 = 4, DERIVE_V3 = 0.03, ATT_SOMBRE_V3 = 0.5;  // poids d'une case des ombres  // zone sombre (luminance), dérive moyenne visée (niveaux, vers le sombre)       // la pose vise ce PSNR (garde de Julien : ≥ 42 dB)
export const SEUIL_LOG_V3 = -10;       // borne de fausse lecture par décodage : 10^−10
export const SEUIL_SECOND_V3 = -4;     // le second identifiant ne doit pas être significatif
export const PORTE_SYNC_V3 = 1.5;      // synchronisation (en écarts-types) sous laquelle on ne décode pas
const WC_V3 = [0.669, 1.313, 0.255];   // ΔR, ΔV, ΔB pour ΔY = 1 (poids de la luminance / leur norme²)
const MSE_WC_V3 = (WC_V3[0] * WC_V3[0] + WC_V3[1] * WC_V3[1] + WC_V3[2] * WC_V3[2]) / 3;

const _formesV3 = new Map();
export function formeV3(cle) {
  if (!cleValide(cle)) return null;
  if (_formesV3.has(cle)) return _formesV3.get(cle);
  const r = hasard(motsCle(cle, 'forme-v3'));
  const ox = r(), oy = r();
  const s = motsCle(cle, 'directions-v3');
  // Les 97 directions sur la grille absolue P × P (± 1, une par case) : un mélange de la clé, de la direction et de la case.
  const pat = new Int8Array(D_V3 * P_V3 * P_V3);
  for (let d = 0; d < D_V3; d++) {
    const hd = fmix((s[d & 3] ^ Math.imul(d + 1, 0x9E3779B1)) >>> 0);
    for (let j = 0; j < P_V3; j++) {
      const hj = fmix((hd ^ Math.imul(j + 1, 0x85EBCA77)) >>> 0);
      for (let i = 0; i < P_V3; i += 32) {
        const h = fmix((hj ^ Math.imul(i + 1, 0xC2B2AE3D) ^ s[(d + 1) & 3]) >>> 0);
        for (let b = 0; b < 32; b++) pat[(d * P_V3 + j) * P_V3 + i + b] = (h >>> b) & 1 ? 1 : -1;
      }
    }
  }
  const f = { version: 3, ox, oy, pat, code: motsCle(cle, 'code-v3') };
  if (_formesV3.size > 4) _formesV3.clear();
  _formesV3.set(cle, f);
  return f;
}
// Le mot de code (96 éléments, trois mots de 32 bits) d'un identifiant.
function motsV3(c, id) {
  const a = fmix((fmix((id ^ c[0]) >>> 0) + c[1]) >>> 0);
  const b = fmix(((a + c[2]) ^ Math.imul(id, 0x9E3779B1)) >>> 0);
  const d = fmix(((b ^ c[3]) + Math.imul(id, 0x85EBCA77)) >>> 0);
  return [a, b, d];
}
const bitV3 = (m, k) => ((m[k >> 5] >>> (k & 31)) & 1 ? 1 : -1);

// ── LA CHAÎNE DE LECTURE (la MÊME pour poser et pour lire) ─────────────────────
// Taille d'une case (px de l'image) d'une photo entière.
export const caseV3 = (w, h) => Math.max(w / NC_V3, h / (BOITE_V3 * NC_V3));
// Rééchantillonnage À ÉCHELLE EXACTE (aucun étirement par arrondi) : moyenne de surface en réduction, bilinéaire sinon.
function axeV3(n, k) {
  const N = Math.floor(n * k + 1e-9), idx = [], wts = [];
  if (k < 1) {
    const pas = 1 / k;
    for (let X = 0; X < N; X++) {
      const a = X * pas, b = a + pas, i0 = Math.floor(a), i1 = Math.min(n, Math.ceil(b)), ii = [], ww = [];
      for (let i = i0; i < i1; i++) { const p = Math.min(b, i + 1) - Math.max(a, i); if (p > 0) { ii.push(Math.min(n - 1, i)); ww.push(p / pas); } }
      idx.push(ii); wts.push(ww);
    }
  } else {
    for (let X = 0; X < N; X++) {
      let s = (X + 0.5) / k - 0.5; if (s < 0) s = 0; if (s > n - 1) s = n - 1;
      const i0 = Math.floor(s), i1 = Math.min(n - 1, i0 + 1), f = s - i0;
      idx.push([i0, i1]); wts.push([1 - f, f]);
    }
  }
  return { N, idx, wts };
}
function grilleV3(L, w, h, kx, ky) {
  const ax = axeV3(w, kx), ay = axeV3(h, ky), W = ax.N, H = ay.N;
  if (W < 8 || H < 8) return null;
  const t = new Float32Array(h * W);
  for (let y = 0; y < h; y++) { const o = y * w, oo = y * W;
    for (let X = 0; X < W; X++) { const ii = ax.idx[X], ww = ax.wts[X]; let s = 0; for (let q = 0; q < ii.length; q++) s += L[o + ii[q]] * ww[q]; t[oo + X] = s; } }
  const g = new Float32Array(H * W);
  for (let Y = 0; Y < H; Y++) { const ii = ay.idx[Y], ww = ay.wts[Y], oo = Y * W;
    for (let q = 0; q < ii.length; q++) { const o = ii[q] * W, p = ww[q]; for (let X = 0; X < W; X++) g[oo + X] += t[o + X] * p; } }
  return { g, W, H };
}
// Boîte de rayon r, bords répliqués, sur un axe.
function boiteV3(a, W, H, r, axe) {
  const out = new Float32Array(W * H), d = 2 * r + 1;
  if (!axe) {
    for (let y = 0; y < H; y++) { const o = y * W; let s = 0;
      for (let i = -r; i <= r; i++) s += a[o + (i < 0 ? 0 : i >= W ? W - 1 : i)];
      for (let x = 0; x < W; x++) { out[o + x] = s / d; const p = x + r + 1, q = x - r; s += a[o + (p >= W ? W - 1 : p)] - a[o + (q < 0 ? 0 : q)]; } }
  } else {
    const s = new Float64Array(W);
    for (let i = -r; i <= r; i++) { const o = (i < 0 ? 0 : i >= H ? H - 1 : i) * W; for (let x = 0; x < W; x++) s[x] += a[o + x]; }
    for (let y = 0; y < H; y++) { const o = y * W, p = (y + r + 1 >= H ? H - 1 : y + r + 1) * W, q = (y - r < 0 ? 0 : y - r) * W;
      for (let x = 0; x < W; x++) { out[o + x] = s[x] / d; s[x] += a[p + x] - a[q + x]; } }
  }
  return out;
}
const flou3V3 = (a, W, H, r) => { for (let k = 0; k < 3; k++) a = boiteV3(boiteV3(a, W, H, r, 0), W, H, r, 1); return a; };
// Passe-haut, filtre adapté à la bosse, énergie locale. Rend { M, loc }.
function carteV3(g, W, H) {
  const R = R_V3, b = flou3V3(g, W, H, Math.round(1.5 * R - 0.01)), hp = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { let v = g[i] - b[i]; hp[i] = v > 40 ? 40 : v < -40 ? -40 : v; }
  const k = []; let ks = 0; for (let t = -R + 1; t < R; t++) { const v = Math.cos(Math.PI * t / R / 2) ** 2; k.push(v); ks += v; }
  for (let i = 0; i < k.length; i++) k[i] /= ks;
  const c = R - 1, t1 = new Float32Array(W * H), M = new Float32Array(W * H);
  const nk = k.length;
  for (let y = 0; y < H; y++) { const o = y * W;
    for (let x = 0; x < W; x++) { let s = 0;
      if (x >= c && x + nk - c <= W) { const b0 = o + x - c; for (let q = 0; q < nk; q++) s += hp[b0 + q] * k[q]; }
      else for (let q = 0; q < nk; q++) { const xx = x + q - c; if (xx >= 0 && xx < W) s += hp[o + xx] * k[q]; }
      t1[o + x] = s; } }
  for (let y = 0; y < H; y++) { const o = y * W;
    if (y >= c && y + nk - c <= H) { for (let x = 0; x < W; x++) { let s = 0, b0 = (y - c) * W + x; for (let q = 0; q < nk; q++, b0 += W) s += t1[b0] * k[q]; M[o + x] = s; } }
    else for (let x = 0; x < W; x++) { let s = 0; for (let q = 0; q < nk; q++) { const yy = y + q - c; if (yy >= 0 && yy < H) s += t1[yy * W + x] * k[q]; } M[o + x] = s; } }
  const e = new Float32Array(W * H); for (let i = 0; i < W * H; i++) e[i] = hp[i] * hp[i];
  const l = flou3V3(e, W, H, R); for (let i = 0; i < W * H; i++) l[i] = Math.sqrt(Math.max(0, l[i]));
  return { M, loc: l, W, H };
}
function bilinV3(a, W, H, y, x) {
  let y0 = Math.floor(y), x0 = Math.floor(x); if (y0 < 0) y0 = 0; if (y0 > H - 2) y0 = H - 2; if (x0 < 0) x0 = 0; if (x0 > W - 2) x0 = W - 2;
  let fy = y - y0, fx = x - x0; fy = fy < 0 ? 0 : fy > 1 ? 1 : fy; fx = fx < 0 ? 0 : fx > 1 ? 1 : fx;
  const o = y0 * W + x0;
  return a[o] * (1 - fx) * (1 - fy) + a[o + 1] * fx * (1 - fy) + a[o + W] * (1 - fx) * fy + a[o + W + 1] * fx * fy;
}
// Les valeurs des cases à la phase (phx, phy) (en cases) : blanchies, normalisées. Rend { c, om, mm, nw, nh }.
function casesV3(carte, phx, phy) {
  const { M, loc, W, H } = carte, R = R_V3;
  const nw = Math.floor(W / R - phx) - 2, nh = Math.floor(H / R - phy) - 2;
  if (nw < 8 || nh < 8) return null;
  const n = nw * nh, c0 = new Float64Array(n), mm = new Float64Array(n);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
    const y = (j + 1 + phy) * R, x = (i + 1 + phx) * R;
    c0[j * nw + i] = bilinV3(M, W, H, y, x);
    const l = bilinV3(loc, W, H, y, x) / 6; mm[j * nw + i] = Math.min(1.5, Math.sqrt(Math.max(0, l)));
  }
  const c = new Float64Array(n);
  for (let j = 0; j < nh; j++) { const jm = (j > 0 ? j - 1 : 0) * nw, jp = (j < nh - 1 ? j + 1 : nh - 1) * nw, o = j * nw;
    for (let i = 0; i < nw; i++) { const im = i > 0 ? i - 1 : 0, ip = i < nw - 1 ? i + 1 : nw - 1;
      c[o + i] = c0[o + i] - 0.25 * (c0[jm + i] + c0[jp + i] + c0[o + im] + c0[o + ip]); } }
  let g = 0; for (let q = 0; q < n; q++) g += c[q] * c[q]; g = Math.sqrt(g / n);
  const plancher = Math.max(0.3 * g, 2), om = new Float64Array(n), c2 = new Float64Array(n);
  for (let q = 0; q < n; q++) c2[q] = c[q] * c[q];
  for (let j = 0; j < nh; j++) { const r0 = (j > 0 ? j - 1 : 0) * nw, r2 = (j < nh - 1 ? j + 1 : nh - 1) * nw, r1 = j * nw;
    for (let i = 0; i < nw; i++) { const a0 = i > 0 ? i - 1 : 0, a2 = i < nw - 1 ? i + 1 : nw - 1;
      const e = c2[r0 + a0] + c2[r0 + i] + c2[r0 + a2] + c2[r1 + a0] + c2[r1 + i] + c2[r1 + a2] + c2[r2 + a0] + c2[r2 + i] + c2[r2 + a2];
      om[r1 + i] = mm[r1 + i] / (Math.sqrt(e / 9) + plancher); } }
  for (let q = 0; q < n; q++) c[q] *= om[q];
  return { c, om, mm, nw, nh };
}
// Les 97 projections des cases, la case locale (i, j) étant la case absolue (i + 1 + si, j + 1 + sj).
function projectionsV3(f, cs, si = 0, sj = 0, d0 = 0, d1 = D_V3) {
  const { c, nw, nh } = cs, out = new Float64Array(D_V3);
  for (let d = d0; d < d1; d++) {
    let s = 0;
    for (let j = 0; j < nh; j++) {
      const aj = j + 1 + sj; if (aj < 0 || aj >= P_V3) continue;
      const o = (d * P_V3 + aj) * P_V3 + 1 + si;
      for (let i = 0; i < nw; i++) { const ai = i + 1 + si; if (ai >= 0 && ai < P_V3) s += f.pat[o + i] * c[j * nw + i]; }
    }
    out[d] = s;
  }
  return out;
}

// ── DÉCIDER ───────────────────────────────────────────────────────────────────
// log10 de la borne 2^32 · inf_λ e^{−λt} Π cosh(λ|y_k|) (signes de pile-ou-face sans marque).
export function borneLogV3(y, t, bits = 32) {
  if (!(t > 0)) return 0;
  const a = Array.from(y, Math.abs); let m = 0; for (const v of a) m += v; m /= a.length || 1;
  if (!(m > 0)) return 0;
  const f = (lam) => { let s = -lam * t; for (const v of a) { const x = lam * v; s += x + Math.log1p(Math.exp(-2 * x)) - Math.LN2; } return s; };
  let lo = Math.log(1e-3 / m), hi = Math.log(1e4 / m);
  for (let it = 0; it < 60; it++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(Math.exp(m1)) < f(Math.exp(m2))) hi = m2; else lo = m1; }
  const v = Math.min(0, f(Math.exp((lo + hi) / 2)));
  return (v + bits * Math.LN2) / Math.LN10;
}
// Le meilleur identifiant (et le second) pour les 96 coefficients `y` : score = Σ_octets |Σ c·y|.
// La table d'un octet : |Σ ± y| pour chacune des 256 valeurs (le signe de l'octet est choisi à la pose, photo par photo).
function tableV3(y, T = new Float64Array(12 * 256)) {
  for (let t = 0; t < 12; t++) for (let b = 0; b < 256; b++) { let s = 0; for (let j = 0; j < 8; j++) s += ((b >>> j) & 1 ? 1 : -1) * y[8 * t + j]; T[t * 256 + b] += s < 0 ? -s : s; }
  return T;
}
export function decoderV3(f, y) { return decoderTableV3(f, tableV3(y)); }
function decoderTableV3(f, T) {
  const [c0, c1, c2, c3] = f.code, lim = 1 << BITS_ID;
  let best = -1, best2 = -1, bid = 0;
  for (let id = 1; id < lim; id++) {
    const a = fmix((fmix((id ^ c0) >>> 0) + c1) >>> 0);
    const b = fmix(((a + c2) ^ Math.imul(id, 0x9E3779B1)) >>> 0);
    const d = fmix(((b ^ c3) + Math.imul(id, 0x85EBCA77)) >>> 0);
    const s = T[a & 255] + T[256 + ((a >>> 8) & 255)] + T[512 + ((a >>> 16) & 255)] + T[768 + (a >>> 24)]
      + T[1024 + (b & 255)] + T[1280 + ((b >>> 8) & 255)] + T[1536 + ((b >>> 16) & 255)] + T[1792 + (b >>> 24)]
      + T[2048 + (d & 255)] + T[2304 + ((d >>> 8) & 255)] + T[2560 + ((d >>> 16) & 255)] + T[2816 + (d >>> 24)];
    if (s > best) { best2 = best; best = s; bid = id; } else if (s > best2) best2 = s;
  }
  return { id: bid, t: best, t2: best2 };
}
// Juge une géométrie : rend null (porte fermée) ou { etat, id?, borne, second, sync }.
function jugerV3(f, cs, si, sj) {
  const p0 = projectionsV3(f, cs, si, sj, 0, 1)[0];
  let S = 0; for (let q = 0; q < cs.c.length; q++) S += cs.c[q] * cs.c[q];
  const sync = S > 0 ? p0 / Math.sqrt(S) : 0;
  if (!(sync >= PORTE_SYNC_V3)) return { etat: 'rien', sync, borne: 0 };
  const p = projectionsV3(f, cs, si, sj, 1, D_V3), y = p.subarray(1);
  const d = decoderV3(f, y), lb = borneLogV3(y, d.t), lb2 = borneLogV3(y, d.t2);
  const r = { sync: Math.round(sync * 100) / 100, borne: Math.round(lb * 10) / 10, second: Math.round(lb2 * 10) / 10, version: 3 };
  return idValide(d.id) && lb <= SEUIL_LOG_V3 && lb2 > SEUIL_SECOND_V3 ? { etat: 'lu', id: d.id, ...r } : { etat: 'rien', ...r };
}

// ── LA COUCHE FINE (pleine taille : recadrages) ───────────────────────────────
// La couche « vignette » (ci-dessus) est posée en compensant le contenu de la photo ENTIÈRE : recadrée, une partie de ce
// contenu revient et la brouille (mesuré : recadrage de 2 % lu 4 fois sur 8, de 5 % 1 fois sur 8). Une seconde couche, trois
// fois plus fine (une case = ⅓ case de la vignette, sur la MÊME grille), porte le même mot de code SANS compensation : elle
// disparaît dans la vignette (rien n'y gêne), mais à pleine taille elle compte neuf fois plus de cases et se lit sur
// n'importe quelle partie de la photo. Ses directions sont, elles aussi, tirées de la clé case par case (aucune tuile) ; sa
// synchronisation est le produit de deux suites de la clé (une par axe) : le décalage d'un recadrage se cherche alors axe par
// axe (rapide), son spectre reste plat. Son amplitude suit le grain (masque perceptuel), presque rien sur les aplats.
export const FIN_V3 = 3;                // cases fines par case de la vignette (par côté)
const PF_V3 = 256;                      // grille absolue des directions fines
export const AMP_FIN_V3 = 1, SYNC_FIN_V3 = 0.45, CASE_FIN_MIN_V3 = 2.2;
const PLANCHER_FIN_V3 = 1, DIV_FIN_V3 = 8, RENFORT_FIN_V3 = 3;
const RELECTURE_V3 = true;
const DECALAGE_FIN_V3 = 30;
function finV3(f) {
  if (f.fin) return f.fin;
  const s = f.mots || f.code, n = PF_V3 * PF_V3, pat = new Int8Array(K_V3 * n), s1 = new Int8Array(PF_V3), s2 = new Int8Array(PF_V3);
  for (let d = 0; d < K_V3; d++) {
    const hd = fmix((s[d & 3] ^ Math.imul(d + 7, 0x27D4EB2F) ^ 0x5F1A) >>> 0);
    for (let j = 0; j < PF_V3; j++) {
      const hj = fmix((hd ^ Math.imul(j + 1, 0x165667B1)) >>> 0);
      for (let i = 0; i < PF_V3; i += 32) { const h = fmix((hj ^ Math.imul(i + 1, 0xD3A2646C) ^ s[(d + 2) & 3]) >>> 0); for (let b = 0; b < 32; b++) pat[d * n + j * PF_V3 + i + b] = (h >>> b) & 1 ? 1 : -1; }
    }
  }
  for (let i = 0; i < PF_V3; i += 32) { const a = fmix((s[1] ^ Math.imul(i + 3, 0x9E3779B1) ^ 0xA11CE) >>> 0), b = fmix((s[2] ^ Math.imul(i + 5, 0x85EBCA77) ^ 0xB0B) >>> 0);
    for (let q = 0; q < 32; q++) { s1[i + q] = (a >>> q) & 1 ? 1 : -1; s2[i + q] = (b >>> q) & 1 ? 1 : -1; } }
  f.fin = { pat, s1, s2 };
  return f.fin;
}
// Les 97 projections fines ; la case locale (i, j) est la case absolue (i + 1 + si, j + 1 + sj), rangée en (i + 2 + si).
function projectionsFinV3(fin, cs, si, sj, avecDonnees = true) {
  const { c, nw, nh } = cs, n = PF_V3 * PF_V3, out = new Float64Array(D_V3);
  let s0 = 0;
  for (let j = 0; j < nh; j++) { const aj = j + 2 + sj; if (aj < 0 || aj >= PF_V3) continue; const b = fin.s2[aj]; let r = 0;
    for (let i = 0; i < nw; i++) { const ai = i + 2 + si; if (ai >= 0 && ai < PF_V3) r += fin.s1[ai] * c[j * nw + i]; } s0 += b * r; }
  out[0] = s0;
  if (avecDonnees) for (let d = 0; d < K_V3; d++) { let s = 0; const od = d * n;
    for (let j = 0; j < nh; j++) { const aj = j + 2 + sj; if (aj < 0 || aj >= PF_V3) continue; const o = od + aj * PF_V3 + 2 + si;
      for (let i = 0; i < nw; i++) { const ai = i + 2 + si; if (ai >= 0 && ai < PF_V3) s += fin.pat[o + i] * c[j * nw + i]; } }
    out[1 + d] = s; }
  return out;
}
// Le décodeur de la couche fine : ses signes ne sont pas choisis à la pose (aucune compensation), le score est donc la somme
// SIGNÉE Σ c·y — 2^20 mots possibles (et non 2^32).
function decoderFinV3(f, y) {
  const T = new Float64Array(12 * 256);
  for (let t = 0; t < 12; t++) for (let b = 0; b < 256; b++) { let s = 0; for (let j = 0; j < 8; j++) s += ((b >>> j) & 1 ? 1 : -1) * y[8 * t + j]; T[t * 256 + b] = s; }
  const [c0, c1, c2, c3] = f.code, lim = 1 << BITS_ID;
  let best = -Infinity, best2 = -Infinity, bid = 0;
  for (let id = 1; id < lim; id++) {
    const a = fmix((fmix((id ^ c0) >>> 0) + c1) >>> 0);
    const b = fmix(((a + c2) ^ Math.imul(id, 0x9E3779B1)) >>> 0);
    const d = fmix(((b ^ c3) + Math.imul(id, 0x85EBCA77)) >>> 0);
    const s = T[a & 255] + T[256 + ((a >>> 8) & 255)] + T[512 + ((a >>> 16) & 255)] + T[768 + (a >>> 24)]
      + T[1024 + (b & 255)] + T[1280 + ((b >>> 8) & 255)] + T[1536 + ((b >>> 16) & 255)] + T[1792 + (b >>> 24)]
      + T[2048 + (d & 255)] + T[2304 + ((d >>> 8) & 255)] + T[2560 + ((d >>> 16) & 255)] + T[2816 + (d >>> 24)];
    if (s > best) { best2 = best; best = s; bid = id; } else if (s > best2) best2 = s;
  }
  return { id: bid, t: best, t2: best2 };
}
function jugerFinV3(f, cs, si, sj) {
  const fin = finV3(f), p = projectionsFinV3(fin, cs, si, sj);
  let S = 0; for (let q = 0; q < cs.c.length; q++) S += cs.c[q] * cs.c[q];
  const sync = S > 0 ? p[0] / Math.sqrt(S) : 0;
  if (!(sync >= PORTE_SYNC_V3)) return { etat: 'rien', sync, borne: 0, couche: 'fine' };
  const y = p.subarray(1), d = decoderFinV3(f, y), lb = borneLogV3(y, d.t, BITS_ID), lb2 = borneLogV3(y, d.t2, BITS_ID);
  const r = { sync: Math.round(sync * 100) / 100, borne: Math.round(lb * 10) / 10, second: Math.round(lb2 * 10) / 10, version: 3, couche: 'fine' };
  return idValide(d.id) && lb <= SEUIL_LOG_V3 && lb2 > SEUIL_SECOND_V3 ? { etat: 'lu', id: d.id, ...r } : { etat: 'rien', ...r };
}
// Lire la couche fine d'une luminance entière (géométrie connue : case fine `cf` px, phase de la clé).
function lireFinEntiereV3(f, L, w, h, cf) {
  if (!(cf >= CASE_FIN_MIN_V3)) return null;
  const gr = grilleV3(L, w, h, R_V3 / cf, R_V3 / cf); if (!gr) return null;
  const cs = casesV3(carteV3(gr.g, gr.W, gr.H), FIN_V3 * f.ox, FIN_V3 * f.oy); if (!cs) return null;
  return jugerFinV3(f, cs, 0, 0);
}
// Chercher un recadrage par la couche fine : échelles × phases × décalages (la synchronisation, axe par axe).
function chercherFinV3(f, L, w, h) {
  // La case d'une photo recadrée (bords rognés, ou un carré pris dans le portrait) suit le côté qui la bornait : `caseV3`.
  const fin = finV3(f), refs = [caseV3(w, h)], cands = [];
  const D = DECALAGE_FIN_V3, nd = D + 2;
  for (const e of ECHELLES_V3) for (const ref of refs) {
    const cf = ref * e / FIN_V3; if (!(cf >= CASE_FIN_MIN_V3)) continue;
    const gr = grilleV3(L, w, h, R_V3 / cf, R_V3 / cf); if (!gr) continue;
    const carte = carteV3(gr.g, gr.W, gr.H);
    for (let py = 0; py < R_V3; py++) for (let px = 0; px < R_V3; px++) {
      const cs = casesV3(carte, px / R_V3, py / R_V3); if (!cs) continue;
      const { c, nw, nh } = cs; let S = 0; for (let q = 0; q < c.length; q++) S += c[q] * c[q]; const sS = Math.sqrt(S) || 1;
      // R[dx][j] = Σ_i c(i, j) · s1(i + 2 + dx), puis C(dx, dy) = Σ_j s2(j + 2 + dy) · R[dx][j].
      const Rr = new Float64Array(nd * nh);
      for (let dx = -1; dx <= D; dx++) for (let j = 0; j < nh; j++) { let r = 0; const o = j * nw;
        for (let i = 0; i < nw; i++) { const ai = i + 2 + dx; if (ai < PF_V3) r += fin.s1[ai] * c[o + i]; } Rr[(dx + 1) * nh + j] = r; }
      for (let dx = -1; dx <= D; dx++) for (let dy = -1; dy <= D; dy++) { let s = 0; const o = (dx + 1) * nh;
        for (let j = 0; j < nh; j++) { const aj = j + 2 + dy; if (aj < PF_V3) s += fin.s2[aj] * Rr[o + j]; }
        const z = s / sS; if (z >= 4.5) cands.push({ z, cs, si: dx, sj: dy, e }); }
    }
  }
  cands.sort((a, b) => b.z - a.z);
  return cands.slice(0, 4);
}
// Le motif fin d'un identifiant (synchronisation + mot de code, case par case de la grille absolue) : il ne dépend que de la
// clé et de l'identifiant — calculé une fois pour les photos d'un même article (les 4 derniers gardés, sur la forme de la clé).
function motifFinV3(f, fin, mot) {
  const k = mot.join(','), c = f.motifs || (f.motifs = new Map());
  if (c.has(k)) return c.get(k);
  const n = PF_V3 * PF_V3, out = new Float32Array(n);
  for (let b = 0; b < PF_V3; b++) { const s2 = SYNC_FIN_V3 * fin.s2[b]; for (let a = 0; a < PF_V3; a++) out[b * PF_V3 + a] = s2 * fin.s1[a]; }
  for (let q = 0; q < K_V3; q++) { const w = bitV3(mot, q) / Math.sqrt(K_V3), o = q * n; for (let i = 0; i < n; i++) out[i] += w * fin.pat[o + i]; }
  if (c.size >= 4) c.delete(c.keys().next().value);
  c.set(k, out);
  return out;
}
// POSER la couche fine (avant la couche vignette, qui la compte alors comme du contenu). Rend son MSE (par canal).
function champFinV3(L, w, h, f, mot, cp, porte = null) {
  const fin = finV3(f), cf = cp / FIN_V3, k = R_V3 / cf;
  if (!(cf >= CASE_FIN_MIN_V3)) return null;
  // LE RENFORT (comme la version 2) : un fond noir pur ou blanc pur ne porte rien (le noir reste noir) ; la part qui PEUT
  // porter (l'article) porte d'autant plus, 1/√part, au plus ×RENFORT_FIN_V3 — et toujours dans le budget du PSNR.
  let part = 1;
  if (porte) { let c = 0; for (let i = 0; i < w * h; i += 7) if (porte[i] >= 1) c++; part = Math.max(1e-3, c / Math.ceil(w * h / 7)); }
  const renfort = Math.min(RENFORT_FIN_V3, 1 / Math.sqrt(part));
  const gr = grilleV3(L, w, h, k, k); if (!gr) return null;
  const carte = carteV3(gr.g, gr.W, gr.H);
  // Les valeurs des cases fines (absolues a = −1 … ; rangées en a + 1) : masque × (synchronisation + mot de code).
  const NW = Math.ceil(w / cf) + 4, NH = Math.ceil(h / cf) + 4, v = new Float64Array(NW * NH), n = PF_V3 * PF_V3;
  const ofx = FIN_V3 * f.ox, ofy = FIN_V3 * f.oy, motif = motifFinV3(f, fin, mot);
  for (let b = 0; b < NH && b + 1 < PF_V3; b++) for (let a = 0; a < NW && a + 1 < PF_V3; a++) {
    // centre de la case absolue (a − 1, b − 1) sur la grille de lecture
    const X = (a - 1 + ofx) * R_V3, Y = (b - 1 + ofy) * R_V3;
    const loc = X >= 0 && Y >= 0 && X < gr.W && Y < gr.H ? bilinV3(carte.loc, gr.W, gr.H, Y, X) : 0;
    const m = Math.min(1.5, PLANCHER_FIN_V3 + loc / DIV_FIN_V3);
    if (!(m > 0.02)) continue;
    v[b * NW + a] = AMP_FIN_V3 * renfort * m * motif[b * PF_V3 + a];
  }
  const plan = { v, NW, NH, ofx, ofy };
  // Ce qu'elle coûterait (MSE par canal, bornes comprises), mesuré au pixel sans garder le champ.
  const e2 = energieFinV3(plan, w, h, cf, porte);
  return { mse: e2 / (w * h) * MSE_WC_V3, plan };
}
// La somme des carrés du champ fin au pixel d'une image w × h (case fine de `cf` px ; bornée par `porte`), sans tableau plein.
function energieFinV3({ v, NW, NH, ofx, ofy }, w, h, cf, porte) {
  const ax = new Int32Array(w), fx = new Float64Array(w); let e2 = 0;
  for (let x = 0; x < w; x++) { const u = x / cf - ofx + 1; const i = Math.floor(u); ax[x] = i; fx[x] = Math.sin(Math.PI * (u - i) / 2) ** 2; }
  for (let y = 0; y < h; y++) { const u = y / cf - ofy + 1, b = Math.floor(u), gy = Math.sin(Math.PI * (u - b) / 2) ** 2; if (b < 0 || b + 1 >= NH) continue;
    for (let x = 0; x < w; x++) { const a = ax[x], gx = fx[x]; if (a < 0 || a + 1 >= NW) continue;
      const o = b * NW + a; let d = (v[o] * (1 - gx) + v[o + 1] * gx) * (1 - gy) + (v[o + NW] * (1 - gx) + v[o + NW + 1] * gx) * gy;
      if (porte) { if (d < 0) d = -d; const p = porte[y * w + x]; if (p < d) d = p; } e2 += d * d; } }
  return e2;
}

// ── LIRE ──────────────────────────────────────────────────────────────────────
export const ECHELLES_V3 = Array.from({ length: 17 }, (_, i) => 1 / (1 - i * 0.0075));
const DECALAGE_MAX_V3 = 24;
// `opts.recadrage` : chercher aussi les recadrages (par défaut oui) ; `opts.rotations` : quarts de tour et miroir.
export function lireMarqueV3(rgba, w, h, cle, { lum = null, recadrage = true, rotations = true } = {}) {
  const f = formeV3(cle);
  if (!f || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', version: 3 };
  const L = lum || luminance(rgba, w, h);
  let meilleur = { etat: 'rien', borne: 0, version: 3 }, n = 0, soft3 = null;
  const garder = (r) => { if (r && r.etat !== 'lu' && r.borne < meilleur.borne) meilleur = r; };
  const entiere = (g, gw, gh, extra) => {
    const cp = caseV3(gw, gh);
    for (const [ax, ay] of [[1, 1], [1, 1 - 0.5 / gh], [1, 1 + 0.5 / gh], [1 - 0.5 / gw, 1], [1 + 0.5 / gw, 1]]) {
      const gr = grilleV3(g, gw, gh, R_V3 / cp * ax, R_V3 / cp * ay); if (!gr) continue;
      const cs = casesV3(carteV3(gr.g, gr.W, gr.H), f.ox, f.oy); if (!cs) continue;
      if (!soft3) soft3 = softV3(f, cs);
      const r = jugerV3(f, cs, 0, 0); n++;
      if (r.etat === 'lu') return { ...r, ...extra };
      garder(r);
    }
    return null;
  };
  let r = entiere(L, w, h, { geometrie: 'entiere' }); if (r) return r;
  if (rotations) for (const [q, mir] of [[1, false], [2, false], [3, false], [0, true]]) {
    const t = tourner(L, w, h, q, mir);
    r = entiere(t.gris, t.w, t.h, { geometrie: 'entiere', tour: q, miroir: mir }); if (r) return r;
  }
  // La couche fine, photo entière (à pleine taille), puis les recadrages.
  const cf = caseV3(w, h) / FIN_V3;
  r = lireFinEntiereV3(f, L, w, h, cf); n++;
  if (r && r.etat === 'lu') return { ...r, geometrie: 'entiere' };
  garder(r);
  if (recadrage) for (const k of chercherFinV3(f, L, w, h)) {
    const rr = jugerFinV3(f, k.cs, k.si, k.sj); n++;
    if (rr.etat === 'lu') return { ...rr, geometrie: 'recadree', echelle: k.e };
    garder(rr);
  }
  return { ...meilleur, essais: n, soft3 };
}
// Les coefficients de la géométrie nominale (photo entière, sans tour), en unités de bruit (synchro + 96) : l'ACCORD de
// plusieurs photos d'une même annonce les additionne (`accordMarques`) quand aucune ne se lit seule.
function softV3(f, cs) {
  let S = 0; for (let q = 0; q < cs.c.length; q++) S += cs.c[q] * cs.c[q];
  const p = projectionsV3(f, cs), k = S > 0 ? 1 / Math.sqrt(S) : 0;
  return Array.from(p, (v) => Math.round(v * k * 1000) / 1000);
}
// L'accord (version 3) : la somme des coefficients de n photos divisée par √n reste du bruit centré réduit sans marque, la
// marque s'y ajoute n fois ; jugée par la MÊME décision qu'une photo seule (porte de synchro, borne, écart du second).
export function accordV3(softs, cle) {
  const f = formeV3(cle), l = (Array.isArray(softs) ? softs : []).filter((p) => Array.isArray(p) && p.length === D_V3 && p.every(Number.isFinite));
  if (!f || l.length < 2) return null;
  // La synchro (signe fixe) s'additionne : Σ / √n. Les 12 octets, eux, ont des signes choisis photo par photo : on additionne
  // les tables |Σ ± y| (combinaison non cohérente). La borne est alors celle des n × 96 coefficients mis bout à bout, avec
  // 2^20 identifiants × 2^(12 n) choix de signes (`bits`).
  let s0 = 0; for (const p of l) s0 += p[0]; s0 /= Math.sqrt(l.length);
  if (!(s0 >= PORTE_SYNC_V3)) return null;
  const T = new Float64Array(12 * 256), z = new Float64Array((D_V3 - 1) * l.length);
  l.forEach((p, i) => { tableV3(p.slice(1), T); for (let k = 1; k < D_V3; k++) z[i * (D_V3 - 1) + k - 1] = p[k]; });
  const d = decoderTableV3(f, T), bits = BITS_ID + 12 * l.length;
  const lb = borneLogV3(z, d.t, bits), lb2 = borneLogV3(z, d.t2, bits);
  return idValide(d.id) && lb <= SEUIL_LOG_V3 && lb2 > SEUIL_SECOND_V3 ? d.id : null;
}

// ── POSER ─────────────────────────────────────────────────────────────────────
// Résout A x = b (Gauss avec pivot partiel), A n × n (Float64Array), modifiés.
function resoudreV3(A, b, n) {
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i * n + k]) > Math.abs(A[p * n + k])) p = i;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const piv = A[k * n + k] || 1e-12;
    for (let i = k + 1; i < n; i++) { const m = A[i * n + k] / piv; if (!m) continue; for (let j = k; j < n; j++) A[i * n + j] -= m * A[k * n + j]; b[i] -= m * b[k]; }
  }
  const x = new Float64Array(n);
  for (let k = n - 1; k >= 0; k--) { let s = b[k]; for (let j = k + 1; j < n; j++) s -= A[k * n + j] * x[j]; x[k] = s / (A[k * n + k] || 1e-12); }
  return x;
}
// POSER (version 3) : `rgba` modifié EN PLACE. Rend true si la marque est posée (et `info` si demandé).
// Les bornes d'une image (par pixel, en luminance) : `borne` « le noir reste noir, le blanc reste blanc » (rampe dans les
// ombres), `haut` (la même, vers le clair), `zone` (0 hors des ombres ; 1 … BANDES_V3 : blocs 8 × 8 dont la luminance moyenne
// est sous SOMBRE_V3), `att` (le poids d'une case dans les ombres), `orig` (la luminance).
function bornesV3(rgba, w, h, avecAtt = true) {
  const borne = new Float32Array(w * h), orig = new Float32Array(w * h), i0 = 1 / WC_V3[0], i1 = 1 / WC_V3[1], i2 = 1 / WC_V3[2];
  for (let i = 0, o = 0; i < w * h; i++, o += 4) {
    const r = rgba[o], g = rgba[o + 1], bl = rgba[o + 2];
    orig[i] = 0.299 * r + 0.587 * g + 0.114 * bl;
    let b = (r < 255 - r ? r : 255 - r) * i0; const bg = (g < 255 - g ? g : 255 - g) * i1, bb = (bl < 255 - bl ? bl : 255 - bl) * i2;
    if (bg < b) b = bg; if (bb < b) b = bb; borne[i] = b; }
  // Les ombres : la marque y est atténuée (rampe) et sa moyenne y est ramenée sous zéro, comme sur le reste de la photo.
  const zone = zonesV3(rgba, w, h);
  const att = avecAtt ? new Float32Array(w * h) : null;
  for (let i = 0; i < w * h; i++) {
    if (zone[i]) { const g = orig[i] <= 8 ? 0 : orig[i] >= 56 ? 1 : (orig[i] - 8) / 48; borne[i] *= g; if (att) att[i] = ATT_SOMBRE_V3 * g; } else if (att) att[i] = 1; }
  return { borne, haut: borne, zone, att, orig };
}
// Les ombres d'une image : blocs 8 × 8 dont la luminance moyenne est sous SOMBRE_V3 (0 ailleurs ; 1 … BANDES_V3 sinon).
function zonesV3(rgba, w, h) {
  const zone = new Uint8Array(w * h);
  for (let by = 0; by < h; by += 8) { const y1 = Math.min(h, by + 8);
    for (let bx = 0; bx < w; bx += 8) { const x1 = Math.min(w, bx + 8); let s = 0;
      for (let y = by; y < y1; y++) for (let x = bx, o = (y * w + bx) * 4; x < x1; x++, o += 4) s += 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
      const m = s / ((y1 - by) * (x1 - bx)), z = m < SOMBRE_V3 ? 1 + Math.floor(m / (SOMBRE_V3 / BANDES_V3)) : 0;
      if (z) for (let y = by; y < y1; y++) zone.fill(z, y * w + bx, y * w + x1); } }
  return zone;
}
// La borne d'UN pixel (la même que `bornesV3`, calculée à la volée : la photo à pleine taille ne garde aucun tableau de bornes).
function borneDeV3(r, g, bl, z) {
  let b = (r < 255 - r ? r : 255 - r) / WC_V3[0]; const bg = (g < 255 - g ? g : 255 - g) / WC_V3[1], bb = (bl < 255 - bl ? bl : 255 - bl) / WC_V3[2];
  if (bg < b) b = bg; if (bb < b) b = bb;
  if (z) { const L = 0.299 * r + 0.587 * g + 0.114 * bl; b *= L <= 8 ? 0 : L >= 56 ? 1 : (L - 8) / 48; }
  return b;
}
// (16 déc.) Au-delà de PIX_TRAVAIL_V3 pixels (une photo de téléphone : 12 Mpx), la marque est CALCULÉE sur une copie réduite
// (moyenne par zone) — ses cases sont définies en fractions de la photo, pas en pixels — puis RENDUE à pleine taille (les
// bornes, les ombres et le PSNR jugés sur la vraie photo, à la volée : aucun tableau de bornes à pleine taille). Mesuré (node) :
// 1200 × 1600 en ≈ 0,22 s (v2 : 0,09 s), 12 Mpx en ≈ 0,8 s (v2 : 0,57 s) ; en parallèle (src/travailPool.js) dans l'app.
export const PIX_TRAVAIL_V3 = 1000000;
function reduireV3(rgba, w, h, W, H) {
  // (sommes entières, une ligne de sortie à la fois)
  const out = new Uint8ClampedArray(W * H * 4), acc = new Uint32Array(W * 3), cx = new Uint32Array(W);
  const kx = W / w, ky = H / h, ix = new Int32Array(w);
  for (let x = 0; x < w; x++) { ix[x] = Math.min(W - 1, Math.floor(x * kx)) * 3; cx[ix[x] / 3]++; }
  let y = 0;
  for (let Y = 0; Y < H; Y++) { acc.fill(0); let ny = 0;
    for (; y < h && Math.min(H - 1, Math.floor(y * ky)) === Y; y++, ny++)
      for (let x = 0, o = y * w * 4; x < w; x++, o += 4) { const q = ix[x]; acc[q] += rgba[o]; acc[q + 1] += rgba[o + 1]; acc[q + 2] += rgba[o + 2]; }
    for (let X = 0, o = Y * W * 4; X < W; X++, o += 4) { const n = cx[X] * ny || 1; out[o] = acc[X * 3] / n; out[o + 1] = acc[X * 3 + 1] / n; out[o + 2] = acc[X * 3 + 2] / n; out[o + 3] = 255; } }
  return out;
}
export function poserMarqueV3(rgba, w, h, { cle, id, cible = CIBLE_PSNR_V3, info = null, travail = PIX_TRAVAIL_V3 } = {}) {
  const f = formeV3(cle);
  if (!f || !idValide(id) || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  // La photo de TRAVAIL (réduite au-delà de `travail` pixels) et la photo RENDUE (toujours celle-ci, à sa taille).
  const red = w * h > travail ? Math.sqrt(travail / (w * h)) : 1;
  const tw = red < 1 ? Math.max(1, Math.round(w * red)) : w, th = red < 1 ? Math.max(1, Math.round(h * red)) : h;
  const src0 = red < 1 ? reduireV3(rgba, w, h, tw, th) : rgba;
  return poserV3Sur(src0, tw, th, f, id, cible, info, { rgba, w, h });
}
function poserV3Sur(rgba, w, h, f, id, cible, info, dest) {
  const cp = caseV3(w, h), k = R_V3 / cp;
  const B0 = bornesV3(rgba, w, h), { borne, haut, zone, att, orig } = B0;
  const mot = motsV3(f.code, id);
  const L = orig;
  const gr = grilleV3(L, w, h, k, k); if (!gr) return false;
  const lire = (g) => casesV3(carteV3(g, gr.W, gr.H), f.ox, f.oy);
  const cs = lire(gr.g); if (!cs) return false;
  const { nw, nh } = cs, n = nw * nh;
  let S = 0; for (let q = 0; q < n; q++) S += cs.c[q] * cs.c[q]; const sS = Math.sqrt(S) || 1;
  const p0 = projectionsV3(f, cs);
  // Les directions vues par les cases de la photo, et le poids de chaque case (masque perceptuel × normalisation).
  const pat = new Int8Array(D_V3 * n);
  for (let d = 0; d < D_V3; d++) for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) pat[d * n + j * nw + i] = f.pat[(d * P_V3 + j + 1) * P_V3 + i + 1];
  let om = 0; for (let q = 0; q < n; q++) om += cs.om[q]; om = om / n || 1;
  const m = new Float64Array(n), gm = new Float64Array(n);
  // Dans les ombres la retouche est plafonnée : la case y porte d'autant moins (sinon le système compenserait ailleurs).
  const ga = grilleV3(att, w, h, k, k);
  for (let q = 0; q < n; q++) {
    const a = bilinV3(ga.g, ga.W, ga.H, (Math.floor(q / nw) + 1 + f.oy) * R_V3, (q % nw + 1 + f.ox) * R_V3);
    const o = cs.om[q] / om; m[q] = cs.mm[q] * o * a; gm[q] = m[q] * o;
  }
  const Gm = new Float64Array(D_V3 * D_V3);
  { // Gram pondéré : chaque direction en flottants (signe × poids), puis des produits scalaires simples.
    const pf = new Float64Array(D_V3 * n), pw = new Float64Array(n);
    for (let i = 0; i < D_V3 * n; i++) pf[i] = pat[i];
    for (let a = 0; a < D_V3; a++) { const oa = a * n; for (let q = 0; q < n; q++) pw[q] = pf[oa + q] * gm[q];
      for (let b = a; b < D_V3; b++) { let s = 0; const ob = b * n; for (let q = 0; q < n; q++) s += pw[q] * pf[ob + q]; Gm[a * D_V3 + b] = s; Gm[b * D_V3 + a] = s; } } }
  const resoudre = (e) => resoudreV3(Float64Array.from(Gm), Float64Array.from(e), D_V3);
  // Le champ de la retouche (en luminance), case par case, puis à un point quelconque (bosses cos², aucun bord).
  const champ = (lam) => {
    const wg = new Float64Array((nh + 4) * (nw + 4)), W4 = nw + 4;
    for (let q = 0; q < n; q++) { let s = 0; for (let d = 0; d < D_V3; d++) s += lam[d] * pat[d * n + q]; wg[(Math.floor(q / nw) + 2) * W4 + (q % nw) + 2] = m[q] * s; }
    return wg;
  };
  // Les poids d'un axe : position (en cases, relative à la case absolue 0) → deux cases et leur part.
  const axe = (N, toCase) => { const i0 = new Int32Array(N), fr = new Float64Array(N);
    for (let x = 0; x < N; x++) { const u = toCase(x), iu = Math.floor(u); i0[x] = iu; fr[x] = Math.sin(Math.PI * (u - iu) / 2) ** 2; } return { i0, fr }; };
  const W4 = nw + 4, H4 = nh + 4;
  const val = (wg, ax, ay, x, y) => {
    // case absolue a ⇒ indice a + 1 dans wg (la case locale 0 est la case absolue 1, rangée en 2).
    let a = ax.i0[x] + 1, b = ay.i0[y] + 1; const fx = ax.fr[x], fy = ay.fr[y];
    if (a < 0 || b < 0 || a >= W4 - 1 || b >= H4 - 1) return 0;
    const o = b * W4 + a;
    return (wg[o] * (1 - fx) + wg[o + 1] * fx) * (1 - fy) + (wg[o + W4] * (1 - fx) + wg[o + W4 + 1] * fx) * fy;
  };
  // Sur la GRILLE (rapide) : le champ échantillonné au centre de chaque px de grille, borné par la borne moyenne.
  const gax = axe(gr.W, (X) => (X + 0.5) / k / cp - f.ox), gay = axe(gr.H, (Y) => (Y + 0.5) / k / cp - f.oy);
  const bg = grilleV3(borne, w, h, k, k).g;
  const surGrille = (lam) => { const wg = champ(lam), g = Float32Array.from(gr.g); let e = 0;
    for (let Y = 0; Y < gr.H; Y++) for (let X = 0; X < gr.W; X++) { let d = val(wg, gax, gay, X, Y); const b = bg[Y * gr.W + X]; d = d > b ? b : d < -b ? -b : d; g[Y * gr.W + X] += d; e += d * d; }
    const c2 = lire(g); return { p: c2 ? projectionsV3(f, c2) : null, mse: e / (gr.W * gr.H) * MSE_WC_V3 }; };
  // Les cibles pour un τ : signe de chaque octet du mot choisi pour s'accorder au contenu, puis « au moins τ·√S ».
  const cibles = (tau) => {
    const T = tau * sS, cc = new Float64Array(K_V3);
    for (let g = 0; g < 12; g++) { let a = 0, b = 0;
      for (let j = 0; j < 8; j++) { const k2 = 8 * g + j, c = bitV3(mot, k2), p = p0[1 + k2]; a += Math.max(0, T - c * p) ** 2; b += Math.max(0, T + c * p) ** 2; }
      const s = b < a ? -1 : 1; for (let j = 0; j < 8; j++) cc[8 * g + j] = s * bitV3(mot, 8 * g + j); }
    const t = new Float64Array(D_V3); t[0] = Math.max(TAU_SYNC_V3 * sS, p0[0]);
    for (let q = 0; q < K_V3; q++) t[1 + q] = cc[q] * Math.max(T, cc[q] * p0[1 + q]);
    return t;
  };
  // Résolution itérative sur la grille (gain mesuré, puis corrections).
  let gam = null;
  const resoudreTau = (tau) => {
    const t = cibles(tau); let lam = new Float64Array(D_V3), p = p0, mse = 0;
    for (let it = 0; it < 4; it++) {
      const e = new Float64Array(D_V3); for (let d = 0; d < D_V3; d++) e[d] = t[d] - p[d];
      let dl = resoudre(e);
      if (gam == null) { // premier pas : une retouche d'essai de ≈ 2 niveaux, pour mesurer le gain de la chaîne
        const wg = champ(dl); let r2 = 0; for (const v of wg) r2 += v * v; const rms = Math.sqrt(r2 / (n || 1)) || 1;
        dl = dl.map((v) => v * 2 / rms);
        const s = surGrille(dl); if (!s.p) return null;
        const Gd = new Float64Array(D_V3); for (let a = 0; a < D_V3; a++) { let v = 0; for (let b = 0; b < D_V3; b++) v += Gm[a * D_V3 + b] * dl[b]; Gd[a] = v; }
        let num = 0, den = 0; for (let d = 0; d < D_V3; d++) { num += (s.p[d] - p0[d]) * Gd[d]; den += Gd[d] * Gd[d]; }
        gam = den > 0 && num > 0 ? num / den : 1;
        continue;
      }
      for (let d = 0; d < D_V3; d++) dl[d] /= gam;
      lam = lam.map((v, d) => v + dl[d]);
      const s = surGrille(lam); if (!s.p) return null; p = s.p; mse = s.mse;
    }
    return { lam, p, mse, t };
  };
  const psnr = (mse) => (mse > 0 ? 10 * Math.log10(255 * 255 / mse) : 99);
  // L'amplitude : le plus grand τ dont le PSNR prévu tient la cible (bissection sur la grille).
  // (log du MSE à peu près linéaire en τ : sécante, au plus 4 résolutions)
  let hi = TAU_MAX_V3, sol = resoudreTau(hi);
  if (!sol) return false;
  const vise = cible + 0.3;
  if (psnr(sol.mse) < vise) {
    let a = { tau: TAU_MIN_V3, s: resoudreTau(TAU_MIN_V3) }, b = { tau: TAU_MAX_V3, s: sol };
    if (!a.s) return false;
    let best = psnr(a.s.mse) >= vise ? a : null;
    for (let it = 0; it < 2 && best; it++) {
      const pa = psnr(a.s.mse), pb = psnr(b.s.mse);
      let t = pa === pb ? (a.tau + b.tau) / 2 : a.tau + (pa - vise) * (b.tau - a.tau) / (pa - pb);
      t = Math.min(b.tau - 0.01, Math.max(a.tau + 0.01, t - 0.005));
      const st = resoudreTau(t); if (!st) break;
      if (psnr(st.mse) >= vise) { a = { tau: t, s: st }; best = a; } else b = { tau: t, s: st };
    }
    if (best) { sol = best.s; hi = best.tau; } else {
      // (mesuré : 1 photo inventée sur 36, un parquet en paysage) Même τ minimal dépasse la cible : le contenu brouille trop
      // la couche vignette. Elle prend alors TOUT le budget (jusqu'au plancher, la couche fine n'a plus rien) : la solution de
      // τ maximal ramenée au plancher (retouche et cibles réduites d'autant, une direction déjà juste) se lit mieux qu'un
      // τ minimal qui ne se lit pas.
      const r = Math.sqrt(255 * 255 / Math.pow(10, (PSNR_PLANCHER_V3 + 0.2) / 10) / Math.max(1e-9, sol.mse));
      if (r < 1) sol = { lam: sol.lam.map((v) => v * r), t: sol.t.map((v, d) => p0[d] + r * (v - p0[d])), mse: sol.mse * r * r, p: sol.p };
      hi = TAU_MAX_V3 * Math.min(1, r);
    }
  }
  // LA COUCHE FINE : ce qui reste du budget jusqu'au plancher (PSNR_PLANCHER_V3 + 0,2), au plus son amplitude naturelle. Elle
  // est rendue AVEC la couche vignette (un seul arrondi) ; la relecture de la couche vignette la voit donc comme du contenu.
  const fine = champFinV3(orig, w, h, f, mot, cp, haut);
  let rFin = 0;
  if (fine) {
    const permis = Math.max(0, 255 * 255 / Math.pow(10, (PSNR_PLANCHER_V3 + 0.2) / 10) - sol.mse * 1.1);
    rFin = Math.min(1, Math.sqrt(permis / Math.max(1e-9, fine.mse)));
  }
  // Le rendu au pixel d'une image W × H (la photo de travail, ou la vraie photo à sa taille) : ses bornes, ses ombres.
  //   champPixels : le champ des deux couches au pixel (flottant) ; `decaler` : un décalage uniforme par zone (sombre / le
  //   reste) qui garde la luminance moyenne de chaque zone au plus à −DERIVE_V3 (la marque n'éclaircit JAMAIS, ni partout ni
  //   dans les ombres ; un décalage uniforme est hors de la bande lue), calculé SUR CE CHAMP (bornes comprises) ; puis UNE
  //   écriture arrondie.
  const rendu = (img, W, H, B, planF, gainF) => {
    // Les axes (position → deux cases et leur part cos²) des deux couches, une fois ; le champ est évalué au pixel, sans
    // tableau plein (aucune allocation par pixel, aucune fonction mathématique dans les boucles).
    const cpR = caseV3(W, H), pax = axe(W, (x) => x / cpR - f.ox), pay = axe(H, (y) => y / cpR - f.oy);
    const cfR = cpR / FIN_V3, fax = planF ? axe(W, (x) => x / cfR - planF.ofx + 1) : null, fay = planF ? axe(H, (y) => y / cfR - planF.ofy + 1) : null;
    const vF = planF ? planF.v : null, NWF = planF ? planF.NW : 0, NHF = planF ? planF.NH : 0;
    const NZ = BANDES_V3 + 1, off = new Float64Array(NZ), { borne: bo, zone: zo } = B;
    let gFin = gainF, wg = null, src = null;
    const tX0 = new Int32Array(W), tX1 = new Float64Array(W), fX0 = new Int32Array(W), fX1 = new Float64Array(W);
    for (let x = 0; x < W; x++) { const a0 = pax.i0[x] + 1; tX0[x] = a0 >= 0 && a0 < W4 - 1 ? a0 : -1; tX1[x] = pax.fr[x];
      if (fax) { const a = fax.i0[x]; fX0[x] = a >= 0 && a + 1 < NWF ? a : -1; fX1[x] = fax.fr[x]; } else fX0[x] = -1; }
    // le champ (luminance) d'une ligne y, posé dans `ligne`
    const ligne = new Float64Array(W);
    const champLigne = (y) => {
      const b0 = pay.i0[y] + 1, fy = pay.fr[y], okT = b0 >= 0 && b0 < H4 - 1, oT = b0 * W4;
      const bF = fay ? fay.i0[y] : -1, gy = fay ? fay.fr[y] : 0, okF = vF && bF >= 0 && bF + 1 < NHF, oF = bF * NWF, g = gFin;
      for (let x = 0; x < W; x++) { let d = 0;
        if (okT) { const a0 = tX0[x]; if (a0 >= 0) { const fx = tX1[x], o = oT + a0; d = (wg[o] * (1 - fx) + wg[o + 1] * fx) * (1 - fy) + (wg[o + W4] * (1 - fx) + wg[o + W4 + 1] * fx) * fy; } }
        if (okF) { const a = fX0[x]; if (a >= 0) { const gx = fX1[x], o = oF + a; d += g * ((vF[o] * (1 - gx) + vF[o + 1] * gx) * (1 - gy) + (vF[o + NWF] * (1 - gx) + vF[o + NWF + 1] * gx) * gy); } }
        ligne[x] = d; }
    };
    // LES POINTS DE MESURE (une fois) : tous ceux des ombres, un sur 9 ailleurs (pondéré d'autant). `decaler` et l'estimation
    // du PSNR s'y calculent ; l'image n'est écrite qu'UNE fois, avec ses réglages déjà choisis.
    // (des ombres immenses — plus de 4 Mpx, une grande photo sombre — : un point sur 4 là aussi, pondéré d'autant, pour la
    // mémoire du téléphone ; sinon tous : la moyenne d'une petite ombre doit être exacte, elle ne doit jamais s'éclaircir)
    let nZ = 0; for (let i = 0; i < W * H; i++) if (zo[i]) nZ++;
    const pasZ = nZ > 4e6 ? 2 : 1;
    const garde = (x, y, z) => (z ? (pasZ === 1 || ((x & 1) === 0 && (y & 1) === 0)) : (y % 3 === 1 && x % 3 === 1));
    let nP = 0; const nTot = new Float64Array(NZ);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const z = zo[i]; nTot[z]++; if (garde(x, y, z)) nP++; }
    const P = new Int32Array(nP), V = new Float32Array(nP), BP = new Float32Array(nP), nn = new Float64Array(NZ);
    nP = 0;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const z = zo[i]; if (garde(x, y, z)) {
      P[nP] = i; BP[nP] = bo ? bo[i] : borneDeV3(img[i * 4], img[i * 4 + 1], img[i * 4 + 2], z); nP++; nn[z]++; } }
    // le poids d'un point de chaque zone (pixels de la zone / points gardés)
    const poids = new Float64Array(NZ); for (let z = 0; z < NZ; z++) poids[z] = nn[z] ? nTot[z] / nn[z] : 0;
    // le champ aux points de mesure
    const champPoints = () => {
      const g = gFin;
      for (let q = 0; q < nP; q++) { const i = P[q], y = (i / W) | 0, x = i - y * W; let d = 0;
        const b0 = pay.i0[y] + 1; if (b0 >= 0 && b0 < H4 - 1) { const a0 = tX0[x]; if (a0 >= 0) { const fx = tX1[x], fy = pay.fr[y], o = b0 * W4 + a0;
          d = (wg[o] * (1 - fx) + wg[o + 1] * fx) * (1 - fy) + (wg[o + W4] * (1 - fx) + wg[o + W4 + 1] * fx) * fy; } }
        if (vF) { const bF = fay.i0[y], a = fX0[x]; if (a >= 0 && bF >= 0 && bF + 1 < NHF) { const gx = fX1[x], gy = fay.fr[y], o = bF * NWF + a;
          d += g * ((vF[o] * (1 - gx) + vF[o + 1] * gx) * (1 - gy) + (vF[o + NWF] * (1 - gx) + vF[o + NWF + 1] * gx) * gy); } }
        V[q] = d; }
    };
    // `decaler` : un décalage uniforme par zone (sombre / le reste) qui garde la luminance moyenne de chaque zone au plus à
    // −DERIVE_V3 (la marque n'éclaircit JAMAIS, ni partout ni dans les ombres ; un décalage uniforme est hors de la bande lue),
    // calculé sur le champ BORNÉ.
    const s0 = new Float64Array(NZ);
    const decaler = () => {
      champPoints(); off.fill(0);
      for (let it = 0; it < 5; it++) {
        s0.fill(0); for (let q = 0; q < nP; q++) { const z = zo[P[q]]; let d = V[q] + off[z]; const b = BP[q]; if (d > b) d = b; else if (d < -b) d = -b; s0[z] += d; }
        let fini = true;
        for (let z = 0; z < NZ; z++) { const m = nn[z] ? s0[z] / nn[z] : -DERIVE_V3; if (Math.abs(m + DERIVE_V3) > DERIVE_V3 / 4) { fini = false; off[z] -= m + DERIVE_V3; } }
        if (fini) break;
      }
    };
    // le PSNR estimé aux points de mesure (arrondi compris), sans écrire
    const w0 = WC_V3[0], w1 = WC_V3[1], w2 = WC_V3[2];
    const rond = (s, v) => { const z = v < 0 ? 0 : v > 255 ? 255 : Math.floor(v + 0.5); return (z - s) * (z - s); };
    const estimer = (lam) => { wg = champ(lam); decaler(); let e = 0;
      const S = src || img;
      for (let q = 0; q < nP; q++) { const i = P[q], o = i * 4, z = zo[i]; let d = V[q] + off[z]; const b = BP[q]; if (d > b) d = b; else if (d < -b) d = -b;
        const s0_ = S[o], s1 = S[o + 1], s2 = S[o + 2], c = rond(s0_, s0_ + d * w0) + rond(s1, s1 + d * w1) + rond(s2, s2 + d * w2);
        e += c * poids[z]; }
      return psnr(e / (W * H * 3)); };
    const psnrDe = (e) => psnr(e / (W * H * 3));
    // UNE écriture (un Uint8ClampedArray arrondit et borne lui-même) ; rend la somme des carrés des écarts.
    const ecrire = () => {
      if (!src) src = img.slice(0, W * H * 4);
      const u8 = img instanceof Uint8ClampedArray; let e = 0;
      for (let y = 0; y < H; y++) { champLigne(y);
        for (let x = 0, i = y * W, o = i * 4; x < W; x++, i++, o += 4) { const z = zo[i], s0 = src[o], s1 = src[o + 1], s2 = src[o + 2];
          let d = ligne[x] + off[z]; const b = bo ? bo[i] : borneDeV3(s0, s1, s2, z); if (d > b) d = b; else if (d < -b) d = -b;
          if (u8) { img[o] = s0 + d * w0; img[o + 1] = s1 + d * w1; img[o + 2] = s2 + d * w2; }
          else { const z0 = s0 + d * w0, z1 = s1 + d * w1, z2 = s2 + d * w2; img[o] = z0 < 0 ? 0 : z0 > 255 ? 255 : Math.round(z0); img[o + 1] = z1 < 0 ? 0 : z1 > 255 ? 255 : Math.round(z1); img[o + 2] = z2 < 0 ? 0 : z2 > 255 ? 255 : Math.round(z2); }
          const e0 = img[o] - s0, e1 = img[o + 1] - s1, e2 = img[o + 2] - s2; e += e0 * e0 + e1 * e1 + e2 * e2; } }
      return e;
    };
    const passe = (lam) => { wg = champ(lam); decaler(); return psnrDe(ecrire()); };
    return {
      // la luminance rendue (sans écrire l'image) : pour la relecture
      lum: (lam) => { wg = champ(lam); decaler(); const Lr = new Float32Array(W * H);
        for (let y = 0; y < H; y++) { champLigne(y); for (let x = 0, i = y * W; x < W; x++, i++) { let d = ligne[x] + off[zo[i]]; const b = bo[i]; if (d > b) d = b; else if (d < -b) d = -b; Lr[i] = B.orig[i] + d; } }
        return Lr; },
      // écrit l'image ; garde d'invisibilité : le PSNR RÉEL (les deux couches) ne descend jamais sous le plancher ; sinon la
      // retouche est réduite (la marque sera plus faible sur cette photo : sa lecture le dira, jamais une image visiblement
      // retouchée). Rend le PSNR.
      ecrire: (lam) => {
        // Le budget restant (bornes de la vraie photo plus serrées que prévu : fond noir ou blanc pur) va à la couche fine,
        // celle des recadrages : une fois, au plus ×1,6, gardé seulement si le plancher tient (estimé aux points de mesure,
        // puis jugé sur l'image écrite).
        const p0 = estimer(lam);
        if (vF && p0 > PSNR_PLANCHER_V3 + 0.35) {
          const g0 = gFin; gFin = g0 * Math.min(1.6, Math.pow(10, (p0 - PSNR_PLANCHER_V3 - 0.2) / 20) * 1.2);
          if (!(estimer(lam) >= PSNR_PLANCHER_V3 + 0.15)) gFin = g0;
        }
        let p = passe(lam);
        const msePlancher = 255 * 255 / Math.pow(10, (PSNR_PLANCHER_V3 + 0.1) / 10);
        for (let it = 0; it < 3 && p < PSNR_PLANCHER_V3; it++) {
          const mse = 255 * 255 / Math.pow(10, p / 10), r = Math.sqrt(Math.max(0.05, Math.min(1, msePlancher / mse)) * 0.95);
          lam = lam.map((v) => v * r); gFin *= r; p = passe(lam);
        }
        return p;
      },
    };
  };
  let lam = sol.lam;
  // Une relecture du champ rendu (sur la grille de lecture, sans réécrire l'image) puis une correction : le modèle de la
  // grille et le rendu au pixel diffèrent un peu (bornes, arrondis).
  const ici = dest.rgba === rgba;
  const rt = rendu(rgba, w, h, B0, fine ? fine.plan : null, rFin);
  if (RELECTURE_V3) {
    const c2 = lire(grilleV3(rt.lum(lam), w, h, k, k).g);
    if (c2) { const p = projectionsV3(f, c2), e = new Float64Array(D_V3); for (let d = 0; d < D_V3; d++) e[d] = sol.t[d] - p[d];
      const dl = resoudre(e); lam = lam.map((v, d) => v + dl[d] / gam); }
  }
  let psnrFinal;
  if (ici) psnrFinal = rt.ecrire(lam);
  else {
    // À LA VRAIE TAILLE : les mêmes cases (fractions de la photo), les bornes et les ombres de la vraie photo.
    // (les bornes à la volée : seules les ombres sont gardées, un octet par pixel)
    const { rgba: R2, w: W2, h: H2 } = dest, B2 = { borne: null, zone: zonesV3(R2, W2, H2) };
    psnrFinal = rendu(R2, W2, H2, B2, fine ? fine.plan : null, rFin).ecrire(lam);
  }
  if (info) Object.assign(info, { tau: Math.round(hi * 1000) / 1000, psnr: Math.round(psnrFinal * 100) / 100, cases: n, travail: ici ? null : [w, h] });
  return true;
}

// ── POSER ET LIRE : LES TROIS VERSIONS ─────────────────────────────────────────
// Pose : la version 3 (celle qui part depuis le 16 déc.) ; `version: 2` ou `version: 1` posent les anciennes (bancs de
// compatibilité).
export function poserMarqueCle(rgba, w, h, { cle, id, amplitude, version = VERSION_MARQUE } = {}) {
  if (version === 1) return poserMarqueCleV1(rgba, w, h, { cle, id, ...(amplitude != null ? { amplitude } : {}) });
  if (version === 3) return poserMarqueV3(rgba, w, h, { cle, id });
  return poserMarqueV2(rgba, w, h, { cle, id, ...(amplitude != null ? { amplitude } : {}) });
}
// Lecture : la version 3, puis — sans lecture — la version 2 (9 au 16 déc.), puis la version 1 (avant le 9 déc.). Rend la lecture de la
// version qui a lu, ou celle de la version 2 (« rien », avec `soft`) enrichie du `proj` de la version 1 pour l'accord.
export function lireMarqueCle(rgba, w, h, cle) {
  if (!cleValide(cle) || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const lum = luminance(rgba, w, h);
  const r3 = lireMarqueV3(rgba, w, h, cle, { lum });
  if (r3.etat === 'lu') return r3;
  const r2 = lireMarqueV2(rgba, w, h, cle, { lum });
  if (r2.etat === 'lu') return r2;
  const r1 = lireMarqueCleV1(rgba, w, h, cle);
  if (r1.etat === 'lu') return r1;
  return { ...r2, proj: r1.proj || null, scoreV1: r1.score, borneV3: r3.borne, soft3: r3.soft3 || null };
}

// ── L'API DE L'ATELIER (9 déc. 2026) ──────────────────────────────────────────
// `image` : { data: Uint8ClampedArray (RGBA), width, height } (une ImageData). `identite` : { cle, id } — SA clé
// (`vrm_cle_marque`) et l'identifiant opaque de l'article (`marqueId`, `nouvelId`). Rend une NOUVELLE image marquée (la
// source n'est pas touchée), ou null (clé ou identifiant invalides : rien n'est posé).
export function poserMarque(image, identite) {
  const { cle, id } = identite || {};
  if (!image || !image.data || !(image.width > 0) || !(image.height > 0)) return null;
  const data = new Uint8ClampedArray(image.data);
  return poserMarqueCle(data, image.width, image.height, { cle, id: Number(id) }) ? { data, width: image.width, height: image.height } : null;
}
// Rend { identite: { id, version }, confiance } (version 2 : confiance = z, au moins SEUIL_Z_V2 ; version 1 : son score de
// synchronisation) ou null (« pas su » : aucune marque lue avec une confiance suffisante — jamais un identifiant deviné).
export function lireMarque(image, { cle } = {}) {
  if (!image || !image.data || !cleValide(cle)) return null;
  const r = lireMarqueCle(image.data, image.width, image.height, cle);
  return r && r.etat === 'lu' && idValide(r.id) ? { identite: { id: r.id, version: r.version || 1 }, confiance: r.version === 3 ? -r.borne : r.version === 2 ? r.confiance : r.score } : null;
}

// ── L'ACCORD DE PLUSIEURS PHOTOS D'UNE MÊME ANNONCE (1er déc. 2026, republier-main — décision de Julien) ─────────────
// Toutes les photos d'une annonce publiée par VRM portent la MÊME marque. L'extension en lit jusqu'à 3 ; l'annonce est
// reconnue SEULE si :
//   · deux lectures concordent (même identifiant, chacune avec sa somme juste) ;
//   · ou UNE lecture intègre et AUCUNE contradiction (les autres ne lisent rien) ;
//   · ou, aucune ne lisant seule, la lecture COMBINÉE (les coefficients des photos additionnés : le bruit se moyenne, la
//     marque s'ajoute) passe le seuil ET la somme de contrôle — une lecture intègre de plus, jamais une ressemblance.
// Deux identifiants différents lus ⇒ RIEN (contradiction : « pas su »). Rend { id, par } ou { id: null, raison }.
// `lectures` : [{ etat, id, proj }] (sorties de `lireMarqueCle`, `proj` : coefficients normés du meilleur essai).
export function accordMarques(lectures, cle) {
  const l = (Array.isArray(lectures) ? lectures : []).filter((x) => x && typeof x === 'object');
  const lus = l.filter((x) => x.etat === 'lu' && idValide(Number(x.id))).map((x) => Number(x.id));
  const distincts = [...new Set(lus)];
  if (distincts.length > 1) return { id: null, raison: 'contradiction' };
  if (distincts.length === 1) return { id: distincts[0], par: lus.length >= 2 ? 'deux' : 'une' };
  // (16 déc., version 3) D'abord les coefficients de la version 3 (photo entière), additionnés.
  const id3 = accordV3(l.map((x) => x.soft3), cle);
  if (id3 != null) return { id: id3, par: 'combinee' };
  // (9 déc., version 2) Les coefficients de chaque photo sont en unités de bruit : leur somme divisée par √n reste du bruit
  // centré réduit sans marque, et la marque s'y ajoute n fois. Décodée et jugée par la MÊME décision (seuil ET écart).
  const f2 = formeV2(cle);
  const softs = l.map((x) => x.soft).filter((p) => Array.isArray(p) && p.length === CHIPS_V2 + 1 && p.every(Number.isFinite));
  if (f2 && softs.length >= 2) {
    const y = new Array(CHIPS_V2).fill(0);
    for (const p of softs) for (let k = 0; k < CHIPS_V2; k++) y[k] += p[k + 1] / Math.sqrt(softs.length);
    const id2 = decisionV2(decoderV2(f2, y));
    if (id2 != null) return { id: id2, par: 'combinee' };
  }
  const f = formeDe(cle);
  const projs = l.map((x) => x.proj).filter((p) => Array.isArray(p) && p.length === NB_BITS_CLE + 1 && p.every(Number.isFinite));
  if (!f || projs.length < 2) return { id: null, raison: 'rien' };
  const somme = new Array(NB_BITS_CLE + 1).fill(0);
  for (const p of projs) for (let k = 0; k <= NB_BITS_CLE; k++) somme[k] += p[k];
  // La synchronisation doit être de bon signe et dominer comme pour une photo seule (part de l'énergie expliquée).
  const e = somme.reduce((a, b) => a + b * b, 0) || 1;
  // (marquée : la synchro porte ≈ 0,30 de la norme ; on exige la moitié, et le bon signe)
  if (!(somme[0] > 0) || !(somme[0] / Math.sqrt(e) >= 0.5 * POIDS_SYNC_CLE / Math.sqrt(POIDS_SYNC_CLE * POIDS_SYNC_CLE + NB_BITS_CLE))) return { id: null, raison: 'rien' };
  const id = lireId(f, somme.slice(1));
  return id == null ? { id: null, raison: 'rien' } : { id, par: 'combinee' };
}
// Le code rangé par la lecture (`photo_marque_*`) pour une marque À CLÉ : « k » + l'identifiant (jamais confondu avec un N°
// lu par l'ancienne marque, qui reste un nombre seul).
export const codeMarqueCle = (id) => (idValide(id) ? 'k' + id : '');
export function idDuCode(code) { const m = /^k(\d{1,7})$/.exec(String(code == null ? '' : code).trim()); const id = m ? Number(m[1]) : null; return idValide(id) ? id : null; }
