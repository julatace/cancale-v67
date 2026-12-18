require('./_porte-banc.cjs');
const { ecranPret } = require('./_ecran-pret.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « VENDEUR eBay SEUL » (9 déc., Julien : VRM doit attirer les vendeurs qui
//  n'utilisent QUE eBay — docs/passation/2026-12-09-ebay-seul.md).
//  Un vendeur INVENTÉ : eBay connecté par l'API officielle, AUCUN compte Vinted,
//  Leboncoin ni Vestiaire, AUCUNE extension. Ses lignes sont servies à la forme que
//  la route eBay les range (api/ebay.js, api/_lib/ebay-tableau.js, ebay-gestion.js) :
//  `ebay_comptes`, `ebay_listings` (GetMyeBaySelling résumé : itemId, title, price,
//  currency, qty, sku VRM-{n°}, observateurs, depuis…), `ebay_orders` (Fulfillment
//  getOrders : orderId, creationDate, orderFulfillmentStatus, pricingSummary,
//  paymentSummary.totalDueSeller, totalMarketplaceFee, lineItems[], buyer…),
//  `ebay_versements` (dates, commandes, versements), `ebay_messages` (résumé), et la
//  route `/api/ebay` répond `messages` (GetMemberMessages), `offresrecues`
//  (GetBestOffers), `finances`, `status`.
//  CHAQUE écran monté (`tab===`) est rendu à 390 tactile et 1512, clair (et sombre
//  avec THEMES=clair,sombre) ; une capture par écran (`SHOTS=dossier`, à REGARDER).
//  On exige (la RÈGLE, jamais un libellé seul) :
//   E1  aucun écran principal ne parle de Vinted à ce vendeur (le mot « Vinted »
//       hors Réglages/Connexions/Extension/Communauté) ;
//   E2  l'extension n'est dite qu'à UN endroit (son écran, Réglages) : aucun
//       « installe l'extension » ailleurs, jamais en reproche ;
//   E3  Aujourd'hui compte les commandes eBay à expédier (les 2 titres ou leur nombre) ;
//   E4  Ventes montre les ventes eBay (chaque titre) ;
//   E5  Annonces montre les annonces eBay (des titres) ;
//   E6  Stock connaît les N° posés par le SKU VRM-{n°} des annonces eBay ;
//   E7  Argent : un chiffre d'affaires lu des ventes eBay (jamais « — » seul ni 0 €) — (10 déc.) en euros ronds aussi (« 378 € », Argent v4) ;
//   E8  Messages montre la question eBay ;
//   Q   aucun NaN/undefined/null, rien ne déborde, cibles 44 px au doigt, aucune erreur JS.
//  (17 déc., ebay-seul-aujourdhui) `SITE=leboncoin` / `SITE=vestiaire` : le MÊME vendeur, mais Leboncoin seul ou Vestiaire seul
//  (leurs lignes rangées par l'extension : `lbc_accounts/listings/ventes`, `vc_session/listings/ventes`) ; E1, E2, E10-E12 et S
//  valent pour les trois, E3-E8 sont propres à eBay. Pour les trois sites :
//   S1  Aujourd'hui : pas de cases « En attente / Disponible » (le porte-monnaie VINTED) chez un vendeur sans Vinted ;
//   S2  Aujourd'hui : une tuile de « Dernières ventes » sans photo porte la marque du site (un dessin), jamais une lettre seule ;
//   S3  Argent : pas de « hors chiffre d'affaires · Vinted » (cette rangée ne compte que les annulations Vinted) ;
//   S4  Argent : le vendu du mois n'est pas écrit deux fois (« Vendu en … » et le total du graphique, quand ils sont égaux) ;
//   S7  Aujourd'hui : « Dernières ventes » — chaque case peinte est une vente (3 ventes : 3 cases, jamais un 4e carré gris vide) ;
//   S5  (eBay) Aujourd'hui : pas de « Aucun bordereau à imprimer » quand des commandes eBay attendent ; LE bouton les dit et ouvre « À envoyer ».
//  `ECRANS=journee,ventes` / `LARGEURS=390` / `THEMES=clair` restreignent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const { INSPECTE } = require('./nouveau-vendeur.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4991;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const SITE_DEMANDE = ['leboncoin', 'vestiaire', 'vestiaire-passu'].includes(process.env.SITE) ? process.env.SITE : 'ebay';
// (17 déc., vestiaire-passu) `SITE=vestiaire-passu` : le vendeur Vestiaire seul dont AUCUNE vente n'a de montant versé lisible
// (pas de `montant` sellerEarning) — Argent doit dire « — » pour les finalisées, jamais « 0,00 € · 0 vente » (S6).
const PASSU = SITE_DEMANDE === 'vestiaire-passu';
const SITE = PASSU ? 'vestiaire' : SITE_DEMANDE;   // (17 déc.) le site du vendeur seul
const THEMES = liste('THEMES', 'clair');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000eb';
const SESSION = { access_token: 'jeton-ebay-seul', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'boutique.ebay@exemple.test' } };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');

