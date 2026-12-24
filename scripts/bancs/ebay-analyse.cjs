// Banc : l'ANALYSE eBAY (9 déc., lot ebay-analyse) — onglet eBay → « Analyse » : « Pourquoi ça ne vend pas »,
// « Ton niveau vendeur », « Annonce plus visible » (src/ebay/AnalyseEbay.jsx). Rendu réel (dist/) ; /api/ebay
// pour ces quatre actions est la VRAIE route `api/ebay.js`, EXÉCUTÉE ici (§4.10) contre un FAUX eBay dont les
// réponses sont INVENTÉES, à la forme de la documentation officielle (getTrafficReport, seller_standards_profile,
// customer_service_metric, Taxonomy, GetItem, ReviseItem). Aucune donnée réelle.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-analyse.cjs
// Captures (à REGARDER, §6.2) : scripts/bancs/captures/ebay-analyse-*.png (ou BANC_CAPT).
// On exige :
//   R. l'onglet eBay porte la rubrique « Analyse » ; elle ouvre les trois blocs, chacun LU ;
//   E. l'entonnoir : 4 étapes, les nombres d'eBay (somme de 30 jours) ; un geste par annonce ; AUCUN montant
//      dans les gestes (jamais un prix conseillé) ;
//   N. le niveau vendeur nommé, ce qui bloque pour monter ;
//   A. « Compléter N annonces » : Annuler ⇒ RIEN ne part ; « Compléter » ⇒ `completeraspects` avec `confirme`,
//      seulement le CERTAIN (Marque Nike, Pointure 42 de la fiche N° 12), aucun prix ; eBay relu ;
//   S. jeton sans le droit Analytics ⇒ UNE ligne « Reconnecte eBay pour voir ceci », jamais un écran vide ;
//   V. 390 tactile clair et 1512 sombre : aucun défilement horizontal, cibles ≥ 44 px, au plus un plein,
//      aucune erreur de page.
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const { metaVersData } = require('./_meta.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7961;
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];

