// ════════════════════════════════════════════════════════════════════════════
// (12 déc., lot ebay) LE MESSAGE D'ÉCHEC DE LA ROUTE eBAY, DANS LA LANGUE DU VENDEUR.
// La route (`api/ebay.js`) écrit ses messages en français, pose le CODE de la phrase (`codeTexte`, 24 déc.) et rend une RAISON stable (`reason`) : `quota` (eBay limite les
// demandes), `reconnecter` (connexion refusée), `scope` (droit pas accordé), `injoignable`, `abonnement`, `not-connected`.
// Le TEXTE est choisi ici, côté app, par `tr()` (clés `ebt.panne.{raison}` et `.geste`, src/i18n/langues/<l>/ebaytableau.js) :
//   · hors français : la raison connue ⇒ le texte traduit (jamais du français dans une autre langue) ;
//   · en français : le message de la route, qui est le plus précis (il nomme ce qui n'a pas été lu) ;
//   · une raison inconnue, ou une réponse illisible : le message de la route tel quel, sinon `repli`.
// Pure : `traduire(cle)` rend le texte ou null quand la clé n'existe pas (aucune clé inventée).
// ════════════════════════════════════════════════════════════════════════════
export const RAISONS_TRADUITES = Object.freeze(['quota', 'reconnecter', 'scope', 'injoignable', 'abonnement', 'not-connected']);
export function messageServeurEbay(j, { langue = 'fr', traduire = () => null, repli = '' } = {}) {
  const brut = j && typeof j.error === 'string' && j.error.trim() ? j.error.trim() : '';
  const r = j && typeof j.reason === 'string' ? j.reason : '';
  // (24 déc., ebay-traduction) LA PHRASE EXACTE : la route pose `codeTexte` (api/_lib/ebay-textes.js, refabriqué par
  // scripts/ebay-textes-serveur.cjs) ⇒ hors français, la clé `ebs.<code>` dit la même phrase dans la langue. Elle passe
  // AVANT la raison (plus précise) ; un code sans clé retombe sur la raison, puis sur le message de la route.
  const c = j && typeof j.codeTexte === 'string' && /^[A-Za-z0-9]+$/.test(j.codeTexte) ? j.codeTexte : '';
  if (langue !== 'fr' && c) { const t = traduire('ebs.' + c); if (t) return t; }
  if (langue !== 'fr' && RAISONS_TRADUITES.includes(r)) {
    const t = traduire('ebt.panne.' + r), g = traduire('ebt.panne.' + r + '.geste');
    if (t) return g ? t + ' ' + g : t;
  }
  return brut || repli;
}
// La réponse de la route, son `error` remplacé par le message dans la langue (le message de la route gardé dans `detail`).
export function reponseTraduiteEbay(j, opts) {
  if (!j || typeof j !== 'object' || j.ok !== false) return j;
  const m = messageServeurEbay(j, opts);
  return m && m !== j.error ? { ...j, error: m, detail: j.detail || j.error || '' } : j;
}
