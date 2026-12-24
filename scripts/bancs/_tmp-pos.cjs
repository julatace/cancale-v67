'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const o = await P.ouvrir(nav, { W: 1512, sombre: true, b: P.base(), url: '?tab=settings' });
  await o.pg.waitForTimeout(6000);
  console.log(JSON.stringify(await o.pg.evaluate(() => [...document.querySelectorAll('.n-laterale-plus, .n-laterale-reduire, .vrm-pm4-theme > *')].map((e) => { const c = getComputedStyle(e), z = getComputedStyle(e, '::before'); return [e.className, c.position, c.contain, z.content, z.position, z.width, z.height, Math.round(e.getBoundingClientRect().height), e.tagName]; }))));
  await nav.close(); P.srv.close(); process.exit(0);
})();
