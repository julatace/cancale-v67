'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8961;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-nouvel-article');
const DOSSIER = path.join(os.tmpdir(), 'banc-nouvel-article-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

// Un PNG INVENTÉ : un fond clair, un objet gris foncé au centre (la couleur que la règle doit lire : « Gris »).
function png(seed, w = 360, h = 450) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w * 0.34), dy = (y - h / 2) / (h * 0.22); const dans = dx * dx + dy * dy < 1;
    const v = dans ? 96 + 14 * Math.sin((x + seed * 7) / 9) : 238 - (y / h) * 18; const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v; raw[i + 1] = v; raw[i + 2] = dans ? v + 4 : v - 2; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });

// `avant` : la feuille d'origin/main (le code d'avant), pour prouver que le banc rougit.
function construire(avant) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const ancien = avant ? execFileSync('git', ['show', 'origin/main:src/enAttente/EnAttente.jsx'], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 }) : null;
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (ancien) b.onLoad({ filter: /src[\\/]enAttente[\\/]EnAttente\.jsx$/ }, () => ({ contents: ancien, loader: 'jsx', resolveDir: path.join(RACINE, 'src', 'enAttente') }));
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/v1/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ══ La CROIX de « Créer une annonce » (26 déc.) : touchée au téléphone, photos en cours, après le menu, sous la barre d'état.
(async () => {
  await construire(false); const s = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const big = png(3, 3024, 4032);
  const SEL = '[data-ea-creer] .n-feuille-croix, [data-ea-creer].n-feuille .n-feuille-croix';
  for (const cas of ['sans photo', 'photos prêtes', 'photos en cours', 'détails (robot)']) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark', userAgent: UA_IPHONE });
    const page = await ctx.newPage(); const err = []; page.on('pageerror', (e) => err.push(String(e.message)));
    await page.goto(`http://127.0.0.1:${PORT}/?theme=dark&habitudes=1`); await page.waitForSelector('[data-nav-plus]');
    await page.tap('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]'); await page.waitForTimeout(350); await page.tap('[data-nv-action="preparer"]');
    await page.waitForSelector('[data-ea-creer][data-ea-global="1"]'); await page.waitForTimeout(450);
    const f = (i) => ({ name: `g${i}.png`, mimeType: 'image/png', buffer: big });
    if (cas === 'photos en cours') { await page.setInputFiles('input[data-ea-fichiers]', [f(1), f(2), f(3), f(4)]); await page.waitForSelector('.ea-tuile'); await page.waitForTimeout(60);
      const a = await page.evaluate(() => ({ attente: document.querySelectorAll('.ea-tuile-attente').length, op: [...document.querySelectorAll('.ea-tuile[data-etat="file"] .ea-tuile-avant')].map((x) => getComputedStyle(x).opacity) }));
      dit(a.attente > 0 && a.op.every((o) => Number(o) >= 0.7), 'chaque photo en attente se voit et tourne', a);
      await page.screenshot({ path: path.join(SHOTS, 'photos-en-cours.png') }); }
    if (cas === 'photos prêtes' || /robot/.test(cas)) { await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2)]); await page.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '2'; }, null, { timeout: 12000 }); }
    if (/robot/.test(cas)) { await page.tap('[data-na-continuer]'); await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOTS, 'details.png') }); }
    const vu = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-ea-creer]')].map((d) => (d.closest('[role="dialog"]') || d).querySelector('.n-feuille-croix')).find(Boolean); if (!c) return null; const b = c.getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, dessus: c.contains(e) ? 'croix' : (e && (e.className + '|' + e.tagName)) }; });
    dit(vu && vu.dessus === 'croix' && vu.w >= 43.5 && vu.h >= 43.5, `${cas} : rien ne couvre la croix, 44 px`, vu);
    const t0 = Date.now(); if (vu) await page.touchscreen.tap(vu.x, vu.y);
    const parti = await page.waitForFunction(() => ![...document.querySelectorAll('[data-ea-creer]')].some((e) => e.getBoundingClientRect().height > 0), null, { timeout: 6000 }).then(() => true).catch(() => false);
    dit(parti, `${cas} : la croix ferme`, { ms: Date.now() - t0 }); console.log(`     fermée en ${Date.now() - t0} ms`);
    dit(!err.length, `${cas} : aucune erreur de page`, err); await ctx.close();
  }
  await nav.close(); s.close(); console.log(`\n${rouges ? '❌' : '✅'} creer-annonce-croix : ${verts} verts, ${rouges} rouge(s) · ${SHOTS}`); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
