// ── src/navigation/reglagesSites.js — LES RÉGLAGES PAR SITE (23 déc. 2026, décision de Julien) ─────────────────────────────────────
// Julien (23 déc.) : « toutes les fonctionnalités d'eBay dans eBay […] l'agent IA seulement sur les messages eBay et pas sur Vinted ».
// Dans la navigation « comme Boursorama » (src/navigation/espaces.js), le « ⋯ » de chaque espace porte « Réglages Vinted » / « Réglages
// eBay » : ce qui ne concerne QUE ce site (automatismes, réponses suggérées, prudence des comptes, étiquettes eBay…). Paramètres garde le
// général (compte VRM, langue, apparence, abonnement, parrainage…) et un lien par site.
//
// RÈGLES (scripts/audit-reglages-sites.cjs, avec mutations) :
//   · UN RÉGLAGE N'EXISTE QU'À UN ENDROIT : une rangée nommée ici sort de sa catégorie générale (src/parametres/categories.js,
//     src/parametres/categoriesV4.js) et n'est rendue que dans les réglages de SON site ;
//   · AUCUNE CLÉ NI VALEUR PERDUE : une rangée déplacée garde son `id`, son composant, ses `data-*` et donc ses clés de stockage et
//     leurs défauts — RIEN n'est réécrit. L'inventaire ci-dessous les nomme (clé, lecteur, défaut) pour que l'audit vérifie que chaque
//     clé est encore lue par son lecteur ;
//   · UN RÉGLAGE GLOBAL DEVENU PAR SITE GARDE SA VALEUR SUR CHAQUE SITE : les réponses suggérées (`vrm_suggestions_sites`) gardent le
//     défaut d'avant (Vinted allumé, eBay éteint — src/messages/suggestionsSites.js) ;
//   · ce qui sert à plusieurs sites (l'extension, les vacances de tous les sites, les offres automatiques par site, l'historique)
//     reste dans Paramètres : il n'a pas UN site.
// Inventaire de départ : src/parametres/categories.js (eBay : 'ebay', 'ebay-compte-ebay', 'ebay-automatismes', 'ebay-vente',
// 'ebay-recherches', 'ebay-etiquettes').

// Chaque rangée : { id (la rangée de src/ecrans/Reglages.jsx), cles: [{ cle, lecteur, defaut }] }. `cles` vide : la rangée ouvre un
// écran ou une feuille qui a SES clés (nommées dans `lecteur`) ; la garantie est alors que la rangée et sa cible ne changent pas.
const R = (id, cles = []) => Object.freeze({ id, cles: Object.freeze(cles.map((c) => Object.freeze(c))) });
export const REGLAGES_SITE = Object.freeze({
  vinted: Object.freeze([
    // Les réponses suggérées dans les conversations Vinted (interrupteur PAR SITE).
    R('suggestions-vinted', [{ cle: 'vrm_suggestions_sites', lecteur: 'src/messages/suggestionsSites.js', defaut: 'vinted: allumé' }]),
    // Les automatismes de l'extension sur Vinted (le panneau de l'extension, page automatisations).
    R('automatisations-ext', [{ cle: 'vinted_offres_auto', lecteur: 'src/automatisationsEtat.js', defaut: 'false' }]),
    // La prudence des comptes Vinted : sommeil, discrétion, santé.
    R('securite-comptes', [{ cle: 'vinted_account_labels', lecteur: 'src/SecuriteComptes.jsx', defaut: '{}' }]),
    R('discretion'),
    R('santecomptes', [{ cle: 'vinted_accounts_hidden', lecteur: 'src/SanteComptes.jsx', defaut: '[]' }]),
  ]),
  ebay: Object.freeze([
    R('suggestions-ebay', [{ cle: 'vrm_suggestions_sites', lecteur: 'src/messages/suggestionsSites.js', defaut: 'ebay: éteint' }]),
    R('ebay'),
    R('ebay-automatismes', [{ cle: 'vrm_ebay_auto_actif', lecteur: 'src/ecrans/Reglages.jsx', defaut: 'null (pas su)' }]),
    R('ebay-vente'),
    R('ebay-etiquettes'),
    R('ebay-recherches'),
    R('ebay-compte-ebay'),
  ]),
});
// Leboncoin et Vestiaire : leurs réglages propres arriveront avec leur ouverture (« Bientôt ») ; leur page dit « rien de propre à ce
// site pour l'instant » et renvoie à Paramètres (jamais une page vide sans phrase).
export const SITES_REGLAGES = Object.freeze(['vinted', 'ebay', 'leboncoin', 'vestiaire']);

// Les rangées NOUVELLES (n'existaient dans aucune catégorie avant le 23 déc.) : l'audit ne les cherche pas dans l'inventaire d'avant.
export const RANGEES_NOUVELLES = Object.freeze(['suggestions-vinted', 'suggestions-ebay']);

const SITE_DE = (() => { const m = {}; for (const s of Object.keys(REGLAGES_SITE)) for (const r of REGLAGES_SITE[s]) m[r.id] = s; return Object.freeze(m); })();
// Le site d'une rangée de réglage, ou '' (générale).
export const siteDuReglage = (id) => SITE_DE[String(id || '')] || '';
export const idsDuSite = (site) => (REGLAGES_SITE[site] || []).map((r) => r.id);
// Une rangée qui doit sortir des catégories générales (elle vit dans les réglages de son site).
export const estReglageDeSite = (id) => !!SITE_DE[String(id || '')];

// ── OUVRIR LES RÉGLAGES D'UN SITE ───────────────────────────────────────────────────────────────────────────────────────────────
// Le « ⋯ » d'un espace pose la demande puis ouvre Paramètres ; Paramètres (src/ecrans/Reglages.jsx) la lit au montage, ou sur
// l'événement s'il est déjà monté, et ouvre `site-<site>`. Une demande ne sert qu'une fois (`consommer`), et vieillit en 20 s (Paramètres se charge à la demande).
export const EVT_REGLAGES_SITE = 'vrm:reglages-site';
let demande = null;
export function demanderReglagesSite(site, maintenant = Date.now()) {
  demande = SITES_REGLAGES.includes(site) ? { site, at: maintenant } : null;
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVT_REGLAGES_SITE)); } catch (_) { /* rien */ }
}
export function demandeReglagesSite(consommer = false, maintenant = Date.now()) {
  const d = demande && maintenant - demande.at < 20000 ? demande.site : '';
  if (consommer) demande = null;
  return d;
}
// Les rangées du général qui MÈNENT aux réglages d'un site (Paramètres → Plateformes) : des liens, pas des réglages.
export const LIENS_REGLAGES_SITE = Object.freeze(SITES_REGLAGES.map((s) => 'reglages-' + s));
