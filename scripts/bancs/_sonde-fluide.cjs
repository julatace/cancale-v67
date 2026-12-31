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
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=${process.env.DEPART || 'journee'}`, { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(12000);
  await s.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 4) });
  const barre = W < 600 ? '[data-n-onglets]' : '[data-n-laterale]';
  for (const id of process.argv[3].split(',')) {
    const t0 = Date.now();
    const clic = o.pg.locator(`${barre} [data-nav-entree="${id}"]`).first().click({ timeout: 5000 }).catch((e) => console.log('clic', id, e.message));
    for (const ms of (process.env.INSTANTS || '30,120,300,600,1200,2500').split(',').map(Number)) { const r = ms - (Date.now() - t0); if (r > 0) await o.pg.waitForTimeout(r); await o.pg.screenshot({ path: path.join(process.argv[2], `${id}-${String(ms).padStart(4, '0')}.png`) }).catch(() => {}); }
    await clic; await o.pg.waitForTimeout(1500);
    if (process.env.EVAL) console.log(id, await o.pg.evaluate(process.env.EVAL).catch((e) => String(e)));
  }
  await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log('erreurs', o.erreurs.slice(0, 3));
  await o.ctx.close(); await nav.close(); P.srv.close();
})();
