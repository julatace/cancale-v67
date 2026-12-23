// ═══════════════════════════════════════════════════════════════════════════
// LES LIENS QUE L'APP ÉCRIT VERS SES PROPRES ÉCRANS (13 déc., fix-liens-13dec)
// ═══════════════════════════════════════════════════════════════════════════
// Des « Voir », « M'y emmener » et lignes de Quoi de neuf menaient à un écran d'avant (`sales`, `catalog` : les tableaux
// saisis à la main), à une section de Paramètres que la coque ne sait pas ouvrir (`section=securite`), ou à un site que
// la tâche n'affiche plus (`?tab=ventes&site=ebay` ouvrait Ventes de TOUS les sites depuis le 20 nov.). Ici, la règle
// seule (aucun React) ; `scripts/audit-liens-ecrans.cjs` vérifie chaque `?tab=` écrit dans src/.

// Les écrans d'avant ⇒ l'écran d'aujourd'hui qui montre la même chose. Ils restent ouvrables par leur adresse tapée
// (rien n'est retiré), mais AUCUN lien de l'app ne doit y mener.
export const ECRANS_ANCIENS = Object.freeze({ sales: 'ventes', catalog: 'garage' });
// (19 déc., clic partout) `sales` (le tableau d'avant, saisi à la main : « Aucune vente · CA 0,00 € » chez un vendeur qui en a)
// ne s'ouvre plus, même par son adresse tapée ou une reprise : il mène à Ventes. `catalog` reste ouvrable (l'inventaire d'avant).
export const ECRANS_REDIRIGES = Object.freeze({ sales: 'ventes' });
export const ecranRedirige = (tab) => (typeof tab === 'string' && Object.prototype.hasOwnProperty.call(ECRANS_REDIRIGES, tab) ? ECRANS_REDIRIGES[tab] : null);
export const ecranActuel = (tab) => (typeof tab === 'string' && Object.prototype.hasOwnProperty.call(ECRANS_ANCIENS, tab) ? ECRANS_ANCIENS[tab] : tab);

// « Relier eBay » : UN seul endroit, Paramètres → Plateformes → Comptes eBay (c'est là qu'est « Reconnecter »).
export const LIEN_RELIER_EBAY = '?tab=settings&reglage=ebay';

// Les tâches qu'un site range, et les sites qui ont leur VUE (l'onglet du site, `plat_<site>`, src/navigationTache.js).
// (14 déc., intégration) Sans Messages : la liste unifiée garde déjà le site d'un lien (`?tab=messages&site=leboncoin` = ses
// conversations Leboncoin, la note des autres sites — `estTacheSite`), et c'est elle que touchent la notification captée
// (src/capteNotif/regle.js) et les offres Vestiaire. La rediriger vers l'ancienne liste du site perdait la liste unifiée (banc lbc-boite).
const TACHES = ['ventes', 'annonces', 'achats'];
const SITES_VUE = ['leboncoin', 'ebay', 'vestiaire'];
// `?tab=ventes&site=leboncoin` ⇒ la vue du site (comme l'onglet Leboncoin), sa section = la tâche. `null` : rien à changer
// (Vinted et « toutes » restent la tâche de tous les sites).
export function vueDuSite(tab, site) {
  if (!TACHES.includes(tab) || !SITES_VUE.includes(site)) return null;
  return { tab: 'plat_' + site, sub: tab };
}
