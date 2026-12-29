// ── src/messages/lienBordereau.js — UN LIEN « BORDEREAU » SE PROUVE (29 déc., revue messages n° 25) ─────────────────────────
// Un lien écrit par l'ACHETEUR (« voici l'étiquette https://…/label.pdf ») n'est jamais un bordereau : VRM ne l'habille pas en
// « Bordereau trouvé », ne le met pas dans un bouton plein (hameçonnage). Un lien n'est « bordereau » que s'il vient d'un message
// de Vinted (évènement, ou message de l'équipe Vinted) ET que son domaine est celui de Vinted ou d'un transporteur connu.
// Les mots (« label », « colis », « .pdf ») ne décident plus seuls (§5 : rien par ressemblance).
const DOMAINES_SURS = ['vinted.fr', 'vinted.com', 'vinted.be', 'vinted.es', 'vinted.it', 'vinted.de', 'vinted.nl', 'vinted.pl', 'vinted.lt', 'vinted.cz',
  'vinted.at', 'vinted.lu', 'vinted.pt', 'vinted.co.uk', 'vinted.se', 'vinted.fi', 'vinted.dk', 'vinted.sk', 'vinted.hu', 'vinted.ro', 'vinted.gr', 'vinted.hr', 'vinted.ie', 'vinted.net',
  'mondialrelay.fr', 'mondialrelay.com', 'colissimo.fr', 'laposte.fr', 'laposte.net', 'chronopost.fr', 'relaiscolis.com', 'dpd.fr', 'dpd.com',
  'ups.com', 'inpost.fr', 'inpost.pl', 'inpost.eu', 'gls-france.com', 'gls-group.eu', 'dhl.com', 'dhl.fr', 'hermesworld.com', 'evri.com', 'packeta.com', 'zasilkovna.cz',
  'correos.es', 'poste.it', 'postnl.nl', 'bpost.be', 'dhl.de', 'deutschepost.de', 'royalmail.com', 'shopandgo.fr', 'pickup.fr'];
export function domaineSur(url) {
  let h = '';
  try { h = new URL(String(url || '')).hostname.toLowerCase(); } catch (_) { return false; }
  if (!h) return false;
  return DOMAINES_SURS.some((d) => h === d || h.endsWith('.' + d));
}
// Le lien est-il un bordereau MONTRABLE comme tel ? `motsBordereau` : l'ancienne lecture des mots ; `deVinted` : le message vient
// de Vinted (évènement ou équipe Vinted) — jamais un message d'un membre.
export function lienEstBordereau(url, motsBordereau, deVinted) {
  return motsBordereau === true && deVinted === true && domaineSur(url);
}
// Le domaine affiché à côté d'un lien neutre (« Ouvrir le lien ↗ · exemple.com »), pour qu'il se voie avant le toucher.
export function domaineDe(url) {
  try { return new URL(String(url || '')).hostname.replace(/^www\./i, ''); } catch (_) { return ''; }
}
