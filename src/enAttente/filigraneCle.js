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
export function poserMarqueCle(rgba, w, h, { cle, id, amplitude = AMPLITUDE_CLE } = {}) {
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
export function lireMarqueCle(rgba, w, h, cle) {
  if (!formeDe(cle) || !rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const refs = w === h ? [w] : [Math.min(w, h), Math.max(w, h)];
  let dernier = { etat: 'rien', score: 0 };
  for (const e of ECHELLES_CLE) for (let i = 0; i < refs.length; i++) {
    const n = grisNormeCle(rgba, w, h, refs[i] * e);
    const r = lireMarqueCleNorme(n.gris, n.w, n.h, cle);
    if (r.etat === 'lu') return { ...r, echelle: e, orientation: i ? 'grand' : 'petit' };
    if (r.score > dernier.score) dernier = r;
  }
  return dernier;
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
