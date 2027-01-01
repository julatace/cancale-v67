// Banc : FINITIONS DU STOCK — la pièce 3D n'existe plus à l'écran ; ce qu'elle savait faire, le meuble dessiné le fait.
//
// ⚠️ (1er janv. 2027) RÉÉCRIT. Ce banc (17 oct.) jugeait la pièce 3D. Le 5 nov., Julien : « garder seulement la méthode de rangement annonce →
// case sur des étagères que l'on modélise comme on veut, en vue 2D » (docs/passation/2026-11-05-stock-2d.md) : `RoomPlan` n'était plus monté nulle
// part ; son code est retiré le 1er janv. 2027 (« Retirer le Stock 3D »), ses données gardées. L'attente est donc INVERSÉE (aucune 3D, `vrm_room` intacte) et chaque exigence est jugée sur l'écran SERVI
// (StockV4 au téléphone, StockV2 à l'ordinateur), ici ou dans le banc qui la porte déjà. Les mêmes pièces d'hier sont servies.
//   0    les pièces d'hier (en L, grande, portants, bacs, pile, table, bois, photos…), choix « pièce » mémorisé : aucune 3D, aucun plan de
//        secours, le moteur 3D n'est pas téléchargé, `vrm_room` n'est jamais réécrite ni effacée, aucune erreur ;
//   I    SANS WebGL : le même Stock, le meuble dessiné avec ses cases ;
//   II   GRAND STOCK (32 meubles) : chaque meuble est atteint, aucune étiquette (N°, adresse) n'en recouvre une autre, aucune n'est coupée ;
//   III  PORTANT : chaque cintre montre SON N°, lisible (≥ 11 px), entier ;
//   IV, V, VIII  toucher une place libre, choisir l'article ⇒ écrit dans CETTE case, rien d'autre ne bouge ; un article déjà rangé
//        n'est pas proposé ; au doigt (390) comme à la souris (1512) ; aucun débordement ;
//   XVI  photos : une photo sûre se montre sur SA case ; un N° porté par deux fiches aux photos différentes n'en choisit aucune ;
//        sans photo, ou photo disparue (404), le N° seul.
//   Ailleurs : VI, V « retirer » (la pile descend d'un cran, les autres colonnes ne bougent pas) ⇒ stock-etageres D/E/F ; IX, X, XII–XV
//   (plateaux réglés, gravité) ⇒ stock-planches, stock-meuble-vu D ; XI (portant à deux barres) ⇒ stock-portants ; VII (chercher dit le meuble
//   et la case ; réduire un meuble plein demande et nomme) ⇒ stock-simple R2, R4 ; V « déplacer un meuble » ⇒ stock-etageres G.
// Données INVENTÉES. BANC_PORT, BANC_DIST, CAPTURES=dossier, SEUL=0,II (sections).
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7111;
const CAPT = process.env.CAPTURES || os.tmpdir();
const CHROME = '/opt/pw-browsers/chromium';

