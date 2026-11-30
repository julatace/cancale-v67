// ════════════════════════════════════════════════════════════════════════════
//  LES ALERTES D'AUJOURD'HUI SONT DANS UNE FEUILLE (30 nov., décision de Julien « ok fais tout ») — src/aujourdhui/AlertesGroupees.jsx.
//  Une ligne fixe « N choses à régler › » en tête d'Aujourd'hui ; chaque alerte (annonces disparues, forme de Vinted, extension,
//  vérification, gestes arrêtés, ordinateur éteint, lecture ancienne) est dans la feuille qu'elle ouvre, inchangée. Les bancs qui
//  jugent une alerte l'ouvrent d'abord : on juge la RÈGLE (l'alerte est joignable, son geste marche), pas sa place.
//    await ouvrirAlertesJournee(pg)   // idempotent : rien si la feuille est déjà ouverte
// ════════════════════════════════════════════════════════════════════════════
'use strict';
async function ouvrirAlertesJournee(pg, { attendre = 15000 } = {}) {
  try {
    if (await pg.locator('[data-alertes-feuille]').count()) return true;
    const b = pg.locator('[data-alertes-ouvrir]').first();
    await b.waitFor({ state: 'visible', timeout: attendre }).catch(() => {});
    if (!(await b.count())) return false;
    await b.click({ timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-alertes-feuille] [data-alertes-feuille-corps]', { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(500);
    return true;
  } catch (_) { return false; }
}
async function fermerAlertesJournee(pg) { try { if (await pg.locator('[data-alertes-feuille]').count()) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); } } catch (_) {} }
module.exports = { ouvrirAlertesJournee, fermerAlertesJournee };
