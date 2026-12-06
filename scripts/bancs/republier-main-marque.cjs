// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA MARQUE À CLÉ DES PHOTOS « REPUBLIER À LA MAIN » SURVIT-ELLE À VINTED ? (1er déc. 2026, republier-main)
//  src/enAttente/filigraneCle.js (LA règle des dossiers, aucune copie) EXÉCUTÉE dans un vrai Chromium (toile, JPEG du
//  navigateur). Jeu INVENTÉ (aucune photo réelle) : 15 « photos » procédurales, chacune utilisée DEUX fois avec deux
//  identifiants différents (30 images : deux paires IDENTIQUES ne doivent jamais être confondues).
//  La chaîne de VRM : le réglage de Republier (lumière, contraste, saturation, rotation, zoom — le même dessin que
//  `dessinerPhotoReglee`), PUIS la marque, PUIS le JPEG 92 % que le téléphone enregistre.
//  Les chaînes de Vinted (à l'aveugle : sa recompression exacte n'est pas publiée) : grand côté 800 / 1024 / 1600 ×
//  JPEG 70 / 85 %, recadrage 2 % et 5 %, double passage (1600 85 % puis 800 70 %). Une toile ré-encodée ne garde AUCUNE
//  métadonnée : chaque chaîne est donc aussi « EXIF retiré ». La vignette 310 × 430 est mesurée À PART (le lecteur de
//  l'extension lit la plus grande image servie, jamais la vignette).
//  Rapporte : lecture exacte, FAUSSES lectures (un autre identifiant lu, ou une photo sans marque lue : doit être 0),
//  PSNR / SSIM (invisible à l'œil), et une capture avant / après (docs/design/avant-apres/republier-main-marque-*.jpg).
//  `--mutation` : la somme de contrôle ignorée à la lecture ⇒ des fausses lectures DOIVENT apparaître (le banc sait rougir).
//  `--n=K` : K photos de base (défaut 15 ⇒ 30 images).
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const RACINE = path.join(__dirname, '..', '..');
const MUTATION = process.argv.includes('--mutation');
const NB = Number((process.argv.find((a) => a.startsWith('--n=')) || '--n=15').slice(4)) || 15;
let src = fs.readFileSync(path.join(RACINE, 'src/enAttente/filigraneCle.js'), 'utf8').replace(/^export /gm, '');
// Essais de forme (`--cas=6-8`, `--rayon=10`) : la règle telle qu'elle serait, pour choisir AVANT de l'écrire.
{ const c = (process.argv.find((a) => a.startsWith('--cas=')) || '').slice(6), r = (process.argv.find((a) => a.startsWith('--rayon=')) || '').slice(8);
  if (c) { const [a, b] = c.split('-').map(Number); src = src.replace(/const cas = [^;]*;/, `const cas = ${a} + Math.floor(r() * ${b - a + 1});`); }
  const g = (process.argv.find((a) => a.startsWith('--grille=')) || '').slice(9);
  if (g) { const [a, b] = g.split('-').map(Number); src = src.replace(/const grille = [^;]*;/, `const grille = ${a} + Math.floor(r() * ${b - a + 1});`); }
  const su = (process.argv.find((a) => a.startsWith('--seuil=')) || '').slice(8);
  if (su) src = src.replace(/export const SEUIL_SYNC_CLE = [\d.]+;|const SEUIL_SYNC_CLE = [\d.]+;/, `const SEUIL_SYNC_CLE = ${Number(su)};`);
  const pl = (process.argv.find((a) => a.startsWith('--plancher=')) || '').slice(11);
  if (pl) src = src.replace('const mod = Math.max(0.6, Math.min(1.6, 0.6 + ', `const mod = Math.max(${Number(pl)}, Math.min(1.6, ${Number(pl)} + `);
  if (r) src = src.replace(/const R = \d+, W1/, `const R = ${Number(r)}, W1`); }
