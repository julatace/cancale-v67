// ════════════════════════════════════════════════════════════════════════════
//  BANC — UNE ANNONCE RECONNUE SEULE PAR SA MARQUE, AVEC L'ACCORD DE 3 PHOTOS (1er déc. 2026, republier-main)
//  La règle `accordMarques` (src/enAttente/filigraneCle.js) : deux lectures concordantes, ou une lecture intègre sans
//  contradiction, ou la lecture COMBINÉE des 3 photos intègre ; deux identifiants différents ⇒ rien.
//  Jeu : NA annonces × 3 photos inventées DIFFÉRENTES portant la même marque ; 20 annonces SANS marque (60 photos) ;
//  50 annonces IDENTIQUES (les mêmes 3 photos) marquées de 50 identifiants. Objectif (Julien) : ≥ 90 % d'annonces
//  reconnues seules en f800 WebP ET toutes chaînes confondues, 0 fausse lecture.
//  ─── (en-tête de la version photo par photo, gardé ci-dessous)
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
const NB = Number((process.argv.find((a) => a.startsWith('--n=')) || '--n=30').slice(4)) || 30;
const NSANS = Number((process.argv.find((a) => a.startsWith('--sans=')) || '--sans=20').slice(7)) || 20;
const NJUM = Number((process.argv.find((a) => a.startsWith('--jumelles=')) || '--jumelles=50').slice(11)) || 50;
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
  page.on('console', (m) => { if (/^annonce /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  const AMP = Number((process.argv.find((a) => a.startsWith('--amp=')) || '--amp=0').slice(6)) || 0;
  await page.addScriptTag({ content: src + '\nwindow.F = { poserMarqueCle, lireMarqueCle, accordMarques };' });
  const res = await page.evaluate(async ({ NB, NSANS, NJUM, AMP }) => {
    const F = window.F; const CLE = 'c3'.repeat(32);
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
    const enc = (c0, type, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, c0.naturalWidth, c0.naturalHeight); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, type, q); });
    const jpeg = (c, q) => enc(c, 'image/jpeg', q), webp = (c, q) => enc(c, 'image/webp', q);
    const grand = (im, cote) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = cote / Math.max(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const rogne = (im, p) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, dx = Math.round(W * p / 2), dy = Math.round(H * p / 2); return dessin(im, W - 2 * dx, H - 2 * dy, dx, dy, W - 2 * dx, H - 2 * dy); };
    const lire = (im) => { const c = im.getContext ? im : dessin(im, im.naturalWidth, im.naturalHeight); const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); return F.lireMarqueCle(d.data, c.width, c.height, CLE); };
    const regler = (c0) => { const w = c0.width, h = c0.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.filter = 'brightness(1.08) contrast(1.05) saturate(1.1)'; g.translate(w / 2, h / 2); g.rotate(1.5 * Math.PI / 180); g.scale(1.04, 1.04); g.drawImage(c0, -w / 2, -h / 2, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; return c; };
    const marquer = async (brut, id) => { const m = document.createElement('canvas'); m.width = brut.width; m.height = brut.height; const gm = m.getContext('2d', { willReadFrequently: true }); gm.drawImage(brut, 0, 0);
      if (id) { const d = gm.getImageData(0, 0, m.width, m.height); F.poserMarqueCle(d.data, m.width, m.height, { cle: CLE, id, ...(AMP ? { amplitude: AMP } : {}) }); gm.putImageData(d, 0, 0); }
      return jpeg(m, 0.92); };
    const CHAINES = {
      'f800-webp80': (m) => webp(grand(m, 800), 0.8), 'f800-webp70': (m) => webp(grand(m, 800), 0.7),
      'grand800-jpeg70': (m) => jpeg(grand(m, 800), 0.7), 'grand800-jpeg85': (m) => jpeg(grand(m, 800), 0.85),
      'grand1024-jpeg70': (m) => jpeg(grand(m, 1024), 0.7), 'grand1600-jpeg85': (m) => jpeg(grand(m, 1600), 0.85),
      'rogne2-1024-jpeg75': (m) => jpeg(grand(rogne(m, 0.02), 1024), 0.75), 'rogne5-800-jpeg75': (m) => jpeg(grand(rogne(m, 0.05), 800), 0.75),
      'double-1600j85-800j70': async (m) => jpeg(grand(await jpeg(grand(m, 1600), 0.85), 800), 0.7),
    };
    const out = { chaines: {}, photos: {}, sans: { n: 0, faux: 0 }, jumelles: {}, faux: 0, erreurs: [] };
    const juger = async (sorties, id, nom, ou) => {
      const lect = []; for (const s of sorties) lect.push(lire(await CHAINES[nom](s)));
      const ph = out.photos[nom] || (out.photos[nom] = { lus: 0, total: 0, faux: 0 });
      for (const r of lect) { ph.total++; if (r.etat === 'lu' && r.id === id) ph.lus++; else if (r.etat === 'lu' && id) { ph.faux++; } else if (r.etat === 'lu' && !id) ph.faux++; }
      const a = F.accordMarques(lect, CLE);
      const c = ou[nom] || (ou[nom] = { lus: 0, total: 0, faux: 0, par: {} }); c.total++;
      if (a.id != null && a.id === id) { c.lus++; c.par[a.par] = (c.par[a.par] || 0) + 1; }
      else if (a.id != null) { c.faux++; out.faux++; out.erreurs.push(`${nom} : annonce ${id || 'sans marque'} lue ${a.id} (${a.par})`); }
    };
    for (let k = 0; k < NB; k++) {
      const id = 1 + ((k * 7919 + 104729) % 1048000);
      const sorties = []; for (let j = 0; j < 3; j++) sorties.push(await marquer(regler(photo(k * 3 + j)), id));
      console.log('annonce ' + (k + 1) + '/' + NB);
      for (const nom of Object.keys(CHAINES)) await juger(sorties, id, nom, out.chaines);
    }
    for (let k = 0; k < NSANS; k++) {
      const sorties = []; for (let j = 0; j < 3; j++) sorties.push(await marquer(regler(photo(500 + k * 3 + j)), 0));
      console.log('annonce sans marque ' + (k + 1) + '/' + NSANS);
      for (const nom of ['f800-webp80', 'grand800-jpeg70', 'rogne5-800-jpeg75']) { out.sans.n++; const lect = []; for (const s of sorties) lect.push(lire(await CHAINES[nom](s))); const a = F.accordMarques(lect, CLE); if (a.id != null) { out.sans.faux++; out.faux++; out.erreurs.push(`${nom} : annonce SANS marque lue ${a.id}`); } }
    }
    const bases = [0, 1, 2].map((j) => regler(photo(900 + j)));
    for (let k = 0; k < NJUM; k++) {
      const id = 1 + ((k * 104729 + 13) % 1048000);
      const sorties = []; for (const b of bases) sorties.push(await marquer(b, id));
      if (k % 10 === 0) console.log('annonce jumelle ' + (k + 1) + '/' + NJUM);
      for (const nom of ['f800-webp80', 'grand800-jpeg70']) await juger(sorties, id, nom, out.jumelles);
    }
    return out;
  }, { NB, NSANS, NJUM, AMP });
  await nav.close();
  const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 0);
  let lusT = 0, totT = 0, phL = 0, phT = 0;
  console.log('chaîne                      annonces reconnues   (photo seule)');
  for (const [k, c] of Object.entries(res.chaines)) { lusT += c.lus; totT += c.total; const p = res.photos[k]; phL += p.lus; phT += p.total; console.log(k.padEnd(26), String(c.lus + '/' + c.total).padStart(7), String(pct(c.lus, c.total)).padStart(6) + ' %', `  (${pct(p.lus, p.total)} %)`, JSON.stringify(c.par), c.faux ? ' FAUX ' + c.faux : ''); }
  const w = res.chaines['f800-webp80'];
  console.log(`TOTAL annonces ${lusT}/${totT} = ${pct(lusT, totT)} % · f800 WebP 80 % : ${pct(w.lus, w.total)} % · photo seule toutes chaînes : ${pct(phL, phT)} %`);
  for (const [k, c] of Object.entries(res.jumelles)) console.log(`50 jumelles ${k} : ${c.lus}/${c.total} reconnues, ${c.faux} fausses`);
  console.log(`sans marque : ${res.sans.faux} fausse(s) sur ${res.sans.n} annonces · fausses lectures au total : ${res.faux}`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 10).join('\n'));
  if (MUTATION) { if (res.faux > 0) { console.log('MUTATION : fausses lectures apparues ⇒ le banc sait rougir (vert)'); process.exit(0); } console.log('MUTATION : aucune fausse lecture — ROUGE'); process.exit(1); }
  if (!process.argv.some((a) => /^--(n|sans|jumelles|cas|rayon|grille|seuil)=/.test(a))) fs.writeFileSync(path.join(RACINE, 'docs', 'passation', `2026-12-01-republier-main-annonces${AMP ? '-amp' + AMP : ''}.resultat.json`), JSON.stringify({ annonces: NB, chaines: res.chaines, photos: res.photos, jumelles: res.jumelles, sans: res.sans, faux: res.faux, total: pct(lusT, totT), f800webp80: pct(w.lus, w.total) }, null, 1));
  const ok = res.faux === 0 && pct(w.lus, w.total) >= 90 && pct(lusT, totT) >= 90;
  console.log(ok ? 'VERT : ≥ 90 % d’annonces reconnues seules (f800 WebP et toutes chaînes), 0 fausse lecture' : (res.faux === 0 ? 'OBJECTIF NON ATTEINT (sûreté tenue : 0 fausse lecture)' : 'ROUGE : fausse lecture'));
  process.exit(res.faux === 0 ? (ok ? 0 : 3) : 1);
})().catch((e) => { console.error(e); process.exit(2); });
