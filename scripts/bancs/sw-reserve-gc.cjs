// Banc : UNE RÉPONSE DE LA RÉSERVE DU SERVICE WORKER SURVIT À SON RAMASSE-MIETTES (29 nov., banc offres-objectif).
//
// Le défaut (récit : docs/passation/2026-11-29-banc-offres-objectif.md) : `public/sw.js` rendait à `respondWith` la
// réponse tirée de la réserve (`cache.match`) telle quelle. Son corps reste DANS la réserve ; qu'un ramasse-miettes passe
// dans le service worker avant que la page l'ait lu, et la lecture échoue côté page, toutes celles en vol d'un coup :
// « Failed to fetch dynamically imported module », l'écran (ou l'app entière) sur « Mettre à jour VRM » alors qu'aucune
// version n'est sortie, ou « Ouverture de VRM… » qui ne part plus. En CI, au hasard (offres-objectif rouge 3 fois le
// 29 nov. sur des PR qui ne touchaient pas ses écrans).
//
// Ici le hasard est FORCÉ, pas attendu : Chromium lancé avec `--js-flags=--expose-gc`, et le `sw.js` SERVI reçoit, AVANT
// son code, un `respondWith` qui appelle `gc()` dès que la réponse est rendue (le vrai code du service worker est inchangé). La vraie
// app (`dist/`) est ouverte puis rouverte sur six écrans (le service worker la contrôle dès la 2ᵉ), et le banc juge :
//   S1 aucun module de `/assets/` ni script de démarrage en erreur dans la page (événement `error` d'un <script>/<link>,
//      « Failed to fetch dynamically imported module ») ;
//   S2 aucun « Mettre à jour VRM » (`[data-mettre-a-jour-vrm]`) : aucune version n'est sortie ;
//   S3 chaque écran ouvert sort de l'écran d'ouverture (`.vrm-main` monté) ;
//   S4 le service worker contrôlait bien les pages jugées (sinon le banc ne mesure rien).
// Rouge sur le `sw.js` d'avant (8 pages sur 14 tombaient), vert avec la copie (`copieSure`).
// Lancer : npm run build && BANC_PORT=4891 node scripts/bancs/sw-reserve-gc.cjs   (BANC_DIST : un autre build ; BANC_SW : un autre sw.js)
const path = require('path');
require('./_porte-banc.cjs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const SW = process.env.BANC_SW || path.join(DIST, 'sw.js');
const PORT = Number(process.env.BANC_PORT || 4891);
const ECRANS = ['journee', 'argent', 'dashboard', 'achats', 'messages', 'ventes', 'journee', 'argent'];
// Posé AVANT le code du service worker : chaque réponse donnée à `respondWith` est suivie d'un gc() dès qu'elle est rendue.
const GC = "self.__vrmGc = () => { if (typeof self.gc === 'function') setTimeout(() => { try { self.gc(); } catch (_) {} }, 0); };\n"
  + "{ const o = FetchEvent.prototype.respondWith; FetchEvent.prototype.respondWith = function (p) { Promise.resolve(p).then(self.__vrmGc, () => {}); return o.call(this, p); }; }\n";

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
if (!fs.existsSync(path.join(DIST, 'index.html')) || !fs.existsSync(SW)) { console.log('❌ sw-reserve-gc : pas de build (npm run build)'); process.exit(1); }
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  if (f === '/sw.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(GC + fs.readFileSync(SW, 'utf8')); }
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--js-flags=--expose-gc'] }).catch(() => chromium.launch({ args: ['--js-flags=--expose-gc'] }));
  let pages = 0, controlees = 0, tombees = [], majs = [], ouvertures = [];
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 982 }]) {
      const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript(() => {
        try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_visite_vue', 'true'); } catch (_) {}
        // Ce que la page n'a pas pu charger : un <script>/<link> en erreur, un import refusé (les garde-fous le disent par console.error).
        window.__vrmRates = [];
        addEventListener('error', (e) => { const t = e && e.target; const u = t && (t.src || t.href); if (u && /\/assets\/|\/demarrage-/.test(u)) window.__vrmRates.push(u.replace(/^.*\//, '')); }, true);
        const ce = console.error;
        console.error = function (...a) { try { const m = a.map((x) => String((x && x.message) || x)).join(' '); const r = /Failed to fetch dynamically imported module: (\S+)/.exec(m); if (r) window.__vrmRates.push('import ' + r[1].replace(/^.*\//, '')); } catch (_) {} return ce.apply(this, a); };
      });
      const pg = await ctx.newPage();
      await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/0' }, body: '[]' }));
      await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      for (let k = 0; k < ECRANS.length; k++) {
        await pg.goto(`http://localhost:${PORT}/?tab=${ECRANS[k]}`, { waitUntil: 'domcontentloaded' });
        // L'écran attendu, ou ce qui le remplace : jamais un délai fixe (§6.5). Rien des trois en 20 s ⇒ l'ouverture n'est pas partie.
        const vu = await pg.waitForFunction(() => document.querySelector('[data-mettre-a-jour-vrm]') ? 'maj' : (document.querySelector('.vrm-main') && !document.getElementById('vrm-demarrage') ? 'ecran' : null), null, { timeout: 20000 }).then((h) => h.jsonValue(), () => 'ouverture');
        // Le service worker rend les morceaux de l'écran au repos : on attend que le réseau de la page se calme
        // (les modules préchargés sont arrivés, ou tombés) avant de juger.
        await pg.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        const e = await pg.evaluate(() => ({ ctrl: !!(navigator.serviceWorker && navigator.serviceWorker.controller), rates: window.__vrmRates || [], maj: !!document.querySelector('[data-mettre-a-jour-vrm]') }));
        if (!e.ctrl) continue;   // la 1re ouverture : le service worker ne contrôle pas encore la page
        pages++; controlees++;
        if (e.rates.length) tombees.push(`${vp.width}:${ECRANS[k]}: ${[...new Set(e.rates)].slice(0, 4).join(', ')}${e.rates.length > 4 ? ' (+' + (e.rates.length - 4) + ')' : ''}`);
        if (e.maj || vu === 'maj') majs.push(`${vp.width}:${ECRANS[k]}`);
        if (vu === 'ouverture') ouvertures.push(`${vp.width}:${ECRANS[k]}`);
      }
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`── ${pages} pages jugées sous le service worker, gc() à chaque requête`);
  dit(!tombees.length, 'S1 aucun module ni script de démarrage tombé dans la page', tombees.join(' | '));
  dit(!majs.length, 'S2 aucun « Mettre à jour VRM » (aucune version n’est sortie)', majs.join(', '));
  dit(!ouvertures.length, 'S3 chaque écran sort de l’écran d’ouverture', ouvertures.join(', '));
  dit(controlees >= 10, 'S4 le service worker contrôlait les pages jugées (sinon rien n’est mesuré)', String(controlees));
  console.log(`\n${ko ? '❌' : '✅'} sw-reserve-gc : ${ko} rouge(s), ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
