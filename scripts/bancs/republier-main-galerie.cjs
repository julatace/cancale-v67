// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER À LA MAIN » : LES PHOTOS DANS LA GALERIE D'UN iPHONE, ET LE SUIVI (16 déc. 2026, republier-galerie)
//  Julien : « La republication à la main ne marche pas, ça n'envoie pas les photos dans la galerie […] le suivi de la
//  publication n'est pas top. »
//  WebKit (le moteur de Safari, `NAVIGATEUR=webkit` par défaut ici), 390 tactile, clair et sombre ; la vraie app construite
//  (`BANC_DIST`, sinon dist/), données et photos INVENTÉES (dépôt public), AUCUNE extension. Le partage se comporte comme
//  sur iOS (voir `contexte`) : permis seulement dans un geste qui vient d'avoir lieu, refusé au-delà de `__iosMax` fichiers,
//  et SANS « Enregistrer N images » quand un titre ou un texte accompagne les images.
//    G1 un toucher : les photos prêtes d'avance, l'écran DIT qu'un toucher les met dans Photos ; ce toucher ouvre le
//       partage de TOUTES (6 JPEG, dans l'ordre) que la feuille d'iOS peut enregistrer (aucun titre, aucun texte) ;
//       chaque miniature dit ensuite « Dans ta galerie » ; le suivi retient photosAt ;
//    G2 le téléphone refuse 6 d'un coup (`__iosMax` = 4) : VRM coupe en lots plus petits, le DIT, et chaque toucher
//       suivant enregistre la suite — les 6 arrivent, dans l'ordre, sans doublon, en 4 touchers au plus ;
//    G3 une photo dont le filigrane ne se relit pas : l'écran dit LAQUELLE, propose « Enregistrer sans elle » et
//       « Réessayer » ; le plein n'est jamais éteint sans issue ; un toucher enregistre les 5 vérifiées ;
//    G4 le suivi de la publication : photos (fait, N dans la galerie) → ancienne → créer → nouvelle annonce « en attente
//       de lecture », dit honnêtement (jamais « publiée » sans preuve) ;
//    G5 un seul plein visible, rien ne déborde à 390, aucune erreur de page ;
//    G6 (18 déc., revue d'accompagnement) le téléphone refuse TOUT partage, même une photo : l'écran le dit en 8 mots au plus
//       ET nomme son geste (télécharger) ; le PLEIN devient « Télécharger plutôt » (44 px, jamais « 1 à 1 » refusé encore, un seul
//       bouton) ; un toucher range les photos (photosAt).
//  §6.1 : sur origin/main (avant), G1 (titre ⇒ pas enregistrable, pas d'état « galerie »), G2 (bloqué sur 6), G3 (plein
//  éteint) et G4 (aucun suivi) sont rouges.
// ════════════════════════════════════════════════════════════════════════════
process.env.NAVIGATEUR = process.env.NAVIGATEUR || 'webkit';
require('../_source-app.cjs').brancher();
require('./_porte-banc.cjs');
const { decouvrirGestes } = require('./_gestes-rangee.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, estWebkit } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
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
  const ctx = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block', locale: 'fr-FR', viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { hasTouch: true, ...(estWebkit ? {} : { isMobile: true }) } : {}), ...(video ? { recordVideo: { dir: video, size: { width: 390, height: 844 } } } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  if (process.env.DEBUG_RM) pg.on('console', (m) => { if (m.type() === 'error') console.log('    console : ' + m.text().slice(0, 300)); });
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); } catch (_) {} }, sombre);
  // LE PARTAGE COMME iOS (Safari / l'app de l'écran d'accueil), tel qu'il se comporte :
  //  · `navigator.share` n'est permis que DANS un geste : l'activation vit ~1 s après un toucher VRAI (isTrusted) et le partage
  //    la CONSOMME ; hors geste (après une préparation, un minuteur) ⇒ NotAllowedError. `navigator.userActivation` dit la même chose.
  //  · trop de fichiers d'un coup ⇒ refus (NotAllowedError aussi : iOS ne dit pas pourquoi) — `IOS_MAX` par scénario ;
  //    `canShare` répond oui quand même (iOS ne compte pas).
  //  · un partage qui porte un titre ou un texte avec les images : la feuille d'iOS n'offre PAS « Enregistrer N images »
  //    (les éléments ne sont plus tous des images) ⇒ rien n'arrive dans Photos ; noté `enregistrable: false`.
  await pg.addInitScript((tel) => {
    window.__partages = []; window.__refus = []; window.__geste = -1e9; window.__iosMax = 99;
    if (!tel) { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} return; }
    for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, (e) => { if (e.isTrusted) window.__geste = performance.now(); }, true);
    const actif = () => performance.now() - window.__geste < 1000;
    try { Object.defineProperty(navigator, 'userActivation', { configurable: true, get: () => ({ isActive: actif(), hasBeenActive: true }) }); } catch (_) {}
    navigator.canShare = (o) => !!(o && Array.isArray(o.files) && o.files.length && o.files.every((f) => /^image\//.test(f.type)));
    navigator.share = (o) => {
      const files = (o && o.files) || [];
      if (!actif()) { window.__refus.push({ raison: 'geste', n: files.length }); return Promise.reject(new DOMException('The request is not allowed by the user agent.', 'NotAllowedError')); }
      window.__geste = -1e9;   // consommée
      if (files.length > window.__iosMax) { window.__refus.push({ raison: 'trop', n: files.length }); return Promise.reject(new DOMException('The request is not allowed by the user agent.', 'NotAllowedError')); }
      window.__partages.push({ noms: files.map((f) => f.name), types: files.map((f) => f.type), n: files.length, enregistrable: !(o.title || o.text || o.url), titre: o.title || '' });
      return Promise.resolve();
    };
    // Une relecture de filigrane RATÉE, sur demande (`__rateesVerif` : les numéros d'appel 'verifier' qui rendent « rien lu ») :
    // la photo est alors signalée, comme sur un vrai téléphone où la marque ne se relit pas.
    window.__nVerif = 0; window.__rateesVerif = null;
    const W0 = window.Worker;
    if (typeof W0 === 'function') window.Worker = class extends W0 {
      postMessage(m, t) {
        if (m && m.op === 'verifier') { window.__nVerif++; if (window.__rateesVerif && window.__rateesVerif.includes(window.__nVerif)) { setTimeout(() => { if (this.onmessage) this.onmessage({ data: { n: m.n, ok: true, lu: null } }); }, 5); return; } }
        return super.postMessage(m, t);
      }
    };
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

const etatPrep = (pg, F) => pg.evaluate((f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p ? { etat: p.getAttribute('data-rgm-prep'), v: p.getAttribute('data-rgm-verifiees'), tuiles: [...p.querySelectorAll('[data-rgm-tuile]')].map((t) => t.getAttribute('data-rgm-tuile')) } : null; }, F);
const plein = (pg, F) => pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rg-pied] [data-main-telecharger]`); return x ? { dis: !!(x.disabled || x.getAttribute('aria-disabled') === 'true'), txt: x.textContent.trim(), lot: x.getAttribute('data-rgm-lot') } : null; }, F);
const galerie = (pg, F) => pg.evaluate((f) => { const x = [...document.querySelectorAll(`${f} [data-rgm-galerie]`)].filter((e) => e.getBoundingClientRect().height > 0); return x.map((e) => ({ k: e.getAttribute('data-rgm-galerie'), t: e.textContent.trim() })); }, F);
const suivi = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210'] || null; } catch (_) { return null; } });
const toucher = async (pg, F) => { const l = pg.locator(`${F} [data-rg-pied] [data-main-telecharger]`).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }); await pg.waitForTimeout(700); };

(async () => {
  const b = await lancer(pw, { executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const vp = { width: 390, height: 844 };
  const SC = (process.env.SCENARIOS || 'g1,g2,g3,g6').split(',');
  try {
    for (const sombre of (process.env.THEMES || 'clair,sombre').split(',').map((x) => x === 'sombre')) for (const sc of SC) {
      const T = `${sc} 390 ${sombre ? 'sombre' : 'clair'}`;
      const cap = (x) => path.join(SHOTS, `republier-galerie-390-${sombre ? 'sombre' : 'clair'}-${sc}-${x}.png`);
      etat.phase = 1; etat.ecrites = new Map(); etat.marqueId = null; etat.posts = [];
      console.log('── ' + T + (estWebkit ? ' (WebKit)' : ' (Chromium)'));
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      if (sc === 'g2') await pg.addInitScript(() => { window.__iosMax = 4; });
      if (sc === 'g6') await pg.addInitScript(() => { window.__iosMax = 0; });   // tout partage refusé, même une seule photo
      if (sc === 'g3') await pg.addInitScript(() => { window.__rateesVerif = [3, 4]; });   // le 3e appel et sa reprise ratés : UNE photo (laquelle dépend de l'ordre des relectures, lu ci-dessous)
      try {
        const F = await ouvrir(pg, 9210);
        if (!F) throw new Error('feuille absente');
        const fin = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? 1 : null; }, 120000, F);
        dit(!!fin, `${T} la préparation finit`, await etatPrep(pg, F));
        await pg.waitForTimeout(2600);   // la pose du filigrane jouée, l'envoi « tout seul » tenté (hors geste ⇒ refusé, comme iOS)
        const avant = { prep: await etatPrep(pg, F), plein: await plein(pg, F), gal: await galerie(pg, F), refus: await pg.evaluate(() => window.__refus.slice()), parts: await pg.evaluate(() => window.__partages.length) };
        if (sc === 'g1') {
          dit(avant.parts === 0 && avant.plein && !avant.plein.dis && avant.gal.some((g) => /toucher|pret/.test(g.k) && g.t.length > 8), `G1 ${T} prêtes d'avance : l'écran DIT le toucher qui les met dans Photos (aucun second toucher caché)`, avant);
          // R1 (16 déc., revue) une ligne « Filigrane vérifié » sous la grille, aucune étiquette sur une photo vérifiée, le sceau de la pose effacé.
          const r1 = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-rgm-prep]`); if (!g) return null;
            const ok = [...g.querySelectorAll('.rgm-tuile[data-rgm-tuile="verifie"]')];
            return { verifiees: ok.length, etiquettes: ok.filter((t) => t.querySelector('.rgm-tuile-etat')).length,
              sceauxVus: [...g.querySelectorAll('.rgm-sceau')].filter((x) => Number(getComputedStyle(x).opacity) > 0.05).length,
              recap: (g.querySelector('[data-rgm-recap]') || {}).textContent || '' }; }, F);
          dit(r1 && r1.verifiees === 6 && r1.etiquettes === 0 && r1.sceauxVus === 0 && /filigrane/i.test(r1.recap), `R1 ${T} 6 photos vérifiées : aucune étiquette par photo, le sceau effacé, « filigrane vérifié » dit une fois`, r1);
          await pg.screenshot({ path: cap('1-pretes') });
          await toucher(pg, F);
          const parts = await pg.evaluate(() => window.__partages.slice());
          const p0 = parts[0] || {};
          dit(parts.length === 1 && p0.n === 6 && JSON.stringify(p0.noms) === JSON.stringify(Array.from({ length: 6 }, (_, i) => `VRM-127-0${i + 1}.jpg`)) && p0.types.every((t) => t === 'image/jpeg'), `G1 ${T} UN toucher ⇒ UN partage des 6 JPEG, dans l'ordre`, parts);
          dit(p0.enregistrable === true, `G1 ${T} la feuille d'iOS peut « Enregistrer 6 images » (ni titre ni texte avec les images)`, { titre: p0.titre });
          const s1 = await attendre(pg, () => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']; return r && r.photosAt ? r : null; } catch (_) { return null; } }, 5000);
          dit(!!s1 && s1.marquees === true, `G1 ${T} le suivi retient « photos enregistrées », marquées`, s1 && { photosAt: !!s1.photosAt, marquees: s1.marquees });
          const tu = await pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rgm-tuile]`)].map((t) => t.getAttribute('data-rgm-tuile-galerie')), F);
          dit(tu.length === 6 && tu.every((x) => x === '1'), `G1 ${T} chaque miniature dit « Dans ta galerie »`, tu);
          await pg.waitForTimeout(400);
          await pg.screenshot({ path: cap('2-galerie') });
          // G4 le suivi. (18 déc., republier-main-simple) L'écran simple EST le suivi : trois rangées prouvées, toujours visibles
          // (plus d'étape « C'est republié » à ouvrir). Photos faites ; l'ancienne et la nouvelle dites honnêtement.
          const lireSuivi = () => pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgm-suivi]`); if (!x || x.getBoundingClientRect().height === 0) return null; return [...x.querySelectorAll('[data-rgm-suivi-pas]')].map((p) => ({ k: p.getAttribute('data-rgm-suivi-pas'), e: p.getAttribute('data-rgm-suivi-etat'), ici: p.getAttribute('data-rgm-suivi-ici') === '1', icone: (p.querySelector('[data-rgm-suivi-icone]') || { getAttribute: () => null }).getAttribute('data-rgm-suivi-icone'), t: p.textContent.trim() })); }, F);
          const sv = await lireSuivi();
          const pas = (k) => (sv || []).find((x) => x.k === k) || {};
          // « (6) » : le compte n'est plus écrit sur la rangée (« Photos enregistrées », une phrase) — la rangée rouvre ses 6 photos,
          // chacune « Dans ta galerie » (jugé sur la grille rouverte, plus fort qu'un chiffre dans un texte).
          await clic(pg, `${F} [data-rgs-voir-photos="0"]`); await pg.waitForTimeout(400);
          const rouv = await pg.evaluate((f) => { const s = document.querySelector(`${f} [data-main-section="photos"]`); return s && !s.hidden ? [...s.querySelectorAll('[data-rgm-tuile]')].filter((t) => t.getBoundingClientRect().height > 0 && t.getAttribute('data-rgm-tuile-galerie') === '1').length : 0; }, F);
          await clic(pg, `${F} [data-rgs-voir-photos="1"]`); await pg.waitForTimeout(300);
          dit(!!sv && sv.length === 3 && pas('photos').e === 'fait' && rouv === 6 && ['ouvert', 'a-faire'].includes(pas('ancienne').e) && pas('nouvelle').e === 'a-faire', `G4 ${T} le suivi : photos faites (les 6 rouvertes, « dans ta galerie »), l’ancienne et la nouvelle dites honnêtement (à faire, jamais « publiée » sans preuve)`, { sv, rouv });
          dit((await pleinsVus(pg, F)).length <= 1, `G5 ${T} un seul plein au suivi`, await pleinsVus(pg, F));
          // R2 (16 déc., revue de « Étape 4 sur 4 · Fini » avec 3 cases ouvertes). Retiré le 18 déc. (republier-main-simple) : la
          // barre de traits et le titre « Étape N sur 4 » — elles DOUBLAIENT la liste (Julien : « fais des choses simples »).
          // L'intention reste exigée sur la liste elle-même : pleine dans l'ordre, sur preuve ; la rangée « ici » est la PREMIÈRE
          // non prouvée (l'ancienne, encore en ligne) ; fait = coche, ici = anneau, après = rond vide ; jamais « fait » sans preuve.
          dit(sv && sv.map((x) => x.icone).join(',') === 'coche,anneau,vide' && pas('ancienne').ici && !pas('photos').ici && !pas('nouvelle').ici && sv.filter((x) => x.e === 'fait').length === 1,
            `R2 ${T} la liste : photos ✓ (prouvées), l’ancienne « ici » (anneau), la nouvelle à venir (rond vide)`, sv);
          // R4 : le geste du pas en cours (l'ancienne annonce) l'ouvre sur Vinted — UN lien vers elle, au doigt.
          const r4 = await pg.evaluate((f) => { const l = [...document.querySelectorAll(`${f} [data-rg-ouvrir-ancienne]`)].filter((x) => x.getBoundingClientRect().height > 0); const r = l[0] && l[0].getBoundingClientRect(); return l.length ? { n: l.length, href: l[0].getAttribute('href'), h: Math.round(r.height) } : null; }, F);
          dit(r4 && r4.n === 1 && /^https:\/\/www\.vinted\.fr\/items\/\d+$/.test(r4.href) && r4.h >= 44, `R4 ${T} le pas en cours (l'ancienne annonce) s’ouvre sur Vinted d’un toucher`, r4);
          await pg.waitForTimeout(500);
          await pg.screenshot({ path: cap('3-suivi') });
          // Il a supprimé l'ancienne (SON « C'est fait »), il ouvre Vinted pour créer la nouvelle : « pas encore vue », dit UNE fois
          // (honnête : pas encore relue), jamais « publiée ».
          ctx.on('page', (p) => { p.close().catch(() => {}); });
          await clic(pg, `${F} [data-rgm-moi]`); await pg.waitForTimeout(500);
          await clic(pg, `${F} [data-main-ouvrir-vinted]`); await pg.waitForTimeout(600);
          const sv2 = Object.fromEntries(((await lireSuivi()) || []).map((x) => [x.k, x]));
          const pasEncore = await pg.evaluate((f) => ((document.querySelector(f) || { innerText: '' }).innerText.match(/pas encore (?:lue|vue)|aucune nouvelle annonce/gi) || []).length, F);
          dit(sv2.ancienne && sv2.ancienne.e === 'fait' && sv2.nouvelle && sv2.nouvelle.e === 'ouvert' && sv2.nouvelle.ici && pasEncore === 1 && !!(await pg.$(`${F} [data-rgs-pas-vue]`)) && !(await pg.$(`${F} [data-rg-fin="fait"]`)), `G4 ${T} Vinted ouvert : « Publie la nouvelle » en cours, « pas encore vue » dit une fois, jamais publiée sans preuve`, { sv2, pasEncore });
          await pg.screenshot({ path: cap('4-attente') });
        } else if (sc === 'g2') {
          let n = 0; const vus = [];
          for (; n < 6; n++) {
            const s0 = await suivi(pg); if (s0 && s0.photosAt) break;
            const p = await plein(pg, F); if (!p || p.dis) break;
            await toucher(pg, F);
            vus.push({ plein: p.txt, gal: (await galerie(pg, F)).map((g) => g.k + ':' + g.t).join(' | ') });
            if (n === 0) { await pg.waitForTimeout(300); await pg.screenshot({ path: cap('1-lots') }); }
          }
          const parts = await pg.evaluate(() => window.__partages.slice()); const refus = await pg.evaluate(() => window.__refus.filter((r) => r.raison === 'trop'));
          const noms = parts.flatMap((p) => p.noms);
          dit(JSON.stringify(noms) === JSON.stringify(Array.from({ length: 6 }, (_, i) => `VRM-127-0${i + 1}.jpg`)) && parts.every((p) => p.enregistrable && p.n <= 4), `G2 ${T} refusées à 6 : les 6 arrivent quand même, en lots acceptés, dans l'ordre, sans doublon`, { parts: parts.map((p) => p.n), refus: refus.map((r) => r.n), noms });
          dit(n <= 4 && refus.length >= 1, `G2 ${T} 4 touchers au plus`, { touchers: n, vus });
          dit(vus.length > 1 && /lots/.test(vus[0].gal), `G2 ${T} après le refus, l'écran DIT ce qui se passe et quoi toucher`, vus);
          const s2 = await suivi(pg);
          dit(!!(s2 && s2.photosAt), `G2 ${T} enregistrées (photosAt) une fois TOUTES passées`, s2 && { photosAt: !!s2.photosAt });
          await pg.screenshot({ path: cap('2-fini') });
        } else if (sc === 'g6') {
          let n = 0;
          for (; n < 8 && !(await pg.$(`${F} [data-rgm-galerie="erreur"]`)); n++) { const p = await plein(pg, F); if (!p || p.dis) break; await toucher(pg, F); }
          await pg.waitForTimeout(300);
          const err = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgm-galerie="erreur"]`); const b = document.querySelector(`${f} [data-rgm-telecharger]`);
            const t = x ? x.textContent.trim() : ''; return { t, mots: t.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length, b: b && b.getBoundingClientRect().height > 0 ? Math.round(b.getBoundingClientRect().height) : 0 }; }, F);
          // Le geste est NOMMÉ dans la phrase : le mot de « Télécharger plutôt » (sa racine, dans la langue de l'écran) y figure.
          const racine = await pg.evaluate((f) => { const b = document.querySelector(`${f} [data-rgm-telecharger]`); return b ? b.textContent.trim().split(/\s+/)[0].slice(0, 7).toLowerCase() : ''; }, F);
          dit(!!err.t && err.mots <= 8 && !!racine && err.t.toLowerCase().includes(racine), `G6 ${T} partage refusé : l'écran le dit en ${err.mots} mots ET nomme le geste (« ${racine}… »)`, { err, racine, touchers: n });
          const pl6 = await pleinsVus(pg, F); const tl = await pg.$$eval(`${F} [data-rgm-telecharger]`, (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => ({ plein: !!x.closest('[data-rg-pied]'), t: x.textContent.trim() })));
          dit(err.b >= 44 && tl.length === 1 && tl[0].plein && pl6.length === 1, `G6 ${T} le plein DEVIENT « Télécharger plutôt » (${err.b} px), un seul bouton pour ce geste`, { err, tl, pl6 });
          await pg.screenshot({ path: cap('1-refuse') });
          await pg.locator(`${F} [data-rgm-telecharger]`).first().click({ timeout: 5000 }).catch(() => {});
          const s6 = await attendre(pg, () => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']; return r && r.photosAt ? r : null; } catch (_) { return null; } }, 8000);
          dit(!!(s6 && s6.photosAt), `G6 ${T} un toucher sur « Télécharger plutôt » range ses photos (photosAt)`, s6 && { photosAt: !!s6.photosAt });
        } else if (sc === 'g3') {
          const ko = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgm-recap-ko]`); const tt = document.querySelector(`${f} [data-rgm-prep] [data-rgm-titre]`); return x ? { titre: tt ? tt.textContent.trim() : '', refaire: !!x.querySelector('[data-rgm-refaire]'), laquelle: x.getAttribute('data-rgm-echecs-nums') } : null; }, F);
          const kE = avant.prep && Array.isArray(avant.prep.tuiles) ? avant.prep.tuiles.indexOf('echec') : -1, nE = kE + 1;
          dit(avant.prep && avant.prep.etat === 'probleme' && kE > -1 && avant.prep.tuiles.filter((x) => x === 'echec').length === 1, `G3 ${T} UNE photo signalée (filigrane pas relu) : la ${nE}e`, avant.prep);
          dit(!!ko && ko.laquelle === String(nE) && new RegExp(`\\b${nE}\\b`).test(ko.titre) && ko.refaire, `G3 ${T} l'écran dit LAQUELLE et propose « Réessayer »`, ko);
          dit(avant.plein && !avant.plein.dis && /sans/i.test(avant.plein.txt), `G3 ${T} le plein n'est pas éteint sans issue : « Enregistrer sans elle »`, avant.plein);
          const r3 = await pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rgm-tuile]`)].map((t) => (t.querySelector('.rgm-tuile-etat') ? t.getAttribute('data-rgm-tuile') : '')), F);
          dit(r3.filter(Boolean).length === 1 && r3[kE] === 'echec', `R3 ${T} seule la photo ratée porte une étiquette, sur elle`, r3);
          await pg.screenshot({ path: cap('1-echec') });
          if (avant.plein && !avant.plein.dis) await toucher(pg, F);
          const parts = await pg.evaluate(() => window.__partages.slice());
          dit(parts.length === 1 && parts[0].n === 5 && !parts[0].noms.includes(`VRM-127-0${nE}.jpg`) && parts[0].enregistrable, `G3 ${T} un toucher ⇒ les 5 vérifiées dans Photos (jamais la photo sans marque)`, parts);
          const s3 = await attendre(pg, () => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9210']; return r && r.photosAt ? r : null; } catch (_) { return null; } }, 5000);
          dit(!!(s3 && s3.marquees), `G3 ${T} le suivi retient les photos enregistrées, marquées`, s3 && { photosAt: !!s3.photosAt, marquees: s3.marquees });
          await pg.waitForTimeout(400);
          await pg.screenshot({ path: cap('2-sans') });
        }
        dit((await pleinsVus(pg, F)).length <= 1, `G5 ${T} un seul plein visible`, await pleinsVus(pg, F));
        dit(!(await deborde(pg)), `G5 ${T} rien ne déborde`);
        dit(!errs.length, `G5 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier à la main : galerie de l’iPhone et suivi verts');
  process.exit(ko ? 1 : 0);
})();
