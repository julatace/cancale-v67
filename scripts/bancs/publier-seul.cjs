#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  Banc publier-seul (22 déc. soir, décision écrite de Julien « 100 % autonome ») — Réglages → « Publier tout seul » (par
//  compte, ÉTEINT sauf SON toucher ; fermé à 10 €), SA marge (− ×1,5 +), le prix proposé (marge ; estimation « à vérifier »),
//  le brouillon « il reste : la taille », la fin « Publié tout seul » (mise en file UNE fois) et « Annuler » en un toucher.
//  390 px tactile et 1512 px, clair et sombre ; captures dans SHOTS (regardées). Données et file INVENTÉES
//  (outils/en-attente/publier-seul.jsx). Jugé sur des data-* et des nombres ; la source de l'IA n'est jamais nommée.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8974;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-seul');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-seul-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };
function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'publier-seul.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error' })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });
(async () => {
  await construire(); const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [l, h, tact] of [[390, 844, true], [1512, 900, false]]) for (const theme of ['light', 'dark']) {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: tact, isMobile: tact, deviceScaleFactor: tact ? 2 : 1 });
      const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(String(e)));
      // (1er janv. 2027) « Ton choix pour l'état » (27 déc., src/publier/etatChoisiLecture.js) vit dans ces réglages et lit SA ligne
      // `vrm_etat_ia` : servie ici, à sa forme (jamais choisie ⇒ aucune ligne). CETTE ligne et CETTE projection seulement ; toute autre
      // requête vers la base reste refusée et rougit le banc (_garde-reseau.cjs).
      await p.route((u) => u.pathname === '/rest/v1/app_data' && u.searchParams.get('id') === 'eq.vrm_etat_ia' && u.searchParams.get('select') === 'mode:data->>mode,etat:data->>etat',
        (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }) : r.fallback()));
      await p.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`); await p.waitForSelector('[data-banc-pret]');
      await p.waitForSelector('[data-na-seul="publie"]', { timeout: 8000 }).catch(() => {});
      const t = `${l}-${theme}`;
      const e0 = await p.evaluate(() => ({
        pro: document.querySelector('[data-banc-offre="pro"] [data-pubr-seul-groupe]').getAttribute('data-pubr-seul-offre'),
        ext: document.querySelector('[data-banc-offre="extension"] [data-pubr-seul-groupe]').getAttribute('data-pubr-seul-offre'),
        allumes: [...document.querySelectorAll('[data-banc-offre="pro"] [data-pubr-seul]')].map((x) => x.getAttribute('data-pubr-seul') + '=' + x.getAttribute('data-pubr-seul-actif')),
        fermes: document.querySelectorAll('[data-banc-offre="extension"] [data-pubr-seul-ferme]').length, interExt: document.querySelectorAll('[data-banc-offre="extension"] [data-pubr-seul]').length,
        marge: document.querySelector('[data-banc-offre="pro"] [data-pubr-marge]').getAttribute('data-pubr-marge'),
        sources: [...document.querySelectorAll('[data-na-prix-source]')].map((x) => x.getAttribute('data-na-prix-source') + ':' + x.getAttribute('data-na-prix-propose') + ':' + x.getAttribute('data-na-prix-verifier')),
        brouillon: document.querySelector('[data-na-seul="brouillon"]') && document.querySelector('[data-na-seul="brouillon"]').getAttribute('data-na-seul-champ'),
        publie: !!document.querySelector('[data-na-seul="publie"]'), annuler: !!document.querySelector('[data-na-seul-annuler]'), file: Object.keys(window.__file), auto: window.__auto || 0,
        petits: [...document.querySelectorAll('button, [role="switch"]')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5 && !b.closest('.n-pourquoi')).map((b) => (b.getAttribute('aria-label') || b.textContent).trim()).slice(0, 4),
        debord: document.scrollingElement.scrollWidth - innerWidth, cles: (document.body.innerText.match(/\b(na|pubr|ea|fp)\.[a-zA-Z]+(\.[a-zA-Z]+)?\b/g) || []).slice(0, 3),
        moteur: /IA de Chrome|IA en ligne|Gemini|Chrome AI/i.test(document.body.innerText) }));
      dit(e0.pro === 'ok' && e0.ext === 'offre' && e0.fermes === 1 && e0.interExt === 0, `${t} « Publier tout seul » : ouvert à 20 €, FERMÉ à 10 € (aucun interrupteur)`, e0);
      dit(e0.allumes.join(',') === 'vinted:101=1,vinted:202=0', `${t} par compte : seul celui qu’il a allumé l’est`, e0.allumes);
      dit(e0.marge === '1.5' && e0.sources.join(',') === 'marge:45:0,ia:60:1', `${t} marge ×1,5 ⇒ 45 € ; l’estimation ⇒ 60 € « à vérifier »`, e0.sources);
      dit(e0.brouillon === 'taille', `${t} brouillon : UN champ dit (la taille)`, e0.brouillon);
      dit(e0.publie && e0.annuler && e0.file.length === 1 && e0.file[0] === 'vinted:12' && e0.auto === 1, `${t} « Publié tout seul » : mis en file UNE fois, « Annuler » proposé`, e0);
      dit(!e0.petits.length, `${t} cibles ≥ 44 px`, e0.petits);
      dit(e0.debord <= 0 && !e0.cles.length && !err.length && !e0.moteur, `${t} aucun débord, aucune clé brute, aucune erreur, le moteur jamais nommé`, { e0, err });
      await p.screenshot({ path: path.join(SHOTS, `publier-seul-${t}.png`), fullPage: true });
      // SON toucher : la marge monte ; « Annuler » retire la tâche.
      await p.click('[data-banc-offre="pro"] [data-pubr-marge-plus]');
      await p.click('[data-na-seul-annuler]'); await p.waitForSelector('[data-na-seul="annule"]', { timeout: 5000 }).catch(() => {});
      const e1 = await p.evaluate(() => ({ marge: document.querySelector('[data-banc-offre="pro"] [data-pubr-marge]').getAttribute('data-pubr-marge'), prix: document.querySelector('[data-na-prix-source="marge"]').getAttribute('data-na-prix-propose'),
        annule: !!document.querySelector('[data-na-seul="annule"]'), etat: (window.__file['vinted:12'] || {}).etat }));
      dit(e1.marge === '1.6' && e1.prix === '50' && e1.annule && e1.etat === 'annule', `${t} SON toucher : marge ×1,6 ⇒ 50 € ; « Annuler » ⇒ rien ne part`, e1);
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`\n${rouges ? '❌' : '✅'} banc publier-seul : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