// ── LE FAUX eBAY (côté serveur) ─────────────────────────────────────────────────────────────────────────────────────────
const ANN = [
  ['110000000001', 'Nike Air Max 90 blanche', 'VRM-12', 40, { }],
  ['110000000002', 'Adidas Samba noire', 'VRM-13', 40, { Marque: ['Adidas'], Pointure: ['43'], Couleur: ['Noir'] }],
  ['110000000003', 'New Balance 550 grise et verte', 'VRM-14', 40, { Marque: ['New Balance'], Pointure: ['41'] }],
  ['110000000004', 'Asics Gel-Kayano 14 argent', 'VRM-15', 2, { Marque: ['Asics'] }],
  ['110000000005', 'Nike Dunk Low Panda', 'VRM-16', 40, { Marque: ['Nike'], Pointure: ['42'], Couleur: ['Blanc', 'Noir'] }],
];
let SRV = {}, ITEMS = {}, APPELS = [], EB = {};
const remettreServeur = (sc = {}) => {
  SRV = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_listings: { items: ANN.map(([id, t, sku, age], i) => ({ itemId: id, title: t, sku, photo: 'https://i.ebayimg.com/p' + i + '.jpg', depuis: iso(MAINTENANT - age * JOUR) })) },
  };
  ITEMS = {}; for (const [id, t, , , specs] of ANN) ITEMS[id] = { titre: t, specs: JSON.parse(JSON.stringify(specs)), cat: '15709', statut: 'Active' };
  APPELS = []; EB = { trafic: sc.scope ? 403 : 200 };
};
const M = (v, ok = true) => ({ value: v, applicable: ok });
const TRAFIC = () => ({
  dimensionMetadata: ANN.map(([id, t]) => ({ metadataHeader: { key: 'LISTING_ID' }, metadataRecords: [{ value: { value: id }, metadataValues: [{ value: t }] }] })),
  header: { dimensionKeys: [{ key: 'LISTING_ID', dataType: 'STRING' }], metrics: [{ key: 'LISTING_IMPRESSION_TOTAL', dataType: 'INTEGER' }, { key: 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE', dataType: 'INTEGER' }, { key: 'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE', dataType: 'INTEGER' }, { key: 'LISTING_VIEWS_TOTAL', dataType: 'INTEGER' }, { key: 'TRANSACTION', dataType: 'INTEGER' }] },
  records: [
    { dimensionValues: [M('110000000001')], metricValues: [M(48), M(30), M(2), M(4), M(0)] },
    { dimensionValues: [M('110000000002')], metricValues: [M(1820), M(1500), M(6), M(12), M(0)] },
    { dimensionValues: [M('110000000003')], metricValues: [M(1240), M(900), M(45), M(64), M(0)] },
    { dimensionValues: [M('110000000004')], metricValues: [M(15), M(10), M(1), M(1), M(0)] },
    { dimensionValues: [M('110000000005')], metricValues: [M(2310), M(1980), M(88), M(120), M(2)] },
  ],
  startDate: iso(MAINTENANT - 30 * JOUR), endDate: iso(MAINTENANT - JOUR), lastUpdatedDate: iso(MAINTENANT - JOUR / 2),
});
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
const ASPECTS = { categoryTreeId: '71', aspects: [
  { localizedAspectName: 'Marque', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: true, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' } },
  { localizedAspectName: 'Pointure', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'SELECTION_ONLY', aspectRequired: true, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' }, aspectValues: ['40', '41', '42', '42,5', '43', '44'].map((v) => ({ localizedValue: v })) },
  { localizedAspectName: 'Couleur', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'SELECTION_ONLY', aspectRequired: false, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'MULTI' }, aspectValues: ['Blanc', 'Noir', 'Gris'].map((v) => ({ localizedValue: v })) },
  { localizedAspectName: 'Code de style', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: false, aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE', aspectMaxLength: 30 } },
  { localizedAspectName: 'Matière', aspectConstraint: { aspectDataType: 'STRING', aspectMode: 'FREE_TEXT', aspectRequired: false, aspectUsage: 'OPTIONAL', itemToAspectCardinality: 'MULTI' } },
] };
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const itemXml = (id) => { const it = ITEMS[id]; return `<Item><ItemID>${id}</ItemID><Title>${esc(it.titre)}</Title><ListingType>FixedPriceItem</ListingType><PrimaryCategory><CategoryID>${it.cat}</CategoryID></PrimaryCategory><ConditionID>3000</ConditionID><SellingStatus><CurrentPrice currencyID="EUR">99.00</CurrentPrice><ListingStatus>${it.statut}</ListingStatus></SellingStatus><PictureDetails><PictureURL>https://i.ebayimg.com/x.jpg</PictureURL></PictureDetails><ItemSpecifics>${Object.entries(it.specs).map(([n, vs]) => `<NameValueList><Name>${esc(n)}</Name>${vs.map((v) => `<Value>${esc(v)}</Value>`).join('')}</NameValueList>`).join('')}</ItemSpecifics></Item>`; };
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
    if (nom === 'GetItem') return ITEMS[id] ? xml(`<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${itemXml(id)}</GetItemResponse>`) : xml('<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><LongMessage>Item not found</LongMessage><ErrorCode>17</ErrorCode><SeverityCode>Error</SeverityCode></Errors></GetItemResponse>');
    if (nom === 'ReviseItem') {
      const it = ITEMS[id]; const sp = /<ItemSpecifics>([\s\S]*?)<\/ItemSpecifics>/.exec(corps);
      if (it && sp) { const specs = {}; for (const m of sp[1].matchAll(/<NameValueList><Name>([\s\S]*?)<\/Name>([\s\S]*?)<\/NameValueList>/g)) specs[dexml(m[1])] = [...m[2].matchAll(/<Value>([\s\S]*?)<\/Value>/g)].map((x) => dexml(x[1])); it.specs = specs; }
      return xml(`<ReviseItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${id}</ItemID></ReviseItemResponse>`);
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    APPELS.push({ chemin: new URL(u).pathname, requete: ud.split('?')[1] || '' });
    if (u.includes('/sell/analytics/v1/traffic_report')) return EB.trafic === 200 ? json(TRAFIC()) : json({ errors: [{ errorId: 1100, message: 'Access denied' }] }, EB.trafic);
    if (u.includes('/sell/analytics/v1/seller_standards_profile')) return EB.trafic === 200 ? json(PROFIL()) : json({ errors: [{ errorId: 1100 }] }, EB.trafic);
    if (u.includes('/sell/analytics/v1/customer_service_metric/')) return EB.trafic === 200 ? json(SERVICE(u.includes('ITEM_NOT_RECEIVED') ? 'HIGH' : 'LOW')) : json({}, EB.trafic);
    if (u.includes('/commerce/taxonomy/v1/get_default_category_tree_id')) return json({ categoryTreeId: '71', categoryTreeVersion: '130' });
    if (u.includes('/get_item_aspects_for_category')) return json(ASPECTS);
    return json({}, 404);
  }
  return json({}, 404);
};
const VRAIES = new Set(['entonnoir', 'niveauvendeur', 'aspectsannonces', 'completeraspects']);
let routeEbay = null, envois = [];
async function appelerRoute(body) {
  const res = { code: 200, corps: null }; res.status = (n) => { res.code = n; return res; }; res.json = (o) => { res.corps = o; return res; }; res.end = () => res; res.setHeader = () => res;
  const avant = global.fetch; global.fetch = fauxEbay;
  try { await routeEbay({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res); }
  finally { global.fetch = avant; }
  return res;
}

// ── LE NAVIGATEUR ───────────────────────────────────────────────────────────────────────────────────────────────────────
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
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    // (10 déc., avec l'accompagnement eBay) « Analyse » est une rubrique du mode expert ; chaque bulle déjà vue (elles ont leur banc).
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse'.split(' ').map((k) => [k, true])) }));
    // La fiche du N° 12 (une seule) : Nike, pointure 42 — lue par identité (SKU VRM-12), jamais par le titre.
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ '7012': { numero: '12', title: 'Nike Air Max 90 blanche' } }));
    localStorage.setItem('vinted_inventory', JSON.stringify([{ id: '7012', title: 'Nike Air Max 90 blanche', brand: 'Nike', size: '42', price: 95 }]));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
    if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1'); } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    // Les lignes que l'app lit (la forme de ebay-tableau : projection `select=` servie telle quelle).
    const lignes = [
      { id: 'ebay_comptes', data: SRV.ebay_comptes },
      { id: 'ebay_listings', data: { items: SRV.ebay_listings.items.map((x) => ({ itemId: x.itemId, title: x.title, sku: x.sku, photo: x.photo })), capturedAt: MAINTENANT } },
    ];
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(lignes.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(lignes.filter((r) => ids.includes(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (24 déc.) eBay est fermé à tous : le banc joue le propriétaire (sites ouverts)
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (VRAIES.has(body.action)) { const r = await appelerRoute(body); return j(r.corps, r.code || 200); }
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom, plein) => { try { await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-analyse-${nom}.png`), fullPage: !!plein }); } catch (_) {} };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
async function ouvrirAnalyse(pg) {
  if (process.env.BANC_DEBUG) pg.on('console', (m) => console.log('   [page]', m.text().slice(0, 200)));
  try { await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); }
  // (10 déc. soir) « Analyse » est dans la feuille du « ⋯ » de l'onglet (plus sous les parties).
  try { await attendre(pg, '[data-ebe-tuiles]'); const o = await pg.$('[data-ebe-plus-ordi]'); if (o && await o.isVisible()) await o.click(); else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true }))); await attendre(pg, '[data-ebe-feuille] [data-ebe-rubrique="analyse"]'); } catch (e) { await capt(pg, 'echec-rubrique'); console.log('   url', pg.url(), (await pg.evaluate(() => document.body.innerText.slice(0, 400))).replace(/\n/g, ' | ')); throw e; }
  await pg.click('[data-ebe-feuille] [data-ebe-rubrique="analyse"]');
  await attendre(pg, '[data-eban-tout]');
}
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0, hors: [] };
  for (const x of document.querySelectorAll('[data-eban-tout] button, [data-eban-tout] a, [data-eban-tout] [role="button"]')) { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5) r.petits.push((x.textContent || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  for (const c of document.querySelectorAll('[data-eban-tout] .n-groupe, [data-eban-tout] .ebt-carte')) { const bc = c.getBoundingClientRect(); for (const x of c.children) { const b = x.getBoundingClientRect(); if (b.width && (b.right > bc.right + 1 || b.left < bc.left - 1)) r.hors.push((x.className || '') + ':' + (x.textContent || '').slice(0, 30)); } }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const mod = await import(pathToFileURL(path.join(RACINE, 'api', 'ebay.js')).href);
  routeEbay = mod.default;
  srv.listen(PORT);
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    // ── 390 tactile, clair
    remettreServeur(); envois = [];
    let { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false);
    await essaie('R/E/N lecture', async () => {
      await ouvrirAnalyse(pg);
      dit(true, 'R1. l’onglet eBay porte la rubrique « Analyse », elle ouvre les trois blocs');
      await attendre(pg, '[data-eban="pourquoi"][data-eban-etat="lu"]');
      await attendre(pg, '[data-eban="niveau"][data-eban-etat="lu"]');
      await attendre(pg, '[data-eban="visible"][data-eban-etat="lu"]');
      dit(true, 'R2. les trois blocs sont LUS (entonnoir, niveau vendeur, caractéristiques)');
      const et = await pg.$$eval('[data-eban-etape]', (l) => l.map((x) => x.getAttribute('data-eban-etape') + '=' + (x.getAttribute('data-n') || x.querySelector('.eban-etape-n')?.textContent || '').replace(/\s/g, '')));
      dit(et.length === 4, 'E1. l’entonnoir : 4 étapes', et.join(' '));
      dit(et.some((x) => /^ventes=2$/.test(x)), 'E2. les ventes de 30 jours : 2 (la somme d’eBay)', et.join(' '));
      const gestes = await pg.$$eval('[data-eban-annonce]', (l) => l.map((x) => [x.getAttribute('data-eban-annonce'), x.getAttribute('data-eban-geste') || '', x.textContent]));
      dit(gestes.length === 3, 'E3. un geste par annonce à revoir (3) ; celle qui vend et celle de 2 jours ne sont pas jugées', JSON.stringify(gestes.map((g) => g.slice(0, 2))));
      const g = Object.fromEntries(gestes.map((x) => [x[0], x[1]]));
      dit(g['110000000001'] === 'aspects' && g['110000000002'] === 'photo' && g['110000000003'] === 'prix' && !g['110000000004'] && !g['110000000005'], 'E4. peu vue ⇒ caractéristiques ; peu cliquée ⇒ photo ; vue sans achat ⇒ prix ; trop tôt et « vend » absents', JSON.stringify(g));
      dit(gestes.every((x) => !/\d\s?€|€\s?\d|EUR/.test(x[2])), 'E5. AUCUN montant dans les gestes (jamais un prix conseillé)', gestes.map((x) => x[2]).join(' | ').slice(0, 300));
      const niv = await pg.$eval('[data-eban="niveau"]', (x) => x.textContent);
      const crit = await pg.$$eval('[data-eban-critere]', (l) => l.map((x) => x.getAttribute('data-eban-critere')));
      dit(crit.length >= 1 && /Top|Au-dessus|standard/i.test(niv), 'N1. le niveau vendeur est nommé, ce qui bloque pour monter est listé', crit.join(',') + ' · ' + niv.slice(0, 160));
      const m = await mesures(pg);
      dit(m.horiz <= 0 && m.hors.length === 0, 'V1. 390 : aucun défilement horizontal, rien hors de sa carte', JSON.stringify(m));
      dit(m.petits.length === 0, 'V2. 390 : cibles au doigt ≥ 44 px', m.petits.join(' | '));
      dit(m.pleins <= 1, 'V3. au plus un bouton plein', String(m.pleins));
      dit(!envois.some((e) => e.action === 'completeraspects'), 'A0. en lisant, rien n’est écrit');
      await capt(pg, '390-clair-haut');
      await capt(pg, '390-clair-page', true);
    });
    await essaie('A série', async () => {
      const n = await pg.getAttribute('[data-eban-serie]', 'data-eban-serie');
      dit(n === '1', 'A1. « Compléter 1 annonce » : seule l’annonce dont la fiche est certaine (N° 12)', n);
      await pg.click('[data-eban-serie]');
      await attendre(pg, '.vrm-confirmation');
      await capt(pg, '390-clair-confirmation');
      await pg.locator('.vrm-confirmation').getByRole('button', { name: 'Annuler', exact: true }).click();
      await pg.waitForTimeout(400);
      dit(!envois.some((e) => e.action === 'completeraspects'), 'A2. « Annuler » : RIEN ne part');
      await pg.click('[data-eban-serie]');
      await attendre(pg, '.vrm-confirmation');
      await pg.locator('.vrm-confirmation').getByRole('button', { name: 'Compléter', exact: true }).click();
      await attendre(pg, '[data-eban-serie-faits]');
      const e = envois.filter((x) => x.action === 'completeraspects');
      const e1 = e[0] || {};
      dit(e.length === 1 && e1.itemId === '110000000001' && e1.confirme === true && JSON.stringify(e1.ajouts) === '{"Marque":"Nike","Pointure":"42"}', 'A3. confirmé : UN envoi, le certain seul (Marque Nike, Pointure 42), `confirme`', JSON.stringify(e));
      dit(e.every((x) => !/price|prix|quantity|shipping|livraison/i.test(JSON.stringify(x))), 'A4. aucun prix, quantité ni livraison dans l’envoi');
      const rev = APPELS.filter((x) => x.nom === 'ReviseItem');
      dit(rev.length === 1 && !/Price|Quantity|Shipping/.test(rev[0].corps) && JSON.stringify(ITEMS['110000000001'].specs) === '{"Marque":["Nike"],"Pointure":["42"]}', 'A5. eBay reçoit l’ID et les caractéristiques seulement, et l’annonce relue les porte', rev.map((x) => x.corps.slice(0, 200)).join(' | '));
      dit((await pg.getAttribute('[data-eban-serie-faits]', 'data-eban-serie-faits')) === '1', 'A6. « 1 sur 1 » dit après la relecture');
      await capt(pg, '390-clair-apres');
    });
    dit(errs.length === 0, 'V4. aucune erreur de page (390)', errs.join(' | '));
    await ctx.close();

    // ── droit Analytics manquant
    remettreServeur({ scope: true }); envois = [];
    ({ ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false));
    await essaie('S scope', async () => {
      await ouvrirAnalyse(pg);
      await attendre(pg, '[data-eban-reconnecte]');
      await pg.waitForTimeout(800);
      const n = await pg.$$eval('[data-eban-reconnecte], [data-eban-reconnecter]', (l) => l.filter((x) => x.getBoundingClientRect().width).length);
      const txt = await pg.$eval('[data-eban-tout]', (x) => x.textContent);
      const nTxt = (txt.match(/Reconnecte eBay pour voir ceci/g) || []).length;
      dit(nTxt === 1, 'S1. droit manquant ⇒ « Reconnecte eBay pour voir ceci » UNE fois', nTxt + ' fois · ' + n + ' éléments');
      dit(txt.replace(/\s/g, '').length > 60, 'S2. jamais un écran vide', txt.slice(0, 200));
      await capt(pg, '390-scope');
    });
    dit(errs.length === 0, 'V5. aucune erreur de page (scope)', errs.join(' | '));
    await ctx.close();

    // ── 1512 sombre
    remettreServeur(); envois = [];
    ({ ctx, pg, errs } = await ouvrir(b, { width: 1512, height: 982 }, true));
    await essaie('1512 sombre', async () => {
      await ouvrirAnalyse(pg);
      await attendre(pg, '[data-eban="pourquoi"][data-eban-etat="lu"]');
      await attendre(pg, '[data-eban="visible"][data-eban-etat="lu"]');
      const m = await mesures(pg);
      dit(m.horiz <= 0 && m.hors.length === 0 && m.petits.length === 0 && m.pleins <= 1, 'V6. 1512 sombre : rien ne déborde, cibles ≥ 44 px, un plein au plus', JSON.stringify(m));
      await capt(pg, '1512-sombre');
      await capt(pg, '1512-sombre-page', true);
      await pg.click('[data-eban-aspects="110000000001"]');
      await attendre(pg, '[data-eban-feuille]');
      await capt(pg, '1512-sombre-feuille');
      const certains = await pg.$$eval('[data-eban-certain]', (l) => l.map((x) => x.getAttribute('data-eban-certain')));
      dit(certains.sort().join() === 'Marque,Pointure', 'A7. la feuille : le certain (Marque, Pointure), le reste à remplir sur eBay', certains.join());
    });
    dit(errs.length === 0, 'V7. aucune erreur de page (1512)', errs.join(' | '));
    await ctx.close();
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
