// Banc : LE STOCK FLUIDE À 3 000 ARTICLES, AU TÉLÉPHONE ET À L'ORDINATEUR (22 déc. 2026, chantier « Stock refait » :
// « rapide même avec 1000 articles »). Données INVENTÉES, générées ici (dépôt public) : jamais une vraie ligne.
//
// Base : un compte Vinted lu il y a 1 h, ARTICLES (3 000) annonces en ligne, N° 1 à ARTICLES, titres tirés d'une liste de modèles
// et de pointures (beaucoup de titres identiques, §5), une photo par annonce servie par le banc (`/banc-photo/<n>.png`, une image matricielle comme une vraie photo : un SVG se dessine sur le fil principal et gonflait
// le défilement d'un coût qu'une photo de Vinted n'a pas) ;
// des meubles de 10 × 10 qui rangent 5 articles sur 6 ; le reste « À ranger ».
//
// On mesure (Chromium, 390 tactile avec le processeur ralenti ×4 comme `vitesse.cjs`, puis 1512) :
//   V1  le 1er rendu : de l'ouverture de l'onglet Stock (l'app déjà montée sur une autre page) à l'écran prêt, en ms ;
//   V2  les tâches longues (> 50 ms) pendant ce rendu : leur total ;
//   V3  le poids de l'écran : nœuds du DOM, images dans le DOM, images DEMANDÉES au réseau (une image hors de l'écran ne se
//       charge pas : `loading="lazy"`) ;
//   V4  le défilement : 40 pas de molette/doigt sur la page, tâches longues pendant ce temps et la plus longue ;
//   V5  le filtre : taper « dunk » dans la recherche, la plus longue attente entre une touche et la liste à jour ;
//   Q   aucune erreur de page, « À ranger » dit le bon nombre (règle unique `src/stockARanger.js`), aucun N° changé.
// Les seuils (ci-dessous, `SEUILS`) sont chiffrés ; ils ont été mesurés ROUGES sur origin/main (le code d'avant) et verts sur la
// branche — voir docs/passation/2026-12-22-stock-rapide.md. `MESURE_SEULE=1` : rend les mesures sans juger.
// Lancer : npm run build && node scripts/bancs/stock-volume.cjs   (ARTICLES=1000|3000|5000, SHOT=dossier, BANC_DIST=…)
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const N = Number(process.env.ARTICLES || 3000);
const MESURE_SEULE = process.env.MESURE_SEULE === '1';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

// Les seuils, par largeur. Les temps ont une marge LARGE : mesurés sur une machine partagée très chargée (≈ 30 processus pour
// 4 cœurs), la branche a varié du simple au double d'un passage à l'autre ; origin/main reste 3 à 15 fois au-dessus (rendu
// 26,8 s / 23,6 s, une touche 8,9 s / 8,4 s, nœuds 18 556, images 2 505 — docs/passation/2026-12-22-stock-rapide.md). Les
// nombres (nœuds, images) ne dépendent pas de la machine.
const SEUILS = {
  390: { rendu: 9000, longues: 9000, repos: 700, noeuds: 6000, imgDom: 60, imgReseau: 40, defileLongues: 7000, defilePire: 800, filtre: 2000 },
  1512: { rendu: 7000, longues: 5000, repos: 500, noeuds: 9000, imgDom: 400, imgReseau: 250, defileLongues: 7000, defilePire: 900, filtre: 2000 },
};

// ── LA BASE INVENTÉE (générateur déterministe : la même à chaque lancement) ──
let graine = 20261222;
const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
const MODELES = ['Nike Dunk Low', 'Nike Air Max 90', 'Adidas Samba', 'New Balance 550', 'Nike Air Force 1', 'Asics Gel-Kayano 14', 'Adidas Gazelle', 'Jordan 1 Mid', 'Salomon XT-6', 'Puma Suede'];
const COULEURS = ['Blanc', 'Noir', 'Panda', 'Gris', 'Beige', 'Vert'];
const titreDe = () => `${MODELES[Math.floor(hasard() * MODELES.length)]} ${COULEURS[Math.floor(hasard() * COULEURS.length)]} ${36 + Math.floor(hasard() * 10)}`;
const idDe = (n) => 700000 + n;
const PAR_MEUBLE = 100;
const RANGES = Math.floor(N * 5 / 6);
const NB_MEUBLES = Math.ceil(RANGES / PAR_MEUBLE);
const A_RANGER = N - RANGES;

