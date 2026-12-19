const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « Republier à la main » : LA RETOUCHE ET LA GALERIE (14 déc. 2026, republier-main-cote, capture de Julien)
//  Julien (iPhone, sombre) : la vignette « Après » VIDE, deux « Pourquoi ? » empilés, « Enregistrer les photos 1 à 10 » ;
//  « on doit pouvoir faire et voir en temps réel », « le curseur doit bouger centimètre par centimètre, pas d'un coup »,
//  « le filigrane baisse la qualité ». La vraie app construite (dist/), données et photos INVENTÉES, AUCUNE extension.
//  Photos servies d'un AUTRE domaine, avec puis SANS en-tête CORS. 390 tactile et 1512, clair et sombre.
//    W1 le GRAND aperçu « Après » (l'éditeur plein écran depuis le 17 déc.) : ≥ 240 px de large, sa photo chargée et visible (avec et sans CORS) ;
//    W2 un seul « Pourquoi ? » à l'étape Photos, retouche ouverte ;
//    W3 temps réel : pendant le glisser, la valeur et l'aperçu suivent pas à pas (≥ 8 valeurs), la préparation ne se
//       relance PAS ; au relâché, le réglage s'écrit (la préparation repart) ; redresser au dixième de degré ;
//    W4 maintenir l'aperçu montre l'avant ;
//    W5 qualité : chaque JPEG produit a la résolution de l'original (600 × 750), jamais réduite ;
//    W6 14 photos au téléphone : « Enregistrer les 14 photos », UN partage de 14 (jamais « 1 à 10 »).
//  Captures (SHOTS) : republier-retouche-{390|1512}-{clair|sombre}-{1-retouche,2-glisse,3-avant,4-quatorze}.png.
//  §6.1 : sur le code d'avant, W1 (vignette de 72 px), W2 (deux « Pourquoi ? »), W3 et W6 sont rouges.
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
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [], cors: true };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase === 3 ? [VIEILLE, ...ANN_N] : [VIEILLE], pagination: { total_entries: etat.phase === 3 ? 5 : 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase === 1 ? [] : [NOUVELLE, JUMELLE], pagination: { total_entries: etat.phase === 1 ? 0 : 2 } } } },
    { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', photos: SIX }, ...Object.fromEntries(NOMBRES.map((n, k) => [9301 + k, { description: `Gel portées une fois, ${n} photos, boîte d’origine.`, photos: PHOTOS_N(n, k + 1) }])) } },
    { id: 'coffre_111_9210', data: { title: 'Nike Air Max 90 blanc taille 42', desc: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: 79, photos: SIX } },
  ];
  // Phase 2 : l'extension a lu la marque sur la nouvelle annonce (compte 222) ; la jumelle porte un AUTRE identifiant.
  if (etat.phase === 2 && etat.marqueId) l.push({ id: 'photo_marque_222', data: { type: 'photo_marques', payload: { version: 1, marques: { 9290: 'k' + etat.marqueId, 9291: 'k' + ((etat.marqueId % 1000000) + 7) } } } });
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
    if (m) return r.fulfill({ status: 200, contentType: 'image/png', headers: etat.cors ? { 'access-control-allow-origin': '*' } : {}, body: IMAGES[Number(m[1]) % 6] });
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', headers: etat.cors ? { 'access-control-allow-origin': '*' } : {}, body: IMAGES[0] });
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

