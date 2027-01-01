// ════════════════════════════════════════════════════════════════════════════
//  BANC « MARQUER MES PHOTOS RÉPOND AU PREMIER TOUCHER » (4 déc., chantier A4 audit-site-4).
//  Le robot chaque-bouton (alors Menu → « Préparer mes photos », aujourd'hui « Créer une nouvelle annonce ») : toucher l'interrupteur « Marquer mes photos » ne changeait rien à
//  l'écran — la valeur ÉTAIT enregistrée (éteint), mais l'interrupteur, relu du stockage, restait allumé jusqu'au toucher
//  suivant. Ici, sur le vrai build (vendeur inventé, rien n'écrit) : chaque toucher change l'interrupteur ET ce qui est
//  enregistré, dans le même sens. VUES=tel,ordi   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,ordi').split(',');
const M = require('./_publier-monde.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('marquer-photos-interrupteur');
  try {
    for (const vue of VUES) {
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      // (1er janv. 2027) LE CHEMIN D'AUJOURD'HUI : depuis le 23 déc. (Julien : « quand je fais plus, ça peut pas être plutôt Créer une
      // annonce ? ») l'étape des photos s'ouvre par « Créer une nouvelle annonce » (sa rangée d'Aujourd'hui au téléphone, le bouton de la colonne à l'ordinateur) ; la tuile
      // « Photos » du Menu ouvre le Studio, et plus aucune rangée ne s'appelle « Préparer mes photos ».
      await B.demarrer(pg, ICI, 'journee'); await pg.keyboard.press('Escape').catch(() => {});
      await pg.locator('button[data-na-creer]:visible, [data-na-creer]:visible button').first().click({ timeout: 20000 });
      // (1er janv.) Les réglages des photos se montrent quand il y a une photo à régler : on en pose une (inventée).
      await pg.waitForSelector('input[data-ea-fichiers]', { state: 'attached', timeout: 15000 }); await pg.setInputFiles('input[data-ea-fichiers]', await M.photos(nav, 'chaussure', 1));
      await pg.waitForSelector('[data-na-reglages-photos]', { timeout: 20000 }).catch(() => {});
      await pg.waitForSelector('[data-ea-marquer]', { state: 'attached', timeout: 15000 }).catch(() => {}); await pg.locator('[data-na-reglages-photos] [data-na-pli-ouvrir]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(1500);   // la feuille fini de monter (un toucher pendant son glissement tombe à côté)
      const lire = () => pg.evaluate(() => { const e = document.querySelector('[data-ea-marquer]'); const i = e && e.querySelector('input'); let st = null; try { st = JSON.parse(localStorage.getItem('vrm_marquer_photos') || 'null'); } catch (_) {} return { ecran: i ? i.checked : null, attr: e && e.getAttribute('data-ea-marquer'), stocke: st && 'actif' in st ? st.actif : null }; });
      const v0 = await lire();
      J.dit(vue, 'au départ : allumé (son défaut), rien d\'enregistré', v0.ecran === true && v0.stocke === null, JSON.stringify(v0));
      for (const [n, voulu] of [[1, false], [2, true], [3, false]]) {
        if (vue.startsWith('tel')) { await pg.locator('[data-ea-marquer]').first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await pg.waitForTimeout(300); const b = await pg.locator('[data-ea-marquer] input').first().boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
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