let ko = 0;
const defauts = [];
const dit = (bon, quoi, det) => { if (!bon) { ko++; defauts.push(quoi + (det ? ' — ' + String(det).slice(0, 300) : '')); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

// ── LE VENDEUR eBay INVENTÉ ─────────────────────────────────────────────────
const now = Date.now(), H = 3600e3, J = 86400e3, iso = (t) => new Date(t).toISOString();
const CLE = 'b0b0b0b0b0b0b0b0', PSEUDO = 'atelier-sneakers-lyon';
const MOD = [['Nike', 'Air Max 90 blanche'], ['Adidas', 'Samba OG noire'], ['New Balance', '550 crème vert'], ['Asics', 'Gel-1130 argent'], ['Salomon', 'XT-6 grise'], ['Nike', 'Dunk Low Panda'], ['Puma', 'Suede Classic bleue'], ['Converse', 'Chuck 70 Hi noire'], ['Vans', 'Old Skool noire'], ['Reebok', 'Club C 85 blanche'], ['Adidas', 'Gazelle verte'], ['Nike', 'Air Force 1 blanche']];
const titre = (i) => `${MOD[i % MOD.length][0]} ${MOD[i % MOD.length][1]} taille ${39 + (i % 6)}`;
// GetMyeBaySelling résumé (api/ebay.js extraireItem) : prix en TEXTE, SKU « VRM-{n°} » sur les 8 premières.
const ANNONCES = Array.from({ length: 12 }, (_, i) => ({
  itemId: String(256700000100 + i), title: titre(i), price: (69 + i * 7).toFixed(2), currency: 'EUR', qty: '1', vendus: '0',
  vues: String(i % 5), observateurs: i % 5, sku: i < 8 ? `VRM-${i + 1}` : '', photo: '', depuis: iso(now - (3 + i * 4) * J), fin: iso(now + 27 * J), url: `https://www.ebay.fr/itm/${256700000100 + i}`,
}));
const VENDUS = ['Jordan 1 Mid Chicago taille 44', 'Yeezy Boost 350 Zebra taille 42', 'Air Max 1 Patta Waves taille 43', 'New Balance 990v5 grise taille 45', 'Onitsuka Tiger Mexico 66 taille 41'];
// Fulfillment getOrders (forme de la doc, comme ebay-lecture.cjs).
const commande = (k, { age, etat, prix, frais, sku, t, acheteur, paye = 'PAID' }) => {
  const id = `27-1240${k}-0${k}55${k}`;
  return {
    orderId: id, legacyOrderId: id, creationDate: iso(now - age), lastModifiedDate: iso(now - age + H),
    orderPaymentStatus: paye, orderFulfillmentStatus: etat, sellerId: PSEUDO,
    cancelStatus: { cancelState: 'NONE_REQUESTED', cancelRequests: [] },
    buyer: { username: acheteur, taxAddress: { countryCode: 'FR', postalCode: '69003' } },
    pricingSummary: { priceSubtotal: { value: prix.toFixed(2), currency: 'EUR' }, deliveryCost: { value: '6.90', currency: 'EUR' }, total: { value: (prix + 6.9).toFixed(2), currency: 'EUR' } },
    paymentSummary: { totalDueSeller: { value: (prix + 6.9).toFixed(2), currency: 'EUR' }, payments: [{ paymentMethod: 'EBAY', paymentStatus: 'PAID', paymentDate: iso(now - age + 60e3), amount: { value: (prix + 6.9).toFixed(2), currency: 'EUR' } }] },
    totalMarketplaceFee: { value: frais.toFixed(2), currency: 'EUR' },
    fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', minEstimatedDeliveryDate: iso(now - age + 3 * J), maxEstimatedDeliveryDate: iso(now - age + 5 * J), ebaySupportedFulfillment: false, shippingStep: { shippingCarrierCode: 'Colissimo', shippingServiceCode: 'FR_ColiposteColissimo', shipTo: { fullName: 'Acheteur Inventé', contactAddress: { addressLine1: '1 rue Imaginaire', city: 'Lyon', postalCode: '69003', countryCode: 'FR' } } } }],
    fulfillmentHrefs: etat === 'FULFILLED' ? [`https://api.ebay.com/sell/fulfillment/v1/order/${id}/shipping_fulfillment/1`] : [],
    lineItems: [{ lineItemId: `10${k}2233445566`, legacyItemId: String(256700000100 + t), title: VENDUS[k - 1], sku, quantity: 1, lineItemCost: { value: prix.toFixed(2), currency: 'EUR' }, total: { value: (prix + 6.9).toFixed(2), currency: 'EUR' }, lineItemFulfillmentStatus: etat === 'FULFILLED' ? 'FULFILLED' : 'NOT_STARTED', soldFormat: 'FIXED_PRICE', listingMarketplaceId: 'EBAY_FR', purchaseMarketplaceId: 'EBAY_FR', lineItemFulfillmentInstructions: { shipByDate: iso(now - age + 3 * J), guaranteedDelivery: false } }],
  };
};
const COMMANDES = [
  commande(1, { age: 3 * H, etat: 'NOT_STARTED', prix: 118, frais: 15.4, sku: 'VRM-9', t: 12, acheteur: 'marc_l69' }),
  commande(2, { age: 26 * H, etat: 'NOT_STARTED', prix: 92, frais: 12.1, sku: 'VRM-10', t: 13, acheteur: 'sophie.b' }),
  commande(3, { age: 4 * J, etat: 'FULFILLED', prix: 140, frais: 18.2, sku: 'VRM-11', t: 14, acheteur: 'kev_sneak' }),
  commande(4, { age: 9 * J, etat: 'FULFILLED', prix: 85, frais: 11.3, sku: 'VRM-12', t: 15, acheteur: 'julie_m' }),
  commande(5, { age: 16 * J, etat: 'FULFILLED', prix: 76, frais: 10.2, sku: '', t: 16, acheteur: 'paul.r' }),
];
const VERS = (c, j) => ({ net: (Number(c.paymentSummary.totalDueSeller.value) - Number(c.totalMarketplaceFee.value)).toFixed(2), frais: c.totalMarketplaceFee.value, devise: 'EUR', versement: iso(now - j * J), statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 0 });
const VERSEMENTS = {
  dates: { [COMMANDES[2].orderId]: iso(now - 2 * J).slice(0, 10), [COMMANDES[3].orderId]: iso(now - 7 * J).slice(0, 10), [COMMANDES[4].orderId]: iso(now - 14 * J).slice(0, 10) },
  commandes: { [COMMANDES[2].orderId]: VERS(COMMANDES[2], 2), [COMMANDES[3].orderId]: VERS(COMMANDES[3], 7), [COMMANDES[4].orderId]: VERS(COMMANDES[4], 14) },
  versements: [
    { id: '6000123401', statut: 'SUCCEEDED', date: iso(now - 2 * J), montant: { v: '128.70', c: 'EUR' }, n: 1, vers: 'BANK •••• 4821' },
    { id: '6000123400', statut: 'SUCCEEDED', date: iso(now - 7 * J), montant: { v: '80.60', c: 'EUR' }, n: 1, vers: 'BANK •••• 4821' },
    { id: '6000123399', statut: 'SUCCEEDED', date: iso(now - 14 * J), montant: { v: '72.70', c: 'EUR' }, n: 1, vers: 'BANK •••• 4821' },
  ],
  solde: { dispo: { v: '96.40', c: 'EUR' }, enCours: { v: '193.80', c: 'EUR' }, retenu: null, total: { v: '290.20', c: 'EUR' } },
  horsVente: {}, depuis: iso(now - 90 * J), capturedAt: now - 10 * 60e3, rev: 3,
};
const MESSAGES = [
  { id: '1923000001', itemId: ANNONCES[2].itemId, titre: ANNONCES[2].title, sender: 'claire_d', subject: 'Question sur votre objet', body: 'Bonjour, la semelle est-elle usée ? Merci', responses: [], status: 'Unanswered', date: iso(now - 2 * H), type: 'AskSellerQuestion' },
  { id: '1923000002', itemId: ANNONCES[5].itemId, titre: ANNONCES[5].title, sender: 'tom.k', subject: 'Envoi', body: 'Vous envoyez en Belgique ?', responses: [], status: 'Unanswered', date: iso(now - 20 * H), type: 'AskSellerQuestion' },
];
const OFFRES = [{ id: '5110000001', itemId: ANNONCES[1].itemId, titre: ANNONCES[1].title, buyer: 'nico_r', price: '65.00', currency: 'EUR', quantity: 1, status: 'Pending', expiresAt: iso(now + 40 * H), message: 'Je peux payer tout de suite' }];

// (17 déc.) Leboncoin seul / Vestiaire seul : leurs lignes à la forme que l'extension les range (comme lbc-comme-vinted.cjs et
// annonces-vc-parfait.cjs) — 3 annonces, 3 ventes (une à envoyer, deux finies), aucune photo de vente (la marque du site, S2).
const LBC = 'faf3bbbb-0000-4000-8000-0000000000a1', VCC = '37000777';
const LIGNES_LBC = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(now) }, vrm_visite_vue: { at: iso(now) } } },
  { id: 'lbc_accounts', data: { accounts: { [LBC]: { id: LBC, name: 'Boutique_lyon', type: 'particulier', seenAt: iso(now - H), sessionAt: iso(now - H) } } } },
  { id: 'lbc_listings', data: { items: Object.fromEntries(ANNONCES.slice(0, 3).map((a, i) => [String(3290000100 + i), { id: String(3290000100 + i), subject: a.title, price: Number(a.price), account: LBC, accountName: 'Boutique_lyon', platform: 'leboncoin', status: 'active', seenAt: iso(now - H), publieeLe: a.depuis, images: [] }])), lectures: { [LBC]: { at: iso(now - H), total: 3, n: 3 } } } },
  { id: 'lbc_ventes', data: { ventes: Object.fromEntries(VENDUS.slice(0, 3).map((t, k) => ['T' + k, { txId: 'T' + k, itemId: String(3290000200 + k), isSeller: true, title: t, price: (90 + k * 20) * 100, stepStatus: k ? 'closed' : 'paid', stepLabel: k ? 'Vente finalisée' : 'Paiement effectué', parcelColor: k ? 'finished' : undefined, dateVente: iso(now - (k * 3 + 1) * J), at: iso(now - (k * 3 + 1) * J), account: LBC }])) } },
];
const LIGNES_VC = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(now) }, vrm_visite_vue: { at: iso(now) } } },
  { id: 'vc_session', data: { id: VCC, at: iso(now - H), comptes: { [VCC]: iso(now - H) } } },
  { id: 'vc_listings', data: { capturedAt: iso(now - H), complet: true, total: 3, liens: {}, items: Object.fromEntries(ANNONCES.slice(0, 3).map((a, i) => [String(72000100 + i), { titre: a.title, prix: { valeur: Number(a.price), devise: 'EUR', cle: 'price' }, statut: 'ON_SALE', compte: VCC, vuAt: iso(now - H), misEnLigne: a.depuis, photo: '', favoris: i, ref: '' }])) } },
  { id: 'vc_ventes', data: { lectures: { ventes: { at: iso(now - H), complet: true } }, ventes: Object.fromEntries(VENDUS.slice(0, 3).map((t, k) => ['VV' + k, { productId: String(72000200 + k), etat: k ? 'COMPLETED' : 'IN_PROGRESS', date: iso(now - (k * 3 + 1) * J), prixVente: { valeur: 90 + k * 20, devise: 'EUR', cle: 'sellerPrice' }, ...(PASSU ? {} : { montant: { valeur: 76 + k * 17, devise: 'EUR', cle: 'sellerEarning' } }), compte: VCC, titre: t, vuAt: iso(now - H) }])) } },
];
const LIGNES = () => SITE === 'leboncoin' ? LIGNES_LBC() : SITE === 'vestiaire' ? LIGNES_VC() : LIGNES_EBAY();
const LIGNES_EBAY = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(now) }, vrm_visite_vue: { at: iso(now) } } },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: CLE, pseudo: PSEUDO, type: 'particulier', site: 'FR' }] } },
  { id: 'ebay_listings', data: { items: ANNONCES, ack: 'Success', status: 200, complet: true, capturedAt: now - 10 * 60e3 } },
  { id: 'ebay_orders', data: { orders: COMMANDES, capturedAt: now - 10 * 60e3, complet: true, lues: COMMANDES.length, total: COMMANDES.length } },
  { id: 'ebay_versements', data: VERSEMENTS },
  { id: 'ebay_messages', data: { nonLus: 2, ids: MESSAGES.map((m) => m.id), complet: true, capturedAt: now - 10 * 60e3 } },
  { id: 'ebay_finances', data: { ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: now - 10 * 60e3 } },
];

