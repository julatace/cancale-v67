// ── src/admin/onglets/sources.js — lire un bloc d'une réponse de route, en trois états (§5) ─────────────────────────────
// `corps` : `undefined` (en lecture) · `{ erreur }` (la route a refusé ou n'a pas répondu) · la réponse.
// `champ(corps, 'inscrits')` → `undefined` en lecture, `null` si la route a échoué ou si le bloc est pas su, sinon le bloc.
export const champ = (corps, cle) => (corps === undefined ? undefined : !corps || corps.erreur ? null : corps[cle] == null ? null : corps[cle]);
export const raisonDe = (corps, cle) => (corps === undefined ? null : !corps ? 'base' : corps.erreur ? corps.erreur : (corps.raisons && corps.raisons[cle]) || 'base');
