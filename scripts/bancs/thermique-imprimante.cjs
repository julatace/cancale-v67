// ⚠️⚠️ BANC — IMPRIMANTE THERMIQUE : RÉGLÉE UNE FOIS, PAGE TEST, 203 / 300 DPI, LE VRAI PAPIER (9 déc.)
//
// Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes thermiques, regarde comment
// font les autres ». Ce banc EXÉCUTE le vrai code (src/impression/*.js, et `poserBordereau` + `pagesEnPng`
// extraits d'App.jsx) et juge ce qui SORT, jamais un libellé :
//   A. le réglage : un réglage NEUF part à 203 dpi, un réglage déjà posé sans dpi garde `null` (le comportement
//      d'avant), 203/300 relus ; la plus fine barre = 2 points de la tête (0,25 / 0,17 mm) ;
//   B. les papiers : « 4 × 6 pouces » = 101,6 × 152,4 mm EXACTS, « DHL 103 × 199 » ;
//   C. la pastille dit le VRAI papier dans les 5 langues (Dymo 4XL, 62 mm, 4×6 in, DHL…), plus jamais « 10×15 »
//      pour un autre rouleau ;
//   D. la page test (rendue par pdf.js à 10 px/mm) : la page a la taille du papier, la règle mesure 10 cm (5 cm si
//      le papier est trop petit) à ± 0,5 mm (l’épaisseur des traits), ses graduations tous les mm, un repère noir à 2 mm de CHACUN des
//      4 bords, aucune donnée réelle (aucun chiffre de 5 caractères, aucun « @ ») ;
//   E. le « noir pur » est rendu au dpi EXACT de la tête (l'image de la page fait ⌈W × dpi / 72⌉ pixels) et le
//      contrôle des barres trop fines suit ce dpi (une barre de ~0,21 mm : « trop fine » à 203, pas à 300) ;
//   F. « Envoyer à l'app de mon imprimante » : une image PNG par page, au dpi choisi, noir ou blanc pur.
// `BANC_MUTATION=dpiFige|moduleFige|sansDhl|pastilleFigee|regleCourte|sansBords|pngGris` : la règle réaffaiblie,
// le banc doit virer au rouge (§6.1). `CAPTURES=dossier` : la page test rendue (PNG) pour la regarder.
require('./_garde-reseau.cjs');
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), url = require('url');
const CI = require('./_code-impression.cjs');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const PLc = require(path.join(NM, 'pdf-lib', 'cjs', 'index.js'));
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const MUT = process.env.BANC_MUTATION || '';
const CAPT = process.env.CAPTURES || '';
const PORT = Number(process.env.BANC_PORT) || 8797;
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const MM = 72 / 25.4;

// Les sources, mutées s'il le faut, posées dans un dossier temporaire (les imports ESM relatifs restent justes).
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vrm-thimp-'));
const SRC = path.join(RACINE, 'src');
const copier = (rel, muter) => { const p = path.join(SRC, rel); if (!fs.existsSync(p)) return null; let s = fs.readFileSync(p, 'utf8'); if (muter) s = muter(s); const d = path.join(TMP, 'src', rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, s); return d; };
const muter = (s, a, b) => { if (!s.includes(a)) { dit(false, `mutation « ${MUT} » applicable`, 'motif absent'); return s; } return s.split(a).join(b); };
const mThermique = (s) => {
  if (MUT === 'dpiFige') s = muter(s, 'export const dpiRendu = (dpi) => (DPIS.includes(dpi) ? dpi : 300);', 'export const dpiRendu = (dpi) => 300;');
  if (MUT === 'moduleFige') s = muter(s, 'export const moduleMinMm = (dpi) => (DPIS.includes(dpi) ? Math.round((2 * 2540) / dpi) / 100 : MODULE_MIN_MM);', 'export const moduleMinMm = (dpi) => MODULE_MIN_MM;');
  if (MUT === 'sansDhl') s = muter(s, "  { id: 'dhl', w: 103, h: 199, marge: 2.5, nom: 'DHL 103 × 199', aide: '103 × 199 mm' },\n", '');
  return s;
};
const mPageTest = (s) => {
  if (MUT === 'regleCourte') s = muter(s, '  const R = regle * MM;', '  const R = regle * MM * 0.96;');
  if (MUT === 'sansBords') s = muter(s, '  page.drawRectangle({ x: W / 2 - L / 2, y: b, width: L, height: e, color: noir });', '');
  return s;
};
const mNomFormat = (s) => (MUT === 'pastilleFigee' ? muter(s, "tr('impr.format.thermique', { papier: papierCourtChoisi(reg) })", "tr('impr.format.thermique', { papier: '10×15' })") : s);
// i18n entier copié (les langues sont chargées à la demande, par chemin relatif).
const copierDossier = (rel) => { const a = path.join(SRC, rel); for (const e of fs.readdirSync(a, { withFileTypes: true })) { const r = path.join(rel, e.name); if (e.isDirectory()) copierDossier(r); else if (/\.js$/.test(e.name)) copier(r); } };
copierDossier('i18n');
const T = copier('impression/thermique.js', mThermique);
const PT = copier('impression/pageTest.js', mPageTest);
const NF = copier('impression/nomFormat.js', mNomFormat);
if (!T) { dit(false, 'src/impression/thermique.js présent'); process.exit(1); }

