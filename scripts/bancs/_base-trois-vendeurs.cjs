// ══════════════════════════════════════════════════════════════════════════
//  TROIS VENDEURS INVENTÉS (31 déc. 2026) — banc familles-taille. Aucune donnée réelle (dépôt PUBLIC).
//    baskets    : chaussures (pointures, demi-pointures), une partie sans catégorie lue ;
//    vetements  : vêtements (lettres, chiffrées, W/L), enfants (mois, ans), des chaussures au même « 38 », accessoires, pas lues ;
//    livres     : livres, jeux, déco — aucune taille.
//  La FORME est celle mesurée : le dressing sans catégorie (`catalog_id` absent), la catégorie sous `vinted_item_details[id].codes.catalog_id`
//  (la page de l'annonce) et sous `transaction.order.items[0].catalog_id` (la commande) ; le catalogue = `{ at, corps }` (texte JSON).
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const N = require('./_base-neuf-comptes.cjs');
const C = (id, title, catalogs = []) => ({ id, title, catalogs });
const CATALOGUE = { catalogs: [
  C(1904, 'Femmes', [C(4, 'Vêtements', [C(10, 'Robes'), C(12, 'Hauts'), C(15, 'Pantalons')]), C(16, 'Chaussures', [C(2632, 'Baskets')]), C(1187, 'Accessoires', [C(20, 'Ceintures'), C(21, 'Foulards')])]),
  C(5, 'Hommes', [C(2050, 'Vêtements', [C(257, 'Jeans')]), C(1231, 'Chaussures', [C(1242, 'Baskets')])]),
  C(1193, 'Enfants', [C(1195, 'Vêtements pour filles', [C(1247, 'Robes')])]),
  C(2309, 'Divertissement', [C(2312, 'Livres', [C(2319, 'Romans'), C(2320, 'Bandes dessinées'), C(2321, 'Cuisine')]), C(3002, 'Jeux vidéo', [C(3026, 'Jeux Switch')])]),
  C(1918, 'Maison', [C(1934, 'Décoration', [C(1935, 'Vases')])]) ] };
// [titre, marque, catégorie (null = pas lue), taille, nombre]
const VENDEURS = {
  baskets: [['Dunk Low', 'Nike', 1242, '42', 6], ['Dunk Low', 'Nike', 1242, '42,5', 4], ['Samba OG', 'Adidas', 2632, '38.5', 5], ['Samba OG', 'Adidas', 1242, '38,5', 1], ['Gel-1130', 'Asics', 1242, '44', 3], ['550', 'New Balance', 1242, '41', 4], ['Air Max 1', 'Nike', null, '43', 5]],
  vetements: [['Robe Gaspard', 'Sézane', 10, 'S / 36 / 8', 4], ['Robe longue', 'Sézane', 10, 'XS / 34 / 6', 2], ['Pull marin', 'Saint James', 12, 'M', 3], ['Chemise', 'Lacoste', 12, 'XL', 2], ['Pantalon droit', 'Maje', 15, '38', 3], ['Jean 501', 'Levi’s', 257, 'W32 / L34', 3], ['Jean 501', 'Levi’s', 257, 'W30 / L32', 2],
    ['Robe à fleurs', 'Petit Bateau', 1247, '2 ans / 92 cm', 3], ['Robe à fleurs', 'Petit Bateau', 1247, '10 ans / 140 cm', 1], ['Body', 'Petit Bateau', 1247, '3 mois / 62 cm', 2], ['Baskets toile', 'Veja', 2632, '38', 2], ['Ceinture cuir', 'Maje', 20, 'Taille unique', 1], ['Foulard soie', 'Sézane', 21, '', 2], ['Veste', 'Carhartt', null, '38', 2]],
  livres: [['Le vent du large', '', 2319, '', 7], ['Tome 3', '', 2320, '', 5], ['Cuisine de saison', '', 2321, '', 2], ['Course de karts', 'Nintendo', 3026, '', 3], ['Vase en grès', '', 1935, '', 2]],
};
const ETATS = ['Très bon état', 'Bon état', 'Neuf sans étiquette'];
function base(qui) {
  const b = N.base({ n: 1, comptes: N.COMPTES.slice(0, 1), brouillons: false, masquees: 0 }), V = VENDEURS[qui], uid = N.COMPTES[0][0];
  const L = b.rows.find((r) => r.id === `harvest_${uid}_listings`), E = b.rows.find((r) => r.id === `harvest_${uid}_enligne`), modele = L.data.payload.items[0];
  const items = [], details = {}, m = b.main[0].data, fiches = {}; let id = 7800000000, num = 1;
  V.forEach(([title, brand, cat, taille, n], v) => { for (let i = 0; i < n; i++) { const x = id++;
    items.push({ ...modele, id: x, title, brand_title: brand, size_title: taille, status: ETATS[(v + i) % 3], price: { amount: String(12 + ((v * 7 + i * 3) % 60)) + '.0', currency_code: 'EUR' }, photo: { ...modele.photo, url: `https://images1.vinted.net/t/${x}/f800/p.jpeg?s=demo` } });
    if (cat) details[x] = { codes: { catalog_id: String(cat) }, description: '' };
    fiches[x] = { numero: String(num), num: String(num), accountId: uid, title, size: taille, numberedAt: modele.created_at_ts }; num++; } });
  L.data.nItems = items.length; L.data.payload = { items, pagination: { total_entries: items.length, current_page: 1, total_pages: 1 } };
  E.data.n = items.length; E.data.ids = items.map((x) => x.id); E.data.items = items.map((x) => ({ id: x.id, title: x.title }));
  m.vinted_annonce_numeros = { ...m.vinted_annonce_numeros, ...fiches };
  b.rows.push({ id: 'vinted_item_details', data: details }, { id: 'vinted_catalogue', data: { at: '2026-12-14T11:14:54.830Z', corps: JSON.stringify(CATALOGUE) } });
  // Ses ventes : la catégorie et la taille de la COMMANDE.
  const suite = V.flatMap(([title, , cat, taille, n]) => Array.from({ length: n }, () => [title, cat, taille])); let k = 0;
  const parTx = {};
  for (const r of b.rows) { if (!/^harvest_\d+_txn_/.test(r.id)) continue; const t = r.data && r.data.payload && r.data.payload.transaction; if (!t) continue; const [title, cat, taille] = suite[(k++ * 5) % suite.length];
    parTx[t.id] = title; t.item = { ...(t.item || {}), title }; t.order = { items: [{ catalog_id: cat, size_title: taille }] }; }
  for (const r of b.rows) if (/_orders_sold$/.test(r.id)) { const o = r.data.payload && (r.data.payload.my_orders || r.data.payload.orders); if (Array.isArray(o)) for (const x of o) if (parTx[x.transaction_id]) x.title = parTx[x.transaction_id]; }
  return b;
}
module.exports = { base, VENDEURS, CATALOGUE };
