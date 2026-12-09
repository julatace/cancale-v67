// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA MARQUE VERSION 2 (9 déc. 2026, lot filigrane-v2) — src/enAttente/filigraneCle.js EXÉCUTÉE dans un vrai
//  Chromium (toile, JPEG et WebP du navigateur). Jeu INVENTÉ : photos procédurales (studio clair, fond texturé, sol ;
//  portrait 3:4 et paysage 4:3), clés inventées tirées au hasard. AUCUNE photo réelle.
//
//  LA CHAÎNE DE JULIEN (9 déc.) : il importe ses photos dans l'atelier VRM, VRM pose la marque, il ENREGISTRE les photos
//  marquées dans la galerie de l'iPhone (feuille de partage : JPEG 92 % produit par VRM, puis Photos d'iOS — HEIC, imité
//  ici par un WebP 85 % à pleine taille, le seul encodeur « moderne » de la toile ; métadonnées retirées par construction),
//  puis il les poste lui-même depuis l'app de chaque site (recompression, redimensionnement, recadrage, rotation).
//  Chaque transformation ci-dessous part de « Photos d'iOS » :
//    vinted-f800-webp80 / 70 · leboncoin (grand côté 1000, JPEG 80) · ebay-1600 (JPEG 85) · ebay-800x600 (boîte, JPEG 80) ·
//    vestiaire-carre (recadrage carré, 1000, JPEG 85) · carre-1080 · recadrage 2 / 5 / 10 % (1024, JPEG 80) ·
//    rotation 90° · miroir · filtre (lumière, contraste, saturation) · double passage (1600 j85 → 800 j70) · petit 640 WebP 75.
//  Mesures :
//    R  lecture exacte par transformation, AVANT (version 1, `poserMarqueCleV1` / `lireMarqueCleV1`) et APRÈS (version 2,
//       `poserMarqueCle` / `lireMarqueCle`) — rapportée, pas cachée ;
//    A  annonces de 3 photos (f800 WebP 80) jugées par `accordMarques` ;
//    F  ZÉRO faux positif : photos SANS marque, photos d'un AUTRE vendeur (autre clé), 50 photos IDENTIQUES marquées de 50
//       identifiants (chacune le sien, jamais celui d'une autre) ;
//    C  compatibilité : une photo marquée en version 1 se lit toujours par `lireMarqueCle` ;
//    V  invisibilité : PSNR ≥ 44 dB, PSNR des aplats ≥ 44 dB, SSIM ≥ 0,99 (garde de Julien du 1er déc.) ;
//    T  vitesse : pose et lecture (marquée, sans marque) en ms ;
//    S  aucune forme commune entre vendeurs : chaque jeu sur SES photos, le résidu de la marque (marquée − originale, sur
//       les octets) de la clé A comparé à ceux de 7 autres clés — pics du spectre moyen (≤ 5 sur 12 partagés, hasard ≈ 1,7),
//       pics DCT 8 × 8 (≤ 4 sur 6, hasard ≈ 0,6), corrélation croisée pixel à pixel (sous 4 × son bruit mesuré par
//       décalage) ; deux séries de la MÊME clé se ressemblent en pixels (A/A, le détecteur sait voir), deux vendeurs non ;
//  Vert = la SÛRETÉ (0 faux positif, invisible, rien de commun entre vendeurs) ET la lecture APRÈS ≥ AVANT sur la forme
//  servie par Vinted. `--mutation=seuil` : le seuil de confiance et l'écart retirés ⇒ des faux positifs DOIVENT apparaître
//  (le banc sait rougir). `--n=K` : K photos marquées (défaut 10). Résultat : docs/passation/2026-12-09-filigrane-v2.resultat.json.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const NB = Number((process.argv.find((a) => a.startsWith('--n=')) || '--n=10').slice(4)) || 10;
let src = fs.readFileSync(path.join(RACINE, 'src/enAttente/filigraneCle.js'), 'utf8').replace(/^export /gm, '');
if (MUT === 'seuil') {
  const avant = src;
  const ancre = /return d && idValide\(d\.id\) && d\.z >= SEUIL_Z_V2 && d\.z - d\.z2 >= ECART_Z_V2 && !\(d\.zr >= SEUIL_Z_V2\) \? d\.id : null;/;
  if (!ancre.test(src)) { console.log('MUTATION : ancre introuvable'); process.exit(2); }
  src = src.replace(ancre, 'return d && idValide(d.id) && d.z >= 4 ? d.id : null;').replace('const ENERGIE_MIN_V2 = 96;', 'const ENERGIE_MIN_V2 = 0;');
  if (src === avant) { console.log('MUTATION : ancre introuvable'); process.exit(2); }
}
const CLES = Array.from({ length: 3 }, () => crypto.randomBytes(32).toString('hex'));

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const page = await nav.newPage();
  page.on('console', (m) => { if (/^(photo|etape) /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await page.addScriptTag({ content: src + '\nwindow.F = { poserMarqueCle, poserMarqueCleV1, lireMarqueCle, lireMarqueCleV1, lireMarqueV2, accordMarques, poserMarque, lireMarque };' });
  const res = await page.evaluate(async ([CLES, NB, MUT]) => {
    const F = window.F, [CLE, AUTRE, TROISIEME] = CLES;
    let graine = 7; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
    const photo = (k) => {
      const paysage = k % 4 === 3, w = paysage ? 1600 : (k % 2 ? 1200 : 1500), h = paysage ? 1200 : Math.round(w * 4 / 3);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const fond = k % 3; const gr = g.createLinearGradient(0, 0, 0, h);
      if (fond === 0) { gr.addColorStop(0, '#f4f4f2'); gr.addColorStop(1, '#e6e5e1'); }
      else if (fond === 1) { gr.addColorStop(0, `hsl(${rnd() * 360},20%,55%)`); gr.addColorStop(1, `hsl(${rnd() * 360},25%,35%)`); }
      else { gr.addColorStop(0, '#b9a58a'); gr.addColorStop(1, '#7d6a52'); }
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (fond) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() * 255 | 0},${rnd() * 255 | 0},${rnd() * 255 | 0},${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 30, 2 + rnd() * 30); }
      const cx = w * (0.35 + rnd() * 0.3), cy = h * (0.45 + rnd() * 0.2), L = Math.min(w, h) * (0.55 + rnd() * 0.2);
      g.save(); g.translate(cx, cy); g.rotate((rnd() - 0.5) * 0.6);
      g.fillStyle = '#fafafa'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `hsl(${rnd() * 360},${40 + rnd() * 40}%,${30 + rnd() * 40}%)`; g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect((rnd() - 0.5) * L * 0.9, (rnd() - 0.6) * L * 0.4, 2, 2); }
      g.strokeStyle = '#fff'; g.lineWidth = L * 0.012; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-L * 0.05 + i * L * 0.04, -L * 0.22); g.lineTo(L * 0.02 + i * L * 0.04, -L * 0.12); g.stroke(); }
      g.restore();
      return c;
    };
    const taille = (s) => [s.naturalWidth || s.width, s.naturalHeight || s.height];
    const dessin = (s, w, h, sx = 0, sy = 0, sw = null, sh = null, fil = '') => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (fil) g.filter = fil; const [W, H] = taille(s); g.drawImage(s, sx, sy, sw || W, sh || H, 0, 0, w, h); return c; };
    const encode = (c0, type, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, ...taille(c0)); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, type, q); });
    const jpeg = (c, q) => encode(c, 'image/jpeg', q), webp = (c, q) => encode(c, 'image/webp', q);
    const grand = (im, cote) => { const [W, H] = taille(im), k = cote / Math.max(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const boite = (im, bw, bh) => { const [W, H] = taille(im), k = Math.min(bw / W, bh / H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const rogne = (im, p) => { const [W, H] = taille(im), dx = Math.round(W * p / 2), dy = Math.round(H * p / 2); return dessin(im, W - 2 * dx, H - 2 * dy, dx, dy, W - 2 * dx, H - 2 * dy); };
    const carre = (im, cote) => { const [W, H] = taille(im), m = Math.min(W, H); return dessin(im, cote, cote, Math.round((W - m) / 2), Math.round((H - m) / 2), m, m); };
    const tourne = (im) => { const [W, H] = taille(im), c = document.createElement('canvas'); c.width = H; c.height = W; const g = c.getContext('2d'); g.translate(H, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0); return c; };
    const miroir = (im) => { const [W, H] = taille(im), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.translate(W, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); return c; };
    const pixels = (im) => { const c = im.getContext ? im : dessin(im, ...taille(im)); return { d: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
    // Le téléphone : JPEG 92 % de VRM, puis Photos d'iOS (HEIC ≈ WebP 85 % pleine taille).
    const iphone = async (c) => webp(await jpeg(c, 0.92), 0.85);
    const CHAINES = {
      'vinted-f800-webp80': async (m) => webp(grand(await jpeg(grand(m, 1600), 0.85), 800), 0.8),
      'vinted-f800-webp70': async (m) => webp(grand(await jpeg(grand(m, 1600), 0.85), 800), 0.7),
      'leboncoin-1000-j80': async (m) => jpeg(grand(m, 1000), 0.8),
      'ebay-1600-j85': async (m) => jpeg(grand(m, 1600), 0.85),
      'ebay-800x600-j80': async (m) => jpeg(boite(m, 800, 600), 0.8),
      'vestiaire-carre-1000-j85': async (m) => jpeg(carre(m, 1000), 0.85),
      'carre-1080-j80': async (m) => jpeg(carre(m, 1080), 0.8),
      'recadrage2-1024-j80': async (m) => jpeg(grand(rogne(m, 0.02), 1024), 0.8),
      'recadrage5-1024-j80': async (m) => jpeg(grand(rogne(m, 0.05), 1024), 0.8),
      'recadrage10-1024-j80': async (m) => jpeg(grand(rogne(m, 0.10), 1024), 0.8),
      'rotation90-1024-j80': async (m) => jpeg(tourne(grand(m, 1024)), 0.8),
      'miroir-1024-j80': async (m) => jpeg(miroir(grand(m, 1024)), 0.8),
      'filtre-1024-j80': async (m) => { const g = grand(m, 1024); return jpeg(dessin(g, g.width, g.height, 0, 0, null, null, 'brightness(1.1) contrast(1.1) saturate(1.2)'), 0.8); },
      'double-1600j85-800j70': async (m) => jpeg(grand(await jpeg(grand(m, 1600), 0.85), 800), 0.7),
      'petit-640-webp75': async (m) => webp(grand(m, 640), 0.75),
    };
    const poser = (brut, id, v, cle = CLE) => { const m = dessin(brut, brut.width, brut.height); const g = m.getContext('2d', { willReadFrequently: true }); const d = g.getImageData(0, 0, m.width, m.height);
      const t = performance.now(); const ok = v === 1 ? F.poserMarqueCleV1(d.data, m.width, m.height, { cle, id }) : F.poserMarqueCle(d.data, m.width, m.height, { cle, id }); const ms = performance.now() - t;
      if (!ok) throw new Error('pose'); g.putImageData(d, 0, 0); return { m, d, ms }; };
    const lire = (im, v, cle = CLE) => { const p = pixels(im); const t = performance.now(); const r = v === 1 ? F.lireMarqueCleV1(p.d, p.w, p.h, cle) : F.lireMarqueCle(p.d, p.w, p.h, cle); r.ms = performance.now() - t; return r; };
    const out = { avant: {}, apres: {}, faux: 0, sansLues: 0, sansTotal: 0, autreLues: 0, autreTotal: 0, erreurs: [], psnr: [], psnrAplats: [], ssim: [], msPose: [], msLuMarquee: [], msLuSans: [], compat: { lus: 0, total: 0 }, annonces: { lues: 0, total: 0, faux: 0, sansLues: 0, sansTotal: 0 }, identiques: { justes: 0, total: 0, faux: 0 }, confiances: [], confiancesSans: [] };
    const qualite = (o, dm) => { const W = dm.width, H = dm.height, la = new Float32Array(W * H), lb = new Float32Array(W * H); let se = 0;
      for (let i = 0; i < W * H; i++) { la[i] = 0.299 * o[i * 4] + 0.587 * o[i * 4 + 1] + 0.114 * o[i * 4 + 2]; lb[i] = 0.299 * dm.data[i * 4] + 0.587 * dm.data[i * 4 + 1] + 0.114 * dm.data[i * 4 + 2]; se += (la[i] - lb[i]) ** 2; }
      out.psnr.push(10 * Math.log10(255 * 255 / Math.max(1e-9, se / (W * H))));
      let sa = 0, na = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (Math.abs(la[i] - la[i - 1]) < 2 && Math.abs(la[i] - la[i + 1]) < 2 && Math.abs(la[i] - la[i - W]) < 2 && Math.abs(la[i] - la[i + W]) < 2) { sa += (la[i] - lb[i]) ** 2; na++; } }
      if (na > 1000) out.psnrAplats.push(10 * Math.log10(255 * 255 / Math.max(1e-9, sa / na)));
      let ss = 0, ns = 0; const C1 = 6.5025, C2 = 58.5225;
      for (let y = 0; y + 8 <= H; y += 16) for (let x = 0; x + 8 <= W; x += 16) { let ma = 0, mb = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { ma += la[(y + yy) * W + x + xx]; mb += lb[(y + yy) * W + x + xx]; } ma /= 64; mb /= 64; let va = 0, vb = 0, cv = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const a = la[(y + yy) * W + x + xx] - ma, b = lb[(y + yy) * W + x + xx] - mb; va += a * a; vb += b * b; cv += a * b; } va /= 63; vb /= 63; cv /= 63; ss += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); ns++; }
      out.ssim.push(ss / ns); };
    const compter = (tab, nom, r, id) => { const c = tab[nom] || (tab[nom] = { lus: 0, total: 0, faux: 0 }); c.total++;
      if (r.etat === 'lu' && Number(r.id) === id) c.lus++; else if (r.etat === 'lu') { c.faux++; out.faux++; out.erreurs.push(`${nom} : lu ${r.id} au lieu de ${id}`); } };
    const ids = [];
    // R, V, T, C : chaque photo marquée en version 1 (avant) et en version 2 (après), mêmes chaînes.
    for (let k = 0; k < NB; k++) {
      const brut = photo(k), o = brut.getContext('2d').getImageData(0, 0, brut.width, brut.height).data;
      const id = 1 + ((k * 7919 + 104729) % 1048000); ids.push(id);
      const p2 = poser(brut, id, 2); out.msPose.push(p2.ms); qualite(o, p2.d);
      const p1 = poser(brut, id, 1);
      const i2 = await iphone(p2.m), i1 = await iphone(p1.m);
      for (const [nom, f] of Object.entries(CHAINES)) {
        const r2 = lire(await f(i2), 2); compter(out.apres, nom, r2, id); out.msLuMarquee.push(r2.ms); if (r2.version === 2) out.confiances.push(r2.confiance);
        const r1 = lire(await f(i1), 1); compter(out.avant, nom, r1, id);
        console.log(`photo ${k + 1}/${NB} ${nom} v1:${r1.etat} v2:${r2.etat}${r2.version === 2 ? ' z=' + r2.confiance : ''}`);
      }
      // C : la photo marquée en version 1 lue par le lecteur d'aujourd'hui (v2 puis v1).
      for (const nom of ['ebay-1600-j85', 'leboncoin-1000-j80']) { const r = lire(await CHAINES[nom](i1), 2); out.compat.total++; if (r.etat === 'lu' && r.id === id) out.compat.lus++; else if (r.etat === 'lu') { out.faux++; out.erreurs.push('compat : lu ' + r.id); } }
      // F : la même photo SANS marque, et marquée par un AUTRE vendeur, lues avec SA clé : jamais lues.
      const nue = await iphone(brut);
      for (const nom of ['vinted-f800-webp80', 'ebay-1600-j85', 'vestiaire-carre-1000-j85', 'recadrage5-1024-j80']) {
        const r0 = lire(await CHAINES[nom](nue), 2); out.sansTotal++; out.msLuSans.push(r0.ms); out.confiancesSans.push(r0.confiance || 0);
        if (r0.etat === 'lu') { out.sansLues++; out.faux++; out.erreurs.push(`${nom} : SANS marque lu ${r0.id}`); }
      }
      const pa = poser(brut, id, 2, AUTRE), ia = await iphone(pa.m);
      for (const nom of ['vinted-f800-webp80', 'ebay-1600-j85']) { const ra = lire(await CHAINES[nom](ia), 2); out.autreTotal++; if (ra.etat === 'lu') { out.autreLues++; out.faux++; out.erreurs.push(`${nom} : AUTRE vendeur lu ${ra.id}`); } }
    }
    // A : annonces de 3 photos (3 photos différentes, même identifiant), f800 WebP 80 — l'accord ; et 3 photos sans marque.
    console.log('etape annonces');
    for (let a = 0; a < Math.max(4, Math.floor(NB / 2)); a++) {
      const id = 500000 + a * 37, l = [], l0 = [];
      for (let j = 0; j < 3; j++) { const brut = photo(100 + a * 3 + j); const p = poser(brut, id, 2); const im = await CHAINES['vinted-f800-webp80'](await iphone(p.m)); l.push(lire(im, 2));
        l0.push(lire(await CHAINES['vinted-f800-webp80'](await iphone(brut)), 2)); }
      const r = F.accordMarques(l, CLE); out.annonces.total++; if (r.id === id) out.annonces.lues++; else if (r.id != null) { out.annonces.faux++; out.faux++; out.erreurs.push('annonce : lu ' + r.id); }
      const r0 = F.accordMarques(l0, CLE); out.annonces.sansTotal++; if (r0.id != null) { out.annonces.sansLues++; out.faux++; out.erreurs.push('annonce SANS marque : lu ' + r0.id); }
    }
    // F : 50 photos IDENTIQUES marquées de 50 identifiants — chacune le sien (jamais celui d'une autre). Petite photo
    // (lecture rapide), passée par l'iPhone puis eBay 1600 (taille gardée).
    console.log('etape identiques');
    { const base = dessin(photo(2), 600, 800);
      for (let j = 0; j < 50; j++) { const id = 1000 + j * 20011 % 900000; const p = poser(base, id, 2); const r = lire(await jpeg(await iphone(p.m), 0.85), 2); out.identiques.total++;
        if (r.etat === 'lu' && r.id === id) out.identiques.justes++; else if (r.etat === 'lu') { out.identiques.faux++; out.faux++; out.erreurs.push('identiques : lu ' + r.id + ' au lieu de ' + id); } } }
    // S : aucune forme commune entre vendeurs. Sans clé, on ne voit que les photos marquées : on en retire l'image (passe-haut
    // fort, 512 × 512 au centre), on moyenne le spectre de puissance de chaque jeu, on retire celui de photos SANS marque.
    console.log('etape forme commune');
    const N2 = 512;
    // Spectre 1D par lignes et colonnes (FFT radix 2), moyenné : un motif périodique y laisse des pics à sa période.
    const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const wr = Math.cos(a * k), wi = Math.sin(a * k), xr = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi, xi = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr; re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } } };
    const spectre = (g) => { const s = new Float64Array(N2); for (let y = 0; y < N2; y += 2) { const re = Float64Array.from(g.subarray(y * N2, y * N2 + N2)), im = new Float64Array(N2); fft(re, im); for (let k = 0; k < N2; k++) s[k] += re[k] * re[k] + im[k] * im[k]; }
      for (let x = 0; x < N2; x += 2) { const re = new Float64Array(N2), im = new Float64Array(N2); for (let y = 0; y < N2; y++) re[y] = g[y * N2 + x]; fft(re, im); for (let k = 0; k < N2; k++) s[k] += re[k] * re[k] + im[k] * im[k]; } return s; };
    // Statistiques DCT 8 × 8 : la moyenne |coefficient| de chacune des 63 fréquences.
    const dct = (g) => { const s = new Float64Array(64), C = (u) => (u ? 1 : Math.SQRT1_2); for (let by = 0; by < N2; by += 32) for (let bx = 0; bx < N2; bx += 32) for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let t = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t += g[(by + y) * N2 + bx + x] * Math.cos((2 * x + 1) * u * Math.PI / 16) * Math.cos((2 * y + 1) * v * Math.PI / 16); s[u * 8 + v] += Math.abs(C(u) * C(v) * t / 4); } return s; };
    // Le résidu (photo marquée − la même photo sans marque, passe-haut, SANS JPEG ni
    // rééchantillonnage : mesuré le 9 déc., le JPEG laisse dans tout résidu l'erreur de quantification de l'original, commune à TOUTE
    // perturbation, avec ou sans clé — pixels A/B 0,26, DCT 0,80 — un artefact de la mesure, pas un gabarit) ne garde que la marque — un adversaire plus fort qu'un détecteur sans clé (il connaît l'original). A1 et A2 : la clé du
    // vendeur A, deux séries d'identifiants ; B, C, D : trois autres vendeurs ; E…H : quatre clés de plus qui donnent
    // l'ENVELOPPE (ce que tout bruit fin de cette force laisse dans un spectre), retirée avant de comparer.
    const NS = 8, CLEF = (n) => Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(n * 7919 + i * 104729 + (i * i) % 13) % 16]).join('');
    const clesJeux = { A1: CLE, A2: CLE, B: TROISIEME, C: CLEF(3), D: CLEF(4), E: CLEF(5), F: CLEF(6), G: CLEF(7), H: CLEF(8) };
    const jeux = Object.fromEntries(Object.keys(clesJeux).map((k) => [k, []]));
    // Le résidu se prend sur les OCTETS (pleine taille, 512 × 512 au centre), avant tout rééchantillonnage : une photo entière
    // moins une marque entière, arrondie une fois, ne laisse aucune erreur d'arrondi commune.
    const residu = (dm, d0, w, h) => { const x0 = (w - N2) >> 1, y0 = (h - N2) >> 1, g = new Float64Array(N2 * N2);
      for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) { const i = ((y0 + y) * w + x0 + x) * 4; g[y * N2 + x] = 0.299 * (dm[i] - d0[i]) + 0.587 * (dm[i + 1] - d0[i + 1]) + 0.114 * (dm[i + 2] - d0[i + 2]); }
      const o = new Float64Array(N2 * N2); for (let y = 1; y < N2 - 1; y++) for (let x = 1; x < N2 - 1; x++) { const i = y * N2 + x; o[i] = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - N2] - g[i + N2]; } return o; };
    // Chaque jeu a SES photos (mesuré le 9 déc. : sur les MÊMES photos, la marque modulée par le grain de la photo partage
    // les pics du contenu — 10 sur 12 —, un effet de la photo, pas un gabarit) : un gabarit commun, lui, survivrait.
    let j = 0;
    for (const [nom, cle] of Object.entries(clesJeux)) { for (let k = 0; k < NS; k++) { const brut = dessin(photo(200 + j * NS + k), 900, 1200); const d0 = brut.getContext('2d').getImageData(0, 0, 900, 1200).data;
      const p = poser(brut, 3000 + k * 101 + j * 7001, 2, cle); jeux[nom].push(residu(p.d.data, d0, 900, 1200)); } j++; }
    const moy = (l, f) => { const s = f(l[0]).map(() => 0); for (const g of l) { const x = f(g); for (let i = 0; i < s.length; i++) s[i] += x[i] / l.length; } return s; };
    const corr = (a, b) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return c / Math.sqrt(va * vb || 1); };
    const lisse = (s) => s.map((v, i) => (i > 4 && i < N2 / 2 ? Math.log(v + 1) - Math.log((s[Math.max(0, i - 3)] + s[Math.min(s.length - 1, i + 3)]) / 2 + 1) : 0));
    // Spectre et DCT : un gabarit commun se verrait en PICS aux mêmes fréquences. On garde les 12 pics du spectre (détendu
    // localement, ±1 case) et les 6 pics de la DCT 8 × 8 (chaque fréquence contre ses voisines) de la moyenne des résidus de
    // chaque clé, et on compte ceux que A partage avec chacun des 7 autres vendeurs (B…H). Au hasard : ≈ 1,7 et ≈ 0,6.
    const autres = ['B', 'C', 'D', 'E', 'F', 'G', 'H'], moyen = Object.fromEntries(Object.entries(jeux).map(([k, l]) => [k, moy(l, (g) => g)]));
    const top = (v, K) => Array.from(v, (x, i) => [x, i]).filter((q) => q[0] !== 0).sort((u, w) => w[0] - u[0]).slice(0, K).map((q) => q[1]);
    const recouvre = (u, w, tol) => u.filter((i) => w.some((j) => Math.abs(i - j) <= tol)).length;
    const dctLoc = (q) => { const l = Array.from(q, (v) => Math.log(v + 1)), o = new Array(64).fill(0);
      for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { if (!u && !v) continue; const n = [];
        for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = u + du, b2 = v + dv; if (a2 >= 0 && a2 < 8 && b2 >= 0 && b2 < 8 && (a2 || b2)) n.push(l[a2 * 8 + b2]); }
        o[u * 8 + v] = l[u * 8 + v] - n.reduce((x, y) => x + y, 0) / n.length; } return o; };
    const pics = (f, K, tol) => { const t = Object.fromEntries(Object.entries(moyen).map(([k, g]) => [k, top(f(g), K)])); return { AA: recouvre(t.A1, t.A2, tol), AB: Math.max(...autres.map((k) => recouvre(t.A1, t[k], tol))), K }; };
    const juge = (q) => ({ AA: corr(q.A1, q.A2), AB: Math.max(...['B', 'C', 'D'].map((k) => Math.abs(corr(q.A1, q[k])))) });
    // Pixels : corrélation croisée des résidus moyens, et son bruit (B décalé au hasard, 24 fois).
    const px = Object.fromEntries(['A1', 'A2', 'B', 'C', 'D'].map((k) => [k, moy(jeux[k], (g) => g)]));
    const decale = (g, dx, dy) => { const o = new Float64Array(g.length); for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) o[y * N2 + x] = g[((y + dy) % N2) * N2 + (x + dx) % N2]; return o; };
    const bruit = []; for (let t = 0; t < 24; t++) bruit.push(corr(px.A1, decale(px.B, 17 + t * 37 % 400, 29 + t * 53 % 400)));
    const sd = Math.sqrt(bruit.reduce((a, v) => a + v * v, 0) / bruit.length);
    out.forme = { spectre: pics((g) => lisse(spectre(g)), 12, 1), dct: pics((g) => dctLoc(dct(g)), 6, 0), pixels: { ...juge(px), bruit: sd } };
    // L'API de l'atelier : poserMarque / lireMarque (une image, un aller-retour sans perte).
    { const b = dessin(photo(5), 600, 800); const im = b.getContext('2d').getImageData(0, 0, 600, 800); const m = F.poserMarque(im, { cle: CLE, id: 4242 }); const r = F.lireMarque(m, { cle: CLE }); const r0 = F.lireMarque(im, { cle: CLE }); const rb = F.lireMarque(m, { cle: AUTRE });
      out.api = { ok: !!(r && r.identite.id === 4242 && r.identite.version === 2 && r0 === null && rb === null && m.data !== im.data), confiance: r && r.confiance }; }
    return out;
  }, [CLES, NB, MUT]);
  await nav.close();
  const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 0);
  const min = (l) => Math.min(...l), max = (l) => Math.max(...l), moy = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  const tot = (t) => Object.values(t).reduce((a, c) => [a[0] + c.lus, a[1] + c.total], [0, 0]);
  console.log('transformation (après l’iPhone)     avant (v1)   après (v2)');
  for (const k of Object.keys(res.apres)) console.log(k.padEnd(34), String(pct(res.avant[k].lus, res.avant[k].total) + ' %').padStart(9), String(pct(res.apres[k].lus, res.apres[k].total) + ' %').padStart(11), res.apres[k].faux ? ' FAUX ' + res.apres[k].faux : '');
  const [la, ta] = tot(res.avant), [lp, tp] = tot(res.apres);
  console.log(`TOTAL photo seule : avant ${la}/${ta} = ${pct(la, ta)} % · après ${lp}/${tp} = ${pct(lp, tp)} %`);
  console.log(`annonces de 3 photos (f800 WebP 80, accord) : ${res.annonces.lues}/${res.annonces.total} · sans marque lues ${res.annonces.sansLues}/${res.annonces.sansTotal}`);
  console.log(`50 photos identiques : ${res.identiques.justes}/50 justes, ${res.identiques.faux} confondues`);
  console.log(`compatibilité (marquée v1, lue aujourd'hui) : ${res.compat.lus}/${res.compat.total}`);
  console.log(`faux positifs : ${res.faux} (sans marque ${res.sansLues}/${res.sansTotal}, autre vendeur ${res.autreLues}/${res.autreTotal})`);
  console.log(`confiance (z) : marquées lues min ${res.confiances.length ? min(res.confiances.filter((z) => z >= 8)).toFixed(1) : '—'} · sans marque max ${max(res.confiancesSans).toFixed(2)} (seuil 8)`);
  console.log(`invisibilité : PSNR min ${min(res.psnr).toFixed(1)} dB · aplats min ${res.psnrAplats.length ? min(res.psnrAplats).toFixed(1) : '—'} dB · SSIM min ${min(res.ssim).toFixed(4)}`);
  console.log(`vitesse : pose ${Math.round(moy(res.msPose))} ms (≈ 2 Mpx) · lecture marquée ${Math.round(moy(res.msLuMarquee))} ms · sans marque ${Math.round(moy(res.msLuSans))} ms`);
  const f = res.forme;
  console.log(`forme commune (sans clé) — pics du spectre partagés : A/A ${f.spectre.AA}/12 · A/autre ≤ ${f.spectre.AB}/12 · pics DCT : A/A ${f.dct.AA}/6 · A/autre ≤ ${f.dct.AB}/6 · pixels : A/A ${f.pixels.AA.toFixed(2)} · A/B ${f.pixels.AB.toFixed(2)} (bruit ${f.pixels.bruit.toFixed(3)})`);
  console.log(`API atelier poserMarque / lireMarque : ${res.api.ok ? 'OK' : 'KO'} (confiance ${res.api.confiance})`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 10).join('\n'));
  if (MUT) { if (res.faux > 0) { console.log('MUTATION : faux positifs apparus ⇒ le banc sait rougir (vert)'); process.exit(0); } console.log('MUTATION : aucun faux positif — le banc ne prouve rien (ROUGE)'); process.exit(1); }
  const w80 = (t) => pct(t['vinted-f800-webp80'].lus, t['vinted-f800-webp80'].total);
  const sur = res.faux === 0 && min(res.psnr) >= 44 && min(res.ssim) >= 0.99 && (!res.psnrAplats.length || min(res.psnrAplats) >= 44);
  const commun = f.spectre.AB <= 5 && f.dct.AB <= 4 && f.pixels.AB < Math.max(0.05, 4 * f.pixels.bruit) && f.pixels.AA > Math.max(0.05, 8 * f.pixels.bruit);
  const mieux = w80(res.apres) >= w80(res.avant) && pct(lp, tp) >= pct(la, ta) && res.compat.lus === res.compat.total && res.api.ok && res.identiques.justes >= 45;
  fs.writeFileSync(path.join(RACINE, 'docs', 'passation', '2026-12-09-filigrane-v2.resultat.json'), JSON.stringify({ photos: NB, avant: res.avant, apres: res.apres, totalAvant: pct(la, ta), totalApres: pct(lp, tp), annonces: res.annonces, identiques: res.identiques, compat: res.compat, faux: res.faux, sans: [res.sansLues, res.sansTotal], autre: [res.autreLues, res.autreTotal], zSansMax: max(res.confiancesSans), psnrMin: min(res.psnr), psnrAplatsMin: res.psnrAplats.length ? min(res.psnrAplats) : null, ssimMin: min(res.ssim), msPose: Math.round(moy(res.msPose)), msLuMarquee: Math.round(moy(res.msLuMarquee)), msLuSans: Math.round(moy(res.msLuSans)), forme: f }, null, 1));
  console.log(sur && commun && mieux ? 'VERT : 0 faux positif, invisible, rien de commun entre vendeurs, lecture après ≥ avant' : `ROUGE (sûreté ${sur}, forme ${commun}, lecture ${mieux})`);
  process.exit(sur && commun && mieux ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