(async () => {
  console.log('── A. Le réglage : finesse de la tête');
  const th = await import(url.pathToFileURL(T).href);
  const r0 = th.reglageImpression(null), rAvant = th.reglageImpression({ format: 'dymo4xl', encre: 'noir' });
  dit(r0.dpi === 203, 'réglage NEUF : 203 dpi par défaut', String(r0.dpi));
  dit(rAvant.dpi === null, 'réglage déjà posé sans dpi : inchangé (null = comme avant)', String(rAvant.dpi));
  dit(th.reglageImpression({ dpi: 300 }).dpi === 300 && th.reglageImpression({ dpi: '203' }).dpi === 203 && th.reglageImpression({ dpi: 600 }).dpi === null, '203 / 300 relus, une valeur étrange ⇒ null');
  const mm203 = typeof th.moduleMinMm === 'function' ? th.moduleMinMm(203) : null, mm300 = typeof th.moduleMinMm === 'function' ? th.moduleMinMm(300) : null;
  dit(mm203 === 0.25 && mm300 === 0.17, 'plus fine barre = 2 points de la tête : 0,25 mm à 203, 0,17 mm à 300', `${mm203} / ${mm300}`);
  dit(typeof th.codeAssezGros === 'function' && th.codeAssezGros(0.2, 300) && !th.codeAssezGros(0.2, 203) && !th.codeAssezGros(0.2, null), 'une barre de 0,20 mm : lisible à 300, trop fine à 203 et sans dpi (avant)');
  dit(typeof th.dpiRendu === 'function' && th.dpiRendu(203) === 203 && th.dpiRendu(300) === 300 && th.dpiRendu(null) === 300, 'rendu du noir pur : 203 / 300 exacts, 300 sans dpi (avant)');

  console.log('── B. Les papiers ajoutés');
  const f46 = (th.FORMATS_THERMIQUES || []).find((f) => f.id === '4x6'), fdhl = (th.FORMATS_THERMIQUES || []).find((f) => f.id === 'dhl');
  dit(!!f46 && f46.w === 101.6 && f46.h === 152.4, '« 4 × 6 pouces » = 101,6 × 152,4 mm exacts', f46 ? `${f46.w}×${f46.h}` : 'absent');
  dit(!!fdhl && fdhl.w === 103 && fdhl.h === 199, '« DHL 103 × 199 »', fdhl ? `${fdhl.w}×${fdhl.h}` : 'absent');
  const p46 = th.papierThermique({ format: '4x6' });
  dit(p46.id === '4x6' && Math.abs(p46.w * MM - 288) < 0.01 && Math.abs(p46.h * MM - 432) < 0.01, 'la page 4 × 6 fait 288 × 432 pt (6 pouces exacts)', `${(p46.w * MM).toFixed(2)} × ${(p46.h * MM).toFixed(2)}`);

  console.log('── C. La pastille dit le vrai papier (5 langues)');
  const i18n = await import(url.pathToFileURL(path.join(TMP, 'src', 'i18n', 'index.js')).href);
  globalThis.localStorage = { _s: {}, getItem(k) { return k in this._s ? this._s[k] : null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } };
  const nf = NF ? await import(url.pathToFileURL(NF).href) : null;
  dit(!!nf, 'src/impression/nomFormat.js présent');
  const ATT = { dymo4xl: 'Dymo 4XL', ql62: '62 mm', '4x6': '4×6 in', dhl: 'DHL 103×199', '10x15': '10×15' };
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    try { await i18n.appliquerLangue(l); } catch (_) {}
    if (l === 'fr') { try { i18n.ajouterSourceApp((await import(url.pathToFileURL(path.join(TMP, 'src', 'i18n', 'langues', 'fr.js')).href)).default); } catch (_) {} }
    for (const [id, attendu] of Object.entries(ATT)) {
      globalThis.localStorage.setItem('vrm_impression', JSON.stringify({ format: id }));
      const v = nf ? nf.nomFormatImpression('thermique') : '';
      dit(v.includes(attendu) && !v.includes('{papier}') && !/^impr\./.test(v) && (id === '10x15' || !v.includes('10×15')), `${l} · ${id} ⇒ « ${v} »`);
    }
    globalThis.localStorage.setItem('vrm_impression', JSON.stringify({ format: 'autre', l: 80, h: 120 }));
    const va = nf ? nf.nomFormatImpression('thermique') : '';
    dit(va.includes('80×120 mm'), `${l} · autre 80 × 120 ⇒ « ${va} »`);
    dit(nf && nf.nomFormatImpression('normale') && !/^impr\./.test(nf.nomFormatImpression('normale')), `${l} · A4 inchangée ⇒ « ${nf ? nf.nomFormatImpression('normale') : ''} »`);
  }
  try { await i18n.appliquerLangue('fr'); } catch (_) {}

  // ── Le navigateur : pdf.js + le vrai code d'impression ─────────────────────
  let regles = CI.regles(), imp = CI.impression(APP);
  if (MUT && T) regles = regles.replace(CI.sansExport(fs.readFileSync(path.join(SRC, 'impression', 'thermique.js'), 'utf8')), CI.sansExport(fs.readFileSync(T, 'utf8')));
  const DEBUT = '// ── LE TAMPON DU BORDEREAU', FIN = '// ── IMPRIMANTE NORMALE OU THERMIQUE';
  const tampon = APP.slice(APP.indexOf(DEBUT), APP.indexOf(FIN));
  const blocPng = (/const pagesEnPng = async [\s\S]*?\n\};\n/.exec(APP) || [''])[0];
  const png = MUT === 'pngGris' ? blocPng.replace('seuillerNoir(im.data, seuil); ', '') : blocPng;
  const pageTestSrc = PT ? CI.sansExport(fs.readFileSync(PT, 'utf8')).replace(/^import [^\n]*\n/gm, '') : '';
  const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
