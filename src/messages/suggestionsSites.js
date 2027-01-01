// ── src/messages/suggestionsSites.js — LES SUGGESTIONS DE RÉPONSE, PAR SITE (23 déc., décision de Julien : « mettre l'agent IA que
// sur les messages eBay et pas sur Vinted et inversement ») ─────────────────────────────────────────────────────────────────────
// UNE clé, `vrm_suggestions_sites` : { v: 1, sites: { vinted?: bool, ebay?: bool }, comptes: { 'vinted:<id>': bool } }.
// Défaut = l'état d'avant : allumé là où des suggestions existaient (Vinted, et les puces de Leboncoin / Vestiaire), ÉTEINT sur eBay
// (rien n'y était proposé : jamais allumé par défaut). Un réglage du COMPTE l'emporte sur celui du site. La « Réponse proposée » et
// les puces d'une conversation ne s'affichent que si `suggestionsAllumees(reglage, site, compte)` dit oui. Aucun envoi ici.
// L'écran « Réglages Vinted / eBay » (nouvelle navigation) pose la clé par `poserSuggestions`.
export const SUGG_CLE = 'vrm_suggestions_sites';
export const SUGG_DEFAUT = Object.freeze({ vinted: true, ebay: false, leboncoin: true, vestiaire: true });
export function suggNormalise(o) {
  const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const sites = {}, comptes = {};
  const s0 = x.sites && typeof x.sites === 'object' ? x.sites : {};
  for (const k of Object.keys(SUGG_DEFAUT)) if (typeof s0[k] === 'boolean') sites[k] = s0[k];
  const c0 = x.comptes && typeof x.comptes === 'object' ? x.comptes : {};
  for (const [k, v] of Object.entries(c0)) if (/^(vinted|ebay|leboncoin|vestiaire):[\w.-]{1,64}$/.test(k) && typeof v === 'boolean') comptes[k] = v;
  return { v: 1, sites, comptes };
}
export function suggestionsAllumees(reglage, site, compte = '') {
  const R = suggNormalise(reglage);
  const s = String(site || '');
  const k = s + ':' + String(compte || '');
  if (compte && typeof R.comptes[k] === 'boolean') return R.comptes[k];
  if (typeof R.sites[s] === 'boolean') return R.sites[s];
  return SUGG_DEFAUT[s] === true;
}
// Pose le choix d'un site (ou d'un compte) : rend le NOUVEAU réglage (à écrire par `save(SUGG_CLE, …)`).
export function poserSuggestions(reglage, { site, compte = '', allume }) {
  const R = suggNormalise(reglage);
  if (!Object.prototype.hasOwnProperty.call(SUGG_DEFAUT, site) || typeof allume !== 'boolean') return R;
  if (compte) R.comptes[site + ':' + compte] = allume; else R.sites[site] = allume;
  return R;
}
// (31 déc., v20-reglages) LES PUCES (réponses rapides, des règles, sans IA) d'une question eBay : elles s'affichaient quel que soit
// l'interrupteur. Il les commande maintenant : coupé par LUI ⇒ aucune ; jamais touché ⇒ comme aujourd'hui (montrées, et l'écran le dit).
export function pucesAffichees(reglage, site, compte = '') {
  const R = suggNormalise(reglage), k = String(site) + ':' + String(compte || '');
  if (String(site) === 'ebay' && typeof R.sites.ebay !== 'boolean' && typeof R.comptes[k] !== 'boolean') return true;
  return suggestionsAllumees(reglage, site, compte);
}
// Le réglage rangé sur cet appareil (la clé est synchronisée) — pour les écrans qui n'ont pas `load`.
export const suggLuIci = () => { try { return JSON.parse(localStorage.getItem(SUGG_CLE) || 'null'); } catch (_) { return null; } };
