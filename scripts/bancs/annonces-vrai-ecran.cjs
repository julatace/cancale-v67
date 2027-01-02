// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE VRAI ÉCRAN ANNONCES » (2 janv. 2027, photo de Julien) — Vinted › Annonces montrait l'ANCIEN écran (« ‹ Annonces », « + Publier »,
//  « En ligne · Qui dorment · À publier ») : l'écran propre d'un site (`annoncesAncien`) restait en mémoire quand on passait, sans changer
//  d'onglet, des annonces d'un site à celles d'un autre. Ordinateur : écran eBay, puis Vinted › Annonces dans la colonne (et retour).
//    V1 eBay › Annonces = l'écran d'eBay · V2 Vinted › Annonces = le vrai écran, jamais l'ancien · V3 eBay › Annonces redemandé : l'écran d'eBay.
//  `BANC_DIST=…` `SHOTS=dossier`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), C = require('./clic-partout.cjs');
const OUT = process.env.SHOTS || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
let v = 0, r = 0; const dit = (ok, q, d = '') => { if (ok) v++; else r++; console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const etat = () => { const vis = (s) => [...document.querySelectorAll('.vrm-main ' + s)].some((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
  return { ancien: vis('[data-eg-retour]'), vrai: vis('[data-eg-ecran]'), ebay: /Réglages eBay/.test((document.querySelector('.vrm-main') || {}).innerText || '') }; };
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const o = await P.ouvrir(nav, { W: 1512, sombre: true, b: C.base(''), url: '/?tab=annonces&site=ebay', api: require('./_base-messages-stock.cjs').apiVolume });
  const photo = async (n) => { if (OUT) await o.pg.screenshot({ path: path.join(OUT, n + '.png') }); };
  try {
    await P.pret(o.pg); await C.attendreCharge(o.pg); await photo('0');
    const col = async (site) => { const e = o.pg.locator(`[data-n-laterale] [data-espace-site="${site}"][data-espace-onglet="annonces"]:visible`).first();
      if (!(await e.count())) { await o.pg.locator('[data-n-laterale] button').filter({ hasText: site === 'ebay' ? /^eBay/ : /^Vinted/ }).first().click(); } await e.click({ timeout: 8000 }); await o.pg.waitForTimeout(2500); };
    await col('ebay'); const e1 = await o.pg.evaluate(etat); await photo('1'); dit(!e1.vrai && !e1.ancien && e1.ebay, 'V1 eBay › Annonces : l’écran d’eBay', e1);
    await col('vinted'); const e2 = await o.pg.evaluate(etat); await photo('2'); dit(e2.vrai && !e2.ancien && !e2.ebay, 'V2 Vinted › Annonces : le vrai écran, jamais l’ancien', e2);
    await col('ebay'); const e3 = await o.pg.evaluate(etat); await photo('3'); dit(!e3.vrai && !e3.ancien && e3.ebay, 'V3 eBay › Annonces, encore : l’écran d’eBay', e3);
    dit(!o.erreurs.filter((e) => !/ResizeObserver|WebSocket/.test(e)).length, 'X aucune erreur', o.erreurs);
  } catch (e) { await photo('echec'); dit(false, 'le parcours se joue', String(e.message).split('\n').slice(0, 4)); }
  await nav.close().catch(() => {}); P.srv.close(); console.log(`\n${v} ✅ · ${r} ❌`); process.exitCode = r ? 1 : 0;
})();
