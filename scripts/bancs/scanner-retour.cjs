// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE SCANNER RAMÈNE OÙ ON ÉTAIT » (4 déc., chantier A4 audit-site-4).
//  Le robot chaque-bouton a vu : le bouton « Scanner » de la barre du haut, touché depuis Menu, Paramètres ou
//  « Brancher VRM », menait l'écran à Ventes (les colis y vivent : le scanner attend leur lecture) — et le refermer
//  SANS rien scanner laissait sur Ventes. Ici, sur le vrai build (vendeur inventé, rien n'écrit) :
//   S1 ouvert depuis l'écran E puis fermé par sa croix ⇒ on est de retour sur E ;
//   S2 ouvert depuis E puis « retour » (geste du système) ⇒ on est sur E, le scanner fermé ;
//   S3 ouvert depuis Ventes puis fermé ⇒ on reste sur Ventes (rien ne bouge quand rien n'a été changé) ;
//   S4 Paramètres → Menu → Scanner → « retour » ⇒ Menu, scanner fermé ; « retour » encore ⇒ Paramètres (l'historique
//      n'a gardé aucune entrée en trop ni en moins) ; puis Menu → Annonces → « retour » ⇒ Menu (la navigation empile toujours).
//  VUES=tel,ordi   ECRANS=menu,settings   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,ordi').split(',');
const ECRANS = String(process.env.ECRANS || 'menu,settings').split(',');
(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  const J = B.journal('scanner-retour');
  const base = B.fabriquer({ annonces: 40 });
  try {
    for (const vue of VUES) {
      const { ctx, pg } = await B.ouvrir(nav, vue, base);
      await pg.addInitScript(() => { try { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('banc', 'NotAllowedError')); } catch (_) {} });
      const ouvert = () => pg.evaluate(() => document.documentElement.hasAttribute('data-scan-retrouver')).catch(() => false);
      const ouvrirScanner = async () => {
        const b = pg.locator('[data-n-tete-scanner]:visible').first();
        if (!(await b.count())) return false;
        await b.click(); for (let i = 0; i < 40 && !(await ouvert()); i++) await pg.waitForTimeout(150);
        await pg.waitForTimeout(1500);   // la coque passe à Ventes derrière (lecture des sources)
        return ouvert();
      };
      const attendreFerme = async () => { for (let i = 0; i < 40 && (await ouvert()); i++) await pg.waitForTimeout(150); await pg.waitForTimeout(1200); };
      for (const e of ECRANS) {
        await B.demarrer(pg, ICI, e); await pg.keyboard.press('Escape').catch(() => {});
        const depart = await B.ecranMonte(pg);
        J.dit(vue, `${e} : écran de départ monté`, depart === e, depart);
        // S1 — la croix
        let o = await ouvrirScanner(); J.dit(vue, `${e} : le scanner s'ouvre`, o);
        if (o) { await pg.locator('[data-scan-r-fermer]:visible').first().click().catch(() => {}); await attendreFerme();
          const apres = await B.ecranMonte(pg); J.dit(vue, `S1 ${e} : fermé par sa croix ⇒ de retour sur « ${e} »`, !(await ouvert()) && apres === e, 'écran : ' + apres); }
        // S2 — le retour du système
        await B.demarrer(pg, ICI, e); await pg.keyboard.press('Escape').catch(() => {});
        o = await ouvrirScanner();
        if (o) { await pg.goBack().catch(() => {}); await attendreFerme();
          const apres = await B.ecranMonte(pg); J.dit(vue, `S2 ${e} : « retour » ⇒ scanner fermé, de retour sur « ${e} »`, !(await ouvert()) && apres === e, 'écran : ' + apres); }
      }
      // S3 — depuis Ventes : rien ne bouge
      await B.demarrer(pg, ICI, 'ventes'); await pg.keyboard.press('Escape').catch(() => {});
      const o = await ouvrirScanner();
      if (o) { await pg.locator('[data-scan-r-fermer]:visible').first().click().catch(() => {}); await attendreFerme();
        const apres = await B.ecranMonte(pg); J.dit(vue, 'S3 ventes : fermé ⇒ on reste sur Ventes', apres === 'ventes', 'écran : ' + apres); }
      else J.dit(vue, 'S3 ventes : le scanner s\'ouvre', false);
      // S4 — l'historique reste juste
      await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {});
      await B.aller(pg, 'menu');
      const o4 = await ouvrirScanner();
      if (o4) {
        await pg.goBack().catch(() => {}); await attendreFerme();
        let e4 = await B.ecranMonte(pg); J.dit(vue, 'S4 Paramètres → Menu → Scanner → « retour » ⇒ Menu, scanner fermé', !(await ouvert()) && e4 === 'menu', 'écran : ' + e4);
        await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500);
        e4 = await B.ecranMonte(pg); J.dit(vue, 'S4 « retour » encore ⇒ Paramètres', e4 === 'settings', 'écran : ' + e4);
        await pg.goForward().catch(() => {}); await pg.waitForTimeout(1500);
        await B.aller(pg, 'annonces'); await pg.goBack().catch(() => {}); await pg.waitForTimeout(1500);
        e4 = await B.ecranMonte(pg); J.dit(vue, 'S4 puis Menu → Annonces → « retour » ⇒ Menu (la navigation empile toujours)', e4 === 'menu', 'écran : ' + e4);
      } else J.dit(vue, 'S4 le scanner s\'ouvre depuis Menu', false);
      await ctx.close();
    }
  } catch (e) { J.dit('-', 'le banc a tourné jusqu\'au bout', false, e && e.stack); }
  const ko = J.fin();
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