// ── LE SERVEUR (dist/) ──────────────────────────────────────────────────────
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
const projette = (row, sel) => {
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], al = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[al] = row.id; continue; }
    if (src === 'owner') { out[al] = UID; continue; }
    if (src === 'updated_at') { out[al] = iso(now); continue; }
    if (src === 'data') { out[al] = row.data; continue; }
    let v = row.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s.replace(/^"|"$/g, '')];
    out[al] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : (src.includes('->>') && typeof v !== 'string' ? String(v) : v));
  }
  return out;
};

async function ouvrir(nav, { W, sombre, base }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], console: [], http: [], ebay: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 240)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) journal.console.push(m.text().slice(0, 240)); });
  await pg.addInitScript(([s, sombre]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_ebay_guide_vu', '1');
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json([]);   // AUCUN compte Vinted
    if (!/\/rest\/v1\/app_data/.test(u)) return json([]);
    if (m === 'POST' || m === 'PATCH') {
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eqm = /[?&]id=eq\.([^&]*)/.exec(u);
        if (m === 'PATCH' && eqm && b && b.data) rows.push({ id: eqm[1], data: b.data });
        for (const r of rows) { if (!r || !r.id) continue; const i = base.findIndex((x) => x.id === r.id); if (i >= 0) base[i] = { id: r.id, data: r.data }; else base.push({ id: r.id, data: r.data }); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main' }] : [], m === 'POST' ? 201 : 200);
    }
    if (m === 'DELETE') return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== '*') ? projette(r, sel) : ({ ...r, owner: UID, updated_at: iso(now) });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return json(base.filter((r) => r.id === eq[1]).map(forme));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return json(base.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    const nonNuls = [...u.matchAll(/[?&]data->>(\w+)=not\.is\.null/g)].map((x) => x[1]);
    const garde = (r) => nonNuls.every((k) => r && r.data && r.data[k] != null);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return json(base.filter((r) => re.test(r.id) && garde(r)).map(forme)); }
    return json([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (_) {}
    journal.ebay.push(b.action);
    const a = b.action;
    if (a === 'status' && SITE !== 'ebay') return j({ ok: true, connected: false, comptes: [] });   // (17 déc.) Leboncoin / Vestiaire seul : aucun compte eBay
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: CLE, pseudo: PSEUDO, principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null, lecture: { okA: now - 10 * 60e3, essaiA: now - 10 * 60e3, raison: null, echecs: 0, depuis: null } }] });
    if (a === 'messages') return j({ ok: true, messages: MESSAGES, page: 1, totalPages: 1 });
    if (a === 'offresrecues') return j({ ok: true, offres: OFFRES, page: 1, totalPages: 1 });
    if (a === 'finances') return j({ ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: now });
    if (a === 'favoris') return j({ ok: true, favoris: [], total: 0 });
    if (a === 'achats') return j({ ok: true, achats: [] });
    if (a === 'taches') return j({ ok: true, tasks: [], sources: [], journal: [], journalLisible: true });
    if (a === 'evaluations') return j({ ok: true, evaluations: [] });
    if (a === 'offreinfo') return j({ ok: true, eligibles: [], complet: true });
    if (a === 'retours') return j({ ok: true, retours: [] });
    if (a === 'annulations') return j({ ok: true, annulations: [] });
    if (a === 'authurl') return j({ ok: false, error: 'banc : aucun départ vers eBay' });
    return j({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
  return { ctx, pg, journal, tel };
}

// CHAQUE écran monté (`tab===` dans src/App.jsx et src/ecrans/), plus l'espace eBay.
const PRINCIPAUX = ['journee', 'annonces', 'ventes', 'achats', 'messages', 'garage', 'compta', 'dashboard'];
const TOUS = ['journee', 'annonces', 'ventes', 'achats', 'messages', 'garage', 'compta', 'dashboard', 'semaine', 'emails', 'settings', 'menu', 'connexions', 'extension', 'communaute', 'inventory', 'masques', 'organisation', 'parrainage', 'serveur', 'adistance', 'vintedaccounts', 'comptabilite', 'stockvinted', 'trancher', 'litiges', 'plat_ebay', 'catalog', 'sales', 'cat_bord'];
const ECRANS = process.env.ECRANS ? liste('ECRANS', '') : TOUS;
// Où l'extension et Vinted ont le droit d'être nommés : leurs propres écrans, Réglages (la liste des sites), la communauté.
const PERMIS_VINTED = new Set(['settings', 'connexions', 'extension', 'communaute', 'vintedaccounts', 'adistance', 'serveur', 'stockvinted', 'masques', 'menu', 'parrainage', 'emails']);
const RE_EXTENSION = /install\w*\s+(?:l[’']|VRM\s+)?extension|extension\s+(?:VRM\s+)?(?:n[’']est\s+pas|pas)\s+(?:install|connect)|sans\s+(?:l[’'])?extension|ajoute\w*\s+l[’']extension/i;

const textes = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const out = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = n.nodeValue.trim(); if (!t || !vis(n.parentElement) || n.parentElement.closest('details:not([open]) > :not(summary), script, style, [hidden], [aria-hidden="true"]')) continue; out.push(t); }
  const tout = document.body.innerText || '';
  return { lignes: out, tout, ecran: (document.querySelector('.vrm-main') || {}).getAttribute ? document.querySelector('.vrm-main').getAttribute('data-ecran') : '' };
});

