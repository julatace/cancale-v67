// Une base eBay INVENTÉE pour les captures du téléphone (scripts/bancs/outils/vue-tel.cjs, PREP) : un compte relié, 24 annonces,
// 9 commandes. Rien de réel.
'use strict';
const M = [['Asics Gel-1130', '42'], ['New Balance 550', '37'], ['Nike Dunk Low', '40'], ['Salomon XT-4', '43'], ['Adidas Samba OG', '41'], ['Adidas Spezial', '39'], ['Nike Air Max 1', '44'], ['New Balance 2002R', '43']];
module.exports = (b) => {
  const h = (x) => new Date(Date.now() - x * 3600e3).toISOString();
  const items = Array.from({ length: 24 }, (_, i) => { const [m, t] = M[i % M.length]; return { itemId: String(110000000100 + i), title: `${m} taille ${t}`, price: (38 + (i * 9) % 90).toFixed(1), sku: 'VRM-' + (900 + i), depuis: h(20 + i * 30), observateurs: i % 5, photo: `https://i.ebayimg.com/images/g/demo${i}/s-l800.jpg`, url: 'https://www.ebay.fr/itm/' + (110000000100 + i) }; });
  const orders = Array.from({ length: 9 }, (_, i) => { const [m, t] = M[(i + 2) % M.length]; const v = (42 + i * 7).toFixed(2); return { orderId: '01-00' + i, creationDate: h(5 + i * 20), orderPaymentStatus: 'PAID', orderFulfillmentStatus: i < 4 ? 'NOT_STARTED' : 'FULFILLED', buyer: { username: 'acheteur_demo_' + i }, lineItems: [{ sku: 'VRM-' + (960 + i), title: `${m} taille ${t}`, legacyItemId: String(110000000300 + i) }], pricingSummary: { total: { value: v, currency: 'EUR' } } }; });
  b.rows.push({ id: 'ebay_listings', data: { items, complet: true, capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders, capturedAt: Date.now() } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'atelier_demo', type: 'particulier', site: 'FR' }] } });
};
