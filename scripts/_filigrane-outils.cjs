'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  OUTILS DU BANC DE LA MARQUE VERSION 3 (16 déc. 2026, lot filigrane-irregulier) — scripts/audit-filigrane-v3.cjs.
//  Photos INVENTÉES (procédurales, aucune vraie photo : le dépôt est public), redimensionnement Lanczos 3 (comme la
//  chaîne de Vinted), FFT 2D (le spectre du résidu : une grille, une tuile répétée y font des raies), netteté.
// ════════════════════════════════════════════════════════════════════════════
const rnd = (s) => { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// Bruit de valeur lissé (octaves), w × h, valeurs ~ N(0, 1).
function bruit(r, w, h, echelle, octaves = 3) {
  const out = new Float32Array(w * h); let amp = 1;
  for (let o = 0; o < octaves; o++) {
    const s = Math.max(2, echelle / 2 ** o), gw = Math.ceil(w / s) + 2, gh = Math.ceil(h / s) + 2, g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = (r() + r() + r() - 1.5) * 2;
    for (let y = 0; y < h; y++) { const v = y / s, j = Math.floor(v), fy = v - j, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < w; x++) { const u = x / s, i = Math.floor(u), fx = u - i, sx = fx * fx * (3 - 2 * fx), o2 = j * gw + i;
        out[y * w + x] += amp * ((g[o2] * (1 - sx) + g[o2 + 1] * sx) * (1 - sy) + (g[o2 + gw] * (1 - sx) + g[o2 + gw + 1] * sx) * sy); } }
    amp *= 0.55;
  }
  return out;
}
const TAILLES = [[1200, 1600], [1080, 1350], [1600, 1200], [1080, 1080], [1500, 2000]];
// Une « photo » de chaussure inventée : fond (studio, béton, parquet, dégradé), ellipse texturée, semelle, lacets, ombre, grain.
function photo(seed, taille = null) {
  const r = rnd(seed * 7919 + 13), [w, h] = taille || TAILLES[Math.floor(seed / 4) % TAILLES.length], sorte = seed % 4;
  const d = new Uint8ClampedArray(w * h * 4);
  const n1 = sorte === 1 ? bruit(r, w, h, 40, 4) : sorte === 2 ? bruit(r, w, h, 200, 2) : null, n2 = bruit(r, w, h, 12, 3), n3 = bruit(r, w, h, 4, 1);
  const cx = w * (0.4 + 0.2 * r()), cy = h * (0.45 + 0.1 * r()), a = w * 0.33, b = h * 0.14, ang = r() * 0.8 - 0.4, ca = Math.cos(ang), sa = Math.sin(ang);
  const col = [30 + 190 * r(), 30 + 190 * r(), 30 + 190 * r()], per = 4 + 6 * r();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, X = (x - cx) * ca + (y - cy) * sa, Y = -(x - cx) * sa + (y - cy) * ca, e = (X / a) ** 2 + (Y / b) ** 2;
    const fond = sorte === 0 ? 240 - 15 * y / h : sorte === 1 ? 150 + 12 * n1[i] + 3 * n3[i] : sorte === 2 ? 120 + 25 * Math.sin(x / 37 + 3 * n1[i]) + 4 * n3[i] : 90 + 80 * x / w;
    const ombre = Math.exp(-((X / a) ** 2 + ((Y - b * 1.1) / (b * 0.4)) ** 2)) * 40;
    let c;
    if (e < 1) {
      if (Y > b * 0.55) c = [235 + 4 * n3[i], 235 + 4 * n3[i], 235 + 4 * n3[i]];
      else { const t = 18 * n2[i] + 10 * Math.sin(X / per) + 6 * n3[i]; c = [col[0] + t, col[1] + t, col[2] + t]; }
      for (let k = 0; k < 6; k++) { const x0 = cx - a * 0.3 + k * a * 0.1; if (Math.abs(x - x0 - (y - cy) * 0.3) < 4 && Math.abs(y - cy + b * 0.5) < b * 0.3) c = [250, 250, 250]; }
    } else c = [fond - ombre, (fond - ombre) * 0.98, (fond - ombre) * 0.95];
    const g = (r() - 0.5) * 3;
    d[i * 4] = c[0] + g; d[i * 4 + 1] = c[1] + g; d[i * 4 + 2] = c[2] + g; d[i * 4 + 3] = 255;
  }
  return { w, h, data: d };
}

