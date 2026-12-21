const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » DANS L'APP : SES PHOTOS ET SES RÉGLAGES (20 déc. 2026, repub-photos, ext. 5.740 `repubretouches` + `repubreglages`)
//  Julien (20 déc.) : « je retouche moi-même chaque photo », « le panneau complet, comme celui de l'extension ».
//  La vraie app construite (dist/), données et photos INVENTÉES (l'infrastructure de republier-modes.cjs). « Connecté » = un
//  ordinateur ALLUMÉ (ligne `presence_*`) qui a le compte 111 dans son onglet — AUCUNE extension dans ce navigateur (le cas de
//  l'iPhone) : la porte décide, jamais la seule extension de CE navigateur. 390 tactile et 1512, clair et sombre.
//    G1 connecté (5.740) : la confirmation montre SES photos (une bande par article) et SES réglages, permis, « rien ne change » ;
//    G2 une photo retirée dans l'éditeur : la tuile le dit ; titre « au début » + aperçu « devient », − 10 % (« jamais sous ton
//       prix mini »), en ligne après 30 min : le résumé le dit ;
//    G3 SON « oui » : UNE commande pour CET article, sans mode, qui porte SON plan (la photo retirée) ET ses options exactes ;
//    G4 « tout de suite » : pas de délai (la voie a le sien) ; + 5 % ⇒ UNE commande mode « vite », options = le prix seul ;
//    G5 rien touché ⇒ la commande ne porte ni photos ni options ;
//    G6 ordinateur en 5.705 : photos et réglages éteints AVEC le geste (mettre à jour), la commande part sans eux ;
//    G7 rien ne déborde, cibles 44 px, un plein au plus, aucune erreur de page ;
//    G8 aucune capsule : choisi = tuile (rayon ≤ 12) jamais blanche, non choisi = tuile à filet.
//  Captures (SHOTS) : republier-reglages-{390|1512}-{clair|sombre}-{1-confirmer,2-retirer,3-reglages,4-vite,5-ancienne}.png.
//  §6.1 : vu rouge pendant sa mise au point (20 déc.) — le titre « Comme neuvesNike » (G2), « + 5 % »/« + 10 % » hors de l'écran
//  et les libellés rognés (G7) ; sur 21b35d2fc1 aucun `data-rr` n'existe (G1). La porte jugée par `extSait` (code de 8f9c9da244)
//  éteindrait G1 ici : aucune extension dans ce navigateur — non rejoué (une construction de plus), à rejouer si on y touche.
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
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [], connecte: false, attente: false, verExt: '5.740.0' };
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


