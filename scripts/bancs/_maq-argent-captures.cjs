// (5 déc.) Captures d'Argent (Mois, Statistiques, Factures) sur la base inventée d'argent-questions : avant/après à regarder.
//   SHOTS=dossier TAILLES=390,1512 THEMES=sombre,clair node scripts/bancs/_argent-captures.cjs
'use strict';
require('./_porte-banc.cjs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { baseVolume } = require('./aujourdhui-propre.cjs');
const { micro } = require('./argent-questions.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'argent-captures');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = { mois: '/?tab=argent', stats: '/?tab=stats', factures: '/?tab=invoices' };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const t of liste('TAILLES', '390,1512')) for (const th of liste('THEMES', 'sombre,clair')) {
    const W = Number(t) < 600 ? 390 : 1512;
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: micro(baseVolume()), url: '/?tab=ventes' });
    await pg.waitForTimeout(16000);
    for (const [nom, url] of Object.entries(ECRANS)) {
      if (process.env.ECRANS && !process.env.ECRANS.split(',').includes(nom)) continue;
      await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(13000);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${th}.png`), fullPage: false });
      if (W < 600) { await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 700; window.scrollTo(0, 700); }); await pg.waitForTimeout(500);
        await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${th}-2.png`) }); }
    }
    await ctx.close();
  }
  await nav.close(); P.srv.close(); console.log('captures : ' + SHOTS); process.exit(0);
})();
