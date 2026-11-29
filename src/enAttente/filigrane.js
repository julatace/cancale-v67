// ══════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE INVISIBLE D'UN ARTICLE EN ATTENTE (29 nov., lot en-attente)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « une marque sur la photo pour la reconnaître », puis « la marque ne doit pas être visible ».
// C'est une RÉFÉRENCE d'identité qu'il pose LUI-MÊME sur les photos de SES paires (comme la référence Leboncoin) : elle
// porte le N° de rangement (donc diffère d'un article à l'autre par construction) — aucune variation ajoutée « pour
// tromper » quoi que ce soit (§3 : tout maquillage anti-doublon est refusé ; ceci n'en est pas un).
//
// LA MÉTHODE (étalement de spectre, classique, sans IA ni clé — §2.9) :
//   · l'image est vue à l'échelle de son PETIT côté ramené à 512 (un recadrage carré ou 4:5 garde le petit côté, un
//     redimensionnement garde les proportions) ;
//   · une TUILE de 16 × 16 cases de 4 px (64 px) est répétée sur toute l'image ; chaque case reçoit
//     Σ bit_i · P_i + 2 · SYNC, où les 41 motifs P_i / SYNC sont pseudo-aléatoires, ORTHONORMÉS (Gram-Schmidt) ;
//   · 40 bits : le N° (20 bits) + une SOMME DE CONTRÔLE de 20 bits (mélange du N°) — une lecture n'est une identité
//     que si la somme est juste : une photo sans marque lue comme un N° a une chance sur un million par photo, et le
//     SYNC doit dépasser un seuil (mesuré sur des photos sans marque) ;
//   · la marque est interpolée (pas de bord de case), d'amplitude ±2,5 niveaux de gris modulée par le grain local
//     (moins sur les aplats) : invisible à l'œil (PSNR / SSIM mesurés par le banc) ;
//   · LIRE : petit côté ramené à 512, passe-haut (image − moyenne locale), repli de toutes les tuiles sur une seule,
//     recherche du décalage (16 sous-phases × 256 décalages) par le SYNC, puis le signe de chaque bit.
// Un N° à lettres (B125…) n'est pas porté (rien n'est posé ⇒ rien ne peut être lu de travers).
// La robustesse est MESURÉE par `scripts/bancs/en-attente-filigrane.cjs` (JPEG 60–85 %, 800–1600 px, recadrages,
// iPhone) : une marque LUE avec sa somme juste est une identité ; pas lue ⇒ lien / proposition + SON toucher.
// JS pur (aucun DOM) : le banc, l'app et — demain — l'extension exécutent les MÊMES fonctions.

export const COTE_NORME = 512;
export const CASE = 4;
export const GRILLE = 16;
export const BITS_NUM = 20;
export const BITS_SOMME = 20;
export const NB_BITS = BITS_NUM + BITS_SOMME;
export const AMPLITUDE = 2.5;
export const POIDS_SYNC = 2;
// La part d'énergie de la tuile repliée expliquée par les 41 motifs doit dépasser ce score pour qu'une lecture soit
// tentée (la somme de contrôle juge ensuite) — mesuré par scripts/bancs/en-attente-filigrane.cjs (29 nov.) : photos SANS
// marque ≤ 0,315 sur 192 essais ; photos marquées lues : moyenne 0,84.
export const SEUIL_SYNC = 0.45;
const D = GRILLE * GRILLE;

// ── LES MOTIFS ────────────────────────────────────────────────────────────────
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let _motifs = null;
export function motifs() {
  if (_motifs) return _motifs;
  const r = mulberry32(0x56524d31);   // « VRM1 »
  const v = [];
  for (let k = 0; k <= NB_BITS; k++) {
    const p = new Float64Array(D);
    for (let i = 0; i < D; i++) p[i] = r() < 0.5 ? -1 : 1;
    // Gram-Schmidt (avec la constante : chaque motif est de moyenne nulle).
    let m = 0; for (let i = 0; i < D; i++) m += p[i]; m /= D; for (let i = 0; i < D; i++) p[i] -= m;
    for (const q of v) { let s = 0; for (let i = 0; i < D; i++) s += p[i] * q[i]; for (let i = 0; i < D; i++) p[i] -= s * q[i]; }
    let n = 0; for (let i = 0; i < D; i++) n += p[i] * p[i]; n = Math.sqrt(n); for (let i = 0; i < D; i++) p[i] /= n;
    v.push(p);
  }
  _motifs = { sync: v[0], bits: v.slice(1) };
  return _motifs;
}

