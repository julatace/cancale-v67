// BANC — « CRÉER UNE NOUVELLE ANNONCE » PART TOUJOURS VIDE (30 déc. 2026, lot studiofix)
//   node scripts/bancs/v18-creer-nouvelle-vide.cjs            (SHOTS=<dossier> pour les captures ; BANC_LARGEUR=390|1512, défaut : les deux)
//   node scripts/bancs/v18-creer-nouvelle-vide.cjs --ancien   le code d'AVANT (AVANT=<commit>, défaut origin/main) DOIT rougir
// Julien (30 déc., iPhone) : « quand je fais créer une nouvelle annonce, ça me ramène encore sur la dernière fois », « je ne peux pas
// enlever les photos », « je ne peux pas revenir en arrière ». La VRAIE feuille (`Creer` global), photos INVENTÉES, 390 tactile et 1512 souris :
//   N  3 photos, l'étape 2, la croix ; « Créer une nouvelle annonce » ⇒ étape 1, AUCUNE photo, l'annonce commencée PROPOSÉE (une ligne) ;
//   G  la proposition ne s'efface pas seule : la page rechargée, elle est toujours là ;
//   P  « Reprendre » (un toucher, < 100 ms) ⇒ les 3 photos, l'étape 2, la feuille en haut (l'étape et « Recommencer » visibles) ;
//   S  de l'étape 2, « Modifier les photos » ⇒ l'étape 1, et CHAQUE photo se retire (3 → 2 → 1 → 0), chaque toucher < 100 ms ;
//   V  « Nouvelle » ⇒ la proposition part, et le brouillon aussi (rechargée : plus rien) ;
//   A  proposition en attente, il ajoute d'autres photos ⇒ SA nouvelle annonce (2 photos), la proposition part ;
//   R  la flèche « Retour » et la croix répondent ; aucune erreur de page.
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const ANCIEN = process.argv.includes('--ancien'), AVANT = process.env.AVANT || 'origin/main';
const PORT = Number(process.env.BANC_PORT) || 8974;
const LARGEURS = process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 1512];
const DOSSIER = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-creer-vide-'));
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
  const avant = {}; if (ANCIEN) for (const f of ['src/enAttente/EnAttente.jsx', 'src/enAttente/remplissage.css']) avant[path.join(RACINE, f)] = execFileSync('git', ['show', `${AVANT}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const banc = (f) => () => ({ path: path.join(RACINE, 'outils', 'en-attente', f) });
  const prise = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, banc('app-banc.js')); b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, banc('app-banc.js'));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, banc('compte-bloque-banc.js')); b.onResolve({ filter: /BoutonExtension\.jsx$/ }, banc('bouton-extension-banc.jsx'));
    b.onLoad({ filter: /\.(jsx?|css)$/ }, (a) => (avant[a.path] != null ? { contents: avant[a.path], loader: /\.css$/.test(a.path) ? 'css' : 'jsx', resolveDir: path.dirname(a.path) } : undefined)); } };
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' },
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [prise] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/rest/v1/')) { r.writeHead(200, { 'content-type': 'application/json' }); r.end('[]'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.slice(1)); if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const VU = () => {
  const box = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop(); if (!box) return { ouverte: false };
  const o = box.querySelector('[data-na-offre]'), corps = box.closest('.n-feuille-corps') || (box.querySelector('.na-flux') || box).closest('.n-feuille-corps');
  return { ouverte: true, etape: box.getAttribute('data-na-etape-courante'), tuiles: box.querySelectorAll('.ea-tuile').length, galerie: Number((box.querySelector('[data-na-galerie]') || { getAttribute: () => 0 }).getAttribute('data-na-galerie')) || 0,
    offre: o ? Number(o.getAttribute('data-na-offre')) : null, reprise: !!box.querySelector('[data-na-reprise]'), haut: corps ? Math.round(corps.scrollTop) : null,
    etapesVisibles: (() => { const e = box.querySelector('[data-na-etape]'); if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })() };
};
// Un toucher MESURÉ : du clic au premier changement du DOM (dans la même image).
const MESURE = (sel) => new Promise((ok) => { const el = document.querySelector(sel); if (!el) { ok({ absent: true }); return; } const t0 = performance.now(); let fini = false;
  const mo = new MutationObserver(() => { if (fini) return; fini = true; mo.disconnect(); ok({ ms: Math.round(performance.now() - t0) }); }); mo.observe(document.body, { subtree: true, childList: true, attributes: true });
  el.click(); setTimeout(() => { if (!fini) { fini = true; mo.disconnect(); ok({ ms: 9999 }); } }, 2000); });
(async () => {
  await construire(); const srv = await servir();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  for (const W of LARGEURS) {
    console.log(`\n── ${W} ${W < 800 ? 'tactile' : 'souris'}`);
    const ctx = await nav.newContext(W < 800 ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' } : { viewport: { width: 1512, height: 900 }, colorScheme: 'dark' });
    // « Recharger l'app » = un NOUVEL onglet du même contexte (même stockage) : jamais un retour d'historique vers l'ancienne page.
    let pg = null; const errs = [];
    const vu = () => pg.evaluate(VU), att = (ms) => pg.waitForTimeout(ms), mesure = (s) => pg.evaluate(MESURE, s);
    const toucher = async (s) => { const n = pg.locator(s).filter({ visible: true }).first(); if (!(await n.count())) return false; if (W < 800) await n.tap({ timeout: 4000 }).catch(() => {}); else await n.click({ timeout: 4000 }).catch(() => {}); await att(350); return true; };
    const creer = async () => { await toucher('[data-nav-plus]'); await pg.waitForSelector('[data-nv-action="preparer"]'); await att(400); await toucher('[data-nv-action="preparer"]'); await pg.waitForSelector('[data-ea-creer]'); await att(1200); };
    const charger = async () => { if (pg) await pg.close().catch(() => {}); pg = await ctx.newPage(); pg.setDefaultTimeout(60000); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(`http://127.0.0.1:${PORT}/?theme=dark&habitudes=1`); await pg.waitForSelector('[data-nav-plus]', { timeout: 20000 }); };
    const photos = async (l) => { await pg.setInputFiles('input[data-ea-fichiers]', l.map((i) => ({ name: `p${i}.png`, mimeType: 'image/png', buffer: png(i) })));
      await pg.waitForFunction((n) => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === String(n); }, l.length, { timeout: 20000 }).catch(() => {}); };
    const fermer = async () => { await toucher('[data-ea-creer] .n-feuille-croix, .n-feuille-croix'); return pg.waitForFunction(() => ![...document.querySelectorAll('[data-ea-creer]')].some((e) => e.getBoundingClientRect().height > 0), null, { timeout: 6000 }).then(() => true, () => false); };
    try {
      await charger(); await creer(); await photos([1, 2, 3]);
      await toucher('[data-na-continuer="photos"]'); await att(2500);
      await pg.fill('[data-na-saisie="titre"]', 'Baskets inventées').catch(() => {}); await att(900);
      dit(await fermer(), 'R la croix ferme la feuille');
      await creer(); let e = await vu();
      await pg.screenshot({ path: path.join(SHOTS, `studiofix-${ANCIEN ? 'avant' : 'apres'}-${W}-nouvelle.png`) });
      dit(e.etape === 'photos' && !e.tuiles && !e.galerie && e.offre === 3, 'N nouvelle annonce ⇒ étape 1, aucune photo, l’annonce commencée proposée (3 photos)', e);
      await charger(); await creer(); e = await vu(); dit(e.offre === 3 && !e.tuiles, 'G rechargée : la proposition est toujours là, rien n’a été effacé seul', e);
      const t = await mesure('[data-na-offre-reprendre]'); await att(2500); e = await vu();
      dit(!t.absent && t.ms < 100 && e.etape === 'details' && e.galerie === 3 && e.reprise && e.haut === 0 && e.etapesVisibles, 'P « Reprendre » (< 100 ms) ⇒ étape 2, ses 3 photos, la feuille en haut', { t, e });
      await pg.screenshot({ path: path.join(SHOTS, `studiofix-${ANCIEN ? 'avant' : 'apres'}-${W}-repris.png`) });
      const m = await mesure('[data-na-photos-modifier]'); await att(500); e = await vu();
      dit(!m.absent && m.ms < 100 && e.etape === 'photos' && e.tuiles === 3, 'S « Modifier les photos » (< 100 ms) ⇒ étape 1, les 3 photos', { m, e });
      const ms = []; for (let k = 3; k > 0; k--) { const r = await mesure('[data-ea-retirer]'); await att(300); const x = await vu(); ms.push([r.ms, x.tuiles]); }
      dit(ms.every(([t2], i) => t2 < 100) && ms.map((x) => x[1]).join(',') === '2,1,0', 'S chaque photo se retire, chaque toucher < 100 ms', ms);
      await pg.screenshot({ path: path.join(SHOTS, `studiofix-${ANCIEN ? 'avant' : 'apres'}-${W}-retirees.png`) });
      await pg.fill('[data-na-saisie="titre"]', '').catch(() => {});
      await fermer(); await att(400);
      // V. « Nouvelle » : un brouillon d'abord (2 photos), puis la proposition, puis Nouvelle.
      await charger(); await creer(); if (await pg.$('[data-na-offre-nouvelle]')) await toucher('[data-na-offre-nouvelle]'); await photos([4, 5]); await att(900); await fermer();
      await charger(); await creer(); e = await vu(); const avantNouvelle = e.offre;
      const n = await mesure('[data-na-offre-nouvelle]'); await att(600); e = await vu();
      dit(avantNouvelle === 2 && !n.absent && n.ms < 100 && e.offre === null && !e.tuiles, '« Nouvelle » (< 100 ms) ⇒ la proposition part, la feuille reste vide', { avantNouvelle, n, e });
      await att(600); await charger(); await creer(); e = await vu(); dit(e.offre === null && !e.tuiles, 'V et le brouillon est effacé (rechargée : rien)', e);
      // A. proposition en attente, il ajoute d'autres photos.
      await photos([6]); await att(900); await fermer(); await creer(); e = await vu(); const o1 = e.offre;
      await photos([7, 8]); await att(900); e = await vu();
      dit(o1 === 1 && e.offre === null && e.tuiles === 2, 'A d’autres photos ajoutées ⇒ SA nouvelle annonce, la proposition part', { o1, e });
      const r = await mesure('[data-ea-creer] .n-feuille-croix, .n-feuille-croix'); dit(!r.absent && r.ms < 100, 'R la croix répond en moins de 100 ms', r);
      await pg.screenshot({ path: path.join(SHOTS, `studiofix-${ANCIEN ? 'avant' : 'apres'}-${W}-fin.png`) });
      dit(!errs.length, 'aucune erreur de page', errs);
    } catch (err) { dit(false, 'le banc va au bout', String(err && err.message)); }
    await ctx.close();
  }
  await nav.close(); srv.close(); if (SHOTS !== DOSSIER) fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(`\n${ko ? '❌' : '✅'} v18-creer-nouvelle-vide : ${ko} rouge(s)${ANCIEN ? ' (code d’avant : attendu rouge)' : ''}`); process.exit(ANCIEN ? (ko ? 0 : 1) : ko ? 1 : 0);
})();
