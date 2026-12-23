// Banc : eBay → « Outils » (tous les vendeurs) et « Dropshipping » (si allumée) — 22 déc., lot dropshipping-ecrans
// (src/ebay/OutilsEbay.jsx, DropshippingEbay.jsx, FicheGpsr.jsx). Rendu réel (dist/). /api/ebay pour les actions de VRAIES est la
// VRAIE route `api/ebay.js`, EXÉCUTÉE ici (§4.10) contre un FAUX eBay et une fausse base, réponses INVENTÉES à la forme de la
// documentation (seller_standards_profile, customer_service_metric, sell/account privilege, Finances transaction) ; les autres
// (transporteurs, rupture, argent, retours, commande) rendent la forme des modules serveur (retoursEbay, soldeEbay : les VRAIS).
// Aucune donnée réelle.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs" BANC_PORT=… node scripts/bancs/ebay-outils.cjs
// Captures (à REGARDER, §6.2) : scripts/bancs/captures/ebay-outils-*.png (ou BANC_CAPT).
// On exige :
//   O. la rubrique « Outils » s'ouvre ; niveau, à surveiller, bénéfice, GPSR, liens : chacun LU ; la vente à date promise dépassée
//      remonte ; le bénéfice d'une vente au coût connu est calculé, « — » sinon ; aucune écriture en lisant ;
//   G. la fiche GPSR : fabricant hors UE ⇒ « personne responsable » exigée ; rangée par `gpsrecrire` ;
//   D. Dropshipping éteint : la rubrique est cachée ; l'allumer montre l'avertissement d'abord, puis l'écrit (`avertiVu`) ;
//   S. Dropshipping plein : commande à passer, sous le plancher, rupture, retour au coût « — » tant que le port n'est pas saisi,
//      trésorerie « au moins » sans écart tant qu'elle est partielle ; aucun appel eBay d'achat ni de publication ;
//   V. 390 tactile clair et 1512 sombre (et l'inverse) : aucun défilement horizontal, cibles ≥ 44 px, au plus un plein, aucune
//      erreur de page.
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const { metaVersData } = require('./_meta.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const DIST = path.join(RACINE, 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7967;
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];

// ── LE FAUX eBAY (côté serveur) ─────────────────────────────────────────────────────────────────────────────────────────
const SKU = (n) => 'VRM-' + n;
const O_PASSER = '12-00011-00001', O_RETARD = '12-00011-00002', O_RETOUR = '12-00011-00003';
const adresse = { fullName: 'Client Test', contactAddress: { addressLine1: '1 rue Inventée', city: 'Lyon', postalCode: '69001', countryCode: 'FR' } };
const commande = (id, jours, sku, titre, statut, maxEst, prix) => ({ orderId: id, legacyOrderId: id, creationDate: iso(MAINTENANT - jours * JOUR), orderPaymentStatus: 'PAID', orderFulfillmentStatus: statut,
  buyer: { username: 'acheteur_' + id.slice(-1) }, pricingSummary: { total: { value: String(prix.toFixed(2)), currency: 'EUR' } },
  fulfillmentStartInstructions: [{ maxEstimatedDeliveryDate: iso(maxEst), shippingStep: { shipTo: adresse } }],
  lineItems: [{ lineItemId: 'L' + id.slice(-1), title: titre, sku, legacyItemId: '1100000000' + id.slice(-2), quantity: 1, lineItemFulfillmentInstructions: { shipByDate: iso(MAINTENANT - jours * JOUR + 3 * JOUR), maxEstimatedDeliveryDate: iso(maxEst) }, lineItemCost: { value: String(prix.toFixed(2)), currency: 'EUR' }, lineItemFulfillmentStatus: statut }] });