// ── LE CONTENU : N° + SOMME DE CONTRÔLE ───────────────────────────────────────
const melange = (x) => { let h = (x ^ 0x9E3779B9) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B) >>> 0; h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
export const sommeDe = (n) => melange(n + 0x1000) & ((1 << BITS_SOMME) - 1);
// Le N° portable : un entier de 1 à 2^20 − 1 (« 217 », « 0217 ») ; un N° à lettres ⇒ null.
export function numeroPortable(numero) {
  const s = String(numero == null ? '' : numero).trim();
  if (!/^\d{1,7}$/.test(s)) return null;
  const n = parseInt(s, 10);
  return n > 0 && n < (1 << BITS_NUM) ? n : null;
}
export function bitsDe(n) {
  const c = sommeDe(n), b = [];
  for (let i = 0; i < BITS_NUM; i++) b.push((n >>> i) & 1 ? 1 : -1);
  for (let i = 0; i < BITS_SOMME; i++) b.push((c >>> i) & 1 ? 1 : -1);
  return b;
}
function lireBits(b) {
  let n = 0, c = 0;
  for (let i = 0; i < BITS_NUM; i++) if (b[i] > 0) n |= (1 << i);
  for (let i = 0; i < BITS_SOMME; i++) if (b[BITS_NUM + i] > 0) c |= (1 << i);
  n >>>= 0;
  return n > 0 && sommeDe(n) === c ? n : null;
}

// La tuile (16 × 16) d'un N° : Σ bit · P + POIDS_SYNC · SYNC, ramenée à un écart-type de 1.
export function tuileDe(n) {
  const { sync, bits } = motifs(), b = bitsDe(n);
  const t = new Float64Array(D);
  for (let i = 0; i < D; i++) { let s = POIDS_SYNC * sync[i]; for (let k = 0; k < NB_BITS; k++) s += b[k] * bits[k][i]; t[i] = s; }
  let e = 0; for (let i = 0; i < D; i++) e += t[i] * t[i]; e = Math.sqrt(e / D);
  for (let i = 0; i < D; i++) t[i] /= e;
  return t;
}

// ── POSER ─────────────────────────────────────────────────────────────────────
// `rgba` : les octets de l'image (modifiés EN PLACE), `w` × `h`. Rend true si la marque est posée.
export function poserFiligrane(rgba, w, h, numero, { amplitude = AMPLITUDE } = {}) {
  const n = numeroPortable(numero);
  if (n == null || !(w > 0) || !(h > 0) || !rgba || rgba.length < w * h * 4) return false;
  const t = tuileDe(n);
  const k = Math.min(w, h) / COTE_NORME;          // pixels réels par pixel normé
  const pasCase = CASE * k;
  // Le grain local (écart moyen absolu au voisin) module l'amplitude : moins sur les aplats.
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  const grain = (x, y) => {
    const i = y * w + x; let s = 0, m = 0;
    if (x > 0) { s += Math.abs(lum[i] - lum[i - 1]); m++; } if (x < w - 1) { s += Math.abs(lum[i] - lum[i + 1]); m++; }
    if (y > 0) { s += Math.abs(lum[i] - lum[i - w]); m++; } if (y < h - 1) { s += Math.abs(lum[i] - lum[i + w]); m++; }
    return m ? s / m : 0;
  };
  for (let y = 0; y < h; y++) {
    const gy = y / pasCase - 0.5, y0 = Math.floor(gy), fy = gy - y0;
    const r0 = ((y0 % GRILLE) + GRILLE) % GRILLE, r1 = (r0 + 1) % GRILLE;
    for (let x = 0; x < w; x++) {
      const gx = x / pasCase - 0.5, x0 = Math.floor(gx), fx = gx - x0;
      const c0 = ((x0 % GRILLE) + GRILLE) % GRILLE, c1 = (c0 + 1) % GRILLE;
      const v = (t[r0 * GRILLE + c0] * (1 - fx) + t[r0 * GRILLE + c1] * fx) * (1 - fy) + (t[r1 * GRILLE + c0] * (1 - fx) + t[r1 * GRILLE + c1] * fx) * fy;
      const g = grain(x, y), mod = Math.max(0.6, Math.min(1.6, 0.6 + g / 6));
      const d = amplitude * mod * v, i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) { const z = rgba[i + c] + d; rgba[i + c] = z < 0 ? 0 : z > 255 ? 255 : Math.round(z); }
    }
  }
  return true;
}