${regles}\n${tampon}\n${imp || ''}\n${png}\n${pageTestSrc}
window.__vrm = { poserBordereau: typeof poserBordereau === 'function' ? poserBordereau : null, fabriquerBordereau, store: (v) => { __store = v; },
  pagesEnPng: typeof pagesEnPng === 'function' ? pagesEnPng : null, fabriquerPageTest: typeof fabriquerPageTest === 'function' ? fabriquerPageTest : null };`;
  // pdf.js : la version de l'app (3.11.174, celle de chargerPdfjs), copie locale (BANC_PDFJS_DIR, sinon téléchargée une fois
  // du registre npm, comme le banc imprimante) ; à défaut, la version du dépôt (4.x, module).
  let PDFJS = null;
  const v3 = (() => { try { if (process.env.BANC_PDFJS_DIR && fs.existsSync(path.join(process.env.BANC_PDFJS_DIR, 'pdf.min.js'))) return process.env.BANC_PDFJS_DIR;
    const base = path.join(require('os').tmpdir(), 'vrm-banc-pdfjs-3.11.174'), build = path.join(base, 'package', 'build');
    if (!fs.existsSync(path.join(build, 'pdf.min.js'))) { fs.mkdirSync(base, { recursive: true }); const tgz = path.join(base, 'pdfjs.tgz');
      require('child_process').execFileSync('curl', ['-sSL', '-m', '180', '-o', tgz, 'https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-3.11.174.tgz']); require('child_process').execFileSync('tar', ['-xzf', tgz, '-C', base]); }
    return fs.existsSync(path.join(build, 'pdf.min.js')) ? build : null; } catch (_) { return null; } })();
  PDFJS = v3 ? { dir: v3, module: false } : { dir: path.join(NM, 'pdfjs-dist', 'build'), module: true };
  console.log(`ℹ︎  pdf.js ${PDFJS.module ? '4.x du dépôt (module)' : '3.11.174 (celle de l\'app)'}`);
  const srv = http.createServer((q, r) => {
    const f = q.url.split('?')[0]; let p = '';
    if (f.startsWith('/pdfjs/')) p = path.join(PDFJS.dir, path.basename(f));
    else if (f === '/pdf-lib.js') p = path.join(NM, 'pdf-lib', 'dist', 'pdf-lib.min.js');
    else if (f === '/qrcode.js') p = path.join(NM, 'qrcode-generator', 'dist', 'qrcode.js');
    if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><body></body></html>'); }
    if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise((ok2) => srv.listen(PORT, ok2));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const page = await nav.newPage();
    page.on('pageerror', (e) => console.log('   (erreur de page) ' + String(e.message || e).slice(0, 200)));
    await page.goto(`http://127.0.0.1:${PORT}/`);
    if (PDFJS.module) { await page.addScriptTag({ type: 'module', content: "import * as p from '/pdfjs/pdf.min.mjs'; p.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; window.pdfjsLib = p;" }); await page.waitForFunction(() => !!window.pdfjsLib); }
    else { await page.addScriptTag({ url: '/pdfjs/pdf.min.js' }); await page.evaluate(() => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.js'; }); }
    for (const s of ['/pdf-lib.js', '/qrcode.js']) await page.addScriptTag({ url: s });
    await page.addScriptTag({ content: SCRIPT });
    await page.evaluate(() => {
      const oct = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      const b64 = (o) => { let s = ''; for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000)); return btoa(s); };
      // Une page rendue à `dpmm` px/mm : la matrice noir/blanc.
      window.__rendre = async (octets, dpmm) => {
        const d = await pdfjsLib.getDocument({ data: octets, isEvalSupported: false }).promise;
        const pg = await d.getPage(1), v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: dpmm * 25.4 / 72 });
        const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
        const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: x, viewport: v }).promise;
        const px = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, n = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) n[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) < 128 ? 1 : 0;
        const textes = (await pg.getTextContent()).items.map((it) => it.str).join(' ');
        await d.destroy();
        return { W, H, n: Array.from(n), ptW: v1.width, ptH: v1.height, textes, png: c.toDataURL('image/png') };
      };
      window.__pageTest = async (reg) => {
        const r = await __vrm.fabriquerPageTest(window.PDFLib, reg, { titre: 'VRM · page test', regle: 'Cette règle mesure 10 cm', bords: 'Les 4 traits des bords doivent sortir.', barres: 'Barres de 2 points : nettes ?' });
        const rendu = await window.__rendre(r.octets, 10);
        return { ...rendu, regleMm: r.regleMm, sens: r.sens, dpi: r.dpi };
      };
      window.__poser = async (reg, mise) => {
        const PL = window.PDFLib, src = await PL.PDFDocument.load(await __vrm.fabriquerBordereau(PL, window.qrcode, mise || '10x15', {})), out = await PL.PDFDocument.create();
        __vrm.store({ vrm_impression: reg });
        const r0 = await __vrm.poserBordereau(PL, out, src, { numero: 'B125', title: 'Veste en jean bleue', pos: null, thermique: true, impression: { reg, taille: 'M' } });
        return { details: r0.details || [], b64: b64(await out.save()) };
      };
      window.__png = async (b64s, dpi) => {
        const pages = await __vrm.pagesEnPng(oct(b64s), { dpi });
        const out = [];
        for (const p of pages) {
          const bmp = await createImageBitmap(new Blob([p.octets], { type: 'image/png' }));
          const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height).data; let gris = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) gris++;
          out.push({ w: p.w, h: p.h, bw: bmp.width, bh: bmp.height, gris, sig: String.fromCharCode(...p.octets.slice(1, 4)) });
        }
        return out;
      };
    });

    console.log('── D. La page test, rendue et MESURÉE (10 px/mm)');
    if (!(await page.evaluate(() => !!(window.__vrm && window.__vrm.fabriquerPageTest)))) dit(false, 'fabriquerPageTest exécutable', 'absent');
    else for (const reg of [{ format: '10x15' }, { format: '4x6', dpi: 300 }, { format: 'dymo4xl' }, { format: 'dhl' }, { format: 'ql62' }, { format: '10x10' }, { format: 'autre', l: 80, h: 120 }]) {
      const r = await page.evaluate((g) => window.__pageTest(g), reg);
      const p = await import(url.pathToFileURL(T).href).then((m) => m.papierThermique(reg));
      const hAtt = p.continu ? 150 : p.h;
      const dixCm = p.w - 20 >= 100 || hAtt - 34 - 12 >= 100;   // 10 cm dès qu’elle tient (couchée, ou debout sous le texte)
      dit(Math.abs(r.ptW - p.w * MM) < 0.05 && Math.abs(r.ptH - hAtt * MM) < 0.05, `${reg.format} : page ${(r.ptW / MM).toFixed(1)} × ${(r.ptH / MM).toFixed(1)} mm = le papier`);
      const n = r.n, W = r.W, H = r.H, at = (x, y) => n[y * W + x];
      // La règle : la plus longue suite noire (ligne ou colonne) au milieu de la page.
      let best = 0, bestPos = null;
      if (r.sens === 'h') { for (let y = Math.floor(H * 0.2); y < H * 0.8; y++) { let run = 0; for (let x = 0; x < W; x++) { if (at(x, y)) { run++; if (run > best) { best = run; bestPos = y; } } else run = 0; } } }
      else { for (let x = Math.floor(W * 0.2); x < W * 0.8; x++) { let run = 0; for (let y = 0; y < H; y++) { if (at(x, y)) { run++; if (run > best) { best = run; bestPos = x; } } else run = 0; } } }
      const attendu = r.regleMm * 10;
      dit(Math.abs(best - attendu) <= 5 && r.regleMm === (dixCm ? 100 : 50), `${reg.format} : la règle mesure ${(best / 10).toFixed(1)} mm (attendu ${r.regleMm} mm, ± 0,5 mm : l’épaisseur des traits d’extrémité)`);
      // Les graduations : des traits perpendiculaires tous les mm (≥ regleMm traits distincts).
      let traits = 0;
      if (bestPos != null) {
        if (r.sens === 'h') { const y = bestPos + 12; let prev = 0; for (let x = 0; x < W; x++) { const v = at(x, Math.min(H - 1, y)) || at(x, Math.max(0, bestPos - 12)); if (v && !prev) traits++; prev = v; } }
        else { const x = bestPos + 12; let prev = 0; for (let y = 0; y < H; y++) { const v = at(Math.min(W - 1, x), y) || at(Math.max(0, bestPos - 12), y); if (v && !prev) traits++; prev = v; } }
      }
      dit(traits >= r.regleMm + 1, `${reg.format} : graduée au millimètre (${traits} traits pour ${r.regleMm} mm)`);
      // Les 4 repères : de l'encre entre 1,5 et 3,5 mm de chaque bord, au milieu du côté.
      const bande = (x0, x1, y0, y1) => { let k = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) k += at(x, y); return k; };
      const mx = Math.floor(W / 2), my = Math.floor(H / 2);
      const bords = { haut: bande(mx - 40, mx + 40, 15, 35), bas: bande(mx - 40, mx + 40, H - 35, H - 15), gauche: bande(15, 35, my - 40, my + 40), droite: bande(W - 35, W - 15, my - 40, my + 40) };
      dit(Object.values(bords).every((k) => k > 100), `${reg.format} : un repère à 2 mm de chacun des 4 bords`, JSON.stringify(bords));
      dit(!/\d{5}|@/.test(r.textes), `${reg.format} : aucune donnée réelle (ni code postal, ni adresse e-mail)`);
      if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); fs.writeFileSync(path.join(CAPT, `page-test-${reg.format}.png`), Buffer.from(r.png.split(',')[1], 'base64')); }
    }

    console.log('── E. Le noir pur rendu au dpi exact, les barres fines jugées à ce dpi');
    if (!(await page.evaluate(() => !!(window.__vrm && window.__vrm.poserBordereau)))) dit(false, 'poserBordereau exécutable');
    else {
      const regs = { 203: { format: '10x15', encre: 'noir', dpi: 203 }, 300: { format: '10x15', encre: 'noir', dpi: 300 }, avant: { format: '10x15', encre: 'noir', dpi: null } };
      const res = {};
      for (const [k, reg] of Object.entries(regs)) res[k] = await page.evaluate((g) => window.__poser(g, '10x15'), reg);
      for (const [k, dpiAtt] of [['203', 203], ['300', 300], ['avant', 300]]) {
        const d0 = res[k].details[0] || {};
        const attW = Math.ceil((d0.W / 72) * dpiAtt);
        dit(d0.noir && d0.rendu && Math.abs(d0.rendu.w - attW) <= 1, `dpi ${k} : l'image noir pur fait ${d0.rendu ? d0.rendu.w : '—'} px de large (⌈${(d0.W / MM).toFixed(1)} mm × ${dpiAtt} / 25,4⌉ = ${attW})`);
      }
      // Une barre d'environ 0,21 mm : l'étiquette réduite (papier « autre ») jusqu'à ce que sa plus fine barre y tombe.
      const m0 = (res['300'].details[0] || {}).moduleMm;
      if (!(m0 > 0)) dit(false, 'la plus fine barre est mesurée', String(m0));
      else {
        const k = 0.21 / m0, l = Math.max(30, Math.round(100 * k)), h = Math.max(45, Math.round(150 * k));
        const a = await page.evaluate((g) => window.__poser(g, '10x15'), { format: 'autre', l, h, encre: 'noir', dpi: 203 });
        const b = await page.evaluate((g) => window.__poser(g, '10x15'), { format: 'autre', l, h, encre: 'noir', dpi: 300 });
        const da = a.details[0] || {}, db = b.details[0] || {};
        const entre = da.moduleMm != null && da.moduleMm < 0.25 && da.moduleMm >= 0.17;
        dit(entre, `papier ${l} × ${h} mm : plus fine barre ${da.moduleMm != null ? da.moduleMm.toFixed(3) : '—'} mm (entre 0,17 et 0,25)`);
        dit(entre && da.fins > 0 && db.fins === 0, 'cette barre est « trop fine » à 203 dpi, lisible à 300 dpi', `203 : ${da.fins} · 300 : ${db.fins}`);
      }

      console.log('── F. Les images pour l\'app de l\'imprimante');
      if (!(await page.evaluate(() => !!(window.__vrm && window.__vrm.pagesEnPng)))) dit(false, 'pagesEnPng exécutable', 'absent');
      else for (const dpi of [203, 300]) {
        const im = await page.evaluate(([b, d]) => window.__png(b, d), [res['203'].b64, dpi]);
        const d0 = res['203'].details[0] || {};
        const attW = Math.ceil((d0.W / 72) * dpi), attH = Math.ceil((d0.H / 72) * dpi);
        dit(im.length >= 1 && im[0].sig === 'PNG', `${dpi} dpi : ${im.length} image(s) PNG`);
        dit(im.length >= 1 && Math.abs(im[0].bw - attW) <= 1 && Math.abs(im[0].bh - attH) <= 1, `${dpi} dpi : ${im[0] ? im[0].bw + ' × ' + im[0].bh : '—'} px = la page à ${dpi} dpi (${attW} × ${attH})`);
        dit(im.length >= 1 && im.every((x) => x.gris === 0), `${dpi} dpi : noir ou blanc pur, aucun gris`, im.map((x) => x.gris).join(','));
      }
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} thermique-imprimante : ${ok} verts, ${ko} rouges${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
