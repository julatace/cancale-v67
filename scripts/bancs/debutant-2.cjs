require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, pret, srv, PORT, chromium } = P;
const B = require('./_base-messages-stock.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-debutant-2');
fs.mkdirSync(SHOTS, { recursive: true });
function base() {
  const b = B.baseVolume();
  const m = b.main[0].data;
  m.vrm_numeros_a_ecrire = { v: 1, items: Array.from({ length: 36 }, (_, i) => ({ numero: String(1200 + i), id: String(7600000000 + i), at: new Date().toISOString() })) };
  return b;
}
(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of [390, 1512]) for (const theme of ['clair', 'sombre']) {
    const suf = `${W}-${theme}`;
    let o = await ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '/?tab=messages', api: B.apiVolume, dsf: W < 600 ? 2 : 1 });
    await pret(o.pg); await o.pg.waitForSelector('.vg-fil', { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(2500);
    await o.pg.screenshot({ path: path.join(SHOTS, `messages-liste-${suf}.png`) });
    await o.pg.click('.vg-fil').catch(() => {}); await o.pg.waitForTimeout(2500);
    await o.pg.screenshot({ path: path.join(SHOTS, `messages-fil-${suf}.png`) });
    console.log(suf, 'erreurs', o.erreurs.slice(0, 2));
    await o.ctx.close();
    o = await ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '/?tab=garage', api: B.apiVolume, dsf: W < 600 ? 2 : 1 });
    await pret(o.pg); await o.pg.waitForTimeout(4000);
    await o.pg.screenshot({ path: path.join(SHOTS, `stock-${suf}.png`) });
    await o.ctx.close();
  }
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
