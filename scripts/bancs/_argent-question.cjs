// (4 déc., F9 argent-visuel) Argent · Mois a quatre onglets, un par question (src/natif/ecrans/ArgentMois.jsx) :
// vendu · gagne · declare · attends. Un banc qui mesure ce qu'un onglet porte le TOUCHE d'abord, comme Julien.
// Sur un build d'avant (pas d'onglet), rien n'est touché : le banc mesure l'écran tel qu'il était (référence avant/après).
'use strict';
async function toucherQuestion(pg, q) {
  const sel = `[data-v2-argent-mois] [role="radio"][data-arg-q="${q}"]`;
  const b = await pg.$(sel);
  if (!b) return false;
  if (await b.getAttribute('aria-checked') !== 'true') {
    await b.scrollIntoViewIfNeeded().catch(() => {});
    await b.click();
    await pg.waitForFunction((s) => { const e = document.querySelector(s); return e && e.getAttribute('aria-checked') === 'true'; }, sel, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(300);
  }
  return true;
}
module.exports = { toucherQuestion };
