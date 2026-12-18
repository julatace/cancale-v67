const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER À LA MAIN » SANS EXTENSION, LE PARCOURS ENTIER (1er déc. 2026, republier-main)
//  Julien : « même quand l'extension n'est pas connectée », « d'un compte à l'autre », « absolument parfait » ; puis
//  « filigrane OBLIGATOIRE » et « une application belle et pratique ».
//  La vraie app construite (dist/), données et photos INVENTÉES (dépôt public), AUCUNE extension (le pont est absent).
//  390 tactile (partage de fichiers simulé, vidéo de la préparation) et 1512, clair et sombre. Captures du parcours :
//  annonce → choix du compte → préparation (en cours, finie) → enregistrées → suppression (garde, confirmation, attente) →
//  suivi → la nouvelle annonce reconnue par SA marque (« Republiée »).
//    P1 la feuille s'ouvre depuis Annonces ; le compte de destination se choisit (le même par défaut) ;
//    P2 la préparation en direct : chaque miniature passe par réglage → filigrane → vérification ; finie : « vérifiée »
//       sur N/N, anneau plein, récapitulatif, durée ; la marque est RELUE (`relireMarque`), pas décorative ;
//    P3 l'ORDRE : à l'étape Supprimer, tant que les photos ne sont pas enregistrées, AUCUN bouton de suppression ;
//    P4 « Enregistrer les N photos » ouvre le partage avec N fichiers JPEG nommés ; le suivi retient photosAt, marqueId,
//       marquees, dest ;
//    P5 « Supprimer à la prochaine ouverture » (pas d'extension) ⇒ SA confirmation « sans retour » ; Oui ⇒ UNE commande
//       `supprimer` Vinted, compte d'origine, `confirme` ; l'écran dit « en attente de l'extension » ;
//    P6 la nouvelle annonce sur l'AUTRE compte porte la marque (lue par l'extension, `photo_marque_222`) ⇒ « Reconnue par
//       sa marque invisible » ; une marque d'un AUTRE identifiant ⇒ rien ;
//    P7 un seul plein visible par étape, rien ne déborde à 390, aucune erreur de page.
//  §6.1 : sur le code d'avant, P1 (compte), P2, P3, P5, P6 sont rouges (aucun `data-rgm-*`).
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
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [] };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase === 3 ? [VIEILLE, ...ANN_N] : etat.vieillePartie ? [ANN_N[1]] : [VIEILLE], pagination: { total_entries: etat.phase === 3 ? 5 : 1 } } } },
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
let compris = false;
const ouvrir = async (pg, id) => {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`;
  await pg.waitForSelector(`${g}, [data-eg-actions], [data-tt-ouvre="action"], [data-tt-ligne^="vinted#${id}"]`, { timeout: 30000 });
  await pg.waitForTimeout(500);
  // La copie gardée de l'écran s'affiche d'abord (« Dernière copie de cet écran… ») : on attend la lecture fraîche.
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(800);
  if (compris) for (let k = 0; k < 12; k++) {   // l'explication « Ton N° te suit » s'ouvre une fois, un peu après l'écran
    const c = pg.locator('button', { hasText: /^\s*Compris\s*$/ }).filter({ visible: true }).first();
    if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(700); break; }
    await pg.waitForTimeout(500);
  }
  const coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  // (14 déc.) Le tableau se dessine APRÈS la barre (« Choisir une action ») : on attend la rangée de CET article (ou ses gestes).
  await pg.waitForSelector(`${g}, ${coche}`, { timeout: 20000 }).catch(() => {});
  if (process.env.DEBUG_RM) await pg.evaluate(() => { window.__toasts = []; const o = new MutationObserver(() => { for (const x of document.querySelectorAll('[role=status], [role=alert], .vrm-toast')) { const t = x.textContent.trim(); if (t && !window.__toasts.includes(t)) window.__toasts.push(t.slice(0, 160)); } }); o.observe(document.body, { subtree: true, childList: true, characterData: true }); }).catch(() => {});
  if (process.env.DEBUG_RM) console.log('    ouvrir ' + id + ' : ' + JSON.stringify({ g: !!(await pg.$(g)), coche: !!(await pg.$(coche)), choix: !!(await pg.$('[data-choix-republier]')), ouvre: !!(await pg.$('[data-tt-ouvre="action"]')), lignes: await pg.$$eval('[data-tt-ligne]', (l) => l.map((x) => x.getAttribute('data-tt-ligne')).slice(0, 12)) }));
  if (!(await pg.$(g)) && await pg.$(coche)) {
    // Ordinateur (tableau de travail) : cocher la ligne, puis « Republier à la main » (action directe, ou « Plus d'actions »).
    await pg.locator(coche).first().check({ force: true, timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-tt-barre-sel]', { timeout: 8000 }).catch(() => {});
    // (14 déc., republier-main-cote) « Republier » ouvre le CHOIX ; « À la main » y mène.
    await pg.waitForSelector('[data-tt-action-directe="recreer"]', { timeout: 8000 }).catch(() => {});   // la barre de la sélection se monte
    if (!(await pg.$('[data-tt-action-directe="recreer"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); }
    // La barre de la sélection glisse en place : un toucher peut tomber à côté ⇒ on retouche une fois (jamais deux choix).
    for (let essai = 0; essai < 3 && !(await pg.$('[data-choix-republier]')); essai++) {
      await pg.waitForTimeout(essai ? 600 : 250);
      const t0 = Date.now();
      await clic(pg, '[data-tt-action-directe="recreer"], [data-tt-action="recreer"]');
      await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: process.env.DEBUG_RM ? 32000 : 4000 }).catch(() => {});
      if (process.env.DEBUG_RM) console.log(`    choix ${id} essai ${essai} : ${(await pg.$('[data-choix-republier]')) ? 'vu' : 'rien'} en ${Date.now() - t0} ms`);
    }
    await clic(pg, '[data-choix-republier-option="main"]');
  } else if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    // (14 déc.) Le toucher a pu tomber sur la rangée (la fiche s'ouvre) : on repart de la liste, une fois.
    if (!(await pg.waitForSelector('[data-ad-geste="action:recreer"]', { timeout: 4000 }).catch(() => null))) {
      await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector(g, { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000); await pg.waitForTimeout(1200);
      await decouvrirGestes(pg, g); await pg.$eval(g, (x) => x.click()).catch(() => {});
    }
    if (process.env.DEBUG_RM) { await pg.waitForTimeout(800); console.log('    menu ' + id + ' : ' + JSON.stringify(await pg.$$eval('button.n-rangee-corps', (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 30))))); }
    // (14 déc., republier-main-cote) « Republier » ouvre le CHOIX ; « À la main » y mène.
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

// (18 déc., republier-main-simple) L'écran simple : trois pas prouvés ([data-rgs] = 1 · 2 · 3 · 4). Ses photos enregistrées
// se ROUVRENT par la rangée « Photos enregistrées » (retouche, ordre, grille).
const clicPopupP = async (pg, sel) => { const [pop] = await Promise.all([pg.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), clic(pg, sel)]); if (pop) await pop.close().catch(() => {}); return pop; };
const pasSimple = (pg, F) => pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgs]`); return x ? Number(x.getAttribute('data-rgs')) : null; }, F);
const rouvrirPhotos = async (pg, F) => {
  if (await pg.$(`${F} [data-rgs-voir-photos="0"]`)) { await clic(pg, `${F} [data-rgs-voir-photos="0"]`); await pg.waitForTimeout(400); }
  return pg.evaluate((f) => { const s = document.querySelector(`${f} [data-main-section="photos"]`); return !!(s && !s.hidden && s.getBoundingClientRect().height > 0); }, F);
};
(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const tel = vp.width < 600, video = tel && !sombre ? path.join(SHOTS, 'video') : null;
      const cap = (x) => path.join(SHOTS, `republier-main-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      etat.phase = 1; etat.ecrites = new Map(); etat.marqueId = null; etat.posts = []; compris = false;
      console.log('── ' + T);
      const { ctx, pg, errs } = await contexte(b, vp, sombre, video);
      try {
        const F = await ouvrir(pg, 9210);
        dit(!!F, `P1 ${T} la feuille s’ouvre depuis Annonces`);
        if (!F) throw new Error('feuille absente');
        await pg.screenshot({ path: cap('1-annonce') });
        // P1 le compte de destination : le même par défaut, puis l'autre.
        const d0 = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgm-dest]`); return x ? { v: x.getAttribute('data-rgm-dest'), n: x.querySelectorAll('option').length } : null; }, F);
        dit(d0 && d0.v === '111' && d0.n === 2, `P1 ${T} « Republier sur » : le même compte par défaut, ses 2 comptes proposés`, d0);
        await pg.selectOption(`${F} [data-rgm-dest] select`, '222').catch(() => {});
        await pg.waitForTimeout(250);
        const d1 = await pg.evaluate((f) => (document.querySelector(`${f} [data-rgm-dest]`) || { getAttribute: () => null }).getAttribute('data-rgm-dest'), F);
        dit(d1 === '222', `P1 ${T} il choisit son autre compte (compte_deux)`, d1);
        // P2 la préparation en direct.
        const enCours = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); if (!p) return null; const e = [...p.querySelectorAll('[data-rgm-tuile]')].map((t) => t.getAttribute('data-rgm-tuile')); return e.some((x) => ['reglage', 'filigrane', 'verification'].includes(x)) ? e : null; }, 20000, F);
        dit(Array.isArray(enCours), `P2 ${T} les miniatures passent par réglage / filigrane / vérification`, enCours);
        await pg.screenshot({ path: cap('2-compte-preparation') });
        // (16 déc.) Toutes relues ⇒ la ligne dit seulement « Filigrane vérifié » (Republier.jsx, rg3.prep.verifie) ; le compte 6/6
        //    est jugé sur data-rgm-prep-n et data-rgm-verifiees.
        const fin = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? { etat: p.getAttribute('data-rgm-prep'), n: p.getAttribute('data-rgm-prep-n'), v: p.getAttribute('data-rgm-verifiees'), recap: (p.querySelector('[data-rgm-recap]') || {}).textContent || '', duree: (p.querySelector('[data-rgm-duree]') || { getAttribute: () => null }).getAttribute('data-rgm-duree'), tuiles: [...p.querySelectorAll('[data-rgm-tuile]')].map((t) => t.getAttribute('data-rgm-tuile')) } : null; }, 120000, F);
        dit(fin && fin.etat === 'pret' && fin.v === '6/6' && fin.tuiles.every((x) => x === 'verifie') && fin.n === '6/6' && (/6 photos prêtes · filigrane vérifié sur 6\/6 · N°127/.test(fin.recap) || /Filigrane vérifié$/.test(fin.recap.trim())) && fin.duree != null, `P2 ${T} finie : 6/6 vérifiées (marque RELUE), récapitulatif (toutes vérifiées : « Filigrane vérifié », rg3.prep.verifie ; sinon « 6 photos prêtes · … · N°127 »), durée réelle`, fin);
        const pleinPret = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rg-pied] [data-main-telecharger]`); return x ? { dis: x.disabled || x.getAttribute('aria-disabled') === 'true', bloque: x.getAttribute('data-rgm-bloque') } : null; }, F);
        dit(pleinPret && !pleinPret.dis && !pleinPret.bloque, `P2 ${T} vérifiées : « Enregistrer » est disponible (bloqué seulement sur un échec de relecture)`, pleinPret);
        await pg.waitForTimeout(900);   // les fondus finis (capture nette)
        await pg.screenshot({ path: cap('3-photos-pretes') });
        // P3 l'ORDRE : avant d'enregistrer, aucun geste de suppression. (18 déc.) L'écran simple n'a plus d'onglet « Supprimer »
        // à ouvrir d'avance : le pas 2 ne s'ouvre qu'une fois les photos PROUVÉES chez lui — tant qu'elles ne le sont pas, ni
        // « C'est fait », ni « Ouvrir sur Vinted » (l'ancienne), ni suppression ; le seul plein est « Enregistrer ».
        const g0 = await pg.evaluate((f) => ({ pas: Number((document.querySelector(`${f} [data-rgs]`) || { getAttribute: () => 0 }).getAttribute('data-rgs')), supp: !!document.querySelector(`${f} [data-rgm-supprimer]`), moi: !!document.querySelector(`${f} [data-rgm-moi]`), ancienne: !!document.querySelector(`${f} [data-rg-ouvrir-ancienne]`), enreg: !!document.querySelector(`${f} [data-rg-pied] [data-main-telecharger]`) }), F);
        // (14 déc., republier-main-cote) Les photos partent SEULES dans la galerie une fois prêtes : déjà enregistrées, la garde
        // n'a plus lieu d'être (l'ordre est tenu) ; pas encore, elle doit être là.
        // L'écran a pu montrer « enregistrées » une image avant que le suivi les écrive : on relit le suivi (≤ 3 s).
        const dejaEnr = !!(await attendre(pg, () => { try { return (JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210'] || {}).photosAt ? 1 : null; } catch (_) { return null; } }, g0.pas === 1 ? 300 : 3000));
        dit(dejaEnr ? g0.pas >= 2 : (g0.pas === 1 && g0.enreg && !g0.supp && !g0.moi && !g0.ancienne), `P3 ${T} avant d’enregistrer les photos : AUCUN geste de suppression, « Enregistrer » seul (ou déjà enregistrées seules ⇒ pas 2)`, { ...g0, dejaEnr });
        await pg.screenshot({ path: cap('4-garde-ordre') });
        // P4 enregistrer.
        await clic(pg, `${F} [data-main-telecharger]`);
        const enr = await attendre(pg, (f) => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']; return r && r.photosAt ? r : null; } catch (_) { return null; } }, 10000, F);
        const parts = await pg.evaluate(() => window.__partages);
        dit(enr && enr.marquees === true && Number(enr.marqueId) > 0 && enr.dest === '222' && (tel ? parts.length >= 1 && parts[0].noms.length === 6 && parts[0].types.every((t) => t === 'image/jpeg') : true), `P4 ${T} « Enregistrer les 6 photos » : ${tel ? 'partage de 6 JPEG, ' : ''}le suivi retient photosAt, la marque, le compte de destination`, { enr, parts });
        if (enr) etat.marqueId = Number(enr.marqueId);
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: cap('5-enregistrees') });
        // P5 la suppression : SON geste, sur Vinted. Retiré le 18 déc. (republier-main-simple, Julien : « fais des choses
        // simples ») : « Supprimer à la prochaine ouverture » par l'extension, sa confirmation « sans retour » et la commande
        // `supprimer` qu'elle déposait — l'écran simple ne propose plus de supprimer pour lui : le pas 2 OUVRE l'ancienne sur
        // Vinted (il la supprime lui-même, §3 « Supprimer une annonce Vinted automatiquement : refusé ») puis il dit « C'est fait ».
        // Ce que le contrôle gardait reste exigé : rien ne part chez Vinted sans lui, un seul plein, l'écran dit où il en est.
        const p2 = await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs="2"]`) ? 2 : null), 8000, F);
        const v = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rg-pied] [data-rg-ouvrir-ancienne]`); return x ? x.getAttribute('href') : null; }, F);
        dit(p2 === 2 && /\/items\/9210(\b|$)/.test(v || '') && !(await pg.$(`${F} [data-rgm-supprimer]`)), `P5 ${T} pas 2 : « Ouvrir sur Vinted » mène à l’ancienne (items/9210), aucune suppression par VRM`, { p2, v });
        dit((await pleinsVus(pg, F)).length === 1, `P7 ${T} un seul plein au pas 2 (supprimer)`, await pleinsVus(pg, F));
        await pg.waitForTimeout(500);
        await pg.screenshot({ path: cap('6-suppression') });
        await clicPopupP(pg, `${F} [data-rg-pied] [data-rg-ouvrir-ancienne]`);
        await pg.waitForTimeout(400);
        dit(etat.posts.length === 0 && (await pasSimple(pg, F)) === 2, `P5 ${T} « Ouvrir sur Vinted » : rien n’est parti chez Vinted, le pas 2 attend SON « C’est fait »`, { posts: etat.posts.length });
        await clic(pg, `${F} [data-rgm-moi]`);
        const p3 = await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs="3"]`) ? 3 : null), 8000, F);
        const sMoi = await attendre(pg, () => { try { return (JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210'] || {}).supp || null; } catch (_) { return null; } }, 5000);
        dit(p3 === 3 && etat.posts.length === 0 && sMoi && sMoi.voie === 'moi', `P5 ${T} SON « C’est fait » ⇒ pas 3, noté « par lui » dans le suivi, aucune commande`, { p3, posts: etat.posts.length, supp: sMoi });
        dit((await pleinsVus(pg, F)).length === 1, `P7 ${T} un seul plein au pas 3 (publier)`, await pleinsVus(pg, F));
        await pg.screenshot({ path: cap('7-publier') });
        // P6 phase 2 : la nouvelle annonce sur compte_deux porte la marque (lue par l'extension) ; la jumelle, un autre identifiant.
        etat.phase = 2;
        // L'ancienne est encore en ligne (la suppression attend l'extension) : la feuille se rouvre depuis Annonces.
        // Une NOUVELLE visite (la mémoire de session des lectures est vidée, comme à la prochaine ouverture de l'app).
        await pg.evaluate(() => { try { sessionStorage.clear(); } catch (_) {} });
        // (17 déc.) La nouvelle reconnue par sa marque, VRM l'explique UNE fois (« Ton N° te suit », src/reconnu/Explication.jsx,
        // feuille par-dessus l'écran) : comme lui, « Compris » d'abord — sinon le toucher sur la rangée tombe sur la feuille.
        compris = true;
        const F2 = await ouvrir(pg, 9210);
        dit(!!F2, `P6 ${T} la feuille se rouvre sur l’article (après « Compris » de l’explication)`);
        // (18 déc.) Reconnue par sa marque ⇒ le pas 4 « Retrouvée », sans aucune question ; le lien est celui du SUIVI (par: 'marque').
        // (le lien par marque est une LECTURE dérivée — `suivisAvecMarques`, rien n'est écrit — : il se lit sur l'écran)
        const lien = F2 ? await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs-retrouvee][data-rgm-par-marque]`); if (!x || document.querySelector(`${f} [data-rgs-question]`)) return null; return x.getAttribute('data-rgm-par-marque'); }, 20000, F2) : null;
        const s2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']);
        if (process.env.DEBUG_RM) console.log('    DBG ' + JSON.stringify(await pg.evaluate(() => window.__rmDebug || null)).slice(0, 600));
        dit(lien === '9290', `P6 ${T} la nouvelle annonce de compte_deux reconnue par SA marque (9290), jamais la jumelle (9291)`, { lien, s2: s2 && { marqueId: s2.marqueId, dest: s2.dest } });
        const deuxSous127 = await pg.evaluate(() => { const t = document.querySelector('[data-rg-fin]'); return t ? t.getAttribute('data-rg-fin') : null; });
        dit(deuxSous127 !== 'fait', `P6 ${T} l’ancienne encore en ligne : le N°127 attend (jamais deux annonces présentes sous un N°)`, deuxSous127);
        if (lien) await pg.screenshot({ path: cap('10-reconnue') });
        // P8 (17 déc., repris de republier-guide R3/R5, retiré) l'extension a supprimé l'ancienne : la lecture du dressing ne la
        // porte plus ⇒ relu SANS toucher (retour au premier plan) : « Supprimée », et le N°127 passe à la nouvelle (« C'est
        // republié »), noté dans « Ce que VRM a fait ».
        if (F2) {
          etat.vieillePartie = true;
          await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
          // (18 déc.) La ligne « Supprimée » de l'ancienne étape Supprimer est retirée avec elle (l'écran simple ne la rend plus) :
          // ce qu'elle prouvait — l'absence de l'ancienne relue SANS toucher — se juge sur ce qu'elle déclenche : le N° passe
          // (« Retrouvée · N°127 », data-rg-fin = fait), puis l'écran se ferme seul.
          const finR = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rg-fin]`); return x && x.getAttribute('data-rg-fin') === 'fait' ? (x.textContent.trim() || 'fait') : null; }, 30000, F2);
          dit(!!finR && /N°\s*127/.test(finR), `P8 ${T} l’ancienne n’est plus lue, relu sans toucher : « Retrouvée · N°127 », le N° a passé à la nouvelle (9290)`, finR || await pg.evaluate(() => { const x = document.querySelector('[data-rg-fin]'); return x ? x.getAttribute('data-rg-fin') : null; }));
          if (finR) await pg.screenshot({ path: cap('11-retrouvee') });
          const ferme = await attendre(pg, (f) => (document.querySelector(f) ? null : 1), 8000, F2);
          dit(ferme === 1, `P8 ${T} retrouvée pendant qu’il regarde : l’écran se ferme seul`, ferme);
          const lireNum = () => { try { const v = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return { n9290: v['9290'] && v['9290'].numero, n9291: v['9291'] && v['9291'].numero, n9210: v['9210'] && v['9210'].numero }; } catch (_) { return null; } };
          const num = (await attendre(pg, `(${lireNum.toString()})()?.n9290 ? (${lireNum.toString()})() : null`, 15000)) || await pg.evaluate(lireNum);
          dit(num && String(num.n9290) === '127' && String(num.n9291 || '') !== '127', `P8 ${T} le N°127 est sur 9290, jamais sur la jumelle`, num);
          etat.vieillePartie = false;
        }
        dit(!(await deborde(pg)), `P7 ${T} rien ne déborde`);
        dit(!errs.length, `P7 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); if (video) { const f = fs.readdirSync(video).filter((x) => x.endsWith('.webm')).map((x) => path.join(video, x)); if (f.length) console.log('    vidéo : ' + f[f.length - 1]); } }
      // ── Q (1er déc., « il peut y avoir plus de 6 photos ») : 1, 6, 14 et 20 photos, un contexte NEUF (clair seulement) ──
      if (!sombre) {
        etat.phase = 3; etat.ecrites = new Map(); etat.posts = [];
        const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
        // ── Q : 1, 6, 14 et 20 photos (le maximum de Vinted) — 390 clair et 1512 clair ──
          for (const [k, n] of NOMBRES.entries()) {
            const id = 9301 + k; await pg.evaluate(() => { window.__partages = []; });
            const FQ = await ouvrir(pg, id);
            const dlQ = !tel && n === 20 ? pg.waitForEvent('download', { timeout: 260000 }).catch(() => null) : null;
            if (!FQ) { if (process.env.DEBUG_RM) console.log('    toasts : ' + JSON.stringify(await pg.evaluate(() => window.__toasts || []))); dit(false, `Q ${T} ${n} photo(s) : la feuille s’ouvre`, errs.slice(-2)); await pg.screenshot({ path: cap(`q-${n}-erreur`) }).catch(() => {}); continue; }
            const finQ = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? { etat: p.getAttribute('data-rgm-prep'), v: p.getAttribute('data-rgm-verifiees'), compte: (p.querySelector('.rgm-prep-compte') || {}).textContent, tuiles: p.querySelectorAll('[data-rgm-tuile]').length } : null; }, 240000, FQ);
            dit(finQ && finQ.etat === 'pret' && finQ.v === `${n}/${n}` && finQ.tuiles === n && (finQ.compte === `${n}/${n} photo${n > 1 ? 's' : ''}` || finQ.compte === (n > 1 ? `${n} photos prêtes` : '1 photo prête') || finQ.compte === (n > 1 ? `${n} photos · filigrane vérifié` : '1 photo · filigrane vérifié') || finQ.compte === (n > 1 ? `${n} photos dans ta galerie` : '1 photo dans ta galerie')), `Q ${T} ${n} photo(s) : toutes réglées, marquées et VÉRIFIÉES (« ${n} photo${n > 1 ? 's' : ''} prête${n > 1 ? 's' : ''} », 16 déc. : la tête dit l’état d’envoi)`, finQ);
            await rouvrirPhotos(pg, FQ);   // (18 déc.) enregistrées seules (pas 2) : la rangée « Photos enregistrées » rouvre la grille
            const geom = await pg.evaluate((f) => { const g = document.querySelector(`${f} .rgm-prep-grille`); const fe = document.querySelector(f); const r = g && g.getBoundingClientRect(); const tu = [...g.querySelectorAll('.rgm-tuile')].map((t) => t.getBoundingClientRect()); return { dehors: tu.filter((t) => t.right > r.right + 0.5 || t.left < r.left - 0.5).length, larg: Math.round(Math.min(...tu.map((t) => t.width))), deb: document.documentElement.scrollWidth > innerWidth + 1, feuille: fe ? fe.scrollWidth > fe.clientWidth + 1 : null }; }, FQ);
            dit(geom && !geom.dehors && !geom.deb && geom.larg >= 80, `Q ${T} ${n} photo(s) : la grille s’adapte, rien ne déborde (miniatures ≥ 80 px)`, geom);
            await pg.waitForTimeout(700);
            await pg.screenshot({ path: cap(`q-${n}-photos`), fullPage: false });
            if (tel) {
              // (14 déc., « pas que de 1 à 10 ») TOUTES en UN partage : envoyées seules une fois la pose jouée, sinon un toucher.
              let parts = await attendre(pg, () => ((window.__partages || []).length ? window.__partages : null), 3000);
              const lib = await pg.evaluate((f) => (document.querySelector(`${f} [data-main-telecharger]`) || {}).textContent || '', FQ);
              if (!parts || !parts.length) { await clic(pg, `${FQ} [data-main-telecharger]`); await pg.waitForTimeout(600); parts = await pg.evaluate(() => window.__partages); }
              const noms = parts.flatMap((p) => p.noms);
              const attendus = Array.from({ length: n }, (_, i) => `VRM-${131 + k}-${String(i + 1).padStart(2, '0')}.jpg`);
              const s2 = await attendre(pg, (i) => { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')[i]; return r && r.photosAt ? r : null; }, 5000, String(id));
              const lots = await pg.$eval(FQ, (x) => / à 10\b/.test(x.innerText)).catch(() => true);
              dit(JSON.stringify(noms) === JSON.stringify(attendus) && parts.length === 1 && !!s2 && !lots, `Q ${T} ${n} photo(s) : UN partage de TOUTES, dans l’ordre (couverture en 1re), puis « enregistrées » (jamais « 1 à 10 »)`, { parts: parts.map((p) => p.noms.length), premier: noms[0], dernier: noms[noms.length - 1], ok: !!s2, lib });
              await pg.screenshot({ path: cap(`q-${n}-photos-galerie`) });
            } else if (n === 20) {
              // L'ordinateur : le zip part SEUL une fois la pose jouée (`dlQ`, attendu dès l'ouverture), sinon au toucher.
              let dl = await dlQ;
              if (!dl) { [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }).catch(() => null), clic(pg, `${FQ} [data-main-telecharger]`)]); }
              const nom = dl ? dl.suggestedFilename() : '';
              dit(/^VRM-134-photos\.zip$/.test(nom), `Q ${T} 20 photos à l’ordinateur : UN zip`, nom);
            }
            await clic(pg, `${FQ} button[aria-label="Fermer"]`); await pg.waitForTimeout(300);
          }

        } catch (e) { dit(false, `Q ${T} les photos se jouent`, e.message); }
        finally { await ctx.close(); }
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier à la main sans extension : parcours vert');
  process.exit(ko ? 1 : 0);
})();
