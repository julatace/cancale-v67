// Aide des bancs rangement / stock-assistant / stock-gestes (1er janv. 2027) : le Stock D'AUJOURD'HUI (src/stockV2/StockV4.jsx au
// téléphone, StockV2.jsx à l'ordinateur) sur une base INVENTÉE qui garde ce qu'on y écrit (`routeMain`). Le plan 3D (`vrm_room`),
// l'espace « Cases » et son pavé ne sont plus montés nulle part : la place d'un article vit dans `vrm_slots` { N° : { m, i } }.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { servir } = require('./_minipgrest.cjs');
const { routeMain } = require('./_base-ecritures.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.CAPTURES || os.tmpdir();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '44444444-5555-4666-8777-888888888888', VID = '900000777';
const JETON = (() => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256' }) + '.' + b({ sub: UID, aal: 'aal1', role: 'authenticated' }) + '.sig'; })();
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 86400e3, user: { id: UID, email: 'stock@exemple.fr' }, totp: [] };
const iso = (ms) => new Date(ms).toISOString(), frais = (ms) => iso(Date.now() - ms);
const meta = (d) => { const m = {}; for (const [k, v] of Object.entries(d || {})) if (v == null || typeof v !== 'object') m[k] = v; return m; };
const ligne = (id, data) => ({ id, owner: UID, data, meta: meta(data), updated_at: iso(Date.now()) });
const idDe = (n) => String(7500000000 + Number(n));

// { titres: { N°: titre } (en ligne), vendus: { N°: titre }, meubles, slots, pasLu } → la base.
function nouvelleBase({ titres, vendus = {}, meubles = [], slots = {}, pasLu = false }) {
  const tous = { ...titres, ...vendus }, fiches = {};
  for (const [n, t] of Object.entries(tous)) fiches[idDe(n)] = { numero: n, numberedAt: frais((Number(n) + 2) * 864e5), title: t, accountId: VID };
  const items = Object.entries(titres).map(([n, t]) => ({ id: Number(idDe(n)), title: t, brand_title: 'Nike', size_title: '42', price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [] }));
  const nV = Object.keys(vendus);
  const main = { vrm_prenom: 'Banc', vinted_dark: false, vinted_annonce_numeros: fiches, vinted_used_numeros: Object.keys(tous), vrm_meubles: meubles, vrm_slots: slots, vrm_stock_vendus: { nums: nV, at: Date.now() },
    vinted_nums_physiques: { nums: Object.keys(tous), at: Date.now() }, vrm_bienvenue_vue: { at: 'banc' }, vrm_visite_vue: { at: 'banc' }, rev: 3 };
  const rows = [
    ...(pasLu ? [] : [ligne(`harvest_${VID}_listings`, { capturedAt: frais(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } }),
      ligne(`harvest_${VID}_enligne`, { capturedAt: frais(60e3), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) })]),
    ligne(`harvest_${VID}_profile`, { capturedAt: frais(60e3), payload: { user: { id: Number(VID), login: 'compte-stock' } } }),
    ligne(`harvest_${VID}_orders_sold`, { capturedAt: frais(60e3), nItems: 0, payload: { my_orders: [] } }),
    ligne(`harvest_${VID}_orders_purchased`, { capturedAt: frais(60e3), nItems: 0, payload: { my_orders: [] } }),
    ligne(`harvest_${VID}_inbox`, { capturedAt: frais(60e3), nItems: 0, payload: { conversations: [] } }),
    ligne('ebay_listings', { capturedAt: frais(3600e3), items: [] }), ligne('vc_listings', { capturedAt: frais(3600e3), items: {}, liens: {}, complet: true }),
  ];
  return { main: { main: JSON.parse(JSON.stringify(main)), maj: frais(864e5), ecritures: [] }, rows, locales: { vrm_stock_vendus: main.vrm_stock_vendus, vinted_nums_physiques: main.vinted_nums_physiques } };
}
function demarrer(port) {
  const srv = http.createServer((q, r) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = path.join(DIST, f);
    if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  srv.on('error', (e) => { console.log('KO  le port ' + port + ' est pris (' + e.code + ')'); process.exit(1); });
  return new Promise((ok) => srv.listen(port, () => ok(srv)));
}
const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
async function ouvrir(nav, port, tel, base, tab = 'garage') {
  const ctx = await nav.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), timezoneId: 'Europe/Paris', locale: 'fr-FR' });
  const json = (route, d, h, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', ...(h || {}) }, body: typeof d === 'string' ? d : JSON.stringify(d) }).catch(() => {});
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort().catch(() => {}));
  await ctx.route(/supabase\.co\/(auth|storage|functions)\/v1\//, (r) => json(r, /\/user/.test(r.request().url()) ? SESSION.user : { access_token: JETON, refresh_token: 'r', expires_in: 3600, user: SESSION.user }));
  await ctx.route(/supabase\.co\/rest\/v1\//, (route) => {
    const req = route.request(), u = decodeURIComponent(req.url()), m0 = req.method();
    if (m0 === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (/\/rpc\//.test(u)) return json(route, null);
    if (/\/vinted_accounts/.test(u)) return json(route, m0 === 'GET' ? [{ vinted_user_id: VID, login: 'compte-stock', owner: UID, domain: 'www.vinted.fr', access_token: 'x', refresh_token: 'x', csrf_token: 'x', updated_at: frais(0), created_at: frais(60 * 864e5) }] : []);
    if (/select=owner/.test(u) && !/[?&]id=eq\.main(&|$)/.test(u)) return json(route, []);
    if (!/\/app_data/.test(u)) return json(route, [], { 'content-range': '*/0' });
    const m = routeMain(req, base.main); if (m) return json(route, m.body, {}, m.status);
    if (m0 !== 'GET') return json(route, []);
    const r = servir(base.rows, req.url(), req.headers()); return json(route, r.body, { 'content-range': r.range });
  });
  await ctx.route(/\/api\//, (r) => json(r, /mode=confidentialite/.test(r.request().url()) ? { ok: true, uid: UID } : /mode=abonnement/.test(r.request().url()) ? { ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false } : { pret: true }));
  await ctx.addInitScript(([s, uid, loc]) => { try {
    if (!localStorage.getItem('vrm_session')) localStorage.setItem('vrm_session', JSON.stringify(s));
    localStorage.setItem('vrm_local_owner', uid); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
    for (const [k, v] of Object.entries(loc)) if (localStorage.getItem(k) == null) localStorage.setItem(k, JSON.stringify(v));
  } catch (_) {} }, [SESSION, UID, base.locales]);
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://localhost:${port}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const vis = (pg, sel) => pg.locator(sel).locator('visible=true');
const toucher = async (pg, sel, ms = 8000) => { const l = vis(pg, sel).first(); if (pg.viewportSize().width < 600) await l.tap({ timeout: ms }); else await l.click({ timeout: ms }); };
const vient = (pg, sel, ms = 20000) => vis(pg, sel).first().waitFor({ state: 'visible', timeout: ms }).then(() => true, () => false);
const attr = (pg, sel, a) => vis(pg, sel).first().getAttribute(a, { timeout: 4000 }).catch(() => null);
const attendre = async (f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (_) {} await new Promise((r) => setTimeout(r, 200)); } return false; };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const slotsNuage = (base) => base.main.main.vrm_slots || {};
const numerosNuage = (base) => JSON.stringify(Object.entries(base.main.main.vinted_annonce_numeros || {}).map(([k, f]) => [k, f.numero]).sort());
const slotsIci = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('vrm_slots') || '{}'));
// « ⋯ » du Stock, puis une de ses lignes.
const parPlus = async (pg, sel) => { await toucher(pg, pg.viewportSize().width < 600 ? '[data-v4-rond="menu"]' : '[data-sr-plus-ouvrir]', 12000); await vient(pg, sel, 8000); await pg.waitForTimeout(600); await toucher(pg, sel); };
module.exports = { CAPT, nouvelleBase, demarrer, lancer, ouvrir, vis, toucher, vient, attr, attendre, deborde, slotsNuage, numerosNuage, slotsIci, parPlus, idDe };