async function tournee(nav, { W, sombre }) {
  const T = `[${W}px ${sombre ? 'sombre' : 'clair'}]`;
  const base = JSON.parse(JSON.stringify(LIGNES()));
  const o = await ouvrir(nav, { W, sombre, base });
  const vu = {}, sondes = {};
  let vuVentesAEnvoyer = '';
  for (const tab of ECRANS) {
    await o.pg.evaluate((t) => { window.scrollTo(0, 0); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); }, tab);
    await ecranPret(o.pg, '', { max: 20000 });
    // Les squelettes d'écran (`.vrm-squelette`, `.n-attente`) : on attend qu'ils partent (≤ 15 s) — un écran lent n'est pas vide.
    await o.pg.waitForFunction(() => !document.querySelector('.vrm-squelette, .n-attente, .vrm-skeleton'), null, { timeout: 15000 }).catch(() => {});
    await o.pg.waitForTimeout(600);
    // Ventes : la vue d'office est « À envoyer » ; les ventes faites sont sous « Toutes ».
    if (tab === 'ventes') {
      const tx0 = await textes(o.pg);
      vuVentesAEnvoyer = tx0.tout;
      await o.pg.evaluate(() => { const L = [...document.querySelectorAll('button, [role="tab"], [role="radio"]')].filter((x) => /^\s*Toutes\s*\d*\s*$/.test(x.textContent || '') && x.getClientRects().length); const b = L[L.length - 1]; if (b) b.click(); });   // le segment (le dernier « Toutes N »), pas le filtre des sites
      await o.pg.waitForTimeout(900);
    }
    const r = await INSPECTE(o.pg, o.tel);
    const tx = await textes(o.pg);
    vu[tab] = tx;
    // (17 déc.) S1-S5 : ce que l'écran RENDU porte (attributs et dessins), pas un libellé.
    if (tab === 'journee' || tab === 'compta') sondes[tab] = await o.pg.evaluate(() => {
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const pm = [...document.querySelectorAll('[data-pm-case]')].filter(vis).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim());
      const replis = [...document.querySelectorAll('.n-v4-repli[data-v4-repli="site"]')].filter(vis).map((e) => ({ svg: !!e.querySelector('svg'), txt: (e.textContent || '').trim() }));
      const geste = [...document.querySelectorAll('[data-v2-geste-jour]')].filter(vis).map((e) => ({ g: e.getAttribute('data-v2-geste-jour'), n: e.getAttribute('data-v2-ebay-expedier') || '', actif: !e.disabled, txt: (e.innerText || '').trim() }));
      const vendu = document.querySelector('[data-arg-panneau="vendu"][data-arg-vendu]');
      const gr = document.querySelector('[data-arg-graphe-total]');
      const grB = gr ? gr.querySelector('.n-v4a-gr-total b') : null;
      // S7 (17 déc.) « Dernières ventes » : chaque case PEINTE est une vente (`data-v2-vente`) — jamais un carré gris vide à côté de 3 ventes.
      const transp = (c) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
      const cases = [...document.querySelectorAll('[data-v2-bloc="ventes"][data-v2-dernieres] > *')].filter(vis).map((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        return { vente: e.hasAttribute('data-v2-vente'), peinte: r.width > 0 && r.height > 0 && (!transp(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'), bg: cs.backgroundColor, w: Math.round(r.width) }; });
      const nDernieres = (document.querySelector('[data-v2-bloc="ventes"][data-v2-dernieres]') || { getAttribute: () => null }).getAttribute('data-v2-dernieres');
      return { cases, nDernieres, pm, replis, geste, vendu: vendu && vis(vendu) ? vendu.getAttribute('data-arg-vendu') : '', grTotal: gr ? gr.getAttribute('data-arg-graphe-total') : '', grEcrit: !!(grB && vis(grB)), grTexte: gr ? (gr.querySelector('.n-v4a-gr-total') || gr).innerText.replace(/\s+/g, ' ').trim() : null, grBarres: gr ? gr.querySelectorAll('[data-gr-c]:not([data-gr-c=""]):not([data-gr-c="0"])').length : 0 };
    }).catch((e) => ({ err: String(e) }));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${W}-${sombre ? 'sombre' : 'clair'}-${tab}.png`), fullPage: true }).catch(() => {}); }
    const nom = `${T} ${tab}${tx.ecran && tx.ecran !== tab ? ' (→ ' + tx.ecran + ')' : ''}`;
    dit(!r.mauvais.length, `${nom} : aucun NaN / undefined / null à l'écran`, r.mauvais.join(' ¦ '));
    dit(!r.debord && !r.dehors.length, `${nom} : rien ne déborde à droite`, JSON.stringify(r.dehors));
    if (o.tel) dit(!r.petits.length, `${nom} : chaque cible au doigt fait 44 px`, r.petits.slice(0, 6).join(' ¦ '));
    if (!PERMIS_VINTED.has(tab)) {
      const v = tx.lignes.filter((l) => /\bVinted\b(?! Go)/.test(l));   // « Vinted Go » est un transporteur, pas la plateforme
      dit(!v.length, `${nom} : E1 Vinted n'est pas nommé à un vendeur eBay seul`, [...new Set(v)].slice(0, 5).join(' ¦ '));
    }
    if (!['extension', 'settings', 'connexions'].includes(tab)) {
      const e = tx.lignes.filter((l) => RE_EXTENSION.test(l));
      dit(!e.length, `${nom} : E2 aucun « installe l'extension » hors de son écran`, [...new Set(e)].slice(0, 4).join(' ¦ '));
    }
  }
  const t = (k) => (vu[k] ? vu[k].tout : '');
  const sj = sondes.journee, sc = sondes.compta;
  if (sj) {
    dit(sj.pm && !sj.pm.length, `${T} S1 Aujourd'hui : pas de porte-monnaie Vinted chez un vendeur ${SITE} seul`, JSON.stringify(sj.pm || sj));
    dit(Array.isArray(sj.cases) && sj.cases.length > 0 && sj.cases.filter((c) => c.peinte && !c.vente).length === 0 && sj.cases.filter((c) => c.vente).length === Number(sj.nDernieres), `${T} S7 Aujourd'hui : « Dernières ventes » — ${sj.nDernieres} vente(s), aucune case peinte sans vente`, JSON.stringify(sj.cases || sj));
    dit(sj.replis && sj.replis.every((r) => r.svg && !/^[A-Za-z·]$/.test(r.txt)), `${T} S2 Aujourd'hui : la marque du site sur une vente sans photo (${(sj.replis || []).length} tuile(s))`, JSON.stringify(sj.replis || sj));
    if (SITE === 'ebay') {
      const g = (sj.geste || [])[0] || {};
      dit(g.g === 'ebay-expedier' && g.n === '2' && g.actif && !/Aucun bordereau/i.test(g.txt), `${T} S5 Aujourd'hui : « 2 commandes à expédier », pas « Aucun bordereau »`, JSON.stringify(sj.geste));
    }
  }
  if (sc && vu.compta) {
    dit(!/hors chiffre d[’']affaires\s*·\s*Vinted/i.test(t('compta')), `${T} S3 Argent : pas de « hors chiffre d'affaires · Vinted »`, (t('compta').match(/.{0,40}hors chiffre.{0,30}/i) || [''])[0]);
    dit(!(sc.vendu && sc.vendu === sc.grTotal && sc.grEcrit), `${T} S4 Argent : le vendu du mois écrit une fois`, JSON.stringify(sc));
    // S6 (17 déc., vestiaire-passu) : aucun montant versé lisible ⇒ le total des finalisées est PAS SU : son repère vide, « — » écrit,
    // aucun « 0,00 € » ni « 0 vente » (§5). Le repère seul ne suffit pas : on lit aussi ce que la ligne du total écrit.
    if (PASSU) dit(sc.grTexte != null && sc.grTotal === '' && /—/.test(sc.grTexte) && !/\b0,00\s*€/.test(sc.grTexte) && !/\b0\s+vente/.test(sc.grTexte), `${T} S6 Argent : finalisées pas sues ⇒ « — », jamais « 0,00 € · 0 vente »`, JSON.stringify({ total: sc.grTotal, texte: sc.grTexte }));
  }
  const titresCmd = COMMANDES.map((c) => c.lineItems[0].title);
  // (les titres d'eBay passent tels quels ; l'écran peut les couper : on cherche leurs 24 premiers caractères)
  if (SITE === 'ebay' && vu.journee) dit(/\b2\b[^\n]{0,40}(exp[ée]di|envoyer|poster)|(exp[ée]di|envoyer|poster)[^\n]{0,40}\b2\b/i.test(t('journee')) || titresCmd.slice(0, 2).every((x) => t('journee').includes(x.slice(0, 24))), `${T} E3 Aujourd'hui : les 2 commandes eBay à expédier`, t('journee').slice(0, 300).replace(/\s+/g, ' '));
  // (10 déc. soir) La v4 écrit « Modèle · taille » (titreTaille) : on cherche le MODÈLE (le titre sans « taille N »), coupé à 18.
  if (SITE === 'ebay' && vu.ventes) { const manque = titresCmd.filter((x) => !t('ventes').includes(x.replace(/\s+taille\s+\S+$/i, '').slice(0, 18))); dit(!manque.length, `${T} E4 Ventes : chaque vente eBay`, manque.join(' ¦ ')); }
  if (SITE === 'ebay' && vu.annonces) { const n = ANNONCES.filter((a) => t('annonces').includes(a.title.slice(0, 24))).length; dit(n >= 6, `${T} E5 Annonces : les annonces eBay (${n}/12 titres vus)`, t('annonces').slice(0, 200).replace(/\s+/g, ' ')); }
  if (SITE === 'ebay' && vu.garage) dit(ANNONCES.slice(0, 8).some((a) => t('garage').includes(a.title)) || /\b8\b[^\n]{0,30}(paires?|articles?)/.test(t('garage')), `${T} E6 Stock : les N° des SKU VRM-{n°} des annonces eBay`, t('garage').slice(0, 300).replace(/\s+/g, ' '));
  if (vu.compta && !PASSU) { const s = t('compta'); dit(/[1-9][\d\s  ]*(?:,\d\d)?\s*€/.test(s) && !/\b0,00\s*€\s*\n?\s*(?:vendu|chiffre)/i.test(s), `${T} E7 Argent : un chiffre lu des ventes eBay`, s.slice(0, 300).replace(/\s+/g, ' ')); }
  // Les corrections du 9 déc. (chacune rouge sur le code d'avant) :
  //   (E3 ci-dessus : Aujourd'hui n'est plus l'écran vide du « premier jour » d'un compte neuf)
  //   E10 Argent ne renvoie pas vers « ouvre Ventes » / « pas calculé » quand les ventes eBay sont lues ;
  //   E11 Stock ne dit pas « Pas lu : Vestiaire » (un site qu'il n'a pas) ;
  //   E12 Messages ne dit ni « Aucun compte » ni « Extension pas joignable ».
  if (vu.compta) dit(!/ouvre Ventes|pas (?:encore )?calcul/i.test(t('compta')), `${T} E10 Argent : rien « à ouvrir dans Ventes »`, (t('compta').match(/.{0,60}(?:ouvre Ventes|pas (?:encore )?calcul).{0,40}/i) || [''])[0]);
  if (vu.garage) dit(!/Pas lu\s*:?\s*Vestiaire/i.test(t('garage')), `${T} E11 Stock : pas de « Pas lu : Vestiaire »`, (t('garage').match(/.{0,40}Pas lu.{0,40}/i) || [''])[0]);
  if (vu.messages) dit(!/Aucun compte|Extension pas joignable/i.test(t('messages')), `${T} E12 Messages : ni « Aucun compte » ni l'extension`, (t('messages').match(/.{0,40}(?:Aucun compte|Extension pas joignable).{0,40}/i) || [''])[0]);
  // (10 déc.) Les listes v4 écrivent « Modèle · taille » (`titreTaille`) : on cherche le MODÈLE (le titre sans « taille N »).
  const modele = (x) => x.replace(/\s+taille\s+\d+.*$/i, '').slice(0, 24);
  if (SITE === 'ebay' && vu.ventes) dit(titresCmd.slice(0, 2).every((x) => vuVentesAEnvoyer.includes(modele(x))), `${T} E4b Ventes · À envoyer : les 2 commandes eBay`, vuVentesAEnvoyer.slice(0, 200).replace(/\s+/g, ' '));
  if (SITE === 'ebay' && vu.messages) dit(MESSAGES.some((m) => t('messages').includes(m.body) || t('messages').includes(m.sender)), `${T} E8 Messages : la question eBay`, t('messages').slice(0, 300).replace(/\s+/g, ' '));
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.slice(0, 4).join(' ¦ '));
  await o.ctx.close();
}

if (require.main === module) (async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) await tournee(nav, { W, sombre: theme === 'sombre' });
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ vendeur ${SITE} seul : ${ko} défaut(s)` : `\n✅ vendeur ${SITE} seul : rien à signaler`);
  process.exit(ko ? 1 : 0);
})();
module.exports = { LIGNES, ANNONCES, COMMANDES, MESSAGES, ouvrir, srv, PORT, textes };