const L = [[0, 0], [8, 0], [8, 3], [4.5, 3], [4.5, 6], [0, 6]];
const PLAN_L = { rooms: [{ id: 'r1', name: 'Atelier en L', room: { w: 8, h: 6, wallH: 3, poly: L }, items: [
  { id: 'm1', type: 'metal', name: 'Étagère coin', x: 6.5, y: 0.1, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': ['401'] } },
  { id: 't1', type: 'table', name: 'Table du bas', x: 0.5, y: 4.5, w: 2, h: 1, rows: 1, cols: 3, h3d: 0.5, slots: {} },
] }], active: 'r1' };
const PLAN_RECT = { rooms: [{ id: 'r1', name: 'Atelier', room: { w: 8, h: 6, wallH: 3 }, items: PLAN_L.rooms[0].items }], active: 'r1' };
// Une GRANDE pièce : 32 étagères serrées le long des murs.
const grand = [];
for (let i = 0; i < 16; i++) grand.push({ id: 'n' + i, type: 'metal', name: 'Étagère nord ' + (i + 1), x: 0.2 + i * 1.3, y: 0.1, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': [String(100 + i)] } });
for (let i = 0; i < 16; i++) grand.push({ id: 's' + i, type: 'metal', name: 'Étagère sud ' + (i + 1), x: 0.2 + i * 1.3, y: 13.3, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: {} });
const PLAN_GRAND = { rooms: [{ id: 'r1', name: 'Entrepôt', room: { w: 22, h: 14, wallH: 3.2 }, items: grand }], active: 'r1' };
const PLAN_NICHES = { rooms: [{ id: 'r1', name: 'Boutique', room: { w: 8, h: 6, wallH: 3 }, items: [
  { id: 'c1', type: 'cintres', name: 'Portant vestes', x: 1, y: 0.2, w: 1.5, h: 0.5, rows: 1, cols: 6, h3d: 1.1, slots: { '0_2': ['501'] } },
  { id: 'b1', type: 'bacs', name: 'Bacs bijoux', x: 4, y: 0.1, w: 1.2, h: 0.45, rows: 4, cols: 3, h3d: 1.25, slots: { '3_0': ['801'] } },
  { id: 'm1', type: 'metal', name: 'Étagère baskets', x: 6.3, y: 0.1, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': ['401', '402'] } },
  { id: 't1', type: 'table', name: 'Table', x: 2, y: 3.5, w: 2, h: 1, rows: 1, cols: 3, h3d: 0.5, slots: {} },
] }], active: 'r1' };
const PLAN_PILE = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'p1', type: 'pile', name: 'Cartons au sol', x: 2, y: 2, w: 1.5, h: 0.5, rows: 3, cols: 3, cell: 0.5, h3d: 0.34, nums: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], lift: 0 },
] }], active: 'r1' };
// IX. Étagère métal 5 niveaux × 2 cases, N°601 et N°602 au 2ᵉ niveau depuis le haut.
const PLAN_PLATEAUX = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'm1', type: 'metal', name: 'Étagère réglable', x: 2, y: 0.1, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '1_0': ['601'], '1_1': ['602'] } },
] }], active: 'r1' };
// X. Table 2 places, un plateau dessous (rows 3 = dessus + plateau + sol) : N°701 dessus, N°702 et N°703 sur le plateau du dessous.
const PLAN_TABLE = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 't1', type: 'table', name: 'Table à étagère', x: 2, y: 2, w: 2, h: 1, rows: 3, cols: 2, h3d: 0.5, slots: { '0_0': ['701'], '1_0': ['702'], '1_1': ['703'] } },
] }], active: 'r1' };
// XI. Portant 3 cintres, 2 barres : N°801 et N°802 en haut, N°803 en bas (sous le 802).
const PLAN_PORTANT = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'p1', type: 'cintres', name: 'Portant', x: 2, y: 2, w: 0.8, h: 0.5, rows: 2, cols: 3, h3d: 1.15, slots: { '0_0': ['801'], '0_1': ['802'], '1_1': ['803'] } },
] }], active: 'r1' };
// XII. Étagère à bacs 3 niveaux × 2 cases : N°901 et N°902 en haut, N°903 au milieu (sous le 902).
const PLAN_BACS = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'b1', type: 'bacs', name: 'Bacs', x: 2, y: 0.1, w: 1.2, h: 0.45, rows: 3, cols: 2, h3d: 1.25, slots: { '0_0': ['901'], '0_1': ['902'], '1_1': ['903'] } },
] }], active: 'r1' };
// XIII. Étagère BOIS 4 niveaux × 2 cases : N°611 au 2ᵉ niveau, colonne 1.
const PLAN_BOIS = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'w1', type: 'bois', name: 'Étagère bois', x: 2, y: 0.1, w: 1.2, h: 0.45, rows: 4, cols: 2, h3d: 1.2, slots: { '1_0': ['611'], '1_1': ['612'] } },
] }], active: 'r1' };
// XV. Anciens meubles (physique « colonne ») : une grille 3 × 2 et une commode 3 × 1.
const PLAN_ANCIENS = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'g1', type: 'grille', name: 'Grille', x: 1, y: 0.1, w: 1, h: 0.5, rows: 3, cols: 2, cell: 0.5, slots: { '2_0': ['921'] } },
  { id: 'k1', type: 'commode', name: 'Commode', x: 3.5, y: 0.1, w: 1.2, h: 0.5, rows: 3, cols: 1, h3d: 1.0, slots: { '2_0': ['922'] } },
] }], active: 'r1' };
// XVI. Les photos sur les cartons : N°931 a une photo sûre, N°932 est porté par deux
// fiches aux photos DIFFÉRENTES (on ne choisit pas), N°933 n'a pas de photo.
const PLAN_PHOTOS = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 6, h: 5, wallH: 3 }, items: [
  { id: 'f1', type: 'metal', name: 'Étagère photos', x: 2, y: 0.1, w: 1.2, h: 0.5, rows: 3, cols: 2, h3d: 1.25, slots: { '2_0': ['931'], '2_1': ['932'], '1_0': ['933'] } },
] }], active: 'r1' };
const PHOTO_A = 'https://images1.vinted.net/t/01_aaa/f800/931.jpeg?s=x', PHOTO_B = 'https://images1.vinted.net/t/02_bbb/f800/932b.jpeg?s=x', PHOTO_C = 'https://images1.vinted.net/t/03_ccc/f800/932c.jpeg?s=x';
const FICHES_PHOTOS = { a931: { numero: '931', title: 'Paire 931', photo: PHOTO_A, numberedAt: 1 }, a932: { numero: '932', title: 'Paire 932', photo: PHOTO_B, numberedAt: 2 }, b932: { numero: '932', title: 'Autre 932', photo: PHOTO_C, numberedAt: 3 }, a933: { numero: '933', title: 'Paire 933', numberedAt: 4 } };
const PNG_ROUGE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4YWOEFTEMLQkAbgpNgUG01EQAAAAASUVORK5CYII=', 'base64');
const FICHES = { a700: { numero: '700', title: 'Paire test 700 taille 42', numberedAt: 7 } };
const PRESENTS = { nums: ['700', '401', '402', '501', '801', '601', '602', '701', '702', '703', '801', '802', '803', '901', '902', '903', '611', '612'], at: Date.now() };
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];