function base(port) {
  graine = 20261222;
  const NUMEROS = {}, SLOTS = {}, ITEMS = [];
  for (let n = 1; n <= N; n++) {
    const titre = titreDe();
    NUMEROS[String(idDe(n))] = { numero: String(n), title: titre, accountId: '111', numberedAt: iso(AUJ - (n % 60) * J) };
    if (n <= RANGES) SLOTS[String(n)] = { m: 'm' + Math.floor((n - 1) / PAR_MEUBLE), i: (n - 1) % PAR_MEUBLE };
    ITEMS.push({ id: idDe(n), title: titre, is_closed: false, is_hidden: false, is_draft: false, price: { amount: String(40 + (n % 90)) + '.0', currency_code: 'EUR' },
      photo: `http://localhost:${port}/banc-photo/${n}.png`, description: '' });
  }
  const MAIN = {
    vinted_annonce_numeros: NUMEROS,
    vinted_used_numeros: Object.values(NUMEROS).map((x) => x.numero),
    vrm_meubles: Array.from({ length: NB_MEUBLES }, (_, k) => ({ id: 'm' + k, name: 'Étagère ' + (k + 1), cols: 10, rows: 10, type: 'etagere' })),
    vrm_slots: SLOTS,
    vrm_je_vends: { choix: 'sneakers' },
    vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
  };
  const ROWS = [
    { id: 'main', data: MAIN },
    { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: ITEMS.length, payload: { items: ITEMS } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  ];
  return { main: MAIN, rows: ROWS };
}

let ko = 0;
const dit = (c, m, d) => { if (!c && !MESURE_SEULE) ko++; console.log((MESURE_SEULE ? '··  ' : c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const photosDemandees = new Set();
// Une photo PNG 300 × 400 d'une seule teinte par N° (fabriquée ici, sans bibliothèque : zlib + CRC).
const zlib = require('zlib');
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const bloc = (type, data) => { const t = Buffer.from(type), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([l, t, data, c]); };
function pngUni(n) {
  const W = 300, H = 400, t = (n * 37) % 360, f = (k) => { const a = 0.25 * Math.min(0.55, 0.45); const v = (k + t / 30) % 12; return Math.round(255 * (0.55 - a * Math.max(-1, Math.min(v - 3, 9 - v, 1)))); };
  const rgb = [f(0), f(8), f(4)];
  const ligne = Buffer.alloc(1 + W * 3); for (let x = 0; x < W; x++) { ligne[1 + x * 3] = rgb[0]; ligne[2 + x * 3] = rgb[1]; ligne[3 + x * 3] = rgb[2]; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(Buffer.concat(Array(H).fill(ligne)))), bloc('IEND', Buffer.alloc(0))]);
}
const serveur = (dist) => http.createServer((q, r) => {
  const m = /^\/banc-photo\/(\d+)\.png/.exec(q.url);
  if (m) {
    photosDemandees.add(m[1]);
    r.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
    return r.end(pngUni(Number(m[1])));
  }
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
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

async function ouvrir(b, port, jeu, tel) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: 'fr-FR', colorScheme: 'dark' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const entieres = [];
  // Seules comptent les lectures faites APRÈS l'ouverture du Stock (le prélude — Ventes, la facturation — n'est pas ce banc).
  const ctxEcoute = { stock: false };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    // §4.4 : une lecture de ligne ENTIÈRE (`select=data`) d'une ligne lourde est notée (le dressing : ses annonces seules suffisent).
    // (`harvest_*_billing` : la lecture de l'abonnement, faite par la coque à chaque onglet — pas le Stock ; dite dans la passation.)
    if (sel && /^(id,)?data$/.test(sel) && /harvest_|main/.test(u) && !/listings|_billing/.test(u)) { if (ctxEcoute.stock) entieres.push(u.slice(u.indexOf('/rest/v1/'), 160)); }
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(jeu.rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(jeu.rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(jeu.rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m }) => { try {
    // Les tâches longues, notées dès le début ; `window.__lt` est remis à zéro par le banc avant chaque mesure.
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark');
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: jeu.main });
  if (tel) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.VITESSE_CPU || 4) }); }
  return { ctx, pg, errs, entieres, ctxEcoute };
}

