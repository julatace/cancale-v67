// (26 déc., ro-prorata) L'APERÇU d'un changement (« tu paies X aujourd'hui, puis Y le … ») tel que le rend api/compte.js
// (`changer-plan` et `compte-vendeur` avec `apercu: true`), pour les bancs qui simulent la route. Montants inventés.
// `reponseApercu(corps, actuel, opts)` : le corps JSON de la réponse, ou null si la demande n'est pas un aperçu (le vrai geste).
'use strict';
const PRIX = { extension: [999, 9999], pro: [1999, 19999], illimite: [2499, 24999] };
const RANG = { extension: 1, pro: 2, illimite: 3 };
function reponseApercu(corps, actuel, { maintenant = Date.now(), fin = maintenant + 20 * 864e5, intervalle = 'month' } = {}) {
  if (!corps || corps.apercu !== true) return null;
  const iso = (t) => new Date(t).toISOString(), le = iso(fin), i = (iv) => (iv === 'year' ? 1 : 0);
  if (corps.plateforme && !corps.plan) return { ok: true, apercu: { sens: 'site', plan: actuel, site: corps.plateforme, aujourdhui: 0, prochain: { centimes: PRIX[actuel] ? PRIX[actuel][i(intervalle)] : 0, le, remise: 0 }, arretLe: null, suivantLe: iso(maintenant + 30 * 864e5) } };
  const iv = corps.intervalle === 'annuel' ? 'year' : corps.intervalle === 'mensuel' ? 'month' : intervalle;
  const base = { plan: corps.plan, planActuel: actuel, intervalle: iv, intervalleActuel: intervalle, dateProrata: Math.floor(maintenant / 1000), valideS: 600, prixGaranti: false, soldeReste: 0 };
  const puis = PRIX[corps.plan][i(iv)];
  const monte = iv === intervalle ? RANG[corps.plan] > RANG[actuel] : iv === 'year';
  if (corps.plan === actuel && iv === intervalle) return { ok: true, apercu: { sens: 'meme', plan: actuel, aujourdhui: 0 } };
  if (!monte) return { ok: true, apercu: { ...base, sens: 'descend', aujourdhui: 0, gardeJusquau: le, prochain: { centimes: puis, le, remise: 0 }, arretLe: null } };
  const nouveau = iv === intervalle ? Math.round(puis * 0.65) : puis, credit = Math.round(PRIX[actuel][i(intervalle)] * 0.65);
  return { ok: true, apercu: { ...base, sens: 'monte', aujourdhui: nouveau - credit, reporte: 0, credit, nouveau, solde: 0, montantVu: nouveau - credit, prochain: { centimes: puis, le: iv === intervalle ? le : iso(maintenant + 365 * 864e5), remise: 0 }, arretLe: null } };
}
module.exports = { reponseApercu };
