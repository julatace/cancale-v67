// ════════════════════════════════════════════════════════════════════════════
//  BANC — UNE PHOTO RÉGLÉE N'A JAMAIS DE BORD VIDE, ET SA MARQUE SE LIT ENCORE (15 déc. 2026, repub-main-photos)
//  Julien (capture iPhone) : « c'est atroce quand ça modifie les photos, ça fait un gros blanc comme ça » — la photo tournée
//  de 1,5° dans son propre cadre laissait quatre triangles blancs dans les coins.
//  Exécute dans un vrai Chromium (toile 2D, JPEG du navigateur) :
//    · `dessinerPhotoReglee` (src/republierReglages.js, « Republier à la main », l'atelier) ;
//    · `photoReglee` (vinted-sync-extension/background.js, lue telle quelle : l'envoi par l'extension, l'aperçu du panneau) ;
//    · la vraie marque (src/enAttente/filigraneCle.js : `poserMarqueCle`, `lireMarqueCle`).
//  Photos INVENTÉES (dépôt public) : fond gris moyen texturé, une forme ; aucun pixel clair.
//  Contrôles :
//    B  pour 6 angles (±0,7, ±1,5, 5, −15, 15) × 4 formats (3:4, 4:5, 1:1, 4:3) : l'anneau de 2 px du bord ET les 4 coins
//       ne portent AUCUN pixel blanc (≥ 216 sur les 3 canaux), noir pur ou transparent — l'app ET l'extension ;
//    B5 avec le cadre blanc de l'extension (SON choix) : l'INTÉRIEUR du cadre n'a aucun coin vide ;
//    L  la photo n'est pas éclaircie : luminance moyenne de la sortie à ±1,5 niveau de celle de l'original (rotation seule) ;
//    Z  l'agrandissement reste « juste assez » : facteur = cos|a| + sin|a| × max(w/h, h/w) (+ 1 px), jamais plus de 1 % au-delà ;
//    M  la marque posée APRÈS le réglage se RELIT sur le JPEG 0,95 final (1,5° et 5°, les 4 formats) ;
//    A  trois articles, trois identifiants : chaque jeu de photos relu donne SON identifiant, jamais celui d'un autre ;
//    I  la marque SEULE n'éclaircit pas : écart de luminance moyenne < 0,5 niveau, PSNR ≥ 42 dB (dit) ;
//    N  sans choix posé : « Aucune » (app et extension), la photo sortie = l'original ; « Aucune » en tête des retouches ;
//    P  chaque retouche proposée (`RETOUCHES_PHOTO`) : modérée, bord plein, noir jamais éclairci, filigrane RELU.
//  Captures (SHOTS, défaut : dossier temporaire) : avant / après côte à côte (`repub-photos-avant-apres-<format>.png`).
//  `--src <arbre>` : juge une autre copie (§6.1 : `git archive origin/main | tar -x -C /tmp/x`, puis `--src /tmp/x`).
//  `--mutation=couvrir` : le zoom couvrant retiré (app ET extension) ⇒ B doit rougir.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const SHOTS = process.env.SHOTS || os.tmpdir();
const PORT = Number(process.env.BANC_PORT) || (9800 + Math.floor(Math.random() * 150));
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };

