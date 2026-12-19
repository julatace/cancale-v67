const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » : UN BOUTON, LE CHOIX, LA POSE DU FILIGRANE, LA GALERIE (14 déc. 2026, republier-main-cote)
//  Julien : « quand tu appuies sur publier, tu choisis avec l'extension ou à la main. Et après, bien sûr, ça te dit si
//  l'extension est connectée » ; « à chaque fois l'animation où le filigrane s'applique sur les nouvelles photos » ;
//  « une fois que les photos sont prêtes, ça va directement dans la galerie de l'utilisateur ».
//  La vraie app construite (dist/), données et photos INVENTÉES (l'infrastructure de republier-main-parcours.cjs), AUCUNE
//  extension. 390 tactile (partage simulé) et 1512, clair et sombre.
//    K1 « Republier » d'un article (feuille des gestes au téléphone, barre de sélection à l'ordinateur) ouvre LE CHOIX ;
//    K2 sans extension : « Automatique » ÉTEINT (ses deux voies, 15 déc.), la ligne courte et le geste à faire dits ; « À la main » permise ;
//    K3 toucher la voie éteinte ne lance rien (aucune commande, le choix reste) ;
//    K4 « À la main » ouvre la feuille guidée de CET article ;
//    K5 préparation finie : la pose du filigrane se joue sur chaque photo PRODUITE (data-rgm-revele, trait, sceau) ;
//    K6 sans un toucher de plus : ordinateur ⇒ le zip téléchargé ; téléphone ⇒ partagées, ou « un toucher » dit ;
//    K7 un seul plein par feuille, rien ne déborde, aucun gris bleuté interdit, aucune erreur de page.
//  Captures (SHOTS) : republier-choix-{390|1512}-{clair|sombre}-{1-choix,2-avant,3-pendant,4-apres,5-galerie}.png.
//  §6.1 : sur le code d'avant, K1 est rouge (aucun `data-choix-republier`).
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

