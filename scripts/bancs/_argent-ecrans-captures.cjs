// (12 déc., argent-ecrans) Captures des écrans d'Argent sur la base de démonstration v4 (inventée) :
//   SHOTS=dossier TAILLES=390,1512 BASE=demo|vide node scripts/bancs/_argent-ecrans-captures.cjs
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'argent-ecrans');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = { mois: '/?tab=argent', annee: '/?tab=compta&sub=annee', declarer: '/?tab=argent_declarer', stats: '/?tab=stats', factures: '/?tab=invoices' };
const vide = () => { const d = fabriquerDemo(); return { accounts: d.accounts, rows: [], main: [{ id: 'main', data: { ...d.main[0].data, vinted_annonce_numeros: {}, vinted_used_numeros: [] } }] }; };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const t of liste('TAILLES', '390,1512')) {
    const W = Number(t) < 600 ? 390 : 1512;
    const b = process.env.BASE === 'vide' ? vide() : fabriquerDemo();
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee' });
    await pg.waitForTimeout(8000);
    for (const [nom, url] of Object.entries(ECRANS)) {
      if (process.env.ECRANS && !process.env.ECRANS.split(',').includes(nom)) continue;
      await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}.png`), fullPage: true });
      if (nom === 'declarer') {
        const rangee = (await pg.$('[data-dg-detail]')) || (await pg.$('[data-arg-v4-plafond]')); if (rangee) { await rangee.click().catch(() => {}); await pg.waitForTimeout(3000); }
        if (W < 600 && await pg.$('[data-arg-v4-dec-detail]')) { const vp = pg.viewportSize(); await pg.setViewportSize({ width: vp.width, height: 9000 }); await pg.waitForTimeout(1500);
          await pg.screenshot({ path: path.join(SHOTS, `feuille-declaration-${W}.png`) }); await pg.setViewportSize(vp); await pg.waitForTimeout(800); }
        const ok = await pg.evaluate(() => { const d = [...document.querySelectorAll('details#compta-dac7')].find((x) => x.offsetParent !== null || !x.closest('[hidden]')); if (!d) return false; d.open = true; d.scrollIntoView({ block: 'start' }); return true; });
        if (ok) { await pg.waitForTimeout(1500); const el = await pg.$('[data-arg-v4-dec-detail] details#compta-dac7') || await pg.$('details#compta-dac7'); if (el) await el.screenshot({ path: path.join(SHOTS, `dac7-${W}.png`) });
          if (process.env.TEXTE) fs.writeFileSync(path.join(SHOTS, `dac7-${W}.txt`), await pg.evaluate(() => (document.querySelector('[data-arg-v4-dec-detail] details#compta-dac7') || document.querySelector('details#compta-dac7')).innerText)); }
      }
      if (process.env.TEXTE) fs.writeFileSync(path.join(SHOTS, `${nom}-${W}.txt`), await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText));
    }
    await ctx.close();
  }
  await nav.close(); P.srv.close(); console.log('captures : ' + SHOTS); process.exit(0);
})();
