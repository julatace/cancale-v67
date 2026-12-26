require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « SCAN COLISSIMO + PASTILLES » (29 nov., lot achats-plus) — src/scanColis.js, src/scanUniversel.js,
//  src/journalNotifs.js. Julien : « hier le scan n'a pas marché sur un colis Colissimo » ; « Messages 49 et la cloche
//  9+ comptent en partie la même chose ».
//  Le harnais de scripts/bancs/scanner-universel.cjs (une VRAIE caméra de Chromium nourrie d'images générées par
//  bwip-js, lues par le lecteur de l'app). Aucune donnée réelle : 50 achats Colissimo au MÊME titre (ID13 inventés).
//   F 390 clair · le DataMatrix d'une étiquette Colissimo (champs séparés par GS, l'ID13 au milieu) ⇒ L'achat (n°37),
//     sa fiche (son N° à ranger), jamais un des 49 autres ;
//   G 1512 sombre · un code d'une forme que VRM ne nomme pas (Relais Colis) ÉGAL au n° rangé d'un achat ⇒ cet achat ;
//   H 390 sombre / I 1512 clair · les pastilles : Messages = le nombre de l'écran (3 non lues de la semaine + 1 question
//     eBay n'est pas servie ici ⇒ 3), la cloche = les non lues des 7 jours qui n'ouvrent ni Messages, ni Ventes, ni
//     Achats (journal inventé : 2) — jamais les offres déjà comptées dans Messages.
//  Lancer : BANC_DIST=<dist> BANC_MODULES=<dossier>/node_modules BANC_PORT=4741 node scripts/bancs/scan-colissimo.cjs
//           (bwip-js : npm i --prefix <dossier> bwip-js) ; SHOTS=<dossier> pour les captures ; SCAN_LETTRES=FG…
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
let PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
const { lancer } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4741);
const SHOTS = process.env.SHOTS || '';
const LETTRES = process.env.SCAN_LETTRES || '';
const MS = Date.now(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const jourDans = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 240)); } };
const chercher = (nom) => {
  for (const base of [path.join(__dirname, '..', '..'), process.env.BANC_MODULES ? path.dirname(process.env.BANC_MODULES) : null].filter(Boolean)) {
    try { return require.resolve(nom, { paths: [base] }); } catch (_) {}
  }
  return null;
};
const BWIP = chercher('bwip-js');
if (!BWIP) { console.log('❌ module du banc absent : bwip-js — npm i --prefix <dossier> bwip-js, puis BANC_MODULES=<dossier>/node_modules'); process.exit(1); }
const bwipjs = require(BWIP);

// ── Les données (INVENTÉES) ──────────────────────────────────────────────────
const N = 50;
const TITRE = 'Nike Air Force 1 blanche';
const TX = (k) => String(17290000000 + k);
const ID13 = (k) => '6B' + String(20261129000 + k);           // Colissimo : chiffre 6-9, lettre, 11 chiffres
const RELAIS = 'RC2026XK1129';                                  // une forme non nommée (Relais Colis), rangée telle quelle
const url = (k) => `https://images1.vinted.net/t/b${k}/f800/x${k}.jpeg?s=x`;
const achat = (k) => ({ transaction_id: Number(TX(k)), conversation_id: 8000 + k, title: TITRE, size_title: String(36 + (k % 10)), user_login: `vendeur_${k}`, price: { amount: '45', currency_code: 'EUR' },
  status: 'La livraison n\'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais', transaction_user_status: 'needs_action', date: iso(MS - 4 * J - k * 60000), photo: { url: url(k + 1) } });
const ACHATS = [...Array.from({ length: N }, (_, k) => achat(k)), { ...achat(60), title: 'Asics Gel 1130 argent' }];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const piste = (suivi, tx, k, carrier) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, transaction: tx, status: 'available', statusLabel: 'Arrivé au point de retrait',
  subject: `Votre colis ${suivi} est disponible`, receivedAt: iso(MS - 0.3 * J - k * 1000), emailAt: iso(MS - 0.3 * J - k * 1000), arriveLe: iso(MS - 0.3 * J), code: String(300000 + k),
  lieu: 'Bureau de poste inventé, 35990 Cancale', limite: jourDans(6), consigne: false, account: 'compte_test' } });
