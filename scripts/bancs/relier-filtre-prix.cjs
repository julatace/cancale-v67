// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE PRIX DU FILTRE GARDE SA VIRGULE » (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Achats → « Relier achats et ventes » → Filtres des achats → Prix « De … À … » (src/RelierGlisser.jsx). Les deux bornes étaient
//  des `type="number"` : « 12,50 » devenait « 1250 » et le filtre vidait la liste (« Rien dans ce filtre »).
//  À 390 (tactile) et 1512 : on tape « 12,50 » puis « 40,5 » ; le champ garde ce qui est tapé et la liste garde les achats
//  dont le prix est entre les deux (au moins un, pas zéro). Vendeur inventé, écritures interceptées.
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('relier-filtre-prix');
  for (const vue of ['tel', 'ordi']) {
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'achats');
      // Le vrai chemin : « Relier achats et ventes » (à l'ordinateur sur l'écran ; au téléphone sous « Plus : fournisseurs, délai, lots »).
      const entree = pg.locator('[data-glisser-ouvrir="achats"]:visible').first();
      if (!(await entree.count())) await pg.getByRole('button', { name: /^Plus : fournisseurs/ }).first().click({ timeout: 8000 }).catch(() => {});
      await pg.locator('[data-glisser-ouvrir="achats"]:visible').first().click({ timeout: 10000 }).catch(() => {});
      const f = pg.locator('[data-rf-filtres="achats"]');
      const vu = await f.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
      J.dit(vue, '« Relier achats et ventes » s’ouvre avec ses filtres d’achats', vu);
      if (!vu) continue;
      await f.click();
      const min = pg.locator('[data-rf-prix="min"]'), max = pg.locator('[data-rf-prix="max"]');
      await min.waitFor({ state: 'visible', timeout: 8000 });
      await min.click(); await pg.keyboard.type('12,50'); await max.click(); await pg.keyboard.type('40,5');
      await pg.waitForTimeout(600);
      const v = { min: await min.inputValue(), max: await max.inputValue() };
      J.dit(vue, 'les bornes gardent la virgule (« 12,50 », « 40,5 »)', v.min === '12,50' && v.max === '40,5', JSON.stringify(v));
      const voir = await pg.locator('[data-rf-voir]').first().innerText().catch(() => '');
      const n = Number((voir.match(/\d+/) || [])[0]);
      J.dit(vue, 'le filtre garde des achats (« Voir N », N > 0)', Number.isFinite(n) && n > 0, voir);
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
