// ════════════════════════════════════════════════════════════════════════════
//  LA BASE « NEUF COMPTES » (31 déc., v19-annonces) — INVENTÉE : neuf comptes Vinted dont un seul porte presque tout, trois
//  avec UNE annonce, cinq à zéro et pas relus depuis longtemps ; des masquées, des dormantes, des brouillons frais et des
//  brouillons « fantômes » (vus dans une lecture de 12 et 7 jours). Aucun nom ni nombre réel : le dépôt est public.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const J = require('./_comme-julien.cjs');
const JOUR = 86400000, HEURE = 3600000;
const MARQUES = [['Adidas', 'Samba OG blanche'], ['Nike', 'Air Max 90'], ['New Balance', '530 argent'], ['Asics', 'Gel-1130'], ['Puma', 'Speedcat'], ['Salomon', 'XT-6'], ['Vans', 'Old Skool'], ['Converse', 'Chuck 70'],
  ['Carhartt WIP', 'Veste Detroit'], ['Levi’s', '501 brut'], ['Sézane', 'Pull Gaspard'], ['Patagonia', 'Polaire Retro-X'], ['The North Face', 'Nuptse'], ['Lacoste', 'Polo piqué']];
const COULEURS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Bleu marine', 'Vert', 'Marron'];
// [identifiant, nom, annonces, heures depuis la lecture]
const COMPTES = [['901000001', 'vestiaire_du_nord', 85, 0.2], ['901000002', 'lea.friperie', 1, 6], ['901000003', 'atelier_sneakers', 1, 3], ['901000004', 'marius_shop', 1, 9],
  ['901000005', 'la.malle.bleue35', 0, 14 * 24], ['901000006', 'zoe_vend', 0, 15 * 24], ['901000007', 'chineur_du_dimanche', 0, 42 * 24], ['901000008', 'nina_b', 0, 12 * 24], ['901000009', 'pop.dressing', 0, 7 * 24]];

function base({ n = 85, comptes = COMPTES, brouillons = true, masquees = 10, ebay = false } = {}) {
  const b = J.base(), maintenant = Date.now(), m = b.main[0].data;
  const uidsAvant = b.accounts.map((a) => String(a.vinted_user_id));
  const modele = b.accounts[0];
  b.rows = b.rows.filter((r) => !/^harvest_\d+_(listings|enligne|profile|billing)$/.test(r.id) && !/^(lbc|ebay|vc)_/.test(r.id));
  b.accounts = comptes.map(([uid, login], i) => ({ ...modele, id: 'cpt-' + (i + 1), vinted_user_id: uid, login }));
  // les autres lignes du vendeur (ventes, achats, messages) suivent le premier compte
  const J0 = JSON.stringify(b.rows).split(uidsAvant[0]).join(comptes[0][0]); b.rows = JSON.parse(J0);
  const fiches = {}; let num = 101, id = 7700000000;
  const art = (i, plus = {}) => { const [marque, mod] = MARQUES[(i * i + i) % 7 === 0 ? 0 : i % MARQUES.length]; const x = id++;
    const quand = maintenant - ((i * 7) % 58 + 0.3) * JOUR;
    return { id: x, title: marque + ' ' + mod, brand_title: marque, size_title: String(36 + (i % 10)), color1: COULEURS[i % COULEURS.length], status: 'Très bon état', price: { amount: String(18 + (i * 11) % 95) + '.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: (i * 3) % 11, view_count: 14 + (i * 13) % 160, created_at_ts: new Date(quand).toISOString(),
      photo: { url: `https://images1.vinted.net/t/${x}/f800/p.jpeg?s=demo`, high_resolution: { timestamp: Math.floor(quand / 1000) } }, ...plus }; };
  comptes.forEach(([uid, login, k, h], c) => {
    const cap = new Date(maintenant - h * HEURE).toISOString(), items = [];
    for (let i = 0; i < (c === 0 ? n : k); i++) { const a = art(i + c * 3); items.push(a);
      if (i % 9 !== 5) { fiches[a.id] = { numero: String(num), num: String(num), accountId: uid, numberedAt: a.created_at_ts, title: a.title, photo: a.photo.url }; num++; } }
    if (c === 0) for (let i = 0; i < masquees; i++) items.push(art(200 + i, { is_hidden: true }));
    if (brouillons && c === 0) items.push(art(300, { is_draft: true, title: 'Manteau laine camel', brand_title: 'Sézane' }), art(301, { is_draft: true, title: 'Bottines cuir', brand_title: 'Jonak' }));
    // les « fantômes » : deux brouillons vides, vus dans une lecture de 12 et 7 jours
    if (brouillons && (c === 7 || c === 8)) items.push(art(310 + c, { is_draft: true, title: '', brand_title: '', size_title: '', price: { amount: '0.0', currency_code: 'EUR' }, photo: null, favourite_count: 0, view_count: 0 }));
    b.rows.push({ id: `harvest_${uid}_listings`, data: { uid, type: 'listings', capturedAt: cap, nItems: items.length, payload: { items, pagination: { total_entries: items.length, current_page: 1, total_pages: 1 } } } });
    const enl = items.filter((x) => !x.is_hidden && !x.is_draft);
    b.rows.push({ id: `harvest_${uid}_enligne`, data: { uid, capturedAt: cap, complet: true, n: enl.length, ids: enl.map((x) => x.id), items: enl.map((x) => ({ id: x.id, title: x.title })) } });
    b.rows.push({ id: `harvest_${uid}_profile`, data: { capturedAt: cap, payload: { user: { id: Number(uid), login, feedback_reputation: 1, ...(c < 2 ? { photo: { url: `https://images1.vinted.net/t/profil_${c}/f800/p.jpeg?s=demo`, thumbnails: [{ type: 'thumb100', url: `https://images1.vinted.net/t/profil_${c}/100x100/p.jpeg?s=demo` }] } } : {}) } } } });
  });
  m.vinted_annonce_numeros = fiches; m.vinted_used_numeros = Object.values(fiches).map((x) => Number(x.numero));
  m.vrm_plateformes_affichees = { sites: ['vinted', 'ebay'], at: new Date(maintenant - 3 * JOUR).toISOString() };
  delete m.vrm_retirer_partout;
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id)); if (ext) ext.data.vus = { vinted: Object.fromEntries(comptes.map(([uid]) => [uid, maintenant - 120000])) };
  // Deux sites mêlés : six annonces eBay, trois reliées par leur SKU (« VRM-{N°} »), trois seules sur eBay.
  if (ebay) b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'nord_vintage' }] } }, { id: 'ebay_listings', data: { capturedAt: maintenant - 600000, complet: true, items: Array.from({ length: 6 }, (_, i) => ({ itemId: String(256100000000 + i), sku: i < 3 ? 'VRM-' + (101 + i * 2) : '', title: MARQUES[i + 4].join(' '),
    listingStatus: 'Active', depuis: new Date(maintenant - (i + 1) * 7200000).toISOString(), price: String(40 + i * 9) + '.00', photo: 'https://i.ebayimg.com/images/g/demo' + i + '/s-l500.jpg' })) } });
  return b;
}
module.exports = { base, COMPTES, MARQUES };
