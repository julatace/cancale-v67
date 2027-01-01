// ── src/messages/propositionCle.js — la clé de « Réponse proposée » (module pur, exécuté par scripts/audit-revue-messages-29dec.cjs) ──
// (29 déc., revue messages n° 8 et 29) LA CLÉ DE LA PROPOSITION : tout ce qui la décide (le dernier message ENTIER et son auteur,
//    en ligne, vendue, prix, plancher, offres déjà faites, transaction, lot, rôle) — une donnée qui arrive après le fil (le dressing,
//    un prix mini posé) relance le calcul ; jamais un montant venu de données périmées.
export function cleProposition({ conv, messages = [], article = {}, enLigne = false, vendue = false, plancherC = null, dejaC = [], tx = '', lot = false, role = '' }) {
  const der = messages.length ? messages[messages.length - 1] : null;
  return JSON.stringify([String(conv), der ? String(der.texte) : '', der ? der.deMoi : '', enLigne === true, vendue === true, article && article.prix != null ? Number(article.prix) : null,
    plancherC == null ? null : Number(plancherC), (Array.isArray(dejaC) ? dejaC : []).join(','), String(tx || ''), lot === true, String(role || '')]);
}
