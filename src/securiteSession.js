// ── FERMER CETTE SESSION CHEZ SUPABASE (16 déc., securite-connexion) ─────────
// (17 déc., budget-ventes) Sortie telle quelle de src/securiteCompte.js, qui la réexporte : `authSignOut` (src/App.jsx) n'a
// besoin que d'elle, et l'importer de là-bas emportait les règles de l'écran Sécurité (journal, appareils) dans chaque ouverture.
// Règle pure, exécutée par scripts/audit-securite-connexion.cjs.

// (16 déc., securite-connexion) « Se déconnecter » fermait la session DANS CE NAVIGATEUR seulement : le jeton de
// renouvellement restait valable chez Supabase (des semaines), et une copie volée (ordinateur prêté, sauvegarde du
// navigateur) rouvrait le compte après la déconnexion. Désormais Supabase ferme AUSSI cette session (`scope=local` :
// CELLE-CI, pas les autres appareils ni la session à part de l'extension). `keepalive` : la demande part même si la
// page se recharge juste après. Au mieux : une panne ne retient pas la déconnexion locale (on ne garde jamais
// quelqu'un connecté parce que le réseau est coupé). Rend 'ok' · 'refuse' · 'injoignable'.
export async function fermerCetteSession({ fetch: f, url, apikey, jeton }) {
  if (!jeton || typeof f !== 'function') return 'refuse';
  try {
    const r = await f(`${url}/auth/v1/logout?scope=local`, { method: 'POST', keepalive: true, headers: { apikey, Authorization: `Bearer ${jeton}` } });
    if (r && (r.status === 204 || r.status === 200)) return 'ok';
    if (r && (r.status === 401 || r.status === 403)) return 'refuse';
    return 'injoignable';
  } catch (_) { return 'injoignable'; }
}
