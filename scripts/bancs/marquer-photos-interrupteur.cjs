// ════════════════════════════════════════════════════════════════════════════
//  BANC « MARQUER MES PHOTOS RÉPOND AU PREMIER TOUCHER » (4 déc., chantier A4 audit-site-4).
//  Le robot chaque-bouton (Menu → « Préparer mes photos ») : toucher l'interrupteur « Marquer mes photos » ne changeait rien à
//  l'écran — la valeur ÉTAIT enregistrée (éteint), mais l'interrupteur, relu du stockage, restait allumé jusqu'au toucher
//  suivant. Ici, sur le vrai build (vendeur inventé, rien n'écrit) : chaque toucher change l'interrupteur ET ce qui est
//  enregistré, dans le même sens. VUES=tel,ordi   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,ordi').split(',');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('marquer-photos-interrupteur');
  try {
    for (const vue of VUES) {
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      await B.demarrer(pg, ICI, 'menu'); await pg.keyboard.press('Escape').catch(() => {});
      await pg.locator('#vrm-contenu').getByText('Préparer mes photos', { exact: false }).first().click();
      await B.unePhoto(pg);
      await pg.waitForSelector('[data-ea-marquer]', { state: 'attached', timeout: 15000 }).catch(() => {}); await pg.locator('[data-na-reglages-photos] [data-na-pli-ouvrir]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(1500);   // la feuille fini de monter (un toucher pendant son glissement tombe à côté)
      const lire = () => pg.evaluate(() => { const e = document.querySelector('[data-ea-marquer]'); const i = e && e.querySelector('input'); let st = null; try { st = JSON.parse(localStorage.getItem('vrm_marquer_photos') || 'null'); } catch (_) {} return { ecran: i ? i.checked : null, attr: e && e.getAttribute('data-ea-marquer'), stocke: st && 'actif' in st ? st.actif : null }; });
      const v0 = await lire();
      J.dit(vue, 'au départ : allumé (son défaut), rien d\'enregistré', v0.ecran === true && v0.stocke === null, JSON.stringify(v0));
      for (const [n, voulu] of [[1, false], [2, true], [3, false]]) {
        if (vue.startsWith('tel')) { const b = await pg.locator('[data-ea-marquer] input').first().boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
        else await pg.locator('[data-ea-marquer] input').first().click({ force: true });
        await pg.waitForTimeout(600);
        const v = await lire();
        J.dit(vue, `toucher ${n} ⇒ ${voulu ? 'allumé' : 'éteint'} à l'écran ET enregistré`, v.ecran === voulu && v.attr === (voulu ? 'oui' : 'non') && v.stocke === voulu, JSON.stringify(v));
      }
      await ctx.close();
    }
  } catch (e) { J.dit('-', 'le banc a tourné jusqu\'au bout', false, e && e.stack); }
  const ko = J.fin(); await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
