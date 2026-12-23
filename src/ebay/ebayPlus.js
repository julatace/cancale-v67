// ════════════════════════════════════════════════════════════════════════════
//  eBAY PLUS — les règles PURES des trois blocs (9 déc. 2026, lot ebay-plus) : src/ebay/EbayPlus.jsx les affiche.
//  Serveur : api/_lib/ebay-plus.js (routes `ventesreussies`, `absence*`, `code*` de api/ebay.js).
//  · Ventes réussies : des FAITS (vendues, médiane, fourchette, délai) — jamais un prix proposé (§3, 11 oct.).
//  · Mode absence : compte avec boutique seulement ; sinon le lien « Time away » de Seller Hub.
//  · Code promo : PUBLIC seulement, fin obligatoire, jamais sous le plancher (le serveur juge, l'écran redit).
//  Trois états partout : `undefined` en cours · `null`/erreur pas su · valeur lue.
// ════════════════════════════════════════════════════════════════════════════

// L'état d'une lecture (undefined = en cours ; une erreur = { erreur, reason }).
export function etatVentes(l) {
  if (l === undefined) return 'lecture';
  if (!l || l.erreur) return l && l.reason === 'scope' ? 'scope' : 'panne';
  if (l.acces === 'restreint') return 'restreint';
  if (l.acces === 'ok' && l.faits) return l.faits.n > 0 ? 'faits' : 'aucune';
  return 'panne';
}
export function etatAbsence(l) {
  if (l === undefined) return 'lecture';
  if (!l || l.erreur) return l && (l.reason === 'scope' || l.reason === 'jeton') ? 'scope' : 'panne';
  // (23 déc., ebay-parite) eBay n'a plus d'appel pour l'absence (retiré le 30 sept. 2022) : Seller Hub, et VRM en vacances.
  if (l.api === false) return 'seller-hub';
  if (l.boutique === false) return 'sans-boutique';
  if (l.boutique === true && typeof l.actif === 'boolean') return l.actif ? 'actif' : 'eteint';
  return 'panne';
}
export function etatCodes(l) {
  if (l === undefined) return 'lecture';
  if (!l || l.erreur) return l && (l.reason === 'scope' || l.reason === 'jeton') ? 'scope' : 'panne';
  return Array.isArray(l.codes) ? (l.codes.length ? 'codes' : 'aucun') : 'panne';
}
// Un code est-il encore actif (arrêtable) ?
export const codeArretable = (c) => !!c && /^(RUNNING|SCHEDULED|DRAFT)$/i.test(String(c.etat || ''));

// « Reconnecte eBay » se dit UNE fois sur la page : le premier bloc qui le constate le dit, les autres se taisent.
const _scope = { qui: null };
export function direReconnecte(id) {
  if (_scope.qui == null) _scope.qui = id;
  return _scope.qui === id;
}
export function oublierReconnecte(id) { if (_scope.qui === id) _scope.qui = null; }

// Un code tapé : majuscules, 4 à 15 lettres ou chiffres (la même règle que le serveur).
export const codePropre = (s) => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
export const codeValide = (s) => /^[A-Z0-9]{4,15}$/.test(String(s || ''));
// La date de fin (AAAA-MM-JJ, saisie) ⇒ ISO à 23:59 heure locale ; '' ⇒ null (obligatoire : rien ne part).
export function finIso(jour) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(jour || ''))) return null;
  const [a, m, j] = jour.split('-').map(Number);
  const d = new Date(a, m - 1, j, 23, 59, 0);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}
// La demande envoyée au serveur (pure). ⚠️ `visibilite` est toujours 'publique' : VRM ne pose pas de code privé.
export function demandeCodeApp({ code, type, valeur, finJour, listingIds }) {
  return { code: codePropre(code), type: type === 'montant' ? 'montant' : 'pct', valeur: String(valeur == null ? '' : valeur).replace(',', '.'),
    fin: finIso(finJour), visibilite: 'publique', listingIds: Array.isArray(listingIds) ? listingIds.map(String) : [] };
}
export const RAISONS_EXCLUE = Object.freeze(['pas-a-toi', 'sans-prix', 'sans-plancher', 'sous-plancher']);