const CONV = (k, jours, unread) => ({ id: 9100 + k, unread, updated_at: iso(MS - jours * J), description: 'Bonjour, toujours disponible ?', opposite_user: { id: 5000 + k, login: 'acheteur_' + k }, item_photos: [] });
const minute = (t) => Math.floor(t / 60000);
// Le journal de la cloche (INVENTÉ) : 3 offres (Messages), 2 colis (Achats), 1 bordereau (Ventes), 2 rappels de la semaine, 1 vieux.
const IX = [[1, minute(MS - 12 * J), 'vintedaccounts'], [2, minute(MS - 2 * J), 'messages'], [3, minute(MS - J), 'messages'], [4, minute(MS - 3600e3), 'messages'],
  [5, minute(MS - J), 'achats'], [6, minute(MS - 7200e3), 'achats'], [7, minute(MS - 3 * J), 'ventes'], [8, minute(MS - 2 * J), 'vintedaccounts'], [9, minute(MS - 3600e3), 'compta']];
const ENTREES = IX.map(([seq, m, t]) => ({ seq, at: iso(m * 60000), famille: 'rappels', cat: 'relecture', titre: 'Notification inventée ' + seq, texte: 'Texte inventé', url: `/?tab=${t}`, etat: 'envoyee' }));
const LIGNES = [
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS), payload: { my_orders: ACHATS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(MS), payload: { my_orders: [] } } },
  ...Array.from({ length: N }, (_, k) => piste(ID13(k), TX(k), k, 'colissimo')),
  piste(RELAIS, TX(60), 60, 'relaiscolis'),
  { id: 'harvest_111_inbox', data: { capturedAt: iso(MS), payload: { conversations: [CONV(1, 0.2, true), CONV(2, 1, true), CONV(3, 3, true), CONV(4, 12, true), CONV(5, 0.5, false)] } } },
  { id: 'push_journal', data: { n: 9, depuis: 1, rev: 3, entrees: ENTREES, ix: IX } },
  { id: 'push_journal_lu', data: { luJusqua: 0, lus: [], rev: 1 } },
];
const NUMS = {}, FICHES = {};
const GS = '^029';
const DM = (k) => `FR${GS}75015${GS}${ID13(k)}${GS}0450${GS}250${GS}${jourDans(0).replace(/-/g, '')}`;
const CODES = {
  F: [{ bcid: 'datamatrix', text: DM(37), l: 2, parse: true }],
  G: [{ bcid: 'code128', text: RELAIS, l: 1 }],
  H: [{ bcid: 'code128', text: 'X', l: 1 }], I: [{ bcid: 'code128', text: 'X', l: 1 }],
};

// ── Une image ⇒ une vidéo Y4M (la « caméra ») ────────────────────────────────
function lirePng(buf) {
  let p = 8, w = 0, h = 0, bd = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; if (d[12]) throw new Error('PNG entrelacé'); }
    else if (t === 'IDAT') idat.push(d); else if (t === 'IEND') break;
    p += 12 + n;
  }
  if (bd !== 8) throw new Error('PNG profondeur ' + bd);
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[ct]; if (!ch) throw new Error('PNG type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), ligne = w * ch, out = Buffer.alloc(w * h), prec = Buffer.alloc(ligne), cour = Buffer.alloc(ligne);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (ligne + 1)], src = raw.subarray(y * (ligne + 1) + 1, (y + 1) * (ligne + 1));
    for (let i = 0; i < ligne; i++) {
      const a = i >= ch ? cour[i - ch] : 0, b = prec[i], c = i >= ch ? prec[i - ch] : 0;
      let v = src[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cour[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = x * ch; let g = ch >= 3 ? Math.round(0.299 * cour[o] + 0.587 * cour[o + 1] + 0.114 * cour[o + 2]) : cour[o];
      if (ch === 4 || ch === 2) { const al = cour[o + ch - 1] / 255; g = Math.round(g * al + 255 * (1 - al)); }
      out[y * w + x] = g;
    }
    cour.copy(prec);
  }
  return { w, h, gris: out };
}
const W = 1280, H = 720;
async function imageDuCode(code) {
  const Y = Buffer.alloc(W * H, 70);   // une table grise sous l'étiquette
  const ew = Math.round(W * 0.74), eh = Math.round(H * 0.56), ex = (W - ew) >> 1, ey = (H - eh) >> 1;
  for (let y = ey; y < ey + eh; y++) Y.fill(246, y * W + ex, y * W + ex + ew);
  const opts = { bcid: code.bcid, text: code.text, ...(code.parse ? { parse: true } : {}), ...(code.l === 1 ? { height: 18 } : {}), includetext: false, paddingwidth: 0, paddingheight: 0 };
  const un = lirePng(await bwipjs.toBuffer({ ...opts, scale: 1 }));
  // L'échelle ENTIÈRE la plus grande qui tient (un module = un nombre entier de pixels), plafonnée pour un code court.
  const echelle = Math.max(1, Math.min(code.l === 1 ? 6 : 12, Math.floor(Math.min((ew * 0.86) / un.w, (eh * 0.8) / un.h))));
  const im = lirePng(await bwipjs.toBuffer({ ...opts, scale: echelle }));
  const ix = (W - im.w) >> 1, iy = (H - im.h) >> 1;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) Y[(iy + y) * W + ix + x] = im.gris[y * im.w + x] < 128 ? 22 : 246;
  return Y;
}
async function videoDesCodes(codes, fichier) {
  const UV = Buffer.alloc((W / 2) * (H / 2), 128);
  const parts = [Buffer.from(`YUV4MPEG2 W${W} H${H} F2:1 Ip A1:1 C420jpeg\n`)];
  for (const c of codes) { const Y = await imageDuCode(c); const im = Buffer.concat([Buffer.from('FRAME\n'), Y, UV, UV]); for (let i = 0; i < 4; i++) parts.push(im); }
  fs.writeFileSync(fichier, Buffer.concat(parts));
}