const GRIS_INTERDITS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'];
const ouvrirChoix = async (pg, id) => {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`, coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  await pg.waitForSelector(`${g}, ${coche}, [data-eg-actions]`, { timeout: 30000 });
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(800);
  await pg.waitForSelector(`${g}, ${coche}`, { timeout: 20000 }).catch(() => {});   // la liste fraîche remplace la copie gardée
  if (process.env.DEBUG_RM) console.log('    ouvrir ' + id + ' : ' + JSON.stringify({ g: !!(await pg.$(g)), coche: !!(await pg.$(coche)), gestes: await pg.$$eval('[data-ad-gestes]', (l) => l.map((x) => x.getAttribute('data-ad-gestes'))), texte: (await pg.evaluate(() => document.body.innerText)).slice(0, 200) }));
  if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    await pg.waitForSelector('[data-ad-geste="action:recreer"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-ad-geste="action:recreer"]');
  } else if (await pg.$(coche)) {
    await pg.locator(coche).first().check({ force: true, timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-tt-barre-sel]', { timeout: 8000 }).catch(() => {});
    if (!(await pg.$('[data-tt-action-directe="recreer"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); }
    await clic(pg, '[data-tt-action-directe="recreer"], [data-tt-action="recreer"]');
  }
  return !!(await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 12000));
};


const PAS = [];   // ce que l'ouverture a vu, dit quand elle échoue
const ouvrirMain = async (pg, id) => {
  PAS.length = 0;
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`, coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  await pg.waitForSelector(`${g}, ${coche}`, { timeout: 30000 });
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(800);
  await pg.waitForSelector(`${g}, ${coche}`, { timeout: 20000 }).catch(() => {});   // la liste fraîche remplace la copie gardée
  PAS.push('rangee:' + (!!(await pg.$(g))) + '/' + (!!(await pg.$(coche))));
  if (await pg.$(g)) {
    PAS.push('glisse:' + (await decouvrirGestes(pg, g))); await clic(pg, g);
    // Le toucher a pu tomber sur la rangée (le glissement se referme) : on repart de la liste, une fois (comme le banc parcours).
    if (!(await pg.waitForSelector('[data-ad-geste="action:recreer"]', { timeout: 4000 }).catch(() => null))) {
      await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector(g, { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000); await pg.waitForTimeout(1200);
      await decouvrirGestes(pg, g); await pg.$eval(g, (x) => x.click()).catch(() => {});
      await pg.waitForSelector('[data-ad-geste="action:recreer"]', { timeout: 4000 }).catch(() => null);
    }
    await pg.waitForTimeout(300);
    if (process.env.DEBUG_RM) console.log('    menu ' + id + ' : ' + JSON.stringify(await pg.evaluate((g) => ({ ouvert: [...document.querySelectorAll('[data-ad-rangee]')].filter((x) => x.getAttribute('data-ad-ouvert') === '1').length, gestes: [...document.querySelectorAll('[data-ad-geste]')].map((x) => x.getAttribute('data-ad-geste') + (x.getBoundingClientRect().height ? '' : '(caché)')), url: location.href, feuilles: [...document.querySelectorAll('[role=dialog]')].map((x) => (x.getAttribute('aria-label') || x.textContent).slice(0, 40)) }), g)));
    // La fiche glisse encore en place : un toucher peut tomber à côté ⇒ on retouche (jamais deux choix).
    let vu = null;
    for (let essai = 0; essai < 3 && !vu && (await pg.$('[data-ad-geste="action:recreer"]')); essai++) {
      if (essai) await pg.waitForTimeout(600);
      await clic(pg, '[data-ad-geste="action:recreer"]');
      vu = await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 4000);
      PAS.push('recreer' + essai + ':' + (vu ? 'choix' : 'rien'));
    }
    PAS.push('menu:' + JSON.stringify(await pg.$$eval('[data-ad-geste]', (l) => l.map((x) => x.getAttribute('data-ad-geste')).slice(0, 4))));
    if (!vu) vu = await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 1000);
    if (vu) { await clic(pg, '[data-choix-republier-option="main"]'); PAS.push('main'); }
    else { const r = pg.locator('button.n-rangee-corps:visible', { hasText: 'Republier à la main' }).last(); await r.click({ timeout: 5000 }).catch(() => {}); }   // le code d'avant
  } else {
    await pg.locator(coche).first().check({ force: true, timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-tt-barre-sel]', { timeout: 8000 }).catch(() => {});
    if (await pg.waitForSelector('[data-tt-action-directe="recreer"]', { timeout: 8000 }).catch(() => null)) {
      for (let essai = 0; essai < 3 && !(await pg.$('[data-choix-republier]')); essai++) {   // la barre glisse encore : on retouche
        await pg.waitForTimeout(essai ? 600 : 250); await clic(pg, '[data-tt-action-directe="recreer"]');
        await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 4000);
      }
      if (await pg.$('[data-choix-republier]')) await clic(pg, '[data-choix-republier-option="main"]');
    }
    if (!(await pg.$(`[data-repub-main="${id}"]`))) {   // le code d'avant : « Republier à la main » direct
      if (!(await pg.$('[data-tt-action-directe="main"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="main"]', { timeout: 6000 }).catch(() => {}); }
      await clic(pg, '[data-tt-action-directe="main"], [data-tt-action="main"]');
    }
  }
  const F = `[data-repub-main="${id}"]`;
  return (await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 10000, F)) ? F : null;
};
const prepFinie = (pg, F, ms = 120000) => attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') === 'pret' ? 1 : null; }, ms, F);

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const VUES = [[390, true, true], [390, true, false], [390, false, true], [1512, false, true], [1512, true, true]];
    for (const [w, sombre, cors] of VUES) {
      const vp = w < 600 ? { width: 390, height: 844 } : { width: 1512, height: 950 };
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}${cors ? '' : ' sans-CORS'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(/ /g, '-'))) continue;
      const tel = vp.width < 600;
      const cap = (x) => path.join(SHOTS, `republier-retouche-${vp.width}-${sombre ? 'sombre' : 'clair'}${cors ? '' : '-sanscors'}-${x}.png`);
      etat.phase = 3; etat.ecrites = new Map(); etat.marqueId = null; etat.posts = []; etat.cors = cors;
      console.log('── ' + T);
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        const F = await ouvrirMain(pg, 9210);
        dit(!!F, `W0 ${T} la feuille « à la main » s'ouvre`);
        if (!F) { await pg.screenshot({ path: cap('erreur') }); throw new Error('feuille absente'); }
        await prepFinie(pg, F);
        await pg.waitForTimeout(1800);   // la pose, puis l'envoi seul
        // (18 déc., écran simple) envoyées seules ⇒ pas 2 : la rangée « Photos enregistrées » rouvre ses photos (retouche comprise)
        if (await pg.$(`${F} [data-rgs-voir-photos="0"]`)) { await clic(pg, `${F} [data-rgs-voir-photos="0"]`); await pg.waitForTimeout(400); }
        // W2 un seul « Pourquoi ? » à l'étape Photos (la carte photo à sa place).
        const pq = await pg.evaluate((f) => { const sec = document.querySelector(`${f} [data-main-section="photos"]`); if (!sec) return -1; const w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT); const vus = new Set(); let n;
          while ((n = w.nextNode())) { if (/Pourquoi/.test(n.nodeValue) && n.parentElement && n.parentElement.getBoundingClientRect().height > 0 && !n.parentElement.closest('[hidden], details:not([open]) > :not(summary)')) vus.add(n.parentElement); } return vus.size; }, F);
        dit(pq === 1, `W2 ${T} un seul « Pourquoi ? » à l'étape Photos`, pq);
        // (17 déc., republier-simple) la retouche vit dans l'éditeur plein écran : « Modifier » sur la carte photo.
        await pg.$eval(`${F} [data-rsp]`, (x) => x.scrollIntoView({ block: 'center' })).catch(() => {});
        await clic(pg, `${F} [data-rsp-modifier]`);
        await attendre(pg, () => (document.querySelector('[data-ed] [data-ed-photo]') ? 1 : null), 15000);
        await pg.waitForTimeout(600);
        const ap = await pg.evaluate(() => {
          const z = document.querySelector('[data-ed-cadre]'); if (!z) return null;
          const r = z.getBoundingClientRect(); const im = z.querySelector('[data-ed-photo]'); const ra = im ? im.getBoundingClientRect() : null;
          return { larg: Math.round(r.width), haut: Math.round(r.height), charge: !!(im && im.complete && im.naturalWidth > 0), largImg: ra ? Math.round(ra.width) : 0, visible: !!(im && getComputedStyle(im).opacity !== '0' && getComputedStyle(im).visibility !== 'hidden') };
        });
        dit(ap && ap.larg >= 240 && ap.largImg >= 240 && ap.charge && ap.visible, `W1 ${T} le GRAND aperçu « Après » montre la photo (≥ 240 px, chargée, visible)`, ap);
        await pg.screenshot({ path: cap('1-retouche') });
        // W3 le glisser : redresser (Recadrer), pas à pas, la souris tenue sur la règle.
        await clic(pg, '[data-ed-mode="recadrer"]'); await pg.waitForTimeout(250);
        const pas = await pg.$eval('[data-ed-curseur="rot"]', (x) => Number(x.step)).catch(() => null);
        const zone = await pg.$eval('[data-ed-regle="rot"]', (x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; }).catch(() => null);
        const vals = new Set(); const transf = new Set(); let prepPendant = 'pret';
        if (zone) {
          await pg.waitForTimeout(300);
          const x0 = zone.x + zone.w / 2;
          await pg.mouse.move(x0, zone.y); await pg.mouse.down();
          for (let k = 1; k <= 24; k++) {
            await pg.mouse.move(x0 + k * (zone.w / 2 - 18) / 24, zone.y);
            await pg.waitForTimeout(40);
            const v = await pg.evaluate((f) => ({ v: (document.querySelector('[data-ed-curseur="rot"]') || { getAttribute: () => '' }).getAttribute('aria-valuetext'), t: ((document.querySelector('[data-ed-photo]') || {}).style || {}).transform,
              p: (document.querySelector(`${f} [data-rgm-prep]`) || { getAttribute: () => 'absent' }).getAttribute('data-rgm-prep') }), F);
            vals.add(v.v); transf.add(v.t); if (v.p !== 'pret') prepPendant = v.p;
          }
          await pg.screenshot({ path: cap('2-glisse') });
          await pg.mouse.up();
        }
        const final = await pg.$eval('[data-ed-curseur="rot"]', (x) => x.getAttribute('aria-valuetext')).catch(() => '');
        // W4 maintenir la photo ⇒ l'origine ; relâcher ⇒ la retouche (aucune visionneuse).
        const zAp = await pg.$eval('[data-ed-cadre]', (x) => { const r = x.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).catch(() => null);
        let vue = null;
        if (zAp) { await pg.mouse.move(zAp.x, zAp.y); await pg.mouse.down(); await pg.waitForTimeout(250); vue = await pg.$eval('[data-ed-cadre]', (x) => x.getAttribute('data-ed-vue')).catch(() => null); await pg.screenshot({ path: cap('3-avant') }); await pg.mouse.up(); }
        await pg.waitForTimeout(150);
        const vue2 = await pg.$eval('[data-ed-cadre]', (x) => x.getAttribute('data-ed-vue')).catch(() => null);
        const visionneuse = await pg.evaluate(() => /^\s*1\/6\s*$/m.test(document.body.innerText) || !!document.querySelector('[data-visionneuse], .vrm-visionneuse, [data-photo-plein]'));
        dit(vue === 'avant' && vue2 === 'apres' && !visionneuse, `W4 ${T} maintenir l'aperçu montre l'avant, relâcher revient à l'après (sans ouvrir la visionneuse)`, { vue, vue2, visionneuse });
        // « OK » : le réglage s'écrit, la préparation repart (jamais pendant le glisser).
        await clic(pg, '[data-ed-ok]');
        const apresRelache = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'pret' ? p.getAttribute('data-rgm-prep') : null; }, 4000, F);
        dit(pas !== null && pas <= 0.1 && vals.size >= 8 && transf.size >= 8 && prepPendant === 'pret' && !!apresRelache && /^\+\d+(,\d)?°$/.test(final),
          `W3 ${T} temps réel : ${vals.size} valeurs pendant le glisser, l'aperçu suit, la préparation attend « OK », au dixième (« ${final} »)`, { pas, valeurs: vals.size, apercus: transf.size, prepPendant, apresRelache });
        // W5 la qualité : les JPEG produits, à la résolution de l'original.
        await prepFinie(pg, F);
        const dims = await pg.evaluate(async (f) => { const l = [...document.querySelectorAll(`${f} [data-rgm-photo-produite]`)].filter((x) => /^blob:/.test(x.src)); const out = [];
          for (const im of l) { try { const bl = await (await fetch(im.src)).blob(); const bm = await createImageBitmap(bl); out.push({ w: bm.width, h: bm.height, ko: Math.round(bl.size / 1024) }); } catch (e) { out.push({ err: String(e) }); } } return out; }, F);
        dit(dims.length === 6 && dims.every((d) => d.w === 600 && d.h === 750), `W5 ${T} qualité : 6 JPEG à la résolution d'origine (600 × 750)`, dims.map((d) => d.w ? `${d.w}×${d.h} ${d.ko} Ko` : d.err).join(' · '));
        dit(!(await deborde(pg)), `W7 ${T} rien ne déborde`);
        const gris = await pg.evaluate((G) => [...document.querySelectorAll('[data-repub-main] *')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => getComputedStyle(x).backgroundColor).filter((c) => G.includes(c)), GRIS_INTERDITS);
        dit(!gris.length, `W7 ${T} aucun gris bleuté interdit`, gris.slice(0, 3));
        let FQ = null;
        // W6 14 photos au téléphone : TOUTES en un partage.
        if (tel && cors) {
          await clic(pg, `${F} button[aria-label="Fermer"]`); await pg.waitForTimeout(400);
          await pg.evaluate(() => { window.__partages = []; });
          FQ = await ouvrirMain(pg, 9303);
          if (!FQ) { await pg.screenshot({ path: cap('w6-echec') }); dit(false, `W6 ${T} la feuille des 14 photos s'ouvre`, await pg.evaluate((pas) => ({ pas, choix: !!document.querySelector('[data-choix-republier]'), feuilles: [...document.querySelectorAll('[data-repub-main]')].map((x) => x.getAttribute('data-repub-main')), barre: !!document.querySelector('[data-tt-barre-sel]'), gestes: [...document.querySelectorAll('[data-ad-gestes]')].map((x) => x.getAttribute('data-ad-gestes')).slice(0, 20) }), PAS.slice())); }
          else {
            await prepFinie(pg, FQ, 240000);
            await pg.waitForTimeout(2200);
            const lib = await pg.$eval(`${FQ} [data-main-telecharger]`, (x) => x.textContent).catch(() => '');
            let parts = await pg.evaluate(() => window.__partages);
            if (!parts.length) { await clic(pg, `${FQ} [data-main-telecharger]`); await pg.waitForTimeout(800); parts = await pg.evaluate(() => window.__partages); }
            await pg.screenshot({ path: cap('4-quatorze') });
            const lots = await pg.$eval(FQ, (x) => / à 10\b/.test(x.innerText)).catch(() => true);
            dit(parts.length === 1 && parts[0].noms.length === 14 && !/ à 10\b/.test(lib) && !lots, `W6 ${T} 14 photos : UN partage de 14 (« ${lib.trim()} »)`, { parts: parts.map((p) => p.noms.length), lib });
          }
        }
        // W8 (après W6 : la feuille ouverte, celle des 14 au téléphone) le pied : rien ne se chevauche ni ne sort. (18 déc., écran
        // simple) Retiré : « Retour » et « Passer » (plus de navigation entre étapes) — le pied du pas 2 porte SON geste
        // (« Ouvrir sur Vinted ») ; le pied le plus chargé (une série au pas 3 : « Article suivant » + « Ouvrir Vinted ») est jugé
        // par republier-main-file (F13). Ses photos refermées, au pas où il est.
        if (await pg.$(`${FQ || F} [data-rgs-voir-photos="1"]`)) { await clic(pg, `${FQ || F} [data-rgs-voir-photos="1"]`); await pg.waitForTimeout(400); }
        await pg.waitForTimeout(500);
        const pied = await pg.evaluate((f) => { const p = document.querySelector(`${f} [data-rg-pied]`); if (!p) return null;
          const r = [...p.querySelectorAll('button, a')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => { const b = x.getBoundingClientRect(); return { g: Math.round(b.left), d: Math.round(b.right), t: (x.textContent || '').trim().slice(0, 24), lib: x.querySelector('.n-bouton-libelle') ? x.querySelector('.n-bouton-libelle').scrollWidth > x.querySelector('.n-bouton-libelle').clientWidth + 1 : false }; });
          const chev = r.some((a, i) => r.some((b, j) => j > i && a.d > b.g - 4 && b.d > a.g - 4)); return { r, chev, pr: Math.round(p.getBoundingClientRect().right) }; }, FQ || F);
        await pg.screenshot({ path: cap('5-pied') });
        dit(pied && pied.r.length >= 1 && !pied.chev && pied.r.every((x) => x.d <= pied.pr && !x.lib), `W8 ${T} le pied : rien ne se chevauche ni ne sort, aucun libellé coupé`, pied);
        dit(!errs.length, `W7 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier à la main : aperçu, temps réel, qualité, galerie — vert');
  process.exit(ko ? 1 : 0);
})();
