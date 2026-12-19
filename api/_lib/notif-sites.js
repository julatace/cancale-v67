// api/_lib/notif-sites.js
// ────────────────────────────────────────────────────────────────────────────
// (17 déc., « Notifications au choix », choix de Julien) UN INTERRUPTEUR PAR
// ÉVÉNEMENT ET PAR SITE — une règle, partagée par le serveur (api/_lib/push.js,
// `sendPushToAll`) et l'écran Réglages → Notifications → « Par site ».
//
// Rangé dans la ligne `push_prefs` (la même que les familles) :
//   `sites: { vente: { ebay: false }, offre: { leboncoin: false }, … }`
// Seul un `false` posé coupe : sans rien posé, TOUT sonne comme avant (le
// défaut = le comportement d'aujourd'hui). La famille décide d'abord
// (api/_lib/notif-textes.js) ; ce réglage ne peut que couper EN PLUS.
//
// Les sites proposés pour chaque événement sont ceux d'une SOURCE QUI EXISTE
// (inventaire : docs/passation/2026-12-17-notifications-accueil.md). Un site
// sans source n'a pas d'interrupteur : l'écran dit « pas encore possible ».
//
// L'émetteur dit l'événement et le site (`evt`, `site`, jamais envoyés au
// téléphone). Site inconnu (un e-mail de transporteur ne dit pas sur quel site
// l'achat a été fait) ⇒ l'événement ne se coupe que si TOUS ses sites sont
// coupés (il a éteint l'événement entier). Pur : aucune lecture, aucune écriture.
// ────────────────────────────────────────────────────────────────────────────

export const SITES_NOTIF = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];

export const EVENEMENTS_SITES = [
  // e-mail « Vendu » Vinted, extension (Vinted, Leboncoin, Vestiaire), e-mail Vestiaire / Leboncoin, commandes eBay.
  { id: 'vente', sites: ['vinted', 'ebay', 'leboncoin', 'vestiaire'] },
  // e-mail d'offre Vinted, extension (Vinted, Leboncoin, Vestiaire), meilleures offres eBay (veille eBay).
  { id: 'offre', sites: ['vinted', 'ebay', 'leboncoin', 'vestiaire'] },
  // code de retrait lu dans une conversation ou un e-mail Vinted, suivi Vinted d'un achat.
  { id: 'retirer', sites: ['vinted'] },
  // e-mail « Bordereau d'envoi » de Vinted.
  { id: 'bordereau', sites: ['vinted'] },
  // e-mail « Commande finalisée » de Vinted (l'argent arrive dans le porte-monnaie).
  { id: 'argent', sites: ['vinted'] },
];

const evtDe = (id) => EVENEMENTS_SITES.find((e) => e.id === id) || null;
const reglage = (prefs, evt) => {
  const s = prefs && typeof prefs === 'object' && prefs.sites && typeof prefs.sites === 'object' ? prefs.sites[evt] : null;
  return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
};

// L'interrupteur tel que l'écran le montre : `null` = pas de source sur ce site.
export function siteNotifActif(prefs, evt, site) {
  const e = evtDe(evt);
  if (!e || !e.sites.includes(site)) return null;
  return reglage(prefs, evt)[site] !== false;
}

// La décision du serveur. Un événement inconnu (ou absent) n'est jamais coupé ici.
export function decisionSite(prefs, evt, site) {
  const e = evtDe(evt);
  if (!e) return true;
  const r = reglage(prefs, evt);
  if (site && e.sites.includes(site)) return r[site] !== false;
  return e.sites.some((s) => r[s] !== false);
}

// Le réglage suivant après un toucher : `false` posé pour couper, retiré pour rallumer
// (la ligne reste petite et le défaut reste le défaut).
export function basculerSite(prefs, evt, site) {
  const p = prefs && typeof prefs === 'object' ? prefs : {};
  const tous = p.sites && typeof p.sites === 'object' ? { ...p.sites } : {};
  const r = { ...reglage(p, evt) };
  if (r[site] === false) delete r[site]; else r[site] = false;
  if (Object.keys(r).length) tous[evt] = r; else delete tous[evt];
  const suite = { ...p };
  if (Object.keys(tous).length) suite.sites = tous; else delete suite.sites;
  return suite;
}

// (17 déc., revue) L'interrupteur d'un ÉVÉNEMENT (une rangée, comme l'iPhone) : allumé si au moins un site sonne.
// L'éteindre pose `false` sur chacun de ses sites ; le rallumer retire le réglage de l'événement (tous ses sites, le défaut).
// La règle du serveur ne change pas : ce ne sont que des `false` par site.
export function evtNotifActif(prefs, evt) {
  const e = evtDe(evt);
  if (!e) return null;
  const r = reglage(prefs, evt);
  return e.sites.some((s) => r[s] !== false);
}
export function basculerEvt(prefs, evt) {
  const e = evtDe(evt);
  const p = prefs && typeof prefs === 'object' ? prefs : {};
  if (!e) return p;
  const tous = p.sites && typeof p.sites === 'object' ? { ...p.sites } : {};
  if (evtNotifActif(p, evt)) tous[evt] = Object.fromEntries(e.sites.map((s) => [s, false])); else delete tous[evt];
  const suite = { ...p };
  if (Object.keys(tous).length) suite.sites = tous; else delete suite.sites;
  return suite;
}
