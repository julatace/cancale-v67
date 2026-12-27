// Banc : LE STOCK QUI SE RETROUVE EN ENTIER (12 déc. 2026, lot stock) — données INVENTÉES (dépôt public), vrai `dist/`,
// harnais de scripts/bancs/stock-400.cjs (même base : portants de 24 crochets, étagères de 10 × 6, N° 58 porté par DEUX
// annonces présentes — `vrm_num_doublons`, le seul rouge §5).
//   R1  ordinateur (1512) : un modèle porté par N/8 articles ⇒ le NOMBRE est dit (`data-stock-res-total`) et « Voir N de plus »
//       mène à chaque résultat, un à un (avant : 30 montrés, le reste introuvable, rien dit) ;
//   R2  ordinateur : dans la liste, la ligne du N° 58 dit « deux articles sous ce N° » et sa plaque est la plaque doublon ;
//       aucune autre ligne ;
//   R3  téléphone (390) : chercher « 58 » ⇒ le résultat dit « en double » et porte la marque doublon (`data-v4st-res-doublon`, plaque cerclée du
//       rouge `--n-doublon`) ; chercher « 57 » ⇒ aucune ;
//   S1  téléphone, un vendeur qui ne vend PAS que des sneakers (`vrm_je_vends` = autre) : aucune chaussure dessinée dans le Stock
//       (portant ⇒ vêtement, étagère ⇒ carton) ; un vendeur de sneakers : les chaussures restent, aucune autre forme ;
//   S2  téléphone : un meuble plus large que l'écran dit où il continue (`data-v4st-suite` droite → deux → gauche en défilant),
//       et le bord estompé est PEINT (masque calculé) ; un meuble qui tient dans l'écran n'a rien ;
//   V   (12 déc., stock-suite) chercher « 999 » (absent) quand « B999 » est au stock ⇒ « deux articles », son toucher cherche B999 ;
//       « B12 » (absent) ⇒ « 12 » ; « 1999 » ⇒ rien ;
//   D   le meuble qui porte le N° en double s'ouvre SUR sa case (choisie, amenée dans l'écran, sa carte dessous) ; un autre, sans ;
//   T   un titre « Pull en laine T37 » se lit « Pull en laine · T37 » (avant : « · 37 ») ;
//   Q   aucune erreur de page ; aucun N° ni aucune place changés par l'affichage.
// Options : BANC_DIST=<dist> (le build d'avant : R1, R2, R3, S1, S2 rouges) · SHOT=<dossier> · N=400.
// Lancer : npm run build && node scripts/bancs/stock-recherche-entiere.cjs
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const SHOT = process.env.SHOT ? path.resolve(process.env.SHOT) : '';
const FREIN = 1;   // la vitesse n'est pas jugée ici (scripts/bancs/stock-400.cjs la mesure)
const N_BANC = Number(process.env.N || 400);
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();
const DOUBLON = '58';   // un N° RANGÉ (57 est « à ranger » : n % 25 === 7)

function png(w, h, rgb) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ligne = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { ligne[1 + x * 3] = rgb[0]; ligne[2 + x * 3] = rgb[1]; ligne[3 + x * 3] = rgb[2]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => ligne)))), bloc('IEND', Buffer.alloc(0))]);
}
const TEINTES = [[120, 128, 140], [150, 120, 90], [60, 120, 80], [200, 190, 160], [40, 40, 46], [90, 110, 170]].map((c) => png(300, 400, c));

