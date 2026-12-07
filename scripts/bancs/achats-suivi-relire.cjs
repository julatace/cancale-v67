// ═════════════════════════════════════════════════════════════════════════════
//  BANC « RELIRE MAINTENANT » DU SUIVI D'UN ACHAT (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Achats (1512) → la colonne des gestes → « Suivi du colis » (src/natif/ecrans/AchatsSuivi.jsx). « Relire maintenant » relit la frise
//  (src/ecrans/Comptabilite.jsx `lireFriseA`) ; sans n° de transaction lisible ni ligne transporteur, il ne lisait RIEN : bouton mort.
//  Exige, sur les dix premières lignes : chaque fois que « Relire maintenant » est montré, le toucher fait partir une lecture
//  (`harvest_…_suivi_…` ou `transp_…`) ; et au moins une fenêtre le montre (le geste n'a pas disparu partout).
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-suivi-relire');
  const { pg, ctx } = await B.ouvrir(nav, 'ordi', B.fabriquer());
  let lectures = 0;
  pg.on('request', (r) => { const u = decodeURIComponent(r.url()); if (r.method() === 'GET' && /\/rest\/v1\/app_data/.test(u) && /(_suivi_|id=eq\.transp_)/.test(u)) lectures++; });
  try {
    await B.demarrer(pg, ICI, 'achats');
    const gestes = pg.locator('[data-ak-geste="suivi"]');
    await gestes.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    const n = Math.min(10, await gestes.count());
    J.dit('ordi', `des lignes d’achat ont « Suivi du colis » (${n})`, n > 0);
    let montres = 0, morts = [];
    for (let i = 0; i < n; i++) {
      await gestes.nth(i).scrollIntoViewIfNeeded().catch(() => {});
      await gestes.nth(i).click();
      await pg.waitForSelector('[data-ak-frise]', { timeout: 8000 }).catch(() => {});
      await pg.waitForFunction(() => !document.querySelector('[data-ak-frise="lecture"]'), null, { timeout: 8000 }).catch(() => {});
      const r = pg.locator('[data-ak-rafraichir]');
      if (await r.count()) {
        montres++;
        const avant = lectures;
        await r.first().click();
        await pg.waitForTimeout(900);
        if (lectures === avant) morts.push(i);
      }
      await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(400);
    }
    J.dit('ordi', '« Relire maintenant » reste proposé quand il y a quelque chose à relire', montres > 0, `montré ${montres} fois`);
    J.dit('ordi', 'chaque « Relire maintenant » montré fait partir une lecture (aucun bouton mort)', !morts.length, morts.length ? `lignes sans lecture : ${morts.join(', ')}` : '');
  } catch (e) { J.dit('ordi', 'le banc a levé', false, String(e && e.message || e)); }
  await ctx.close().catch(() => {}); await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
