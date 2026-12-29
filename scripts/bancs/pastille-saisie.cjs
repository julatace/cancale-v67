// ═══════════════════════════════════════════════════════════
//  BANC — LA PASTILLE « ENVOI EN COURS » NE CACHE AUCUNE CASE (28 déc., lot v18-ebay)
//  Dossier du 28 déc. : « la pastille “Envoi en cours” cache des cases du formulaire eBay ». Construit outils/pastille-saisie/banc.jsx
//  (esbuild, hors paquet de prod) : la VRAIE pastille (src/natif/PastilleEtat.jsx) et le VRAI dessin (src/natif/index.js) sur un
//  formulaire INVENTÉ. Mesures géométriques (rectangles), jamais un libellé :
//   S1 défilé jusqu'en bas, la dernière case et le dernier bouton finissent AU-DESSUS de la pastille ;
//   S2 il écrit dans une case placée sous la pastille : la pastille s'efface, la case est visible en entier ;
//   S3 il quitte la case : la pastille revient ; S4 sans pastille, aucune place réservée (rien ne bouge).
//  390 tactile et 1512, clair et sombre (captures : SHOTS). `--prouve` : chaque mutation doit faire rougir le banc.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(RACINE, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8974;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-pastille-saisie');
const DOSSIER = path.join(os.tmpdir(), 'banc-pastille-saisie-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };

const MUTATIONS = {
  'pas-de-place': ['src/natif/v4.css', [["html[data-pastille-flotte] .vrm-main::after { content: '' !important; display: block !important; height: calc(var(--vrm-pastille-h, 52px) + 24px) !important; pointer-events: none; }", '']]],
  'reste-en-saisie': ['src/natif/PastilleEtat.jsx', [["data-pastille-saisie={saisie ? '' : undefined}", '']]],
  'jamais-mesuree': ['src/natif/PastilleEtat.jsx', [["if (h > 0) { root.setAttribute('data-pastille-flotte', '');", "if (false) { root.setAttribute('data-pastille-flotte', '');"]]],
  'jamais-rendue': ['src/natif/PastilleEtat.jsx', [['if (!_pastilles) { root.removeAttribute', 'if (false) { root.removeAttribute']]],
};

function construire(mutation) {
  const plug = { name: 'banc', setup(b) {
    if (!mutation) return;
    const [fichier, paires] = MUTATIONS[mutation];
    const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
    b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.replace(de, vers); }
      return { contents: s, loader: a.path.endsWith('.css') ? 'css' : 'jsx' }; });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'pastille-saisie', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.png': 'file', '.svg': 'file', '.jpg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    nodePaths: [NM], logLevel: 'error', external: ['/brands/*', '/fonts/*', '/*.woff2'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'pastille-saisie', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const VUES = [{ nom: '390-clair', w: 390, h: 844, tactile: true, theme: 'light' }, { nom: '390-sombre', w: 390, h: 844, tactile: true, theme: 'dark' },
  { nom: '1512-clair', w: 1512, h: 900, tactile: false, theme: 'light' }, { nom: '1512-sombre', w: 1512, h: 900, tactile: false, theme: 'dark' }];

async function jouer(nav, v, photos) {
  const ctx = await nav.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1, hasTouch: v.tactile, isMobile: v.tactile });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e)));
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${v.theme}`, { waitUntil: 'load' });
    await page.waitForSelector('[data-banc-pret]'); await page.waitForSelector('.n-v4-pastille'); await page.waitForTimeout(400);
    const geo = () => page.evaluate(() => { const p = document.querySelector('.n-v4-pastille'); const r = p ? p.getBoundingClientRect() : null; const cs = p ? getComputedStyle(p) : null;
      return { pastille: r ? { top: r.top, bottom: r.bottom, h: r.height } : null, visible: !!(cs && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05), flotte: document.documentElement.hasAttribute('data-pastille-flotte') }; });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(250);
    const fin = await page.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { dernier: r('[data-banc-dernier]').bottom, champ: r('[data-banc-champ="11"]').bottom }; });
    const g1 = await geo();
    dit(g1.visible && g1.flotte, `${v.nom} S0 la pastille est là, sa place est réservée`, g1);
    dit(g1.pastille && fin.dernier <= g1.pastille.top - 4 && fin.champ <= g1.pastille.top - 4, `${v.nom} S1 en bas : dernière case et dernier bouton au-dessus de la pastille`, { fin, pastille: g1.pastille });
    if (photos) await page.screenshot({ path: path.join(SHOTS, `${v.nom}-bas.png`) });
    // S2 — une case PLACÉE sous la pastille, puis il la touche (focus) : elle s'efface, la case est entière.
    const sous = await page.evaluate(() => { const p = document.querySelector('.n-v4-pastille').getBoundingClientRect();
      const champs = [...document.querySelectorAll('[data-banc-champ] input, [data-banc-champ] textarea')];
      for (let i = 0; i < champs.length; i++) { const c = champs[i]; const y = window.scrollY + c.getBoundingClientRect().top - (p.top + 4); window.scrollTo(0, Math.max(0, y)); const r = c.getBoundingClientRect(); if (r.top < p.bottom && r.bottom > p.top) return i; }
      return -1; });
    dit(sous >= 0, `${v.nom} S2a une case se trouve sous la pastille (cas du dossier)`, sous);
    if (sous >= 0) {
      await page.evaluate((i) => { const c = [...document.querySelectorAll('[data-banc-champ] input, [data-banc-champ] textarea')][i]; c.focus({ preventScroll: true }); }, sous);
      await page.waitForTimeout(300);
      const g2 = await geo();
      dit(!g2.visible, `${v.nom} S2 il écrit dans la case : la pastille s'efface`, g2);
      if (photos) await page.screenshot({ path: path.join(SHOTS, `${v.nom}-saisie.png`) });
      await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.waitForTimeout(300);
      const g3 = await geo();
      dit(g3.visible, `${v.nom} S3 il quitte la case : la pastille revient`, g3);
    }
    await page.evaluate(() => window.__pastille(false)); await page.waitForTimeout(200);
    const g4 = await geo();
    dit(!g4.flotte && !g4.pastille, `${v.nom} S4 sans pastille : aucune place réservée`, g4);
    dit(!erreurs.length, `${v.nom} aucune erreur de page`, erreurs);
  } catch (e) { dit(false, `${v.nom} parcours interrompu`, String(e && e.message || e).slice(0, 300)); }
  await ctx.close();
}

async function tour(mutation) {
  await construire(mutation);
  const s = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const v of (mutation ? VUES.filter((x) => x.nom === '390-clair' || x.nom === '1512-clair') : VUES)) await jouer(nav, v, !mutation); }
  finally { await nav.close(); s.close(); }
}

(async () => {
  if (PROUVE) {
    let tuees = 0; const noms = Object.keys(MUTATIONS);
    for (const n of noms) { rouges = 0; verts = 0; await tour(n); console.log(`${rouges ? '✅' : '❌'} mutation ${n} ${rouges ? 'tuée' : 'SURVIT'}`); if (rouges) tuees++; }
    console.log(`\n${tuees}/${noms.length} mutations tuées`); fs.rmSync(DOSSIER, { recursive: true, force: true }); process.exit(tuees === noms.length ? 0 : 1);
  }
  await tour(null);
  fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(`\n${rouges ? '❌' : '✅'} pastille-saisie : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SHOTS}`); process.exit(rouges ? 1 : 0);
})();
