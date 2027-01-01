// Banc : LE STOCK v4 À 400 ET 1 000 PAIRES (11 déc. 2026, reprise de #1866 `claude/stock-400` sur le Stock v4 de main) —
// données INVENTÉES (dépôt public), vrai `dist/`.
//
// Julien (8 déc.) : « imagine une personne qui a 400 articles », « ça bug juste ». Depuis, main a redessiné le Stock (v4 :
// étagères et portants vus de face, cases numérotées, la loupe qui ouvre le meuble de LA paire) ; ce banc mesure ce Stock-là
// à volume réel, au téléphone (StockV4) et à l'ordinateur (StockV2, l'étagère en photos par défaut).
//
// Base : N paires (PAIRES=400,1000), rangées dans des portants (24 × 3) et des étagères (10 × 6), ~4 % de places libres,
// une paire sur 25 « à ranger », une sur 9 sans photo ; photos 300 × 400 servies avec 200–900 ms de retard ; 8 modèles
// seulement (un modèle = N/8 paires au même titre, §5). Le N° 58 est porté par DEUX annonces présentes (`vrm_num_doublons`) :
// la seule place qui doit être rouge.
//   O  temps d'ouverture (lien → l'écran rempli : téléphone, chaque meuble VISIBLE dessiné en entier — 12 déc., les meubles loin de l'écran sont légers ; ordinateur, toutes les places), nœuds, images ;
//   N  aucune paire absente : téléphone — APRÈS avoir défilé jusqu'en bas, aucun meuble resté léger et chaque case dit SES articles (somme des `data-v4st-n` = les places notées servies,
//      nombre de cases = la somme des cases des meubles servis, « À ranger » = les servies sans place) ; ordinateur — une place
//      prise par N° noté (`data-case-num`), les N° rendus = les N° servis, un à un ;
//   L  aucun décalage de mise en page (CLS = 0), de l'apparition du Stock au calme, puis pendant tout le défilement ;
//   D  défilement jusqu'en bas : la plus longue tâche, le plus long écart entre deux images (RAPPORTÉS ; JUGER_VITESSE=1 : > 200 ms ⇒ rouge) ;
//   R  le doublon de N° en ROUGE (`--n-doublon`) et SEULEMENT lui : téléphone — la case de N°58 marquée et rouge, aucune autre ;
//      ordinateur — la plaque de N°58 rouge, aucune autre plaque rouge ; et aucun autre rouge peint dans l'écran ;
//   C  la recherche à 400 : un modèle (N/8 paires au même titre) ⇒ le nombre de résultats est DIT et chaque résultat se
//      rejoint (« Voir les suivants » jusqu'au dernier) ; un N° exact (le dernier rangé) ⇒ SON meuble ouvert, SA case allumée ;
//   Q  aucune erreur de page, aucun défilement de côté, aucun N° ni aucune place changés par l'affichage.
// Options : PAIRES=400,1000 · LARGEURS=390,1512 · THEMES=sombre,clair · SHOT=<dossier> · FREIN=4 (CPU du téléphone) ·
//   BANC_DIST=<dist> (le build d'avant ; une mutation = un build retouché : `.is-doublon` renommé ⇒ R rouge, « Voir N de plus » ôté ⇒ C rouge).
// Lancer : npm run build && node scripts/bancs/stock-400.cjs
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PAIRES = String(process.env.PAIRES || '400,1000').split(',').map(Number).filter((n) => n > 0);
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',');
const SHOT = process.env.SHOT ? path.resolve(process.env.SHOT) : '';
const FREIN = Number(process.env.FREIN || 4);
const JUGER_VITESSE = process.env.JUGER_VITESSE === '1';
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

