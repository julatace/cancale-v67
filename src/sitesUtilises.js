// ── src/sitesUtilises.js — LES SITES QU'IL UTILISE, PROUVÉS (19 déc., lot onglets-sites) ─────────────────────────────────────
// Julien (19 déc.) : « pour les personnes qui ont que Vinted, faire un truc global ; pour les personnes qui ont plusieurs
// plateformes, des onglets de plateforme ». La barre du bas (src/ongletsChoix.js `regleOngletsSites`) a besoin de SAVOIR sur quels
// sites il vend. Rien n'est deviné ni pris de son choix « Où vends-tu ? » (un souhait n'est pas une preuve) : un site est UTILISÉ
// quand il est PROUVÉ —
//   · Vinted     : au moins un compte dans la table `vinted_accounts` (la lecture de la coque) ;
//   · Leboncoin  : des données lues par l'extension (`lbc_listings`, `lbc_ventes`, `lbc_accounts` — la sonde `sitesLus` d'App.jsx) ;
//   · Vestiaire  : des données lues (`vc_session`, `vc_listings`, `vc_ventes`) ;
//   · eBay       : un compte du registre relié par la connexion officielle (hors le principal sous-entendu), ou des données lues
//                  (`ebay_orders`, `ebay_listings`).
// « Pas su » ne vaut pas « non » (§5) : une lecture pas revenue ou ratée rend `null` — la barre garde alors son comportement d'avant.
// Module PUR : scripts/audit-onglets-sites.cjs l'exécute sur la matrice des profils et le mute.
export const SITES_PROUVABLES = Object.freeze(['ebay', 'leboncoin', 'vestiaire', 'vinted']);

//   vinted : undefined (on lit) · null (pas su) · [comptes]
//   lus    : undefined · null · { leboncoin, vestiaire, ebay } (booléens : la ligne existe)
//   ebay   : undefined · null · [comptes du registre] (un `implicite` n'est pas un compte relié)
// Rend null (pas su) ou la liste triée des sites prouvés ([] : aucun).
export function sitesUtilises({ vinted, lus, ebay } = {}) {
  if (!Array.isArray(vinted)) return null;
  if (!lus || typeof lus !== 'object') return null;
  const s = [];
  if (vinted.some((a) => a && a.vinted_user_id != null && String(a.vinted_user_id) !== '')) s.push('vinted');
  for (const site of ['leboncoin', 'vestiaire']) {
    if (lus[site] === true) s.push(site);
    else if (lus[site] !== false) return null;
  }
  const relie = Array.isArray(ebay) ? ebay.some((c) => c && typeof c === 'object' && !c.implicite) : null;
  if (lus.ebay === true || relie === true) s.push('ebay');
  else if (lus.ebay !== false || relie === null) return null;   // registre pas lu, aucune donnée : on ne sait pas
  return s.sort();
}

// (23 déc.) Les sites DÉJÀ prouvés, quand d'autres lectures ne sont pas revenues : les mêmes preuves que `sitesUtilises`, une lecture
// absente ne compte ni pour ni contre. Rend la liste triée (peut-être incomplète : « au moins ») — jamais un site deviné.
export function sitesAuMoins({ vinted, lus, ebay } = {}) {
  const s = [];
  if (Array.isArray(vinted) && vinted.some((a) => a && a.vinted_user_id != null && String(a.vinted_user_id) !== '')) s.push('vinted');
  const l = lus && typeof lus === 'object' ? lus : {};
  for (const site of ['leboncoin', 'vestiaire']) if (l[site] === true) s.push(site);
  if (l.ebay === true || (Array.isArray(ebay) && ebay.some((c) => c && typeof c === 'object' && !c.implicite))) s.push('ebay');
  return s.sort();
}