const PRET_TEL = '[data-v4st-vue="ensemble"] [data-v4st-a-ranger]:not([data-v4st-a-ranger=""])';
const PRET_BUREAU = '[data-sr-lancer]';
const somme = (a) => Math.round(a.reduce((x, y) => x + y, 0));

async function mesurer(b, port, jeu, tel) {
  const L = tel ? 390 : 1512; const S = SEUILS[L];
  const T = `${L}${tel ? ' (CPU ×4)' : ''} · ${N} articles`;
  const { ctx, pg, errs, entieres, ctxEcoute } = await ouvrir(b, port, jeu, tel);
  const res = { largeur: L };
  try {
    // L'app montée d'abord sur une AUTRE page (Ventes) ; le Stock s'ouvre ensuite : on mesure l'écran, pas le démarrage.
    await pg.goto(`http://localhost:${port}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => /vente/i.test(document.body.innerText) && !document.querySelector('[data-vrm-chargement]'), null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(4000);   // les captures du dressing lues (la base inventée est servie en mémoire)
    photosDemandees.clear();
    // Le chemin d'un toucher sur l'onglet Stock : l'évènement `vrm:aller` (src/App.jsx).
    // L'ÉTALON : un calcul fixe (boucle + tri), chronométré dans la page juste avant la mesure. Pas jugé : il dit la charge de la
    // machine (sur la machine partagée du 22 déc., les temps de la branche ont varié de 1 à 6 d'un passage à l'autre).
    res.etalon = await pg.evaluate(() => { const t = performance.now(); let x = 0; for (let i = 0; i < 3e6; i++) x += Math.sqrt(i) % 7; const a = Array.from({ length: 30000 }, (_, i) => (i * 7919) % 30011); a.sort((p, q) => p - q); return Math.round(performance.now() - t + (x > 0 ? 0 : 1)); });
    console.log(`··  ${T} : étalon (charge de la machine) — ${res.etalon} ms`);
    ctxEcoute.stock = true;
    const t0 = await pg.evaluate(() => { window.__lt = []; const t = performance.now(); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=garage' })); return t; });
    let pret = await pg.waitForSelector(tel ? PRET_TEL : PRET_BUREAU, { timeout: 60000 }).then(() => true).catch(() => false);
    if (!pret) { // l'évènement n'a pas mené au Stock : on recharge directement sur l'onglet (la mesure inclut alors le démarrage, dit)
      res.rechargee = true;
      await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
      pret = await pg.waitForSelector(tel ? PRET_TEL : PRET_BUREAU, { timeout: 90000 }).then(() => true).catch(() => false);
    }
    const t1 = await pg.evaluate(() => performance.now());
    res.rendu = res.rechargee ? Math.round(t1) : Math.round(t1 - t0);
    // V2 et V3 se lisent à l'écran PRÊT (le rendu, le poids du premier écran) ; puis, AU REPOS (2,5 s), les meubles encore légers se
    // dessinent un par un dans les moments libres (src/stockV2/StockV4.jsx `fileLoin`, StockV2.jsx `fileEtagere`) : on n'en juge que
    // la plus longue tâche (un toucher attend au plus ça), V2b.
    const lt0 = await pg.evaluate(() => { const l = window.__lt.slice(); window.__lt = []; return l; });
    res.longues = somme(lt0);
    const poids = await pg.evaluate(() => ({ noeuds: document.getElementsByTagName('*').length, img: document.images.length, aRanger: (document.querySelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger]') || {}).getAttribute ? document.querySelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger]').getAttribute('data-v4st-a-ranger') : null, bouton: (document.querySelector('[data-sr-lancer]') || { textContent: '' }).textContent }));
    res.noeuds = poids.noeuds; res.imgDom = poids.img; res.imgReseau = photosDemandees.size;
    await pg.waitForTimeout(2500);   // les images visibles chargées, les effets d'après rendu passés, les meubles du repos dessinés
    const ltRepos = await pg.evaluate(() => window.__lt.slice());
    res.repos = Math.round(Math.max(0, ...ltRepos)); res.noeudsRepos = await pg.evaluate(() => document.getElementsByTagName('*').length);
    res.imgReseau = photosDemandees.size;
    dit(pret, `${T} : Q — l'écran Stock s'affiche`, res.rechargee ? 'ouvert par rechargement' : '');
    dit(pret && res.rendu <= S.rendu, `${T} : V1 — 1er rendu ≤ ${S.rendu} ms`, `${res.rendu} ms${res.rechargee ? ' (démarrage compris)' : ''}`);
    dit(res.longues <= S.longues, `${T} : V2 — tâches longues pendant le rendu ≤ ${S.longues} ms`, `${res.longues} ms (${lt0.length} tâches, la plus longue ${Math.round(Math.max(0, ...lt0))} ms)`);
    dit(res.repos <= S.repos, `${T} : V2b — au repos, la plus longue tâche ≤ ${S.repos} ms (un toucher attend au plus ça)`, `${res.repos} ms (${ltRepos.length} tâches ; ${res.noeudsRepos} nœuds ensuite)`);
    dit(res.noeuds <= S.noeuds, `${T} : V3 — nœuds du DOM ≤ ${S.noeuds}`, String(res.noeuds));
    dit(res.imgDom <= S.imgDom, `${T} : V3 — images dans le DOM ≤ ${S.imgDom}`, String(res.imgDom));
    dit(res.imgReseau <= S.imgReseau, `${T} : V3 — photos demandées au réseau ≤ ${S.imgReseau} (une photo hors de l'écran ne se charge pas)`, String(res.imgReseau));
    if (tel) dit(poids.aRanger === String(A_RANGER), `${T} : Q — « À ranger » = ${A_RANGER} (règle unique)`, `lu : ${poids.aRanger}`);
    else dit(new RegExp('\\b' + A_RANGER.toLocaleString('fr-FR').replace(/\s/g, '\\s?') + '\\b').test(poids.bouton.replace(/\u202f|\u00a0/g, ' ')) || poids.bouton.replace(/\D/g, '') === String(A_RANGER), `${T} : Q — « Ranger ${A_RANGER} » (règle unique)`, `lu : ${poids.bouton.trim()}`);
    if (process.env.SHOT) { fs.mkdirSync(process.env.SHOT, { recursive: true }); await pg.screenshot({ path: path.join(process.env.SHOT, `stock-volume-${L}.png`) }).catch(() => {}); }

    // V4 — le défilement : 40 pas, la page (ou la liste) qui défile.
    await pg.evaluate(() => { window.__lt = []; });
    const avantDefile = photosDemandees.size;
    for (let k = 0; k < 40; k++) { await pg.mouse.wheel(0, 400); await pg.waitForTimeout(60); }
    await pg.waitForTimeout(800);
    const lt1 = await pg.evaluate(() => window.__lt.slice());
    res.defileLongues = somme(lt1); res.defilePire = Math.round(Math.max(0, ...lt1)); res.defilePhotos = photosDemandees.size - avantDefile;
    dit(res.defileLongues <= S.defileLongues, `${T} : V4 — tâches longues pendant le défilement ≤ ${S.defileLongues} ms`, `${res.defileLongues} ms`);
    dit(res.defilePire <= S.defilePire, `${T} : V4 — la plus longue pendant le défilement ≤ ${S.defilePire} ms`, `${res.defilePire} ms (${res.defilePhotos} photos chargées en défilant)`);
    if (process.env.SHOT) await pg.screenshot({ path: path.join(process.env.SHOT, `stock-volume-${L}-defile.png`) }).catch(() => {});
    if (process.env.SHOT) {
      await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')).catch(() => {});
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(process.env.SHOT, `stock-volume-${L}-defile-clair.png`) }).catch(() => {});
      await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')).catch(() => {});
    }
    await pg.evaluate(() => window.scrollTo(0, 0));

    // V5 — le filtre : « dunk », touche par touche ; la liste suit (le nombre de résultats change).
    if (tel) {
      await pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:v4-chercher', { detail: { tab: 'garage' }, cancelable: true })); } catch (_) {} });
      await pg.waitForSelector('[data-v4st-cherche]', { timeout: 10000 }).catch(() => {});
    }
    const champ = tel ? '[data-v4st-cherche]' : '[data-sr-cherche]';
    const lireRes = tel ? () => { const e = document.querySelector('[data-v4st-resultats]'); return e ? e.getAttribute('data-v4st-resultats') + ':' + document.querySelectorAll('[data-v4st-res-paire]').length : ''; }
      : () => { const e = document.querySelector('[data-stock-resultats]'); return e ? e.getAttribute('data-stock-resultats') + ':' + document.querySelectorAll('[data-stock-res]').length : 'vide'; };
    const attentes = [];
    await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); }).catch(() => {});
    await pg.waitForTimeout(300);
    // 30 s : sur une machine chargée, le clic (amener le champ à l'écran) a dépassé 5 s sur le code d'avant.
    const okChamp = await pg.locator(champ).first().click({ timeout: 30000 }).then(() => true).catch(() => false);
    dit(okChamp, `${T} : Q — le champ de recherche se touche`);
    if (okChamp) {
      for (const c of 'dunk') {
        // La touche, puis l'attente de l'écran À JOUR : deux images peintes après la touche (React rend la saisie tout de suite),
        // et, si l'écran dit pour quelle recherche il a dessiné la liste (`data-stock-q` / `data-v4st-q`), jusqu'à ce qu'il le dise
        // pour CETTE recherche. (Attendre que le nombre de résultats change ne marche pas : « dun » et « dunk » en ont autant.)
        const d = await pg.evaluate(async ({ c }) => {
          const t = performance.now();
          const el = document.activeElement; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          const voulu = el.value + c;
          set.call(el, voulu); el.dispatchEvent(new Event('input', { bubbles: true }));
          const image = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
          await image(); await image();
          for (let k = 0; k < 600; k++) {
            const q = document.querySelector('[data-stock-q],[data-v4st-q]');
            if (!q || (q.getAttribute('data-stock-q') ?? q.getAttribute('data-v4st-q')) === voulu.trim().toLowerCase()) break;
            await image();
          }
          return performance.now() - t;
        }, { c });
        attentes.push(Math.round(d));
      }
    }
    res.filtre = attentes.length ? Math.max(...attentes) : null;
    const resFin = await pg.evaluate(lireRes);
    const attendu = jeu.rows[1].data.payload.items.filter((it) => /dunk/i.test(it.title)).length;
    dit(String(resFin).split(':')[0] === String(attendu), `${T} : Q — la recherche « dunk » trouve les ${attendu} articles au titre qui le porte`, `lu : ${resFin}`);
    dit(okChamp && res.filtre != null && res.filtre <= S.filtre, `${T} : V5 — filtre « dunk » : la liste suit chaque touche en ≤ ${S.filtre} ms`, `${attentes.join(' / ')} ms · résultats ${resFin}`);
    if (process.env.SHOT) await pg.screenshot({ path: path.join(process.env.SHOT, `stock-volume-${L}-filtre.png`) }).catch(() => {});
    // La même chose en CLAIR (à regarder, racine §6.2) : l'attribut que pose public/demarrage-theme.js.
    if (process.env.SHOT) {
      await pg.evaluate(() => { document.documentElement.setAttribute('data-theme', 'light'); window.scrollTo(0, 0); }).catch(() => {});
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(process.env.SHOT, `stock-volume-${L}-filtre-clair.png`) }).catch(() => {});
      await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')).catch(() => {});
    }

    const nums = await pg.evaluate(() => { try { return Object.keys(JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}')).length; } catch (_) { return -1; } });
    dit(nums === N, `${T} : Q — aucun N° perdu ni ajouté`, `${nums} fiches`);
    dit(!entieres.length, `${T} : Q — aucune lecture de ligne entière (§4.4)`, entieres.slice(0, 3).join(' | '));
    dit(!errs.length, `${T} : Q — aucune erreur de page`, errs.slice(0, 3).join(' | '));
  } finally { await ctx.close(); }
  return res;
}

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const jeu = base(port);
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const tout = [];
  try {
    const quelles = (process.env.BANC_LARGEUR || '390,1512').split(',');
    for (const l of quelles) tout.push(await mesurer(b, port, jeu, l === '390'));
  } finally { await b.close(); srv.close(); }
  console.log(JSON.stringify({ articles: N, mesures: tout }));
  if (process.env.BANC_JSON) fs.writeFileSync(process.env.BANC_JSON, JSON.stringify({ articles: N, mesures: tout }, null, 1));
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
