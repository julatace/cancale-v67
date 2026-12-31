// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'EXTENSION SE CHARGE SANS ERREUR » (30 déc., avant le lancement)
//
//  La VRAIE extension (`--load-extension`, dossier non empaqueté) dans un vrai Chromium. Rien ne sort : `--host-resolver-rules`
//  et `route` (seules les pages vinted.fr INVENTÉES sont servies, les fichiers de l'extension passent).
//    C1 le manifeste se charge : le service worker démarre ;
//    C2 réveillé à froid (CDP `ServiceWorker.stopAllWorkers`), il répond à la fenêtre (`codeVersion`) — la durée est DITE ;
//    C3 aucune erreur dans la console du worker, de la fenêtre (popup.html) ni des scripts de l'extension sur une page vinted.fr ;
//    C4 … même sur une page qui ne déclare pas son encodage (le secours `<script src=inject.js>` de content.js est lu en UTF-8 :
//       sans `charset`, une page en windows-1252 lisait inject.js de travers — « Invalid regular expression », inject.js mort).
//  §6.1 : `BANC_EXT=<dossier>` juge un autre paquet (le code d'avant doit rougir sur C4).
//  Usage : node scripts/bancs/ext-chargement-console.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(require.resolve('playwright', { paths: [__dirname, RACINE] }));
const EXT = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const borne = (p, ms = 15000) => Promise.race([Promise.resolve(p).catch(() => null), att(ms).then(() => null)]);
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) ok++; else ko++; console.log(`${b ? '✅' : '❌'} ${q}${!b && d ? ' — ' + String(d).slice(0, 1500) : ''}`); };
const PAGE = (charset) => `<!doctype html><html lang="fr"><head>${charset ? '<meta charset="utf-8">' : ''}<title>Vinted</title></head><body><div id="__next"><main id="main"><h1>Catalogue</h1><a href="/items/1001-baskets">Baskets</a></main></div></body></html>`;

(async () => {
  const version = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
  console.log(`Extension : ${path.relative(RACINE, EXT) || EXT} · ${version}`);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-chargement-'));
  const ctx = await pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND', '--use-angle=swiftshader', '--disable-gpu', '--disable-dev-shm-usage', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const errs = { worker: [], fenetre: [], page: [], pageSans: [] };
  const deLExt = (s) => /chrome-extension:\/\//.test(String(s || '')); let seau = 'page';
  try {
    ctx.on('weberror', (e) => { const m = String((e.error() && (e.error().stack || e.error().message)) || ''); if (deLExt(m)) errs[seau].push('weberror ' + m.split('\n')[0]); });
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.protocol === 'chrome-extension:') return r.continue();
      if (/(^|\.)vinted\.fr$/.test(u.hostname) && r.request().resourceType() === 'document') return r.fulfill({ status: 200, contentType: u.searchParams.has('sans') ? 'text/html' : 'text/html; charset=utf-8', body: PAGE(!u.searchParams.has('sans')) });
      if (/(^|\.)vinted\.fr$/.test(u.hostname) && u.pathname.startsWith('/api/')) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      return r.abort();
    });
    const sw = ctx.serviceWorkers()[0] || await borne(ctx.waitForEvent('serviceworker', { timeout: 20000 }), 21000);
    dit(!!sw, 'C1 le manifeste se charge : le service worker démarre', 'aucun service worker');
    if (!sw) throw new Error('pas de worker');
    const ecouterWorker = (w) => { try { w.on('console', (m) => { if (m.type() === 'error') errs.worker.push(m.text().slice(0, 300)); }); } catch (_) {} };
    ecouterWorker(sw); ctx.on('serviceworker', ecouterWorker);
    const id = new URL(sw.url()).host;
    const fen = await ctx.newPage();
    fen.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errs.fenetre.push(m.text().slice(0, 300)); });
    fen.on('pageerror', (e) => errs.fenetre.push('pageerror ' + String(e.stack || e.message).split('\n')[0]));
    await borne(fen.goto(`chrome-extension://${id}/popup.html`, { waitUntil: 'load' }), 20000); await att(1500);
    // C2 : le réveil à froid, trois fois (la première compile, les suivantes lisent le cache de code).
    const cdp = await ctx.newCDPSession(fen); await cdp.send('ServiceWorker.enable').catch(() => {});
    const durees = [];
    for (let i = 0; i < 3; i++) {
      await cdp.send('ServiceWorker.stopAllWorkers').catch(() => {}); await att(700);
      const r = await borne(fen.evaluate(() => new Promise((fin) => { const t = performance.now(); chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'codeVersion' }, (x) => fin({ ms: Math.round(performance.now() - t), code: x && x.code })); })), 10000);
      durees.push(r && r.code ? r.ms : null);
    }
    console.log(`   réveil à froid jusqu'à la première réponse : ${durees.map((d) => (d == null ? '—' : d + ' ms')).join(' · ')}`);
    dit(durees.every((d) => d != null && d < 5000), 'C2 réveillé à froid, le worker répond (moins de 5 s, chaque fois)', JSON.stringify(durees));
    for (const [cle, q] of [['page', ''], ['pageSans', '?sans=1']]) {
      seau = cle; const p = await ctx.newPage();
      p.on('console', (m) => { const l = (m.location() || {}).url || ''; if (m.type() === 'error' && !/^Failed to load resource/.test(m.text()) && (deLExt(l) || deLExt(m.text()))) errs[cle].push(m.text().slice(0, 300)); });
      p.on('pageerror', (e) => { errs[cle].push('pageerror ' + String(e.stack || e.message).split('\n')[0]); });
      await borne(p.goto('https://www.vinted.fr/catalog' + q, { waitUntil: 'load' }), 30000); await att(5000);
      const vivant = await borne(p.evaluate(() => !!document.getElementById('vrm-badge')), 5000);
      dit(vivant === true, `C3 ${cle === 'page' ? 'page vinted.fr' : 'page sans encodage déclaré'} : les scripts de l’extension y tournent (logo posé)`);
      await borne(p.close(), 5000);
    }
    dit(!errs.worker.length, 'C3 aucune erreur dans la console du service worker', errs.worker.join(' | '));
    dit(!errs.fenetre.length, 'C3 aucune erreur dans la fenêtre de l’extension (popup.html)', errs.fenetre.join(' | '));
    dit(!errs.page.length, 'C3 aucune erreur de l’extension sur une page vinted.fr', errs.page.join(' | '));
    dit(!errs.pageSans.length, 'C4 … ni sur une page qui ne déclare pas son encodage (inject.js lu en UTF-8)', errs.pageSans.join(' | '));
  } catch (e) { dit(false, 'le banc a levé', e && e.message); }
  finally { await borne(ctx.close(), 10000); try { fs.rmSync(udd, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} chargement et console : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