// Lanczos 3 séparable (support élargi en réduction, comme PIL).
function axeLanczos(n, N) {
  const k = N / n, sup = 3 * Math.max(1, 1 / k), out = [];
  const L = (t) => { t = Math.abs(t); if (t < 1e-9) return 1; if (t >= 3) return 0; const p = Math.PI * t; return 3 * Math.sin(p) * Math.sin(p / 3) / (p * p); };
  for (let X = 0; X < N; X++) {
    const c = (X + 0.5) / k, i0 = Math.max(0, Math.floor(c - sup)), i1 = Math.min(n - 1, Math.ceil(c + sup)), ii = [], ww = []; let s = 0;
    for (let i = i0; i <= i1; i++) { const v = L((i + 0.5 - c) * Math.min(1, k)); if (v) { ii.push(i); ww.push(v); s += v; } }
    out.push([ii, ww.map((v) => v / s)]);
  }
  return out;
}
function redim(img, W, H) {
  const { w, h, data } = img, ax = axeLanczos(w, W), ay = axeLanczos(h, H), t = new Float32Array(W * h * 3), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < h; y++) for (let X = 0; X < W; X++) { const [ii, ww] = ax[X]; let a = 0, b = 0, c = 0;
    for (let q = 0; q < ii.length; q++) { const o = (y * w + ii[q]) * 4; a += data[o] * ww[q]; b += data[o + 1] * ww[q]; c += data[o + 2] * ww[q]; }
    const o = (y * W + X) * 3; t[o] = a; t[o + 1] = b; t[o + 2] = c; }
  for (let Y = 0; Y < H; Y++) { const [ii, ww] = ay[Y];
    for (let X = 0; X < W; X++) { let a = 0, b = 0, c = 0;
      for (let q = 0; q < ii.length; q++) { const o = (ii[q] * W + X) * 3; a += t[o] * ww[q]; b += t[o + 1] * ww[q]; c += t[o + 2] * ww[q]; }
      const o = (Y * W + X) * 4; out[o] = Math.round(a); out[o + 1] = Math.round(b); out[o + 2] = Math.round(c); out[o + 3] = 255; } }
  return { w: W, h: H, data: out };
}

