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

// Ce que la route a répondu à « Libérer » : 'ok' (avec la date où la place resservira) · 'aucune' (ce compte n'avait
// pas de place : rien n'a changé) · 'ko' (pas su, refus, réseau : rien n'a changé).
export function issueLiberation(status, corps) {
  if (status === 200 && corps && corps.ok === true && Number.isInteger(corps.rang) && corps.rang >= 1) return { issue: 'ok', libreLe: typeof corps.libreLe === 'string' ? corps.libreLe : null };
  if (status === 404 && corps && corps.erreur === 'pas-de-place') return { issue: 'aucune' };
  return { issue: 'ko' };
}
