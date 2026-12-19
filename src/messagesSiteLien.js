// ═══════════════════════════════════════════════════════════════════════════
// `?tab=messages&site=leboncoin` : LES CONVERSATIONS DE CE SITE (19 déc., clic partout)
// ═══════════════════════════════════════════════════════════════════════════
// Messages montre un seul fil « Toutes » (décision du 20 nov. : plus de sélecteur de plateforme), filtré par la rangée des
// sites (`useFiltreSites('messages')`, SON choix retenu sur l'appareil). Un lien qui nomme un site (notification, « Voir »,
// Leboncoin → Messages) ouvrait pourtant les conversations de TOUS les sites : le site du lien était perdu.
// Ici la règle seule (aucun React) : le lien pose une DEMANDE d'un coup ; l'écran la prend une fois, filtre sur CE site
// sans toucher au choix retenu, et un toucher sur la rangée des sites (ou « Tout voir ») la lève.
export const SITES_MESSAGES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);

// Le site que demande un lien vers Messages ; '' : aucun (tous les sites, comme avant).
export const siteMessagesDuLien = (tab, site) => (tab === 'messages' && SITES_MESSAGES.includes(site) ? site : '');

const DEMANDE = { site: '', at: 0 };
const FRAIS_MS = 60000;
export const EVT_SITE_MESSAGES = 'vrm:messages-site';

export function demanderSiteMessages(site, maintenant = Date.now()) {
  if (!SITES_MESSAGES.includes(site)) return false;
  DEMANDE.site = site; DEMANDE.at = maintenant;
  try { window.dispatchEvent(new Event(EVT_SITE_MESSAGES)); } catch (_) {}
  return true;
}

// Prendre la demande (une seule fois) : le site si elle est fraîche, sinon ''.
export function prendreSiteMessages(maintenant = Date.now()) {
  const s = DEMANDE.site && maintenant - DEMANDE.at >= 0 && maintenant - DEMANDE.at < FRAIS_MS ? DEMANDE.site : '';
  DEMANDE.site = ''; DEMANDE.at = 0;
  return s;
}

// Les sites montrés : le site du lien s'il y en a un, sinon le choix de la rangée.
export const sitesMontresMessages = (siteLien, sitesChoisis) => (siteLien ? [siteLien] : (Array.isArray(sitesChoisis) ? sitesChoisis : []));