// FFT radix 2 en place (re, im), puis 2D sur N × N.
function fft1(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) { const p = i + j, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
}
function fft2(re, im, N, inv = false) {
  const r = new Float64Array(N), i = new Float64Array(N);
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) { r[x] = re[y * N + x]; i[x] = im[y * N + x]; } fft1(r, i, inv); for (let x = 0; x < N; x++) { re[y * N + x] = r[x]; im[y * N + x] = i[x]; } }
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) { r[y] = re[y * N + x]; i[y] = im[y * N + x]; } fft1(r, i, inv); for (let y = 0; y < N; y++) { re[y * N + x] = r[y]; im[y * N + x] = i[y]; } }
}
// Le résidu de luminance (marquée − origine) d'un carré N × N au centre. Rend :
//   pic  : la fréquence la plus forte (|f| ≥ 6) rapportée à la MÉDIANE de son anneau (fenêtre de Hann) — une grille, une
//          tuile répétée font des raies hors de leur anneau ; l'enveloppe lente du masque (le dessin de l'objet), non ;
//   auto : le plus haut pic d'autocorrélation du résidu passe-haut (boîte 33) hors du centre (|décalage| ≥ `garde` px),
//          rapporté au centre — une tuile répétée se retrouve elle-même à chaque période ;
//   P, A : le spectre et l'autocorrélation (pour l'image du tableau).
function spectre(a, b, w, h, N = 512, garde = 64) {
  const x0 = Math.floor((w - N) / 2), y0 = Math.floor((h - N) / 2), re = new Float64Array(N * N), im = new Float64Array(N * N);
  let m = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = ((y + y0) * w + x + x0) * 4;
    re[y * N + x] = 0.2126 * (b[o] - a[o]) + 0.7152 * (b[o + 1] - a[o + 1]) + 0.0722 * (b[o + 2] - a[o + 2]); m += re[y * N + x]; }
  m /= N * N;
  const han = (t) => 0.5 - 0.5 * Math.cos(2 * Math.PI * t / (N - 1));
  const re2 = Float64Array.from(re, (v) => v - m);
  const R = 16, tmp = new Float64Array(N * N), bl = new Float64Array(N * N);
  for (let y = 0; y < N; y++) { let s = 0; for (let x = -R; x <= R; x++) s += re2[y * N + Math.min(N - 1, Math.max(0, x))]; for (let x = 0; x < N; x++) { tmp[y * N + x] = s / (2 * R + 1); s += re2[y * N + Math.min(N - 1, x + R + 1)] - re2[y * N + Math.max(0, x - R)]; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -R; y <= R; y++) s += tmp[Math.min(N - 1, Math.max(0, y)) * N + x]; for (let y = 0; y < N; y++) { bl[y * N + x] = s / (2 * R + 1); s += tmp[Math.min(N - 1, y + R + 1) * N + x] - tmp[Math.max(0, y - R) * N + x]; } }
  const hp = Float64Array.from(re2, (v, k) => v - bl[k]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) re[y * N + x] = re2[y * N + x] * han(x) * han(y);
  im.fill(0); fft2(re, im, N);
  const P = new Float64Array(N * N), anneaux = new Map();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fy = y < N / 2 ? y : N - y, fx = x < N / 2 ? x : N - x, p = re[y * N + x] ** 2 + im[y * N + x] ** 2; P[y * N + x] = p;
    const rr = Math.round(Math.sqrt(fx * fx + fy * fy) / 3); if (!anneaux.has(rr)) anneaux.set(rr, []); anneaux.get(rr).push(p); }
  const med = new Map(); for (const [rr, l] of anneaux) { l.sort((u, v) => u - v); med.set(rr, l[l.length >> 1] || 1e-12); }
  let mx = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fy = y < N / 2 ? y : N - y, fx = x < N / 2 ? x : N - x, f = Math.sqrt(fx * fx + fy * fy);
    if (f >= 6) mx = Math.max(mx, P[y * N + x] / med.get(Math.round(f / 3))); }
  const r3 = Float64Array.from(hp), i3 = new Float64Array(N * N); fft2(r3, i3, N);
  for (let k = 0; k < N * N; k++) { r3[k] = r3[k] ** 2 + i3[k] ** 2; i3[k] = 0; }
  fft2(r3, i3, N, true);
  const c0 = r3[0] || 1; let am = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dy = y < N / 2 ? y : N - y, dx = x < N / 2 ? x : N - x; if (dx * dx + dy * dy >= garde * garde) am = Math.max(am, r3[y * N + x] / c0); }
  return { pic: mx, auto: am, P, A: r3, N };
}
// Netteté : variance du laplacien de la luminance Rec. 709 sur un recadrage (x0, y0, cw, ch).
function nettete(data, w, x0, y0, cw, ch) {
  const L = (x, y) => { const o = (y * w + x) * 4; return 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]; };
  let s = 0, s2 = 0, n = 0;
  for (let y = y0 + 1; y < y0 + ch - 1; y++) for (let x = x0 + 1; x < x0 + cw - 1; x++) { const v = 4 * L(x, y) - L(x - 1, y) - L(x + 1, y) - L(x, y - 1) - L(x, y + 1); s += v; s2 += v * v; n++; }
  return s2 / n - (s / n) ** 2;
}
module.exports = { rnd, photo, redim, spectre, nettete, fft2, TAILLES };
