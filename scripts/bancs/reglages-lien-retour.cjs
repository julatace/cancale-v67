// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES : LE RETOUR RAMÈNE D'OÙ L'ON VIENT » (4 déc., chantier A4 audit-site-4).
//  Le robot chaque-bouton (Menu → « Langue ») : au téléphone, la page « Apparence et langue » ouverte PAR UN LIEN prenait une
//  entrée d'historique (contre la règle du 23 nov., src/ecrans/Reglages.jsx) : il fallait trois « retour » (panneau,
//  catégorie, Paramètres) pour revenir au Menu, le premier ne changeait rien à l'écran.
//   L1 Menu → « Langue » ⇒ Paramètres, panneau Apparence ; UN « retour » ⇒ Menu ;
//   L2 (rien ne régresse) Paramètres → toucher une catégorie → toucher un panneau : « retour » ⇒ la catégorie,
//      « retour » ⇒ Paramètres, la catégorie fermée (au téléphone : à l'ordinateur, catégories et panneau sont côte à côte).
//  VUES=tel,ordi   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,ordi').split(',');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('reglages-lien-retour');
  try {
    for (const vue of VUES) {
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const etat = () => pg.evaluate(() => { const r = document.querySelector('[data-parametres]'); return { ecran: document.querySelector('#vrm-contenu')?.dataset.ecran || '', sous: r ? r.getAttribute('data-sous-ecran-ouvert') : null, cat: r ? r.getAttribute('data-categorie-ouverte') : null }; });
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); if (!b) return false; if (vue.startsWith('tel')) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(1200); return true; };
      // L1
      await B.demarrer(pg, ICI, 'menu'); await pg.keyboard.press('Escape').catch(() => {});
      await toucher(pg.locator('[data-n-plus-entree="langue"]').first());
      let e = await etat(); J.dit(vue, 'L1 Menu → « Langue » ⇒ Paramètres, panneau Apparence ouvert', e.ecran === 'settings' && /apparence/.test(e.sous || ''), JSON.stringify(e));
      await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500);
      e = await etat(); J.dit(vue, 'L1 UN « retour » ⇒ Menu', e.ecran === 'menu', JSON.stringify(e));
      // L2 — la page POUSSÉE n'existe qu'au téléphone (à l'ordinateur, les catégories et le panneau sont côte à côte)
      if (vue.startsWith('tel')) {
      await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {});
      const cats = pg.locator('[data-categorie-ouvrir]:visible');
      const nCat = await cats.count();
      let fait = false;
      for (let i = 0; i < nCat && !fait; i++) {
        await toucher(cats.nth(i));
        const c = (await etat()).cat;
        const p = pg.locator('[data-sous-ouvrir]:visible').first();
        if (!c || !(await p.count())) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); continue; }
        await toucher(p); const e1 = await etat();
        if (!e1.sous) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); continue; }
        fait = true;
        await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500);
        let e2 = await etat(); J.dit(vue, `L2 Paramètres → catégorie « ${c} » → panneau « ${e1.sous} » ; « retour » ⇒ la catégorie`, e2.ecran === 'settings' && !e2.sous && e2.cat === c, JSON.stringify(e2));
        await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500);
        e2 = await etat(); J.dit(vue, 'L2 « retour » encore ⇒ Paramètres, catégorie fermée', e2.ecran === 'settings' && !e2.sous && !e2.cat, JSON.stringify(e2));
      }
      if (!fait) J.dit(vue, 'L2 une catégorie avec un panneau a été trouvée', false, 'catégories : ' + nCat);
      }
      await ctx.close();
    }
  } catch (e) { J.dit('-', 'le banc a tourné jusqu\'au bout', false, e && e.stack); }
  const ko = J.fin(); await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