// Le texte servi : le module tel quel (mutation éventuelle).
function lire(rel) {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  if (MUT === 'couvrir' && rel === 'src/republierReglages.js') {
    // (16 déc.) la règle du zoom couvrant elle-même : la toile (aperçu), la géométrie nette (« à la main ») et l'extension la lisent
    const a = t; t = t.replace('return Math.max(x.zoom, couvrirRotation(x.rot, w, h, x.rot ? marge : 0));', 'return x.zoom;');
    if (a === t) { console.log('MUTATION : ancre de l’app introuvable'); process.exit(2); }
  }
  return t;
}
// La photo réglée de l'extension, lue dans background.js (de `const RECREER_DEF` à la fin de `photoReglee`).
function codeExtension() {
  let t = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
  const i = t.indexOf('const RECREER_DEF'); const j = t.indexOf('// ═══', t.indexOf('async function photoReglee'));
  if (i < 0 || j < 0) throw new Error('photoReglee introuvable dans background.js');
  let c = t.slice(i, j);
  if (MUT === 'couvrir') { const a = c; c = c.replace(/const zc = net \? 1 : Math\.max\(r\.zoom, couvrirRotation\([^;]*\);/, 'const zc = net ? 1 : r.zoom;'); if (a === c) { console.log('MUTATION : ancre de l’extension introuvable'); process.exit(2); } }
  // (16 déc.) la géométrie nette de l'extension = la règle de l'app (GARDES_APP.reechantillonnerNet), servie telle quelle
  return "import { reechantillonnerNet } from '/src/republierReglages.js';\nconst GARDES_APP = { reechantillonnerNet };\nconst noterDiag = () => {};\n" + c + '\nexport { reglagesPhotoSurs, photoReglee };\n';
}
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#888"></body>'); }
  if (u === '/ext.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(codeExtension()); }
  const rel = u.replace(/^\/+/, '');
  if (!/^src\/[\w/.-]+\.js$/.test(rel) || !fs.existsSync(path.join(RACINE, rel))) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(lire(rel));
});

