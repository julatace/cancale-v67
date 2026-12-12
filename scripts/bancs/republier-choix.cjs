// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » : UNE ENTRÉE, DEUX FAÇONS, UN RENDU PARFAIT, LA MARQUE QUI RELIE (12 déc. 2026, republier-main)
//  Julien : « Soit elle republie elle-même, soit elle te renvoie les photos dans ta galerie. Il faut un rendu pour les
//  photos, vraiment quelque chose de parfait. » ; « l'application attribue un filigrane […] pour reconnaître directement
//  l'article qui a été republié ». Son scénario : l'article publié sur le compte A, republié « à la main » avec SES
//  filtres sur le compte B, l'ancienne supprimée sur SON clic ⇒ VRM relie tout seul (même article, même N°).
//  La vraie app construite (DIST, défaut dist/), données et photos INVENTÉES, AUCUNE extension.
//    R  « Republier » en ≤ 2 touchers depuis Annonces (390 : rangée → fiche → Republier ; 1512 : case → Republier) ouvre
//       LE choix, avec les deux façons ;
//    A  l'aperçu de CHAQUE photo, avant / après, rendu pleine taille ;
//    G  « Photos dans ma galerie » : le parcours à la main, compte B, 6/6 marquées et relues ; le partage reçoit les 6 ;
//    M  chaque FICHIER enregistré porte la marque à clé de CETTE republication (relue en node sur ses octets) ;
//    P  aperçu = fichier (PSNR ≥ 38 dB), 600 × 750 gardé, JPEG ≥ 0,92, coins blancs (aussi sans `ctx.filter`, Safari) ;
//    D  la suppression de l'ancienne : UNE commande, compte A, sur SON clic confirmé ;
//    L  deux annonces au même code ⇒ rien relié, c'est dit ; l'ancienne partie, la nouvelle (B) seule marquée ⇒ N°127 repris.
//  §6.1 : DIST=<dist de origin/main> ⇒ R1 rouge (pas de choix). Mutation : MUTATION=1 à la construction (voir la passation).
//  SCENARIOS=tel,tel-safari,ordi,ordi-sombre · CAPTURES=<dossier> · ETIQUETTE=avant|apres.
// ════════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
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
// SES filtres (choisis une fois, le même réglage pour les deux façons) : redresser 6°, lumière +8 %, contraste −20 %, zoom ×1,05.
const REG = { rot: 6, bright: 1.08, contrast: 0.8, sat: 1, zoom: 1.05 };
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [] };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() }, vrm_republier_reglages: { photo: REG } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase >= 4 ? [] : [VIEILLE], pagination: { total_entries: etat.phase >= 4 ? 0 : 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase === 1 ? [] : [NOUVELLE, JUMELLE], pagination: { total_entries: etat.phase === 1 ? 0 : 2 } } } },
    { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', photos: SIX }, ...Object.fromEntries(NOMBRES.map((n, k) => [9301 + k, { description: `Gel portées une fois, ${n} photos, boîte d’origine.`, photos: PHOTOS_N(n, k + 1) }])) } },
    { id: 'coffre_111_9210', data: { title: 'Nike Air Max 90 blanc taille 42', desc: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: 79, photos: SIX } },
  ];
  // Phase 2 : l'extension a lu la marque sur la nouvelle annonce (compte 222) ; la jumelle porte un AUTRE identifiant.
  if (etat.phase >= 2 && etat.marqueId) l.push({ id: 'photo_marque_222', data: { type: 'photo_marques', payload: { version: 1, marques: { 9290: 'k' + etat.marqueId, 9291: 'k' + (etat.phase === 2 ? etat.marqueId : (etat.marqueId % 1000000) + 7) } } } });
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
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    if (process.env.DEBUG_RM && etat.phase === 2 && /photo_marque|harvest_222|harvest_%|harvest_\*/.test(u)) console.log('    GET ' + u.slice(u.indexOf('app_data'), u.indexOf('app_data') + 140));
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
    if (!(await pg.$('[data-tt-action-directe="main"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="main"]', { timeout: 6000 }).catch(() => {}); }
    await clic(pg, '[data-tt-action-directe="main"], [data-tt-action="main"]');
  } else if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    if (process.env.DEBUG_RM) { await pg.waitForTimeout(800); console.log('    menu ' + id + ' : ' + JSON.stringify(await pg.$$eval('button.n-rangee-corps', (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 30))))); }
    const r = pg.locator('button.n-rangee-corps:visible', { hasText: 'Republier à la main' }).last();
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