const GRIS_INTERDITS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'];
const ouvrirChoix = async (pg, id) => {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`, coche = `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  await pg.waitForSelector(`${g}, ${coche}, [data-eg-actions]`, { timeout: 30000 });
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(800);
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

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const tel = vp.width < 600;
      const cap = (x) => path.join(SHOTS, `republier-choix-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      etat.phase = 1; etat.ecrites = new Map(); etat.marqueId = null; etat.posts = [];
      console.log('── ' + T);
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        const vu = await ouvrirChoix(pg, 9210);
        dit(vu, `K1 ${T} « Republier » ouvre le choix`);
        if (!vu) { await pg.screenshot({ path: cap('erreur') }); throw new Error('choix absent'); }
        await pg.waitForTimeout(500);
        const c = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); const o = (k) => f.querySelector(`[data-choix-republier-option="${k}"]`);
          // (18 déc., republier-choix) « Automatique » a TROIS voies (tout de suite, brouillon puis en ligne, laisser en brouillon) ; la raison est dite UNE fois, sous le groupe.
          const e = o('auto-enligne'), v = o('auto-vite'), h = o('auto-horsligne'), m = o('main'), r = f.querySelector('[data-choix-auto-raison]'); return { ext: e && v && h && [e, v, h].every((x) => x.getAttribute('data-choix-ok') === '0') ? '0' : '1', main: m && m.getAttribute('data-choix-ok'), pc: !!(r && r.querySelector('[data-agir-pc]')), geste: ((r && r.querySelector('.vrm-crp-geste')) || {}).textContent || '', texte: f.innerText.slice(0, 300) }; });
        dit(c.ext === '0' && c.pc && c.geste.length > 10 && c.main === '1', `K2 ${T} sans extension : « Avec l'extension » éteinte (ligne courte + geste), « À la main » permise`, c);
        await pg.screenshot({ path: cap('1-choix') });
        await clic(pg, '[data-choix-republier-option="auto-enligne"]'); await pg.waitForTimeout(400);
        dit(etat.posts.length === 0 && !!(await pg.$('[data-choix-republier]')) && !(await pg.$('[data-repub-main]')), `K3 ${T} la voie éteinte ne lance rien`, { posts: etat.posts.length });
        const dl = tel ? null : pg.waitForEvent('download', { timeout: 120000 }).catch(() => null);
        await clic(pg, '[data-choix-republier-option="main"]');
        const F = '[data-repub-main="9210"]';
        dit(!!(await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 10000, F)), `K4 ${T} « À la main » ouvre la feuille guidée de CET article`);
        // La préparation : « avant » (en cours), puis la pose (pendant), puis finie (après).
        await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && [...p.querySelectorAll('[data-rgm-tuile]')].some((t) => t.getAttribute('data-rgm-tuile') !== 'attente') ? 1 : null; }, 30000, F);
        await pg.screenshot({ path: cap('2-avant') });
        const t0 = Date.now();
        await pg.waitForFunction((f) => !!document.querySelector(`${f} [data-rgm-revele="1"]`), F, { timeout: 120000, polling: 'raf' }).catch(() => null);
        await pg.waitForTimeout(220);
        await pg.screenshot({ path: cap('3-pendant') });
        { const brutes = await pg.evaluate((f) => { const p = document.querySelector(f); return { attente: (window.__vrmClesEnAttente || []).slice(), brutes: p ? (p.innerText.match(/\b(?:rgm|rg2|choixRepub)\.[A-Za-z0-9_.]+/g) || []) : [] }; }, F);
          dit(!brutes.brutes.length, `K8 ${T} aucune clé brute à l'écran pendant la pose`, brutes); }
        const anim = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-rgm-revele="1"]`); if (!g) return null;
          const sc = [...g.querySelectorAll('.rgm-scan')], se = [...g.querySelectorAll('.rgm-sceau')], ap = [...g.querySelectorAll('[data-rgm-photo-produite]')];
          return { ms: Number(g.getAttribute('data-rgm-anim-ms')), scan: sc.length, sceau: se.length, produites: ap.filter((x) => /^blob:/.test(x.src)).length,
            animees: ap.filter((x) => getComputedStyle(x).animationName === 'rgm-decouvre').length, tuiles: g.querySelectorAll('[data-rgm-tuile="verifie"]').length }; }, F);
        dit(anim && anim.tuiles === 6 && anim.scan === 6 && anim.sceau === 6 && anim.produites === 6 && anim.animees === 6 && anim.ms >= 800 && anim.ms <= 1500,
          `K5 ${T} la pose du filigrane se joue sur les 6 photos PRODUITES (blob), ~${anim && anim.ms} ms`, anim);
        await pg.waitForTimeout(1500);
        await pg.screenshot({ path: cap('4-apres') });
        if (!tel) {
          const d = await dl; const nom = d ? d.suggestedFilename() : '';
          const msg = await attendre(pg, (f) => { const p = document.querySelector(f); return p && /téléchargées/.test(p.innerText) ? 1 : null; }, 8000, F);
          dit(/^VRM-127-photos\.zip$/.test(nom) && !!msg, `K6 ${T} ordinateur : le zip part SEUL (aucun toucher) et c'est dit`, { nom, msg });
        } else {
          const r = await attendre(pg, (f) => { const p = document.querySelector(f); const parts = window.__partages || []; const t = document.querySelector(`${f} [data-rgm-galerie="toucher"]`);
            return parts.length ? { voie: 'partage', n: parts[0].noms.length, dit: /\b6 photos\b[^\n]*galerie/.test(p.innerText) } : t ? { voie: 'toucher', dit: t.textContent } : null; }, 8000, F);
          dit(r && (r.voie === 'partage' ? r.n === 6 && r.dit : !!r.dit), `K6 ${T} téléphone : partagées seules dans la galerie, sinon « un toucher » dit`, r);
          if (r && r.voie === 'toucher') { await clic(pg, `${F} [data-main-telecharger]`); const p2 = await attendre(pg, () => ((window.__partages || []).length ? window.__partages[0].noms.length : null), 6000); dit(p2 === 6, `K6 ${T} le toucher « Enregistrer » partage les 6`, p2); }
        }
        await pg.waitForTimeout(500);
        await pg.screenshot({ path: cap('5-galerie') });
        const pleins = await pleinsVus(pg, F);
        dit(pleins.length <= 1, `K7 ${T} un seul plein dans la feuille`, pleins);
        dit(!(await deborde(pg)), `K7 ${T} rien ne déborde`);
        const gris = await pg.evaluate((G) => [...document.querySelectorAll('[data-repub-main] *, [data-choix-republier] *')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => getComputedStyle(x).backgroundColor).filter((c) => G.includes(c)), GRIS_INTERDITS);
        dit(!gris.length, `K7 ${T} aucun gris bleuté interdit (#2E3339, #22262B, #383E45)`, gris.slice(0, 3));
        dit(!errs.length, `K7 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier : un bouton, le choix, le filigrane, la galerie — vert');
  process.exit(ko ? 1 : 0);
})();