const R = '[data-rs-confirmer]';
const choisir = async (pg, id, voie) => {
  for (let k = 0; k < 5; k++) { if (k) await pg.waitForTimeout(1500); await ouvrirChoix(pg, id); if (await attendre(pg, () => (document.querySelector('[data-choix-republier]') ? 1 : null), 4000)) break; }
  await attendre(pg, (v) => { const o = document.querySelector(`[data-choix-republier-option="${v}"]`); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000, voie);
  await clic(pg, `[data-choix-republier-option="${voie}"]`);
  return !!(await attendre(pg, () => (document.querySelector('[data-rs-confirmer-ok]') && document.querySelector('[data-rr]') ? 1 : null), 8000));
};
const lireRr = (pg) => pg.evaluate(() => { const r = document.querySelector('[data-rr]'); const a = document.querySelector('[data-rt-articles]');
  return { rr: !!r, ok: r && r.getAttribute('data-rr-ok'), change: r && r.getAttribute('data-rr-change'), resume: ((r && r.querySelector('[data-rr-resume]')) || {}).textContent || '',
    resumeEtat: r && r.querySelector('[data-rr-resume]') && r.querySelector('[data-rr-resume]').getAttribute('data-rr-resume'), delai: !!(r && r.querySelector('[data-rr-bloc="delai"]')),
    maj: !!(r && r.querySelector('[data-rr-maj]')), desactive: r ? [...r.querySelectorAll('fieldset')].every((f) => f.disabled) : null,
    articles: a && a.getAttribute('data-rt-articles'), tuiles: document.querySelectorAll('[data-rt-tuile]').length,
    tuilesOff: [...document.querySelectorAll('.vrm-rq-tuile-b')].filter((b) => b.disabled).length, apercu: ((r && r.querySelector('[data-rr-apercu]')) || {}).textContent || '',
    plancher: !!(r && r.querySelector('[data-rr-plancher]')) }; });
const saisir = async (pg, sel, v) => { const l = pg.locator(`input${sel}, ${sel} input`).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.fill(v, { timeout: 5000 }); };

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const cap = (x) => path.join(SHOTS, `republier-reglages-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      console.log('── ' + T);
      // ── 1. Connecté (5.740, ordinateur allumé) : photos + réglages, SON plan et SES options partent avec la commande ──
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = false; etat.verExt = '5.740.0';
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          const vu = await choisir(pg, 9210, 'auto-enligne');
          await attendre(pg, () => (document.querySelectorAll('[data-rt-tuile]').length >= 6 ? 1 : null), 12000);
          await pg.waitForTimeout(600);
          const c0 = await lireRr(pg);
          dit(vu && c0.ok === '1' && c0.resumeEtat === 'intact' && c0.change === '0' && c0.delai && !c0.maj && c0.desactive === false && c0.articles === '1' && c0.tuiles === 6 && c0.tuilesOff === 0 && etat.posts.length === 0,
            `G1 ${T} connecté (ordinateur 5.740, aucune extension ici) : SES 6 photos et SES réglages, permis, rien ne change ; rien n'est parti`, c0);
          await pg.screenshot({ path: cap('1-confirmer') });
          // une photo retirée (la 3e) dans l'éditeur, validée
          await clic(pg, '[data-rt-tuile]:nth-child(3) .vrm-rq-tuile-b');
          // l'éditeur ouvert, l'outil « Ordre » (réordonner, retirer)
          await attendre(pg, () => (document.querySelector('[data-rt] [data-rt-mode="ordre"]') ? 1 : null), 8000);
          await clic(pg, '[data-rt] [data-rt-mode="ordre"]');
          const ed = await attendre(pg, () => (document.querySelector('[data-rt] [data-rt-retirer="retirer"]') ? 1 : null), 8000);
          if (ed) { await clic(pg, '[data-rt] [data-rt-retirer="retirer"]'); await pg.waitForTimeout(300); await pg.screenshot({ path: cap('2-retirer') }); await clic(pg, '[data-rt-ok]'); }
          const ret = await attendre(pg, () => (!document.querySelector('[data-rt]') && document.querySelector('[data-rt-tuile-retiree="1"]') ? document.querySelectorAll('[data-rt-tuile-retiree="1"]').length : null), 6000);
          dit(!!ed && ret === 1, `G2 ${T} une photo retirée dans l'éditeur : sa tuile le dit, l'éditeur refermé`, { ed, ret });
          // SES réglages : titre au début, − 10 %, 30 min
          await clic(pg, '[data-rr-titre-mode="prefixe"]'); await pg.waitForTimeout(200);
          await saisir(pg, '[data-rr-valeur]', 'Comme neuves'); await pg.waitForTimeout(200);
          await clic(pg, '[data-rr-pct="-10"]'); await clic(pg, '[data-rr-delai="30"]'); await pg.waitForTimeout(300);
          const c1 = await lireRr(pg);
          dit(c1.change === '1' && /Comme neuves Nike Air Max 90/.test(c1.apercu) && c1.plancher && /10/.test(c1.resume) && /30/.test(c1.resume),
            `G2 ${T} titre « au début » (aperçu « devient »), − 10 % (« jamais sous ton prix mini »), 30 min : le résumé le dit`, c1);
          await pg.evaluate(() => { const r = document.querySelector('[data-rr]'); if (r) r.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(250);
          await pg.screenshot({ path: cap('3-reglages') });
          dit(!(await deborde(pg)), `G7 ${T} rien ne déborde (confirmation)`);
          // (capture du 20 déc. : « Titre »/« Prix » collés au bord, « + 5 % » et « + 10 % » hors de l'écran) chaque choix est DANS
          // la feuille, à ≥ 12 px de ses bords, et visible (pas coupé par une rangée qui défile)
          const bords = await pg.evaluate(() => { const f = document.querySelector('[data-rs-confirmer]'); const fr = f.getBoundingClientRect();
            return [...document.querySelectorAll('[data-rr] [role="radio"], [data-rr] input, [data-rr] legend')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => { const r = x.getBoundingClientRect();
              let coupe = false; for (let y = x.parentElement; y && y !== f; y = y.parentElement) { const q = y.getBoundingClientRect(); if (getComputedStyle(y).overflowX !== 'visible' && (r.left < q.left - 0.5 || r.right > q.right + 0.5)) coupe = true; }
              return { t: (x.textContent || x.getAttribute('aria-label') || x.tagName).trim().slice(0, 14), g: Math.round(r.left - fr.left), d: Math.round(fr.right - r.right), coupe }; })
              .filter((o) => o.g < 12 || o.d < 12 || o.coupe); });
          dit(!bords.length, `G7 ${T} réglages : chaque choix dans la feuille, à 12 px au moins de ses bords, aucun caché`, bords.slice(0, 6));
          // chaque libellé (« Titre », « Prix », « En ligne après ») entièrement AU-DESSUS de sa rangée de choix (jamais rogné)
          const rognes = await pg.evaluate(() => [...document.querySelectorAll('[data-rr] .vrm-rr-libelle')].map((l) => { const r = l.getBoundingClientRect(); const s = l.nextElementSibling; const q = s ? s.getBoundingClientRect() : null;
            return { t: l.textContent.trim(), bas: Math.round(r.bottom), haut: q ? Math.round(q.top) : null }; }).filter((o) => o.haut != null && o.bas > o.haut + 0.5));
          dit(!rognes.length, `G7 ${T} réglages : chaque libellé au-dessus de sa rangée, jamais rogné`, rognes);
          // (20 déc., Julien refuse les capsules) un choix CHOISI est une tuile (rayon ≤ 12) jamais blanche pleine ; un choix NON choisi a
          // un filet (il se lit comme un bouton). Le plein « Oui, republier » n'est pas jugé ici (audit-bouton-plein : un rayon pour tous les pleins).
          const forme = await pg.evaluate(() => {
            const rgb = (c) => { // rgb()/rgba() ET color(srgb …) (ce que rend color-mix), ramené à 0–255
              const k = /color\(srgb ([^)]+)\)/.exec(c || ''); if (k) { const v = k[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: v.length > 3 ? v[3] : 1 }; }
              const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
            const blanc = (c) => { const x = rgb(c); return !!x && x.a > 0.5 && x.r >= 235 && x.g >= 235 && x.b >= 235; };
            const rayon = (e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
            const ch = [...document.querySelectorAll('[data-rr] [role="radio"]')].filter((x) => x.getBoundingClientRect().height > 0);
            const choisis = ch.filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => ({ t: x.textContent.trim(), r: rayon(x), fond: getComputedStyle(x).backgroundColor, blanc: blanc(getComputedStyle(x).backgroundColor) }));
            const nus = ch.filter((x) => x.getAttribute('aria-checked') !== 'true').filter((x) => { const st = getComputedStyle(x); const c = rgb(st.borderTopColor); return !(parseFloat(st.borderTopWidth) >= 1 && c && c.a > 0.05); }).map((x) => x.textContent.trim());
            return { choisis, nus };
          });
          dit(forme.choisis.length >= 3 && forme.choisis.every((c) => c.r <= 12 && !c.blanc) && !forme.nus.length,
            `G8 ${T} réglages : le choisi est une tuile (rayon ≤ 12, jamais blanc plein), le non-choisi a son filet`, forme);
          const petits = await cibles44(pg, '[data-rr]');
          dit(!petits.length, `G7 ${T} cibles ≥ 44 px (réglages)`, petits);
          const pleins = await pleinsVus(pg, R);
          dit(pleins.length <= 1, `G7 ${T} au plus un plein`, pleins);
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const p = etat.posts.filter((d) => d && d.geste === 'republier');
          const a = p[0] && p[0].args || {};
          const o = a.options || {};
          const pl = a.photos || null;
          // SON plan (src/republier/photosRepub.js `planDe`) : les 6 vues, 5 gardées — la 3e absente, l'ordre des autres intact
          const plOk = !!pl && Array.isArray(pl.vues) && pl.vues.length === 6 && Array.isArray(pl.photos) && pl.photos.length === 5
            && !pl.photos.some((x) => x && x.k === pl.vues[2]) && pl.photos.map((x) => x && x.k).join() === [0, 1, 3, 4, 5].map((i) => pl.vues[i]).join();
          dit(p.length === 1 && etat.posts.length === 1 && String(a.id) === '9210' && String(p[0].compte) === '111' && !a.mode && p[0].confirme === true
            && o.titre && o.titre.mode === 'prefixe' && o.titre.valeur === 'Comme neuves ' && !o.titre.chercher && o.prix && o.prix.pct === -10 && o.delai === 30 && Object.keys(o).sort().join() === 'delai,prix,titre' && plOk,
            `G3 ${T} SON « oui » : UNE commande pour CET article, sans mode, SON plan (photo retirée) ET ses options exactes`, { n: p.length, args: a });
          await clic(pg, '[data-rs-fermer]'); await pg.waitForTimeout(400);
          // « tout de suite » : pas de délai ; + 5 % seul
          etat.posts = [];
          const v2 = await choisir(pg, 9303, 'auto-vite');
          await pg.waitForTimeout(500);
          const c2 = await lireRr(pg);
          await clic(pg, '[data-rr-pct="5"]'); await pg.waitForTimeout(250);
          const c2b = await lireRr(pg);
          dit(v2 && c2.ok === '1' && !c2.delai && !c2b.plancher && /5/.test(c2b.resume), `G4 ${T} « tout de suite » : aucun réglage de délai (la voie a le sien) ; + 5 % sans « prix mini »`, { c2, c2b });
          await pg.evaluate(() => { const r = document.querySelector('[data-rr]'); if (r) r.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(250);
          await pg.screenshot({ path: cap('4-vite') });
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const p2 = etat.posts.filter((d) => d && d.geste === 'republier');
          dit(p2.length === 1 && String(p2[0].args.id) === '9303' && p2[0].args.mode === 'vite' && JSON.stringify(p2[0].args.options) === JSON.stringify({ prix: { pct: 5 } }) && !p2[0].args.photos,
            `G4 ${T} confirmé : UNE commande mode « vite », options = le prix seul, aucune photo`, p2.map((d) => d.args));
          await clic(pg, '[data-rs-fermer]'); await pg.waitForTimeout(400);
          // rien touché ⇒ ni photos ni options
          etat.posts = [];
          const v3 = await choisir(pg, 9304, 'auto-enligne');
          await pg.waitForTimeout(800);
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const p3 = etat.posts.filter((d) => d && d.geste === 'republier');
          dit(v3 && p3.length === 1 && String(p3[0].args.id) === '9304' && !('options' in p3[0].args) && !('photos' in p3[0].args) && !p3[0].args.mode,
            `G5 ${T} rien touché : la commande ne porte ni photos ni options`, p3.map((d) => d.args));
          dit(!errs.length, `G7 ${T} aucune erreur de page (connecté)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} connecté`, e.message); await pg.screenshot({ path: cap('erreur-1') }).catch(() => {}); }
        finally { await ctx.close(); } }
      // ── 2. Ordinateur en 5.705 : photos et réglages éteints avec le geste, la commande part sans eux ──────────────
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = false; etat.verExt = '5.705.0';
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          const vu = await choisir(pg, 9210, 'auto-enligne');
          await attendre(pg, () => (document.querySelectorAll('[data-rt-tuile]').length >= 6 ? 1 : null), 12000);
          await pg.waitForTimeout(600);
          const c = await lireRr(pg);
          const majPhotos = await pg.evaluate(() => ((document.querySelector('[data-rt-resume]') || {}).textContent || ''));
          dit(vu && c.ok === '0' && c.maj && c.desactive === true && c.tuilesOff === c.tuiles && c.tuiles >= 6 && majPhotos.length > 8,
            `G6 ${T} ordinateur en 5.705 : photos et réglages éteints, le geste (mettre à jour) dit`, { c, majPhotos });
          await pg.evaluate(() => { const r = document.querySelector('[data-rr]'); if (r) r.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(250);
          await pg.screenshot({ path: cap('5-ancienne') });
          await clic(pg, '[data-rr-pct="-10"]'); await pg.waitForTimeout(200);
          await clic(pg, '[data-rs-confirmer-ok]'); await pg.waitForTimeout(1500);
          const p = etat.posts.filter((d) => d && d.geste === 'republier');
          dit(p.length === 1 && !('options' in p[0].args) && !('photos' in p[0].args), `G6 ${T} la commande part sans photos ni options (l'ordinateur ne les saurait pas)`, p.map((d) => d.args));
          dit(!errs.length, `G7 ${T} aucune erreur de page (5.705)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} 5.705`, e.message); await pg.screenshot({ path: cap('erreur-2') }).catch(() => {}); }
        finally { await ctx.close(); etat.verExt = '5.740.0'; } }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier dans l\'app : SES photos et SES réglages partent avec SA commande — vert');
  process.exit(ko ? 1 : 0);
})();
