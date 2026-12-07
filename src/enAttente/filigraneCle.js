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

// ── L'IDENTIFIANT OPAQUE ──────────────────────────────────────────────────────
export const idValide = (id) => Number.isInteger(id) && id > 0 && id < (1 << BITS_ID);
// Tiré au hasard (`alea` : () => [0, 1[, crypto par défaut), jamais l'un de `pris` (les identifiants déjà donnés à SES dossiers).
export function nouvelId(pris = new Set(), alea = null) {
  const tirer = alea || (() => { try { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; } catch (_) { return Math.random(); } });
  const deja = new Set([...pris].map(Number));
  for (let essai = 0; essai < 64; essai++) { const id = 1 + Math.floor(tirer() * ((1 << BITS_ID) - 1)); if (idValide(id) && !deja.has(id)) return id; }
  return null;
}

// ══════════════════════════════════════════════════════════════════════════════
//  VERSION 2 (2 déc. 2026, lot marque-irreprochable — Julien : « le filigrane doit être irréprochable »)
// ══════════════════════════════════════════════════════════════════════════════
// Mesuré avant (scripts/bancs/marque-stress.cjs) : la version 1 tombait dès qu'on recadrait d'une valeur qu'elle n'essayait
// pas (4 %, 12 %, 20 %), qu'on tournait la photo (redresser, ±2°, réglage « rotation » de Republier), qu'on la retournait
// (miroir), et sur les petites tailles servies. Sa somme de 20 bits laissait passer environ 1 lecture fausse sur 100 000
// tentatives au hasard. La version 2 garde le PRINCIPE (tout le signal tiré de SA clé, contenu = identifiant opaque, aucun
// octet ni métadonnée ajouté) et change la MÉTHODE :
//   · LA TUILE : G × G cases (G = 16 à 19, case de 6 ou 7 px normés : tirés de la clé). Chaque case porte la SYNCHRO (±1
//     tiré de la clé) plus UN bit codé, brouillé (±1 tiré de la clé) et placé par une permutation tirée de la clé.
//   · LE CONTENU : identifiant (20 bits) + somme À CLÉ de 40 bits = 60 bits, protégés par un code convolutif (longueur 7,
//     rendement 1/3, générateurs 133/171/165) : 198 bits codés, répétés sur les cases restantes, décodés par Viterbi sur les
//     valeurs SOUPLES (correction d'erreurs).
//   · LA POSE suit la texture : plus d'énergie dans les zones texturées, beaucoup moins sur les fonds unis (le grain visible
//     sur un fond studio disparaît) — mesuré : PSNR, SSIM, grain des aplats.
//   · LA LECTURE RETROUVE LA GRILLE au lieu de la supposer : l'autocorrélation de l'image (la tuile se répète) donne la
//     période ET l'angle (recadrage jusqu'à 20 %, zoom, rotation, redressement) ; l'image est repliée sur UNE tuile ; la
//     synchro donne le décalage et l'orientation (8 : miroir, quart de tour) ; puis Viterbi, puis la somme à clé.
//   · FAUX POSITIFS : une lecture n'est rendue que si la somme de 40 bits (tirée de la clé) est juste ET la synchro au-dessus
//     de son seuil. Au plus TENTATIVES_MAX_CLE décodages par image ⇒ probabilité d'une lecture fausse sur une image sans SA
//     marque ≤ 32 × 2⁻⁴⁰ ≈ 2,9 × 10⁻¹¹ (calcul dans docs/passation/2026-12-02-marque-irreprochable.md).
//   · LA VERSION 1 n'est relue que si l'appelant donne les identifiants de SES dossiers marqués en version 1 (`anciens`) et
//     seulement pour eux (mesuré le 2 déc. : aucune clé ni aucun dossier marqué en base — la porte reste pour la sûreté).

export const VERSION_MARQUE_CLE = 2;
export const BITS_MAC_CLE = 40;
const K_CONV = 7, POLYS_CONV = [0o133, 0o171, 0o165];
const N_INFO = BITS_ID + BITS_MAC_CLE, N_CODE = (N_INFO + K_CONV - 1) * POLYS_CONV.length;   // 198
export const AMPLITUDE_CLE = 3.0;            // niveaux de gris (RMS de la tuile = 1) × masque de texture
export const RENFORT_CLE = 0.7;              // une marque reposée ALIGNÉE sur celle qui se lit encore : 70 % de l'amplitude
export const MASQUE_MIN_CLE = 0.4, MASQUE_MAX_CLE = 1.7, SIGMA_REF_CLE = 7;
const ALPHA_SYNC = 0.55, BETA_DATA = 0.835;   // α² ≈ 0,3 de l'énergie pour la synchro
export const SEUIL_SYNC_CLE = 0.2;           // corrélation de la synchro (en plus de la somme de 40 bits)
export const TENTATIVES_MAX_CLE = 32;        // décodages au plus par image (borne des faux positifs)
const SB = 4;                                // sous-cases par case pour la recherche du décalage

