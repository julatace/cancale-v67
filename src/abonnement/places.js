// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, premier lancement) LES PLACES DES COMPTES VINTED, POUR L'ÉCRAN — règle pure, sans React ni lecture
// ════════════════════════════════════════════════════════════════════════════
//  Ce que le serveur a rendu (`/api/compte?mode=abonnement` → `comptesVinted.places` / `gelees`, migrations 064-065) et
//  les noms de SES comptes Vinted (`vinted_accounts`, un nom seulement — jamais une identité devinée).
//  `null` ⇒ « pas su » : AUCUN bouton « Libérer » (une lecture ratée ne libère ni n'accorde jamais rien).
// ════════════════════════════════════════════════════════════════════════════
const UID = /^[1-9][0-9]{0,19}$/;

// `x` : la réponse de l'abonnement ; `comptes` : [{ vinted_user_id, login }] (ou autre chose : pas de nom, l'identifiant).
// Rend `undefined` (rien à montrer : sans limite, ou pas une offre à places) · `null` (pas su) ·
// { places: [{ compte, nom, rang }], gelees: [{ rang, jusqua }] }.
export function lignesPlaces(x, comptes) {
  const c = x && typeof x === 'object' && x.comptesVinted && typeof x.comptesVinted === 'object' ? x.comptesVinted : null;
  if (!c || !Number.isInteger(c.plafond)) return undefined;
  if (!Array.isArray(c.places) || !Array.isArray(c.gelees)) return null;
  const noms = new Map((Array.isArray(comptes) ? comptes : []).filter((a) => a && a.vinted_user_id != null)
    .map((a) => [String(a.vinted_user_id), String(a.login || a.username || '').trim()]));
  const places = c.places.filter((p) => p && UID.test(String(p.compte)) && Number.isInteger(p.rang))
    .map((p) => ({ compte: String(p.compte), nom: noms.get(String(p.compte)) || '', rang: p.rang }));
  const gelees = c.gelees.filter((g) => g && Number.isInteger(g.rang) && Number.isFinite(Date.parse(g.jusqua || '')))
    .map((g) => ({ rang: g.rang, jusqua: g.jusqua }));
  return { places, gelees };
}

// (23 déc., parcours 9,99 € — « avec 7 comptes au retour à 9,99 € : rien n'est supprimé, et ce qui se passe est DIT ») LES COMPTES
// SANS PLACE : quand toutes les places de l'offre sont tenues (ou gelées 7 jours après une libération), un compte Vinted relié qui
// n'en a pas est refusé par le serveur à chaque geste (`decisionServeur`, raison 'comptes'), bordereaux exceptés. L'écran les NOMME.
// Places pas toutes prises ⇒ [] (le compte prendra une place libre à son premier geste : rien n'est refusé). « Pas su » ⇒ [].
// `l` : ce que rend `lignesPlaces` ; `plafond` : celui du serveur.
export function comptesSansPlace(l, comptes, plafond) {
  if (!l || !Array.isArray(l.places) || !Array.isArray(l.gelees) || !Number.isInteger(plafond) || plafond < 1) return [];
  if (l.places.length + l.gelees.length < plafond) return [];
  const pris = new Set(l.places.map((p) => p.compte));
  const vus = new Set();
  return (Array.isArray(comptes) ? comptes : []).filter((a) => a && UID.test(String(a.vinted_user_id)))
    .map((a) => ({ compte: String(a.vinted_user_id), nom: String(a.login || a.username || '').trim() }))
    .filter((a) => !pris.has(a.compte) && !vus.has(a.compte) && vus.add(a.compte));
}

// Ce que la route a répondu à « Libérer » : 'ok' (avec la date où la place resservira) · 'aucune' (ce compte n'avait
// pas de place : rien n'a changé) · 'ko' (pas su, refus, réseau : rien n'a changé).
export function issueLiberation(status, corps) {
  if (status === 200 && corps && corps.ok === true && Number.isInteger(corps.rang) && corps.rang >= 1) return { issue: 'ok', libreLe: typeof corps.libreLe === 'string' ? corps.libreLe : null };
  if (status === 404 && corps && corps.erreur === 'pas-de-place') return { issue: 'aucune' };
  return { issue: 'ko' };
}
