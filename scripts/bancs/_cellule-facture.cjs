// (1er janv. 2027) LA FACTURE D'UNE VENTE, là où le vendeur la trouve aujourd'hui. Ventes → « Terminées » : à l'ordinateur la colonne
// « Facture » du tableau ; au téléphone la fiche de la vente (un toucher sur la rangée). `celluleFacture(pg, tx, { tel })` y mène en
// touchant l'écran comme lui et rend la cellule `[data-fa-cellule][data-fa-tx]` ; jamais un raccourci dans le code de l'app.
'use strict';
const dejaVuPro = (main, uids) => { main.vrm_comptes_pro = { vus: Object.fromEntries(uids.map((u) => ['vinted:' + u, Date.now()])) }; return main; };   // l'accueil « compte Pro » (une fois) déjà répondu
async function terminees(pg) {
  const cas = pg.locator('[data-vq-case="terminees"]').first();
  if (await cas.waitFor({ timeout: 12000 }).then(() => true, () => false)) {   // la pilule du téléphone, la case de l'ordinateur
    await cas.scrollIntoViewIfNeeded().catch(() => {}); await cas.click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1200); return;
  }
  const t = pg.locator('[data-vn="ventes"] .n-segmente [role="radio"], [data-vn="ventes"] .n-segmente button, .n-vt-segment .n-segmente [role="radio"], .n-vt-segment .n-segmente button').nth(2);
  await t.waitFor({ timeout: 20000 }).catch(() => {});
  await t.click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1200);
}
async function fermerFiche(pg) {
  for (let i = 0; i < 3 && await pg.locator('[data-fiche-paire]').count(); i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); }
}
async function celluleFacture(pg, tx, { tel = false } = {}) {
  const cel = pg.locator(`[data-fa-cellule][data-fa-tx="${tx}"]`).first();
  if (tel) {
    if (!(await pg.locator(`[data-fd-facture="page"] [data-fa-tx="${tx}"]`).count())) {
      await fermerFiche(pg);
      const r = pg.locator(`[data-toutes-id="${tx}"]`).first();
      await r.waitFor({ timeout: 15000 }).catch(() => {});
      await r.scrollIntoViewIfNeeded().catch(() => {});
      await r.click({ timeout: 8000 }).catch(() => {});
      await pg.locator('[data-fiche-paire]').first().waitFor({ timeout: 10000 }).catch(() => {});
    }
  }
  await cel.waitFor({ timeout: 15000 }).catch(() => {});
  await cel.scrollIntoViewIfNeeded().catch(() => {});
  return cel;
}
module.exports = { dejaVuPro, terminees, celluleFacture, fermerFiche };
