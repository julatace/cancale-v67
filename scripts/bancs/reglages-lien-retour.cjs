// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES : LE RETOUR RAMÈNE D'OÙ L'ON VIENT » (4 déc., chantier A4 audit-site-4).
//  Le robot chaque-bouton (Menu → « Langue ») : au téléphone, la page « Apparence et langue » ouverte PAR UN LIEN prenait une
//  entrée d'historique (contre la règle du 23 nov., src/ecrans/Reglages.jsx) : il fallait trois « retour » (panneau,
//  catégorie, Paramètres) pour revenir au Menu, le premier ne changeait rien à l'écran.
//   L1 (9 déc., Menu v4 23 VALIDÉ : plus d'entrée « Langue » au Menu) la Langue reste joignable en DEUX touchers depuis le
//      Menu — la carte du compte (Paramètres), puis « Apparence » : sa rangée « Langue » y est, avec la langue courante —,
//      un troisième ouvre SON panneau ; puis chaque « retour » change l'écran (aucun « retour » mort) et le Menu revient
//      en trois « retour » au plus ;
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
      const t1 = await toucher(pg.locator('[data-n-plus-entree="settings"]:visible').first());
      const t2 = t1 && await toucher(pg.locator('[data-categorie-ouvrir="apparence"]:visible').first());
      const langue = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0 && !x.closest('[hidden]'); const l = [...document.querySelectorAll('[data-reglage-id="langue"], [data-sous-ouvrir="langue"]')].find(vis); return l ? (l.textContent || '').replace(/\s+/g, ' ').trim() : ''; });
      let e = await etat(); J.dit(vue, 'L1 deux touchers depuis le Menu (carte, « Apparence ») ⇒ la rangée « Langue » visible, avec la langue courante', !!(t2 && e.ecran === 'settings' && /Français/.test(langue)), JSON.stringify({ t1, t2, e, langue }));
      const t3 = await toucher(pg.locator('[data-reglage-id="langue"]:visible, [data-sous-ouvrir="langue"]:visible').first());
      e = await etat(); J.dit(vue, 'L1 un troisième toucher ouvre le panneau « Langue »', t3 && e.ecran === 'settings' && /langue/.test(e.sous || ''), JSON.stringify(e));
      const pas = [];
      for (let i = 0; i < 3 && e.ecran !== 'menu'; i++) { const avant = JSON.stringify(e); await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500); e = await etat(); pas.push({ change: JSON.stringify(e) !== avant, e }); }
      J.dit(vue, 'L1 chaque « retour » change l’écran, le Menu revient en trois « retour » au plus', e.ecran === 'menu' && pas.every((x) => x.change), JSON.stringify(pas));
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
