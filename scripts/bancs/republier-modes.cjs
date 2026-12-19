const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » : À LA MAIN, OU AUTOMATIQUE (EN LIGNE → BROUILLON · EN LIGNE → EN LIGNE) — 15 déc. 2026, republier-modes
//  Julien : « l'application demande si on veut mettre en brouillon et après on valide à la main, ou alors qu'elle fait tout ».
//  La vraie app construite (dist/), données INVENTÉES (l'infrastructure de republier-choix.cjs). « Connecté » = un ordinateur
//  allumé (ligne `presence_*`, extension 5.705.0) qui a le compte 111 dans son onglet. 390 tactile et 1512, clair et sombre.
//  ⚠️ 18 déc. (republier-choix, ext. 5.705 `repubchoix` — Julien : « publier tout de suite », « brouillon puis en ligne »,
//  « laisser en brouillon ») : « Automatique » = TROIS voies, chacune par SA confirmation (les trois suppriment l'ancienne) ;
//  l'ancienne voie « en ligne → brouillon, tu valides » n'est plus dans la feuille (ses brouillons se valident toujours : M10–M11).
//  M2–M7 jugent désormais : tout de suite (mode « vite »), brouillon puis en ligne (sans mode), laisser en brouillon (« horsligne ») ;
//  M4b : une extension 5.663 (sans `repubchoix`) ⇒ « tout de suite » et « laisser en brouillon » éteints avec le geste, l'autre permise.
//    M1–M3 sans extension : trois chemins, « Automatique » éteint (ligne courte + geste, une fois), un chemin éteint ne lance rien ;
//    M4–M7 connecté : les trois permis ; « En ligne → brouillon » = UNE commande mode « brouillon », sans confirmation ; le choix
//          retenu (la feuille revient, coché) ; « En ligne → en ligne » = SA confirmation puis UNE commande sans mode ;
//    M10–M11 « Brouillon prêt · à valider » (coffre servi sous SA forme, filtre `attente=eq.true`) : la rangée par identité (N°),
//          « Valider » ⇒ SA confirmation ⇒ UNE commande « valider » ;
//    M8–M9 rien ne déborde, cibles 44 px, un plein au plus, aucun gris interdit, aucune erreur de page.
//  Captures (SHOTS) : republier-modes-{390|1512}-{clair|sombre}-{1-choix-sans-extension,2-choix-connecte,3-brouillon-demande,
//    4-enligne-confirmer,5-a-valider,6-valider-confirmer,7-valide}.png.
//  §6.1 : sur le code d'avant, M2 est rouge (aucun `auto-brouillon`), M10 aussi (aucun `data-a-valider`).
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
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [], connecte: false, attente: false, verExt: '5.705.0' };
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
  // (15 déc., republier-modes) CONNECTÉ : un ordinateur allumé (la forme de `publierPresence`) a le compte 111 dans son onglet,
  // extension 5.663.0 (`repubmodes`). À VALIDER : le coffre d'une autre annonce (9302, N° 132) porte un brouillon « En ligne →
  // brouillon » prêt, l'ancienne pas retirée — la forme écrite par `recreerParRequetes` (attente, publier faux, fait).
  if (etat.connecte) l.push({ id: 'presence_aaaaaaaaaaaaaaaa', data: { v: 1, at: new Date().toISOString(), atMs: Date.now(), ver: etat.verExt, code: etat.verExt, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: '111', nom: 'compte_principal' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  if (etat.attente) l.push({ id: 'coffre_111_9302', data: { id: '9302', uid: '111', title: 'Asics Gel 6 photos taille 41', price: 79, photos: PHOTOS_N(6, 2),
    versBrouillon: { etat: 'fait', attente: true, publier: false, supprime: false, draftId: '88001', titre: 'Asics Gel 6 photos taille 41', prix: 74, num: '132', uid: '111', methode: 'requetes', majAt: new Date(Date.now() - 600000).toISOString() } } });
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
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
      // le filtre `data->versBrouillon->>attente=eq.true` (src/agir/BrouillonsAValider.jsx) servi pour de vrai
      const fa = /data->versBrouillon->>attente=eq\.true/.test(u);
      // et la clé d'une commande (`meta->>cle=eq.…`, src/aDistance.js deposerCommandeDistance) : la file ne dédoublonne que CE geste
      const fc = /[?&](?:meta|data)->>cle=eq\.([^&]*)/.exec(u);
      return j(rows.filter((r) => re.test(r.id) && (!fa || (r.data && r.data.versBrouillon && r.data.versBrouillon.attente === true)) && (!fc || (r.data && String(r.data.cle || '') === fc[1]))).map(forme)); }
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
  // la rangée de CET article (la liste peut arriver après la barre d'actions) : attendue, pas supposée
  await pg.waitForSelector(`${g}, ${coche}`, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(800);
  if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    if (process.env.DEBUG_RM) { const o = !!(await pg.$('[data-ad-geste="action:recreer"]')); console.log('    gestes ouverts : ' + o + ' ' + JSON.stringify(await pg.evaluate(() => [...document.querySelectorAll('[data-ad-geste]')].map((x) => x.getAttribute('data-ad-geste'))))); if (!o) await pg.screenshot({ path: path.join(SHOTS, 'dbg-' + Date.now() + '.png') }); }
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

const posteDe = (mode) => etat.posts.filter((d) => d && d.geste === 'republier' && d.args && (mode ? d.args.mode === mode : !d.args.mode));
const visibleTexte = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const coupes = (pg, F) => pg.evaluate((f) => [...document.querySelectorAll(`${f} *`)].filter((x) => { const r = x.getBoundingClientRect(); if (!r.height || !x.childElementCount === false) return false; const st = getComputedStyle(x); return x.children.length === 0 && x.textContent.trim() && (x.scrollWidth > x.clientWidth + 1) && st.overflow !== 'visible' && st.textOverflow !== 'ellipsis'; }).map((x) => x.textContent.trim().slice(0, 40)), F);
const cibles44 = (pg, F) => pg.evaluate((f) => [...document.querySelectorAll(`${f} button, ${f} [role="button"]`)].filter((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.height < 43.5 && !x.closest('details:not([open])') && !x.closest('summary'); }).map((x) => (x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30) + ':' + Math.round(x.getBoundingClientRect().height)), F);

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const cap = (x) => path.join(SHOTS, `republier-modes-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      console.log('── ' + T);
      // ── 1. Sans extension : « Automatique » éteint, raison et geste ; « À la main » permise ──────────────────────────
      etat.phase = 1; etat.ecrites = new Map(); etat.posts = []; etat.connecte = false; etat.attente = false;
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          const vu = await ouvrirChoix(pg, 9210);
          dit(vu, `M1 ${T} « Republier » ouvre la feuille`);
          await pg.waitForTimeout(500);
          const c = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); const o = (k) => f.querySelector(`[data-choix-republier-option="${k}"]`);
            const r = f.querySelector('[data-choix-auto-raison]');
            return { main: o('main') && o('main').getAttribute('data-choix-ok'), vi: o('auto-vite') && o('auto-vite').getAttribute('data-choix-ok'), el: o('auto-enligne') && o('auto-enligne').getAttribute('data-choix-ok'), hl: o('auto-horsligne') && o('auto-horsligne').getAttribute('data-choix-ok'),
              br: !!o('auto-brouillon'), pc: !!(r && r.querySelector('[data-agir-pc]')), geste: ((r && r.querySelector('.vrm-crp-geste')) || {}).textContent || '', groupe: !!f.querySelector('[data-choix-groupe="auto"]') }; });
          dit(c.main === '1' && c.vi === '0' && c.el === '0' && c.hl === '0' && !c.br && c.groupe && c.pc && c.geste.length > 10, `M2 ${T} « À la main » + trois voies automatiques ; sans extension « Automatique » éteint (ligne courte + geste, une fois), « À la main » permise`, c);
          await pg.screenshot({ path: cap('1-choix-sans-extension') });
          await clic(pg, '[data-choix-republier-option="auto-horsligne"]'); await pg.waitForTimeout(400);
          await clic(pg, '[data-choix-republier-option="auto-vite"]'); await pg.waitForTimeout(400);
          dit(etat.posts.length === 0 && !!(await pg.$('[data-choix-republier]')), `M3 ${T} un chemin éteint ne lance rien`, { posts: etat.posts.length });
          dit(!errs.length, `M9 ${T} aucune erreur de page (sans extension)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} sans extension`, e.message); await pg.screenshot({ path: cap('erreur-1') }).catch(() => {}); }
        finally { await ctx.close(); } }
      // ── 2. Connecté : les trois chemins ; « En ligne → brouillon » part SANS confirmation, mode « brouillon » ───────────
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = false;
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          const vu = await ouvrirChoix(pg, 9210);
          await attendre(pg, () => { const o = document.querySelector('[data-choix-republier-option="auto-horsligne"]'); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000);
          const c = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); const o = (k) => f && f.querySelector(`[data-choix-republier-option="${k}"]`);
            const sous = (k) => ((o(k) && o(k).innerText) || '').replace(/\s+/g, ' ').trim();
            return { main: o('main') && o('main').getAttribute('data-choix-ok'), vi: o('auto-vite') && o('auto-vite').getAttribute('data-choix-ok'), el: o('auto-enligne') && o('auto-enligne').getAttribute('data-choix-ok'), hl: o('auto-horsligne') && o('auto-horsligne').getAttribute('data-choix-ok'),
              raison: !!(f && f.querySelector('[data-choix-auto-raison]')), tHl: sous('auto-horsligne'), tVi: sous('auto-vite'),
              ordre: [...(f ? f.querySelectorAll('[data-choix-groupe="auto"] [data-choix-republier-option]') : [])].map((x) => x.getAttribute('data-choix-republier-option')).join(',') }; });
          dit(vu && c.main === '1' && c.vi === '1' && c.el === '1' && c.hl === '1' && !c.raison && c.ordre === 'auto-vite,auto-enligne,auto-horsligne', `M4 ${T} connecté (5.705) : tout de suite · brouillon puis en ligne · laisser en brouillon, permis, dans cet ordre`, c);
          dit(/hors ligne/i.test(c.tHl) && /tu publies/i.test(c.tHl), `M4 ${T} « Laisser en brouillon » dit : hors ligne jusqu’à ce que tu publies`, c.tHl);
          // « Pourquoi ? » ouvert pour la capture
          await pg.evaluate(() => { const d = document.querySelector('[data-choix-pourquoi]'); if (d) d.open = true; });
          await pg.waitForTimeout(300);
          await pg.screenshot({ path: cap('2-choix-connecte') });
          dit(!(await deborde(pg)), `M8 ${T} rien ne déborde (feuille)`);
          const petits = await cibles44(pg, '[data-choix-republier]');
          dit(!petits.length, `M8 ${T} cibles ≥ 44 px dans la feuille`, petits);
          const pleins = await pleinsVus(pg, '[data-choix-republier]');
          dit(pleins.length <= 1, `M8 ${T} au plus un plein`, pleins);
          await pg.evaluate(() => { const d = document.querySelector('[data-choix-pourquoi]'); if (d) d.open = false; });
          await pg.screenshot({ path: cap('2b-choix') });
          // « Laisser en brouillon » : UN toucher choisit, l'écran de confirmation (l'ordre SANS mise en ligne), rien ne part avant SON « oui »
          await clic(pg, '[data-choix-republier-option="auto-horsligne"]');
          const vh = await attendre(pg, () => (document.querySelector('[data-rs-confirmer-mode="horsligne"] ~ *, [data-rs-confirmer-mode="horsligne"]') && document.querySelector('[data-rs-confirmer-ok]') ? 1 : null), 6000);
          const ch = await pg.evaluate(() => { const f = document.querySelector('[data-rs-confirmer]'); const ok = document.querySelector('[data-rs-confirmer-ok]');
            return { ordre: (f && f.querySelector('[data-rs-ordre]') || {}).getAttribute ? f.querySelector('[data-rs-ordre]').getAttribute('data-rs-ordre') : '', phrase: ((f && f.querySelector('[data-rs-phrase-mode="horsligne"]')) || {}).textContent || '', ok: ok && ok.getAttribute('data-rs-confirmer-ok'), okTexte: ok && ok.textContent.trim() }; });
          dit(!!vh && etat.posts.length === 0 && ch.ordre === 'coffre,brouillon,suppression' && /hors ligne/i.test(ch.phrase) && ch.ok === 'horsligne', `M5 ${T} « Laisser en brouillon » : SA confirmation d’abord (coffre → brouillon → suppression, rien en ligne, « hors ligne » dit)`, { vh, posts: etat.posts.length, ch });
          await pg.screenshot({ path: cap('3-horsligne-confirmer') });
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const hl = posteDe('horsligne');
          dit(hl.length === 1 && String(hl[0].args.id) === '9210' && String(hl[0].compte) === '111' && hl[0].confirme === true && etat.posts.length === 1, `M5 ${T} confirmé : UNE commande mode « horsligne » pour CET article, rien d’autre`, etat.posts.map((d) => d && { a: d.args, c: d.compte }));
          const mem = await pg.evaluate(() => { try { return localStorage.getItem('vrm_republier_mode'); } catch (_) { return null; } });
          dit(mem === 'auto-horsligne', `M6 ${T} le choix est retenu pour ce lecteur`, mem);
          await pg.waitForTimeout(600);
          await pg.screenshot({ path: cap('3b-horsligne-suivi') });
          // (17 déc., republier-simple) la feuille reste ouverte sur le SUIVI de l'article : « Fermer » avant de rouvrir
          await clic(pg, '[data-rs-fermer]'); await pg.waitForTimeout(400);
          etat.posts = [];
          // Une AUTRE annonce (9303) : 9210 a déjà SA commande en file — la porte ne la redépose pas (`deja`), c'est voulu.
          // (la reprise après rechargement pose son île en haut juste après le `goto` : un geste peut tomber pendant qu'elle
          // arrive — on redemande, 5 fois au plus ; le contrôle reste rouge si la feuille ne vient jamais)
          for (let k = 0; k < 5; k++) { if (k) await pg.waitForTimeout(1500); await ouvrirChoix(pg, 9303); if (await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 4000)) break; }
          await attendre(pg, () => { const o = document.querySelector('[data-choix-republier-option="auto-enligne"]'); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000);
          const d2 = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); return { dernier: f && f.getAttribute('data-choix-dernier'), coche: !!(f && f.querySelector('[data-choix-dernier-ici] .n-rangee-coche')), ici: (f && f.querySelector('[data-choix-dernier-ici]') || {}).getAttribute ? f.querySelector('[data-choix-dernier-ici]').getAttribute('data-choix-republier-option') : '' }; });
          dit(d2.dernier === 'auto-horsligne' && d2.coche && d2.ici === 'auto-horsligne', `M6 ${T} rouverte : la feuille revient, le dernier choix coché`, d2);
          if (!d2.dernier) await pg.screenshot({ path: cap('erreur-rouverte') }).catch(() => {});
          await clic(pg, '[data-choix-republier-option="auto-enligne"]');
          const vuConf = await attendre(pg, () => (document.querySelector('[data-rs-confirmer-ok]') ? 1 : null), 6000);
          const oe = await pg.evaluate(() => { const f = document.querySelector('[data-rs-confirmer]'); return f && f.querySelector('[data-rs-ordre]') ? f.querySelector('[data-rs-ordre]').getAttribute('data-rs-ordre') : ''; });
          dit(!!vuConf && etat.posts.length === 0 && oe === 'coffre,brouillon,suppression,enligne', `M7 ${T} « Brouillon, puis en ligne » demande SA confirmation avant tout envoi (l’ordre entier)`, { vuConf, posts: etat.posts.length, oe });
          await pg.screenshot({ path: cap('4-enligne-confirmer') });
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          dit(posteDe('').length === 1 && String(posteDe('')[0].args.id) === '9303' && !etat.posts.some((d) => d && d.args && d.args.mode), `M7 ${T} confirmé : UNE commande sans mode (la séquence entière, SON délai)`, etat.posts.map((d) => d && d.args));
          await clic(pg, '[data-rs-fermer]'); await pg.waitForTimeout(400);
          // « Publier tout de suite » : SA confirmation, puis UNE commande mode « vite » (en ligne après 45–75 s au hasard)
          etat.posts = [];
          for (let k = 0; k < 5; k++) { if (k) await pg.waitForTimeout(1500); await ouvrirChoix(pg, 9304); if (await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 4000)) break; }
          await attendre(pg, () => { const o = document.querySelector('[data-choix-republier-option="auto-vite"]'); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000);
          await clic(pg, '[data-choix-republier-option="auto-vite"]');
          const vv = await attendre(pg, () => (document.querySelector('[data-rs-confirmer-mode="vite"]') && document.querySelector('[data-rs-confirmer-ok]') ? 1 : null), 6000);
          dit(!!vv && etat.posts.length === 0, `M7 ${T} « Publier tout de suite » demande SA confirmation avant tout envoi`, { vv, posts: etat.posts.length });
          await pg.screenshot({ path: cap('4b-vite-confirmer') });
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const vi = posteDe('vite');
          dit(vi.length === 1 && String(vi[0].args.id) === '9304' && etat.posts.length === 1, `M7 ${T} confirmé : UNE commande mode « vite »`, etat.posts.map((d) => d && d.args));
          dit(!errs.length, `M9 ${T} aucune erreur de page (connecté)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} connecté`, e.message); await pg.screenshot({ path: cap('erreur-2') }).catch(() => {}); }
        finally { await ctx.close(); } }
      // ── 2b. Extension 5.663 (sans `repubchoix`) : « tout de suite » et « laisser en brouillon » éteints, avec le geste ──────
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = false; etat.verExt = '5.663.0';
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          await ouvrirChoix(pg, 9210);
          await attendre(pg, () => { const o = document.querySelector('[data-choix-republier-option="auto-enligne"]'); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000);
          await pg.waitForTimeout(500);
          const c = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); const o = (k) => f && f.querySelector(`[data-choix-republier-option="${k}"]`);
            return { vi: o('auto-vite') && o('auto-vite').getAttribute('data-choix-ok'), el: o('auto-enligne') && o('auto-enligne').getAttribute('data-choix-ok'), hl: o('auto-horsligne') && o('auto-horsligne').getAttribute('data-choix-ok'),
              geste: ((o('auto-horsligne') && o('auto-horsligne').querySelector('.vrm-crp-geste')) || {}).textContent || '' }; });
          dit(c.el === '1' && c.vi === '0' && c.hl === '0' && c.geste.length > 8, `M4b ${T} extension 5.663 : « tout de suite » et « laisser en brouillon » éteints avec le geste (mets à jour), « brouillon puis en ligne » permis`, c);
          await clic(pg, '[data-choix-republier-option="auto-horsligne"]'); await pg.waitForTimeout(500);
          dit(etat.posts.length === 0 && !(await pg.$('[data-rs-confirmer-ok]')), `M4b ${T} une voie éteinte ne lance rien`, { posts: etat.posts.length });
          dit(!errs.length, `M9 ${T} aucune erreur de page (5.663)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} extension 5.663`, e.message); await pg.screenshot({ path: cap('erreur-2b') }).catch(() => {}); }
        finally { await ctx.close(); etat.verExt = '5.705.0'; } }
      // ── 3. Brouillon prêt · à valider : la rangée, SA confirmation, la commande « valider » ────────────────────────
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = true;
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
          // Au téléphone (v4), les brouillons vivent sous la pilule « Brouillons » (comme le dossier « En attente ») ; à l'ordinateur, en tête du tableau.
          if (vp.width < 1000) {
            await attendre(pg, () => ([...document.querySelectorAll('[data-ad-v4-pilules] button, [data-ad-v4-pilules] [role="radio"]')].find((x) => /^Brouillons/.test((x.textContent || '').trim())) ? 1 : null), 30000);
            await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-ad-v4-pilules] button, [data-ad-v4-pilules] [role="radio"]')].find((y) => /^Brouillons/.test((y.textContent || '').trim())); if (x) x.click(); });
          }
          // attendre la rangée RENDUE et lue (texte, N°) — pas seulement présente : la liste se relit à la « maj » de l'extension
          const vu = await attendre(pg, () => { const r = document.querySelector('[data-a-valider="coffre_111_9302"]'); return r && /132/.test(r.innerText || '') && /Brouillon/.test(r.innerText || '') ? 1 : null; }, 30000);
          await pg.waitForTimeout(800);
          const l = await pg.evaluate(() => { const r = document.querySelector('[data-a-valider="coffre_111_9302"]'); const g = document.querySelector('[data-brouillons-a-valider]'); const bt = r && r.querySelector('[data-a-valider-bouton]');
            return r && { texte: r.innerText.replace(/\s+/g, ' ').slice(0, 160), n: g && g.getAttribute('data-brouillons-a-valider'), plaque: !!r.querySelector('[data-n-plaque], .n-plaque'), bouton: bt && { dis: bt.getAttribute('aria-disabled') || bt.disabled, h: Math.round(bt.getBoundingClientRect().height) } }; });
          dit(!!vu && l && /132/.test(l.texte) && /Brouillon prêt · à valider/.test(l.texte) && l.n === '1' && l.bouton && l.bouton.h >= 44 && !(l.bouton.dis === 'true' || l.bouton.dis === true), `M10 ${T} « Brouillon prêt · à valider » : la rangée par identité (N° 132), « Valider » permis, 44 px`, l);
          await pg.evaluate(() => { const r = document.querySelector('[data-brouillons-a-valider]'); if (r) r.scrollIntoView({ block: 'center' }); });
          await pg.waitForTimeout(400);
          await pg.screenshot({ path: cap('5-a-valider') });
          dit(!(await deborde(pg)), `M8 ${T} rien ne déborde (à valider)`);
          // l'état se lit EN ENTIER (sa ligne à lui, jamais « Brouillon pr… » coupé à côté du N°)
          const coupe = await pg.evaluate(() => [...document.querySelectorAll('[data-a-valider] *')].filter((x) => x.children.length === 0 && /Brouillon prêt/.test(x.textContent || '')).map((x) => { let c = false; for (let y = x; y && !y.hasAttribute('data-a-valider'); y = y.parentElement) { if (y.scrollWidth > y.clientWidth + 1 && getComputedStyle(y).overflowX !== 'visible') c = true; } return { t: x.textContent, coupe: c }; }));
          dit(coupe.length === 1 && !coupe[0].coupe, `M10 ${T} « Brouillon prêt · à valider » lu en entier (pas coupé)`, coupe);
          await clic(pg, '[data-a-valider-bouton="coffre_111_9302"]');
          const vc = await attendre(pg, () => (document.querySelector('[data-confirmer-ok]') ? 1 : null), 6000);
          dit(!!vc && etat.posts.length === 0, `M11 ${T} « Valider » demande SA confirmation (l’ancienne sera retirée) avant tout envoi`, { vc, posts: etat.posts.length });
          await pg.screenshot({ path: cap('6-valider-confirmer') });
          await clic(pg, '[data-confirmer-ok]'); await pg.waitForTimeout(1500);
          const v = posteDe('valider');
          dit(v.length === 1 && String(v[0].args.id) === '9302' && String(v[0].compte) === '111' && etat.posts.length === 1, `M11 ${T} confirmé : UNE commande « valider » pour CETTE annonce, rien d’autre`, etat.posts.map((d) => d && d.args));
          const e2 = await pg.evaluate(() => { const r = document.querySelector('[data-a-valider="coffre_111_9302"]'); return r && r.getAttribute('data-a-valider-etat'); });
          dit(e2 === 'envoye', `M11 ${T} la rangée dit « Validé »`, e2);
          await pg.waitForTimeout(4500);   // le bandeau « Parti vers l'extension » passé : la rangée seule
          await pg.screenshot({ path: cap('7-valide') });
          const gris = await pg.evaluate((G) => [...document.querySelectorAll('[data-brouillons-a-valider] *')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => getComputedStyle(x).backgroundColor).filter((c) => G.includes(c)), GRIS_INTERDITS);
          dit(!gris.length, `M8 ${T} aucun gris bleuté interdit`, gris.slice(0, 3));
          dit(!errs.length, `M9 ${T} aucune erreur de page (à valider)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} à valider`, e.message); await pg.screenshot({ path: cap('erreur-3') }).catch(() => {}); }
        finally { await ctx.close(); } }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier : à la main, en ligne → brouillon (à valider), en ligne → en ligne — vert');
  process.exit(ko ? 1 : 0);
})();