// LA FORME DU SIGNAL (version 2), tirée de la clé — mémorisée par clé.
const _formes = new Map();
export function formeDe(cle) {
  if (!cleValide(cle)) return null;
  if (_formes.has(cle)) return _formes.get(cle);
  const r = hasard(motsCle(cle, 'forme-v2'));
  const cas = 6 + Math.floor(r() * 2);                  // 6 ou 7 (mesuré : 4–5 tombait sous WebP 640 px)
  const grille = 16 + Math.floor(r() * 4);              // 16 à 19
  const D = grille * grille;
  const rs = hasard(motsCle(cle, 'synchro-v2')), rb = hasard(motsCle(cle, 'brouillage-v2')), rp = hasard(motsCle(cle, 'place-v2'));
  const sync = new Float64Array(D), brouille = new Int8Array(D), place = new Int16Array(D);
  for (let i = 0; i < D; i++) { sync[i] = rs() < 0.5 ? -1 : 1; brouille[i] = rb() < 0.5 ? -1 : 1; }
  let m = 0; for (let i = 0; i < D; i++) m += sync[i]; m /= D; let n = 0; for (let i = 0; i < D; i++) { sync[i] -= m; n += sync[i] * sync[i]; }
  n = Math.sqrt(n / D); for (let i = 0; i < D; i++) sync[i] /= n;
  const ordre = Array.from({ length: D }, (_, i) => i);
  for (let i = D - 1; i > 0; i--) { const j = Math.floor(rp() * (i + 1)); const t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t; }
  for (let i = 0; i < D; i++) place[ordre[i]] = i % N_CODE;
  const f = { v: 2, cas, grille, D, sync, brouille, place, mac: motsCle(cle, 'somme-v2') };
  if (_formes.size > 8) _formes.clear();
  _formes.set(cle, f);
  return f;
}

// ── LA SOMME À CLÉ (40 bits) ET LE CODE CONVOLUTIF ─────────────────────────────
function macCle(f, id) {
  const m = f.mac;
  const h1 = fmix((fmix((id ^ m[0]) >>> 0) ^ m[1]) >>> 0);
  const h2 = fmix((fmix((Math.imul(id, 0x9E3779B1) ^ m[2]) >>> 0) ^ m[3] ^ h1) >>> 0);
  return [h1, h2 & 0xFF];
}
function motInfo(f, id) {
  const [h1, h2] = macCle(f, id), b = [];
  for (let i = 0; i < BITS_ID; i++) b.push((id >>> i) & 1);
  for (let i = 0; i < 32; i++) b.push((h1 >>> i) & 1);
  for (let i = 0; i < 8; i++) b.push((h2 >>> i) & 1);
  return b;
}
const parite = (x) => { x ^= x >>> 4; x ^= x >>> 2; x ^= x >>> 1; return x & 1; };
function coder(info) {
  const out = [];
  let reg = 0;
  for (const b of info.concat(new Array(K_CONV - 1).fill(0))) { reg = ((reg << 1) | b) & 0x7F; for (const p of POLYS_CONV) out.push(parite(reg & p)); }
  return out;
}
// Viterbi sur valeurs souples (positif ⇒ 1). Rend les N_INFO bits d'information.
function viterbi(souple) {
  const NS = 64, T = N_INFO + K_CONV - 1;
  let met = new Float64Array(NS).fill(-Infinity); met[0] = 0;
  const choix = new Uint8Array(T * NS);
  const sorties = new Int8Array(128 * 3);
  for (let reg = 0; reg < 128; reg++) for (let j = 0; j < 3; j++) sorties[reg * 3 + j] = parite(reg & POLYS_CONV[j]) ? 1 : -1;
  for (let t = 0; t < T; t++) {
    const nv = new Float64Array(NS).fill(-Infinity);
    const y0 = souple[3 * t], y1 = souple[3 * t + 1], y2 = souple[3 * t + 2];
    const finale = t >= N_INFO;
    for (let s = 0; s < NS; s++) { if (met[s] === -Infinity) continue;
      for (let b = 0; b < (finale ? 1 : 2); b++) {
        const reg = ((s << 1) | b) & 0x7F, ns = reg & 0x3F;
        const v = met[s] + y0 * sorties[reg * 3] + y1 * sorties[reg * 3 + 1] + y2 * sorties[reg * 3 + 2];
        if (v > nv[ns]) { nv[ns] = v; choix[t * NS + ns] = s; }
      } }
    met = nv;
  }
  const bits = new Array(T); let s = 0;
  for (let t = T - 1; t >= 0; t--) { bits[t] = s & 1; s = choix[t * NS + s]; }
  return bits.slice(0, N_INFO);
}
function idDuMot(f, b) {
  let id = 0; for (let i = 0; i < BITS_ID; i++) if (b[i]) id |= (1 << i);
  id >>>= 0;
  if (!idValide(id)) return null;
  const [h1, h2] = macCle(f, id);
  for (let i = 0; i < 32; i++) if (b[BITS_ID + i] !== ((h1 >>> i) & 1)) return null;
  for (let i = 0; i < 8; i++) if (b[BITS_ID + 32 + i] !== ((h2 >>> i) & 1)) return null;
  return id;
}
// Pour les audits : le code convolutif seul (encodeur, Viterbi), éprouvé sans image.
export const CODEC_CLE = { coder: (bits) => coder(bits), viterbi: (souple) => viterbi(souple), N_INFO, N_CODE };
export function tuileCle(f, id) {
  const code = coder(motInfo(f, id)), t = new Float64Array(f.D);
  for (let i = 0; i < f.D; i++) t[i] = ALPHA_SYNC * f.sync[i] + BETA_DATA * f.brouille[i] * (code[f.place[i]] ? 1 : -1);
  let e = 0; for (let i = 0; i < f.D; i++) e += t[i] * t[i]; e = Math.sqrt(e / f.D);
  for (let i = 0; i < f.D; i++) t[i] /= e;
  return t;
}