// ── Le serveur de l'app et de la base ────────────────────────────────────────
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const TEINTES = ['#dfe3e8', '#e8e1d8', '#dfe5dd', '#e6dcdc', '#e2dfe8', '#e8e4d6'];
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${TEINTES[k % 6]}"/><path d="M60 250 C80 190 150 175 190 200 C230 222 285 205 330 232 C352 246 346 282 306 284 L84 284 C62 284 52 268 60 250 Z" fill="rgba(30,34,40,.62)"/><text x="200" y="120" font-size="90" text-anchor="middle" fill="rgba(0,0,0,.35)" font-family="sans-serif">${k}</text></svg>`;

async function ouvrir(b, vp, sombre, debut) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.grantPermissions(['camera'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  pg.on('request', (q) => { const d = q.postData() || ''; if (/data:image|image\/(jpeg|png|webp)|\bblob:/i.test(d) || /multipart\/form-data/i.test(q.headers()['content-type'] || '')) envois.push(q.url()); });
  await pg.addInitScript(({ sombre: s, nums, fiches }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_sale_overrides', JSON.stringify(nums));
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches));
        localStorage.setItem('vinted_used_numeros', JSON.stringify([...Object.values(fiches).map((f) => (/^\d+$/.test(f.numero) ? Number(f.numero) : f.numero))]));
        localStorage.setItem('vrm_numerotation', JSON.stringify({ archive: 'B', coupure: '2026-10-09T00:00:00Z' }));
        localStorage.removeItem('vrm_scan_rafale');
      }
    } catch (_) {}
    window.__pistes = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) { const g0 = md.getUserMedia.bind(md); md.getUserMedia = async (c) => { const st = await g0(c); window.__pistes.push(...st.getTracks()); return st; }; }
    // Le retour au toucher : chaque vibration demandée est notée (Chromium de bureau n'en fait rien).
    window.__vibre = []; try { navigator.vibrate = (m) => { window.__vibre.push(m); return true; }; } catch (_) {}
  }, { sombre: !!sombre, nums: NUMS, fiches: FICHES });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    const m = /images1\.vinted\.net\/t\/b(\d+)\//.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(Number(m[1])) });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    return ['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MS), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${debut}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, envois };
}