const COMMANDES = [
  commande(O_PASSER, 1, SKU(31), 'Gourde isotherme 1 L', 'NOT_STARTED', MAINTENANT + 4 * JOUR, 24),
  commande(O_RETARD, 9, SKU(32), 'Lampe de chevet en laiton', 'FULFILLED', MAINTENANT - 2 * JOUR, 58),
  commande(O_RETOUR, 12, SKU(33), 'Casque audio sans fil', 'FULFILLED', MAINTENANT + 1 * JOUR, 45),
];
const ANNONCES = [
  { itemId: '110000000031', title: 'Gourde isotherme 1 L', sku: SKU(31), price: 24, currency: 'EUR' },
  { itemId: '110000000033', title: 'Casque audio sans fil', sku: SKU(33), price: 20, currency: 'EUR' },
  { itemId: '110000000034', title: 'Tapis de yoga liège', sku: SKU(34), price: 32, currency: 'EUR' },
];
// Les transactions de la Finances API (forme de la documentation) ⇒ lignes par le VRAI module (api/_lib/ebay-impayes-frais.js).
const vente = (id, net, base, fvf) => ({ transactionId: 'T' + id.slice(-1), transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: id, transactionDate: iso(MAINTENANT - 3 * JOUR), amount: { value: net, currency: 'EUR' }, totalFeeBasisAmount: { value: base, currency: 'EUR' }, totalFeeAmount: { value: fvf, currency: 'EUR' },
  orderLineItems: [{ lineItemId: 'L', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: { value: fvf, currency: 'EUR' } }] }] });
const TRANSACTIONS = [vente(O_PASSER, '21.10', '24.00', '2.90'), vente(O_RETARD, '51.00', '58.00', '7.00'), vente(O_RETOUR, '39.60', '45.00', '5.40')];
let SRV = {}, APPELS = [], EB = {};
const DS_PLEIN = () => ({ actif: true, avertiLe: MAINTENANT - 5 * JOUR,
  fournisseurs: [{ id: 'fgros01', nom: 'Grossiste Lyon', contact: 'commandes@grossiste.test', lien: '', delai: 3, margeMin: 15, retourPaye: 'moi', retourRembourse: 'article' }],
  articles: { ['s:' + SKU(31)]: { f: 'fgros01', ref: 'G-31' }, ['s:' + SKU(33)]: { f: 'fgros01', ref: 'G-33' } }, commandes: {}, retours: {},
  brouillons: { 's:G-90': { titre: 'Tasse émaillée bleue', cout: 3.1, port: 1, stock: 20, ean: '', marque: '', photos: [] } } });