// ── POSER (version 2) ─────────────────────────────────────────────────────────
// `rgba` modifié EN PLACE. Rend true si la marque est posée (clé et identifiant valides).
// `geometrie` (rendue par une lecture juste de CETTE photo) : la marque est posée ALIGNÉE sur celle qui s'y lit encore (même
// période, même angle, même décalage, même orientation) — elle la RENFORCE au lieu d'en croiser une seconde (mesuré le 2 déc. :
// deux grilles du même identifiant décalées se brouillent l'une l'autre après la recompression du site).
export function poserMarqueCle(rgba, w, h, { cle, id, geometrie = null, amplitude = geometrie ? AMPLITUDE_CLE * RENFORT_CLE : AMPLITUDE_CLE, plancher = 1, marge = 0 } = {}) {
  const f = formeDe(cle);
  if (!f || !idValide(id) || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  const t = tuileCle(f, id), G = f.grille;
  const pasCase = f.cas * Math.min(w, h) / COTE_NORME_CLE;
  // Le masque de texture : écart-type local de la luminance (fenêtre ≈ une case), intégrales.
  const W1 = w + 1, I = new Float64Array(W1 * (h + 1)), I2 = new Float64Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0, s2 = 0; for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, l = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
    s += l; s2 += l * l; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; I2[(y + 1) * W1 + x + 1] = I2[y * W1 + x + 1] + s2; } }
  const R = Math.max(2, Math.round(pasCase / 2));
  const g = geometrie, M = G * SB, n2 = g ? g.ux * g.ux + g.uy * g.uy : 1;
  // La case (continue) d'un pixel : grille ordinaire, ou l'inverse exact de la lecture (repli, sous-décalage, orientation, décalage).
  const caseDe = (x, y) => {
    if (!g) return [x / pasCase - 0.5, y / pasCase - 0.5];
    const X = (x + 0.5) * g.k - 0.5 - g.zx, Y = (y + 0.5) * g.k - 0.5 - g.zy;
    let a = (X * g.ux + Y * g.uy) / n2, b = (-X * g.uy + Y * g.ux) / n2; a -= Math.floor(a); b -= Math.floor(b);
    const cx = (a * M - g.ox) / SB - 0.5, cy = (b * M - g.oy) / SB - 0.5;
    let x1 = cx, y1 = cy; if (g.o & 4) { x1 = cy; y1 = cx; }
    const i = g.o & 1 ? G - 1 - x1 : x1, j = g.o & 2 ? G - 1 - y1 : y1;
    return [i - g.dx, j - g.dy];
  };
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const [gx, gy] = caseDe(x, y);
      const y0 = Math.floor(gy), fy = gy - y0, r0 = ((y0 % G) + G) % G, r1 = (r0 + 1) % G;
      const x0 = Math.floor(gx), fx = gx - x0;
      const c0 = ((x0 % G) + G) % G, c1 = (c0 + 1) % G;
      const v = (t[r0 * G + c0] * (1 - fx) + t[r0 * G + c1] * fx) * (1 - fy) + (t[r1 * G + c0] * (1 - fx) + t[r1 * G + c1] * fx) * fy;
      const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1), n = (yb - ya) * (xb - xa);
      const s = I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa];
      const s2 = I2[yb * W1 + xb] - I2[ya * W1 + xb] - I2[yb * W1 + xa] + I2[ya * W1 + xa];
      const sig = Math.sqrt(Math.max(0, s2 / n - (s / n) * (s / n)));
      // Plancher des aplats proportionnel à la luminance (loi de Weber : un écart d'un niveau se voit sur un fond sombre,
      // pas sur un fond studio clair) — mesuré : grain des aplats ≤ 0,5 % de leur luminance.
      const pl = plancher * MASQUE_MIN_CLE * Math.max(0.5, Math.min(1.2, (s / n) / 190)) * AMPLITUDE_CLE / amplitude;
      const masque = Math.max(pl, Math.min(MASQUE_MAX_CLE, sig / SIGMA_REF_CLE));
      const d = amplitude * masque * v, o = (y * w + x) * 4;
      // MARGE AUX EXTRÊMES (2 déc.) : un blanc pur (fond blanchi par « Améliorer », studio surexposé) ou un noir pur rognait la
      // moitié du signal (255 + d reste 255). Le pixel est d'abord ramené à `marge` du bord (≈ l'amplitude locale : 1 à 3
      // niveaux, invisible), la marque s'y pose alors entière. Seulement quand la relecture l'exige (`marge` > 0, `ESCALADE_CLE`).
      const mg = marge > 0 ? Math.min(24, Math.ceil(amplitude * masque * marge)) : 0;
      for (let c = 0; c < 3; c++) { let b = rgba[o + c]; if (b > 255 - mg) b = 255 - mg; else if (b < mg) b = mg; const z = b + d; rgba[o + c] = z < 0 ? 0 : z > 255 ? 255 : Math.round(z); }
    }
  }
  return true;
}

