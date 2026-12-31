// BANC — LE BROUILLON « CRÉER UNE NOUVELLE ANNONCE » REVIENT ENTIER, ET ON RECULE (27 déc. 2026, lot vers-ebay)
//   node scripts/bancs/v18-vers-ebay-brouillon.cjs            (SHOTS=<dossier> pour les captures)
//   node scripts/bancs/v18-vers-ebay-brouillon.cjs --ancien   le code d'AVANT (AVANT=<commit>) DOIT rougir
// La VRAIE feuille (`Creer`), 390 × 844 tactile, photos INVENTÉES, vrai rechargement de la page (l'app quittée puis rouverte).
//   Q  4 photos, l'étape 2, l'app rechargée ⇒ brouillon repris, les 4 photos ont des PIXELS ;
//   R  la flèche et chaque barre : 2 → 1 → 2 → 3 → 1, rien de perdu ;
//   I  iPhone : le fichier rangé ne se relit plus (les octets ont disparu) ⇒ dit « perdue », étape 1, jamais un cadre vide ;
//   E  « Recommencer » demande, refuser garde tout, accepter vide tout (photos et champs, même après rechargement) ;
//   M  aucune boucle : 20 s sans un geste ⇒ aucune requête, aucun remontage.
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const ANCIEN = process.argv.includes('--ancien'), AVANT = process.env.AVANT || 'ff9468d990';
const PORT = Number(process.env.BANC_PORT) || 8971;
const DOSSIER = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-v18-brouillon-'));
const SHOTS = process.env.SHOTS || DOSSIER; fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0; const dit = (ok, quoi, d) => { if (!ok) ko++; console.log((ok ? '✅ ' : '❌ ') + quoi + (ok ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
function png(seed, w = 300, h = 380) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3, v = 60 + ((x * seed + y) % 150); raw[i] = v; raw[i + 1] = v; raw[i + 2] = v; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
async function construire() {
  const m = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const avant = {}; if (ANCIEN) for (const f of ['src/enAttente/EnAttente.jsx', 'src/enAttente/FicheGuidee.jsx', 'src/enAttente/brouillonNa.js']) avant[path.join(RACINE, f)] = execFileSync('git', ['show', `${AVANT}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const banc = (f) => () => ({ path: path.join(RACINE, 'outils', 'en-attente', f) });
  const prise = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, banc('app-banc.js')); b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, banc('app-banc.js'));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, banc('compte-bloque-banc.js')); b.onResolve({ filter: /BoutonExtension\.jsx$/ }, banc('bouton-extension-banc.jsx'));
    b.onLoad({ filter: /\.jsx?$/ }, (a) => (avant[a.path] != null ? { contents: avant[a.path], loader: 'jsx', resolveDir: path.dirname(a.path) } : undefined)); } };
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' },
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [prise] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
let requetes = 0;
const servir = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); requetes++;
  if (u.startsWith('/rest/v1/')) { r.writeHead(200, { 'content-type': 'application/json' }); r.end('[]'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.slice(1)); if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const VU = async () => {
  const box = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop(); if (!box) return { ouverte: false };
  const im = [...box.querySelectorAll('[data-na-galerie] img, .ea-tuile img')]; for (const i of im) { i.loading = 'eager'; try { await i.decode(); } catch (_) {} }
  const t = box.querySelector('[data-na-saisie="titre"]'), p = box.querySelector('[data-na-perdues]');
  return { ouverte: true, etape: (box.querySelector('[data-na-etape]') || document.body).getAttribute('data-na-etape'), images: im.length, vides: im.filter((i) => !(i.naturalWidth > 0)).length,
    photos: Number((box.querySelector('[data-ea-photos-total]') || box.querySelector('[data-na-galerie]') || document.body).getAttribute(box.querySelector('[data-ea-photos-total]') ? 'data-ea-photos-total' : 'data-na-galerie')) || 0,
    titre: t ? t.value : null, reprise: !!box.querySelector('[data-na-reprise]'), perdues: p ? Number(p.getAttribute('data-na-perdues')) : 0, dit: p ? p.textContent.trim() : '' };
};
(async () => {
  await construire(); const srv = await servir();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const pg = await ctx.newPage(); pg.setDefaultTimeout(120000); pg.setDefaultNavigationTimeout(120000); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const vu = () => pg.evaluate(VU), att = (ms) => pg.waitForTimeout(ms);
  const ouvrir = async () => { await pg.goto(`http://127.0.0.1:${PORT}/?theme=dark&habitudes=1`); await pg.waitForSelector('[data-nav-plus]', { timeout: 20000 }); await pg.tap('[data-nav-plus]'); await pg.waitForSelector('[data-nv-action="preparer"]'); await att(400);
    await pg.tap('[data-nv-action="preparer"]'); await pg.waitForSelector('[data-ea-creer]'); await att(1500);
    // (30 déc., studiofix) L'annonce commencée n'est plus reprise d'office : elle est PROPOSÉE ; il touche « Reprendre ».
    if (await pg.$('[data-na-offre-reprendre]')) { await pg.tap('[data-na-offre-reprendre]').catch(() => {}); await att(1200); } };
  const tap = async (s) => { const n = await pg.$(s); if (!n) return false; await n.tap({ timeout: 4000 }).catch(() => {}); await att(350); return true; };
  const etape = async (e) => pg.waitForFunction((x) => [...document.querySelectorAll('[data-na-etape]')].some((n) => n.getAttribute('data-na-etape') === x), e, { timeout: 15000 }).then(() => true, () => false);
  const fini = () => pg.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 25000 }).catch(() => {});
  try {
    await ouvrir();
    await pg.setInputFiles('input[data-ea-fichiers]', [1, 2, 3, 4].map((i) => ({ name: `p${i}.png`, mimeType: 'image/png', buffer: png(i) })));
    await pg.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '4'; }, null, { timeout: 20000 }).catch(() => {});
    await tap('[data-na-continuer="photos"]'); await etape('details'); await fini();
    await pg.fill('[data-na-saisie="titre"]', 'Mon titre à moi'); await att(1200);
    await ouvrir(); let e = await vu();
    dit(e.reprise && e.etape === 'details' && e.photos === 4 && !e.vides && e.titre === 'Mon titre à moi', 'Q app rechargée ⇒ étape 2, 4 photos avec leurs pixels, SON titre', e);
    await pg.screenshot({ path: path.join(SHOTS, 'q-repris.png') });
    await tap('[data-na-retour]'); e = await vu(); dit(e.etape === 'photos' && e.photos === 4 && !e.vides, 'R la flèche ramène à l’étape 1, les photos y sont', e);
    await tap('[data-na-aller="details"]'); e = await vu(); dit(e.etape === 'details' && e.titre === 'Mon titre à moi', 'R la barre 2 y retourne, rien de perdu', e);
    await fini(); await tap('[data-na-continuer="details"]'); await etape('prix'); await tap('[data-na-aller="photos"]'); e = await vu(); dit(e.etape === 'photos' && e.photos === 4, 'R depuis l’étape 3, la barre 1 ramène à l’étape 1', e);
    await tap('[data-na-aller="details"]'); await att(500);
    const h = await pg.evaluate(() => { const b = document.querySelector('[data-na-aller="photos"]'); return b ? b.getBoundingClientRect().height : 0; }); dit(h >= 44, 'R la barre se touche (44 px)', h);
    // M. aucune boucle.
    await pg.evaluate(() => { window.__mut = 0; new MutationObserver((l) => { window.__mut += l.length; }).observe(document.body, { subtree: true, childList: true }); }); const r0 = requetes; await att(20000);
    const mu = await pg.evaluate(() => window.__mut); dit(requetes - r0 === 0 && mu < 20, 'M 20 s sans un geste : aucune requête, aucun remontage', { requetes: requetes - r0, mutations: mu });
    // E. Recommencer.
    await tap('[data-na-recommencer]'); const demande = await pg.evaluate(() => window.__confirmations || 0); e = await vu();
    dit(demande === 1 && e.photos === 4, 'E « Recommencer » demande d’abord ; refusé ⇒ tout reste', { demande, e });
    await pg.evaluate(() => { window.__confirmerOui = true; }); await tap('[data-na-recommencer]'); await att(700); e = await vu();
    dit(e.etape === 'photos' && !e.photos, 'E accepté ⇒ étape 1, vide', e);
    await att(500); await ouvrir(); e = await vu(); dit(!e.reprise && e.etape === 'photos' && !e.photos, 'E et rien ne revient au rechargement', e);
    // I. iPhone : les octets rangés ont disparu (un Blob de taille connue, illisible ⇒ ici, vide).
    await pg.setInputFiles('input[data-ea-fichiers]', [{ name: 'p9.png', mimeType: 'image/png', buffer: png(9) }]); await att(2500); await tap('[data-na-continuer="photos"]'); await etape('details'); await fini(); await att(900);
    await pg.evaluate(() => new Promise((ok) => { const r = indexedDB.open('vrm-na-brouillon', 1); r.onsuccess = () => { const db = r.result, m = db.transaction('photos', 'readwrite').objectStore('photos');
      const g = m.getAllKeys(); g.onsuccess = () => { for (const k of g.result) { if (k === 'photos') { const x = m.get(k); x.onsuccess = () => m.put(x.result.map((y) => ({ cle: y.cle, blob: new Blob([]) })), k); } else m.put({ cle: String(k).slice(2), octets: new ArrayBuffer(0), type: 'image/jpeg' }, k); } setTimeout(() => { db.close(); ok(); }, 300); }; }; }));
    await ouvrir(); e = await vu(); dit(e.etape === 'photos' && !e.vides && e.perdues === 1 && e.dit.length > 5, 'I photo définitivement perdue ⇒ dite, étape 1, jamais un cadre vide', e);
    await pg.screenshot({ path: path.join(SHOTS, 'i-perdue.png') });
    dit(!errs.length, 'aucune erreur de page', errs);
  } catch (err) { dit(false, 'le banc va au bout', String(err && err.message)); }
  await nav.close(); srv.close(); if (SHOTS !== DOSSIER) fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(`\n${ko ? '❌' : '✅'} v18-vers-ebay-brouillon : ${ko} rouge(s)${ANCIEN ? ' (code d’avant : attendu rouge)' : ''}`); process.exit(ANCIEN ? (ko ? 0 : 1) : ko ? 1 : 0);
})();