// ── Mesures en node : décoder un JPEG, lire la marque (LA règle, src/enAttente/filigraneCle.js), PSNR, qualité (DQT). ──
const jpeg = require(path.join(__dirname, '..', '..', 'node_modules', 'jpeg-js'));
const { pathToFileURL } = require('url');
const decoder = (b64) => jpeg.decode(Buffer.from(b64, 'base64'), { useTArray: true, formatAsRGBA: true });
const psnr = (a, b) => { if (a.width !== b.width || a.height !== b.height) return 0; let s = 0, n = 0; for (let i = 0; i < a.data.length; i += 4) for (let c = 0; c < 3; c++) { const d = a.data[i + c] - b.data[i + c]; s += d * d; n++; } const m = s / n; return m === 0 ? 99 : 10 * Math.log10(255 * 255 / m); };
// La 1re valeur de la table de quantification de luminance : libjpeg à 0,92 ⇒ 3 au plus ; à 0,84 ⇒ 5.
const dqt0 = (b64) => { const b = Buffer.from(b64, 'base64'); for (let i = 2; i < b.length - 5; i++) if (b[i] === 0xFF && b[i + 1] === 0xDB) return b[i + 5]; return null; };
const SCEN = (process.env.SCENARIOS || 'tel,tel-safari,ordi').split(',');
const CAPS = process.env.CAPTURES || '';
const capture = async (pg, nom) => { const f = path.join(SHOTS, `republier-choix-${nom}.png`); await pg.screenshot({ path: f }).catch(() => {}); if (CAPS) { try { fs.mkdirSync(CAPS, { recursive: true }); fs.copyFileSync(f, path.join(CAPS, `${process.env.ETIQUETTE || 'apres'}-${nom}.png`)); } catch (_) {} } };

// Ouvre « Republier » depuis Annonces, en comptant les touchers. Rend { taps, choix: bool, ouvert: 'choix' | 'main' | '' }.
async function atteindre(pg, id, tel) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector(`[data-eg-article="vinted#${id}"], [data-tt-ligne*="${id}"]`, { timeout: 40000 }).catch(() => {});
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(700);
  let taps = 0;
  const coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  if (!tel && await pg.$(coche)) {
    await pg.locator(coche).first().check({ force: true, timeout: 5000 }).catch(() => {}); taps++;
    await pg.waitForSelector('[data-tt-barre-sel]', { timeout: 8000 }).catch(() => {});
    if (await pg.$('[data-tt-action-directe="recreer"]:not([data-tt-action])')) { await clic(pg, '[data-tt-action-directe="recreer"]:not([data-tt-action])'); taps++; }
    else { await clic(pg, '[data-tt-action-bas]'); taps++; await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); await clic(pg, '[data-tt-action="recreer"]'); taps++; }
  } else {
    // Le téléphone : toucher la rangée ouvre la fiche de l'article ; « Republier » y est.
    await clic(pg, `[data-eg-article="vinted#${id}"] .n-ar-corps, [data-eg-article="vinted#${id}"]`); taps++;
    await pg.waitForSelector('[data-fiche-republier]', { timeout: 15000 }).catch(() => {});
    await clic(pg, '[data-fiche-republier]'); taps++;
  }
  const ouvert = await attendre(pg, () => (document.querySelector('[data-rch]') ? 'choix' : document.querySelector('[data-repub-main]') ? 'main' : null), 15000);
  const voies = await pg.$$eval('[data-rch] [data-rch-voie]', (l) => l.map((x) => x.getAttribute('data-rch-voie'))).catch(() => []);
  return { taps, ouvert: ouvert || '', voies };
}
// Les octets d'images de la page (blob: ou data:), en base64.
const octetsDe = (pg, sel) => pg.$$eval(sel, async (l) => Promise.all(l.map(async (im) => { try { const b = await (await fetch(im.currentSrc || im.src)).blob(); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let k = 0; k < a.length; k += 0x8000) s += String.fromCharCode.apply(null, a.subarray(k, k + 0x8000)); return btoa(s); } catch (_) { return null; } })));

