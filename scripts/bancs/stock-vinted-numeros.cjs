// ════════════════════════════════════════════════════════════════════════════
//  BANC « STOCK VINTED ET CATALOGUE : LES N° À LETTRES ET LES ZÉROS » (15 déc., revue-parfaite-b).
//
//  Deux défauts trouvés en touchant chaque pastille et chaque rangée (base INVENTÉE de design-passe, garde réseau) :
//    · Stock Vinted : la pastille montre le N° NORMALISÉ (cleNum : « 007 » → « 7 », « b12 » → « B12 ») mais le retrait comparait
//      le N° RANGÉ : toucher « 7 » ne retirait rien (rien ne se passait) ; et deux saisies « 7 » / « 007 » faisaient deux
//      pastilles « 7 » ;
//    · Catalogue (et les pastilles de Stock Vinted) : le tri `+a - +b` rendait NaN pour un N° à lettres (« B125 », l'archive de
//      la 013) : l'ordre sautait (le N° B5 entre 10 et 2).
//  S1 les pastilles de Stock Vinted sont dans l'ordre 7 · 12 · B3 · B12, chacune une fois ;
//  S2 toucher « 7 » la retire (et « 007 » quitte la donnée) ; S3 toucher « B12 » la retire aussi ;
//  K1 le Catalogue range 1 · 2 · 10 · B5 · B12 ;  K2 la recherche « b5 » trouve « B5 ».
//  `BANC_DIST=…` (avant : rouge), `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
let ko = 0;
const dit = (ok, quoi, det) => { if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${quoi}${det ? ' — ' + det : ''}`); };
const base = () => {
  const b = P.base(); const m = b.main[0].data;
  m.vinted_stock_vinted = ['12', '007', 'B3', 'b12', '7'];
  m.vinted_catalog = ['10', 'B5', '2', 'B12', '1'].map((id) => ({ id, buyPrice: 20, status: 'stock', addedAt: '01/12/2026' }));
  return b;
};
const ls = { vinted_stock_vinted: JSON.stringify(['12', '007', 'B3', 'b12', '7']), vinted_catalog: JSON.stringify(['10', 'B5', '2', 'B12', '1'].map((id) => ({ id, buyPrice: 20, status: 'stock', addedAt: '01/12/2026' }))) };
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) {
      const T = `${W} ·`;
      let o = await P.ouvrir(nav, { W, sombre: false, b: base(), url: '/?tab=stockvinted', ls });
      await o.pg.waitForSelector('[data-stockv-num-ligne]', { timeout: 60000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const ordre = () => o.pg.evaluate(() => [...document.querySelectorAll('[data-stockv-num-ligne]')].map((e) => e.getAttribute('data-stockv-num-ligne')));
      const o1 = await ordre();
      dit(JSON.stringify(o1) === JSON.stringify(['7', '12', 'B3', 'B12']), `${T} S1 Stock Vinted : 7 · 12 · B3 · B12, chacun une fois`, o1.join(' · '));
      await o.pg.locator('[data-stockv-num-ligne="7"]').first().click().catch(() => {});
      await o.pg.waitForTimeout(500);
      const o2 = await ordre();
      dit(!o2.includes('7'), `${T} S2 toucher « 7 » la retire (« 007 » et « 7 » rangés)`, o2.join(' · '));
      await o.pg.locator('[data-stockv-num-ligne="B12"]').first().click().catch(() => {});
      await o.pg.waitForTimeout(500);
      const o3 = await ordre();
      dit(!o3.includes('B12'), `${T} S3 toucher « B12 » la retire (rangé « b12 »)`, o3.join(' · '));
      dit(!o.erreurs.length, `${T} Stock Vinted sans erreur`, o.erreurs.join(' | ').slice(0, 200));
      await o.ctx.close();
      o = await P.ouvrir(nav, { W, sombre: false, b: base(), url: '/?tab=catalog', ls });
      await o.pg.waitForSelector('[data-catalogue-article]', { timeout: 60000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const k = await o.pg.evaluate(() => [...document.querySelectorAll('[data-catalogue-article]')].map((e) => e.getAttribute('data-catalogue-article')));
      dit(JSON.stringify(k) === JSON.stringify(['1', '2', '10', 'B5', 'B12']), `${T} K1 Catalogue : 1 · 2 · 10 · B5 · B12`, k.join(' · '));
      await o.pg.locator('[data-catalogue-recherche] input, input[data-catalogue-recherche]').first().fill('b5').catch(() => {});
      await o.pg.waitForTimeout(500);
      const k2 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-catalogue-article]')].map((e) => e.getAttribute('data-catalogue-article')));
      dit(JSON.stringify(k2) === JSON.stringify(['B5']), `${T} K2 la recherche « b5 » trouve B5`, k2.join(' · '));
      dit(!o.erreurs.length, `${T} Catalogue sans erreur`, o.erreurs.join(' | ').slice(0, 200));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `${ko} ROUGE(S)` : 'stock-vinted-numeros : tout est vert');
  process.exit(ko ? 1 : 0);
})();
