// ════════════════════════════════════════════════════════════════════════════
//  BANC « TOUCHER UNE VENTE DE TOUTES OUVRE QUELQUE CHOSE » (29 nov. 2026, lot finitions-29)
//
//  Ventes › Toutes mélange les sites (20 nov., « plus de sélecteur de plateforme »). Toucher une vente Vinted ouvrait sa fiche ;
//  toucher une vente Leboncoin, eBay ou Vestiaire ne faisait RIEN (elle posait un sous-écran que Ventes natif ne montre plus,
//  ou menait à « Commandes » eBay, qui EST Ventes). Ce banc touche CHAQUE rangée de « Toutes » (`data-toutes-vente`) à 390
//  (doigt) et 1512 (souris), clair et sombre, sur les données inventées du socle `_a11y.cjs` (aucune fx/), et exige :
//   T1. une boîte de dialogue visible s'ouvre (la fiche de la vente) en moins de 8 s ;
//   T2. elle se ferme (Échap ou sa croix) ;
//   T3. aucune erreur de page.
//  BANC_PORT, BANC_DIST, BANC_CAPTURES ; `node scripts/bancs/ventes-toutes-toucher.cjs`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const dialogues = (pg) => pg.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length);

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const tel = largeur < 700;
      const T = `${tel ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}`;
      await essaie(`${T} Ventes › Toutes`, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'ventes', attente: 6000 });
        try {
          const t = pg.locator('[data-colis-onglet-choix="toutes"]').filter({ visible: true }).first()   /* (5 déc.) le SEGMENT « Toutes » (la rangée du haut a aussi sa puce « Toutes ») */;
          await t.waitFor({ timeout: 60000 }); if (tel) await t.tap(); else await t.click();
          await pg.waitForSelector('[data-toutes-vente]', { timeout: 20000 });
          await pg.waitForTimeout(800);
          const lignes = await pg.$$eval('[data-toutes-vente]', (l) => [...new Set(l.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-toutes-vente') + '|' + e.getAttribute('data-toutes-id')))]);
          dit(lignes.some((x) => x.startsWith('leboncoin|')) && lignes.some((x) => x.startsWith('vinted|')), `${T} « Toutes » montre des ventes de plusieurs sites`, JSON.stringify(lignes));
          for (const cle of lignes) {
            const [site, id] = cle.split('|');
            const d0 = await dialogues(pg);
            const sel = `[data-toutes-vente="${site}"][data-toutes-id="${id}"]`;
            const cible = pg.locator(`${sel} .n-rangee-corps, tr${sel}`).filter({ visible: true }).first();
            await cible.scrollIntoViewIfNeeded().catch(() => {});
            if (tel) await cible.tap({ timeout: 8000 }); else await cible.click({ timeout: 8000 });
            const ouverte = await pg.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length > n, d0, { timeout: 8000 }).then(() => true, () => false);
            dit(ouverte, `${T} T1 toucher la vente ${site} ${id} ouvre sa fiche`);
            if (ouverte) await A.capture(pg, `ventes-toutes-${site}-${largeur}-${sombre ? 'sombre' : 'clair'}`);
            if (!ouverte) continue;
            await pg.keyboard.press('Escape');
            let fermee = await pg.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length <= n, d0, { timeout: 4000 }).then(() => true, () => false);
            if (!fermee) {
              const croix = pg.locator('[role="dialog"] [data-feuille-croix], [role="dialog"] .n-barre-retour, [role="dialog"] [aria-label="Fermer"]').filter({ visible: true }).first();
              if (await croix.count()) { if (tel) await croix.tap(); else await croix.click(); }
              fermee = await pg.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length <= n, d0, { timeout: 6000 }).then(() => true, () => false);
            }
            dit(fermee, `${T} T2 la fiche de la vente ${site} ${id} se ferme`);
            await pg.waitForTimeout(500);
          }
          dit(errs.length === 0, `${T} T3 aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); }
      });
    }
  } finally { await b.close(); A.srv.close(); }
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(n.ko ? 1 : 0);
}
main();
