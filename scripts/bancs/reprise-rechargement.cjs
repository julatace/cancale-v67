const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — APRÈS UN RECHARGEMENT, TOUT REVIENT (14 déc. 2026, reprise-apres-rechargement)
//  Julien, sur son iPhone, en pleine « Republier à la main » : « quand l'application recharge, je veux retourner au même
//  endroit ou voir l'action en cours qui a été faite avec le pop-up Island. […] là ça s'est rechargé, j'ai tout perdu. »
//  La vraie app construite (dist/), données INVENTÉES (dépôt public), AUCUNE extension. 390 tactile sombre et 1512 clair :
//    R1 la feuille « Republier à la main » s'ouvre depuis Annonces ; il passe à l'étape « Supprimer » ;
//    R2 une action part (la commande `cmd_dist_*` déposée dans la file : l'évènement `vrm:agir-envoye` de l'app) ;
//    R3 RECHARGEMENT de la page : la feuille de CETTE annonce revient, à SON étape ;
//    R4 l'île dit l'action RELUE dans la file : « en cours » tant que la commande est prise, puis « fait » quand la file le dit
//       — jamais un état inventé ;
//    R5 aucune action n'est rejouée : aucune commande déposée après le rechargement ;
//    R6 la cible n'existe plus (annonce partie, aucun suivi) : la feuille ne revient pas, l'écran reste, une phrase le dit ;
//    R7 rien ne déborde, aucune erreur de page.
//  §6.1 : sur origin/main, R3, R4 et R6 sont rouges (aucune feuille ni île après le rechargement).
// ════════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || (9300 + Math.floor(Math.random() * 500));
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s = Math.floor(auj / 1000);
// Des photos INVENTÉES de taille réelle (600 × 750, texture et forme) : une marque se pose et se relit dessus.
function pngInvente(k) {
  const W = 600, H = 750;
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let q = 0; q < 8; q++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc((W * 3 + 1) * H); let g = 1234 + k * 977;
  const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
  const cx = W * (0.4 + 0.05 * (k % 3)), cy = H * 0.55, r = 180 + 10 * (k % 4), teinte = [[40, 60, 160], [170, 40, 40], [30, 120, 70], [60, 60, 60]][k % 4];
  for (let y = 0; y < H; y++) { brut[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) {
    const o = y * (W * 3 + 1) + 1 + x * 3, dans = ((x - cx) ** 2) / (r * r * 2.2) + ((y - cy) ** 2) / (r * r * 0.45) < 1, semelle = dans && y > cy + r * 0.35;
    const fond = 224 + 14 * Math.sin(x / 41 + k) * Math.cos(y / 33) + (rnd() - 0.5) * 10;
    const c = semelle ? [240, 240, 236] : dans ? teinte.map((v) => v + 30 * Math.sin((x + y) / 7) + (rnd() - 0.5) * 24) : [fond, fond - 2, fond - 6];
    for (let i = 0; i < 3; i++) brut[o + i] = Math.max(0, Math.min(255, Math.round(c[i])));
  } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const IMAGES = Array.from({ length: 6 }, (_, k) => pngInvente(k));
const ann = (id, o) => Object.assign({ id, price: { amount: '79.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 10, favourite_count: 1, nPhotos: 6, descLen: 60, color1: 'Blanc', catalog_id: 1242, created_at_ts: s - 40 * 86400 }, o);
const SIX = Array.from({ length: 6 }, (_, i) => `https://images1.vinted.net/t/r/f800/${i}.jpeg`);
// (1er déc., Julien : « il peut y avoir plus de 6 photos ») 1, 6, 14 et 20 photos (le maximum de Vinted).
const NOMBRES = [1, 6, 14, 20];
const PHOTOS_N = (n, k) => Array.from({ length: n }, (_, i) => `https://images1.vinted.net/t/r/f800/${k * 100 + i}.jpeg`);
const ANN_N = NOMBRES.map((n, k) => ann(9301 + k, { title: `Asics Gel ${n} photos taille 4${k}`, brand_title: 'Asics', photo: PHOTOS_N(n, k + 1)[0], photoCount: n, nPhotos: n }));
const VIEILLE = ann(9210, { title: 'Nike Air Max 90 blanc taille 42', photo: SIX[0], photoCount: 6 });
// La nouvelle annonce : de NOUVEAUX fichiers photo (Vinted renomme chaque envoi) — la même image, une autre adresse.
const NOUVELLE = ann(9290, { title: 'Nike Air Max 90 blanc taille 42', photo: 'https://images1.vinted.net/t/n/f800/0.jpeg', photoCount: 6, created_at_ts: s - 60 });
const JUMELLE = ann(9291, { title: 'Nike Air Max 90 blanc taille 42', photo: 'https://images1.vinted.net/t/j/f800/0.jpeg', photoCount: 6, created_at_ts: s - 50 });
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }, { id: 2, vinted_user_id: '222', login: 'compte_deux', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const CLE = 'ab'.repeat(32);
const CMD = 'cmd_dist_banc0reprise14';
const etat = { ecrites: new Map(), posts: [], cmd: null, cmdAt: 0, partie: false, lecturesCmd: 0 };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.partie ? [] : [VIEILLE], pagination: { total_entries: etat.partie ? 0 : 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: [], pagination: { total_entries: 0 } } } },
    { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', photos: SIX } } },
    { id: 'coffre_111_9210', data: { title: 'Nike Air Max 90 blanc taille 42', desc: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: 79, photos: SIX } },
  ];
  // La commande de la file, telle que l'extension l'écrit (son état relu par l'app) : servie seulement quand le banc la pose.
  if (etat.cmd) l.push({ id: CMD, data: { etat: etat.cmd, geste: 'republier', site: 'vinted', compte: '111', num: '127', demandeLe: String(etat.cmdAt), prisLe: String(etat.cmdAt + 2000), ...(etat.cmd === 'fait' ? { finiLe: String(Date.now()) } : {}) } });
  for (const [id, data] of etat.ecrites) l.push({ id, data });
  return l;
};
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
async function contexte(b, vp, sombre, video) {
  const ctx = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block', locale: 'fr-FR', viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), ...(video ? { recordVideo: { dir: video, size: { width: 390, height: 844 } } } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  if (process.env.DEBUG_RM) pg.on('console', (m) => { if (m.type() === 'error') console.log('    console : ' + m.text().slice(0, 300)); });
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.addInitScript((tel) => {
    window.__partages = [];
    if (tel) {
      navigator.canShare = (o) => !!(o && Array.isArray(o.files) && o.files.length);
      navigator.share = async (o) => { window.__partages.push({ noms: (o.files || []).map((f) => f.name), types: (o.files || []).map((f) => f.type), tailles: (o.files || []).map((f) => f.size) }); };
    } else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} }
  }, vp.width < 600);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const t = r.request().resourceType(), u = r.request().url();
    const m = /images1\.vinted\.net\/t\/r\/f800\/(\d+)\.jpeg/.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: IMAGES[Number(m[1]) % 6] });
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: IMAGES[0] });
    if (['image', 'media', 'font'].includes(t)) return r.abort();
    return r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(); const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') {
      let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) {}
      for (const l of Array.isArray(corps) ? corps : corps ? [corps] : []) if (l && /^cmd_dist_/.test(String(l.id || ''))) { etat.ecrites.set(l.id, l.data); etat.posts.push(l.data); }
      return j([]);
    }
    if (u.includes(CMD)) etat.lecturesCmd++;
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date().toISOString(), cap: r.data.capturedAt });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // SANS extension, la page lit les photos Vinted par la route du serveur (`/api/compte?mode=photo`, api/compte.js) : servie ici.
  await pg.route('**/api/**', (r) => {
    if (/mode=photo/.test(r.request().url())) { let u = ''; try { u = JSON.parse(r.request().postData() || '{}').url || ''; } catch (_) {} const m = /\/f800\/(\d+)\.jpeg/.exec(u); etat.photosServeur = (etat.photosServeur || 0) + 1; return r.fulfill({ status: 200, contentType: 'image/png', body: IMAGES[m ? Number(m[1]) % 6 : 0] }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  return { ctx, pg, errs };
}
const attendre = async (pg, f, ms = 8000, arg) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); };
const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const pleinsVus = (pg, F) => pg.$$eval(`${F} [data-n-variante="plein"], ${F} .vrm-b-primaire`, (l) => l.filter((x) => !x.closest('[hidden]') && !x.closest('details:not([open])') && x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 40)));
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
const ouvrir = async (pg, id) => {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`;
  await pg.waitForSelector(`${g}, [data-eg-actions], [data-tt-ouvre="action"], [data-tt-ligne^="vinted#${id}"]`, { timeout: 30000 });
  await pg.waitForTimeout(500);
  // La copie gardée de l'écran s'affiche d'abord (« Dernière copie de cet écran… ») : on attend la lecture fraîche.
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(800);
  const coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  if (!(await pg.$(g)) && await pg.$(coche)) {
    // Ordinateur (tableau de travail) : cocher la ligne, puis « Republier à la main » (action directe, ou « Plus d'actions »).
    await pg.locator(coche).first().check({ force: true, timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-tt-barre-sel]', { timeout: 8000 }).catch(() => {});
    // (18 déc.) Depuis le 14 déc. la barre dit « Republier » (le CHOIX), puis « À la main » — comme republier-main-parcours.
    // L'ancienne action directe « main » n'existe plus : à 1512 ce banc ne trouvait plus la feuille.
    await pg.waitForSelector('[data-tt-action-directe="recreer"]', { timeout: 8000 }).catch(() => {});
    if (!(await pg.$('[data-tt-action-directe="recreer"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); }
    for (let essai = 0; essai < 3 && !(await pg.$('[data-choix-republier]')); essai++) {
      await pg.waitForTimeout(essai ? 600 : 250);
      await clic(pg, '[data-tt-action-directe="recreer"], [data-tt-action="recreer"]');
      await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 4000 }).catch(() => {});
    }
    await clic(pg, '[data-choix-republier-option="main"]');
  } else if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    if (process.env.DEBUG_RM) { await pg.waitForTimeout(800); console.log('    menu ' + id + ' : ' + JSON.stringify(await pg.$$eval('button.n-rangee-corps', (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 30))))); }
    // (18 déc.) Depuis le 14 déc. le menu dit « Republier » (le CHOIX), puis « À la main » — comme republier-main-parcours.
    // L'ancien libellé « Republier à la main » n'existe plus dans le menu : ce banc ne trouvait plus la feuille.
    const r = { waitFor: (o) => pg.waitForSelector('[data-ad-geste="action:recreer"]', o), click: async (o) => { await pg.click('[data-ad-geste="action:recreer"]', o); await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 8000 }); await clic(pg, '[data-choix-republier-option="main"]'); } };
    if (process.env.DEBUG_RM) pg.evaluate(() => { window.__toasts = []; const o = new MutationObserver(() => { for (const x of document.querySelectorAll('[role=status], [role=alert], .vrm-toast')) { const t = x.textContent.trim(); if (t && !window.__toasts.includes(t)) window.__toasts.push(t.slice(0, 160)); } }); o.observe(document.body, { subtree: true, childList: true, characterData: true }); }).catch(() => {});
    await r.waitFor({ timeout: 8000 }).catch(() => {}); await r.click({ timeout: 5000 }).catch(async () => { if (process.env.DEBUG_RM) console.log('    menu : ' + JSON.stringify(await pg.$$eval('button.n-rangee-corps', (l) => l.map((x) => x.textContent.trim().slice(0, 40))))); });
  } else if (await pg.$('[data-tt-ouvre="action"]')) {
    await clic(pg, '[data-tt-ouvre="action"]');
    await pg.waitForSelector('[data-tt-action="main"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-tt-action="main"]'); await pg.waitForTimeout(300);
    await clic(pg, `[data-tt-ligne^="vinted#${id}|"] input.n-tt-coche, [data-tt-ligne="vinted#${id}"] input.n-tt-coche`);
    await attendre(pg, () => (document.querySelector('[data-tt-lancer="main"][data-tt-lancer-n="1"]') ? 1 : null), 6000);
    await clic(pg, '[data-tt-lancer="main"]');
  } else {
    await clic(pg, '[data-eg-actions]');
    await pg.waitForSelector('[data-eg-action="main"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-eg-action="main"] button, [data-eg-action="main"]');
    await pg.waitForSelector(`[data-eg-article="vinted#${id}"]`, { timeout: 8000 }).catch(() => {});
    await clic(pg, `[data-eg-article="vinted#${id}"] button, [data-eg-article="vinted#${id}"]`);
    await attendre(pg, () => (document.querySelector('[data-eg-lancer="main"][data-eg-n="1"]') ? 1 : null), 6000);
    await clic(pg, '[data-eg-lancer="main"]');
  }
  const F = `[data-repub-main="${id}"]`;
  const ok = await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 10000, F);
  if (!ok && process.env.DEBUG_RM) { console.log('    toasts : ' + JSON.stringify(await pg.evaluate(() => window.__toasts || null))); }
  if (!ok && process.env.DEBUG_RM) { await pg.screenshot({ path: path.join(SHOTS, `ouvrir-${id}.png`) }).catch(() => {}); console.log('    feuilles : ' + JSON.stringify(await pg.$$eval('[data-repub-main]', (l) => l.map((x) => x.getAttribute('data-repub-main'))))); }
  return ok ? F : null;
};

const etatEcran = (pg) => pg.evaluate((cmd) => {
  const f = document.querySelector('[data-repub-main]');
  const i = document.querySelector('[data-reprise-action]');
  const nav = [...document.querySelectorAll('[aria-current="page"], [aria-current="true"]')].map((x) => (x.textContent || '').trim().slice(0, 20));
  // (18 déc.) l'écran simple : l'étape EST le pas prouvé (data-rgs-pas), plus un onglet choisi
  return { feuille: f ? f.getAttribute('data-repub-main') : null, etape: f ? (f.getAttribute('data-rgs-pas') || f.getAttribute('data-main-etape')) : null,
    ile: i ? { etat: i.getAttribute('data-reprise-action'), ids: i.getAttribute('data-reprise-ids'), texte: (i.textContent || '').trim().slice(0, 120) } : null,
    partie: !!document.querySelector('[data-reprise-feuille="partie"]'), nav, url: location.search };
}, CMD);

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const cap = (x) => path.join(SHOTS, `reprise-rechargement-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      etat.ecrites = new Map(); etat.posts = []; etat.cmd = null; etat.partie = false; etat.lecturesCmd = 0;
      console.log('── ' + T);
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        // R1 la feuille, puis l'étape « Supprimer ».
        const F = await ouvrir(pg, 9210);
        dit(!!F, `R1 ${T} « Republier à la main » s’ouvre depuis Annonces`);
        if (!F) throw new Error('feuille absente');
        // (18 déc., écran simple) plus d'onglet « Supprimer » à ouvrir : le pas 2 « Supprime l'ancienne » s'ouvre quand ses
        // photos sont enregistrées (seules, juste après son toucher, sinon SON toucher sur « Enregistrer »).
        await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? 1 : null; }, 90000, F);
        await pg.waitForTimeout(2600);
        if (await pg.$(`${F}[data-rgs-pas="1"]`)) await clic(pg, `${F} [data-rg-pied] [data-main-telecharger]`);
        const et0 = await attendre(pg, (f) => (document.querySelector(`${f}[data-rgs-pas="2"]`) ? 1 : null), 15000, F);
        dit(!!et0, `R1 ${T} il passe à l’étape « Supprimer » (pas 2, photos enregistrées)`);
        // R2 une action part : la commande déposée (l'évènement que l'app émet après le dépôt), prise par l'extension.
        etat.cmd = 'pris'; etat.cmdAt = Date.now();
        await pg.evaluate((id) => window.dispatchEvent(new CustomEvent('vrm:agir-envoye', { detail: { id, geste: 'republier', site: 'vinted', compte: '111' } })), CMD);
        await pg.waitForTimeout(600);
        await pg.screenshot({ path: cap('1-avant') });
        const postsAvant = etat.posts.length;
        // R3 RECHARGEMENT (iOS qui tue l'onglet, une mise à jour, ⟳) : la même adresse que la page avait.
        await pg.reload({ waitUntil: 'domcontentloaded' });
        const ap = await attendre(pg, () => { const f = document.querySelector('[data-repub-main]'); return f && f.getAttribute('data-rgs-pas') ? 1 : null; }, 30000);
        const e1 = await etatEcran(pg);
        dit(!!ap && e1.feuille === '9210', `R3 ${T} après le rechargement : la feuille de CETTE annonce revient (9210)`, e1);
        dit(e1.nav.some((x) => /Annonces/.test(x)), `R3 ${T} … sur le même écran (Annonces)`, e1.nav);
        dit(e1.etape === '2', `R3 ${T} … à SON étape (« Supprimer », pas 2)`, e1.etape);
        // R4 l'île : l'état RELU dans la file.
        const i1 = await attendre(pg, () => { const i = document.querySelector('[data-reprise-action]'); return i && i.getAttribute('data-reprise-action') === 'encours' ? i.getAttribute('data-reprise-ids') : null; }, 15000);
        dit(i1 === CMD && etat.lecturesCmd > 0, `R4 ${T} l’île dit l’action « en cours », lue dans la file`, { i1, lectures: etat.lecturesCmd, ile: (await etatEcran(pg)).ile });
        await pg.waitForTimeout(700);
        await pg.screenshot({ path: cap('2-apres-rechargement') });
        etat.cmd = 'fait';
        const i2 = await attendre(pg, () => { const i = document.querySelector('[data-reprise-action]'); return i && i.getAttribute('data-reprise-action') === 'fait' ? (i.textContent || '').trim() : null; }, 25000);
        dit(!!i2, `R4 ${T} puis « fait » quand la file le dit (relu, jamais deviné)`, i2);
        await pg.waitForTimeout(500);
        await pg.screenshot({ path: cap('3-fait') });
        // R5 aucun rejeu.
        dit(etat.posts.length === postsAvant, `R5 ${T} aucune commande déposée après le rechargement (rien n’est rejoué)`, { avant: postsAvant, apres: etat.posts.length });
        // R6 la cible n'existe plus : l'annonce partie (lecture complète du compte), aucun suivi.
        etat.cmd = null; etat.partie = true;
        await pg.evaluate(() => { try { for (const s of [sessionStorage]) for (let i = s.length - 1; i >= 0; i--) { const k = s.key(i); if (/^vrm_acct_cache|^vrm_lect/.test(k)) s.removeItem(k); } } catch (_) {} });
        // (18 déc., écran simple) R1 passe par SES photos enregistrées : un SUIVI existe. L'ancienne partie + ce suivi ⇒ la feuille
        // revient, au pas 3 « Publie la nouvelle » (elle a bien été supprimée) — la reprise juste, pas une feuille fantôme.
        await pg.reload({ waitUntil: 'domcontentloaded' });
        const p6a = await attendre(pg, () => { const f = document.querySelector('[data-repub-main="9210"]'); return f && f.getAttribute('data-rgs-pas') === '3' ? 1 : null; }, 30000);
        dit(!!p6a, `R6 ${T} l’ancienne partie, SON suivi gardé : la feuille revient au pas 3 « Publie la nouvelle »`, await etatEcran(pg));
        // Puis, comme avant : aucun suivi (il l'a refermée sans rien garder) ⇒ pas de feuille, une phrase le dit.
        await pg.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); delete v['9210']; localStorage.setItem('vrm_repub_main', JSON.stringify(v)); for (let i = sessionStorage.length - 1; i >= 0; i--) { const k = sessionStorage.key(i); if (/^vrm_acct_cache|^vrm_lect/.test(k)) sessionStorage.removeItem(k); } } catch (_) {} });
        await pg.reload({ waitUntil: 'domcontentloaded' });
        const p6 = await attendre(pg, () => (document.querySelector('[data-reprise-feuille="partie"]') ? 1 : null), 30000);
        const e6 = await etatEcran(pg);
        dit(!!p6 && !e6.feuille, `R6 ${T} l’annonce n’est plus là : pas de feuille, l’écran reste, une phrase le dit`, e6);
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: cap('4-partie') });
        dit(!(await deborde(pg)), `R7 ${T} rien ne déborde`);
        dit(!errs.length, `R7 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ reprise après rechargement : vert');
  process.exit(ko ? 1 : 0);
})();