// L'état du scanner, lu sur ses data-* seulement.
const etat = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-scan-r]');
  const a = (q, k) => { const e = document.querySelector(q); return e ? e.getAttribute(k) : null; };
  return { ouvert: !!s, camera: s ? s.getAttribute('data-scan-r-camera') : null, resultat: a('[data-scan-r-resultat]', 'data-scan-r-resultat') || '',
    fiche: a('[data-scan-r-fiche]', 'data-scan-r-fiche'), num: a('[data-scan-r-fiche]', 'data-scan-r-num'), auto: a('[data-scan-u-auto]', 'data-scan-u-auto'),
    par: a('[data-scan-u-par]', 'data-scan-u-par'), lu: a('[data-scan-u-lu]', 'data-scan-u-lu') || a('[data-scc-code-brut]', 'data-scc-code-brut'), genre: (document.querySelector('[data-scan-u-genre]') || {}).textContent || (/\(([^)]+)\)/.exec((document.querySelector('[data-scc-code-brut]') || {}).textContent || '') || [])[1] || '',   // (21 déc.) le code brut : sous « Pourquoi ? » une fois la fiche là
    choix: [...document.querySelectorAll('[data-scan-r-choix]')].map((e) => e.getAttribute('data-scan-r-choix')).sort(),
    ean: a('[data-scan-u-ean]', 'data-scan-u-ean'), chercher: a('[data-scan-u-chercher]', 'data-scan-u-chercher'), ouvrir: [...document.querySelectorAll('[data-scan-r-ouvrir]')].length,
    rafale: [...document.querySelectorAll('[data-scan-u-ligne]')].map((e) => e.getAttribute('data-scan-u-ligne') + '|' + e.getAttribute('data-scan-u-ligne-etat')),
    fichePaire: a('[data-fiche-paire]', 'data-fiche-paire'), vibre: (window.__vibre || []).length };
});
const cibles = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-scan-r] button, [data-scan-r] input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
  .map((e) => ({ q: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.tagName, h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })));
const deborde = (pg) => pg.evaluate(() => { const s = document.querySelector('[data-scan-r]'); const w = window.innerWidth;
  const hors = s ? [...s.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('.vrm-rtv-vue'); }).map((e) => String(e.className).slice(0, 30)) : [];
  return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, hors: hors.slice(0, 4) }; });
// Aucune couleur orange/ambre dans le scanner (décision du 23 nov.) : teinte HSL des fonds, bords et textes rendus.
const sansOrange = (pg) => pg.evaluate(() => {
  const hsl = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m || (m[4] != null && Number(m[4]) < 0.05)) return null; const [r, g, b] = [m[1], m[2], m[3]].map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2, d = mx - mn; if (d < 0.08) return null; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return { h, s }; };
  const out = [];
  for (const e of document.querySelectorAll('[data-scan-r] *')) { const st = getComputedStyle(e); for (const k of ['color', 'backgroundColor', 'borderTopColor']) { const x = hsl(st[k]); if (x && x.s > 0.35 && x.h >= 20 && x.h <= 50) out.push(k + ':' + st[k] + ' ' + String(e.className).slice(0, 24)); } }
  return out.slice(0, 4);
});
const communs = async (pg, nom) => {
  const c = await cibles(pg);
  dit(c.length > 0 && c.every((x) => x.h >= 44), `${nom} : cibles ≥ 44 px`, JSON.stringify(c.filter((x) => x.h < 44)));
  const d = await deborde(pg);
  dit(d.page <= 1 && !d.hors.length, `${nom} : rien ne déborde`, JSON.stringify(d));
  const o = await sansOrange(pg);
  dit(!o.length, `${nom} : aucun orange`, JSON.stringify(o));
};
// Ouvre le scanner par l'entrée universelle : la barre du haut (téléphone) ou le champ de recherche (ordinateur).
const ouvrirScanner = async (pg, tel) => {
  if (tel) { await pg.waitForSelector('[data-n-tete-scanner]', { timeout: 30000 }); await pg.waitForTimeout(1500); await pg.click('[data-n-tete-scanner]'); }
  else {
    // À l'ordinateur : l'icône Scanner des outils de la barre latérale (sur chaque écran).
    // (14 déc., barre-laterale) À l'ordinateur, « Scanner » est une ligne du menu de la carte du compte.
    await pg.waitForSelector('[data-n-laterale] [data-nav-compte]', { timeout: 30000 }); await pg.waitForTimeout(1500);
    await pg.click('[data-n-laterale] [data-nav-compte]'); await pg.waitForSelector('[data-n-menu-compte] [data-n-tete-scanner]', { timeout: 8000 });
    await pg.click('[data-n-menu-compte] [data-n-tete-scanner]');
  }
  await pg.waitForSelector('[data-scan-r]', { timeout: 10000 });
};
const attendreResultat = (pg, ms = 40000) => pg.waitForFunction(() => { const r = document.querySelector('[data-scan-r-resultat]'); return r && r.getAttribute('data-scan-r-resultat') !== 'attente'; }, null, { timeout: ms }).then(() => true, () => false);