let ko = 0;
// `SEUL=VI,II` ne lance que ces sections (le banc complet prend plusieurs minutes).
const fait = (k) => !process.env.SEUL || process.env.SEUL.split(',').includes(k);
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi + ' — le contrôle a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 160)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : v;
  }
  return out;
};


// Le stock d'aujourd'hui, à côté des pièces d'hier : l'étagère A (4 × 2), le portant P (6 cintres).
const ann = (n, titre, photo) => ({ id: 7000 + Number(n), title: titre, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: photo ? { url: photo } : null });
const ARTICLES = { 401: 'Article 401', 402: 'Article 402', 501: 'Veste 501', 502: 'Veste 502', 700: 'Article 700', 931: 'Article 931', 933: 'Article 933' };
const fichesDe = () => ({ ...Object.fromEntries(Object.entries(ARTICLES).map(([n, t]) => [String(7000 + Number(n)), { numero: n, title: t, accountId: '111', photo: n === '931' ? PHOTO_A : n === '402' ? PHOTO_A.replace('931.jpeg', '402-partie.jpeg') : undefined, numberedAt: '2026-11-20T10:00:00Z' }])),
  7932: { numero: '932', title: 'Article 932', accountId: '111', photo: PHOTO_B, numberedAt: '2026-11-20T10:00:00Z' }, 8932: { numero: '932', title: 'Autre 932', accountId: '111', photo: PHOTO_C, numberedAt: '2026-11-21T10:00:00Z' } });
