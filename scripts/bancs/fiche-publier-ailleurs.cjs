// ═════════════════════════════════════════════════════════════════════════════
//  BANC « PUBLIER AILLEURS DEPUIS LA FICHE » (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Annonces → une annonce → sa fiche (page poussée du natif, plan 18000) → « Ailleurs » (le geste de la fiche, sous « Choisir une
//  action » à l'ordinateur). La feuille « Publier ailleurs » (src/PublierAilleurs.jsx) prenait le voile commun `.vrm-ao-voile`
//  (9100) : elle s'ouvrait SOUS la fiche, invisible — le geste semblait mort.
//  Exige, à 390 (tactile) et 1512 : la feuille s'ouvre, et c'est ELLE qu'on touche en son centre (pas la fiche).
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('fiche-publier-ailleurs');
  for (const vue of ['tel', 'ordi']) {
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'annonces');
      await pg.getByText('Nike samba taille 36', { exact: true }).first().click({ timeout: 15000 });
      const geste = pg.locator('[data-fiche-publier-ailleurs]:visible').first();
      await pg.waitForTimeout(2000);
      if (!(await geste.count())) await pg.locator('[data-fd-actions-ouvrir]:visible').first().click({ timeout: 8000 }).catch(() => {});
      const vu = await pg.locator('[data-fiche-publier-ailleurs]:visible').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      J.dit(vue, 'la fiche propose « Ailleurs »', vu);
      if (!vu) continue;
      await pg.locator('[data-fiche-publier-ailleurs]:visible').first().click();
      const ouvert = await pg.waitForSelector('[data-publier-ailleurs] [role="dialog"]', { timeout: 10000 }).then(() => true).catch(() => false);
      J.dit(vue, '« Publier ailleurs » s’ouvre', ouvert);
      if (!ouvert) continue;
      await pg.waitForTimeout(800);
      const dessus = await pg.evaluate(() => { const d = document.querySelector('[data-publier-ailleurs] [role="dialog"]'); const q = d.getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, Math.min(q.top + 30, innerHeight - 4)); return e ? (d.contains(e) ? 'la feuille' : (e.closest('[role="dialog"]') || e).getAttribute('aria-label') || e.className.toString().slice(0, 50)) : null; });
      J.dit(vue, 'la feuille est AU-DESSUS de la fiche (c’est elle qu’on touche)', dessus === 'la feuille', String(dessus));
      if (process.env.SHOTS) await pg.screenshot({ path: require('path').join(process.env.SHOTS, `fiche-publier-ailleurs-${vue}.png`) });
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
