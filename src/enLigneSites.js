// ═══════════════════════════════════════════════════════════════════════════
//  LES ANNONCES EN LIGNE, SUR TOUS LES SITES — UNE RÈGLE (17 déc. 2026, lot stats-tous-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 17 déc. : « pour toutes les statistiques, pour les annonces, les impressions, tu prends absolument tous les
// sites. Si tu isoles une application, ça ne marchera jamais. »
// Mesuré avant ce lot : « Annonces en ligne » de la carte des chiffres (Aujourd'hui, Statistiques, Annonces), le taux
// d'écoulement 30 j (ventes de TOUS les sites ÷ annonces) et le widget de l'iPhone comptaient le dressing VINTED seul,
// présenté comme le total.
// La règle (pure, exécutée par scripts/audit-stats-tous-sites.cjs) :
//   · Vinted : le nombre de la coque (`liveStats.online`, la lecture complète la plus récente du dressing, règle
//     `<enligne-regle>`) — inchangé ; pas su (`null`) ⇒ Vinted manque ;
//   · Leboncoin, eBay, Vestiaire : la publication de l'écran Annonces (`vrm_vues_favoris.parSite`, l'état de CHAQUE
//     annonce par SA règle, src/articles/modele.js), si elle a moins de 24 h et est celle de CE compte VRM ; un site
//     que cette lecture n'a pas pu lire (`manqueSites`) ⇒ il manque ;
//   · publication absente ou trop vieille : un site dont la base PROUVE qu'il n'est pas utilisé (`sitesRelies[site]
//     === false`) n'est pas compté (rien à compter) ; sinon il manque, NOMMÉ (« au moins », jamais un total partiel
//     présenté complet, §5) ;
//   · aucun site su ⇒ `valeur: null` (« — »), jamais 0.
// Rend { valeur, partiel, manque: ['Leboncoin', …], parSite: { vinted, leboncoin, ebay, vestiaire } } où chaque site
// vaut un nombre (lu), `null` (pas su) ou `undefined` (pas utilisé).
// ═══════════════════════════════════════════════════════════════════════════
export const SITES_EN_LIGNE = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
export const NOM_SITE_EN_LIGNE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
export const PUB_ANNONCES_MAX_MS = 24 * 3600e3;

const entier = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);

// La publication d'Annonces est-elle utilisable (fraîche, avec ses sites) ?
export function publicationAnnoncesFraiche(pub, maintenant = Date.now()) {
  if (!pub || typeof pub !== 'object' || !pub.parSite || typeof pub.parSite !== 'object') return false;
  const at = Number(pub.at);
  return Number.isFinite(at) && maintenant - at >= -60000 && maintenant - at < PUB_ANNONCES_MAX_MS;
}

// vinted : nombre | null (pas su) ; pub : `lireVuesFavoris(owner)` | null ; sitesRelies : { leboncoin, ebay, vestiaire }
// (booléens prouvés par la base) | null | undefined (pas su).
export function enLigneTousSites({ vinted = null, pub = null, sitesRelies = null, maintenant = Date.now() } = {}) {
  const frais = publicationAnnoncesFraiche(pub, maintenant);
  const pasLus = frais && Array.isArray(pub.manqueSites) ? pub.manqueSites.map(String) : [];
  const parSite = {};
  const v = entier(vinted);
  parSite.vinted = v;
  for (const s of SITES_EN_LIGNE.slice(1)) {
    if (frais && pub.parSite[s] && !pasLus.includes(s)) { parSite[s] = entier(Number.isFinite(pub.parSite[s].nArticles) ? pub.parSite[s].nArticles : pub.parSite[s].n); continue; }
    if (frais && !pasLus.includes(s)) { parSite[s] = undefined; continue; }          // lu par Annonces : aucune annonce de ce site
    if (sitesRelies && typeof sitesRelies === 'object' && sitesRelies[s] === false) { parSite[s] = undefined; continue; }
    parSite[s] = null;
  }
  const manque = SITES_EN_LIGNE.filter((s) => parSite[s] === null).map((s) => NOM_SITE_EN_LIGNE[s]);
  const sus = SITES_EN_LIGNE.filter((s) => Number.isFinite(parSite[s]));
  if (!sus.length) return { valeur: null, partiel: false, manque, parSite };
  const valeur = sus.reduce((t, s) => t + parSite[s], 0);
  return { valeur, partiel: manque.length > 0, manque, parSite };
}
