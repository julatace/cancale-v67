require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PHOTOS NETTES PARTOUT » (29 déc., lot photos-nettes-29dec)
//
//  Julien : « les photos des articles que j'ai sont toutes floues ». Le banc photos-nettes (23 nov., 19 déc.) juge Achats,
//  Annonces (liste) et Ventes ; celui-ci juge TOUS les écrans qui montrent la photo d'un article (Stock, Annonces en liste
//  et en grille, la fiche d'un article, Aujourd'hui), au téléphone (390 px tactile, devicePixelRatio 3) et à l'ordinateur
//  (1512 px, devicePixelRatio 2).
//
//  LA VRAIE FORME (mesurée le 29 déc. sur la vraie base, lecture seule, valeurs seules) :
//   · une annonce du dressing (`harvest_*_listings`, `payload.items[].photos[]`) : `url` = …/t/{fichier}/f800/… avec
//     `width` 600 × `height` 800 (« f800 » = 800 px de HAUT, 600 de large pour une photo en portrait), `full_size_url`
//     = …/tc/{fichier}/…, `thumbnails` 70x100 · 150x210 · 310x430 (+ trois « f800 » de 321, 468 et 273 px) ;
//   · la fiche d'un article (`vinted_annonce_numeros[id].photo`) : f800 (800 fiches) ou /tc/ (670), 150x210 (2) ;
//   · « Mes ventes » / « Mes achats » : la 150x210 seule.
//  Le CDN de Vinted est SIMULÉ : chaque (fichier, taille) a SA signature `?s=`, une adresse jamais donnée par la base répond
//  403 (rien de fabriqué), et l'image servie a la VRAIE largeur de sa taille (f800 ⇒ 600 px, 310x430 ⇒ 310, 150x210 ⇒ 150,
//  70x100 ⇒ 70, pleine taille /tc/ ⇒ 1200).
//
//  RÈGLES (une photo d'article Vinted d'au moins 24 pt à l'écran) :
//   P1 NETTE : sa largeur naturelle ≥ sa largeur affichée (ce qu'elle occupe vraiment, rognée ou contenue) × devicePixelRatio,
//      OU c'est déjà la plus grande taille que la base connaît pour ce fichier (aucune plus grande n'existe) ;
//   P2 LÉGÈRE dans une liste : une case de 96 pt au plus ne charge pas plus grand que nécessaire — aucune taille CONNUE du
//      même fichier n'est à la fois suffisante et plus petite que celle chargée ;
//   P3 aucune adresse Vinted demandée qui ne soit pas dans la base ;
//   P4 rien ne saute : la case garde sa taille quand la plus grande photo arrive (même boîte avant / après) ;
//   P5 aucune erreur de page.
//  Et l'iPhone au « mur » (Vinted refuse tout chargement direct, mesuré chez Julien) : chaque photo vient du secours de VRM
//  (`/api/compte?mode=photo`, une vraie image PNG), et la plus grande taille doit venir par le MÊME chemin (Ventes, Annonces).
//  `SHOTS=dossier` range les captures (à REGARDER, §6.2). `BANC_DIST`, `BANC_PORT`, `VUES=tel,ordi`, `ECRANS=…`, `THEMES=clair,sombre`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const DIST = path.resolve(process.env.BANC_DIST || process.argv[2] || path.join(__dirname, '..', '..', 'dist'));
const PORT = Number(process.env.BANC_PORT) || (4000 + Math.floor(Math.random() * 4000));
const SHOTS = process.env.SHOTS || '';
const VUES = (process.env.VUES || 'tel,ordi').split(',').filter(Boolean);
const THEMES = (process.env.THEMES || 'clair').split(',').filter(Boolean);
const ECRANS_VOULUS = (process.env.ECRANS || '').split(',').filter(Boolean);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const MAINTENANT = Date.now();
const iso = (j) => new Date(MAINTENANT - j * 86400000).toISOString();

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '  ✅ ' : '  ❌ '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n')[0]); } };

// ── Le CDN simulé, à la vraie forme ──────────────────────────────────────────
const SIG = (seg, taille) => [...(seg + '|' + taille)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16);
const VT = (seg, taille, fichier = '1784303487.jpeg') => taille === 'tc'
  ? `https://images1.vinted.net/tc/${seg}/${fichier}?s=${SIG(seg, 'tc')}`
  : `https://images1.vinted.net/t/${seg}/${taille}/${fichier}?s=${SIG(seg, taille)}`;
