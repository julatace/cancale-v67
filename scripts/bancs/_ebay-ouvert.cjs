// (24 déc., lot ebay-lancement) eBay est FERMÉ à tous (PLATEFORMES_POUR_TOUS = ['vinted']) jusqu'à l'ouverture : un banc
// eBay sert donc la réponse d'abonnement d'un compte PROPRIÉTAIRE (le serveur rend `ouvertes` = les quatre), sinon l'écran
// eBay dit « Arrive bientôt ». À appeler APRÈS la route générique `**/api/**` (Playwright prend la dernière route d'abord).
async function ebayOuvertBanc(pg, extra = {}) {
  await pg.route(/\/api\/compte\?[^#]*mode=abonnement/, (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], ...extra }) }));
}
module.exports = { ebayOuvertBanc };