// ── La base ──
const MODELES = ['Adidas Spezial', 'Salomon XT-6', 'Nike Sacai', 'New Balance 990', 'Adidas Handball', 'Nike SB Dunk', 'New Balance 550', 'Asics Gel-1130'];
function fabriquer(N) {
  const meubles = []; const slots = {}; const numeros = {}; const items = [];
  const aRanger = new Set(); for (let n = 1; n <= N; n++) if (n % 25 === 7) aRanger.add(n);
  const aPlacer = []; for (let n = 1; n <= N; n++) if (!aRanger.has(n)) aPlacer.push(n);
  const portants = Math.ceil(N * 0.5 / 72);
  while (aPlacer.length) {
    const portant = meubles.length < portants;
    const m = portant ? { id: 'm' + meubles.length, name: 'Portant ' + (meubles.length + 1), cols: 24, rows: 3, type: 'portant' }
      : { id: 'm' + meubles.length, name: 'Étagère ' + (meubles.length - portants + 1), cols: 10, rows: 6, type: 'etagere' };
    meubles.push(m);
    for (let i = 0; i < m.cols * m.rows && aPlacer.length; i++) {
      if ((i * 7 + meubles.length) % 26 === 5) continue;   // ~4 % de places libres, au milieu
      slots[String(aPlacer.shift())] = { m: m.id, i };
    }
  }
  for (let n = 1; n <= N; n++) {
    const id = 900000 + n; const t = MODELES[n % MODELES.length] + ' ' + (38 + (n % 9));
    const photo = n % 9 === 4 ? null : `http://localhost:PORT/ph/${n % 6}/p${n}.png?n=${n}`;
    numeros[String(id)] = { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 20 * J), photo };
    items.push({ id, title: t, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: photo ? { url: photo } : null, description: '' });
  }
  // Le doublon : une SECONDE annonce présente sous le N° 58 (deux paires sous un N°, §5 — le seul rouge).
  const idD = 990058; const tD = MODELES[3] + ' 44';
  numeros[String(idD)] = { numero: DOUBLON, title: tD, accountId: '111', numberedAt: iso(AUJ - 10 * J), photo: null };
  items.push({ id: idD, title: tD, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: null, description: '' });
  const main = {
    vinted_annonce_numeros: numeros, vinted_used_numeros: Array.from({ length: N }, (_, k) => String(k + 1)),
    vrm_meubles: meubles, vrm_slots: slots, vrm_je_vends: { choix: 'sneakers' },
    vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
    vrm_num_doublons: { nums: [DOUBLON], at: iso(AUJ - 3600e3) },
  };
  const casesTotal = meubles.reduce((s, m) => s + m.cols * m.rows, 0);
  const dernierRange = String(Math.max(...Object.keys(slots).map(Number)));
  return { main, items, meubles, slots, N, aRanger: aRanger.size, casesTotal, dernierRange };
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const serveur = (dist) => http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const ph = /^\/ph\/(\d)\/p\d+\.png$/.exec(u);
  if (ph) { const n = Number((/[?&]n=(\d+)/.exec(q.url) || [])[1] || 0); return setTimeout(() => { r.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' }); r.end(TEINTES[Number(ph[1])]); }, 200 + (n * 37) % 700); }
  let f = u; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS', 'access-control-expose-headers': '*' };

// Dans la page, avant tout script : décalages (comptés depuis l'apparition de l'écran Stock), tâches longues, écarts d'images.
function sonde() {
  const S = window.__s4 = { shifts: [], longues: [], defile: false, ecarts: [], t0Stock: null };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.shifts.push({ v: e.value, t: Math.round(e.startTime), src: (e.sources || []).slice(0, 2).map((s) => { const n = s.node; const el = n && (n.nodeType === 1 ? n : n.parentElement); return el ? el.localName + '.' + String(el.className || '').split(' ').slice(0, 2).join('.') : '?'; }) }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.longues.push({ d: Math.round(e.duration), t: Math.round(e.startTime), defile: S.defile }); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  const t00 = performance.now();
  const boucle = () => { if (S.t0Stock == null && document.querySelector('[data-v4st-vue], [data-et-etagere]')) S.t0Stock = performance.now(); if (S.t0Stock == null && performance.now() - t00 < 60000) requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
  let prec = 0; const tour = (t) => { if (S.defile && prec) S.ecarts.push(t - prec); prec = t; requestAnimationFrame(tour); }; requestAnimationFrame(tour);
}

async function ouvrir(b, port, base, { W, clair }) {
  const tel = W < 700;
  const ctx = await b.newContext({ viewport: tel ? { width: W, height: 844 } : { width: W, height: 945 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: tel ? 3 : 1, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const ecrits = [];
  const mainServi = JSON.parse(JSON.stringify(base.main).replace(/localhost:PORT/g, 'localhost:' + port));
  const ROWS = [
    { id: 'main', data: mainServi },
    { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: base.items.length, payload: { items: base.items.map((it) => (it.photo ? { ...it, photo: { url: it.photo.url.replace('PORT', port) } } : it)) } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  ];
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { try { ecrits.push({ url: u, corps: req.postData() || '' }); } catch (_) {} return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: CORS, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(sonde);
  await pg.addInitScript(({ m, clair }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); else { localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: mainServi, clair });
  if (tel && FREIN > 1) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: FREIN }); }
  const t0 = Date.now();
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, ecrits, t0, tel, mainServi };
}

const ls = (pg, k) => pg.evaluate((k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, k);
const CLES = ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_num_doublons', 'vrm_slots'];


const MOTS_FORMES = { chaussure: 'M2 16c6 0 9-9 15-9' };
const attendreStock = (pg, tel) => pg.waitForSelector(tel ? '[data-v4st-vue="ensemble"] [data-v4st-ouvrir]' : '[data-sr-cherche]', { timeout: 90000 });
const chercherTel = async (pg, q) => {
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-chercher', { detail: { tab: 'garage' }, cancelable: true })));
  await pg.waitForSelector('[data-v4st-cherche]', { timeout: 10000 });
  await pg.fill('[data-v4st-cherche]', q); await pg.waitForTimeout(500);
};
const retourTel = (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-retour', { detail: { tab: 'garage' }, cancelable: true })));

(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const sh = async (pg, nom) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, nom + '.png') }).catch(() => {}); };
  try {
    const base = fabriquer(N_BANC);
    const titreDe = (n) => base.main.vinted_annonce_numeros[String(900000 + n)].title;
    // (12 déc., stock-suite) Un article de l'ARCHIVE (« B999 », §5 013) en ligne, sans case : « 999 » n'existe pas, « B999 » oui.
    { const id = 990999; const t = 'Adidas Gazelle 43'; base.main.vinted_annonce_numeros[String(id)] = { numero: 'B999', title: t, accountId: '111', numberedAt: iso(AUJ - 40 * J), photo: null };
      base.items.push({ id, title: t, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: null, description: '' }); }
    // ── ORDINATEUR ──────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const r = await ouvrir(b, port, base, { W: 1512, clair: false }); const { pg } = r;
      await attendreStock(pg, false); await pg.waitForTimeout(1500);
      const avant = {}; for (const c of CLES) avant[c] = await ls(pg, c);
      const modele = titreDe(Number(DOUBLON)).replace(/\s+\d+$/, '');   // « Nike Sacai » : le modèle du N° 58
      const attendus = []; for (let n = 1; n <= N_BANC; n++) if (titreDe(n).startsWith(modele + ' ')) attendus.push(String(n));
      await pg.fill('[data-sr-cherche]', modele); await pg.waitForTimeout(800);
      const total = await pg.getAttribute('[data-stock-res-total]', 'data-stock-res-total').catch(() => null);
      dit(Number(total) === attendus.length, `R1 — « ${modele} » : le nombre de résultats est dit`, `${total} dit / ${attendus.length} attendus`);
      for (let k = 0; k < 20; k++) { const plus = await pg.$('[data-stock-res-plus]'); if (!plus) break; await plus.click(); await pg.waitForTimeout(250); }
      const rendus = await pg.$$eval('[data-stock-res]', (els) => els.map((e) => e.getAttribute('data-stock-res')));
      const manquent = attendus.filter((n) => !rendus.includes(n));
      dit(attendus.length > 30 && !manquent.length && rendus.length === attendus.length, 'R1 — chaque résultat se rejoint (« Voir N de plus » jusqu\'au dernier)', `${rendus.length}/${attendus.length} rendus, manquent ${manquent.slice(0, 5).join(',')}`);
      await pg.$eval(`[data-stock-res="${DOUBLON}"]`, (e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
      await sh(pg, '1512-recherche-modele');
      const dbl = await pg.$$eval('[data-stock-res]', (els) => els.map((e) => ({ k: e.getAttribute('data-stock-res'), marque: e.hasAttribute('data-stock-res-doublon'), plaque: !!e.querySelector('.n-plaque[data-n-doublon="1"]'), texte: e.textContent })));
      const l58 = dbl.find((x) => x.k === DOUBLON);
      dit(!!(l58 && l58.marque && l58.plaque && /deux articles sous ce N°/.test(l58.texte)), `R2 — la ligne du N° ${DOUBLON} dit « deux articles sous ce N° », plaque doublon`, JSON.stringify(l58 || null).slice(0, 160));
      const autres = dbl.filter((x) => x.k !== DOUBLON && (x.marque || x.plaque));
      dit(!autres.length, 'R2 — aucune autre ligne marquée doublon', autres.map((x) => x.k).join(','));
      const apres = {}; for (const c of CLES) apres[c] = await ls(pg, c);
      dit(!r.errs.length && CLES.every((c) => avant[c] === apres[c]), 'Q — ordinateur : aucune erreur, aucun N° ni aucune place changés', JSON.stringify(r.errs.slice(0, 2)));
      await r.ctx.close();
    }
    // ── TÉLÉPHONE, vendeur de sneakers ──────────────────────────────────────────────────────────────────────────────────
    {
      const r = await ouvrir(b, port, base, { W: 390, clair: false }); const { pg } = r;
      await attendreStock(pg, true); await pg.waitForTimeout(1200);
      const avant = {}; for (const c of CLES) avant[c] = await ls(pg, c);
      await pg.click(`[data-ro-meuble="${base.meubles.find((m) => m.type === 'etagere').id}"]`); await pg.waitForSelector('[data-v4st-ouvert]');   // (26 déc.) les dessins vivent dans le meuble ouvert
      const formes = await pg.$$eval('.v4st [data-v4st-ouvert] path, .v4st[data-v4st-ouvert] path', (ps) => ({ chaussures: ps.filter((p) => (p.getAttribute('d') || '').startsWith('M2 16c6 0 9-9 15-9')).length, autres: ps.filter((p) => p.closest('[data-v4st-forme]')).length }));
      dit(formes.chaussures > 0 && formes.autres === 0, 'S1 — vendeur de sneakers : les chaussures restent, aucune autre forme', JSON.stringify(formes));
      // S2 — le premier portant (24 crochets) : plus large que l'écran.
      const suite = async (sel) => pg.$eval(sel, (e) => ({ suite: e.getAttribute('data-v4st-suite') || '', masque: getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage || 'none', large: e.scrollWidth > e.clientWidth + 2 }));
      // le 2e portant : le 1er porte le N° en double, amené dans l'écran (contrôle D) — il ne part donc pas du bord gauche.
      const mP = `${base.meubles.find((m) => m.type === 'portant' && m.id !== base.slots[DOUBLON].m).id}`; await pg.click(`[data-v4st-pilule="${mP}"]`); await pg.waitForTimeout(500);
      const P = `[data-v4st-ouvert="${mP}"] .v4st-meuble-defile[data-v4st-type="portant"]`;
      const s0 = await suite(P);
      dit(s0.large && s0.suite === 'droite' && /gradient/.test(s0.masque), 'S2 — portant plus large que l\'écran : « continue à droite », bord estompé peint', JSON.stringify(s0));
      await pg.$eval(P, (e) => { e.scrollLeft = 200; }); await pg.waitForTimeout(200);
      const s1 = await suite(P);
      await pg.$eval(P, (e) => { e.scrollLeft = e.scrollWidth; }); await pg.waitForTimeout(200);
      const s2 = await suite(P);
      dit(s1.suite === 'deux' && s2.suite === 'gauche' && /gradient/.test(s2.masque), 'S2 — en défilant : « deux côtés », puis « continue à gauche » au bout', `${s1.suite} → ${s2.suite}`);
      await pg.$eval(P, (e) => { e.scrollLeft = 0; });
      const etroits = await pg.$$eval('.v4st-meuble-defile:not(.is-large)', (els) => els.filter((e) => e.hasAttribute('data-v4st-suite')).length);
      dit(etroits === 0, 'S2 — un meuble qui tient dans l\'écran : rien d\'estompé', String(etroits));
      await sh(pg, '390-ensemble-sneakers'); await retourTel(pg); await pg.waitForTimeout(400);
      // R3 — chercher le N° en double, puis un N° seul.
      await chercherTel(pg, DOUBLON);
      const r58 = await pg.$$eval('[data-v4st-res-paire]', (els) => els.map((e) => { const pl = e.querySelector('.v4st-plaque'); const cs = pl ? getComputedStyle(pl) : null; return { k: e.getAttribute('data-v4st-res-paire'), marque: e.hasAttribute('data-v4st-res-doublon'), contour: cs ? cs.outlineColor + ' ' + cs.outlineStyle : '', texte: e.textContent }; }));
      const rouge = await pg.evaluate(() => { const p = document.createElement('span'); p.style.color = 'var(--n-doublon)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; });
      const x58 = r58.find((x) => x.k === DOUBLON);
      dit(!!(x58 && x58.marque && x58.contour.includes(rouge) && /solid/.test(x58.contour) && /en double/.test(x58.texte)), `R3 — chercher « ${DOUBLON} » : le N° en double est DIT (« en double »), plaque cerclée de rouge`, JSON.stringify(x58 || r58).slice(0, 200));
      await sh(pg, '390-recherche-doublon');
      await chercherTel(pg, '59');
      const r59 = await pg.$$eval('[data-v4st-res-paire]', (els) => els.map((e) => ({ k: e.getAttribute('data-v4st-res-paire'), marque: e.hasAttribute('data-v4st-res-doublon'), dbl: !!e.querySelector('.v4st-plaque.is-doublon') })));
      dit(r59.length > 0 && r59.every((x) => !x.marque && !x.dbl), 'R3 — chercher « 59 » : aucune marque doublon', JSON.stringify(r59).slice(0, 120));
      // V — « 999 » introuvable, « B999 » au stock : deux articles différents, SON toucher cherche l'autre ; « 12 » existe ⇒ « B12 » rien.
      await chercherTel(pg, '999');
      const v1 = await pg.evaluate(() => ({ rien: !!document.querySelector('[data-v4st-rien]'), voisin: (document.querySelector('[data-v4st-voisin]') || { getAttribute: () => null }).getAttribute('data-v4st-voisin'), texte: (document.querySelector('[data-v4st-voisin]') || { textContent: '' }).textContent }));
      dit(v1.rien && v1.voisin === 'B999' && /B999/.test(v1.texte) && /999/.test(v1.texte), 'V — chercher « 999 » : rien, puis « « 999 » et « B999 » : deux articles »', JSON.stringify(v1));
      await sh(pg, '390-recherche-voisin');
      await pg.click('[data-v4st-voisin-voir]').catch(() => {}); await pg.waitForTimeout(500);
      const v2 = await pg.evaluate(() => ({ q: (document.querySelector('[data-v4st-cherche]') || {}).value, res: [...document.querySelectorAll('[data-v4st-res-paire]')].map((e) => e.getAttribute('data-v4st-res-paire')) }));
      dit(v2.q === 'B999' && JSON.stringify(v2.res) === '["B999"]', 'V — « Voir le N° B999 » cherche B999 et le trouve, lui seul', JSON.stringify(v2));
      await chercherTel(pg, 'B12');
      const v3 = await pg.evaluate(() => ({ voisin: (document.querySelector('[data-v4st-voisin]') || { getAttribute: () => null }).getAttribute('data-v4st-voisin') }));
      dit(v3.voisin === '12', 'V — chercher « B12 » (absent) propose « 12 »', JSON.stringify(v3));
      await chercherTel(pg, '1999');
      const v4 = await pg.evaluate(() => !!document.querySelector('[data-v4st-voisin]'));
      dit(!v4, 'V — chercher « 1999 » (ni 1999 ni B1999) : aucune proposition', String(v4));
      await retourTel(pg); await pg.waitForTimeout(300);
      // D — le meuble qui porte le N° en double s'ouvre SUR sa case (choisie, dans l'écran, sa carte dessous).
      const mD = base.slots[DOUBLON].m, iD = base.slots[DOUBLON].i;
      await pg.click(`[data-v4st-ouvrir="${mD}"]`); await pg.waitForTimeout(800);
      const dd = await pg.evaluate((iD) => { const e = document.querySelector('[data-v4st-ouvert]'); if (!e) return null; const c = e.querySelector(`[data-v4st-i="${iD}"]`); const sc = c && c.closest('.v4st-meuble-defile'); const a = sc && sc.getBoundingClientRect(), b = c && c.getBoundingClientRect();
        return { choisie: [...e.querySelectorAll('[data-v4st-etat="choisie"]')].map((x) => x.getAttribute('data-v4st-i')), dansEcran: !!(a && b && b.left >= a.left - 1 && b.right <= a.right + 1), article: [...e.querySelectorAll('[data-v4st-article]')].map((x) => x.getAttribute('data-v4st-article')) }; }, iD);
      dit(!!(dd && JSON.stringify(dd.choisie) === JSON.stringify([String(iD)]) && dd.dansEcran && dd.article.includes(DOUBLON)), `D — le meuble ${mD} s'ouvre sur la case du N° ${DOUBLON} en double, dans l'écran, sa carte dessous`, JSON.stringify(dd));
      await sh(pg, '390-meuble-doublon');
      await retourTel(pg); await pg.waitForTimeout(300);
      // D (sans doublon) : un autre meuble s'ouvre sans case choisie.
      const autreM = base.meubles.find((m) => m.id !== mD && m.type === 'etagere');
      await pg.click(`[data-ro-ep-meuble="${autreM.id}"]`); await pg.waitForTimeout(400);
      await pg.click(`[data-v4st-ouvrir="${autreM.id}"]`); await pg.waitForTimeout(600);
      const d2 = await pg.evaluate(() => [...document.querySelectorAll('[data-v4st-ouvert] [data-v4st-etat="choisie"]')].length);
      dit(d2 === 0, `D — un meuble sans N° en double s'ouvre sans case choisie`, String(d2));
      await retourTel(pg); await pg.waitForTimeout(300);
      await retourTel(pg);
      const apres = {}; for (const c of CLES) apres[c] = await ls(pg, c);
      dit(!r.errs.length && CLES.every((c) => avant[c] === apres[c]), 'Q — téléphone : aucune erreur, aucun N° ni aucune place changés', JSON.stringify(r.errs.slice(0, 2)));
      await r.ctx.close();
    }
    // ── TÉLÉPHONE, vendeur de vêtements et de sacs ─────────────────────────────────────────────────────────────────────
    {
      const mode = JSON.parse(JSON.stringify(base));
      mode.main.vrm_je_vends = { choix: 'autre', categories: ['vetements', 'luxe'], at: iso(AUJ - J) };
      const MOD = ['Pull en laine', 'Sac cabas cuir', 'Veste en jean', 'Robe longue'];
      for (const k in mode.main.vinted_annonce_numeros) { const o = mode.main.vinted_annonce_numeros[k]; o.title = MOD[Number(o.numero) % 4] + ' T' + (36 + Number(o.numero) % 6); }
      mode.items.forEach((it) => { const o = mode.main.vinted_annonce_numeros[String(it.id)]; if (o) it.title = o.title; });
      const r = await ouvrir(b, port, mode, { W: 390, clair: false }); const { pg } = r;
      await attendreStock(pg, true); await pg.waitForTimeout(1200);
      const F = [];
      for (const ty of ['portant', 'etagere']) { await pg.click(`[data-ro-meuble="${mode.meubles.find((m) => m.type === ty).id}"]`); await pg.waitForSelector('[data-v4st-ouvert]'); await pg.waitForTimeout(300);
      F.push(await pg.$$eval('.v4st[data-v4st-ouvert] svg', (ss) => ({
        chaussures: ss.filter((s) => [...s.querySelectorAll('path')].some((p) => (p.getAttribute('d') || '').startsWith('M2 16c6 0 9-9 15-9'))).length,
        vetements: ss.filter((s) => s.getAttribute('data-v4st-forme') === 'vetement' && s.closest('[data-v4st-type="portant"]')).length,
        cartons: ss.filter((s) => s.getAttribute('data-v4st-forme') === 'carton' && s.closest('[data-v4st-type="etagere"]')).length }))); await retourTel(pg); await pg.waitForTimeout(400); }
      const formes = { chaussures: F[0].chaussures + F[1].chaussures, vetements: F[0].vetements, cartons: F[1].cartons };
      dit(formes.chaussures === 0 && formes.vetements > 0 && formes.cartons > 0, 'S1 — vendeur de vêtements et de sacs : aucune chaussure (portant ⇒ vêtement, étagère ⇒ carton)', JSON.stringify(formes));
      // T — « Pull en laine T37 » se lit « Pull en laine · T37 » (la lettre T reste : une taille de vêtement, pas une pointure).
      await chercherTel(pg, 'Pull');
      const tt = await pg.$$eval('[data-v4st-res-paire]', (els) => els.slice(0, 5).map((e) => (e.querySelector('.n-v3-ligne-titre, [class*="titre"]') || e).textContent));
      dit(tt.length > 0 && tt.every((x) => /Pull en laine · T(3[6-9]|4[01])$/.test(x.trim())), 'T — « Pull en laine T37 » se lit « Pull en laine · T37 »', JSON.stringify(tt.slice(0, 2)));
      await sh(pg, '390-recherche-vetements');
      await sh(pg, '390-ensemble-vetements');
      dit(!r.errs.length, 'Q — téléphone (vêtements) : aucune erreur', JSON.stringify(r.errs.slice(0, 2)));
      await r.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', e && e.message); }
  await b.close(); srv.close();
  console.log(`\n${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