// La VRAIE largeur servie (portrait 3:4) : f800 = 800 de haut ⇒ 600 de large.
const REELLE = { tc: 1200, f800: 600, '310x430': 310, '150x210': 150, '70x100': 70 };
const tailleDe = (u) => { if (/\/tc\//.test(u)) return 'tc'; const m = /\/t\/[^/]+\/([^/]+)\//.exec(u); return m ? m[1] : '150x210'; };
const photoObj = (seg, i = 0) => ({ id: 9000 + i, url: VT(seg, 'f800'), width: 600, height: 800, full_size_url: VT(seg, 'tc'), is_main: i === 0,
  thumbnails: [{ type: 'thumb70x100', url: VT(seg, '70x100'), width: 70, height: 93 }, { type: 'thumb150x210', url: VT(seg, '150x210'), width: 150, height: 200 },
    { type: 'thumb310x430', url: VT(seg, '310x430'), width: 310, height: 413 }, { type: 'thumb428x624', url: VT(seg, 'f800'), width: 321, height: 428 }] });

const ARTICLES = [
  { id: 61000, seg: '06_0111c_BancPartoutA', marque: 'Nike', titre: 'Nike Air Max 90 blanche taille 41', prix: '65.0', fiche: 'f800' },
  { id: 61001, seg: '06_0111c_BancPartoutB', marque: 'Asics', titre: 'Asics Gel-1130 argent taille 42', prix: '70.0', fiche: 'tc' },
  { id: 61002, seg: '06_0111c_BancPartoutC', marque: 'New Balance', titre: 'New Balance 530 grise taille 40', prix: '58.0', fiche: '150x210' },
  { id: 61003, seg: '06_0111c_BancPartoutD', marque: 'Adidas', titre: 'Adidas Samba noire taille 44', prix: '55.0', fiche: 'f800' },
  { id: 61004, seg: '06_0111c_BancPartoutE', marque: 'Salomon', titre: 'Salomon XT-6 noire taille 43', prix: '120.0', fiche: 'f800' },
  { id: 61005, seg: '06_0111c_BancPartoutF', marque: 'Jordan', titre: 'Jordan 1 Mid chicago taille 42', prix: '90.0', fiche: 'tc' },
];
const LISTINGS = ARTICLES.map((a, i) => ({ id: a.id, title: a.titre, price: { amount: a.prix, currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false,
  photos: [photoObj(a.seg, 0)], brand_title: a.marque, size_title: a.titre.split(' ').pop(), status: 'Très bon état', view_count: 3 + i, favourite_count: i,
  created_at_ts: Math.floor((MAINTENANT - (i + 1) * 86400000) / 1000) }));
const FICHES = {}; ARTICLES.forEach((a, i) => { FICHES[a.id] = { numero: String(i + 1), photo: VT(a.seg, a.fiche), title: a.titre, accountId: '111', auto: false, manuelAt: iso(i + 1), at: iso(i + 1) }; });
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'vendeuse_a', domain: 'www.vinted.fr', updated_at: iso(0), created_at: iso(30) }];
const SEG_VENTE = '06_0111c_BancPartoutVente';
const VENTES = [{ transaction_id: 75000, item_id: 62000, title: 'Puma Suede bleue taille 42', price: { amount: '40.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(0.5), photo: { url: VT(SEG_VENTE, '150x210') } }];
const base = (sombre) => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vinted_annonce_numeros: FICHES, vinted_dark: !!sombre,
    // Le meuble où les articles sont rangés (le Stock les dessine dans leurs cases, avec leur photo).
    ...(process.env.BANC_SANS_MEUBLE ? {} : { vrm_meubles: [{ id: 'm1', name: 'Étagère banc', cols: 3, rows: 2 }], vrm_slots: Object.fromEntries(ARTICLES.map((a, i) => [String(i + 1), { m: 'm1', i }])) }) } },
  { id: 'harvest_111_listings', data: { capturedAt: iso(0.01), nItems: LISTINGS.length, payload: { items: LISTINGS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), nItems: VENTES.length, payload: { my_orders: VENTES } } },
  { id: 'harvest_111_txn_75000', meta: { id: '75000' }, data: { capturedAt: iso(0.4), payload: { transaction: { id: 75000, item_id: 62000, user_side: 'seller', items_count: 1, status: 300, status_title: VENTES[0].status,
    buyer: { login: 'acheteur_c' }, item: { id: 62000, title: VENTES[0].title }, order: { items: [{ id: 62000, title: VENTES[0].title, photos: [photoObj(SEG_VENTE)] }] } } } } },
];
const CONNUES = new Set();
(function recense(v) { if (typeof v === 'string') { if (/vinted\.net/.test(v)) CONNUES.add(v); } else if (v && typeof v === 'object') Object.values(v).forEach(recense); })(base(false));
const SEGS = [...ARTICLES.map((a) => a.seg), SEG_VENTE];
const segDe = (u) => SEGS.find((g) => String(u || '').includes('/' + g + '/')) || null;
const connuesDe = (seg) => [...CONNUES].filter((u) => u.includes('/' + seg + '/')).map((u) => REELLE[tailleDe(u)] || 0);
const plusGrande = (seg) => Math.max(0, ...connuesDe(seg));

const svg = (w, nom) => { const h = Math.round(w * 4 / 3); return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#8f979f"/><rect x="${w * 0.12}" y="${h * 0.55}" width="${w * 0.76}" height="${h * 0.16}" rx="${w * 0.06}" fill="#f4f4f5"/><rect x="${w * 0.2}" y="${h * 0.4}" width="${w * 0.5}" height="${h * 0.18}" rx="${w * 0.08}" fill="#e4e4e7"/><text x="${w / 2}" y="${h * 0.25}" font-family="sans-serif" font-size="${Math.max(8, w / 7)}" font-weight="700" text-anchor="middle" fill="#111">${nom}</text></svg>`; };
// Une vraie image PNG (le secours de VRM n'accepte que jpeg/png/webp/avif/gif) de la largeur voulue, portrait 3:4.
const zlib = require('zlib');
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(CRC(td)); return Buffer.concat([l, td, c]); };
const PNGS = new Map();
function png(w) {
  if (PNGS.has(w)) return PNGS.get(w);
  const h = Math.round(w * 4 / 3), ligne = Buffer.alloc(1 + w * 3);
  for (let x = 0; x < w; x++) { const v = (x >> 3) % 2 ? 0x8f : 0xd4; ligne[1 + x * 3] = v; ligne[2 + x * 3] = v; ligne[3 + x * 3] = 0x9f; }
  const brut = Buffer.concat(Array.from({ length: h }, () => ligne));
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const b = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
  PNGS.set(w, b); return b;
}
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — BANC_PORT=…'); process.exit(1); });

async function ouvrir(nav, url, { ordi = false, sombre = false, ls = {}, mur = false } = {}) {
  const ctx = await nav.newContext({ ...(ordi ? { viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  // Comme les autres bancs du Stock (agent-rangement) : les clés de `main` sont aussi posées sur l'appareil.
  const mainLs = {}; for (const [k, v] of Object.entries(base(sombre)[0].data)) if (k !== 'vinted_dark') mainLs[k] = JSON.stringify(v);
  mainLs.vinted_nums_physiques = JSON.stringify({ nums: ARTICLES.map((a, i) => String(i + 1)), at: MAINTENANT }); mainLs.vrm_je_vends = JSON.stringify({ choix: 'sneakers' });
  ls = { ...mainLs, ...ls };
  await pg.addInitScript(({ sombre, ls }) => { try { if (!sessionStorage.getItem('banc_init')) { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('banc_init', '1'); } } catch (_) {} }, { sombre, ls });
  const lignes = base(sombre);
  const etat = { cdn: [], inventees: [] };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route(/^https:\/\/images1\.vinted\.net\//, (route) => {
    const u = route.request().url(); etat.cdn.push(u);
    // Le « mur » de l'iPhone (mesuré chez Julien, src/photosVinted.js `murNatif`) : Vinted refuse TOUT chargement direct.
    if (mur) return route.fulfill({ status: 403, body: '' });
    if (!CONNUES.has(u)) { etat.inventees.push(u); return route.fulfill({ status: 403, body: '' }); }
    const t = tailleDe(u);
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*', 'cache-control': 'max-age=3600' }, body: svg(REELLE[t] || 150, t) });
  });
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request(), m = req.method(); const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200, rg) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': rg || `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rest\/v1\/rpc\//.test(u)) return json(null);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(m === 'GET' ? ACCOUNTS : []);
    if (!/\/rest\/v1\/app_data/.test(u) || m !== 'GET') return json([], m === 'GET' ? 200 : 201);
    const r = servir(lignes.map((l) => ({ updated_at: iso(0), ...l })), u, req.headers()); return json(r.body, 200, r.range);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  // Le secours de VRM (`/api/compte?mode=photo`, POST { url }) : les octets de CETTE adresse, à la vraie largeur de sa taille.
  await pg.route(/\/api\/compte\?mode=photo/, (r) => {
    let u = ''; try { u = JSON.parse(r.request().postData() || '{}').url || ''; } catch (_) {}
    etat.secours = (etat.secours || []).concat(u);
    if (!CONNUES.has(u)) { etat.inventees.push(u); return r.fulfill({ status: 404, body: '' }); }
    return r.fulfill({ status: 200, contentType: 'image/png', body: png(REELLE[tailleDe(u)] || 150) });
  });
  await pg.goto(`http://localhost:${PORT}/${url}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 60000 }).catch(() => {});
  await pg.waitForFunction(() => [...document.querySelectorAll('img')].some((i) => /vinted\.net/.test(i.getAttribute('data-photo-origine') || i.currentSrc || i.getAttribute('src') || '') && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(3500);
  return { ctx, pg, erreurs, etat };
}
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
// Chaque photo d'article Vinted visible (≥ 24 pt) : ce qu'elle occupe vraiment (rognée ou contenue), sa largeur naturelle.
const RELEVE = `((sel) => [...document.querySelectorAll(sel + ' img')].map((img) => {
  const o = img.getAttribute('data-photo-origine') || img.currentSrc || img.getAttribute('src') || ''; if (!/vinted\\.net/.test(o)) return null;
  const r = img.getBoundingClientRect(); if (r.width < 24 || r.height < 24) return null;
  const cs = getComputedStyle(img); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return null;
  const nw = img.naturalWidth, nh = img.naturalHeight; if (!(nw > 0)) return { o, nw: 0, boite: Math.round(r.width) };
  const fit = cs.objectFit; const k = fit === 'contain' || fit === 'scale-down' ? Math.min(r.width / nw, r.height / nh) : fit === 'cover' ? Math.max(r.width / nw, r.height / nh) : r.width / nw;
  return { o, nw, boite: Math.round(r.width), occupe: Math.round(nw * k), rapport: Math.round(100 / k) / 100, charge: img.currentSrc || img.src };
}).filter(Boolean))`;
const releve = (pg, sel = '.vrm-main') => pg.evaluate(`${RELEVE}(${JSON.stringify(sel)})`);
function juger(L, dpr, quoi) {
  const J = L.filter((x) => segDe(x.o) && x.nw > 0).map((x) => {
    const seg = segDe(x.o), max = plusGrande(seg), besoin = Math.ceil(x.occupe * dpr - 0.5);
    const tropGros = x.boite <= 96 && connuesDe(seg).some((w) => w >= besoin && w < x.nw);
    return { seg: seg.split('_').pop(), nw: x.nw, pt: x.occupe, boite: x.boite, net: x.rapport >= dpr - 0.02, sansPlus: x.nw >= max, tropGros };
  });
  dit(J.length > 0, `${quoi} : ${J.length} photo(s) d’article à l’écran`);
  const flous = J.filter((j) => !j.net && !j.sansPlus);
  dit(J.length > 0 && !flous.length, `P1 ${quoi} : chaque photo a ≥ ${dpr} px réels par point (${J.map((j) => `${j.seg} ${j.nw}px/${j.pt}pt${j.net ? '' : j.sansPlus ? ' (aucune plus grande)' : ' FLOUE'}`).join(', ')})`, JSON.stringify(flous));
  const gros = J.filter((j) => j.tropGros);
  dit(!gros.length, `P2 ${quoi} : une petite case ne charge pas plus grand que nécessaire`, JSON.stringify(gros));
  return J;
}

const ECRANS = [
  { cle: 'stock', url: '?tab=garage', quoi: 'Stock' },
  { cle: 'stock-liste', url: '?tab=garage', quoi: 'Stock (liste)', ls: { vrm_stock_vue: 'liste' } },
  { cle: 'annonces', url: '?tab=cat_annonces', quoi: 'Annonces (liste)' },
  { cle: 'annonces-grille', url: '?tab=cat_annonces', quoi: 'Annonces (grille)', ls: { vrm_paires_vue: 'grille' } },
  { cle: 'journee', url: '?tab=journee', quoi: 'Aujourd’hui' },
  { cle: 'fiche', url: '?tab=cat_annonces', quoi: 'Fiche d’un article', fiche: true },
  // Le « mur » de l'iPhone : Vinted refuse le direct, chaque photo passe par le secours de VRM (la vraie situation de Julien).
  { cle: 'ventes-mur', url: '?tab=ventes', quoi: 'Ventes, iPhone au « mur »', mur: true },
  { cle: 'annonces-mur', url: '?tab=cat_annonces', quoi: 'Annonces, iPhone au « mur »', mur: true, ls: { vrm_paires_vue: 'grille' } },
].filter((e) => !ECRANS_VOULUS.length || ECRANS_VOULUS.includes(e.cle));

(async () => {
  await new Promise((o) => srv.listen(PORT, o));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const vue of VUES) for (const theme of THEMES) for (const e of ECRANS) {
      const ordi = vue === 'ordi', dpr = ordi ? 2 : 3, nom = `${e.cle}-${ordi ? '1512x2' : '390x3'}-${theme}`;
      await essaie(nom, async () => {
        const { ctx, pg, erreurs, etat } = await ouvrir(nav, e.url, { ordi, sombre: theme === 'sombre', ls: e.ls || {}, mur: !!e.mur });
        let sel = '.vrm-main';
        if (e.fiche) {
          const pos = await pg.evaluate((segs) => { const i = [...document.querySelectorAll('.vrm-main img')].find((x) => segs.some((g) => (x.getAttribute('data-photo-origine') || x.getAttribute('src') || '').includes(g)) && x.getBoundingClientRect().width >= 24); if (!i) return null; i.scrollIntoView({ block: 'center' }); const r = i.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, SEGS);
          if (pos) { if (ordi) await pg.mouse.click(pos.x + 160, pos.y); else await pg.touchscreen.tap(Math.min(370, pos.x + 160), pos.y); }
          await pg.waitForTimeout(4000);
          sel = 'body';
        }
        // P4 : la boîte de chaque photo, au premier relevé et après l'arrivée des plus grandes.
        const avant = await releve(pg, sel);
        await pg.waitForTimeout(2500);
        await capture(pg, nom);
        const L = await releve(pg, sel);
        juger(L, dpr, `${e.quoi} (${ordi ? '1512 px ×2' : '390 px ×3'}, ${theme})`);
        const bougees = L.filter((x) => { const a = avant.find((y) => segDe(y.o) && segDe(y.o) === segDe(x.o) && Math.abs(y.boite - x.boite) > 1); return !!a && !avant.some((y) => segDe(y.o) === segDe(x.o) && Math.abs(y.boite - x.boite) <= 1); });
        dit(!bougees.length, `P4 ${e.quoi} : aucune case ne change de taille quand la grande photo arrive`, JSON.stringify(bougees));
        dit(!etat.inventees.length, `P3 ${e.quoi} : aucune adresse Vinted fabriquée (${etat.cdn.length} demandées${e.mur ? `, ${(etat.secours || []).length} par le secours` : ''})`, etat.inventees.join(' | '));
        if (e.mur) dit((etat.secours || []).length > 0, `${e.quoi} : les photos passent par le secours de VRM`, String((etat.secours || []).length));
        const neuves = erreurs.filter((x) => !/localStorage' property from 'Window': Access is denied/.test(x));
        dit(!neuves.length, `P5 ${e.quoi} : aucune erreur de page`, neuves.join(' | '));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} photos-nettes-partout : ${ok} bon(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
