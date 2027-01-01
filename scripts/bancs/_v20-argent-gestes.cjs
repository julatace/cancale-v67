// TOUCHER CHAQUE BOUTON de la zone Argent, données INVENTÉES. W=390|1512 · MONDE=demo · ECRANS=argent,stats,invoices · HORS=1 (réseau coupé après la lecture)
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'); const { mondeArgent } = require('./_monde-argent-v20.cjs');
const fs = require('fs'), path = require('path');
const W = Number(process.env.W || 390), MONDE = process.env.MONDE || 'demo', S = process.env.SHOTS; if (S) fs.mkdirSync(S, { recursive: true });
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  const b = mondeArgent(MONDE); b.garderEcritures = true;
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette, contexte: W < 600 ? { ...J.contexte(390), deviceScaleFactor: 1, acceptDownloads: true } : null });
  let fichiers = 0; pg.on('download', () => { fichiers++; }); pg.on('dialog', (d) => d.dismiss().catch(() => {})); ctx.on('page', (p) => { if (p !== pg) { fichiers++; p.close().catch(() => {}); } });
  const SEL = '.vrm-main button:visible, .vrm-main summary:visible, .vrm-main a:visible, .vrm-main [role=button]:visible';
  const nom = (e) => e.evaluate((x) => (x.getAttribute('aria-label') || x.innerText || x.title || '').replace(/\s+/g, ' ').trim().slice(0, 50));
  const etat = () => pg.evaluate(() => JSON.stringify([location.href, document.body.innerText, [...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-selected],details,[aria-checked]')].map((x) => [x.getAttribute('aria-expanded'), x.getAttribute('aria-pressed'), x.getAttribute('aria-selected'), x.getAttribute('aria-checked'), x.open].join()), document.querySelectorAll('[role=dialog], .n-feuille').length, (document.activeElement && document.activeElement.tagName) || '', window.scrollY]));
  let n = 0, mort = 0, ko = 0;
  for (const e of (process.env.ECRANS || 'argent,stats,invoices').split(',')) {
    const ouvre = async () => { await ctx.setOffline(false); await pg.goto(`http://localhost:${P.PORT}/?tab=${e}`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.vrm-main', { timeout: 15000 }); let a = '', s = 0; for (let i = 0; i < 24 && s < 3; i++) { await pg.waitForTimeout(400); const t = await pg.evaluate(() => document.body.innerText); s = t === a && t.length > 80 ? s + 1 : 0; a = t; } if (process.env.HORS) await ctx.setOffline(true); };
    await ouvre(); const noms = []; for (const x of await pg.locator(SEL).all()) noms.push(await nom(x).catch(() => ''));
    const [k, sur] = (process.env.PART || '0/1').split('/').map(Number);
    for (let i = k; i < noms.length; i += sur) {
      const av0 = erreurs.length; let x = pg.locator(SEL).nth(i);
      if ((await nom(x).catch(() => null)) !== noms[i]) { await ouvre(); x = pg.locator(SEL).nth(i); }
      if (await x.isDisabled().catch(() => false)) { console.log(`  éteint · ${e} · ${noms[i]}`); continue; }
      const f0 = fichiers, a = await etat(); n++;
      try { await x.click({ timeout: 4000 }); } catch (err) { console.log(`❌ pas touchable · ${e} · ${noms[i]} · ${String(err.message).split('\n').slice(2, 9).join(' ').replace(/^.*resolved to/,'').slice(0, 420)}`); ko++; await ouvre(); continue; }
      await pg.waitForTimeout(700); let d = await etat(); if (d === a && fichiers === f0) { await pg.waitForTimeout(1500); d = await etat(); }
      if (!noms[i]) { console.log(`❌ sans nom · ${e} · n° ${i}`); ko++; }
      if (erreurs.length > av0) { ko++; console.log(`❌ erreur · ${e} · ${noms[i]} · ${erreurs.slice(av0).join(' | ').slice(0, 200)}`); }
      if (d === a && fichiers === f0) { mort++; console.log(`⚠️ rien ne change · ${e} · ${noms[i]}`); }
      else { const t = await pg.evaluate(() => document.body.innerText); if (/undefined|NaN|\[object|Invalid Date/.test(t)) { ko++; console.log(`❌ texte cassé · ${e} · ${noms[i]}`); } if (S && /\[role=dialog\]/.test('[role=dialog]') && await pg.locator('[role=dialog]:visible, .n-feuille:visible').count()) await pg.screenshot({ path: path.join(S, `${e}-${W}-${i}.png`) }); await ouvre(); }
    }
  }
  console.log(`${n} touchés · ${mort} sans effet vu · ${ko} ❌`); await nav.close(); process.exit(ko ? 1 : 0);
})();
