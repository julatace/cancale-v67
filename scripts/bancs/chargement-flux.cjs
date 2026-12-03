// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN DE DÉMARRAGE FLUX » (3 déc., Julien : « j'aime bien le deux », puis le logo « Comme ça »).
//    node scripts/bancs/chargement-flux.cjs [dist] [port]      BANC_PORT · CAPTURES=<dossier>
//  Vrai `dist/` (index.html, public/demarrage-flux.js, l'app), 390 × 844 tactile, Chromium (SwiftShader).
//  A. ÉCRAN SEUL (l'app retenue : ses morceaux /assets ne viennent pas) — la règle de public/demarrage-flux.js :
//     A1 le flux part avant l'app (mode « flux », toile dans #vrm-demarrage, cible lue sur le SVG `data-vrm-forme`) et
//        dessine (pixels clairs au centre à 0,8 s, en sombre) ;
//     A2 l'app prête à 0,2 s ⇒ la sortie part à 1 s (la seconde minimale), pas avant, pas bien après ; la couche de sortie
//        laisse passer les touchers pendant le souffle et disparaît ≤ 0,8 s + marge ;
//     A3 l'app prête à 1,6 s ⇒ la sortie part TOUT DE SUITE (aucun délai ajouté) ;
//     A4 un toucher pendant la seconde minimale ⇒ sortie immédiate ;
//     A5 un instantané peint (`data-apercu`) ⇒ la toile s'arrête, aucune couche de sortie ;
//     A6 mouvement réduit ⇒ aucune toile, la marque nette visible ; A7 sans WebGL ⇒ idem ; A8 en clair ⇒ fond blanc.
//  B. L'APP ENTIÈRE à froid (base inventée `_base-volume`, aucune donnée réelle) : la sortie part à max(app prête, 1 s)
//     (+ une marge d'images), la couche part ensuite, le premier écran utile n'est pas retardé au-delà du minimum ; et la même
//     ouverture SANS le script du flux (404) : écart d'ouverture rapporté, borné large (machine partagée).
//  Rouge sur origin/main (aucun flux) et sous mutation (MIN à 0, sortie sans attendre, …).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || 4917);
const CAPT = process.env.CAPTURES || '';
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 })); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': 'no-cache' }); return r.end(gz.get(p)); }
  r.writeHead(200, { 'content-type': t, 'cache-control': 'no-cache' }); r.end(fs.readFileSync(p));
}).listen(PORT);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (c, quoi, detail = '') => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${quoi}${!c && detail ? ' — ' + detail : ''}`); };

// La fin telle que src/demarrage.js la fait (`finDemarrage`) : l'événement, puis l'écran retiré d'un coup.
const FIN = () => { window.dispatchEvent(new Event('vrm:demarrage-fin')); const b = document.getElementById('vrm-demarrage'); if (b) { b.setAttribute('data-sortie', ''); b.remove(); } document.documentElement.removeAttribute('data-vrm-boot'); return Math.round(performance.now()); };

async function ecranSeul(nav, { reduit = false, sansGL = false, clair = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block', reducedMotion: reduit ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(([sansGL, clair]) => {
    try { if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {}
    if (sansGL) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : g.call(this, k, o); }; }
  }, [sansGL, clair]);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/assets/**', (r) => r.abort());   // l'app ne vient jamais : l'écran de démarrage reste, on pilote sa fin
  await ctx.route('**/src/main.jsx', (r) => r.abort());
  const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(e.message));
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, err };
}
const etat = (pg) => pg.evaluate(() => { const f = window.__vrmFlux || {}; const s = document.getElementById('vrm-flux-sortie');
  return { mode: f.mode || null, t0: f.t0 == null ? null : Math.round(f.t0), sortie: f.sortie || null, fin: f.fin || null, init: f.initMs,
    toile: !!document.querySelector('#vrm-demarrage canvas.vrm-boot-flux'), forme: !!document.querySelector('#vrm-demarrage svg[data-vrm-boot-marque] path[data-vrm-forme]'),
    couche: !!s, couchePE: s ? getComputedStyle(s).pointerEvents : null,
    marque: (() => { const m = document.querySelector('[data-vrm-boot-marque]'); return m ? +getComputedStyle(m).opacity : null; })() }; });
// Pixels clairs (sombre) ou foncés (clair) au centre de l'écran : le flux dessine.
async function grains(pg, clair) {
  const png = await pg.screenshot({ clip: { x: 40, y: 200, width: 310, height: 300 } });
  return pg.evaluate(async ([b64, clair]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, coin = [d[0], d[1], d[2]];
    for (let k = 0; k < d.length; k += 4) { const l = (d[k] + d[k + 1] + d[k + 2]) / 3; if (clair ? l < 150 : l > 150) n++; }
    return { n, coin }; }, [png.toString('base64'), clair]);
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build)'); process.exit(1); }
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--no-proxy-server'] });
  try {
    // ── A1 + A2 : le flux part, l'app prête à 0,2 s ⇒ sortie à 1 s ──
    { const { ctx, pg, err } = await ecranSeul(nav);
      await pg.waitForFunction(() => window.__vrmFlux, null, { timeout: 15000 }).catch(() => {});
      let e = await etat(pg);
      dit(e.mode === 'flux' && e.toile && e.forme, 'A1 le flux part avant l\'app (toile dans l\'écran de démarrage, cible lue sur le SVG de la marque)', JSON.stringify(e));
      console.log(`   (travail du flux avant l'app : ${e.init ?? '—'} ms, SwiftShader)`);
      // l'app « prête » à 0,2 s du début du flux
      const t0 = e.t0 || 0; await pg.waitForFunction((t) => performance.now() >= t + 200, t0);
      const fin = await pg.evaluate(FIN);
      await attendre(60); e = await etat(pg);
      // machine chargée : si le travail d'avant l'app a dépassé la seconde, la « prête à 0,2 s » arrive après
      // la seconde minimale ; la tenue n'est alors pas jouable et la sortie est attendue à la fin simulée
      const prete = fin - t0, attendue = Math.max(1000, prete);
      if (prete < 900) dit(e.couche && e.sortie == null, 'A2 prête à 0,2 s : la couche tient encore (seconde minimale), sans sortie', JSON.stringify({ fin: prete, ...e }));
      else console.log(`   (A2 : fin simulée à ${prete} ms, travail d'avant l'app ${e.init} ms — tenue pas jouable, machine chargée)`);
      await pg.waitForFunction(() => window.__vrmFlux && window.__vrmFlux.sortie, null, { timeout: 4000 }).catch(() => {});
      e = await etat(pg);
      const dt = e.sortie == null ? null : e.sortie - t0;
      dit(dt != null && dt >= 980 && dt >= attendue - 20 && dt <= attendue + 150, 'A2 la sortie part à 1 s du début (ni avant, ni bien après)', 'sortie à ' + dt + ' ms, attendue ' + attendue);
      dit(e.couchePE === 'none', 'A2 pendant le souffle, la couche laisse passer les touchers', String(e.couchePE));
      if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, 'flux-sortie.png') }); }
      await pg.waitForFunction(() => !document.getElementById('vrm-flux-sortie'), null, { timeout: 3000 }).catch(() => {});
      e = await etat(pg);
      dit(!e.couche && e.fin && e.fin - e.sortie <= 1600, 'A2 la couche part ≤ 0,8 s après la sortie (+ marge d\'images : SwiftShader)', JSON.stringify({ fin: e.fin && e.fin - e.sortie, couche: e.couche }));
      dit(!err.length, 'A aucune erreur de page', err.slice(0, 2).join(' | '));
      await ctx.close(); }
    // ── A1 (pixels) + A3 : l'app prête à 1,6 s ⇒ sortie aussitôt ──
    { const { ctx, pg } = await ecranSeul(nav);
      await pg.waitForFunction(() => window.__vrmFlux, null, { timeout: 15000 }).catch(() => {});
      const t0 = (await etat(pg)).t0 || 0;
      await pg.waitForFunction((t) => performance.now() >= t + 800, t0);
      const g = await grains(pg, false), m8 = (await etat(pg)).mode;
      dit(m8 === 'flux' && g.n > 400, 'A1 le flux dessine (grains clairs au centre à 0,8 s)', m8 + ' · ' + g.n + ' pixels');
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, 'flux-0,8s.png') });
      await pg.waitForFunction((t) => performance.now() >= t + 1600, t0);
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, 'flux-1,6s.png') });
      const fin = await pg.evaluate(FIN);
      await pg.waitForFunction(() => window.__vrmFlux && window.__vrmFlux.sortie, null, { timeout: 3000 }).catch(() => {});
      const e = await etat(pg);
      dit(e.sortie != null && e.sortie - fin <= 80, 'A3 prête à 1,6 s : la sortie part aussitôt (aucun délai ajouté)', 'écart ' + (e.sortie == null ? '—' : e.sortie - fin) + ' ms');
      await ctx.close(); }
    // ── A4 : un toucher pendant la seconde minimale ──
    { const { ctx, pg } = await ecranSeul(nav);
      await pg.waitForFunction(() => window.__vrmFlux, null, { timeout: 15000 }).catch(() => {});
      const t0 = (await etat(pg)).t0 || 0;
      await pg.waitForFunction((t) => performance.now() >= t + 150, t0);
      await pg.evaluate(FIN); await attendre(50);
      const avant = Math.round(await pg.evaluate(() => performance.now()));
      await pg.touchscreen.tap(195, 600);
      await pg.waitForFunction(() => window.__vrmFlux && window.__vrmFlux.sortie, null, { timeout: 3000 }).catch(() => {});
      const e = await etat(pg);
      if (avant - t0 < 800) dit(e.sortie != null && e.sortie - avant <= 400 && e.sortie - t0 < 900, 'A4 un toucher pendant la seconde minimale sort tout de suite', JSON.stringify({ sortie: e.sortie && e.sortie - t0, toucher: avant - t0 }));
      else console.log(`   (A4 : toucher à ${avant - t0} ms, après le travail d'avant l'app — pas jouable, machine chargée)`);
      await ctx.close(); }
    // ── A5 : un instantané peint ──
    { const { ctx, pg } = await ecranSeul(nav);
      await pg.waitForFunction(() => window.__vrmFlux, null, { timeout: 15000 }).catch(() => {});
      await attendre(300);
      await pg.evaluate(() => document.getElementById('vrm-demarrage').setAttribute('data-apercu', ''));
      await attendre(60); const m = (await etat(pg)).mode;
      await pg.evaluate(FIN); await attendre(80);
      const e = await etat(pg);
      dit(m === 'sous-apercu' && !e.couche && e.fin, 'A5 sous un instantané : la toile s\'arrête, aucune couche de sortie (l\'écran part d\'un coup, comme avant)', JSON.stringify({ m, ...e }));
      await ctx.close(); }
    // ── A6 / A7 : mouvement réduit, sans WebGL ──
    for (const [nom, o, mode] of [['A6 mouvement réduit', { reduit: true }, 'calme'], ['A7 sans WebGL', { sansGL: true }, 'sans-webgl']]) {
      const { ctx, pg } = await ecranSeul(nav, o);
      await attendre(700);
      const e = await etat(pg);
      dit(e.mode === mode && !e.toile && e.marque > 0.95, nom + ' : aucune toile, la marque nette visible', JSON.stringify(e));
      // le décor fixe (3 déc., « mets des choses autour ») : l'icône, son reflet au sol, la ligne de progression, visibles d'emblée
      const sol = await pg.evaluate(() => { const v = (q) => { const n = document.querySelector(q); return n ? +getComputedStyle(n).opacity * (n.getBoundingClientRect().height > 0) : 0; }; return { icone: v('#vrm-demarrage [data-vrm-boot-icone]'), reflet: v('#vrm-demarrage .vrm-boot-sol'), rail: v('#vrm-demarrage .vrm-boot-rail') }; });
      dit(sol.icone > 0.95 && sol.reflet > 0.95 && sol.rail > 0.95, nom + ' : version calme, icône, reflet et ligne de progression fixes', JSON.stringify(sol));
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, 'flux-' + mode + '.png') });
      await ctx.close();
    }
    // ── A8 : en clair ──
    { const { ctx, pg } = await ecranSeul(nav, { clair: true });
      await pg.waitForFunction(() => window.__vrmFlux, null, { timeout: 15000 }).catch(() => {});
      await attendre(800);
      const th = await pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
      const g = await grains(pg, true); const e = await etat(pg);
      dit(th === 'light' && e.mode === 'flux' && g.coin[0] > 245 && g.n > 200, 'A8 en clair : fond blanc, grains d\'encre', JSON.stringify({ th, mode: e.mode, coin: g.coin, n: g.n }));
      if (CAPT) await pg.screenshot({ path: path.join(CAPT, 'flux-clair.png') });
      await ctx.close(); }

    // ── B : l'app entière, à froid, avec et sans le flux ──
    const base = fabriquer({ volumeReel: true, qr: true, ventes: 600, achats: 300, annonces: 400 });
    const ouvrir = async (sansFlux) => {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block' });
      await ctx.addInitScript(() => {
        try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {}
        window.__utile = null;
        // le premier écran UTILE à l'œil : l'écran de l'app prêt, plus rien qui le couvre (ni l'écran de démarrage, ni la toile opaque)
        const v = () => { const e = document.querySelector('.vrm-main[data-ecran]');
          const couvre = document.getElementById('vrm-demarrage') || (document.getElementById('vrm-flux-sortie') && !(window.__vrmFlux && window.__vrmFlux.sortie));
          if (e && !couvre) { window.__utile = performance.now(); return; } requestAnimationFrame(v); };
        requestAnimationFrame(v);
      });
      await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      if (sansFlux) await ctx.route('**/demarrage-flux.js', (r) => r.fulfill({ status: 404, body: '' }));
      await ctx.route('**/rest/v1/**', async (route) => { const rq = route.request(); if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }).catch(() => {});
        const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base); await attendre(60);
        return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {}); });
      await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }).catch(() => {}));
      const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(e.message));
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'commit' });
      await pg.waitForFunction(() => window.__utile != null && (!window.__vrmFlux || window.__vrmFlux.fin || window.__vrmFlux.mode !== 'sortie' || true), null, { timeout: 90000 }).catch(() => {});
      await pg.waitForFunction(() => !document.getElementById('vrm-flux-sortie'), null, { timeout: 5000 }).catch(() => {});
      const m = await pg.evaluate(() => ({ utile: window.__utile && Math.round(window.__utile), pret: window.__vrmDemarrage && window.__vrmDemarrage.fin, raison: window.__vrmDemarrage && window.__vrmDemarrage.raison,
        flux: window.__vrmFlux ? { mode: window.__vrmFlux.mode, t0: Math.round(window.__vrmFlux.t0), sortie: window.__vrmFlux.sortie, fin: window.__vrmFlux.fin, init: window.__vrmFlux.initMs } : null })).catch(() => ({}));
      await ctx.close(); return { ...m, err };
    };
    const P = +(process.env.PASSES || 2), avec = [], sans = [];
    for (let i = 0; i < P; i++) { avec.push(await ouvrir(false)); sans.push(await ouvrir(true)); }
    for (const [i, m] of avec.entries()) console.log(`   B passe ${i + 1} : app prête ${m.pret} ms (${m.raison}) · flux ${JSON.stringify(m.flux)} · écran utile ${m.utile} ms · sans flux : prête ${sans[i].pret} ms, utile ${sans[i].utile} ms`);
    const bon = avec.filter((m) => m.flux && m.pret && m.flux.sortie);
    dit(bon.length === avec.length, 'B le flux joue sur l\'app entière et sort à la fin du chargement', JSON.stringify(avec.map((m) => m.flux)));
    dit(bon.every((m) => m.flux.sortie - Math.max(m.pret, m.flux.t0 + 1000) <= 120 && m.flux.sortie >= Math.max(m.pret, m.flux.t0 + 1000) - 20),
      'B la sortie part à max(app prête, début + 1 s), à une ou deux images près', JSON.stringify(bon.map((m) => [m.pret, m.flux.t0 + 1000, m.flux.sortie])));
    dit(bon.every((m) => m.flux.fin && m.flux.fin - m.flux.sortie <= 1600), 'B la couche du souffle part ≤ 0,8 s après (+ marge d\'images : SwiftShader)', JSON.stringify(bon.map((m) => m.flux.fin - m.flux.sortie)));
    dit(bon.every((m) => m.utile != null && m.utile - Math.max(m.pret, m.flux.t0 + 1000) <= 300), 'B le premier écran utile n\'attend rien de plus que la seconde minimale', JSON.stringify(bon.map((m) => [m.utile, m.pret])));
    const med = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
    const ecart = med(avec.map((m) => m.pret)) - med(sans.map((m) => m.pret));
    console.log(`   B app prête : ${med(avec.map((m) => m.pret))} ms avec le flux, ${med(sans.map((m) => m.pret))} ms sans (écart ${ecart} ms, SwiftShader : le WebGL logiciel coûte plus qu'un vrai téléphone)`);
    dit(ecart <= 1000, 'B le flux ne retarde pas l\'ouverture de l\'app (écart ≤ 1 s, borne large : machine partagée, WebGL logiciel)', ecart + ' ms');
    dit(avec.concat(sans).every((m) => !m.err.length), 'B aucune erreur de page', avec.concat(sans).flatMap((m) => m.err).slice(0, 2).join(' | '));
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ chargement-flux : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ chargement-flux : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
