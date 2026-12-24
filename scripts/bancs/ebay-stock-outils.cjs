// Banc : eBay → « Stock et outils » (22 déc. 2026, lot ebay-complet — src/ebay/EbayComplet.jsx). Rendu réel (dist/) ; /api/ebay
// pour ses actions est la VRAIE route `api/ebay.js`, EXÉCUTÉE ici contre un FAUX eBay aux réponses INVENTÉES, à la forme de
// la documentation officielle (seller_standards_profile, Finances transaction, Stores, Recommendation, Trading
// ReviseInventoryStatus / GetUserPreferences). Un vendeur en gros volume : 1 200 annonces, 60 commandes. Aucune donnée réelle.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-stock-outils.cjs
// Captures (à REGARDER) : scripts/bancs/captures/ebay-stock-outils-*.png. 390 et 1512, clair et sombre.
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

// ── LE FAUX eBAY (côté serveur) : formes de la documentation officielle, valeurs INVENTÉES ─────────────────────────────
const N_ANN = 1200;   // un vendeur en gros volume (dropshipping) : 1 200 annonces
let SRV = {}, APPELS = [];
const jours = (n) => iso(MAINTENANT - n * JOUR);
const remettreServeur = () => {
  const items = Array.from({ length: N_ANN }, (_, i) => ({ itemId: String(130000000000 + i), title: (i % 3 ? 'Coque téléphone modèle ' : 'Lampe LED bureau ') + (i + 1), sku: 'DS-' + (1000 + i), price: (9.9 + (i % 40)).toFixed(2), currency: 'EUR', qty: String(5 + (i % 50) * 20), vendus: String(i % 7), depuis: jours(30 + (i % 60)) }));
  const orders = [];
  for (let k = 0; k < 60; k++) orders.push({ orderId: '27-' + String(10000 + k) + '-00001', creationDate: jours(k % 29 + 0.5), orderPaymentStatus: 'PAID', lineItems: [{ lineItemId: 'L' + k, sku: 'DS-' + (1000 + (k % 6)), quantity: 1 + (k % 3), title: items[k % 6].title }] });
  SRV = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'professionnel', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_listings: { items, capturedAt: MAINTENANT },
    ebay_orders: { orders, capturedAt: MAINTENANT },
    ebay_pub_budget: { plafondC: 5000 },
  };
  APPELS = [];
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const money = (v) => ({ value: v, currency: 'EUR' });
const fauxEbay = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const ud = decodeURIComponent(u);
    if (/id=like\.ebay_orders/.test(ud)) return json([{ id: 'ebay_orders', orders: SRV.ebay_orders.orders }]);
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let c = null; try { c = JSON.parse(opts.body); } catch (_) {}
      const l = Array.isArray(c) ? c[0] : c; const lid = id || (l && l.id);
      if (lid && l && l.data) SRV[lid] = l.data;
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
    if (nom === 'ReviseInventoryStatus') {
      const ids = [...corps.matchAll(/<ItemID>(\d+)<\/ItemID>/g)].map((m) => m[1]);
      return xml(`<ReviseInventoryStatusResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${ids.map((i) => `<InventoryStatus><ItemID>${i}</ItemID></InventoryStatus>`).join('')}</ReviseInventoryStatusResponse>`);
    }
    if (nom === 'GetUserPreferences') return xml('<GetUserPreferencesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><CombinedPaymentPreferences><CombinedPaymentOption>DiscountSpecified</CombinedPaymentOption></CombinedPaymentPreferences></GetUserPreferencesResponse>');
    if (nom === 'GetShippingDiscountProfiles') return xml('<GetShippingDiscountProfilesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><CurrencyID>EUR</CurrencyID><CombinedDuration>Days_14</CombinedDuration></GetShippingDiscountProfilesResponse>');
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    APPELS.push({ chemin: new URL(u).pathname });
    if (u.includes('/seller_standards_profile')) return json({ standardsProfiles: [
      { program: 'PROGRAM_EU', standardsLevel: 'TOP_RATED', cycle: { cycleType: 'CURRENT' }, metrics: [{ metricKey: 'DEFECTIVE_TRANSACTION_RATE', name: 'Transactions défectueuses', value: { value: 0.45 }, thresholdUpperBound: { value: 0.5 } }, { metricKey: 'SHIPPING_MISS_RATE', name: 'Envois en retard', value: { value: 1.2 }, thresholdUpperBound: { value: 3 } }] },
      { program: 'PROGRAM_EU', standardsLevel: 'ABOVE_STANDARD', cycle: { cycleType: 'PROJECTED' }, metrics: [] }] });
    if (u.includes('/sell/finances/v1/transaction')) return json({ transactions: [
      { transactionId: 'T1', orderId: '27-10000-00001', transactionType: 'SALE', bookingEntry: 'CREDIT', amount: money('88.00'), totalFeeBasisAmount: money('100.00'), totalFeeAmount: money('12.00'), transactionDate: jours(3),
        orderLineItems: [{ lineItemId: 'L0', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: money('11.65') }, { feeType: 'FINAL_VALUE_FEE_FIXED_PER_ORDER', amount: money('0.35') }] }] },
      { transactionId: 'T1A', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: money('6.00'), references: [{ referenceId: '27-10000-00001', referenceType: 'ORDER_ID' }], transactionDate: jours(3) }], total: 2 });
    if (u.includes('/sell/stores/v1/store/categories')) return json({ storeCategories: [{ categoryId: '1', categoryName: 'Coques' }, { categoryId: '2', categoryName: 'Lampes' }] });
    if (u.includes('/sell/stores/v1/store')) return json({ name: 'Boutique inventée', url: 'https://www.ebay.fr/str/inventee', urlPath: 'inventee' });
    if (u.includes('/sell/recommendation/v1/find')) return json({ listingRecommendations: [{ listingId: '130000000000', marketing: { ad: { promoteWithAd: 'RECOMMENDED', bidPercentages: [{ basis: 'TRENDING', value: '4.5' }] } } }] });
    return json({}, 404);
  }
  return json({}, 404);
};
const VRAIES = new Set(['vitesse', 'exporter', 'niveaualerte', 'pubbudgetlire', 'pubbudgetregler', 'masseappliquer', 'masseapercu', 'conseilslire', 'boutiquelire', 'portcombinelire', 'portcombineregler', 'fraisventes', 'secondechancelire', 'cataloguechercher']);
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
let pgCourant = null;
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { try { if (pgCourant) { fs.mkdirSync(CAPT, { recursive: true }); await pgCourant.screenshot({ path: path.join(CAPT, 'ebay-stock-outils-echec-' + quoi + '.png'), fullPage: true }); } } catch (_) {} dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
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
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse outils'.split(' ').map((k) => [k, true])) }));
    // La fiche du N° 12 (une seule) : Nike, pointure 42 — lue par identité (SKU VRM-12), jamais par le titre.
    
    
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
      { id: 'ebay_listings', data: { items: SRV.ebay_listings.items.slice(0, 20), capturedAt: MAINTENANT } },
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
const capt = async (pg, nom, plein) => { try { await pg.waitForTimeout(600); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-stock-outils-${nom}.png`), fullPage: !!plein }); } catch (_) {} };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
async function ouvrirOutils(pg) {
  if (process.env.BANC_DEBUG) pg.on('console', (m) => console.log('   [page]', m.text().slice(0, 200)));
  try { await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); }
  // La feuille du « ⋯ » : la ligne « Outils » (téléphone), le rond de la tête (ordinateur), sinon l'événement de la barre ; rejoué
  // jusqu'à ce qu'elle s'ouvre (l'écouteur de l'écran peut se poser après le premier rendu).
  for (let i = 0; i < 20 && !(await pg.$('[data-ebe-feuille]')); i++) {
    const o = await pg.$('[data-ebe-plus-ordi]'), l = await pg.$('[data-ebe-reglages]');
    try {
      if (o && await o.isVisible()) await o.click({ timeout: 3000 });
      else if (l) { await l.scrollIntoViewIfNeeded(); await l.click({ timeout: 3000 }); }
      else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ebay' }, cancelable: true })));
    } catch (_) {}
    await pg.waitForTimeout(700);
  }
  await pg.click('[data-ebe-feuille] [data-ebe-rubrique="outils"]');
  await attendre(pg, '[data-ebay-complet]');
}
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0, hors: [] };
  for (const x of document.querySelectorAll('[data-ebay-complet] button, [data-ebay-complet] a, [data-ebay-complet] [role="button"]')) { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5) r.petits.push((x.textContent || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  for (const c of document.querySelectorAll('[data-ebay-complet] .n-groupe')) { const bc = c.getBoundingClientRect(); for (const x of c.querySelectorAll('*')) { const b = x.getBoundingClientRect(); if (b.width && (b.right > bc.right + 1 || b.left < bc.left - 1)) { r.hors.push((x.className || x.tagName) + ''); break; } } }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein, [data-n-variante="plein"]')].filter((x) => x.getBoundingClientRect().width > 0).length;
  r.rangees = document.querySelectorAll('[data-ebay-complet] [data-ecomp-article]').length;
  return r;
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const mod = await import(pathToFileURL(path.join(RACINE, 'api', 'ebay.js')).href);
  routeEbay = mod.default;
  srv.listen(PORT);
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nom, vp, sombre] of [['390-clair', { width: 390, height: 844 }, false], ['390-sombre', { width: 390, height: 844 }, true], ['1512-clair', { width: 1512, height: 982 }, false], ['1512-sombre', { width: 1512, height: 982 }, true]]) {
      remettreServeur(); envois = [];
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre); pgCourant = pg;
      await essaie(nom, async () => {
        await ouvrirOutils(pg);
        await attendre(pg, '[data-ecomp="stock"][data-ecomp-etat]:not([data-ecomp-etat="lecture"])');
        const etat = await pg.getAttribute('[data-ecomp="stock"]', 'data-ecomp-etat');
        const est = await pg.$$eval('[data-ecomp-article]', (l) => l.map((x) => x.getAttribute('data-ecomp-estime') + ':' + x.textContent));
        dit(Number(etat) === 6 && est.every((x) => /^oui:.*estimé/.test(x)), nom + ' · S1 stock : 6 articles vendus, chaque rupture marquée « estimé »', etat + ' ' + est.slice(0, 2).join(' | '));
        try { await attendre(pg, '[data-ecomp="niveau"][data-ecomp-perte="true"]', 15000); } catch (e) { console.log('   niveau : ' + await pg.$eval('[data-ecomp="niveau"]', (x) => x.getAttribute('data-ecomp-perte') + ' · ' + x.textContent.slice(0, 200))); throw e; }
        dit(true, nom + ' · N1 niveau : eBay prévoit une baisse ⇒ alerte');
        await attendre(pg, '[data-ecomp="pub"][data-ecomp-plafond="5000"]');
        dit(true, nom + ' · P1 SON plafond de pub lu (50 €)');
        const m = await mesures(pg);
        dit(m.horiz <= 0 && m.hors.length === 0, nom + ' · V1 aucun défilement horizontal, rien hors de sa carte', JSON.stringify(m));
        dit(m.petits.length === 0, nom + ' · V2 cibles ≥ 44 px', m.petits.join(' | '));
        dit(m.pleins <= 1, nom + ' · V3 au plus un plein', String(m.pleins));
        await capt(pg, nom + '-haut');
        // Chaque partie amenée à l'écran puis capturée (le conteneur défile : une capture « pleine page » ne la verrait pas).
        for (const partie of ['niveau', 'pub', 'frais', 'seconde-chance', 'colis', 'port', 'boutique', 'catalogue']) {
          try { await pg.locator(`[data-ecomp="${partie}"]`).first().scrollIntoViewIfNeeded(); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(CAPT, `ebay-stock-outils-${nom}-${partie}.png`) }); } catch (_) {}
        }
        try { await pg.locator('[data-ecomp="masse"]').first().scrollIntoViewIfNeeded(); } catch (_) {}
        if (nom === '390-clair') {
          // Masse : 200 quantités (dropshipping) collées ⇒ 3 lots ; Annuler ⇒ rien ; Appliquer ⇒ 3 requêtes de 80 au plus.
          const csv = 'itemId;quantite\n' + Array.from({ length: 200 }, (_, i) => `${130000000000 + i};${50000 + i}`).join('\n') + '\nabc;3\n';
          await pg.fill('[data-ecomp-csv]', csv);
          await attendre(pg, '[data-ecomp-lots="3"]');
          dit((await pg.getAttribute('[data-ecomp-lignes]', 'data-ecomp-lignes')) === '200', 'M1 200 lignes lues, la ligne illisible dite, 3 lots');
          await capt(pg, nom + '-masse');
          await pg.click('[data-ecomp-appliquer]');
          await attendre(pg, '.vrm-confirmation');
          await pg.locator('.vrm-confirmation').getByRole('button', { name: 'Annuler', exact: true }).click();
          await pg.waitForTimeout(300);
          dit(!envois.some((e) => e.action === 'masseappliquer'), 'M2 « Annuler » : rien ne part');
          await pg.click('[data-ecomp-appliquer]');
          await attendre(pg, '.vrm-confirmation');
          await pg.locator('.vrm-confirmation').getByRole('button', { name: 'Appliquer', exact: true }).click();
          await attendre(pg, '[data-ecomp-progres]');
          await capt(pg, nom + '-masse-progres');
          await pg.waitForSelector('[data-ecomp="masse"] .n-faits', { timeout: 30000 });
          const env = envois.filter((e) => e.action === 'masseappliquer');
          const rev = APPELS.filter((a) => a.nom === 'ReviseInventoryStatus');
          dit(env.length === 3 && env.every((e) => e.confirme === true && e.lignes.length <= 80) && rev.length === 50 && rev.some((a) => /<Quantity>50199<\/Quantity>/.test(a.corps)), 'M3 3 requêtes confirmées de 80 au plus ⇒ 50 appels ReviseInventoryStatus de 4 ; 50 199 envoyé tel quel (aucun plafond VRM)', JSON.stringify({ env: env.length, rev: rev.length }));
          const faits = await pg.$eval('[data-ecomp="masse"] .n-faits', (x) => x.textContent);
          dit(/200/.test(faits), 'M4 bilan : 200 modifiées', faits);
          await capt(pg, nom + '-masse-bilan');
        }
      });
      dit(errs.length === 0, nom + ' · V4 aucune erreur de page', errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