// ── LIRE ──────────────────────────────────────────────────────────────────────
// `gris` : la luminance de l'image DÉJÀ ramenée à un petit côté de COTE_NORME (Float32Array), `w` × `h`.
// Rend { etat: 'lu', numero, score } · { etat: 'rien', score } (pas de marque, ou somme fausse : jamais deviné).
export function lireFiligrane(gris, w, h) {
  if (!gris || !(w >= 64) || !(h >= 64)) return { etat: 'rien', score: 0 };
  // Passe-haut : image − moyenne locale (boîte de 13 px), par images intégrales.
  const R = 6, W1 = w + 1;
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += gris[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  const hp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1);
      const s = I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa];
      let v = gris[y * w + x] - s / ((yb - ya) * (xb - xa));
      if (v > 12) v = 12; else if (v < -12) v = -12;           // un bord franc ne doit pas tout emporter
      hp[y * w + x] = v;
    }
  }
  const { sync, bits } = motifs();
  let meilleur = { score: -1, proj: null };
  for (let sy = 0; sy < CASE; sy++) for (let sx = 0; sx < CASE; sx++) {
    // Repli : chaque case (4 × 4) de la sous-phase (sx, sy) tombe dans sa case de la tuile.
    const G = new Float64Array(D), N = new Float64Array(D);
    for (let y = sy; y + CASE <= h; y += CASE) {
      const by = Math.floor((y - sy) / CASE) % GRILLE;
      for (let x = sx; x + CASE <= w; x += CASE) {
        const bx = Math.floor((x - sx) / CASE) % GRILLE;
        let s = 0; for (let yy = 0; yy < CASE; yy++) for (let xx = 0; xx < CASE; xx++) s += hp[(y + yy) * w + x + xx];
        G[by * GRILLE + bx] += s; N[by * GRILLE + bx]++;
      }
    }
    let m = 0; for (let i = 0; i < D; i++) { G[i] = N[i] ? G[i] / N[i] : 0; m += G[i]; } m /= D;
    let e = 0; for (let i = 0; i < D; i++) { G[i] -= m; e += G[i] * G[i]; } e = Math.sqrt(e) || 1;
    // Le décalage retenu est celui où la tuile repliée est la mieux EXPLIQUÉE par les 41 motifs (part de son énergie
    // dans leur sous-espace) : ≈ 1 sur une photo marquée, ≈ 41 / 256 sur une photo sans marque.
    const tous = [sync, ...bits];
    for (let dy = 0; dy < GRILLE; dy++) for (let dx = 0; dx < GRILLE; dx++) {
      const S = new Float64Array(D);
      for (let r = 0; r < GRILLE; r++) { const rr = ((r + dy) % GRILLE) * GRILLE; for (let c = 0; c < GRILLE; c++) S[r * GRILLE + c] = G[rr + (c + dx) % GRILLE]; }
      let part = 0; const proj = new Float64Array(tous.length);
      for (let k = 0; k < tous.length; k++) { const p = tous[k]; let v = 0; for (let q = 0; q < D; q++) v += S[q] * p[q]; proj[k] = v; part += v * v; }
      part /= e * e;
      // Le SYNC doit être de bon signe et dominant (poids 2 à la pose) : sinon ce décalage n'est pas le bon.
      if (proj[0] > 0 && part > meilleur.score) meilleur = { score: part, proj };
    }
  }
  const score = Math.round(meilleur.score * 1000) / 1000;
  if (!(meilleur.score >= SEUIL_SYNC)) return { etat: 'rien', score };
  const b = Array.from(meilleur.proj).slice(1);
  const n = lireBits(b);
  return n == null ? { etat: 'rien', score, somme: 'fausse' } : { etat: 'lu', numero: String(n), score };
}

