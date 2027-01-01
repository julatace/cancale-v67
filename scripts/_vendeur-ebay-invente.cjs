// (1er janv. 2027) LE VENDEUR eBAY INVENTÉ, partagé par audit-ebay-de-a-a-z et le banc ebay-de-a-a-z : des commandes aux formes de
// `getOrders`, les totaux attendus comptés à la main. Décembre 2026 : 6 ventes, CA 580 €, reçu 520 € ; janvier 2027 : 2 ventes, CA 200 €.
const m = (v, c = 'EUR') => ({ value: String(v), currency: c });
// prix 100, port 5, frais 10 par défaut ; `du` : ce qu'eBay écrit dans totalDueSeller.
const cmd = (n, jour, du, x = {}) => ({ orderId: `00-00000-0000${n}`, creationDate: jour, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', _compte: 'principal',
  lineItems: [{ title: 'Article ' + n, quantity: 1, lineItemCost: m(100, x.dev) , ...(x.taxe ? { ebayCollectAndRemitTaxes: [{ taxType: 'VAT', amount: m(x.taxe) }] } : {}) }],
  pricingSummary: { priceSubtotal: m(x.prix || 100, x.dev), deliveryCost: m(5, x.dev), total: m(105, x.dev), ...(x.remise ? { priceDiscount: m(-x.remise) } : {}) },
  paymentSummary: { totalDueSeller: m(du, x.dev), payments: x.payee ? [{ paymentStatus: 'PAID', paymentDate: x.payee, amount: m(105, x.dev) }] : [] },
  ...(x.sansFrais ? {} : { totalMarketplaceFee: m(10, x.dev) }), ...(x.plus || {}) });
const JEU = () => [
  cmd(1, '2026-12-10T10:00:00Z', 100),                                                   // dû = articles                 ⇒ reçu 90, CA 100
  cmd(2, '2026-12-11T10:00:00Z', 105),                                                   // dû = articles + port          ⇒ 90, 100
  cmd(3, '2026-12-12T10:00:00Z', 90),                                                    // dû DÉJÀ net de frais          ⇒ 90, 100
  cmd(4, '2026-12-13T10:00:00Z', 95),                                                    // dû net, port dedans           ⇒ 90, 100
  cmd(5, '2026-12-14T10:00:00Z', 125, { taxe: 20 }),                                     // dû + port + taxe d'eBay       ⇒ 90, 100
  cmd(6, '2026-12-15T10:00:00Z', 80, { remise: 20 }),                                    // remise 20                     ⇒ 70, 80
  cmd(7, '2026-12-31T20:00:00Z', 100, { payee: '2027-01-02T09:00:00Z' }),                // payée le 2 janvier            ⇒ janvier
  cmd(8, '2026-12-31T23:30:00Z', 100),                                                   // 0 h 30 à Paris le 1er janvier ⇒ janvier
  cmd(9, '2026-12-16T10:00:00Z', 100, { plus: { orderPaymentStatus: 'PARTIALLY_REFUNDED' } }),   // à part, dite, de décembre
  cmd(10, '2026-12-17T10:00:00Z', 100, { plus: { orderPaymentStatus: 'FULLY_REFUNDED' } }),      // plus rien
  cmd(11, '2026-12-18T10:00:00Z', 100, { plus: { cancelStatus: { cancelState: 'CANCELED' } } }), // plus rien
  cmd(12, '2026-12-19T10:00:00Z', 100, { dev: 'GBP' }),                                  // livres : à part, dite
  cmd(13, '2026-12-20T10:00:00Z', 100, { sansFrais: true }),                             // frais pas lus : à part, dite
  cmd(1, '2026-12-10T10:00:00Z', 100),                                                   // la même, lue deux fois
  cmd(14, '2026-12-21T10:00:00Z', 100, { plus: { orderPaymentStatus: 'PENDING' } }),     // pas payée : pas une recette
];
module.exports = { cmd, JEU };