// ── POSER EN DERNIER, PUIS RELIRE (2 déc., décision de Julien : « l'app fait les retouches, la marque se pose en dernier,
// juste avant l'envoi, puis se relit ») ─────────────────────────────────────────────────────────────────────────────────
// `rgba` : les pixels FINIS (toutes les retouches de l'app faites), SANS la marque de ce passage. `simuler(px, w, h)` rend les
// formes que le site servira de cette photo (l'export de l'app puis la recompression du site : JPEG, côté 800…) —
// [{ rgba, w, h }]. La marque est posée, chaque forme relue avec SA clé ; une forme qui ne rend pas CET identifiant ⇒ la marque
// est reposée plus forte (d'abord dans la texture, où elle ne se voit pas, puis sur les aplats), au plus `ESCALADE_CLE`.
// Rend { ok: true, pas, amplitude } (rgba = la photo marquée et VÉRIFIÉE) · { ok: false, raison } (rgba inchangé : la photo
// ne part pas marquée sans preuve — l'appelant le dit). `geometrie` : renforcer une marque qui se lit encore (alignée).
// [× amplitude dans la texture, × plancher des aplats, marge aux extrêmes] — mesuré le 2 déc. (scripts/bancs/marque-stress.cjs,
// chaînes « verifiee ») : la plupart des photos passent au pas 0 (la marque d'avant, inchangée) ; un fond blanchi par « Améliorer »
// demande la marge ; les pas suivants ne servent qu'aux photos presque entièrement unies.
export const ESCALADE_CLE = Object.freeze([[1, 1, 0], [1, 1, 0.6], [1.2, 1.3, 1], [1.5, 1.6, 1.3], [2, 2.2, 1.6]]);
export async function marquerVerifie(rgba, w, h, { cle, id, simuler, geometrie = null } = {}) {
  if (!formeDe(cle) || !idValide(id) || typeof simuler !== 'function') return { ok: false, raison: 'parametres' };
  const base = new Uint8ClampedArray(rgba);
  const a0 = geometrie ? AMPLITUDE_CLE * RENFORT_CLE : AMPLITUDE_CLE;
  let dernier = null;
  for (let pas = 0; pas < ESCALADE_CLE.length; pas++) {
    const [ka, kp, km] = ESCALADE_CLE[pas], px = new Uint8ClampedArray(base);
    if (!poserMarqueCle(px, w, h, { cle, id, geometrie, amplitude: a0 * ka, plancher: kp, marge: km })) return { ok: false, raison: 'pose' };
    let formes = null; try { formes = await simuler(px, w, h); } catch (_) { formes = null; }
    if (!Array.isArray(formes) || !formes.length) return { ok: false, raison: 'simulation' };
    const lus = formes.map((v) => (v && v.rgba ? lireMarqueCle(v.rgba, v.w, v.h, cle) : { etat: 'rien' }));
    // Un AUTRE identifiant lu (jamais attendu) ⇒ on s'arrête : rien n'est posé, c'est dit.
    if (lus.some((l) => l.etat === 'lu' && l.id !== id)) return { ok: false, raison: 'autre' };
    dernier = lus;
    if (lus.every((l) => l.etat === 'lu' && l.id === id)) { rgba.set(px); return { ok: true, pas, amplitude: a0 * ka, plancher: kp, marge: km }; }
  }
  return { ok: false, raison: 'illisible', scores: (dernier || []).map((l) => l.score) };
}

