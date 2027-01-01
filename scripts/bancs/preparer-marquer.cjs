// ═════════════════════════════════════════════════════════════════════════════
//  BANC « MARQUER MES PHOTOS » (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Le « + » → Photos ouvre « Préparer mes photos » (src/enAttente/EnAttente.jsx, `Creer`). Son interrupteur « Marquer mes
//  photos » relisait la mémoire juste après `M.save`, qui écrit en DIFFÉRÉ : l'écran montrait l'état d'AVANT (un toucher de
//  retard) — éteint, il restait affiché allumé ; retouché, il se rallumait en mémoire mais s'affichait éteint.
//  Ici, à 390 (tactile) et 1512 : quatre touchers sur la rangée ; après CHACUN, l'interrupteur a basculé ET dit ce qui est
//  rangé (`vrm_marquer_photos.actif`). Vendeur inventé (_base-volume.cjs), écritures interceptées.
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('preparer-marquer');
  for (const vue of ['tel', 'ordi']) {
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'annonces');
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:preparer-photos', { detail: {} })));
      await B.unePhoto(pg);
      await pg.waitForSelector('[data-ea-marquer]', { state: 'attached', timeout: 20000 }).catch(() => {}); await pg.locator('[data-na-reglages-photos] [data-na-pli-ouvrir]').first().click({ timeout: 4000 }).catch(() => {});
      const vu = await pg.waitForSelector('[data-ea-marquer]', { timeout: 20000 }).then(() => true).catch(() => false);
      J.dit(vue, '« Préparer mes photos » s’ouvre et montre « Marquer mes photos »', vu);
      if (!vu) continue;
      await pg.waitForTimeout(1500);
      const lire = () => pg.evaluate(() => { const r = document.querySelector('[data-ea-marquer]'); const i = r && r.querySelector('input'); let rangé = null; try { const v = JSON.parse(localStorage.getItem('vrm_marquer_photos') || 'null'); rangé = v && 'actif' in v ? !!v.actif : null; } catch (_) {} return { affiche: !!(i && i.checked), attr: r && r.getAttribute('data-ea-marquer'), rangé }; });
      let avant = await lire();
      for (let k = 1; k <= 4; k++) {
        await pg.locator('[data-ea-marquer] .n-rangee-titre').click();
        await pg.waitForTimeout(1500);   // l'écriture différée de l'app est faite
        const ap = await lire();
        J.dit(vue, `toucher ${k} : l’interrupteur bascule et montre ce qui est rangé`, ap.affiche !== avant.affiche && ap.rangé === ap.affiche && (ap.attr === 'oui') === ap.affiche, JSON.stringify({ avant: avant.affiche, ...ap }));
        avant = ap;
      }
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length;
  J.fin(); process.exit(ko ? 1 : 0);
})();