// Défile `.vrm-main` jusqu'en bas par pas de 600 px, une image entre deux pas ; rend les décalages et tâches de CE passage.
async function defiler(pg) {
  return pg.evaluate(async () => {
    const S = window.__s4; const el = document.querySelector('.vrm-main') || document.scrollingElement;
    const nS = S.shifts.length, nL = S.longues.length; S.ecarts = []; S.defile = true;
    const img = () => new Promise((ok) => requestAnimationFrame(() => ok()));
    let garde = 0;
    while (el.scrollTop + el.clientHeight < el.scrollHeight - 2 && garde++ < 400) { el.scrollTop += 600; await img(); await img(); }
    await new Promise((ok) => setTimeout(ok, 600));
    S.defile = false;
    const sh = S.shifts.slice(nS); const lg = S.longues.slice(nL);
    return { cls: sh.reduce((s, x) => s + x.v, 0), sources: sh.slice(0, 3), longue: lg.reduce((m, x) => Math.max(m, x.d), 0), ecart: Math.round(S.ecarts.reduce((m, x) => Math.max(m, x), 0)), pas: garde, hauteur: el.scrollHeight };
  });
}

// Le rouge peint dans l'écran : chaque élément visible dont une couleur (texte, fond, bordure, contour) vaut `--n-doublon`.
const rougesPeints = (pg) => pg.evaluate(() => {
  const p = document.createElement('span'); p.style.color = 'var(--n-doublon)'; document.body.appendChild(p); const rouge = getComputedStyle(p).color; p.remove();
  const racine = document.querySelector('.vrm-main') || document.body;
  const out = [];
  for (const el of racine.querySelectorAll('*')) {
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const props = [cs.color, cs.backgroundColor, cs.borderTopColor, cs.outlineColor, cs.boxShadow];
    const vis = (c) => c === rouge && (el.textContent.trim() || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.outlineWidth) > 0 || c === cs.backgroundColor);
    if (props.some((c) => c && (c === rouge || (typeof c === 'string' && c.includes(rouge))) && vis(c === cs.boxShadow ? rouge : c))) {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const hote = el.closest('[data-v4st-case], [data-case-num], [data-et-place], [data-v4st-article], [data-v4st-res-paire], [data-stock-double-num]');   // (1er janv.) la carte du Stock qui nomme LE doublon
      out.push({ el: el.localName + '.' + String(el.className || '').split(' ')[0], num: hote ? (hote.getAttribute('data-v4st-nums') || hote.getAttribute('data-case-num') || hote.getAttribute('data-v4st-article') || hote.getAttribute('data-v4st-res-paire') || hote.getAttribute('data-v4st-case') || hote.getAttribute('data-stock-double-num') || '') : '' });
    }
  }
  return { rouge, out };
});