// ── LIRE (version 2) ──────────────────────────────────────────────────────────
// FFT radix 2 en place (re, im : Float64Array de longueur n, puissance de 2).
function fft1(re, im, n, inv) {
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2;
        const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
function fft2(re, im, n, inv) {
  const r = new Float64Array(n), i2 = new Float64Array(n);
  for (let y = 0; y < n; y++) { const o = y * n; for (let x = 0; x < n; x++) { r[x] = re[o + x]; i2[x] = im[o + x]; } fft1(r, i2, n, inv); for (let x = 0; x < n; x++) { re[o + x] = r[x]; im[o + x] = i2[x]; } }
  for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { r[y] = re[y * n + x]; i2[y] = im[y * n + x]; } fft1(r, i2, n, inv); for (let y = 0; y < n; y++) { re[y * n + x] = r[y]; im[y * n + x] = i2[y]; } }
}
// La luminance de travail : ramenée à « petit côté = 512 » par moyenne de surface si l'image est plus grande, telle quelle sinon.
function grisTravail(rgba, w, h) {
  const k = Math.min(1, COTE_NORME_CLE / Math.min(w, h));
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  const out = new Float32Array(W * H), cnt = new Float32Array(W * H);
  for (let y = 0; y < h; y++) { const Y = Math.min(H - 1, Math.floor(y * k));
    for (let x = 0; x < w; x++) { const X = Math.min(W - 1, Math.floor(x * k)), i = (y * w + x) * 4; out[Y * W + X] += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; cnt[Y * W + X]++; } }
  for (let i = 0; i < W * H; i++) out[i] = cnt[i] ? out[i] / cnt[i] : 0;
  return { gris: out, w: W, h: H, echelle: k };
}
// Passe-haut (moyenne locale retirée) divisé par l'écart local (le signal est proportionnel à la texture), borné.
function passeHaut(g, w, h) {
  const R = 5, W1 = w + 1, I = new Float64Array(W1 * (h + 1)), I2 = new Float64Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0, s2 = 0; for (let x = 0; x < w; x++) { const v = g[y * w + x]; s += v; s2 += v * v; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; I2[(y + 1) * W1 + x + 1] = I2[y * W1 + x + 1] + s2; } }
  const hp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) { const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1), n = (yb - ya) * (xb - xa);
      const s = I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa];
      const s2 = I2[yb * W1 + xb] - I2[ya * W1 + xb] - I2[yb * W1 + xa] + I2[ya * W1 + xa];
      const m = s / n, sig = Math.sqrt(Math.max(0, s2 / n - m * m));
      const v = (g[y * w + x] - m) / (sig + 2);
      hp[y * w + x] = v > 2.5 ? 2.5 : v < -2.5 ? -2.5 : v; } }
  return hp;
}
// L'autocorrélation (normalisée) d'une région centrale ≤ 512 × 512, zéros autour (FFT N × N).
function autocorrelation(hp, w, h) {
  const rw = Math.min(w, 512), rh = Math.min(h, 512), x0 = (w - rw) >> 1, y0 = (h - rh) >> 1;
  let N = 64; while (N < 2 * Math.max(rw, rh)) N <<= 1;
  const re = new Float64Array(N * N), im = new Float64Array(N * N);
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) re[y * N + x] = hp[(y + y0) * w + x + x0];
  fft2(re, im, N, false);
  for (let i = 0; i < N * N; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
  fft2(re, im, N, true);
  const z = re[0] || 1;
  // Normalisée par le recouvrement (une région décalée de (dx, dy) ne recouvre que (rw−|dx|)(rh−|dy|) pixels).
  // Au-delà de 55 % de la région, le recouvrement est trop petit : la valeur (renormalisée) ne serait que du bruit.
  const A = (dx, dy) => { const ax = Math.abs(dx), ay = Math.abs(dy); if (ax >= 0.55 * rw || ay >= 0.55 * rh) return 0;
    const v = re[(((dy % N) + N) % N) * N + (((dx % N) + N) % N)];
    return (v / z) * (rw * rh) / ((rw - ax) * (rh - ay)); };
  return { A, rw, rh };
}
// Valeur bilinéaire de l'autocorrélation en un point réel.
const Abil = (A, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  return (A(x0, y0) * (1 - fx) + A(x0 + 1, y0) * fx) * (1 - fy) + (A(x0, y0 + 1) * (1 - fx) + A(x0 + 1, y0 + 1) * fx) * fy; };
// Le pic le plus proche de (x, y) dans ±2 px, affiné (parabole) : [px, py, valeur].
function picPres(A, x, y) {
  const xi = Math.round(x), yi = Math.round(y); let bx = xi, by = yi, bv = -Infinity;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const v = A(xi + dx, yi + dy); if (v > bv) { bv = v; bx = xi + dx; by = yi + dy; } }
  const para = (a, b, c) => { const d = a - 2 * b + c; return d < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / d)) : 0; };
  return [bx + para(A(bx - 1, by), bv, A(bx + 1, by)), by + para(A(bx, by - 1), bv, A(bx, by + 1)), bv];
}
// Les grilles candidates : vecteur u (une période de tuile, px de travail) dont les multiples ET les perpendiculaires sont des pics.
function grillesCandidates(A, Pattendu, rw, rh, combien = 10) {
  const rMin = 0.55 * Pattendu, rMax = Math.min(2.3 * Pattendu, Math.min(rw, rh) / 2.2);
  if (!(rMax > rMin)) return [];
  // Un vrai vecteur de base : u, u⊥, 2u, 2u⊥ sont des pics ; ses moitiés et le milieu (u ± u⊥)/2 n'en sont pas (sinon c'est
  // une diagonale ou un multiple de la vraie grille).
  const S = (ux, uy) => A(ux, uy) + A(-uy, ux) + 0.5 * (A(2 * ux, 2 * uy) + A(-2 * uy, 2 * ux))
    - Math.max(0, Abil(A, (ux - uy) / 2, (uy + ux) / 2)) - Math.max(0, Abil(A, (ux + uy) / 2, (uy - ux) / 2))
    - Math.max(0, Abil(A, ux / 2, uy / 2)) - Math.max(0, Abil(A, -uy / 2, ux / 2));
  const cand = [];
  const R = Math.ceil(rMax);
  for (let uy = -R; uy <= R; uy++) for (let ux = 1; ux <= R; ux++) {
    const r2 = ux * ux + uy * uy; if (r2 < rMin * rMin || r2 > rMax * rMax) continue;
    if (Math.abs(uy) > ux) continue;                      // angle dans [−45°, 45°] : une grille carrée, une seule fois
    cand.push([S(ux, uy), ux, uy]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  const garde = [];
  for (const c of cand) {
    if (garde.length >= combien) break;
    if (garde.some((g) => Math.hypot(g[1] - c[1], g[2] - c[2]) < 3)) continue;
    garde.push(c);
  }
  // Affinage par les harmoniques 1 à 3, sur les deux axes : moindres carrés u = Σ k·p_k / Σ k².
  return garde.map(([s, ux, uy]) => {
    let sx = 0, sy = 0, sk = 0;
    for (let k = 1; k <= 3; k++) {
      if (k * Math.hypot(ux, uy) > Math.min(rw, rh) / 1.6) break;
      const p = picPres(A, k * ux, k * uy); if (p[2] > 0) { sx += k * p[0] * p[2]; sy += k * p[1] * p[2]; sk += k * k * p[2]; }
      const q = picPres(A, -k * uy, k * ux); if (q[2] > 0) { sx += k * q[1] * q[2]; sy += -k * q[0] * q[2]; sk += k * k * q[2]; }
    }
    return sk > 0 ? [sx / sk, sy / sk, s] : [ux, uy, s];
  });
}
// Replie le passe-haut sur UNE tuile (G·SB × G·SB sous-cases) pour la grille u (et u⊥).
function replier(hp, w, h, ux, uy, G) {
  const n2 = ux * ux + uy * uy, M = G * SB, S = new Float64Array(M * M), N = new Float64Array(M * M);
  const ax = ux / n2, ay = uy / n2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = x * ax + y * ay, b = -x * ay + y * ax;
    a -= Math.floor(a); b -= Math.floor(b);
    const i = Math.min(M - 1, Math.floor(a * M)), j = Math.min(M - 1, Math.floor(b * M));
    S[j * M + i] += hp[y * w + x]; N[j * M + i]++;
  }
  for (let i = 0; i < M * M; i++) S[i] = N[i] ? S[i] / N[i] : 0;
  return S;
}
// Les cases (G × G) pour un sous-décalage (ox, oy), puis les 8 orientations (miroir, quart de tour).
function cases(S, G, ox, oy) {
  const M = G * SB, C = new Float64Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let s = 0;
    for (let yy = 0; yy < SB; yy++) for (let xx = 0; xx < SB; xx++) s += S[((j * SB + oy + yy) % M) * M + ((i * SB + ox + xx) % M)];
    C[j * G + i] = s; }
  let m = 0; for (let i = 0; i < G * G; i++) m += C[i]; m /= G * G;
  let e = 0; for (let i = 0; i < G * G; i++) { C[i] -= m; e += C[i] * C[i]; } e = Math.sqrt(e) || 1;
  for (let i = 0; i < G * G; i++) C[i] /= e;
  return C;
}
const orienter = (C, G, o) => { const T = new Float64Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    let x = o & 1 ? G - 1 - i : i, y = o & 2 ? G - 1 - j : j; if (o & 4) { const t = x; x = y; y = t; }
    T[j * G + i] = C[y * G + x]; }
  return T; };
