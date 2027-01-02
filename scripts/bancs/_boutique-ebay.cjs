// UNE BOUTIQUE eBAY INVENTÉE, avec les cas qui faussent un chiffre (31 déc., v19-ebay). Aucune donnée réelle.
// `commandes(T0)` : la forme de `ebay_orders` (api/ebay.js). `vrai(orders, T0)` : le calcul INDÉPENDANT des règles de l'app, écrit
// d'après les décisions (CLAUDE.md §2.8, §5) et non d'après le code — le même que le SQL de vérification de la passation.
'use strict';
const J = 864e5, e = (v, c = 'EUR') => ({ value: Number(v).toFixed(2), currency: c }), iso = (t) => new Date(t).toISOString();
// [n°, âge en jours, articles, port payé par l'acheteur, port porté par le dû ?, frais (null = pas lus), envoi, paiement, annulation, devise]
const CAS = [
  ['01', 1, 45, 4.5, false, 5.4, 'NOT_STARTED', 'PAID', '', 'EUR'],          // à expédier, port chez eBay
  ['02', 2, 80, 6, true, 9.6, 'NOT_STARTED', 'PAID', '', 'EUR'],              // à expédier, le dû PORTE le port : retiré
  ['03', 5, 120, 0, false, 14.4, 'FULFILLED', 'PAID', '', 'EUR'],
  ['04', 12, 60, 4.5, false, null, 'FULFILLED', 'PAID', '', 'EUR'],           // frais pas lus : écartée et dite
  ['05', 20, 33.33, 0, false, 4.01, 'FULFILLED', 'PAID', '', 'EUR'],
  ['06', 25, 70, 0, false, 8.4, 'FULFILLED', 'FULLY_REFUNDED', '', 'EUR'],    // remboursée en entier : rien de vendu
  ['07', 26, 90, 0, false, 10.8, 'FULFILLED', 'PARTIALLY_REFUNDED', '', 'EUR'],// remboursée en partie : écartée et dite
  ['08', 28, 55, 0, false, 6.6, 'NOT_STARTED', 'PAID', 'CANCELED', 'EUR'],    // annulée, encore PAID
  ['09', 27, 65, 0, false, 7.8, 'FULFILLED', 'PAID', 'CANCEL_REJECTED', 'EUR'],// annulation REFUSÉE : une vente (27 j : à 29 j, elle sortait des 30 jours civils entre minuit et 1 h)
  ['10', 40, 100, 0, false, 12, 'FULFILLED', 'PAID', '', 'GBP'],              // livres, compte en euros : jamais convertie
  ['11', 75, 210, 0, false, 25.2, 'FULFILLED', 'PAID', '', 'EUR'],
  ['12', 200, 19.99, 0, false, 2.4, 'FULFILLED', 'PAID', '', 'EUR'],
];
const commandes = (T0) => CAS.map(([n, j, art, port, porte, frais, envoi, paie, annul, c]) => ({
  orderId: '07-1000' + n + '-00000', creationDate: iso(T0 - j * J - 3600e3), orderPaymentStatus: paie, orderFulfillmentStatus: envoi, buyer: { username: 'acheteur_' + n },
  ...(annul ? { cancelStatus: { cancelState: annul } } : { cancelStatus: { cancelState: 'NONE_REQUESTED' } }),
  lineItems: [{ lineItemId: 'l' + n, title: 'Article inventé ' + n, legacyItemId: '3400000000' + n, sku: n === '02' ? 'VRM-30' : '',   // une référence VRM, sa date de publication jamais lue : « N° à vérifier »
    quantity: 1, lineItemCost: e(art, c), lineItemFulfillmentInstructions: { shipByDate: iso(T0 + 2 * J) } }],
  pricingSummary: { priceSubtotal: e(art, c), deliveryCost: e(port, c), total: e(art + port, c) }, paymentSummary: { totalDueSeller: e(art + (porte ? port : 0), c), refunds: [] },
  ...(frais == null ? {} : { totalMarketplaceFee: e(frais, c) }), fulfillmentStartInstructions: [{ shippingStep: { shipTo: { fullName: 'Camille Exemple', contactAddress: { addressLine1: '1 rue des Essais', postalCode: '35260', city: 'Ville', countryCode: 'FR' } } } }],
}));
function vrai(T0, jours = Infinity) {
  let n = 0, ca = 0, frais = 0; const ecartees = [];
  for (const [id, j, art, , , f, , paie, annul, c] of CAS) {
    if (j + 1 / 24 > jours || paie === 'FULLY_REFUNDED' || annul === 'CANCELED') continue;
    if (paie === 'PARTIALLY_REFUNDED' || c !== 'EUR' || f == null) { ecartees.push(id); continue; }
    n++; ca += Math.round(art * 100); frais += Math.round(f * 100);
  }
  return { n, ca: ca / 100, frais: frais / 100, recu: (ca - frais) / 100, ecartees };
}
const NOMBRES = Object.freeze({ envoyer: 2, annulees: 2 });   // à expédier : 01 et 02 ; annulées ou remboursées en entier : 06 et 08
module.exports = { CAS, commandes, vrai, NOMBRES };
