//  BANC « CONVERSATION ET CLAVIER » (2 janv. 2027) — la capture iPhone de Julien : clavier refermé, Safari garde `visualViewport` RÉDUIT, la
//  conversation restait à mi-écran et la feuille « ⋯ » flottait. Ici `visualViewport` est tenu : réduit AVEC le champ actif (clavier), puis réduit SANS.
//    K1 clavier là : la conversation tient dans la zone visible · K2 clavier parti, hauteur périmée : la conversation va jusqu'en bas
//    K3 la feuille « ⋯ » va jusqu'en bas · K4 aucune erreur.     `BANC_DIST=…` `SHOTS=dossier`
'use strict';
const P = require('./design-passe.cjs'), C = require('./clic-partout.cjs'), B = require('./_base-messages-stock.cjs');
(async () => {
  let v = 0, r = 0; const dit = (ok, quoi, d) => { ok ? v++ : r++; console.log(`${ok ? '✅' : '❌'} ${quoi}${ok ? '' : ' — ' + JSON.stringify(d)}`); };
  await new Promise((k) => P.srv.listen(P.PORT, k));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: C.base(''), url: '/?tab=messages', api: B.apiVolume, dsf: 2 }); const pg = o.pg;
    await P.pret(pg); await pg.waitForSelector('[data-fils-tous] button[data-fil]', { timeout: 20000 });
    await pg.locator('[data-fils-tous] button[data-fil]').first().click(); await pg.waitForSelector('.vrm-chat-panel textarea', { timeout: 20000 }); await pg.waitForTimeout(900);
    const clavier = (h) => pg.evaluate((h) => { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => h }); window.visualViewport.dispatchEvent(new Event('resize')); }, h);
    const boite = (s) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { haut: Math.round(b.top), bas: Math.round(b.bottom), ecran: innerHeight }; }, s);
    // (le champ est éteint sans l'extension dans ce jeu : on l'ouvre, seul le clavier est jugé ici)
    await pg.evaluate(() => { const t = document.querySelector('.vrm-chat-panel textarea'); t.disabled = false; t.focus(); }); await clavier(430); await pg.waitForTimeout(400);
    const k1 = await boite('.vrm-chat-panel'); dit(k1 && k1.bas <= 432, 'K1 clavier là : la conversation tient au-dessus', k1);
    await pg.evaluate(() => document.activeElement.blur()); await clavier(430); await pg.waitForTimeout(500);
    const k2 = await boite('.vrm-chat-panel'); dit(k2 && k2.haut <= 1 && k2.bas >= k2.ecran - 1, 'K2 clavier parti, hauteur périmée : plein écran', k2);
    if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/conv.png' });
    const plus = pg.locator('.vrm-chat-panel [aria-haspopup], .vrm-chat-panel button[aria-label*="ctions"], .vrm-chat-panel button[aria-label*="lus"]').first();
    if (await plus.count()) { await plus.click(); await pg.waitForTimeout(800); const k3 = await boite('.n-feuille'); dit(k3 && k3.bas >= k3.ecran - 1, 'K3 la feuille « ⋯ » va jusqu’en bas', k3); if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/conv-plus.png' }); } else dit(false, 'K3 bouton « ⋯ » introuvable', null);
    dit(!(o.erreurs || []).length, 'K4 aucune erreur', o.erreurs);
  } catch (e) { dit(false, 'le banc va au bout', String(e).slice(0, 300)); }
  console.log(`\n${v} ✅ · ${r} ❌`); await nav.close(); P.srv.close(); process.exit(r ? 1 : 0);
})();
