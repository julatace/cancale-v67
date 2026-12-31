// (4 déc., F9 argent-visuel) Argent · Mois a quatre onglets, un par question (src/natif/ecrans/ArgentMois.jsx) :
// vendu · gagne · declare · attends. Un banc qui mesure ce qu'un onglet porte le TOUCHE d'abord, comme Julien.
// Sur un build d'avant (pas d'onglet), rien n'est touché : le banc mesure l'écran tel qu'il était (référence avant/après).
'use strict';
async function toucherQuestion(pg, q) {
  const sel = `[data-v2-argent-mois] [role="radio"][data-arg-q="${q}"]`;
  let b = await pg.$(sel);
  if (!b) {
    // (9 déc., v4 au téléphone, maquette 12) Les questions vivent dans la feuille du « ⋯ » (`data-arg-v4-feuille`), comme Julien :
    // toucher le « ⋯ » de la barre, puis la rangée ; la feuille reste ouverte et montre le panneau de la question.
    if (!(await pg.$('[data-arg-v4]'))) return false;
    const r = `[data-arg-v4-feuille] [data-arg-q="${q}"]`;
    // (31 déc.) Le « ⋯ » est un menu ; la question s'ouvre dans SA feuille (`data-arg-v4-detail`) : une autre question = la refermer d'abord.
    if (await pg.locator(`[data-arg-v4-detail="${q}"] [data-arg-panneau-actif="${q}"]`).first().isVisible().catch(() => false)) return true;
    if (await pg.locator('[data-arg-v4-detail]:visible').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForSelector('[data-arg-v4-detail]', { state: 'hidden', timeout: 5000 }).catch(() => {}); }
    if (!(await pg.$(r).then((e) => e && e.isVisible()).catch(() => false))) {
      // (10 déc. après-midi) À l'ordinateur, le même « ⋯ » est posé à droite des pilules d'Argent (`data-arg-v4-plus`).
      // (banc robustesse) comme les deux autres clics : un ElementHandle (`rond.click()`) se détache quand l'écran Argent
      // remplace l'élément pendant le passage (copie cachée → écran vrai, « not attached to the DOM »). Un locator le re-résout
      // au moment du clic.
      const plus = pg.locator('[data-arg-v4-plus]').first();
      if (await plus.isVisible().catch(() => false)) await plus.click({ timeout: 10000 });
      else {
        const menu = pg.locator('[data-v4-rond="menu"]').first();
        if (await menu.count()) await menu.click({ timeout: 10000 });
        else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'argent' } })));
      }
      await pg.waitForSelector(r, { state: 'visible', timeout: 5000 }).catch(() => {});
    }
    if (!(await pg.$(r))) return false;
    if (await pg.$(`[data-arg-panneau-actif="${q}"]`)) return true;
    // (banc robustesse) l'écran remplace l'élément pendant le passage : un ElementHandle devient « not attached to the DOM ».
    // Un locator le re-résout au moment du clic.
    await pg.locator(r).first().click({ timeout: 10000 });
    await pg.waitForSelector(`[data-arg-panneau-actif="${q}"]`, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(300);
    return true;
  }
  if (await b.getAttribute('aria-checked') !== 'true') {
    // (banc robustesse) l'écran Argent remplace cet élément pendant le passage (copie cachée → écran vrai) : cliquer l'ElementHandle
    // `b` lève « Element is not attached to the DOM ». Un locator re-résout le bon élément au moment du clic.
    const loc = pg.locator(sel).first();
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    await loc.click({ timeout: 10000 });
    await pg.waitForFunction((s) => { const e = document.querySelector(s); return e && e.getAttribute('aria-checked') === 'true'; }, sel, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(300);
  }
  return true;
}
module.exports = { toucherQuestion };
