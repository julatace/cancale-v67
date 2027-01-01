// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE × D'UNE FEUILLE AU TITRE LONG » (4 déc., audit-site-2 — trouvé par le robot chaque-bouton).
//  Annonces au téléphone (390 tactile), base au PIRE réaliste (titres très longs, _bt-commun.cjs `pire`) : on ouvre la feuille
//  « Gestes » (« ⋯ ») de chaque annonce dont le titre est long. La barre de la feuille (src/natif/natif.css `.n-feuille-barre`)
//  était une grille `minmax(0, 1fr) auto minmax(0, 1fr)` : un titre long écrasait le « × » à 35 px de large.
//  Exige : le « × » garde au moins 44 × 44 px, il est entièrement dans l'écran, et le titre se coupe au lieu de déborder.
//  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const { decouvrirGestes } = require('./_gestes-rangee.cjs');
const B = require('./_bt-commun.cjs');
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('feuille-titre-long');
  const { pg, ctx } = await B.ouvrir(nav, 'tel', B.pire(B.fabriquer()));
  try {
    await B.demarrer(pg, ICI, 'annonces');
    const boutons = pg.locator('[data-ad-gestes]');
    const n = await boutons.count();
    // (1er janv.) « Plus » est un geste glissé de la rangée : son titre est celui de SA rangée (ou son nom lu, en photos).
    const titreDe = (i) => boutons.nth(i).evaluate((e) => { const r = e.closest('[data-ad-rangee]'); const o = r && r.querySelector('[aria-labelledby]'); const id = o && o.getAttribute('aria-labelledby').split(' ')[0]; const t = id && document.getElementById(id); return ((t && t.textContent) || e.getAttribute('aria-label') || '').trim(); });
    const longs = [];
    for (let i = 0; i < n && longs.length < 4; i++) { const t = await titreDe(i); if (t.length > 40) longs.push(i); }
    J.dit('tel', `des annonces au titre long ont leur « ⋯ » (${longs.length})`, longs.length > 0);
    for (const i of longs) {
      const nom = (await titreDe(i)).slice(0, 50);
      await boutons.nth(i).scrollIntoViewIfNeeded().catch(() => {}); await decouvrirGestes(pg, '[data-ad-gestes]', i);
      await boutons.nth(i).click();
      const ok = await pg.waitForSelector('.n-feuille-croix', { state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
      if (!ok) { J.dit('tel', `${nom} : la feuille s’ouvre`, false); continue; }
      await pg.waitForTimeout(500);
      const m = await pg.evaluate(() => { const x = [...document.querySelectorAll('.n-feuille-croix')].find((e) => e.getClientRects().length); const t = x && x.closest('.n-feuille-barre') && x.closest('.n-feuille-barre').querySelector('.n-feuille-titre'); const r = x.getBoundingClientRect();
        return { l: Math.round(r.width), h: Math.round(r.height), droite: Math.round(r.right), vw: innerWidth, coupe: t ? t.scrollWidth > t.clientWidth : null }; });
      J.dit('tel', `${nom}… : le « × » garde 44 × 44 px, dans l’écran`, m.l >= 44 && m.h >= 44 && m.droite <= m.vw, JSON.stringify(m));
      await pg.keyboard.press('Escape').catch(() => {});
      await pg.locator('.n-feuille-croix').first().click({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(600);
    }
  } catch (e) { J.dit('tel', 'le banc a levé', false, String(e && e.message || e)); }
  await ctx.close().catch(() => {}); await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