(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const bilan = [];
  try {
    for (const N of PAIRES) {
      const base = fabriquer(N);
      const ranges = Object.keys(base.slots);
      for (const W of LARGEURS) for (const theme of THEMES) {
        const clair = theme === 'clair';
        const T = `${N} paires · ${W} ${theme}`;
        // Le conteneur est partagé (mémoire plafonnée) : un « Page crashed » vient du noyau, pas de la page — la configuration est
        // rejouée (2 fois au plus) ; ses rouges ne comptent qu'au dernier essai.
        for (let essai = 1; essai <= 3; essai++) {
        const ko0 = ko; const lignes = []; const dit0 = dit; let crash = false;
        const ditE = (c, m, d) => { lignes.push([c, m, d]); };
        let r;
        try {
        r = await ouvrir(b, port, base, { W, clair });
        r.pg.on('crash', () => { crash = true; });
        // une configuration qui ne répond plus en 6 min (page figée par la mémoire du conteneur) est traitée comme une page tuée
        let minuteur = null;
        await Promise.race([new Promise((_, ko) => { minuteur = setTimeout(() => ko(new Error('closed: configuration figée (6 min)')), 360000); }), (async (dit) => {
        const { pg } = r;
        const sh = async (nom) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${theme}-${nom}.png`) }).catch(() => {}); };
        const avant = {}; for (const c of CLES) avant[c] = await ls(pg, c);
        // O — l'écran rempli : téléphone, toutes les cases ; ordinateur, toutes les places de l'étagère en photos.
        const pret = r.tel
          ? `[data-v4st-vue="ensemble"][data-v4st-meubles="${base.meubles.length}"] [data-v4st-paires]:not([data-v4st-paires=""])`
          : `[data-et-etagere="${base.meubles.length}"]`;
        // (26 déc.) Le téléphone montre l'étagère en photos, un meuble à la fois : « rempli » = ses cases dessinées. Le compte de TOUS les
        // articles (N) se fait meuble par meuble, « Voir les N autres » touché jusqu'au dernier : chaque article doit être ATTEINT.
        const okPret = await pg.waitForSelector(pret, { timeout: 90000 }).then(() => (r.tel ? pg.waitForSelector('.ro-ep [data-v4st-case]', { timeout: 90000 }).then(() => true, () => false) : true), () => false);
        const tPret = Date.now() - r.t0;
        await pg.waitForTimeout(2500);   // les photos arrivent (200–900 ms), le calme
        const o = await pg.evaluate(() => ({ noeuds: document.querySelectorAll('*').length, images: document.querySelectorAll('.vrm-main img').length, t0: window.__s4.t0Stock }));
        // (1er janv. 2027) À l'ordinateur, l'étagère dessine d'abord 2 meubles, puis les autres un par un au repos (22 déc., stock-rapide, src/stockV2/StockV2.jsx
        // `pomperEtagere`) : on attend qu'AUCUN meuble ne soit encore léger (`data-et-loin`), sans défiler — N exige toujours TOUS les N°, et L
        // juge aussi les décalages de ce dessin progressif (ils échappaient à la mesure : relevée avant la fin).
        if (!r.tel) await pg.waitForFunction(() => document.querySelector('[data-et-etagere] [data-et-meuble]') && !document.querySelector('[data-et-loin]'), null, { timeout: 60000 }).catch(() => {});
        const clsCharge = await pg.evaluate(() => { const S = window.__s4; const L = S.shifts.filter((x) => S.t0Stock != null && x.t >= S.t0Stock - 1); return { cls: L.reduce((s, x) => s + x.v, 0), src: L.slice(0, 3) }; });
        dit(okPret, `${T} : O — l'écran s'ouvre rempli en ${tPret} ms (${o.noeuds} nœuds, ${o.images} images)`, '');
        await sh('ouvert');
        // N — aucune paire absente
        const compterTel = async () => {
          const pilules = await pg.$$eval('[data-ro-ep-meuble]', (L) => L.map((e) => e.getAttribute('data-ro-ep-meuble')));
          const vus = [];
          for (const m of pilules.length ? pilules : ['']) {
            if (m) { await pg.evaluate((m) => document.querySelector(`[data-ro-ep-meuble="${m}"]`).click(), m); await pg.waitForTimeout(150); }
            for (let k = 0; k < 40; k++) { if (!await pg.evaluate(() => { const b = document.querySelector('[data-ro-ep-suite]'); if (b) b.click(); return !!b; })) break; await pg.waitForTimeout(60); }
            vus.push(...await pg.$$eval('.ro-ep [data-v4st-nums]', (L) => L.map((e) => e.getAttribute('data-v4st-nums'))));
          }
          const n = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-vue="ensemble"]'); return e && { aRanger: (e.querySelector('[data-v4st-a-ranger]') || { getAttribute: () => null }).getAttribute('data-v4st-a-ranger') }; });
          dit(n && vus.length === ranges.length && Number(n.aRanger) === base.aRanger,
            `${T} : N — meuble par meuble, ${vus.length}/${ranges.length} articles rangés montrés, « À ranger » ${n && n.aRanger}/${base.aRanger}`, JSON.stringify(n));
        };
        if (r.tel) { /* N au téléphone : après le défilement (plus bas) */ } else {
          const n = await pg.evaluate(() => [...document.querySelectorAll('[data-et-etagere] [data-case-num]')].map((x) => x.getAttribute('data-case-num')));
          const vus = new Set(n); const manquent = ranges.filter((k) => !vus.has(k));
          dit(n.length === ranges.length && !manquent.length, `${T} : N — ${n.length}/${ranges.length} places prises dessinées, chaque N° servi rendu`, manquent.length ? 'manquent ' + manquent.slice(0, 8).join(',') : '');
        }
        // R — le doublon en rouge, et lui seul
        const rg = await rougesPeints(pg);
                if (r.tel) {
          const c57 = await pg.evaluate((d) => { const c = [...document.querySelectorAll('[data-v4st-vue="ensemble"] [data-v4st-case]')].filter((x) => (x.getAttribute('data-v4st-nums') || '').split(',').includes(d)); const m = [...document.querySelectorAll('[data-v4st-doublon]')].map((x) => x.getAttribute('data-v4st-case')); return { c57: c.map((x) => x.getAttribute('data-v4st-case')), marques: m }; }, DOUBLON);
          dit(c57.c57.length === 1 && JSON.stringify(c57.marques) === JSON.stringify(c57.c57) && rg.out.length > 0 && rg.out.every((x) => String(x.num).split(',').includes(DOUBLON)),
            `${T} : R — la case de N°${DOUBLON} marquée et peinte en rouge, aucune autre (rouges : ${rg.out.length})`, JSON.stringify({ ...c57, rouges: rg.out.slice(0, 4) }));
        } else {
          // l'étagère en photos : la plaque de N°58 rouge (amenée à l'écran), aucune autre
          await pg.evaluate((d) => { const e = document.querySelector(`[data-et-etagere] [data-case-num="${d}"]`); if (e) e.scrollIntoView({ block: 'center' }); }, DOUBLON);
          await pg.waitForTimeout(500);
          const rg2 = await rougesPeints(pg); const nums2 = [...new Set(rg2.out.map((x) => x.num))];
          const pl = await pg.evaluate(() => [...document.querySelectorAll('[data-et-etagere] [data-n-doublon]')].map((x) => (x.closest('[data-case-num]') || { getAttribute: () => '?' }).getAttribute('data-case-num')));
          dit(JSON.stringify(pl) === JSON.stringify([DOUBLON]) && JSON.stringify(nums2) === JSON.stringify([DOUBLON]),
            `${T} : R — la plaque de N°${DOUBLON} rouge, aucune autre plaque ni aucun autre rouge`, JSON.stringify({ plaques: pl, rouges: rg2.out.slice(0, 4) }));
          await pg.evaluate(() => { const el = document.querySelector('.vrm-main') || document.scrollingElement; el.scrollTop = 0; });
          await pg.waitForTimeout(400);
        }
        // L/D — le défilement
        const d = await defiler(pg);
        dit(clsCharge.cls === 0 && d.cls === 0, `${T} : L — aucun décalage (chargement ${clsCharge.cls.toFixed(4)}, défilement ${d.cls.toFixed(4)})`, clsCharge.cls || d.cls ? JSON.stringify({ c: clsCharge.src, d: d.sources }) : '');
        // D est RAPPORTÉ (le conteneur partagé fait varier une tâche de 0 à 700 ms sur le même build) ; JUGER_VITESSE=1 le juge (≤ 200 ms).
        (JUGER_VITESSE ? dit : (c, m, d0) => console.log('..  ' + m + (d0 ? ' — ' + d0 : '')))(d.longue <= 200 && d.ecart <= 200, `${T} : D — défilement jusqu'en bas (${d.pas} pas, ${d.hauteur} px) : tâche la plus longue ${d.longue} ms, plus long écart entre deux images ${d.ecart} ms`, '');
        await sh('bas');
        if (r.tel) await compterTel();
        // C — la recherche à volume
        if (r.tel) {
          await pg.evaluate(() => { const el = document.querySelector('.vrm-main'); if (el) el.scrollTop = 0; });
          await pg.locator('[data-v4st-loupe]').first().tap({ timeout: 8000 }).catch(() => {});
          const okC = await pg.waitForSelector('[data-v4st-cherche]', { timeout: 10000 }).then(() => true, () => false);
          const modele = MODELES[1]; const attendus = base.items.filter((it) => it.title.startsWith(modele)).length;
          if (okC) {
            await pg.fill('[data-v4st-cherche]', modele);
            await pg.waitForTimeout(800);
            await sh('chercher-debut');
            let vus = 0, dits = null, tours = 0;
            for (;;) {
              const e = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-v4st-res-paire]').length, total: (document.querySelector('[data-v4st-vue="chercher"]') || { getAttribute: () => null }).getAttribute('data-v4st-resultats'),
                dit: (document.querySelector('[data-v4st-res-total]') || { getAttribute: () => null }).getAttribute('data-v4st-res-total'), plus: !!document.querySelector('[data-v4st-res-plus]') }));
              vus = e.n; dits = e.dit;
              if (!e.plus || tours++ > 60) break;
              await pg.locator('[data-v4st-res-plus]').first().tap({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(250);
            }
            await sh('chercher-modele');
            dit(vus === attendus && Number(dits) === attendus, `${T} : C — « ${modele} » : ${attendus} paires au même titre, ${dits == null ? 'nombre non dit' : dits + ' dites'}, ${vus} rejointes`, '');
            // un N° exact : le dernier rangé
            await pg.fill('[data-v4st-cherche]', base.dernierRange); await pg.press('[data-v4st-cherche]', 'Enter');
            const okO = await pg.waitForSelector('[data-v4st-ouvert]', { timeout: 10000 }).then(() => true, () => false);
            await pg.waitForTimeout(600);
            const c2 = okO ? await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ouvert]'); const c = e.querySelector('[data-v4st-etat="choisie"]'); const q = c ? c.getBoundingClientRect() : null;
              return { m: e.getAttribute('data-v4st-ouvert'), article: [...e.querySelectorAll('[data-v4st-article]')].map((x) => x.getAttribute('data-v4st-article')), choisie: c ? c.getAttribute('data-v4st-i') : null, aLecran: !!q && q.top >= 0 && q.bottom <= innerHeight }; }) : null;
            const s = base.slots[base.dernierRange];
            dit(c2 && c2.m === s.m && c2.choisie === String(s.i) && JSON.stringify(c2.article) === JSON.stringify([base.dernierRange]),
              `${T} : C — « ${base.dernierRange} » ⇒ SON meuble (${s.m}), SA case (${s.i}) allumée, la carte de CE N°`, JSON.stringify(c2));
            await sh('chercher-numero');
          } else dit(false, `${T} : C — la loupe ne s'ouvre pas`, '');
        }
        // Q
        const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
        const apres = {}; for (const c of CLES) apres[c] = await ls(pg, c);
        const changes = CLES.filter((c) => apres[c] !== avant[c]);
        dit(!r.errs.length && q.sw <= q.iw && !changes.length, `${T} : Q — aucune erreur, aucun défilement de côté, aucun N° ni aucune place changés`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q, changes }));
        bilan.push({ N, W, theme, ouverture: tPret, noeuds: o.noeuds, images: o.images, clsCharge: +clsCharge.cls.toFixed(4), clsDefile: +d.cls.toFixed(4), longue: d.longue, ecart: d.ecart });
        })(ditE)]).finally(() => clearTimeout(minuteur));
        } catch (e) { if (/crash|closed/i.test(String(e && e.message))) crash = true; else lignes.push([false, `${T} : exception`, String(e && e.message).slice(0, 200)]); }
        try { if (r) await r.ctx.close(); } catch (_) {}
        if (crash && essai < 3) { console.log(`..  ${T} : page tuée par la mémoire du conteneur (essai ${essai}), rejouée`); bilan.splice(bilan.findIndex((x) => x.N === N && x.W === W && x.theme === theme) >>> 0, bilan.some((x) => x.N === N && x.W === W && x.theme === theme) ? 1 : 0); continue; }
        if (crash) lignes.push([false, `${T} : page tuée trois fois (mémoire du conteneur)`, '']);
        for (const [c, m, d] of lignes) dit0(c, m, d);
        void ko0;
        break;
        }
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log('\nBILAN ' + JSON.stringify(bilan));
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-400 : tout est vert');
  process.exit(ko ? 1 : 0);
})();