const MEUBLES = [{ id: 'mA', name: 'Étagère A', cols: 4, rows: 2, type: 'etagere' }, { id: 'mP', name: 'Portant P', cols: 6, rows: 1, type: 'portant' }];
const SLOTS = { 401: { m: 'mA', i: 0 }, 402: { m: 'mA', i: 5 }, 931: { m: 'mA', i: 1 }, 932: { m: 'mA', i: 2 }, 933: { m: 'mA', i: 3 }, 501: { m: 'mP', i: 2 }, 502: { m: 'mP', i: 3 } };
const TEL = { width: 390, height: 844 }, PC = { width: 1512, height: 950 };

async function ouvrir(b, vp, plan, { meubles = MEUBLES, slots = SLOTS, fiches = fichesDe() } = {}) {
  const tel = vp.width < 600;
  const items = Object.entries(fiches).map(([id, f]) => ({ ...ann(0, f.title, f.photo), id: Number(id) }));
  const MAIN = { vinted_annonce_numeros: fiches, vinted_used_numeros: [...new Set(Object.values(fiches).map((f) => f.numero))], vrm_meubles: meubles, vrm_slots: slots, vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' } };
  const ROWS = [{ id: 'vrm_room', data: plan }, { id: 'main', data: MAIN }, { id: 'harvest_111_listings', data: { capturedAt: new Date(Date.now() - 60000).toISOString(), nItems: items.length, payload: { items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: new Date(Date.now() - 60000).toISOString(), payload: { my_orders: [] } } }];
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, ...(tel ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage(); const errs = [], ecrits = [], fichiers = []; let roomLu = 0;
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('request', (q) => { if (/\/assets\//.test(q.url())) fichiers.push(q.url().split('/').pop()); });
  await pg.addInitScript(([m, plan]) => { try {
    localStorage.setItem('vrm_banc_dom_ancien', '');   // le design SERVI (src/designV2/reglage.js)
    if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_garage_view', '"plan"'); localStorage.setItem('vrm_room_plan', JSON.stringify(plan));
    for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, [MAIN, plan]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/\/931\.jpeg|\/932[bc]\.jpeg/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG_ROUGE }) : /402-partie/.test(r.request().url()) ? r.fulfill({ status: 404, body: '' }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const q = route.request(), u = decodeURIComponent(metaVersData(q.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (q.method() !== 'GET') { ecrits.push(q.method() + ' ' + u.split('/rest/v1/')[1].slice(0, 120) + ' ' + (/"id":"vrm_room"/.test(q.postData() || '') ? 'vrm_room' : '')); return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => { if (r.id === 'vrm_room') roomLu++; return sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: new Date().toISOString() }; };
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  const pret = await pg.waitForSelector(tel ? '.ro-ep [data-v4st-case]' : '[data-et-etagere] [data-et-meuble]:not([data-et-loin])', { timeout: 40000 }).then(() => true, () => false);
  await pg.waitForTimeout(1200);
  return { ctx, pg, errs, ecrits, fichiers, pret, tel, roomLu: () => roomLu, slots: () => pg.evaluate(() => JSON.parse(localStorage.getItem('vrm_slots') || '{}')) };
}
const TROIS_D = '[data-stock3d], [data-plan-secours], [data-plan-secours-forme], [data-meuble-choisi], .vrm-main canvas';
// La règle d'une étiquette lisible : visible, entière (son texte tient dans sa boîte), et sans recouvrir une autre.
const etiquettes = (pg, sel) => pg.evaluate((sel) => {
  const L = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' ').trim(), x: r.x, y: r.y, w: r.width, h: r.height, coupe: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline', px: Math.max(...[e, ...e.querySelectorAll('*')].filter((x) => [...x.childNodes].some((n) => n.nodeType === 3 && /\d/.test(n.nodeValue))).map((x) => parseFloat(getComputedStyle(x).fontSize)), 0) }; }).filter((e) => e.w > 0);
  const chev = []; for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i], b = L[k]; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) chev.push(a.t + '×' + b.t); }
  return { n: L.length, chev: chev.slice(0, 5), coupes: L.filter((e) => e.coupe).map((e) => e.t).slice(0, 5), px: L.length ? Math.min(...L.map((e) => e.px)) : 0, textes: L.map((e) => e.t) };
}, sel);

(async () => {
  let b, bSans;
  const sh = (pg, nom) => pg.screenshot({ path: path.join(CAPT, 'stock-finitions-' + nom + '.png') }).catch(() => {});
  try {
    // ── I. SANS WebGL ───────────────────────────────────────────────────────
    if (fait('I')) { bSans = await chromium.launch({ executablePath: CHROME, args: ['--disable-3d-apis', '--disable-webgl', '--disable-gpu', '--no-sandbox', '--no-proxy-server'] });
      for (const [nom, plan] of [['en L', PLAN_L], ['rectangle', PLAN_RECT]]) await essaie('I. ' + nom, async () => {
        const r = await ouvrir(bSans, PC, plan);
        const d = await r.pg.evaluate(() => ({ cases: document.querySelectorAll('[data-et-meuble="mA"] [data-et-place]').length, cintres: document.querySelectorAll('[data-et-meuble="mP"] [data-et-place]').length }));
        dit(r.pret && d.cases === 8 && d.cintres === 6 && !(await r.pg.$(TROIS_D)), `I. sans WebGL (pièce ${nom} d'hier) : les deux meubles dessinés, 8 cases et 6 cintres, aucune vue de secours`, JSON.stringify(d));
        dit(!r.errs.length, `I. aucune erreur d'app sans WebGL (${nom})`, r.errs.join(' | ').slice(0, 200)); await r.ctx.close(); });
      await bSans.close(); bSans = null; }

    b = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--no-proxy-server'] });

    // ── 0. AUCUNE 3D, RIEN D'EFFACÉ ─────────────────────────────────────────
    if (fait('0')) for (const [nom, plan, vp] of [['en L', PLAN_L, PC], ['en L', PLAN_L, TEL], ['entrepôt', PLAN_GRAND, PC], ['entrepôt', PLAN_GRAND, TEL], ['boutique', PLAN_NICHES, PC], ['pile', PLAN_PILE, PC], ['plateaux', PLAN_PLATEAUX, PC], ['table', PLAN_TABLE, PC], ['portant', PLAN_PORTANT, PC], ['bacs', PLAN_BACS, PC], ['bois', PLAN_BOIS, PC], ['anciens', PLAN_ANCIENS, PC], ['photos', PLAN_PHOTOS, TEL]]) await essaie(`0. ${nom} ${vp.width}`, async () => {
      const r = await ouvrir(b, vp, plan); await r.pg.waitForTimeout(1500);
      const reste = await r.pg.evaluate(() => localStorage.getItem('vrm_room_plan'));
      const moteur = r.fichiers.filter((f) => /room3d|three/i.test(f)), ec = r.ecrits.filter((x) => /vrm_room/.test(x));
      dit(r.pret && !(await r.pg.$(TROIS_D)) && !moteur.length, `0. ${vp.width}, pièce « ${nom} » d'hier, choix « pièce » mémorisé : les meubles, aucune 3D, aucun moteur 3D téléchargé`, moteur.join());
      dit(!ec.length && reste === JSON.stringify(plan), `0. ${vp.width}, pièce « ${nom} » : ni réécrite ni effacée (base et appareil)`, ec.join(' | '));
      dit(!r.errs.length, `0. ${vp.width}, pièce « ${nom} » : aucune erreur d'app`, r.errs.join(' | ').slice(0, 200)); await r.ctx.close(); });

    // ── II. GRAND STOCK ─────────────────────────────────────────────────────
    if (fait('II')) for (const vp of [PC, TEL]) await essaie('II. grand stock ' + vp.width, async () => {
      const meubles = Array.from({ length: 32 }, (_, i) => ({ id: 'g' + i, name: 'Étagère ' + (i < 16 ? 'nord ' : 'sud ') + (i % 16 + 1), cols: 6, rows: 2, type: 'etagere' }));
      const fiches = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [String(20000 + i), { numero: String(1000 + i), title: 'Article ' + (1000 + i), accountId: '111', numberedAt: '2026-11-20T10:00:00Z' }]));
      const slots = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [String(1000 + i), { m: 'g' + i, i: i % 12 }]));
      const r = await ouvrir(b, vp, PLAN_GRAND, { meubles, slots, fiches }); const pg = r.pg; const nums = [], rates = [];
      let E = { n: 0 }, pxMin = 99;
      const juger = async (quoi, sel) => { E = await etiquettes(pg, sel); pxMin = Math.min(pxMin, E.px); if (E.chev.length || E.coupes.length || !E.n) rates.push(quoi + ' ' + JSON.stringify({ n: E.n, chev: E.chev, coupes: E.coupes })); };
      if (r.tel) for (let i = 0; i < 32; i++) { await pg.evaluate((i) => document.querySelector(`[data-ro-ep-meuble="g${i}"]`).click(), i); await pg.waitForTimeout(120);
        nums.push(...await pg.$$eval(`.ro-ep [data-mf="g${i}"] [data-v4st-nums]`, (L) => L.map((e) => e.getAttribute('data-v4st-nums') + ':' + e.innerText.trim().split('\n')[0]))); await juger('g' + i, '.ro-ep .ro-ep-num, .ro-ep .ro-ep-case'); }
      else { await pg.waitForFunction(() => !document.querySelector('[data-et-loin]'), null, { timeout: 40000 }).catch(() => {});
        nums.push(...await pg.$$eval('[data-et-etagere] [data-case-num]', (L) => L.map((e) => e.getAttribute('data-case-num') + ':' + e.querySelector('.et-plaque').textContent.replace(/\D/g, '')))); await juger('tout', '[data-et-etagere] .et-plaque, [data-et-etagere] .et-adr'); }
      dit(nums.length === 32 && new Set(nums).size === 32 && nums.every((x) => x.split(':')[0] === x.split(':')[1]), `II. ${vp.width} : 32 meubles, chacun montre son article et SON N°`, `${nums.length} vus`);
      dit(!rates.length, `II. ${vp.width} : aucune étiquette (N°, adresse) n'en recouvre une autre, aucune n'est coupée`, rates.slice(0, 3).join(' · '));
      dit(pxMin >= 10, `II. ${vp.width} : chaque étiquette se lit (≥ 10 px)`, String(pxMin));
      await sh(pg, 'II-' + vp.width); await r.ctx.close(); });

    for (const vp of [PC, TEL]) {
      // ── III, XVI : lire ; IV, V, VIII : poser ──────────────────────────────
      const W = vp.width;
      const meuble = async (r, m) => { if (r.tel) { await r.pg.locator(`[data-ro-ep-meuble="${m}"]`).tap(); await r.pg.waitForTimeout(400); } };
      const la = (r, m, i) => (r.tel ? `.ro-ep [data-mf="${m}"] [data-v4st-i="${i}"]` : `[data-et-place="${m}:${i}"]`);
      if (fait('III')) await essaie('III. portant ' + W, async () => {
        const r = await ouvrir(b, vp, PLAN_NICHES); await meuble(r, 'mP');
        const e = await etiquettes(r.pg, r.tel ? '.ro-ep [data-mf="mP"] .ro-ep-num' : '[data-et-meuble="mP"] .et-plaque');
        dit(e.n === 2 && e.textes.map((t) => t.replace(/\D/g, '')).join() === '501,502' && e.px >= 11 && !e.coupes.length && !e.chev.length, `III. ${W} : les cintres 501 et 502 montrent leur N°, entier, ≥ 11 px`, JSON.stringify(e));
        await sh(r.pg, 'III-' + W); await r.ctx.close(); });
      if (fait('XVI')) await essaie('XVI. photos ' + W, async () => {
        const r = await ouvrir(b, vp, PLAN_PHOTOS); await meuble(r, 'mA'); await r.pg.waitForTimeout(800);
        const ph = {}; for (const [n, i] of [['931', 1], ['932', 2], ['933', 3]]) ph[n] = await r.pg.evaluate((s) => { const e = document.querySelector(s); const im = e && e.querySelector('img'); return e && { num: e.innerText.replace(/\D*(\d+)[\s\S]*/, '$1'), src: im ? (im.currentSrc || im.src).split('/').pop().split('?')[0] : '', peinte: !!im && im.naturalWidth > 0 }; }, la(r, 'mA', i));
        dit(ph['931'] && ph['931'].num === '931' && ph['931'].src === '931.jpeg' && ph['931'].peinte, `XVI. ${W} : N°931 montre SA photo, peinte`, JSON.stringify(ph['931']));
        dit(ph['932'] && ph['932'].num === '932' && !ph['932'].src, `XVI. ${W} : N°932, porté par deux articles aux photos différentes : aucune n'est choisie`, JSON.stringify(ph['932']));
        dit(ph['933'] && ph['933'].num === '933' && !ph['933'].src, `XVI. ${W} : N°933 sans photo : le N° seul`, JSON.stringify(ph['933']));
        // N°402 : sa photo n'existe plus chez Vinted (404) — le N° seul, comme dans la pièce 3D (« illisible ⇒ le numéro seul »), jamais l'icône d'image cassée.
        const c402 = await r.pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); return !!e; }, la(r, 'mA', 5)); await r.pg.waitForTimeout(700);
        const cassees = await r.pg.evaluate((s) => [...document.querySelectorAll(s + ' img')].filter((i) => i.complete && !i.naturalWidth && i.getClientRects().length && getComputedStyle(i).visibility !== 'hidden' && +getComputedStyle(i).opacity > 0).length, la(r, 'mA', 5));
        dit(c402 && cassees === 0, `XVI. ${W} : N°402, photo disparue (404) : le N° seul, aucune image cassée`, `${cassees} image(s) cassée(s) à l'écran`);
        await sh(r.pg, 'XVI-' + W); await r.ctx.close(); });
      for (const [sec, m, i] of [['IV', 'mA', 6], ['V', 'mP', 4]]) if (fait(sec)) await essaie(`${sec}. poser ${W}`, async () => {
        const r = await ouvrir(b, vp, PLAN_NICHES); const pg = r.pg; await meuble(r, m); const avant = await r.slots();
        const l = pg.locator(la(r, m, i)).first(); await l.scrollIntoViewIfNeeded(); const t = await l.boundingBox();
        dit(t && t.width >= 44 && t.height >= 44, `${sec}. ${W} : la place libre fait 44 px au moins`, JSON.stringify(t && [t.width, t.height].map(Math.round)));
        if (r.tel) await l.tap(); else await l.click(); await pg.waitForTimeout(900); await sh(pg, `${sec}-choix-${W}`);
        const C = await pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], dialog[open]')].filter((x) => x.getClientRects().length).pop(); return d ? d.innerText.slice(0, 600) : ''; });
        dit(/700/.test(C) && !/\b(401|402|501|502|931|933)\b/.test(C), `${sec}. ${W} : toucher la place libre propose N°700, jamais un article déjà rangé`, C.replace(/\n/g, ' ').slice(0, 160));
        const c = pg.locator('[data-placer-num="700"]').first(); if (await c.count()) { if (r.tel) await c.tap(); else await c.click(); } await pg.waitForTimeout(1500);
        const ap = await r.slots(); const { 700: pose, ...autres } = ap;
        dit(pose && pose.m === m && pose.i === i, `${sec}. ${W} : N°700 écrit dans CETTE case (${m}:${i})`, JSON.stringify(pose || null));
        dit(JSON.stringify(autres) === JSON.stringify(avant), `${sec}. ${W} : rien d'autre n'a bougé`, '');
        const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
        dit(!r.errs.length && q.sw <= q.iw, `${sec}. ${W} : aucune erreur, aucun débordement`, r.errs.join(' | ').slice(0, 200)); await sh(pg, `${sec}-pose-${W}`); await r.ctx.close(); });
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.message || e).slice(0, 300)); }
  finally { if (bSans) await bSans.close().catch(() => {}); if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ finitions du stock : ${ko} rouge(s)` : '\n✅ finitions du stock : tout est vert');
  process.exit(ko ? 1 : 0);
})();