// Transformée de Fourier discrète G × G (G n'est pas une puissance de 2 : directe, séparable, tables par G).
const _tw = new Map();
function tablesDft(G) {
  if (_tw.has(G)) return _tw.get(G);
  const c = new Float64Array(G * G), s = new Float64Array(G * G);
  for (let k = 0; k < G; k++) for (let n = 0; n < G; n++) { const a = -2 * Math.PI * ((k * n) % G) / G; c[k * G + n] = Math.cos(a); s[k * G + n] = Math.sin(a); }
  const t = { c, s }; _tw.set(G, t); return t;
}
function dft2(re, im, G, inv) {
  const { c, s } = tablesDft(G), sg = inv ? -1 : 1, tr = new Float64Array(G * G), ti = new Float64Array(G * G);
  for (let y = 0; y < G; y++) for (let k = 0; k < G; k++) { let a = 0, b = 0;
    for (let n = 0; n < G; n++) { const x = re[y * G + n], z = im[y * G + n], cc = c[k * G + n], ss = sg * s[k * G + n]; a += x * cc - z * ss; b += x * ss + z * cc; }
    tr[y * G + k] = a; ti[y * G + k] = b; }
  for (let x = 0; x < G; x++) for (let k = 0; k < G; k++) { let a = 0, b = 0;
    for (let n = 0; n < G; n++) { const u = tr[n * G + x], z = ti[n * G + x], cc = c[k * G + n], ss = sg * s[k * G + n]; a += u * cc - z * ss; b += u * ss + z * cc; }
    re[k * G + x] = a; im[k * G + x] = b; }
}
// Cherche (orientation, sous-décalage, décalage) : la corrélation circulaire de la synchro (par DFT). Rend les meilleures.
function chercherSynchro(S, f, garder, seule = -1, pas = 1) {
  const G = f.grille, D = f.D, sn = Math.sqrt(D);
  if (!f.syncF) { const r = Float64Array.from(f.sync), i = new Float64Array(D); dft2(r, i, G, false); f.syncF = [r, i]; }
  const [sr, si] = f.syncF;
  const top = [];
  for (let oy = 0; oy < SB; oy += pas) for (let ox = 0; ox < SB; ox += pas) {
    const C0 = cases(S, G, ox, oy);
    for (let o = 0; o < 8; o++) {
      if (seule >= 0 && o !== seule) continue;
      const re = orienter(C0, G, o), im = new Float64Array(D);
      dft2(re, im, G, false);
      // corr(d) = Σ C[x + d]·s[x]  ⇔  F⁻¹( F(C) · conj(F(s)) ) / D
      for (let i = 0; i < D; i++) { const a = re[i], b = im[i]; re[i] = a * sr[i] + b * si[i]; im[i] = b * sr[i] - a * si[i]; }
      dft2(re, im, G, true);
      for (let dy = 0; dy < G; dy++) for (let dx = 0; dx < G; dx++) {
        const v = re[dy * G + dx] / D / sn;
        if (top.length < garder || v > top[top.length - 1].rho) {
          top.push({ rho: v, ox, oy, o, dx, dy }); top.sort((a, b) => b.rho - a.rho); if (top.length > garder) top.pop();
        }
      }
    }
  }
  return top;
}
function decoder(S, f, p) {
  const G = f.grille, D = f.D;
  const C = orienter(cases(S, G, p.ox, p.oy), G, p.o), A = new Float64Array(D);
  for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) A[r * G + c] = C[((r + p.dy) % G) * G + (c + p.dx) % G];
  let l = 0, ss = 0; for (let i = 0; i < D; i++) { l += A[i] * f.sync[i]; ss += f.sync[i] * f.sync[i]; } l /= ss;
  const souple = new Float64Array(N_CODE);
  for (let i = 0; i < D; i++) souple[f.place[i]] += (A[i] - l * f.sync[i]) * f.brouille[i];
  return idDuMot(f, viterbi(souple));
}
// LIRE une image (octets `rgba`, `w` × `h`) avec SA clé (version 2). Rend { etat: 'lu', id, score, version: 2 } ·
// { etat: 'rien', score }. `anciens` (facultatif) : Set des identifiants de SES dossiers marqués en version 1 — la version 1
// n'est relue que pour eux.
export function lireMarqueCle(rgba, w, h, cle, { anciens = null } = {}) {
  const f = formeDe(cle);
  if (!f || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const lu = lireMarqueCleV2(rgba, w, h, f);
  if (lu.etat === 'lu') return lu;
  if (anciens && typeof anciens.has === 'function' && anciens.size) {
    const v1 = lireMarqueCleV1(rgba, w, h, cle);
    if (v1.etat === 'lu' && anciens.has(v1.id)) return { ...v1, version: 1 };
  }
  return lu;
}
function lireMarqueCleV2(rgba, w, h, f) {
  const t0 = grisTravail(rgba, w, h);
  if (Math.min(t0.w, t0.h) < 128) return { etat: 'rien', score: 0 };
  const P0 = f.grille * f.cas * Math.min(t0.w, t0.h) / COTE_NORME_CLE;
  const compte = { essais: 0, meilleur: 0 };
  const r = lireZone(t0, P0, f, compte);
  if (r) return r;
  // LE CENTRE SEUL (60 % × 60 %) : quand le décor a été changé ou chargé hors de l'objet (fond refait, texte autour), la
  // grille et la synchro se cherchent là où la photo d'origine reste.
  const cw = Math.round(t0.w * 0.6), ch = Math.round(t0.h * 0.6), x0 = Math.round(t0.w * 0.2), y0 = Math.round(t0.h * 0.2);
  if (Math.min(cw, ch) >= 128) {
    const g = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) g[y * cw + x] = t0.gris[(y + y0) * t0.w + x + x0];
    const r2 = lireZone({ gris: g, w: cw, h: ch }, P0, f, compte, { k: t0.echelle, zx: x0, zy: y0 });
    if (r2) return { ...r2, zone: 'centre' };
  }
  return { etat: 'rien', score: Math.round(compte.meilleur * 1000) / 1000 };
}
// Une zone de travail : grilles candidates, tri par la clé, synchro, Viterbi, somme. Rend la lecture ou null.
function lireZone(t, P0, f, compte, geo = { k: t.echelle, zx: 0, zy: 0 }) {
  const hp = passeHaut(t.gris, t.w, t.h);
  const ac = autocorrelation(hp, t.w, t.h);
  const grilles = grillesCandidates(ac.A, P0, ac.rw, ac.rh).map(([ux, uy]) => [ux, uy]);
  // Les grilles « attendues » en secours (photo à peine recadrée, aucune rotation) : 0, 5, 10, 15, 20 % de recadrage.
  for (const e of [1, 1 / 0.95, 1 / 0.9, 1 / 0.85, 1 / 0.8]) grilles.push([P0 * e, 0]);
  // TRI PAR LA CLÉ : l'autocorrélation trouve AUSSI les périodes du décor (tissu, carrelage, blocs JPEG) ; chaque grille est
  // repliée et jugée par SA synchro (sous-décalages d'une demi-case) — seules les 3 meilleures sont cherchées en entier.
  const jugees = grilles.map(([ux, uy]) => { const S = replier(hp, t.w, t.h, ux, uy, f.grille); const q = chercherSynchro(S, f, 1, -1, 2)[0]; return { ux, uy, rho: q ? q.rho : -1 }; })
    .sort((a, b) => b.rho - a.rho).slice(0, 3);
  grilles.length = 0; for (const j of jugees) grilles.push([j.ux, j.uy]);
  const essayer = (S, p) => {
    if (compte.essais >= TENTATIVES_MAX_CLE) return null;
    compte.essais++;
    if (p.rho > compte.meilleur) compte.meilleur = p.rho;
    if (!(p.rho >= SEUIL_SYNC_CLE)) return null;
    return decoder(S, f, p);
  };
  for (const [ux, uy] of grilles) {
    if (compte.essais >= TENTATIVES_MAX_CLE) break;
    const S = replier(hp, t.w, t.h, ux, uy, f.grille);
    const top = chercherSynchro(S, f, 2);
    for (const p of top) { const id = essayer(S, p); if (id != null) return { etat: 'lu', id, score: Math.round(p.rho * 1000) / 1000, version: 2, essais: compte.essais, geometrie: { ux, uy, ...geo, ox: p.ox, oy: p.oy, o: p.o, dx: p.dx, dy: p.dy } }; }
    // AFFINAGE : la période et l'angle à ±0,4 % et ±0,15° (une erreur de 0,4 % décale déjà d'une demi-case au bord).
    if (top.length && top[0].rho >= SEUIL_SYNC_CLE * 0.8) {
      let best = { rho: top[0].rho, S, p: top[0], ux, uy };
      const L = Math.hypot(ux, uy), a0 = Math.atan2(uy, ux);
      for (const e of [-0.004, -0.002, 0, 0.002, 0.004]) for (const da of [-0.0026, 0, 0.0026]) {
        if (!e && !da) continue;
        const l = L * (1 + e), a = a0 + da, S2 = replier(hp, t.w, t.h, l * Math.cos(a), l * Math.sin(a), f.grille);
        const q = chercherSynchro(S2, f, 1, top[0].o)[0];
        if (q && q.rho > best.rho) best = { rho: q.rho, S: S2, p: q, ux: l * Math.cos(a), uy: l * Math.sin(a) };
      }
      if (best.S !== S) { const id = essayer(best.S, best.p); if (id != null) return { etat: 'lu', id, score: Math.round(best.rho * 1000) / 1000, version: 2, essais: compte.essais, affine: true, geometrie: { ux: best.ux, uy: best.uy, ...geo, ox: best.p.ox, oy: best.p.oy, o: best.p.o, dx: best.p.dx, dy: best.p.dy } }; }
    }
  }
  return null;
}