(async () => {
  const { lireMarqueCle } = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'enAttente', 'filigraneCle.js')).href);
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const sc of SCEN) {
      const tel = sc !== 'ordi' && sc !== 'ordi-sombre', sombre = /sombre|safari/.test(sc), safari = sc === 'tel-safari';
      const vp = tel ? { width: 390, height: 844 } : { width: 1512, height: 950 };
      const T = `${vp.width}${sombre ? ' sombre' : ' clair'}${safari ? ' (toile sans filtre, comme Safari)' : ''}`;
      etat.phase = 1; etat.ecrites = new Map(); etat.marqueId = null; etat.posts = [];
      console.log('── ' + T);
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      // Le partage garde les OCTETS des fichiers (pour relire la marque et comparer à l'aperçu).
      await pg.addInitScript(() => { const s0 = navigator.share; if (!s0) return; navigator.share = async (o) => { window.__fichiers = window.__fichiers || []; for (const f of (o.files || [])) { const a = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let k = 0; k < a.length; k += 0x8000) s += String.fromCharCode.apply(null, a.subarray(k, k + 0x8000)); window.__fichiers.push({ nom: f.name, type: f.type, b64: btoa(s) }); } return s0(o); }; });
      // Safari (iPhone) n'a pas `ctx.filter` : la toile passe par le repli en pixels.
      if (safari) await pg.addInitScript(() => { try { Object.defineProperty(CanvasRenderingContext2D.prototype, 'filter', { get() { return undefined; }, set() {}, configurable: true }); } catch (_) {} });
      try {
        // R : l'entrée, en ≤ 2 touchers depuis Annonces, et les DEUX façons.
        const r = await atteindre(pg, 9210, tel);
        dit(r.ouvert === 'choix' && r.taps <= 2, `R1 ${T} « Republier » s’ouvre en ${r.taps} toucher(s) depuis Annonces sur LE choix`, r);
        dit(r.voies.join(',') === 'vrm,galerie', `R2 ${T} deux façons proposées : « VRM republie » · « Photos dans ma galerie »`, r.voies);
        if (r.ouvert !== 'choix') throw new Error('pas de choix : ' + r.ouvert);
        // A : l'aperçu de CHAQUE photo, rendu (la toile de l'enregistrement).
        const ap = await attendre(pg, () => { const l = [...document.querySelectorAll('[data-rch] [data-rch-apres]')]; return l.length === 6 && l.every((x) => x.getAttribute('data-rg-apercu') === 'rendu') ? l.map((x) => `${x.getAttribute('data-rg-apercu-w')}x${x.getAttribute('data-rg-apercu-h')}`) : null; }, 20000);
        dit(Array.isArray(ap) && ap.every((x) => x === '600x750'), `A1 ${T} les 6 photos, réglées, en aperçu rendu pleine taille (600 × 750)`, ap);
        await pg.waitForTimeout(500);
        await pg.$eval('[data-rch] [data-rch-grille]', (x) => x.scrollIntoView({ block: 'start' })).catch(() => {});
        await capture(pg, `${vp.width}-${sombre ? 'sombre' : 'clair'}${safari ? '-safari' : ''}-1-choix`);
        const apercus = await octetsDe(pg, '[data-rch] [data-rch-apres]');
        await clic(pg, '[data-rch] [data-rch-vue="avant"]'); await pg.waitForTimeout(400);
        const nAvant = await pg.$$eval('[data-rch] [data-rch-avant]', (l) => l.length);
        dit(nAvant === 6, `A2 ${T} « Avant » montre les 6 originaux`, nAvant);
        await clic(pg, '[data-rch] [data-rch-vue="apres"]');
        const pleins = await pg.$$eval('[data-rch] [data-n-variante="plein"], [data-rch] .vrm-b-primaire', (l) => l.filter((x) => x.getBoundingClientRect().height > 0).length);
        dit(pleins <= 1 && !(await deborde(pg)), `A3 ${T} au plus un plein, rien ne déborde`, { pleins });
        // G : « Photos dans ma galerie » ⇒ le parcours à la main, compte B, préparation, enregistrement.
        await clic(pg, '[data-rch] [data-rch-voie="galerie"]');
        const F = '[data-repub-main="9210"]';
        const okF = await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 15000, F);
        dit(!!okF, `G1 ${T} « Photos dans ma galerie » ouvre le parcours à la main de CETTE annonce`);
        if (!okF) throw new Error('feuille à la main absente');
        await pg.selectOption(`${F} [data-rgm-dest] select`, '222').catch(() => {});
        const fin = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? { etat: p.getAttribute('data-rgm-prep'), v: p.getAttribute('data-rgm-verifiees') } : null; }, 60000, F);
        dit(fin && fin.etat === 'pret' && fin.v === '6/6', `G2 ${T} 6/6 photos réglées, marquées, marque RELUE`, fin);
        await capture(pg, `${vp.width}-${sombre ? 'sombre' : 'clair'}${safari ? '-safari' : ''}-2-galerie`);
        if (tel) {
          await clic(pg, `${F} [data-main-telecharger]`);
          const enr = await attendre(pg, () => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']; return r && r.photosAt ? r : null; } catch (_) { return null; } }, 15000);
          const fichiers = await attendre(pg, () => (window.__fichiers && window.__fichiers.length >= 6 ? window.__fichiers : null), 8000) || [];
          dit(fichiers.length === 6 && fichiers.every((f) => f.type === 'image/jpeg'), `G3 ${T} le partage reçoit les 6 photos (JPEG), toutes`, fichiers.map((f) => f.nom));
          etat.marqueId = enr ? Number(enr.marqueId) : null;
          // M : chaque fichier ENREGISTRÉ porte la marque à clé de CETTE republication (relue ici, en node, sur les octets).
          const sorties = fichiers.map((f) => decoder(f.b64));
          const lus = sorties.map((im) => { const x = lireMarqueCle(im.data, im.width, im.height, CLE); return x && x.etat === 'lu' ? Number(x.id) : null; });
          dit(etat.marqueId > 0 && lus.length === 6 && lus.every((x) => x === etat.marqueId), `M1 ${T} les 6 fichiers de la galerie portent LA marque de cette republication (${etat.marqueId}), relue sur leurs octets`, lus);
          dit(enr && enr.dest === '222' && enr.marquees === true, `M2 ${T} le suivi retient la destination (compte B) et « marquées »`, enr && { dest: enr.dest, marquees: enr.marquees });
          // P : aperçu = sortie (mêmes pixels, à la marque invisible et au JPEG près), pleine taille, qualité ≥ 0,92, coins blancs.
          const ps = apercus.map((a, k) => (a && sorties[k] ? Math.round(psnr(decoder(a), sorties[k]) * 10) / 10 : 0));
          dit(ps.length === 6 && ps.every((x) => x >= 38), `P1 ${T} aperçu = photo enregistrée, photo par photo (PSNR ≥ 38 dB)`, ps);
          dit(sorties.every((im) => im.width === 600 && im.height === 750), `P2 ${T} pleine résolution gardée (600 × 750)`, sorties.map((im) => im.width + 'x' + im.height));
          const q = fichiers.map((f) => dqt0(f.b64));
          dit(q.every((x) => x != null && x <= 3), `P3 ${T} un encodage JPEG à 0,92 au moins (table de quantification)`, q);
          const coins = sorties.map((im) => { const px = (x, y) => { const i = (y * im.width + x) * 4; return Math.min(im.data[i], im.data[i + 1], im.data[i + 2]); }; return Math.min(px(2, 2), px(im.width - 3, 2), px(2, im.height - 3), px(im.width - 3, im.height - 3)); });
          dit(coins.every((x) => x >= 245), `P4 ${T} les coins découverts par la rotation sont BLANCS, jamais gris`, coins);
          // D : la suppression, sur SON clic, différée (pas d'extension).
          await clic(pg, `${F} [data-main-aller="supprimer"]`); await pg.waitForTimeout(300);
          await clic(pg, `${F} [data-rgm-supprimer]`);
          await attendre(pg, () => (/Oui, supprimer de Vinted/.test(document.body.innerText) ? 1 : null), 6000);
          await pg.locator('button', { hasText: 'Oui, supprimer de Vinted' }).last().click({ timeout: 5000 }).catch(() => {});
          await attendre(pg, () => (JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210'] || {}).supp ? 1 : null, 8000);
          const p0 = etat.posts.find((x) => x.geste === 'supprimer') || null;
          dit(!!p0 && p0.compte === '111' && p0.args && p0.args.id === '9210' && p0.confirme === true, `D1 ${T} UNE commande de suppression (compte A, l’ancienne), sur SON clic confirmé`, p0 && { compte: p0.compte, id: p0.args && p0.args.id });
          // Phase 2 : sur le compte B, DEUX annonces portent la même marque ⇒ rien n'est relié, et c'est dit.
          etat.phase = 2;
          await pg.evaluate(() => { try { sessionStorage.clear(); } catch (_) {} });
          const r2 = await atteindre(pg, 9210, tel);
          if (r2.ouvert === 'choix') await clic(pg, '[data-rch] [data-rch-voie="galerie"]');
          const doute = await attendre(pg, (f) => { const s = document.querySelector(f); if (!s) return null; const a = s.querySelector('[data-main-aller="fini"]'); if (a && s.getAttribute('data-main-etape') !== 'fini') a.click(); const d = s.querySelector('[data-rgm-doute-marque]'); return d ? { doute: d.getAttribute('data-rgm-doute-marque'), lie: !!s.querySelector('[data-rgm-par-marque]') } : null; }, 20000, F);
          dit(doute && doute.doute === 'deux' && !doute.lie, `L1 ${T} deux annonces au même code : RIEN n’est relié, et la feuille le dit`, doute);
          await capture(pg, `${vp.width}-${sombre ? 'sombre' : 'clair'}${safari ? '-safari' : ''}-3-doute`);
          // Phase 4 : l'ancienne est supprimée (le compte A relu sans elle), seule la nouvelle (compte B) porte la marque.
          etat.phase = 4;
          await pg.evaluate(() => { try { sessionStorage.clear(); } catch (_) {} });
          await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
          const lie = await attendre(pg, () => { const n = document.querySelector('[data-eg-article="vinted#9290"]'); const v = document.querySelector('[data-eg-article="vinted#9210"]'); const all = [...document.querySelectorAll('[data-eg-article]')].filter((x) => x.getAttribute('data-eg-numero') === '127'); return n && n.getAttribute('data-eg-numero') === '127' ? { nouvelle: '127', ancienne: !!v, sous127: all.length, jumelle: (document.querySelector('[data-eg-article="vinted#9291"]') || { getAttribute: () => null }).getAttribute('data-eg-numero') } : null; }, 30000);
          dit(lie && lie.nouvelle === '127' && !lie.ancienne && lie.sous127 === 1 && lie.jumelle !== '127', `L2 ${T} la nouvelle annonce du compte B reprend SEULE le N°127 (reconnue par sa marque), l’ancienne n’est plus en ligne, un seul article sous le N°`, lie);
          await capture(pg, `${vp.width}-${sombre ? 'sombre' : 'clair'}${safari ? '-safari' : ''}-4-relie`);
        }
        dit(!errs.length, `Z ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await capture(pg, `${vp.width}-${sc}-erreur`); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier : une entrée, deux façons, aperçu = photo enregistrée, marque relue, article relié');
  process.exit(ko ? 1 : 0);
})();
