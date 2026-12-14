// ── (9 déc. 2026, lot ebay-paiements-fideles) LE LIEN « FOURNITURES D'ENVOI » D'eBAY ─────────────────
// Un lien SIMPLE vers les fournitures d'expédition du marché eBay du vendeur. VRM n'achète RIEN, ne
// paie RIEN, n'ouvre aucun panier : c'est un lien externe (nouvel onglet), le vendeur décide chez eBay.
// (§2.8 : sur eBay, VRM n'achète jamais une étiquette — ce lien n'en vend pas non plus en son nom.)
//   · eBay.com : la boutique officielle d'eBay « eBay Shipping Supplies » (/str/ebayshippingsupplies) ;
//   · les autres marchés : aucune boutique officielle connue ⇒ la recherche « fournitures d'envoi »
//     SUR CE marché (jamais un autre pays, jamais un vendeur tiers choisi par VRM).
// ⚠️ NON MESURÉ : les adresses n'ont pas pu être ouvertes depuis la session (réseau fermé).
const RECHERCHE = Object.freeze({
  'www.ebay.fr': 'fournitures emballage expédition',
  'www.ebay.co.uk': 'shipping supplies',
  'www.ebay.de': 'Versandmaterial',
  'www.ebay.it': 'materiale per spedizioni',
  'www.ebay.es': 'material de envío',
});
export const BOUTIQUE_OFFICIELLE = Object.freeze({ 'www.ebay.com': 'https://www.ebay.com/str/ebayshippingsupplies' });
export function lienFournituresEbay(domaine) {
  const d = String(domaine || 'www.ebay.fr').toLowerCase();
  if (BOUTIQUE_OFFICIELLE[d]) return BOUTIQUE_OFFICIELLE[d];
  const q = RECHERCHE[d] ? d : 'www.ebay.fr';
  return `https://${q}/sch/i.html?_nkw=${encodeURIComponent(RECHERCHE[q])}`;
}
