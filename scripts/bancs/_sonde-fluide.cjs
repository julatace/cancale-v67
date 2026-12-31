'use strict';
// Sonde jetable (v18-fluide) : captures après un toucher d'onglet. node _sonde-fluide.cjs <dossier> <id1,id2,...>
const path = require('path');
require('./_porte-banc.cjs');
process.env.VIGNETTES_V4 = '1'; if (!process.env.BANC_LENT) process.env.BANC_LENT = '150';
const P = require('./design-passe.cjs'); const B = require('./_base-messages-stock.cjs'); const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const W = Number(process.env.W || 390);
  const o = await P.ouvrir(nav, { W, sombre: process.env.THEME !== 'clair', b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' }, video: process.env.VIDEO || '' });
  const s = await o.ctx.newCDPSession(o.pg);
  if (process.env.LENTS) await o.pg.addInitScript(() => { window.__lents = []; const ori = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (type, fn, opt) { if (typeof fn === 'function' && /^(click|pointerdown|touchstart|touchend|pointerup)$/.test(type)) { const g = fn; const w = function (...a) { const t = performance.now(); try { return g.apply(this, a); } finally { const d = performance.now() - t; if (d > 2) window.__lents.push([type, Math.round(d), String(g).slice(0, 140)]); } }; return ori.call(this, type, w, opt); } return ori.call(this, type, fn, opt); }; });
  await o.pg.addInitScript(() => { window.__ev = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (/click|pointer/.test(e.name)) window.__ev.push([e.name, Math.round(e.processingStart - e.startTime), Math.round(e.processingEnd - e.processingStart), Math.round(e.duration)]); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (_) {} });
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=${process.env.DEPART || 'journee'}`, { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(12000);
  await s.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 4) });
  const barre = W < 600 ? '[data-n-onglets]' : '[data-n-laterale]';
  for (const id of process.argv[3].split(process.env.CLIC ? '|' : ',')) {
    const t0 = Date.now();
    const tracer = process.env.TRACE && id === process.argv[3].split(process.env.CLIC ? '|' : ',').slice(-1)[0];
    if (tracer) await nav.startTracing(o.pg, { path: process.env.TRACE, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] });
    const loc = process.env.CLIC ? o.pg.locator(id).first() : o.pg.locator(`${barre} [data-nav-entree="${id}"]`).first();   // CLIC=1 : les arguments sont des sélecteurs (une feuille qui s'ouvre)
    const clic = (W < 600 ? loc.tap({ timeout: 5000 }) : loc.click({ timeout: 5000 })).catch((e) => console.log('clic', id, e.message));
    for (const ms of (process.env.INSTANTS || '30,120,300,600,1200,2500').split(',').map(Number)) { const r = ms - (Date.now() - t0); if (r > 0) await o.pg.waitForTimeout(r); await o.pg.screenshot({ path: path.join(process.argv[2], `${process.env.CLIC ? "feuille" : id}-${String(ms).padStart(4, '0')}.png`) }).catch(() => {}); }
    await clic; await o.pg.waitForTimeout(1500);
    if (tracer) await nav.stopTracing();
    console.log(id, JSON.stringify(await o.pg.evaluate(() => { const x = window.__ev; window.__ev = []; return x; })));
    if (process.env.LENTS) console.log(id, JSON.stringify(await o.pg.evaluate(() => { const x = window.__lents; window.__lents = []; return x; }), null, 0));
    if (process.env.EVAL) console.log(id, await o.pg.evaluate(process.env.EVAL).catch((e) => String(e)));
  }
  await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log('erreurs', o.erreurs.slice(0, 3));
  await o.ctx.close(); await nav.close(); P.srv.close();
})();
