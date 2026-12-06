// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE FILIGRANE INVISIBLE D'UN ARTICLE EN ATTENTE (29 nov., lot en-attente)
//  src/enAttente/filigrane.js : la règle EXÉCUTÉE dans un vrai Chromium (canvas, JPEG du navigateur).
//  Jeu INVENTÉ (aucune photo réelle) : 12 « photos » procédurales (fond studio clair, fond texturé, sol, une forme de
//  chaussure texturée, portrait 3:4 et paysage 4:3, 1200–1600 px), chacune marquée d'un N° tiré au hasard.
//  Chaînes mesurées (celles des sites, à l'aveugle : leur recompression exacte n'est pas publiée) :
//    JPEG 60 / 70 / 80 / 85 % × petit côté 800 / 1200 / 1600 · recadrage carré · recadrage 4:5 ·
//    « iPhone » (enregistrement JPEG 80 % puis téléversement 1600 px JPEG 75 %) · double passage (site → site).
//  Rapporte : taux de lecture par chaîne, FAUX POSITIFS (photos SANS marque lues comme un N°, sur les mêmes chaînes :
//  doit être 0), PSNR et SSIM de la photo marquée, et les scores pour fixer SEUIL_SYNC.
//  `--mutation` : somme de contrôle désactivée (toute tuile est « lue ») ⇒ des faux positifs DOIVENT apparaître.
//  Captures : docs/design/avant-apres/en-attente-filigrane-{avant,apres}.png (une photo inventée, avant / après).
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const RACINE = path.join(__dirname, '..', '..');
const MUTATION = process.argv.includes('--mutation');
// `--une-echelle` : la lecture d'AVANT (petit côté seulement) — le recadrage 4:5 d'un paysage doit y retomber sous 100 %.
const ECHELLE_SEULE = process.argv.includes('--une-echelle');
let src = fs.readFileSync(path.join(RACINE, 'src/enAttente/filigrane.js'), 'utf8').replace(/^export /gm, '');
if (MUTATION) src = src.replace('return n > 0 && sommeDe(n) === c ? n : null;', 'return n > 0 ? n : null;').replace('if (!(meilleur.score >= SEUIL_SYNC))', 'if (false)');

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const page = await nav.newPage();
  page.on('console', (m) => { if (/^photo /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await page.addScriptTag({ content: src + '\nwindow.F = { poserFiligrane, lireFiligrane, lireFiligraneImage, grisNorme, SEUIL_SYNC };' });
  const res = await page.evaluate(async (ECHELLE_SEULE) => {
    const F = window.F;
    let graine = 7; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
    const photo = (k) => {
      const paysage = k % 4 === 3, w = paysage ? 1600 : (k % 2 ? 1200 : 1500), h = paysage ? 1200 : Math.round(w * 4 / 3);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const fond = k % 3;   // 0 studio clair, 1 texturé, 2 sol
      const gr = g.createLinearGradient(0, 0, 0, h);
      if (fond === 0) { gr.addColorStop(0, '#f4f4f2'); gr.addColorStop(1, '#e6e5e1'); }
      else if (fond === 1) { gr.addColorStop(0, `hsl(${rnd() * 360},20%,55%)`); gr.addColorStop(1, `hsl(${rnd() * 360},25%,35%)`); }
      else { gr.addColorStop(0, '#b9a58a'); gr.addColorStop(1, '#7d6a52'); }
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (fond) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() * 255 | 0},${rnd() * 255 | 0},${rnd() * 255 | 0},${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 30, 2 + rnd() * 30); }
      // La « chaussure » : une semelle, une tige, des lacets, un logo.
      const cx = w * (0.35 + rnd() * 0.3), cy = h * (0.45 + rnd() * 0.2), L = Math.min(w, h) * (0.55 + rnd() * 0.2);
      g.save(); g.translate(cx, cy); g.rotate((rnd() - 0.5) * 0.6);
      g.fillStyle = '#fafafa'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `hsl(${rnd() * 360},${40 + rnd() * 40}%,${30 + rnd() * 40}%)`; g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect((rnd() - 0.5) * L * 0.9, (rnd() - 0.6) * L * 0.4, 2, 2); }
      g.strokeStyle = '#fff'; g.lineWidth = L * 0.012; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-L * 0.05 + i * L * 0.04, -L * 0.22); g.lineTo(L * 0.02 + i * L * 0.04, -L * 0.12); g.stroke(); }
      g.fillStyle = '#111'; g.font = `700 ${L * 0.08}px sans-serif`; g.fillText('VRM', -L * 0.1, L * 0.02);
      g.restore();
      return c;
    };
    const jpeg = (c0, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, c0.naturalWidth, c0.naturalHeight); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, 'image/jpeg', q); });
    const dessin = (src, w, h, sx = 0, sy = 0, sw = null, sh = null) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw || src.width || src.naturalWidth, sh || src.height || src.naturalHeight, 0, 0, w, h); return c; };
    const taille = (im, court) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = court / Math.min(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const carre = (im, r) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; let cw = W, ch = Math.round(W / r); if (ch > H) { ch = H; cw = Math.round(H * r); } return dessin(im, cw, ch, (W - cw) / 2, (H - ch) / 2, cw, ch); };
    const lire = (im) => { const c = im.getContext ? im : dessin(im, im.naturalWidth, im.naturalHeight); const g = c.getContext('2d', { willReadFrequently: true }); const d = g.getImageData(0, 0, c.width, c.height); if (ECHELLE_SEULE) { const n = F.grisNorme(d.data, c.width, c.height); return F.lireFiligrane(n.gris, n.w, n.h); } return F.lireFiligraneImage(d.data, c.width, c.height); };
    const CHAINES = {};
    for (const q of [0.6, 0.7, 0.8, 0.85]) for (const court of [800, 1200, 1600]) CHAINES[`jpeg${Math.round(q * 100)}-${court}`] = async (m) => jpeg(taille(m, court), q);
    CHAINES['carre-jpeg75-800'] = async (m) => jpeg(taille(carre(m, 1), 800), 0.75);
    CHAINES['4x5-jpeg75-1000'] = async (m) => jpeg(taille(carre(m, 0.8), 1000), 0.75);
    CHAINES['iphone-puis-site'] = async (m) => jpeg(taille(await jpeg(m, 0.8), 1600), 0.75);
    CHAINES['site-puis-site'] = async (m) => jpeg(taille(await jpeg(taille(m, 1200), 0.75), 800), 0.7);
    const out = { chaines: {}, faux: 0, essaisSans: 0, scoresSans: [], scoresAvec: [], psnr: [], ssim: [], erreurs: [] };
    const N = 12;
    for (let k = 0; k < N; k++) {
      const brut = photo(k);
      const num = String(1 + Math.floor(rnd() * 5000));
      const marquee = document.createElement('canvas'); marquee.width = brut.width; marquee.height = brut.height;
      const gm = marquee.getContext('2d', { willReadFrequently: true }); gm.drawImage(brut, 0, 0);
      const d = gm.getImageData(0, 0, brut.width, brut.height); const o = brut.getContext('2d').getImageData(0, 0, brut.width, brut.height).data;
      F.poserFiligrane(d.data, brut.width, brut.height, num); gm.putImageData(d, 0, 0);
      // PSNR et SSIM (luminance, fenêtres 8 × 8).
      let se = 0; const W = brut.width, H = brut.height, la = new Float32Array(W * H), lb = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) { la[i] = 0.299 * o[i * 4] + 0.587 * o[i * 4 + 1] + 0.114 * o[i * 4 + 2]; lb[i] = 0.299 * d.data[i * 4] + 0.587 * d.data[i * 4 + 1] + 0.114 * d.data[i * 4 + 2]; se += (la[i] - lb[i]) ** 2; }
      out.psnr.push(10 * Math.log10(255 * 255 / (se / (W * H))));
      let ss = 0, ns = 0; const C1 = 6.5025, C2 = 58.5225;
      for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) { let ma = 0, mb = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { ma += la[(y + yy) * W + x + xx]; mb += lb[(y + yy) * W + x + xx]; } ma /= 64; mb /= 64; let va = 0, vb = 0, cv = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const a = la[(y + yy) * W + x + xx] - ma, b = lb[(y + yy) * W + x + xx] - mb; va += a * a; vb += b * b; cv += a * b; } va /= 63; vb /= 63; cv /= 63; ss += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); ns++; }
      out.ssim.push(ss / ns);
      if (k === 0) { out.avant = brut.toDataURL('image/jpeg', 0.85); out.apres = marquee.toDataURL('image/jpeg', 0.85); }
      // VRM range la photo marquée en JPEG 84 % (src/enAttente/photos.js) : c'est elle qui part.
      console.log('photo ' + (k + 1) + '/' + N);
      const sortie = await jpeg(marquee, 0.84), sansMarque = await jpeg(brut, 0.84);
      for (const [nom, f] of Object.entries(CHAINES)) {
        const c = out.chaines[nom] || (out.chaines[nom] = { lus: 0, total: 0, faux: 0 });
        const r = lire(await f(sortie)); c.total++;
        if (r.etat === 'lu' && r.numero === num) c.lus++; else if (r.etat === 'lu') { c.faux++; out.faux++; out.erreurs.push(nom + ' lu ' + r.numero + ' au lieu de ' + num); }
        out.scoresAvec.push(r.score);
        const r0 = lire(await f(sansMarque)); out.essaisSans++; out.scoresSans.push(r0.score);
        if (r0.etat === 'lu') { out.faux++; c.faux++; out.erreurs.push(nom + ' SANS marque lu ' + r0.numero); }
      }
    }
    return out;
  }, ECHELLE_SEULE);
  await nav.close();
  const pct = (a, b) => Math.round(1000 * a / b) / 10;
  let lusT = 0, totT = 0;
  console.log('chaîne                      lus/total   %');
  for (const [k, c] of Object.entries(res.chaines)) { lusT += c.lus; totT += c.total; console.log(k.padEnd(26), String(c.lus + '/' + c.total).padStart(9), String(pct(c.lus, c.total)).padStart(6), c.faux ? ' FAUX ' + c.faux : ''); }
  const max = (l) => Math.max(...l), min = (l) => Math.min(...l), moy = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  console.log(`TOTAL lecture ${lusT}/${totT} = ${pct(lusT, totT)} %`);
  console.log(`faux positifs : ${res.faux} sur ${res.essaisSans} photos sans marque (+ ${totT} marquées)`);
  console.log(`score sans marque : max ${max(res.scoresSans).toFixed(3)} · score avec : min ${min(res.scoresAvec).toFixed(3)} moy ${moy(res.scoresAvec).toFixed(3)}`);
  console.log(`PSNR min ${min(res.psnr).toFixed(1)} dB moy ${moy(res.psnr).toFixed(1)} · SSIM min ${min(res.ssim).toFixed(4)}`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 10).join('\n'));
  const dos = path.join(RACINE, 'docs/design/avant-apres');
  if (!MUTATION && !ECHELLE_SEULE && res.avant) { fs.mkdirSync(dos, { recursive: true }); fs.writeFileSync(path.join(dos, 'en-attente-filigrane-avant.jpg'), Buffer.from(res.avant.split(',')[1], 'base64')); fs.writeFileSync(path.join(dos, 'en-attente-filigrane-apres.jpg'), Buffer.from(res.apres.split(',')[1], 'base64')); }
  if (!MUTATION && !ECHELLE_SEULE) fs.writeFileSync(path.join(__dirname, 'en-attente-filigrane.resultat.json'), JSON.stringify({ chaines: res.chaines, faux: res.faux, sans: res.essaisSans, lecture: pct(lusT, totT), psnrMin: min(res.psnr), ssimMin: min(res.ssim), scoreSansMax: max(res.scoresSans), scoreAvecMin: min(res.scoresAvec) }, null, 1));
  if (MUTATION) { if (res.faux > 0) { console.log('MUTATION : faux positifs apparus sans somme de contrôle ⇒ le contrôle sait échouer (vert)'); process.exit(0); } console.log('MUTATION : aucun faux positif — le banc ne prouve rien (ROUGE)'); process.exit(1); }
  // (29 nov., en-attente-2) Le recadrage 4:5 d'une photo PAYSAGE (12 photos dont 3 paysages) doit se lire EN ENTIER : la
  // lecture à deux échelles (`lireFiligraneImage`). `--une-echelle` (la lecture d'avant) doit rougir ici.
  const c45 = res.chaines['4x5-jpeg75-1000'] || { lus: 0, total: 1 };
  const ok = res.faux === 0 && min(res.psnr) >= 38 && min(res.ssim) >= 0.99 && c45.lus === c45.total;
  console.log(ok ? 'VERT : aucun faux positif, recadrage 4:5 lu en entier, marque invisible (PSNR ≥ 38 dB, SSIM ≥ 0,99)' : `ROUGE (4:5 : ${c45.lus}/${c45.total}, faux ${res.faux})`);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
