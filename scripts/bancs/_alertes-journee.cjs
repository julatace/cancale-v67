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
// (1er janv. 2027) AU TÉLÉPHONE, depuis la maquette v4 (9 déc.), la ligne des alertes n'est plus sur Aujourd'hui : elle est dans Messages
// (src/App.jsx, src/messages/FilFavoris.jsx), la même feuille. Un banc qui juge une CARTE d'alerte va donc la chercher là où le vendeur
// la trouve ; à l'ordinateur, rien ne change. Rend vrai si la feuille est ouverte.
async function ouvrirAlertesLaOuElles(pg, racine) {
  if ((pg.viewportSize() || { width: 1512 }).width < 744) {
    await pg.goto(racine + '/?tab=messages', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-tout-arrete], [data-alertes-ouvrir]', { state: 'attached', timeout: 30000 }).catch(() => {});
  }
  await ouvrirAlertesJournee(pg);
  return (await pg.locator('[data-alertes-feuille]').count()) > 0;
}
module.exports = { ouvrirAlertesJournee, ouvrirAlertesLaOuElles, fermerAlertesJournee };
