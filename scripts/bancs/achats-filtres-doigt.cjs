// ═════════════════════════════════════════════════════════════════════════════
//  BANC « FILTRES D'ACHATS AU DOIGT » (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Achats → « Filtres » au téléphone (390 tactile) : les puces (période, marque, prix…) mesuraient 34 px, « Effacer la recherche
//  et le filtre » 36 px. La règle de base des boutons, HORS couche, battait la règle tactile rangée dans la couche `vrm-natif`
//  (src/natif/ecrans/achats-colis.css), et le déroulant, en portail, n'est pas sous `.n-tt-tel` (src/natif/tableau.css).
//  Exige : chaque puce et « Effacer » ≥ 44 px de haut au doigt ; à 1512 (souris), les puces gardent 36 px.
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-filtres-doigt');
  const ouvrirFiltres = async (pg) => { await pg.locator('[data-ac-filtres-n]').first().click({ timeout: 10000 }); return pg.waitForSelector('.ac-puce', { timeout: 10000 }).then(() => true).catch(() => false); };
  const mesurer = (pg) => pg.evaluate(() => [...document.querySelectorAll('.ac-puce, [data-ac-filtres-effacer]')].filter((e) => e.getClientRects().length).map((e) => ({ q: e.getAttribute('data-ac-puce') || 'effacer', h: Math.round(e.getBoundingClientRect().height) })));
  for (const vue of ['tel', 'ordi']) {
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'achats');
      const ok = await ouvrirFiltres(pg);
      J.dit(vue, 'Achats → « Filtres » montre ses puces', ok);
      if (!ok) continue;
      let m = await mesurer(pg);
      if (vue === 'tel') {
        const petits = m.filter((x) => x.h < 44);
        J.dit(vue, `chaque puce fait au moins 44 px au doigt (${m.length})`, m.length > 0 && !petits.length, JSON.stringify(petits.slice(0, 6)));
        // Un filtre posé : « Effacer la recherche et le filtre » apparaît, au doigt lui aussi.
        await pg.locator('[data-ac-puce="periode:j7"]').click();
        await pg.waitForTimeout(600);
        if (!(await pg.locator('[data-ac-filtres-effacer]').count())) await ouvrirFiltres(pg);
        m = await mesurer(pg);
        const ef = m.find((x) => x.q === 'effacer');
        J.dit(vue, '« Effacer la recherche et le filtre » fait au moins 44 px au doigt', !!ef && ef.h >= 44, JSON.stringify(ef || null));
      } else {
        J.dit(vue, 'à la souris, les puces gardent 36 px (pas de grossissement)', m.length > 0 && m.filter((x) => x.q !== 'effacer').every((x) => x.h === 36), JSON.stringify(m.slice(0, 4)));
      }
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