const ANGLES = [0.7, -0.7, 1.5, -1.5, 5, -15, 15];
const FORMATS = [['3:4', 900, 1200], ['4:5', 960, 1200], ['1:1', 1000, 1000], ['4:3', 1200, 900]];
const CLE = crypto.randomBytes(32).toString('hex');

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  try {
    const page = await nav.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (/^banc /.test(m.text())) process.stderr.write(m.text() + '\n'); });
    await page.goto(`http://localhost:${PORT}/`);
    const res = await page.evaluate(async ([ANGLES, FORMATS, CLE]) => {
      const R = await import('/src/republierReglages.js');
      const F = await import('/src/enAttente/filigraneCle.js');
      const X = await import('/ext.js');
      let graine = 7; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
      // Une photo INVENTÉE : fond gris moyen texturé (ni blanc ni noir), une « chaussure ».
      const photo = (w, h, k) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, `hsl(${200 + k * 40},6%,${46 + k * 3}%)`); gr.addColorStop(1, `hsl(${210 + k * 40},8%,${36 + k * 3}%)`);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() * 255 | 0},${rnd() * 255 | 0},${rnd() * 255 | 0},0.06)`; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 26, 3 + rnd() * 26); }
        const L = Math.min(w, h) * 0.6; g.save(); g.translate(w * 0.5, h * 0.55); g.rotate(-0.2 + k * 0.15);
        g.fillStyle = '#a9a9a6'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = `hsl(${k * 110},55%,38%)`; g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
        g.restore();
        return c;
      };
      const charger = (c) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = c.toDataURL('image/png'); });
      const reglee = async (img, w, h, r) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
        try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
        // (16 déc.) le VRAI chemin des photos « à la main » (usePhotosReglees) : tournée ou zoomée, couleurs sur la toile sans
        // géométrie, puis la géométrie nette en pixels (`reechantillonnerNet`) ; sinon la toile seule.
        const geo = R.geometriePhoto ? R.geometriePhoto(r, w, h) : null;
        R.dessinerPhotoReglee(ctx, img, w, h, geo ? { ...r, rot: 0, zoom: 1 } : r);
        if (geo) { ctx.setTransform(1, 0, 0, 1, 0, 0); const id = ctx.getImageData(0, 0, w, h); id.data.set(R.reechantillonnerNet(id.data, w, h, r)); ctx.putImageData(id, 0, 0); }
        return cv;
      };
      // Le bord : l'anneau de 2 px et les 4 coins. « Vide » = blanc (≥ 216 sur les 3 canaux), noir pur (≤ 3) ou transparent.
      const bord = (cv) => {
        const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
        const vide = (i) => d[i + 3] < 250 || (d[i] >= 216 && d[i + 1] >= 216 && d[i + 2] >= 216) || (d[i] <= 3 && d[i + 1] <= 3 && d[i + 2] <= 3);
        let n = 0, tot = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (x > 1 && x < w - 2 && y > 1 && y < h - 2) continue;
          tot++; if (vide((y * w + x) * 4)) n++;
        }
        const coin = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
        const coins = [coin(0, 0), coin(w - 1, 0), coin(0, h - 1), coin(w - 1, h - 1)];
        return { vides: n, tot, coins, coinsVides: coins.filter((c) => c[3] < 250 || (c[0] >= 216 && c[1] >= 216 && c[2] >= 216) || (c[0] <= 3 && c[1] <= 3 && c[2] <= 3)).length };
      };
      const lum = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4); };
      const out = { app: [], ext: [], cadre: [], lum: [], zoom: [], marque: [], articles: null, captures: {} };
      for (const [nom, w, h] of FORMATS) {
        const src = photo(w, h, 0); const img = await charger(src); const l0 = lum(src);
        const blobSrc = await new Promise((ok) => src.toBlob(ok, 'image/png'));
        for (const a of ANGLES) {
          const r = { rot: a, bright: 1, contrast: 1, sat: 1, zoom: 1 };
          const cv = await reglee(img, w, h, r);
          out.app.push({ nom, a, ...bord(cv) });
          if (Math.abs(a) === 1.5) out.lum.push({ nom, a, d: Math.round((lum(cv) - l0) * 100) / 100 });
          if (typeof R.zoomCouvrant === 'function') {
            const k = R.zoomCouvrant(r, w, h); const rad = Math.abs(a) * Math.PI / 180; const juste = Math.cos(rad) + Math.sin(rad) * Math.max(w / h, h / w);
            out.zoom.push({ nom, a, k: Math.round(k * 1e5) / 1e5, juste: Math.round(juste * 1e5) / 1e5, ok: k >= juste && k <= juste * 1.01 });
          } else out.zoom.push({ nom, a, k: null });
          // L'extension : `photoReglee` (OffscreenCanvas), JPEG décodé puis mesuré.
          const b = await X.photoReglee(blobSrc, X.reglagesPhotoSurs(r));
          const bm = await createImageBitmap(b); const ce = document.createElement('canvas'); ce.width = bm.width; ce.height = bm.height; ce.getContext('2d').drawImage(bm, 0, 0);
          out.ext.push({ nom, a, ...bord(ce) });
          if (a === 5) {
            const bc = await X.photoReglee(blobSrc, X.reglagesPhotoSurs({ ...r, cadre: true }));
            const bmc = await createImageBitmap(bc); const cc = document.createElement('canvas'); cc.width = bmc.width; cc.height = bmc.height; cc.getContext('2d').drawImage(bmc, 0, 0);
            // L'intérieur du cadre (4 % de chaque côté), rogné de 2 px.
            const m = 0.04, x0 = Math.ceil(w * m) + 2, y0 = Math.ceil(h * m) + 2, iw = Math.floor(w * (1 - 2 * m)) - 4, ih = Math.floor(h * (1 - 2 * m)) - 4;
            const ci = document.createElement('canvas'); ci.width = iw; ci.height = ih; ci.getContext('2d').drawImage(cc, x0, y0, iw, ih, 0, 0, iw, ih);
            out.cadre.push({ nom, a, ...bord(ci) });
          }
          // La marque posée APRÈS le réglage, relue sur le JPEG 0,95 final.
          if (a === 1.5 || a === 5) {
            const id = 1000 + Math.floor(Math.random() * 400000);
            const g = cv.getContext('2d'); const dm = g.getImageData(0, 0, w, h);
            const pose = F.poserMarqueCle(dm.data, w, h, { cle: CLE, id }); g.putImageData(dm, 0, 0);
            const jb = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.95));
            const bj = await createImageBitmap(jb); const cj = document.createElement('canvas'); cj.width = w; cj.height = h; const gj = cj.getContext('2d', { willReadFrequently: true }); gj.drawImage(bj, 0, 0);
            const lu = F.lireMarqueCle(gj.getImageData(0, 0, w, h).data, w, h, CLE);
            out.marque.push({ nom, a, id, pose: !!pose, lu: lu && lu.etat === 'lu' ? Number(lu.id) : null });
          }
          if (a === 1.5) {
            // Capture avant (le dessin d'avant : la photo tournée sans agrandir) / après, côte à côte.
            const av = document.createElement('canvas'); av.width = w; av.height = h; const ga = av.getContext('2d');
            ga.fillStyle = '#fff'; ga.fillRect(0, 0, w, h); ga.translate(w / 2, h / 2); ga.rotate(a * Math.PI / 180); ga.drawImage(img, -w / 2, -h / 2, w, h);
            const s = 0.5, cap = document.createElement('canvas'); cap.width = Math.round(w * s) * 2 + 24; cap.height = Math.round(h * s); const gc = cap.getContext('2d');
            gc.fillStyle = '#3a3a3f'; gc.fillRect(0, 0, cap.width, cap.height); gc.drawImage(av, 0, 0, w * s, h * s); gc.drawImage(cv, Math.round(w * s) + 24, 0, w * s, h * s);
            out.captures[nom] = cap.toDataURL('image/png');
          }
        }
      }
      // I (16 déc., Julien : « la photo est beaucoup plus claire à cause du filigrane ») : la marque SEULE, sur la photo sans
      // réglage, ne change pas la lumière (écart de luminance moyenne < 0,5 niveau) ; PSNR mesuré et dit (plancher 42 dB).
      out.invisible = [];
      for (const [nom, w, h] of FORMATS) {
        const src = photo(w, h, 2); const g = src.getContext('2d', { willReadFrequently: true });
        const d0 = g.getImageData(0, 0, w, h); const d1 = new ImageData(new Uint8ClampedArray(d0.data), w, h);
        F.poserMarqueCle(d1.data, w, h, { cle: CLE, id: 777 + w });
        let se = 0, n = 0, l0 = 0, l1 = 0;
        for (let i = 0; i < d0.data.length; i += 4) {
          l0 += 0.2126 * d0.data[i] + 0.7152 * d0.data[i + 1] + 0.0722 * d0.data[i + 2];
          l1 += 0.2126 * d1.data[i] + 0.7152 * d1.data[i + 1] + 0.0722 * d1.data[i + 2];
          for (let c = 0; c < 3; c++) { const e = d1.data[i + c] - d0.data[i + c]; se += e * e; n++; }
        }
        out.invisible.push({ nom, dLum: Math.round((l1 - l0) / (w * h) * 1000) / 1000, psnr: Math.round(10 * Math.log10(255 * 255 / (se / n)) * 10) / 10 });
      }
      // N (16 déc., Julien : « Retouches à Aucune ») : sans choix posé, le réglage est NEUTRE (« Aucune » : ni lumière, ni
      // contraste, ni rotation, ni zoom) — l'app (`reglagesAOuverture` sans rien de rangé) et l'extension (`reglagesPhotoSurs`
      // sans réglage) ; la photo dessinée = l'original (pixel pour pixel à 1 niveau près ; l'extension : un JPEG de même lumière).
      out.neutre = null;
      if (typeof R.reglagesAOuverture === 'function') {
        const [, w, h] = FORMATS[1];
        const src = photo(w, h, 3); const img = await charger(src); const d0 = src.getContext('2d').getImageData(0, 0, w, h).data;
        const def = R.reglagesAOuverture(null, null).photo; const cv = await reglee(img, w, h, def);
        const d1 = cv.getContext('2d').getImageData(0, 0, w, h).data; let mx = 0;
        for (let i = 0; i < d0.length; i += 4) for (let c = 0; c < 3; c++) mx = Math.max(mx, Math.abs(d1[i + c] - d0[i + c]));
        const ex = X.reglagesPhotoSurs(null);
        const blobSrc = await new Promise((ok) => src.toBlob(ok, 'image/png'));
        const b = await X.photoReglee(blobSrc, ex); const bm = await createImageBitmap(b);
        const ce = document.createElement('canvas'); ce.width = bm.width; ce.height = bm.height; ce.getContext('2d').drawImage(bm, 0, 0);
        out.neutre = { def, neutreApp: R.photoNeutre(def), ecartMax: mx, ext: { rot: ex.rot, bright: ex.bright, contrast: ex.contrast, sat: ex.sat, zoom: ex.zoom, crop: ex.crop, cadre: ex.cadre }, dLumExt: Math.round((lum(ce) - lum(src)) * 1000) / 1000, premiere: R.RETOUCHES_PHOTO && R.RETOUCHES_PHOTO[0] && R.RETOUCHES_PHOTO[0].cle };
      }
      // A : trois articles, trois identifiants, trois jeux de 2 photos — chaque photo relue donne SON identifiant.
      const ids = [101 + Math.floor(Math.random() * 9000), 20000 + Math.floor(Math.random() * 9000), 50000 + Math.floor(Math.random() * 9000)];
      const lus = [];
      for (let k = 0; k < 3; k++) for (let p = 0; p < 2; p++) {
        const [, w, h] = FORMATS[(k + p) % FORMATS.length];
        const img = await charger(photo(w, h, k + p)); const cv = await reglee(img, w, h, { rot: 1.5, bright: 1, contrast: 1, sat: 1, zoom: 1 });
        const g = cv.getContext('2d'); const dm = g.getImageData(0, 0, w, h); F.poserMarqueCle(dm.data, w, h, { cle: CLE, id: ids[k] }); g.putImageData(dm, 0, 0);
        const jb = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.95)); const bj = await createImageBitmap(jb);
        const cj = document.createElement('canvas'); cj.width = w; cj.height = h; const gj = cj.getContext('2d', { willReadFrequently: true }); gj.drawImage(bj, 0, 0);
        const lu = F.lireMarqueCle(gj.getImageData(0, 0, w, h).data, w, h, CLE);
        lus.push({ article: k, attendu: ids[k], lu: lu && lu.etat === 'lu' ? Number(lu.id) : null });
      }
      out.articles = lus;
      // P : chaque RETOUCHE proposée (RETOUCHES_PHOTO) — bord plein, rotation ≤ 1,5°, réglages modérés, noir jamais éclairci,
      // et le filigrane posé APRÈS puis RELU sur le JPEG final.
      out.retouches = null;
      if (Array.isArray(R.RETOUCHES_PHOTO)) {
        out.retouches = [];
        const [, w, h] = FORMATS[0];
        const src = photo(w, h, 1); const g0 = src.getContext('2d'); g0.fillStyle = '#000'; g0.fillRect(w * 0.1, h * 0.1, w * 0.2, h * 0.15);
        const img = await charger(src);
        for (const t of R.RETOUCHES_PHOTO) {
          console.log('banc retouche ' + t.cle);
          const cv = await reglee(img, w, h, t.r); const b = bord(cv);
          // Le noir : la même retouche SANS rotation, sur le carré noir (source 0) ⇒ reste ≤ 2.
          const cn = await reglee(img, w, h, { ...t.r, rot: 0 });
          const dn = cn.getContext('2d').getImageData(Math.round(w * 0.14), Math.round(h * 0.13), Math.round(w * 0.12), Math.round(h * 0.09)).data;
          let noirMax = 0; for (let i = 0; i < dn.length; i += 4) noirMax = Math.max(noirMax, dn[i], dn[i + 1], dn[i + 2]);
          const id = 3000 + Math.floor(Math.random() * 300000);
          const g = cv.getContext('2d'); const dm = g.getImageData(0, 0, w, h); F.poserMarqueCle(dm.data, w, h, { cle: CLE, id }); g.putImageData(dm, 0, 0);
          const jb = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.95)); const bj = await createImageBitmap(jb);
          const cj = document.createElement('canvas'); cj.width = w; cj.height = h; const gj = cj.getContext('2d', { willReadFrequently: true }); gj.drawImage(bj, 0, 0);
          const lu = F.lireMarqueCle(gj.getImageData(0, 0, w, h).data, w, h, CLE);
          out.retouches.push({ cle: t.cle, r: t.r, vides: b.vides, noirMax, id, lu: lu && lu.etat === 'lu' ? Number(lu.id) : null });
        }
      }
      return out;
    }, [ANGLES, FORMATS, CLE]);
    for (const x of res.app) dit(x.vides === 0 && x.coinsVides === 0, `B app ${x.nom} ${x.a}° : aucun pixel vide au bord (0/${x.tot}), coins pleins`, x.vides || x.coinsVides ? { vides: x.vides, coins: x.coins } : '');
    for (const x of res.ext) dit(x.vides === 0 && x.coinsVides === 0, `B extension ${x.nom} ${x.a}° : aucun pixel vide au bord (0/${x.tot}), coins pleins`, x.vides || x.coinsVides ? { vides: x.vides, coins: x.coins } : '');
    for (const x of res.cadre) dit(x.vides === 0, `B5 extension, cadre blanc choisi, ${x.nom} ${x.a}° : l’intérieur du cadre n’a aucun coin vide`, x.vides ? { vides: x.vides, coins: x.coins } : '');
    for (const x of res.lum) dit(Math.abs(x.d) <= 1.5, `L ${x.nom} ${x.a}° : la photo n’est pas éclaircie (écart de luminance moyenne ${x.d})`);
    for (const x of res.zoom) dit(x.k != null && x.ok, `Z ${x.nom} ${x.a}° : agrandie juste assez (${x.k} pour ${x.juste})`, x.k == null ? 'zoomCouvrant absent' : '');
    for (const x of res.marque) dit(x.pose && x.lu === x.id, `M ${x.nom} ${x.a}° : la marque se relit sur le JPEG final (${x.lu} = ${x.id})`);
    dit(Array.isArray(res.retouches) && res.retouches.length >= 3 && res.retouches[0].cle === 'aucune', 'P les retouches proposées existent (« Aucune » d’abord, au moins 3)', res.retouches ? res.retouches.map((x) => x.cle) : 'RETOUCHES_PHOTO absent');
    for (const x of res.retouches || []) {
      const r = x.r; const modere = Math.abs(r.rot) <= 1.5 && Math.abs(r.bright - 1) <= 0.05 + 1e-9 && r.contrast >= 1 && r.contrast <= 1.08 && r.sat >= 0.9 && r.sat <= 1.1 && r.zoom === 1;
      dit(modere, `P « ${x.cle} » : modérée (rotation ≤ 1,5°, lumière ±5 %, contraste 1–1,08, saturation 0,9–1,1)`, r);
      dit(x.vides === 0, `P « ${x.cle} » : aucun bord vide`, x.vides ? { vides: x.vides } : '');
      dit(x.noirMax <= 2, `P « ${x.cle} » : le noir reste noir (max ${x.noirMax})`);
      dit(x.lu === x.id, `P « ${x.cle} » : le filigrane se relit sur la photo finale (${x.lu} = ${x.id})`);
    }
    for (const x of res.invisible || []) dit(Math.abs(x.dLum) < 0.5 && x.psnr >= 42, `I ${x.nom} : la marque seule n’éclaircit pas (écart de luminance ${x.dLum}, PSNR ${x.psnr} dB)`);
    const nt = res.neutre;
    dit(!!nt && nt.neutreApp && nt.ecartMax <= 1, 'N sans choix posé, l’app dessine la photo telle quelle (« Aucune »)', nt ? { def: nt.def, ecartMax: nt.ecartMax } : 'reglagesAOuverture absent');
    dit(!!nt && nt.ext.rot === 0 && nt.ext.bright === 1 && nt.ext.contrast === 1 && nt.ext.sat === 1 && nt.ext.zoom === 1 && nt.ext.crop === 'aucun' && !nt.ext.cadre && Math.abs(nt.dLumExt) < 0.5, 'N sans choix posé, l’extension envoie la photo sans retouche (même lumière)', nt ? { ext: nt.ext, dLum: nt.dLumExt } : '');
    dit(!!nt && nt.premiere === 'aucune', 'N « Aucune » est la première retouche proposée (un toucher)', nt && nt.premiere);
    const ar = res.articles || [];
    dit(ar.length === 6 && ar.every((x) => x.lu === x.attendu) && new Set(ar.map((x) => x.attendu)).size === 3, 'A trois articles : chaque photo relue donne SON identifiant, jamais celui d’un autre', ar);
    for (const [nom, u] of Object.entries(res.captures)) { const f = path.join(SHOTS, `repub-photos-avant-apres-${nom.replace(':', 'x')}.png`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log('    capture : ' + f); }
    dit(!errs.length, 'aucune erreur de page', errs.slice(0, 3));
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ photos réglées : aucun bord vide, marque relue');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