// ══ VERSION 1 (1er déc.) — LECTURE SEULE, pour les dossiers déjà marqués ainsi ══
const BITS_SOMME_CLE = 20;
const NB_BITS_CLE = BITS_ID + BITS_SOMME_CLE;
const POIDS_SYNC_CLE = 2;
const SEUIL_SYNC_V1 = 0.45;
// Les échelles essayées à la lecture : photo entière, puis recadrée de 3, 5, 7, 10 % (le petit côté a rétréci).
const ECHELLES_CLE = [1, 1 / 0.97, 1 / 0.95, 1 / 0.93, 1 / 0.9];


// LA FORME DU SIGNAL, tirée de la clé : { cas (px normés), grille (cases par côté), sync, bits } — mémorisée par clé.
const _formesV1 = new Map();
function formeDeV1(cle) {
  if (!cleValide(cle)) return null;
  if (_formesV1.has(cle)) return _formesV1.get(cle);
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
  if (_formesV1.size > 8) _formesV1.clear();
  _formesV1.set(cle, f);
  return f;
}

const sommeCleV1 = (f, id) => fmix((id ^ f.somme[0]) + f.somme[1]) & ((1 << BITS_SOMME_CLE) - 1);
function lireIdV1(f, b) {
  let id = 0, c = 0;
  for (let i = 0; i < BITS_ID; i++) if (b[i] > 0) id |= (1 << i);
  for (let i = 0; i < BITS_SOMME_CLE; i++) if (b[BITS_ID + i] > 0) c |= (1 << i);
  id >>>= 0;
  return idValide(id) && sommeCleV1(f, id) === c ? id : null;
}
function bitsIdV1(f, id) {
  const c = sommeCleV1(f, id), b = [];
  for (let i = 0; i < BITS_ID; i++) b.push((id >>> i) & 1 ? 1 : -1);
  for (let i = 0; i < BITS_SOMME_CLE; i++) b.push((c >>> i) & 1 ? 1 : -1);
  return b;
}
function tuileCleV1(f, id) {
  const b = bitsIdV1(f, id), t = new Float64Array(f.D);
  for (let i = 0; i < f.D; i++) { let s = POIDS_SYNC_CLE * f.sync[i]; for (let k = 0; k < NB_BITS_CLE; k++) s += b[k] * f.bits[k][i]; t[i] = s; }
  let e = 0; for (let i = 0; i < f.D; i++) e += t[i] * t[i]; e = Math.sqrt(e / f.D);
  for (let i = 0; i < f.D; i++) t[i] /= e;
  return t;
}