// La luminance d'une image ramenée à un petit côté de COTE_NORME, depuis ses octets (moyenne de surface).
// `reference` (29 nov., en-attente-2) : le côté qui vaut COTE_NORME — le petit par défaut (la pose) ; le GRAND pour relire
// une photo PAYSAGE recadrée en portrait (4:5, 3:4…) : son ancien petit côté est devenu son grand côté.
export function grisNorme(rgba, w, h, reference = Math.min(w, h)) {
  const k = COTE_NORME / reference;
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  if (k > 1) {   // une petite image (petit côté < 512) : au plus proche
    const out = new Float32Array(W * H);
    for (let Y = 0; Y < H; Y++) { const y = Math.min(h - 1, Math.floor(Y / k)); for (let X = 0; X < W; X++) { const x = Math.min(w - 1, Math.floor(X / k)), i = (y * w + x) * 4; out[Y * W + X] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; } }
    return { gris: out, w: W, h: H };
  }
  const out = new Float32Array(W * H), cnt = new Float32Array(W * H);
  for (let y = 0; y < h; y++) {
    const Y = Math.min(H - 1, Math.floor(y * k));
    for (let x = 0; x < w; x++) {
      const X = Math.min(W - 1, Math.floor(x * k)), i = (y * w + x) * 4;
      out[Y * W + X] += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; cnt[Y * W + X]++;
    }
  }
  for (let i = 0; i < W * H; i++) out[i] = cnt[i] ? out[i] / cnt[i] : 0;
  return { gris: out, w: W, h: H };
}

// ── LIRE UNE IMAGE, À SES DEUX ÉCHELLES POSSIBLES (29 nov., en-attente-2) ───────────────────────────────────────────
// Mesuré le 29 nov. : un recadrage 4:5 d'une photo PAYSAGE ne se lisait qu'à 75 % — le petit côté de la photo a changé
// (l'ancien petit côté est devenu le grand), l'échelle de la marque était perdue. Un recadrage garde l'échelle des
// pixels ; un redimensionnement garde les proportions : la marque est donc à l'échelle « petit côté = 512 » (photo pas
// recadrée en travers) OU « grand côté = 512 » (paysage recadré en portrait, ou l'inverse). On essaie les deux, dans cet
// ordre ; chaque lecture garde son seuil ET sa somme de contrôle de 20 bits (une photo sans marque n'est lue comme un N°
// qu'avec une chance sur un million par essai : deux essais, deux sur un million — remesuré par le banc).
// `rgba` : les octets, `w` × `h`. Rend la lecture de `lireFiligrane` avec `echelle: 'petit' | 'grand'`.
export function lireFiligraneImage(rgba, w, h) {
  if (!rgba || !(w > 0) || !(h > 0)) return { etat: 'rien', score: 0 };
  const refs = w === h ? [w] : [Math.min(w, h), Math.max(w, h)];
  let dernier = { etat: 'rien', score: 0 };
  for (let i = 0; i < refs.length; i++) {
    const n = grisNorme(rgba, w, h, refs[i]);
    const r = lireFiligrane(n.gris, n.w, n.h);
    if (r.etat === 'lu') return { ...r, echelle: i ? 'grand' : 'petit' };
    if (r.score > dernier.score) dernier = r;
  }
  return dernier;
}