if (MUTATION) {
  const avant = src;
  src = src.replace(/(function lireId\(f, b\) \{[\s\S]*?return )([^;]*);/, (_, a) => a + '(id > 0 ? id : null);');
  if (src === avant) { console.log('MUTATION : ancre introuvable'); process.exit(2); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const page = await nav.newPage();
  page.on('console', (m) => { if (/^photo /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await page.addScriptTag({ content: src + '\nwindow.F = { poserMarqueCle, lireMarqueCle }; window.AMP = ' + (Number((process.argv.find((a) => a.startsWith('--amp=')) || '--amp=0').slice(6)) || 0) + ';' });
  const res = await page.evaluate(async (NB) => {
    const F = window.F;
    const CLE = 'c3'.repeat(32);
    let graine = 11; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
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
    const dessin = (s, w, h, sx = 0, sy = 0, sw = null, sh = null) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, sx, sy, sw || s.width || s.naturalWidth, sh || s.height || s.naturalHeight, 0, 0, w, h); return c; };
    const jpeg = (c0, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, c0.naturalWidth, c0.naturalHeight); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, 'image/jpeg', q); });
    const grand = (im, cote) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = cote / Math.max(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const boite = (im, bw, bh) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = Math.min(bw / W, bh / H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const rogne = (im, p) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, dx = Math.round(W * p / 2), dy = Math.round(H * p / 2); return dessin(im, W - 2 * dx, H - 2 * dy, dx, dy, W - 2 * dx, H - 2 * dy); };
    const lire = (im) => { const c = im.getContext ? im : dessin(im, im.naturalWidth, im.naturalHeight); const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); return F.lireMarqueCle(d.data, c.width, c.height, CLE); };
    // Le réglage de Republier (exemple : lumière +8 %, contraste +5 %, saturation +10 %, redresser 1,5°, zoom ×1,04) —
    // le dessin de `dessinerPhotoReglee` : fond blanc, filtre, rotation et zoom autour du centre.
    const regler = (c0) => { const w = c0.width, h = c0.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.filter = 'brightness(1.08) contrast(1.05) saturate(1.1)'; g.translate(w / 2, h / 2); g.rotate(1.5 * Math.PI / 180); g.scale(1.04, 1.04); g.drawImage(c0, -w / 2, -h / 2, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; return c; };
    const webp = (c0, q) => new Promise((ok) => { c0.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, 'image/webp', q); });
    const CHAINES = {};
    // LA FORME SERVIE, MESURÉE en base (lecture seule, 1er déc.) : les photos de la page d'une annonce sont des
    // `…/t/…/f800/….webp` — grand côté 800, WebP. C'est ce que l'extension lit le plus souvent.
    CHAINES['f800-webp80'] = async (m) => webp(grand(m, 800), 0.8);
    CHAINES['f800-webp70'] = async (m) => webp(grand(m, 800), 0.7);
    for (const q of [0.7, 0.85]) for (const cote of [800, 1024, 1600]) CHAINES[`grand${cote}-jpeg${Math.round(q * 100)}`] = async (m) => jpeg(grand(m, cote), q);
    CHAINES['rogne2-1024-jpeg75'] = async (m) => jpeg(grand(rogne(m, 0.02), 1024), 0.75);
    CHAINES['rogne5-800-jpeg75'] = async (m) => jpeg(grand(rogne(m, 0.05), 800), 0.75);
    CHAINES['double-1600j85-800j70'] = async (m) => jpeg(grand(await jpeg(grand(m, 1600), 0.85), 800), 0.7);
    const VIGNETTE = async (m) => jpeg(boite(m, 310, 430), 0.8);
    const out = { chaines: {}, faux: 0, sans: 0, vignette: { lus: 0, total: 0, faux: 0 }, psnr: [], ssim: [], erreurs: [], ms: [] };
    for (let k = 0; k < NB; k++) {
      const brut = regler(photo(k));
      for (const v of [0, 1]) {
        const id = 1 + ((k * 7919 + v * 104729) % 1048000);
        const m = document.createElement('canvas'); m.width = brut.width; m.height = brut.height;
        const gm = m.getContext('2d', { willReadFrequently: true }); gm.drawImage(brut, 0, 0);
        const d = gm.getImageData(0, 0, m.width, m.height); const o = brut.getContext('2d').getImageData(0, 0, m.width, m.height).data;
        F.poserMarqueCle(d.data, m.width, m.height, { cle: CLE, id, ...(window.AMP ? { amplitude: window.AMP } : {}) }); gm.putImageData(d, 0, 0);
        if (v === 0) {
          let se = 0; const W = m.width, H = m.height, la = new Float32Array(W * H), lb = new Float32Array(W * H);
          for (let i = 0; i < W * H; i++) { la[i] = 0.299 * o[i * 4] + 0.587 * o[i * 4 + 1] + 0.114 * o[i * 4 + 2]; lb[i] = 0.299 * d.data[i * 4] + 0.587 * d.data[i * 4 + 1] + 0.114 * d.data[i * 4 + 2]; se += (la[i] - lb[i]) ** 2; }
          out.psnr.push(10 * Math.log10(255 * 255 / (se / (W * H))));
          // Sur les APLATS seulement (écart au voisin < 2 niveaux sur l'original) : là où un grain se verrait.
          { let sa = 0, na = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (Math.abs(la[i] - la[i - 1]) < 2 && Math.abs(la[i] - la[i + 1]) < 2 && Math.abs(la[i] - la[i - W]) < 2 && Math.abs(la[i] - la[i + W]) < 2) { sa += (la[i] - lb[i]) ** 2; na++; } }
            if (na > 1000) (out.psnrAplats = out.psnrAplats || []).push(10 * Math.log10(255 * 255 / Math.max(1e-9, sa / na))); }
          let ss = 0, ns = 0; const C1 = 6.5025, C2 = 58.5225;
          for (let y = 0; y + 8 <= H; y += 16) for (let x = 0; x + 8 <= W; x += 16) { let ma = 0, mb = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { ma += la[(y + yy) * W + x + xx]; mb += lb[(y + yy) * W + x + xx]; } ma /= 64; mb /= 64; let va = 0, vb = 0, cv = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const a = la[(y + yy) * W + x + xx] - ma, b = lb[(y + yy) * W + x + xx] - mb; va += a * a; vb += b * b; cv += a * b; } va /= 63; vb /= 63; cv /= 63; ss += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); ns++; }
          out.ssim.push(ss / ns);
          if (k === 0) { out.avant = brut.toDataURL('image/jpeg', 0.9); out.apres = m.toDataURL('image/jpeg', 0.9); }
        }
        console.log('photo ' + (2 * k + v + 1) + '/' + (2 * NB));
        const sortie = await jpeg(m, 0.92);   // ce que le téléphone enregistre
        for (const [nom, f] of Object.entries(CHAINES)) {
          const c = out.chaines[nom] || (out.chaines[nom] = { lus: 0, total: 0, faux: 0 });
          const t = performance.now(); const r = lire(await f(sortie)); out.ms.push(performance.now() - t); c.total++;
          if (r.etat === 'lu' && r.id === id) c.lus++; else if (r.etat === 'lu') { c.faux++; out.faux++; out.erreurs.push(`${nom} : lu ${r.id} au lieu de ${id}`); }
        }
        const rv = lire(await VIGNETTE(sortie)); out.vignette.total++;
        if (rv.etat === 'lu' && rv.id === id) out.vignette.lus++; else if (rv.etat === 'lu') { out.vignette.faux++; out.faux++; out.erreurs.push(`vignette : lu ${rv.id} au lieu de ${id}`); }
      }
      // La même photo SANS marque, sur trois chaînes : jamais lue.
      const nue = await jpeg(brut, 0.92);
      for (const nom of ['f800-webp80', 'grand800-jpeg70', 'grand1600-jpeg85', 'rogne5-800-jpeg75']) { const r0 = lire(await CHAINES[nom](nue)); out.sans++; if (r0.etat === 'lu') { out.faux++; out.erreurs.push(`${nom} : SANS marque lu ${r0.id}`); } }
    }
    return out;
  }, NB);
  await nav.close();
  const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 0);
  let lusT = 0, totT = 0;
  console.log('chaîne                       lus/total     %');
  for (const [k, c] of Object.entries(res.chaines)) { lusT += c.lus; totT += c.total; console.log(k.padEnd(28), String(c.lus + '/' + c.total).padStart(9), String(pct(c.lus, c.total)).padStart(6), c.faux ? ' FAUX ' + c.faux : ''); }
  const min = (l) => Math.min(...l), moy = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  console.log(`TOTAL lecture exacte ${lusT}/${totT} = ${pct(lusT, totT)} %`);
  console.log(`vignette 310×430 (non lue par l'extension) : ${res.vignette.lus}/${res.vignette.total} = ${pct(res.vignette.lus, res.vignette.total)} %`);
  console.log(`fausses lectures : ${res.faux} (sur ${totT + res.vignette.total} marquées et ${res.sans} sans marque)`);
  if (res.psnrAplats && res.psnrAplats.length) console.log(`PSNR sur les aplats : min ${min(res.psnrAplats).toFixed(1)} dB (${res.psnrAplats.length} photos)`);
  console.log(`PSNR min ${min(res.psnr).toFixed(1)} dB · SSIM min ${min(res.ssim).toFixed(4)} · lecture ${Math.round(moy(res.ms))} ms en moyenne`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 10).join('\n'));
  if (MUTATION) { if (res.faux > 0) { console.log('MUTATION : fausses lectures apparues sans somme de contrôle ⇒ le banc sait rougir (vert)'); process.exit(0); } console.log('MUTATION : aucune fausse lecture — le banc ne prouve rien (ROUGE)'); process.exit(1); }
  const dos = path.join(RACINE, 'docs/design/avant-apres');
  // Les captures avant / après : au réglage de la marque par défaut seulement (celui qui part).
  if (res.avant && !process.argv.some((a) => a.startsWith('--amp='))) { fs.mkdirSync(dos, { recursive: true }); fs.writeFileSync(path.join(dos, 'republier-main-marque-avant.jpg'), Buffer.from(res.avant.split(',')[1], 'base64')); fs.writeFileSync(path.join(dos, 'republier-main-marque-apres.jpg'), Buffer.from(res.apres.split(',')[1], 'base64')); }
  fs.writeFileSync(path.join(RACINE, 'docs', 'passation', `2026-12-01-republier-main-marque${process.argv.find((a) => a.startsWith('--amp=')) ? '-amp' + process.argv.find((a) => a.startsWith('--amp=')).slice(6) : ''}.resultat.json`), JSON.stringify({ images: 2 * NB, chaines: res.chaines, lecture: pct(lusT, totT), vignette: res.vignette, faux: res.faux, sans: res.sans, psnrMin: min(res.psnr), psnrAplatsMin: res.psnrAplats && res.psnrAplats.length ? min(res.psnrAplats) : null, ssimMin: min(res.ssim), msMoy: Math.round(moy(res.ms)) }, null, 1));
  // La forme servie par Vinted (f800 WebP) : par photo, puis l'estimation par ANNONCE (l'extension lit jusqu'à 3 photos
  // d'une annonce, `MARQUES_PAR_ANNONCE` ; toutes portent la même marque — une seule lue suffit, jamais une autre).
  const w80 = res.chaines['f800-webp80'] || { lus: 0, total: 1 };
  const p1 = w80.lus / w80.total;
  console.log(`f800 WebP 80 % (forme servie) : ${pct(w80.lus, w80.total)} % par photo · estimation sur 3 photos d'une annonce : ${pct(1 - (1 - p1) ** 3, 1)} %`);
  if (pct(lusT, totT) < 95) console.log('⚠️  LECTURE INSUFFISANTE (< 95 %) : la marque ne relie pas toujours — le lien attend alors SON clic (jamais deviné).');
  // Vert = la SÛRETÉ : aucune fausse lecture, marque invisible. Le taux de lecture est RAPPORTÉ, il ne se cache pas.
  // (1er déc., décision de Julien) invisible = SSIM ≥ 0,99 et PSNR ≥ 44 dB, sur l'image et sur les aplats.
  const ok = res.faux === 0 && min(res.psnr) >= 44 && min(res.ssim) >= 0.99 && (!res.psnrAplats || !res.psnrAplats.length || min(res.psnrAplats) >= 44);
  console.log(ok ? 'VERT (sûreté) : 0 fausse lecture, marque invisible (SSIM ≥ 0,99, PSNR ≥ 44 dB, aplats compris)' : 'ROUGE');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