async function scene(lettre, nom, vp, sombre, debut, fn) {
  if (LETTRES && !LETTRES.includes(lettre)) return;
  console.log(`\n— ${lettre} · ${nom}`);
  const fichier = path.join(os.tmpdir(), `banc-scan-coli-${process.pid}-${lettre}.y4m`);
  await videoDesCodes(CODES[lettre], fichier);
  const args = ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required',
    '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${fichier}`];
  const b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args });
  const shot = async (pg, q) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `scan-colissimo-${lettre}-${nom}-${q}.png`) }).catch(() => {}); };
  try {
    const o = await ouvrir(b, vp, sombre, debut);
    await essaie(`${lettre} ${nom}`, () => fn(o, shot));
    dit(o.envois.length === 0, `${lettre} : aucune image envoyée`, o.envois.slice(0, 2).join(' '));
    dit(o.errs.length === 0, `${lettre} : aucune erreur d’app`, o.errs.join(' | ').slice(0, 300));
    await o.ctx.close();
  } finally { await b.close(); try { fs.unlinkSync(fichier); } catch (_) {} }
}

// Les pastilles, lues sur leurs data-* et leur texte rendu.
const pastilles = (pg) => pg.evaluate(() => {
  const t = (q) => { const e = document.querySelector(q); return e ? e.textContent.trim() : null; };
  const cloche = [...document.querySelectorAll('[data-tete-cloche]')].map((e) => e.getAttribute('data-tete-cloche'));
  const clocheCoque = [...document.querySelectorAll('[data-centre-notifs-cloche]')].map((e) => e.getAttribute('data-non-lues'));
  const msg = [...document.querySelectorAll('.n-coin-pastille')].map((e) => e.textContent.trim());
  const onglets = [...document.querySelectorAll('[data-n-onglet="messages"], [data-onglet="messages"], [data-rail="messages"]')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()).slice(0, 3);
  return { cloche, clocheCoque, msg, onglets };
});

(async () => {
  try {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ absent : npm run build');
    const TEL = { width: 390, height: 844 }, ORDI = { width: 1512, height: 900 };

    await scene('F', '390-clair', TEL, false, 'journee', async ({ pg }, shot) => {
      await ouvrirScanner(pg, true);
      dit(await attendreResultat(pg), 'F : un résultat');
      const e = await etat(pg);
      dit(e.resultat === 'un' && e.fiche === 'achat:a:' + TX(37), 'F : le DataMatrix Colissimo (ID13 au milieu, champs GS) ⇒ L’achat n°37 parmi 50 au même titre', JSON.stringify(e));
      await communs(pg, 'F'); await shot(pg, '1-achat');
    });
    await scene('G', '1512-sombre', ORDI, true, 'journee', async ({ pg }, shot) => {
      await ouvrirScanner(pg, false);
      dit(await attendreResultat(pg), 'G : un résultat');
      const e = await etat(pg);
      dit(e.resultat === 'un' && e.fiche === 'achat:a:' + TX(60), 'G : un code non nommé (Relais Colis) ÉGAL au n° rangé ⇒ cet achat', JSON.stringify(e));
      await communs(pg, 'G'); await shot(pg, '1-achat');
    });
    for (const [L, nom, vp, sombre, debut] of [['H', '390-sombre', TEL, true, 'journee'], ['I', '1512-clair', ORDI, false, 'compta']]) {
      await scene(L, nom, vp, sombre, debut, async ({ pg }, shot) => {
        const pret = await pg.waitForFunction(() => document.querySelectorAll('.n-coin-pastille').length > 0 || [...document.querySelectorAll('[data-tete-cloche]')].some((e) => e.getAttribute('data-tete-cloche') !== '0'), null, { timeout: 40000 }).then(() => true, () => false);
        await pg.waitForTimeout(2500);
        const p = await pastilles(pg);
        if (vp.width < 600) dit(pret && p.msg.length >= 1 && p.msg.every((x) => x === '3'), `${L} : la bulle Messages dit 3 (non lues de la semaine ; la vieille et la lue écartées)`, JSON.stringify(p));
        else dit(pret && p.cloche.length >= 1 && p.cloche.every((x) => x === '2'), `${L} : la cloche dit 2 (rappels de la semaine) — ni les 3 offres, ni les colis, ni le bordereau, ni le vieux rappel`, JSON.stringify(p));
        await shot(pg, '1-pastilles');
      });
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    srv.close();
    console.log(ko ? `\nKO scan-colissimo : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK scan-colissimo : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