// La pose de la VERSION 1 — gardée pour les BANCS seulement (prouver que les photos déjà marquées se relisent) ; l'app ne la pose plus.
export function poserMarqueCleV1(rgba, w, h, { cle, id, amplitude = 2.5 } = {}) {
  const f = formeDeV1(cle);
  if (!f || !idValide(id) || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  const t = tuileCleV1(f, id), G = f.grille;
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

// ── LIRE (version 1, gardée pour relire) ──────────────────────────────────────────────────────────────────────
// La luminance ramenée à « côté de référence = 512 » (moyenne de surface ; au plus proche si l'image est plus petite).
function grisNormeCle(rgba, w, h, reference) {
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
function lireMarqueCleNormeV1(gris, w, h, cle) {
  const f = formeDeV1(cle);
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
  if (!(meilleur.score >= SEUIL_SYNC_V1)) return { etat: 'rien', score };
  const id = lireIdV1(f, Array.from(meilleur.proj).slice(1));
  return id == null ? { etat: 'rien', score, somme: 'fausse' } : { etat: 'lu', id, score };
}
// LIRE une image (octets `rgba`, `w` × `h`) avec SA clé : les deux orientations × les échelles de recadrage, dans cet ordre ;
// la première lecture juste gagne. Chaque essai garde son seuil ET sa somme de contrôle (20 bits, tirée de la clé).
function lireMarqueCleV1(rgba, w, h, cle) {
  if (!formeDeV1(cle) || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const refs = w === h ? [w] : [Math.min(w, h), Math.max(w, h)];
  let dernier = { etat: 'rien', score: 0 };
  for (const e of ECHELLES_CLE) for (let i = 0; i < refs.length; i++) {
    const n = grisNormeCle(rgba, w, h, refs[i] * e);
    const r = lireMarqueCleNormeV1(n.gris, n.w, n.h, cle);
    if (r.etat === 'lu') return { ...r, echelle: e, orientation: i ? 'grand' : 'petit' };
    if (r.score > dernier.score) dernier = r;
  }
  return dernier;
}

// ── L'ACCORD DES PHOTOS D'UNE MÊME ANNONCE (1er déc., republier-main ; version 2 le 2 déc.) ─────────────────────────
// Toutes les photos d'une annonce publiée par VRM portent la MÊME marque. L'extension en lit jusqu'à 3 ; l'annonce est
// reconnue si au moins une lecture est INTÈGRE (somme de 40 bits juste + synchro) et qu'AUCUNE n'en contredit une autre.
// Deux identifiants différents ⇒ { id: null, raison: 'contradiction' } (l'extension range « x » : pas su, rien n'est relié).
// La lecture COMBINÉE de la version 1 (coefficients additionnés) n'existe plus : la version 2 lit chaque photo seule avec
// une somme de 40 bits ; une addition de coefficients n'ajouterait que des faux possibles.
export function accordMarques(lectures) {
  const l = (Array.isArray(lectures) ? lectures : []).filter((x) => x && typeof x === 'object');
  const lus = l.filter((x) => x.etat === 'lu' && idValide(Number(x.id))).map((x) => Number(x.id));
  const distincts = [...new Set(lus)];
  if (distincts.length > 1) return { id: null, raison: 'contradiction' };
  if (distincts.length === 1) return { id: distincts[0], par: lus.length >= 2 ? 'deux' : 'une' };
  return { id: null, raison: 'rien' };
}
// Le code rangé par la lecture (`photo_marque_*`) pour une marque À CLÉ : « k » + l'identifiant (jamais confondu avec un N°
// lu par l'ancienne marque, qui reste un nombre seul).
export const codeMarqueCle = (id) => (idValide(id) ? 'k' + id : '');
export function idDuCode(code) { const m = /^k(\d{1,7})$/.exec(String(code == null ? '' : code).trim()); const id = m ? Number(m[1]) : null; return idValide(id) ? id : null; }
