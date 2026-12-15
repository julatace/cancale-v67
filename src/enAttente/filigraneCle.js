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

export const VERSION_MARQUE = 2;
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

// ── POSER ET LIRE : LES DEUX VERSIONS ──────────────────────────────────────────
// Pose : la version 2 (celle qui part depuis le 9 déc.) ; `version: 1` pose l'ancienne (bancs de compatibilité).
export function poserMarqueCle(rgba, w, h, { cle, id, amplitude, version = VERSION_MARQUE } = {}) {
  if (version === 1) return poserMarqueCleV1(rgba, w, h, { cle, id, ...(amplitude != null ? { amplitude } : {}) });
  return poserMarqueV2(rgba, w, h, { cle, id, ...(amplitude != null ? { amplitude } : {}) });
}
// Lecture : la version 2, puis — sans lecture — la version 1 (les photos marquées avant le 9 déc.). Rend la lecture de la
// version qui a lu, ou celle de la version 2 (« rien », avec `soft`) enrichie du `proj` de la version 1 pour l'accord.
export function lireMarqueCle(rgba, w, h, cle) {
  if (!cleValide(cle) || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const r2 = lireMarqueV2(rgba, w, h, cle);
  if (r2.etat === 'lu') return r2;
  const r1 = lireMarqueCleV1(rgba, w, h, cle);
  if (r1.etat === 'lu') return r1;
  return { ...r2, proj: r1.proj || null, scoreV1: r1.score };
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
  return r && r.etat === 'lu' && idValide(r.id) ? { identite: { id: r.id, version: r.version || 1 }, confiance: r.version === 2 ? r.confiance : r.score } : null;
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