const remettreServeur = (sc = {}) => {
  SRV = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_listings: { items: ANNONCES, capturedAt: MAINTENANT },
    ebay_orders: { orders: COMMANDES, capturedAt: MAINTENANT },
    ebay_couts: { articles: { ['s:' + SKU(31)]: { cout: 8.5, port: 2, stock: 12 }, ['s:' + SKU(32)]: { cout: 21, port: 4 }, ['s:' + SKU(33)]: { cout: 30, port: 5, stock: 0 } } },
  };
  if (sc.ds) SRV.ebay_dropship = DS_PLEIN();
  APPELS = []; EB = { privilege: sc.limites === false ? 403 : 200 };
};
const PROFIL = () => ({ standardsProfiles: [
  { program: 'PROGRAM_EU', standardsLevel: 'ABOVE_STANDARD', defaultProgram: true, cycle: { cycleType: 'CURRENT', evaluationDate: '2026-11-20T07:00:00.000Z', evaluationMonth: '2026-11' },
    metrics: [
      { metricKey: 'DEFECTIVE_TRANSACTION_RATE', name: 'Transaction defect rate', type: 'RATE', level: 'ABOVE_STANDARD', value: { value: 0.012, numerator: 3, denominator: 250 }, thresholdUpperBound: { value: 0.005 }, lookbackStartDate: '2025-11-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
      { metricKey: 'MIN_TXN_COUNT', name: 'Transactions', type: 'COUNT', level: 'ABOVE_STANDARD', value: { value: 60 }, thresholdLowerBound: { value: 100 }, lookbackStartDate: '2025-11-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
      { metricKey: 'SHIPPING_MISS_RATE', name: 'Late shipment rate', type: 'RATE', level: 'TOP_RATED', value: { value: 0.01, numerator: 2, denominator: 200 }, thresholdUpperBound: { value: 0.03 }, lookbackStartDate: '2026-08-01T00:00:00.000Z', lookbackEndDate: '2026-10-31T23:59:59.000Z' },
    ] },
  { program: 'PROGRAM_EU', standardsLevel: 'TOP_RATED', defaultProgram: true, cycle: { cycleType: 'PROJECTED', evaluationDate: '2026-12-20T07:00:00.000Z', evaluationMonth: '2026-12' }, metrics: [] },
] });
const SERVICE = (note) => ({ dimensionMetrics: [{ dimension: { dimensionKey: 'LISTING_CATEGORY', name: 'Baskets', value: '15709' }, metrics: [{ metricKey: 'RATE_INR_DISTRIBUTION', value: note === 'HIGH' ? 0.02 : 0.004, benchmark: { rating: note, metadata: { averageValue: 0.01 } } }] }], evaluationCycle: { evaluationType: 'CURRENT', startDate: '2025-10-01T00:00:00.000Z', endDate: '2026-09-30T00:00:00.000Z', evaluationDate: '2026-11-20T00:00:00.000Z' }, marketplaceId: 'EBAY_FR' });
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const fauxEbay = async (url, opts = {}) => {
  const u = String(url), ud = decodeURIComponent(u), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: /client_credentials/.test(String(opts.body)) ? 'APP' : 'AT', expires_in: 7200 });
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      if (lid && ligne && ligne.data) SRV[lid] = ligne.data;
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    if (!id || !(id in SRV)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: SRV[id].rev != null ? String(SRV[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of decodeURIComponent(sel).split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = SRV[id][m[2]] == null ? null : String(SRV[id][m[2]]); } return json([o]); }
    return json([{ data: SRV[id] }]);
  }
  if (u.includes('/ws/api.dll')) {
    const nom = h['X-EBAY-API-CALL-NAME'] || '', corps = String(opts.body || '');
    APPELS.push({ nom, corps });
    const id = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1];
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    APPELS.push({ chemin: new URL(u).pathname, requete: ud.split('?')[1] || '' });
    if (u.includes('/sell/account/v1/privilege')) return EB.privilege === 200 ? json({ sellingLimit: { quantity: 250, amount: { value: '12000.00', currency: 'EUR' } }, sellerRegistrationCompleted: true }) : json({ errors: [{ errorId: 1100 }] }, EB.privilege);
    if (u.includes('/sell/finances/v1/transaction')) return json({ transactions: TRANSACTIONS, total: TRANSACTIONS.length });
    if (u.includes('/sell/analytics/v1/seller_standards_profile')) return json(PROFIL());
    if (u.includes('/sell/analytics/v1/customer_service_metric/')) return json(SERVICE(u.includes('ITEM_NOT_RECEIVED') ? 'HIGH' : 'LOW'));
    return json({}, 404);
  }
  return json({}, 404);
};
const VRAIES = new Set(['niveauvendeur', 'limites', 'fraisventes', 'dslire', 'dsecrire', 'gpsrlire', 'gpsrecrire', 'coutslire', 'suivispris']);
let routeEbay = null, envois = [], Tab = null;
async function appelerRoute(body) {
  const res = { code: 200, corps: null }; res.status = (n) => { res.code = n; return res; }; res.json = (o) => { res.corps = o; return res; }; res.end = () => res; res.setHeader = () => res;
  const avant = global.fetch; global.fetch = fauxEbay;
  try { await routeEbay({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res); }
  finally { global.fetch = avant; }
  return res;
}
// Les réponses servies sans la route : la forme exacte des modules serveur.
const reponseDirecte = (body) => {
  if (body.action === 'transporteurs') return { ok: true, carriers: [{ code: 'COLISSIMO', label: 'Colissimo' }, { code: 'CHRONOPOST', label: 'Chronopost' }] };
  if (body.action === 'rupture') return { ok: true, rupture: true };
  if (body.action === 'argent') return { ok: true, solde: Tab.soldeEbay({ availableFunds: { value: '74.10', currency: 'EUR' }, processingFunds: { value: '21.10', currency: 'EUR' }, fundsOnHold: { value: '0.00', currency: 'EUR' }, totalFunds: { value: '95.20', currency: 'EUR' } }), versements: [], commandes: {}, horsVente: [], complet: true, depuis: iso(MAINTENANT - 90 * JOUR), range: null };
  if (body.action === 'retours') return { ok: true, retours: AV.retoursEbay({ members: [{ returnId: '5000000001', orderId: O_RETOUR, buyerLoginName: 'acheteur_3', state: 'CLOSED', status: 'CLOSED', creationInfo: { item: { itemId: '110000000033', itemTitle: 'Casque audio sans fil', returnQuantity: 1 }, reason: 'NOT_AS_DESCRIBED', creationDate: { value: iso(MAINTENANT - 4 * JOUR) } }, sellerTotalRefund: { actualRefundAmount: { value: '45.00', currency: 'EUR' } } }] }) };
  if (body.action === 'commande') { const o = COMMANDES.find((x) => x.orderId === body.orderId); return o ? { ok: true, order: o, fulfillments: o.orderFulfillmentStatus === 'FULFILLED' ? [{ fulfillmentId: 'F1', shipmentTrackingNumber: '6A12345678901', shippingCarrierCode: 'COLISSIMO', shippedDate: iso(MAINTENANT - 8 * JOUR) }] : [] } : { ok: false, error: 'Commande introuvable.' }; }
  if (body.action === 'status') return { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] };
  return { ok: true };
};
let AV = null;

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : ' — ' + String(d).slice(0, 300))); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre, dsVu) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: sombre ? 'dark' : 'light', serviceWorkers: 'block', ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  if (process.env.BANC_DEBUG) pg.on('console', (m) => console.log('   [page]', m.text().slice(0, 200)));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, dsVu]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse outils dropshipping'.split(' ').map((k) => [k, true])) }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
    if (dsVu) localStorage.setItem('vrm_ebay_ds_visible', '1');
    if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1'); } catch (_) {} }, [!!sombre, !!dsVu]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const lignes = ['ebay_comptes', 'ebay_listings', 'ebay_orders'].map((id) => ({ id, data: SRV[id] }));
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(lignes.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(lignes.filter((r) => ids.includes(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (VRAIES.has(body.action)) { const r = await appelerRoute(body); return j(r.corps, r.code || 200); }
    return j(reponseDirecte(body));
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom, plein) => { try { await pg.waitForTimeout(600); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-outils-${nom}.png`), fullPage: !!plein }); } catch (_) {} };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
async function ouvrirRubrique(pg, cle, racine) {
  try { await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); }
  try { await attendre(pg, '[data-espace-ebay]'); await pg.waitForTimeout(800); } catch (e) { await capt(pg, 'echec-onglet'); console.log('   url', pg.url(), (await pg.evaluate(() => document.body.innerText.slice(0, 300))).replace(/\n/g, ' | ')); throw e; }
  const o = await pg.$('[data-ebe-plus-ordi]'); if (o && await o.isVisible()) await o.click(); else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true })));
  try { await attendre(pg, '[data-ebe-feuille] [data-ebe-rubriques]'); } catch (e) { await capt(pg, 'echec-feuille'); throw e; }
  const la = await pg.$(`[data-ebe-feuille] [data-ebe-rubrique="${cle}"]`);
  if (!la) return false;
  await la.click();
  if (racine) { try { await attendre(pg, racine); } catch (e) { await capt(pg, 'echec-' + cle); console.log('   ', (await pg.evaluate(() => document.body.innerText.slice(0, 400))).replace(/\n/g, ' | ')); throw e; } }
  return true;
}
const rubriqueVue = (pg, cle) => pg.evaluate(async (cle) => {
  window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true }));
  await new Promise((r) => setTimeout(r, 400));
  return !!document.querySelector(`[data-ebe-rubrique="${cle}"]`);
}, cle);
const mesures = (pg, racine) => pg.evaluate((racine) => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0, hors: [] };
  const base = document.querySelector(racine) || document;
  for (const x of base.querySelectorAll('button, a, [role="button"], [role="switch"]')) { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5) r.petits.push((x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  for (const c of base.querySelectorAll('.n-groupe')) { const bc = c.getBoundingClientRect(); for (const x of c.children) { const b = x.getBoundingClientRect(); if (b.width && (b.right > bc.right + 1 || b.left < bc.left - 1)) r.hors.push((x.className || '') + ':' + (x.textContent || '').slice(0, 30)); } }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein, .n-bouton--plein')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
}, racine);
const ecritures = () => envois.filter((e) => /ecrire$|^expedier$|^stocklot$|^messageacheteur$|^publish|^revise|^achat/.test(String(e.action || '')));

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  routeEbay = (await import(pathToFileURL(path.join(RACINE, 'api', 'ebay.js')).href)).default;
  Tab = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'ebay-tableau.js')).href);
  AV = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'ebay-apres-vente.js')).href);
  srv.listen(PORT);
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const VUES = (process.env.VUES || '').split(',').filter(Boolean);
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair']]) {
      if (VUES.length && !VUES.includes(nom)) continue;
      const complet = nom === '390-clair';
      // ── Outils, Dropshipping éteint
      remettreServeur(); envois = [];
      let { ctx, pg, errs } = await ouvrir(b, vp, sombre, false);
      await essaie(nom + ' · outils', async () => {
        dit(await ouvrirRubrique(pg, 'outils', '[data-edso="outils"]'), `O1 ${nom}. la rubrique « Outils » s'ouvre`);
        const attendreBloc = async (sel) => { try { await attendre(pg, sel, 15000); } catch (e) { await capt(pg, nom + '-echec-bloc'); const v = await pg.evaluate(() => [...document.querySelectorAll('[data-edso-bloc]')].map((x) => x.getAttribute('data-edso-bloc') + ':' + (x.getAttribute('data-n') || x.getAttribute('data-etat') || x.getAttribute('data-actif')))); throw new Error('bloc ' + sel + ' — ' + v.join(' ')); } };
        for (const bl of ['niveau', 'surveiller', 'benefice']) await attendreBloc(`[data-edso-bloc="${bl}"]:not([data-n="en-cours"])`);
        await attendreBloc('[data-edso-bloc="gpsr"]:not([data-etat="en-cours"])');
        await attendreBloc('[data-edso-bloc="dropshipping"]:not([data-actif="pas-su"])');
        await pg.waitForTimeout(600);
        const etat = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-edso-bloc]')].map((x) => [x.getAttribute('data-edso-bloc'), x.getAttribute('data-n') || x.getAttribute('data-etat') || x.getAttribute('data-actif') || ''])));
        dit(etat.niveau !== 'pas-su' && etat.surveiller !== 'pas-su' && etat.benefice !== 'pas-su', `O2 ${nom}. niveau, à surveiller, bénéfice : LUS`, JSON.stringify(etat));
        const sur = await pg.$$eval('[data-edso-surveiller]', (l) => l.map((x) => x.getAttribute('data-edso-surveiller')));
        dit(sur.some((x) => x.includes('12-00011-00002')) && !sur.some((x) => x.includes('12-00011-00003')), `O3 ${nom}. la vente à date promise dépassée remonte, celle encore dans les temps non`, sur.join(','));
        const benef = await pg.$$eval('[data-edso-benef]', (l) => l.map((x) => x.getAttribute('data-edso-benef') + '=' + x.getAttribute('data-benef')));
        dit(benef.length === 3, `O4 ${nom}. une ligne de bénéfice par vente du mois (3)`, benef.join(' '));
        dit(etat.gpsr === 'absente' && etat.dropshipping === 'false', `O5 ${nom}. GPSR « aucune fiche », Dropshipping éteint`, JSON.stringify(etat));
        dit(!(await rubriqueVue(pg, 'dropshipping')), `D1 ${nom}. Dropshipping éteint : la rubrique est cachée`);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
        const fermer = await pg.$('[data-ebe-feuille] [aria-label="Fermer"]'); if (fermer) await fermer.click().catch(() => {});
        await pg.waitForTimeout(300);
        dit(!ecritures().length, `O6 ${nom}. en lisant, rien n'est écrit`, JSON.stringify(ecritures()));
        const m = await mesures(pg, '[data-edso="outils"]');
        dit(m.horiz <= 0 && !m.hors.length && !m.petits.length && m.pleins <= 1, `V1 ${nom}. outils : rien ne déborde, cibles ≥ 44 px, un plein au plus`, JSON.stringify(m));
        await capt(pg, nom + '-outils'); await capt(pg, nom + '-outils-page', true);
      });
      if (complet) {
        await essaie('M mois', async () => {
          await pg.locator('[data-edso-bloc="benefice"]').getByRole('radio', { name: 'Mois dernier' }).or(pg.locator('[data-edso-bloc="benefice"]').getByRole('button', { name: 'Mois dernier' })).or(pg.locator('[data-edso-bloc="benefice"]').getByRole('tab', { name: 'Mois dernier' })).first().click();
          await pg.waitForTimeout(800);
          const d = new Date(MAINTENANT); const prec = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
          const mois = envois.filter((x) => x.action === 'fraisventes').map((x) => x.mois);
          dit(mois.includes(prec), 'M1. « Mois dernier » relit les frais du mois d\'avant (' + prec + ')', mois.join(','));
        });
        await essaie('G gpsr', async () => {
          await pg.click('[data-edso-gpsr]');
          await attendre(pg, '[data-edso-feuille="gpsr"]');
          const remplir = async (bloc, ch, v) => { const sel = `[data-edso-gpsr-champ="${bloc}.${ch}"]`; const el = (await pg.$(sel + ' input')) || (await pg.$('input' + sel)); if (el) await el.fill(v); return !!el; };
          const okc = [await remplir('fabricant', 'societe', 'Acme Inc'), await remplir('fabricant', 'rue1', '1 Main St'), await remplir('fabricant', 'ville', 'Austin'), await remplir('fabricant', 'cp', '73301'), await remplir('fabricant', 'pays', 'US'), await remplir('fabricant', 'email', 'contact@acme.test')];
          dit(okc.every(Boolean), 'G0. les champs du fabricant se remplissent', okc.join());
          await pg.waitForTimeout(300);
          const manque = await pg.$$eval('[data-edso-gpsr-manque]', (l) => l.map((x) => x.getAttribute('data-edso-gpsr-manque')).join(','));
          dit(/responsable/.test(manque), 'G1. fabricant hors UE ⇒ « personne responsable » exigée', manque);
          await capt(pg, nom + '-gpsr');
          await pg.click('[data-edso-gpsr-ranger]');
          await pg.waitForTimeout(900);
          const e = envois.filter((x) => x.action === 'gpsrecrire');
          dit(e.length === 1 && e[0].op === 'fiche' && SRV.ebay_gpsr && (SRV.ebay_gpsr.fiches || []).length === 1, 'G2. la fiche est rangée par `gpsrecrire` (op fiche)', JSON.stringify(e).slice(0, 200));
          await pg.waitForTimeout(400);
        });
        await essaie('D allumer', async () => {
          if (!(await pg.$('[data-edso-ds-interrupteur]'))) await ouvrirRubrique(pg, 'outils', '[data-edso-ds-interrupteur]');
          await pg.$eval('[data-edso-ds-interrupteur]', (x) => x.scrollIntoView({ block: 'center' }));
          await pg.waitForTimeout(300);
          await pg.click('[data-edso-ds-interrupteur]');
          await attendre(pg, '[data-edso-feuille="avertissement"]');
          dit(!envois.some((x) => x.action === 'dsecrire'), 'D2. allumer : l\'avertissement d\'abord, rien d\'écrit');
          await capt(pg, nom + '-avertissement');
          await pg.click('[data-edso-avert-ok]');
          await attendre(pg, '[data-edso-bloc="dropshipping"][data-actif="true"]');
          const e = envois.filter((x) => x.action === 'dsecrire');
          dit(e.length === 1 && e[0].op === 'actif' && e[0].actif === true && e[0].avertiVu === true && SRV.ebay_dropship && SRV.ebay_dropship.actif === true, 'D3. « J\'ai compris » ⇒ allumée avec `avertiVu`', JSON.stringify(e));
          dit(await rubriqueVue(pg, 'dropshipping'), 'D4. la rubrique « Dropshipping » apparaît');
        });
      }
      dit(errs.length === 0, `V2 ${nom}. aucune erreur de page (outils)`, errs.join(' | '));
      await ctx.close();

      // ── Dropshipping plein
      remettreServeur({ ds: true }); envois = [];
      ({ ctx, pg, errs } = await ouvrir(b, vp, sombre, true));
      await essaie(nom + ' · dropshipping', async () => {
        dit(await ouvrirRubrique(pg, 'dropshipping', '[data-edso="dropshipping"]'), `S1 ${nom}. la rubrique « Dropshipping » s'ouvre`);
        await attendre(pg, '[data-edso-bloc="tresorerie"]');
        await pg.waitForTimeout(900);
        const cmd = await pg.$$eval('[data-edso-cmd]', (l) => l.map((x) => x.getAttribute('data-edso-cmd')));
        dit(cmd.length === 1 && cmd[0].startsWith('12-00011-00001'), `S2 ${nom}. une commande à passer chez le fournisseur (la vente payée pas envoyée)`, cmd.join(','));
        const sous = await pg.$$eval('[data-edso-sous]', (l) => l.map((x) => x.getAttribute('data-edso-sous')));
        dit(sous.join() === '110000000033', `S3 ${nom}. sous le plancher : le casque (20 € pour 35 € de coût)`, sous.join());
        const rup = await pg.$$eval('[data-edso-rupture-art]', (l) => l.map((x) => x.getAttribute('data-edso-rupture-art')));
        dit(rup.join() === 's:VRM-33', `S4 ${nom}. rupture chez le fournisseur : VRM-33`, rup.join());
        const ret = await pg.$$eval('[data-edso-retour]', (l) => l.map((x) => x.getAttribute('data-edso-retour') + '=' + (x.getAttribute('data-a-charge') || '')));
        dit(ret.length === 1 && /=—$/.test(ret[0]), `S5 ${nom}. le retour du casque est relié à sa commande ; à sa charge « — » tant que le port du retour n'est pas saisi`, ret.join());
        const t = await pg.evaluate(() => { const g = (a) => { const x = document.querySelector('[data-edso-bloc="tresorerie"] [' + a + ']'); return x ? x.getAttribute(a) : null; }; return { a: g('data-edso-avance'), c: g('data-edso-chez-ebay'), e: g('data-edso-ecart'), n: g('data-connues'), sur: g('data-sur') }; });
        const attenduE = t && t.n !== t.sur ? '—' : t ? String(Math.round((95.2 - Number(t.a)) * 100) / 100) : '';
        dit(t && t.a === '35' && t.c === '95.2' && t.e === attenduE, `S6 ${nom}. trésorerie : avancé 35 (le casque expédié, pas encore versé), chez eBay 95,20, écart dit seulement si complet`, JSON.stringify(t));
        dit(!ecritures().length && !envois.some((x) => /publish|achat|order/i.test(String(x.action))), `S7 ${nom}. rien d'écrit, aucune publication, aucun achat`, JSON.stringify(ecritures()));
        const m = await mesures(pg, '[data-edso="dropshipping"]');
        dit(m.horiz <= 0 && !m.hors.length && !m.petits.length && m.pleins <= 1, `V3 ${nom}. dropshipping : rien ne déborde, cibles ≥ 44 px, un plein au plus`, JSON.stringify(m));
        await capt(pg, nom + '-ds'); await capt(pg, nom + '-ds-page', true);
        if (complet) {
          await pg.click('[data-edso-cmd]');
          await attendre(pg, '[data-edso-feuille="commande"] [data-edso-adresse="lue"]');
          await capt(pg, nom + '-ds-commande');
          dit(true, 'S8. la feuille de commande lit l\'adresse chez eBay');
        }
      });
      dit(errs.length === 0, `V4 ${nom}. aucune erreur de page (dropshipping)`, errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
