// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER À LA MAIN » AVEC PLUSIEURS ARTICLES (15 déc. 2026, repub-main-photos)
//  Julien : « j'ai sélectionné plusieurs annonces à republier, ça me propose que les photos pour celle-là » ; puis « un super
//  accompagnement », « laisse-moi modifier avec mes filtres que je veux, des rendus qui sont montrés ».
//  La vraie app construite (dist/), données et photos INVENTÉES, aucune extension. 3 articles du même compte (N° 12, 13, 14),
//  3 photos chacun, cochés ENSEMBLE ⇒ « Republier » ⇒ « À la main ». 390 tactile et 1512, clair et sombre.
//    F1 la feuille dit « Article 1/3 · N° 12 » et montre la file des 3 N° ;
//    F2 les retouches se CHOISISSENT sur des rendus réels de SA photo (5 vignettes, l'éditeur « Modifier » ⇒ « Filtres », 17 déc.) ;
//       « Légère » choisie ⇒ gardée pour la série ; P2 maintenir la photo montre l'origine ;
//    F3 pour CHAQUE article : SES 3 photos préparées, enregistrées (partage au téléphone, téléchargement à l'ordinateur),
//       nommées par SON N° ; leur filigrane RELU (le vrai décodeur, src/enAttente/filigraneCle.js) donne SON identifiant,
//       celui de SON suivi — trois identifiants distincts, jamais une photo d'un autre article ;
//    F4 RECHARGEMENT au milieu (article 2) : la feuille revient sur « Article 2/3 », la file entière (la panne d'avant :
//       seul l'article en cours revenait) ;
//    F5 la file montre l'état de chaque article (photos enregistrées) ; « Article suivant » mène au suivant ; un pas de la
//       file ramène à un article déjà fait ;
//    F6 aucune erreur de page, rien ne déborde, un seul plein par étape.
//  Captures : SHOTS/republier-file-<vue>-<n>.png ; les photos sorties : SHOTS/republier-file-photo-<N°>-<i>.jpg.
// ════════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const RACINE = path.join(__dirname, '..', '..');
const DIST = path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || (9300 + Math.floor(Math.random() * 500));
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s = Math.floor(auj / 1000);
function pngInvente(k) {
  const W = 600, H = 750;
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let q = 0; q < 8; q++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc((W * 3 + 1) * H); let g = 1234 + k * 977;
  const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
  const cx = W * (0.4 + 0.05 * (k % 3)), cy = H * 0.55, r = 170 + 12 * (k % 4), teinte = [[40, 60, 160], [170, 40, 40], [30, 120, 70], [60, 60, 60], [150, 110, 40]][k % 5];
  for (let y = 0; y < H; y++) { brut[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) {
    const o = y * (W * 3 + 1) + 1 + x * 3, dans = ((x - cx) ** 2) / (r * r * 2.2) + ((y - cy) ** 2) / (r * r * 0.45) < 1, semelle = dans && y > cy + r * 0.35;
    const fond = 150 + 18 * Math.sin(x / 41 + k) * Math.cos(y / 33) + (rnd() - 0.5) * 10;
    const c = semelle ? [236, 236, 232] : dans ? teinte.map((v) => v + 30 * Math.sin((x + y) / 7) + (rnd() - 0.5) * 24) : [fond, fond + 2, fond + 6];
    for (let i = 0; i < 3; i++) brut[o + i] = Math.max(0, Math.min(255, Math.round(c[i])));
  } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const IMAGES = Array.from({ length: 9 }, (_, k) => pngInvente(k));
const IDS = ['9401', '9402', '9403'], NUMS = ['12', '13', '14'];
const PH = (k) => [0, 1, 2].map((i) => `https://images1.vinted.net/t/r/f800/${k * 3 + i}.jpeg`);
const ann = (k) => ({ id: Number(IDS[k]), title: ['Nike Dunk Low panda taille 42', 'Adidas Samba noir taille 41', 'New Balance 550 blanc taille 43'][k], price: { amount: String(70 + k * 10) + '.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: PH(k)[0], photoCount: 3, nPhotos: 3, brand_title: ['Nike', 'Adidas', 'New Balance'][k], size_title: '42', status: 'Très bon état', view_count: 10, favourite_count: 1, descLen: 60, color1: 'Blanc', catalog_id: 1242, created_at_ts: s - (40 + k) * 86400 });
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const CLE = 'ab'.repeat(32);
const lignes = () => [
  { id: 'main', data: { vinted_annonce_numeros: Object.fromEntries(IDS.map((id, k) => [id, { numero: NUMS[k] }])), vinted_used_numeros: NUMS.map(Number), vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } } },
  { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: [0, 1, 2].map(ann), pagination: { total_entries: 3 } } } },
  { id: 'vinted_item_details', data: Object.fromEntries(IDS.map((id, k) => [id, { description: `Description inventée ${k}.`, photos: PH(k) }])) },
  ...IDS.map((id, k) => ({ id: `coffre_111_${id}`, data: { title: ann(k).title, desc: `Description inventée ${k}.`, brand: ann(k).brand_title, size: '42', etat: 'Très bon état', price: 70 + k * 10, photos: PH(k) } })),
];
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
async function contexte(b, vp, sombre) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block', locale: 'fr-FR', viewport: vp, deviceScaleFactor: tel ? 2 : 1, ...(tel ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); } catch (_) {} }, sombre);
  // Le partage du téléphone : les FICHIERS eux-mêmes sont gardés (octets en base64), pour relire leur filigrane.
  await pg.addInitScript((tel) => {
    window.__partages = [];
    if (tel) {
      navigator.canShare = (o) => !!(o && Array.isArray(o.files) && o.files.length);
      navigator.share = async (o) => {
        const fichiers = await Promise.all((o.files || []).map(async (f) => { const a = new Uint8Array(await f.arrayBuffer()); let t = ''; for (let i = 0; i < a.length; i += 0x8000) t += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return { nom: f.name, type: f.type, b64: btoa(t) }; }));
        window.__partages.push(fichiers);
      };
    } else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} }
  }, tel);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const t = r.request().resourceType(), u = r.request().url();
    const m = /images1\.vinted\.net\/t\/r\/f800\/(\d+)\.jpeg/.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: IMAGES[Number(m[1]) % IMAGES.length] });
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (['image', 'media', 'font'].includes(t)) return r.abort();
    return r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(); const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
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
  await pg.route('**/api/**', (r) => {
    if (/mode=photo/.test(r.request().url())) { let u = ''; try { u = JSON.parse(r.request().postData() || '{}').url || ''; } catch (_) {} const m = /\/f800\/(\d+)\.jpeg/.exec(u); return r.fulfill({ status: 200, contentType: 'image/png', body: IMAGES[m ? Number(m[1]) % IMAGES.length : 0] }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  return { ctx, pg, errs, tel };
}
const attendre = async (pg, f, ms = 8000, arg) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
const pleinsVus = (pg, F) => pg.$$eval(`${F} [data-n-variante="plein"], ${F} .vrm-b-primaire`, (l) => l.filter((x) => !x.closest('[hidden]') && !x.closest('details:not([open])') && x.getBoundingClientRect().height > 0).length);

// Cocher les 3 articles puis « Republier » ⇒ « À la main ».
// L'état d'une feuille ouverte, relu dans la page : article, étape, file, retouche, compteur, étapes repliées, photos gardées.
const etatFeuille = (pg, F) => pg.evaluate((f) => {
  const x = document.querySelector(f); if (!x) return null;
  const fl = x.querySelector('[data-main-file]'); const c = document.querySelector('[data-main-compteur]');
  const ret = x.querySelector('[data-rg-retouches]'); const fa = x.querySelector('[data-rg3-faites]'); const re = x.querySelector('[data-rg3-reste]');
  // (18 déc.) l'écran simple : l'étape EST le pas prouvé (data-rgs-pas 1 · 2 · 3 · 4), plus un onglet choisi
  return { rang: x.getAttribute('data-main-rang'), etape: x.getAttribute('data-rgs-pas') || x.getAttribute('data-main-etape'), file: fl ? fl.getAttribute('data-main-file') : null,
    etats: fl ? [...fl.querySelectorAll('[data-main-file-fait]')].map((p) => p.getAttribute('data-main-file-fait')) : [],
    retouche: ret ? ret.getAttribute('data-rg-retouches') : null, cpt: c ? c.getAttribute('data-main-compteur') : null, min: c ? c.getAttribute('data-main-compteur-min') : null, passes: c ? c.getAttribute('data-main-compteur-passes') : null,
    faites: fa ? fa.getAttribute('data-rg3-faites') : '', reste: re ? re.getAttribute('data-rg3-reste') : '',
    icones: [...x.querySelectorAll('[data-rgm-suivi] [data-rgm-suivi-icone]')].map((i) => i.getAttribute('data-rgm-suivi-icone')).join(','),
    garde: [...x.querySelectorAll('[data-rg-photo-choix]')].map((b) => b.getAttribute('aria-pressed')) };
}, F);
async function ouvrirTrois(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector(`[data-tt-ligne*="${IDS[0]}"], [data-eg-article="vinted#${IDS[0]}"], [data-eg-actions]`, { timeout: 30000 }).catch(() => {});
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(1200);
  const coche = (id) => `[data-tt-ligne*="${id}"] input.n-tt-coche`;
  if (await pg.$(coche(IDS[0]))) {
    for (const id of IDS) await pg.locator(coche(id)).first().check({ force: true, timeout: 5000 }).catch(() => {});
    await pg.waitForSelector('[data-tt-action-directe="recreer"]', { timeout: 8000 }).catch(() => {});
    if (!(await pg.$('[data-tt-action-directe="recreer"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); }
    for (let e = 0; e < 3 && !(await pg.$('[data-choix-republier]')); e++) { await pg.waitForTimeout(e ? 600 : 250); await clic(pg, '[data-tt-action-directe="recreer"], [data-tt-action="recreer"]'); await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 4000 }).catch(() => {}); }
  } else {
    // Téléphone : « Actions » ⇒ « Republier », puis cocher les articles, puis lancer.
    // (v4) « Actions » vit dans la feuille du « ⋯ » de la tête ; un geste rare peut être sous « Avancé ».
    if (!(await pg.locator('[data-eg-actions]:visible').count()) && await pg.locator('[data-v4-rond="menu"]:visible').count()) await clic(pg, '[data-v4-rond="menu"]');
    await pg.locator('[data-eg-actions]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
    await pg.locator('[data-eg-actions]:visible').first().click().catch(() => {});
    await pg.waitForTimeout(500);
    if (!(await pg.locator('[data-eg-action="recreer"]:visible').count())) { await pg.locator('[data-eg-avance]:visible').first().click().catch(() => {}); await pg.waitForTimeout(500); }
    await pg.locator('[data-eg-action="recreer"]:visible').first().click().catch(() => {});
    await pg.waitForSelector('[data-eg-selection="recreer"]', { timeout: 6000 }).catch(() => {});
    await pg.waitForSelector(`[data-eg-article="vinted#${IDS[0]}"]`, { timeout: 8000 }).catch(() => {});
    for (const id of IDS) { await pg.locator(`[data-eg-article="vinted#${id}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(250); }
    await attendre(pg, () => (document.querySelector('[data-eg-lancer="recreer"][data-eg-n="3"]') ? 1 : null), 6000);
    await pg.locator('[data-eg-lancer="recreer"]:visible').first().click().catch(() => {});
  }
  await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 8000 }).catch(() => {});
  const n = await pg.$eval('[data-choix-republier]', (x) => x.getAttribute('data-choix-republier')).catch(() => null);
  await clic(pg, '[data-choix-republier-option="main"]');
  return n;
}
// Les photos enregistrées pour l'article ouvert : partage (téléphone) ou téléchargements (ordinateur).
// (18 déc.) « Prix et titre » au pas 3 de l'écran simple : sous « Titre, description, prix », puis son repli.
const ouvrirPrix = async (pg, F) => {
  await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rgs-textes]`); if (d && !d.open) d.querySelector('summary').click(); }, F); await pg.waitForTimeout(300);
  await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rg-repli-prix]`); if (d && !d.open) d.querySelector('summary').click(); }, F); await pg.waitForTimeout(300);
};
const rouvrirPhotos = async (pg, F) => {
  if (await pg.$(`${F} [data-rgs-voir-photos="0"]`)) { await clic(pg, `${F} [data-rgs-voir-photos="0"]`); await pg.waitForTimeout(400); }
  return pg.evaluate((f) => { const s = document.querySelector(`${f} [data-main-section="photos"]`); return !!(s && !s.hidden && s.getBoundingClientRect().height > 0); }, F);
};
async function enregistrer(pg, F, tel, dls) {
  if (tel) {
    let parts = await attendre(pg, () => ((window.__partages || []).length ? window.__partages : null), 2500);
    if (!parts) { await clic(pg, `${F} [data-main-telecharger]`); parts = await attendre(pg, () => ((window.__partages || []).length ? window.__partages : null), 6000); }
    const r = (parts || []).flat(); await pg.evaluate(() => { window.__partages = []; });
    return r.map((x) => ({ nom: x.nom, octets: Buffer.from(x.b64, 'base64') }));
  }
  const t0 = Date.now();
  while (dls.length < 3 && Date.now() - t0 < 4000) await pg.waitForTimeout(200);
  if (dls.length < 3) { await clic(pg, `${F} [data-main-telecharger]`); const t1 = Date.now(); while (dls.length < 3 && Date.now() - t1 < 8000) await pg.waitForTimeout(200); }
  const r = []; for (const d of dls.splice(0)) { const p = await d.path().catch(() => null); if (p) r.push({ nom: d.suggestedFilename(), octets: fs.readFileSync(p) }); }
  return r;
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  // Le décodeur de filigrane : la VRAIE règle, dans une page à part.
  const lecteur = await b.newPage();
  await lecteur.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await lecteur.addScriptTag({ content: fs.readFileSync(path.join(RACINE, 'src/enAttente/filigraneCle.js'), 'utf8').replace(/^export /gm, '') + '\nwindow.F = { lireMarqueCle };' });
  const lire = (octets) => lecteur.evaluate(async ([b64, cle]) => {
    const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const bm = await createImageBitmap(new Blob([u], { type: 'image/jpeg' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0);
    const x = window.F.lireMarqueCle(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, cle);
    return x && x.etat === 'lu' ? Number(x.id) : null;
  }, [octets.toString('base64'), CLE]);
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T)) continue;
      console.log('── ' + T);
      const cap = (x) => path.join(SHOTS, `republier-file-${T}-${x}.png`);
      const { ctx, pg, errs, tel } = await contexte(b, vp, sombre);
      const dls = []; pg.on('download', (d) => dls.push(d));
      try {
        const nChoix = await ouvrirTrois(pg);
        dit(nChoix === '3', `F1 ${T} le choix s’ouvre pour les 3 articles cochés`, nChoix);
        // F7 L'en-tête de l'article : SON titre tient en entier ; « Les 3 d'un coup » vit SOUS la file, pas dans l'en-tête.
        const F0 = `[data-repub-main="${IDS[0]}"]`;
        await attendre(pg, (f) => (document.querySelector(`${f} [data-main-toutes]`) ? 1 : null), 15000, F0);
        await pg.waitForTimeout(500);
        const tete0 = await pg.evaluate((f) => { const x = document.querySelector(f); const t = x && x.querySelector('.rg2-paire-nom > span:last-child'); const b = x && x.querySelector('[data-main-toutes]'); const fl = x && x.querySelector('[data-main-file]');
          return t && b ? { coupe: t.scrollWidth > t.clientWidth + 1, dansTete: !!b.closest('.rg2-paire'), sousFile: !!(fl && (fl.compareDocumentPosition(b) & 4)), titre: t.textContent } : null; }, F0);
        dit(tete0 && !tete0.coupe && !tete0.dansTete && tete0.sousFile, `F7 ${T} le titre de l’article tient en entier, « Les 3 d’un coup » sous la file`, tete0);
        // F7 la file se VOIT : chaque pas posé dans la feuille, touché en son centre (rien par-dessus), opaque.
        const vueFile = await pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-main-file-pas]`)].map((p) => { const r = p.getBoundingClientRect(); const c = getComputedStyle(p);
          const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: Math.round(r.width), h: Math.round(r.height), op: c.opacity, vis: c.visibility, fg: c.color, bg: c.backgroundColor, dessus: !!(e && p.contains(e)), sur: e ? e.className && String(e.className).slice(0, 40) : null }; }), F0);
        dit(vueFile.length === 3 && vueFile.every((x) => x.w > 40 && x.h >= 32 && x.op === '1' && x.vis === 'visible' && x.dessus), `F7 ${T} la file des 3 N° se voit et se touche`, vueFile);
        await pg.screenshot({ path: cap('0-tete') });
        // F9 (revue) un rythme régulier : carte → file → étapes à 16–24 px, jamais 80.
        const rythme = await pg.evaluate((f) => { const x = document.querySelector(f); const r = (s) => { const e = x && x.querySelector(s); return e ? e.getBoundingClientRect() : null; };
          // (16 déc., revue) Mesuré sur ce qui SE VOIT : le bas des pastilles et du lien « Tous d'un coup » (son texte), le trait, « Étape i sur n ».
          const bas = Math.max(...[...x.querySelectorAll('.rg2-file-pas, [data-main-toutes] .n-bouton-libelle')].map((e) => e.getBoundingClientRect().bottom));
          // (18 déc., republier-main-simple) La barre de traits et « Étape i sur n » sont retirées (elles doublaient la liste) :
          // l'écart se mesure de la file à la liste des trois pas, la même borne qu'avant (12–24 px).
          const a = r('.rg2-paire'), b = r('.rg3-file-ligne'), c = r('[data-rgm-suivi]'), tt = r('[data-main-toutes]'), p1 = r('.rg2-file-pas');
          return a && b && c && tt && p1 ? { v: [Math.round(b.top - a.bottom), Math.round(c.top - bas)], memeLigne: Math.abs((tt.top + tt.bottom) / 2 - (p1.top + p1.bottom) / 2) <= 2 } : null; }, F0);
        dit(rythme && rythme.memeLigne && rythme.v[0] >= 8 && rythme.v[0] <= 28 && rythme.v.slice(1).every((v) => v >= 12 && v <= 24), `F9 ${T} carte, file, trois pas : « Tous d’un coup » sur la ligne de la file, un rythme régulier (${rythme && rythme.v.join(' / ')} px)`, rythme);
        // F10 (revue) l'avancement de la préparation dit UNE fois : le bouton du bas reste neutre (aucun nombre) pendant qu'elle tourne.
        const pendant = await attendre(pg, (f) => { const b = document.querySelector(`${f} [data-main-telecharger]`); const p = document.querySelector(`${f} [data-rgm-prep]`);
          return b && p && p.getAttribute('data-rgm-prep') === 'encours' ? b.innerText.trim() : null; }, 3000, F0);
        dit(pendant === null || !/\d/.test(pendant), `F10 ${T} pendant la préparation, le bouton ne recompte pas (« ${pendant} »)`, pendant);
        // F11 (revue) la tête ne coupe pas net ce qui défile : un filet sous elle dès qu'on défile (fond « local » du corps).
        const filet = await pg.evaluate((f) => { const x = document.querySelector(f); const c = x && x.closest('.vrm-fs-corps') || (x && x.querySelector('.vrm-fs-corps')) || document.querySelector('.rg2-feuille .vrm-fs-corps'); return c ? getComputedStyle(c).backgroundAttachment : null; }, F0);
        dit(typeof filet === 'string' && /local/.test(filet) && /scroll/.test(filet), `F11 ${T} un filet sous la tête quand ça défile`, filet);
        if (process.env.ARRET === 'tete') throw new Error('arrêt demandé après la tête');
        const ids = [];
        for (let k = 0; k < 3; k++) {
          const F = `[data-repub-main="${IDS[k]}"]`;
          const ok = await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 15000, F);
          dit(!!ok, `F1 ${T} article ${k + 1}/3 : SA feuille s’ouvre (N° ${NUMS[k]})`);
          if (!ok) { await pg.screenshot({ path: cap(`erreur-${k + 1}`) }); break; }
          // F12 (17 déc., repris de republier-main E, retiré) la baisse de la série : (18 déc.) jugée plus bas, au pas 3 de
          // l'article 2 (« Prix et titre » vit sous « Titre, description, prix » du pas 3 dans l'écran simple).
          const tete = await pg.evaluate((f) => { const x = document.querySelector(f); const fl = x.querySelector('[data-main-file]'); return { rang: x.getAttribute('data-main-rang'), file: fl ? fl.getAttribute('data-main-file') : null, nums: fl ? [...fl.querySelectorAll('[data-main-file-num]')].map((p) => p.getAttribute('data-main-file-num')) : [] }; }, F);
          // F1 (revue « un nombre ne s'écrit jamais deux fois ») : le N° de l'article UNE fois dans la feuille (la plaque), le rang
          // nulle part en toutes lettres ; la file porte les 3 identités.
          // (16 déc., revue) La pastille EN COURS dit aussi SON N° (une pastille vide se lisait « rien ») : hors de la file, le N° une fois.
          const vus = await pg.evaluate(({ f, num }) => { const x = document.querySelector(f); const d = (x && x.closest('[role="dialog"]')) || x; if (!d) return null;
            const c = d.cloneNode(true); c.querySelectorAll('[data-main-file]').forEach((o) => o.remove()); document.body.appendChild(c); const t = c.innerText; c.remove();
            const re = new RegExp('N°\\s*' + num + '(?!\\d)', 'g'); const ici = d.querySelector('[data-main-file-etat="ici"]');
            return { n: (t.match(re) || []).length, rang: /Article\s+\d+\s*\/\s*\d+/.test(d.innerText), ici: ici ? ici.innerText.trim() : null, ou: t.split('\n').filter((l) => re.test(l)).slice(0, 4) }; }, { f: F, num: NUMS[k] });
          dit(vus && tete.rang === `${k + 1}/3` && tete.file === `${k + 1}/3` && tete.nums.join(',') === NUMS.join(',') && vus.n === 1 && !vus.rang && new RegExp('^N°\\s*' + NUMS[k] + '$').test(vus.ici || ''), `F1 ${T} article ${k + 1} : son N° une fois hors de la file, SA pastille dit « N° ${NUMS[k]} », aucun « Article i/3 »`, { ...tete, ...vus });
          if (k === 1) {
            // P3 préparées d'avance : à l'ouverture de l'article 2, SES photos sont déjà prêtes (en fond, SA marque, relue).
            const t0 = Date.now();
            const fond = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') === 'pret' ? { fond: p.getAttribute('data-rgm-fond'), v: p.getAttribute('data-rgm-verifiees') } : null; }, 4000, F);
            dit(fond && fond.fond === '1' && fond.v === '3/3' && Date.now() - t0 < 4000, `P3 ${T} article 2 : ses photos étaient prêtes d’avance (en fond, filigrane vérifié)`, fond);
            // P4 (revue) l'article 1 a été PASSÉ, pas republié : « 0 sur 3 republiés · 1 passé », aucun temps tiré de lui.
            const e1 = await etatFeuille(pg, F);
            dit(e1 && e1.cpt === '0/3' && e1.min === null && e1.passes === '1', `P4 ${T} article 2 : « 0 sur 3 republiés · 1 passé », aucun temps tiré d’un article passé`, e1 && { cpt: e1.cpt, min: e1.min, passes: e1.passes });
          }
          if (k === 0) {
            // P4 le compteur, en tête : « 0 sur 3 republiés », et AUCUN temps avant le premier article passé (jamais inventé).
            const e0 = await etatFeuille(pg, F);
            dit(e0 && e0.cpt === '0/3' && e0.min === null, `P4 ${T} article 1 : « 0 sur 3 republiés », aucun temps inventé`, e0 && { cpt: e0.cpt, min: e0.min });
            // F2 (17 déc., republier-simple) les retouches vivent dans l'éditeur plein écran (« Modifier » ⇒ « Filtres ») : 5 rendus
            // réels de SA photo (le vrai dessin, `data-ed-filtre-rendu="dessin"`) ; « Légère » choisie puis « OK ».
            await pg.$eval(`${F} [data-rsp]`, (x) => x.scrollIntoView({ block: 'center' })).catch(() => {});
            await clic(pg, `${F} [data-rsp-modifier]`);
            await attendre(pg, () => (document.querySelector('[data-ed] [data-ed-photo]') ? 1 : null), 15000);
            await clic(pg, '[data-ed-mode="filtres"]');
            const rendus = await attendre(pg, () => { const l = [...document.querySelectorAll('[data-ed] [data-rg-retouche]')]; return l.length >= 5 && l.every((x) => (x.querySelector('[data-ed-filtre-rendu]') || {}).getAttribute && x.querySelector('[data-ed-filtre-rendu]').getAttribute('data-ed-filtre-rendu') === 'dessin') ? l.map((x) => x.getAttribute('data-rg-retouche')) : null; }, 20000);
            dit(Array.isArray(rendus) && rendus[0] === 'aucune', `F2 ${T} les retouches rendues sur SA photo (${rendus ? rendus.join(', ') : '—'})`);
            await pg.waitForTimeout(300); await pg.screenshot({ path: cap('1-retouches') });
            await clic(pg, '[data-ed] [data-rg-retouche="legere"]'); await pg.waitForTimeout(300);
            // P2 avant / après : maintenir la photo montre l'ORIGINE (réglage neutre), relâcher revient à la retouche.
            const vueDe = () => pg.$eval('[data-ed-cadre]', (c) => ({ vue: c.getAttribute('data-ed-vue'), t: (c.querySelector('[data-ed-photo]') || {}).style ? c.querySelector('[data-ed-photo]').style.cssText : '' })).catch(() => null);
            const apres = await vueDe();
            await pg.dispatchEvent('[data-ed-cadre]', 'pointerdown'); await pg.waitForTimeout(150);
            const avant = await vueDe();
            await pg.dispatchEvent('[data-ed-cadre]', 'pointerup'); await pg.waitForTimeout(150);
            const retour = await vueDe();
            dit(apres && avant && retour && apres.vue === 'apres' && avant.vue === 'avant' && retour.vue === 'apres' && avant.t !== apres.t && retour.t === apres.t, `P2 ${T} avant / après : maintenir montre l’origine, relâcher la retouche (Légère)`, { apres, avant, retour });
            await pg.screenshot({ path: cap('2-legere') });
            await clic(pg, '[data-ed-ok]'); await pg.waitForTimeout(400);
            const choisie = await pg.$eval(`${F} [data-rg-retouches]`, (x) => x.getAttribute('data-rg-retouches')).catch(() => null);
            dit(choisie === 'legere', `F2 ${T} « Légère » choisie (gardée par « OK »)`, choisie);
          } else {
            const garde = await pg.$eval(`${F} [data-rg-retouches]`, (x) => x.getAttribute('data-rg-retouches')).catch(() => null);
            dit(garde === 'legere', `F2 ${T} article ${k + 1} : la retouche choisie est gardée pour la série`, garde);
          }
          const fin = await attendre(pg, (f) => { const p = document.querySelector(`${f} [data-rgm-prep]`); return p && p.getAttribute('data-rgm-prep') !== 'encours' ? { etat: p.getAttribute('data-rgm-prep'), v: p.getAttribute('data-rgm-verifiees') } : null; }, 120000, F);
          dit(fin && fin.etat === 'pret' && fin.v === '3/3', `F3 ${T} article ${k + 1} : 3/3 photos préparées, filigrane VÉRIFIÉ`, fin);
          await pg.waitForTimeout(800);
          if (k === 0) await pg.screenshot({ path: cap('3-photos-pretes') });
          // V (revue) l'étape Photos prête : aucun vert (le vert est pour une hausse) — anneau à l'encre, « Vérifiée » neutre —, et le
          // nombre de photos dit UNE fois (« 3/3 photos ») : ni la ligne du bas ni le bouton ne le recomptent.
          const vp = await pg.evaluate((f) => { const x = document.querySelector(f); if (!x) return null;
            const vert = (v) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(v || ''); if (!m) return false; const [R, G, B] = m.slice(1).map(Number); return G > R + 40 && G > B + 20 && G > 90; };
            const an = x.querySelector('.rgm-anneau-plein'); const et = [...x.querySelectorAll('.rgm-tuile-etat')];
            const rec = x.querySelector('[data-rgm-recap]'); const bt = x.querySelector('[data-main-telecharger]');
            const recVu = rec ? [...rec.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('vrm-sr'))).map((n) => n.textContent).join('').trim() : '';
            return { anneauVert: an ? vert(getComputedStyle(an).stroke) : null, etatsVerts: et.filter((e) => vert(getComputedStyle(e).color)).length, recap: recVu, bouton: bt ? bt.innerText.trim() : null }; }, F);
          dit(vp && vp.anneauVert === false && vp.etatsVerts === 0, `V ${T} article ${k + 1} : aucun vert sur l’étape Photos (anneau, « Vérifiée »)`, vp);
          dit(vp && vp.recap && !/\d/.test(vp.recap) && !(vp.bouton && /\d/.test(vp.bouton)), `V ${T} article ${k + 1} : le nombre de photos dit une fois (ligne « ${vp && vp.recap} », bouton « ${vp && vp.bouton} »)`, vp);
          const fichiers = await enregistrer(pg, F, tel, dls);
          const lus = []; for (const f of fichiers) lus.push(await lire(f.octets));
          const suivi = await attendre(pg, (id) => { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')[id]; return r && r.marqueId && r.photosAt ? r : null; }, 6000, IDS[k]);
          const noms = fichiers.map((f) => f.nom);
          if (vp.width === 1512 && !sombre) fichiers.forEach((f, i) => fs.writeFileSync(path.join(SHOTS, `republier-file-photo-${NUMS[k]}-${i + 1}.jpg`), f.octets));
          dit(fichiers.length === 3 && noms.every((n, i) => n === `VRM-${NUMS[k]}-0${i + 1}.jpg`) && suivi && lus.every((x) => x === Number(suivi.marqueId)), `F3 ${T} article ${k + 1} : SES 3 photos (VRM-${NUMS[k]}-0x), leur filigrane relu = SON identifiant`, { noms, lus, marque: suivi && suivi.marqueId });
          if (suivi) ids.push(Number(suivi.marqueId));
          await pg.waitForTimeout(400);
          if (k === 0) {
            // P1 moins d'étapes visibles : (18 déc., écran simple) photos enregistrées ⇒ pas 2 tout seul ; « Photos » faite en UNE
            // ligne cochée, l'ancienne en cours (anneau), la nouvelle discrète (rond vide).
            const e2 = await attendre(pg, (f) => (document.querySelector(`${f}[data-rgs-pas="2"]`) ? 1 : null), 6000, F) ? await etatFeuille(pg, F) : await etatFeuille(pg, F);
            dit(e2 && e2.etape === '2' && e2.icones === 'coche,anneau,vide', `P1 ${T} pas 2 « Supprime l’ancienne » : Photos cochée, la suite discrète`, e2 && { etape: e2.etape, icones: e2.icones });
            // P1 (revue) l'étape dite UNE fois : (18 déc.) « Étape 2 sur 4 » et la barre retirées ; le pas en cours se dit une fois.
            const ditEtape = await pg.evaluate((f) => { const x = document.querySelector(f); return x ? (x.innerText.match(/Supprime l’ancienne sur Vinted/g) || []).length + '|' + /Étape\s+\d+\s+sur\s+\d+/.test(x.innerText) : null; }, F);
            dit(ditEtape === '1|false', `P1 ${T} l’étape dite une fois (« Supprime l’ancienne sur Vinted », aucun « Étape i sur n »)`, ditEtape);
            await pg.screenshot({ path: cap('3b-etapes') });
          }
          if (k === 2) {
            // R rechargé à CHAQUE étape : même article, même étape, même retouche, la file et le compteur, les photos qu'il a retirées.
            // (18 déc., écran simple) les étapes sont les pas PROUVÉS : rechargé au pas 2 (photos enregistrées), puis au pas 3
            // (après SON « C'est fait ») — plus d'étape à choisir d'avance (« Créer », « Fini » : le pas 4 ne vient que de la
            // nouvelle annonce reconnue). La photo retirée se retire dans ses photos rouvertes.
            await rouvrirPhotos(pg, F);
            await clic(pg, `${F} [data-rg-photo-choix="2"]`); await pg.waitForTimeout(300);
            for (const et of ['2', '3']) {
              if (et === '3') { await clic(pg, `${F} [data-rgm-moi]`); await attendre(pg, (f) => (document.querySelector(`${f}[data-rgs-pas="3"]`) ? 1 : null), 6000, F); }
              await pg.waitForTimeout(400);
              const av = await etatFeuille(pg, F);
              await pg.reload({ waitUntil: 'domcontentloaded' });
              const ap = await attendre(pg, (f) => { const x = document.querySelector(f); return x && x.querySelector('[data-main-file]') && document.querySelector('[data-main-compteur]') ? 1 : null; }, 40000, F);
              await pg.waitForTimeout(800);
              const e3 = ap ? await etatFeuille(pg, F) : null;
              const memes = e3 && av && ['rang', 'etape', 'file', 'retouche', 'cpt', 'min'].every((c) => e3[c] === av[c]) && e3.etats.join() === av.etats.join() && e3.garde.join() === av.garde.join();
              dit(memes && e3.etape === et && e3.garde[2] === 'false', `R ${T} rechargé sur « ${et} » : même article, étape, retouche, file, compteur, photo retirée`, { avant: av, apres: e3 });
              if (et === '3') await pg.screenshot({ path: cap('8-recharge-creer') });
            }
            await rouvrirPhotos(pg, F);
            await clic(pg, `${F} [data-rg-photo-choix="2"]`); await pg.waitForTimeout(300);
            await pg.waitForTimeout(6000); dls.splice(0); await pg.evaluate(() => { window.__partages = []; });
          }
          if (k === 1) {
            // F12 la baisse choisie à la main pour l'article 1 (−10 %) vaut pour la suite de la SÉRIE : l'article 2 (80 €) est à −10 % ⇒ 72 €.
            // (18 déc.) « Prix et titre » vit au pas 3 : SON « C'est fait », puis le prix — jugé AVANT le rechargement, comme avant.
            await clic(pg, `${F} [data-rgm-moi]`); await attendre(pg, (f) => (document.querySelector(`${f}[data-rgs-pas="3"]`) ? 1 : null), 6000, F);
            await ouvrirPrix(pg, F);
            const ps = await pg.evaluate((f) => { const m = document.querySelector(`${f} [data-main-reduc="-10"]`), r = document.querySelector(`${f} [data-main-prix-resultat]`); return { moins10: m && m.getAttribute('aria-pressed'), res: r && r.getAttribute('data-main-prix-resultat') }; }, F);
            dit(ps.moins10 === 'true' && ps.res === '7200', `F12 ${T} article 2 : la baisse de la série gardée (80 € − 10 % = 72 €)`, ps);
            // F4 rechargement au milieu : la feuille ET la file reviennent.
            await pg.screenshot({ path: cap('4-avant-rechargement') });
            await pg.reload({ waitUntil: 'domcontentloaded' });
            const rev = await attendre(pg, (f) => { const x = document.querySelector(f); const fl = x && x.querySelector('[data-main-file]'); return x && fl ? { rang: x.getAttribute('data-main-rang'), file: fl.getAttribute('data-main-file'), etats: [...fl.querySelectorAll('[data-main-file-fait]')].map((p) => p.getAttribute('data-main-file-fait')) } : null; }, 40000, F);
            dit(rev && rev.rang === '2/3' && rev.file === '2/3' && rev.etats[0] === 'photos' && rev.etats[1] === 'photos', `F4 ${T} rechargé : « Article 2/3 » revient avec la file entière, l’état de chaque article`, rev);
            await pg.waitForTimeout(600); await pg.screenshot({ path: cap('5-apres-rechargement') });
            // F5 un pas de la file ramène à l'article 1, puis au 2.
            await clic(pg, `${F} [data-main-file-pas="1"] button`);
            const r1 = await attendre(pg, () => (document.querySelector(`[data-repub-main="9401"][data-main-rang="1/3"]`) ? 1 : null), 8000);
            dit(!!r1, `F5 ${T} un toucher sur le N° ${NUMS[0]} de la file ramène à l’article 1`);
            await clic(pg, '[data-repub-main="9401"] [data-main-file-pas="2"] button');
            await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 8000, F);
            // Revenir à des articles déjà enregistrés n'enregistre RIEN une seconde fois (ni partage ni téléchargement seuls).
            await pg.waitForTimeout(6000);
            const deTrop = { dl: dls.map((d) => d.suggestedFilename()), parts: await pg.evaluate(() => (window.__partages || []).length) };
            dit(!deTrop.dl.length && !deTrop.parts, `F5 ${T} revenir aux articles 1 et 2 n’enregistre pas leurs photos une 2e fois`, deTrop);
            dls.splice(0);
          }
          dit((await pleinsVus(pg, F)) <= 1, `F6 ${T} article ${k + 1} : un seul plein visible`);
          // Vers l'article suivant. (18 déc., écran simple) SON « C'est fait » ⇒ pas 3 « Publie la nouvelle » ; la série y garde
          // « Article suivant » (la nouvelle se reconnaîtra seule ensuite, par sa marque).
          if (k < 2 || !(await pg.$(`${F}[data-rgs-pas="3"]`))) { if (await pg.$(`${F} [data-rgm-moi]`)) await clic(pg, `${F} [data-rgm-moi]`); await attendre(pg, (f) => (document.querySelector(`${f}[data-rgs-pas="3"]`) ? 1 : null), 6000, F); }
          if (k < 2) {
            const lib = await pg.$eval(`${F} [data-main-suivante]`, (x) => x.textContent.trim()).catch(() => null);
            const vers = await pg.$eval(`${F} [data-main-suivante]`, (x) => x.getAttribute('data-main-suivante')).catch(() => null);
            dit(lib === 'Article suivant' && vers === `${k + 2}/3`, `F5 ${T} « Article suivant » (vers ${k + 2}/3, le rang n’est pas réécrit)`, { lib, vers });
            if (k === 0) await pg.screenshot({ path: cap('6-suivant') });
            // F13 (18 déc., repris de republier-retouche W8) le pied le plus chargé de l'écran simple — une série au pas 3 :
            // « Article suivant » et « Ouvrir Vinted » — rien ne se chevauche ni ne sort, aucun libellé coupé.
            const pied = await pg.evaluate((f) => { const p = document.querySelector(`${f} [data-rg-pied]`); if (!p) return null;
              const r = [...p.querySelectorAll('button, a')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => { const b = x.getBoundingClientRect(); const l = x.querySelector('.n-bouton-libelle'); return { g: Math.round(b.left), d: Math.round(b.right), h: Math.round(b.height), t: (x.textContent || '').trim().slice(0, 24), lib: l ? l.scrollWidth > l.clientWidth + 1 : false }; });
              const chev = r.some((a, i) => r.some((c, j) => j > i && a.d > c.g - 4 && c.d > a.g - 4)); return { r, chev, pr: Math.round(p.getBoundingClientRect().right) }; }, F);
            dit(pied && pied.r.length === 2 && !pied.chev && pied.r.every((x) => x.d <= pied.pr && !x.lib && x.h >= 44), `F13 ${T} pas 3 d’une série : « Article suivant » et « Ouvrir Vinted », rien ne se chevauche ni ne sort, 44 px`, pied);
            if (k === 0) {   // F12 : SA baisse sur l'article 1 (70 € − 10 % = 63 €), puis « Article suivant »
              await ouvrirPrix(pg, F);
              await clic(pg, `${F} [data-main-reduc="-10"]`); await pg.waitForTimeout(300);
              const r1 = await pg.evaluate((f) => { const r = document.querySelector(`${f} [data-main-prix-resultat]`); return r && r.getAttribute('data-main-prix-resultat'); }, F);
              dit(r1 === '6300', `F12 ${T} article 1 : « −10 % » sur 70 € ⇒ 63 €`, r1);
            }
            await clic(pg, `${F} [data-main-suivante]`);
          } else {
            await pg.waitForTimeout(400);
            await pg.screenshot({ path: cap('7-dernier') });
          }
        }
        dit(ids.length === 3 && new Set(ids).size === 3, `F3 ${T} trois articles, trois identifiants de filigrane distincts`, ids);
        // G le langage de l'app : aucun orange, aucun violet, aucun des gris d'ardoise dans la feuille (fond, texte, contour).
        const interdits = await pg.evaluate(() => { const mauvais = new Set(['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)']); const r = [];
          const f = document.querySelector('[data-repub-main]'); const tous = f ? [f.closest('[role="dialog"]') || f, ...(f.closest('[role="dialog"]') || f).querySelectorAll('*')] : [];
          for (const x of tous) { const c = getComputedStyle(x); for (const k of ['backgroundColor', 'color', 'borderTopColor']) { const v = c[k]; const m = /rgba?\((\d+), (\d+), (\d+)/.exec(v); if (!m) continue; const [R, G, B] = m.slice(1).map(Number);
            const orange = R > 200 && G > 90 && G < 180 && B < 80; const violet = R > 100 && B > 150 && G < 90; if (mauvais.has(`rgb(${R}, ${G}, ${B})`) || orange || violet) r.push(`${x.tagName.toLowerCase()}.${String(x.className).slice(0, 30)} ${k} ${v}`); } }
          return f ? r.slice(0, 6) : null; });
        dit(Array.isArray(interdits) && !interdits.length, `G ${T} ni orange, ni violet, ni gris d’ardoise dans la feuille`, interdits);
        // F8 « Les 3 d'un coup » (le kit) : CHAQUE article reçoit SA marque, posée sur SES photos et RELUE — pas d'exception.
        await clic(pg, `[data-repub-main="${IDS[2]}"] [data-main-toutes]`);
        await pg.waitForSelector('[data-kit-main="3"]', { timeout: 10000 }).catch(() => {});
        const marquesKit = await attendre(pg, () => { const l = [...document.querySelectorAll('[data-kit-paire]')]; return l.length === 3 && l.every((x) => x.getAttribute('data-kit-lue') !== 'encours' && /^\d+$/.test(x.getAttribute('data-kit-marque') || '')) ? l.map((x) => ({ id: x.getAttribute('data-kit-paire'), m: Number(x.getAttribute('data-kit-marque')) })) : null; }, 20000);
        dit(Array.isArray(marquesKit) && new Set(marquesKit.map((x) => x.m)).size === 3, `F8 ${T} kit : chaque article a SA marque (trois identifiants distincts)`, marquesKit);
        const kitLus = {};
        for (const [k, id] of IDS.entries()) {
          const C = `[data-kit-paire="${id}"]`;
          await pg.$eval(C, (x) => x.scrollIntoView({ block: 'center' })).catch(() => {});
          await clic(pg, `${C} [data-kit-photos]`);
          let fichiers = [];
          if (tel) {
            await attendre(pg, (c) => { const b = document.querySelector(`${c} [data-kit-photos]`); return b && !b.disabled && document.querySelector(`${c}[data-kit-marquees="1"]`) ? 1 : null; }, 60000, C);
            await clic(pg, `${C} [data-kit-photos]`);
            const parts = await attendre(pg, () => ((window.__partages || []).length ? window.__partages : null), 8000);
            fichiers = (parts || []).flat().map((x) => ({ nom: x.nom, octets: Buffer.from(x.b64, 'base64') })); await pg.evaluate(() => { window.__partages = []; });
          } else {
            const t0 = Date.now(); while (dls.length < 3 && Date.now() - t0 < 60000) await pg.waitForTimeout(250);
            for (const d of dls.splice(0)) { const pth = await d.path().catch(() => null); if (pth) fichiers.push({ nom: d.suggestedFilename(), octets: fs.readFileSync(pth) }); }
          }
          const lus = []; for (const f of fichiers) lus.push(await lire(f.octets));
          const m = marquesKit ? (marquesKit.find((x) => x.id === id) || {}).m : null;
          kitLus[id] = m;
          dit(fichiers.length === 3 && fichiers.every((f, i) => f.nom === `VRM-${NUMS[k]}-0${i + 1}.jpg`) && m && lus.every((x) => x === m), `F8 ${T} kit, article ${k + 1} : SES 3 photos, filigrane relu = SA marque`, { noms: fichiers.map((f) => f.nom), lus, m });
          if (vp.width === 1512 && !sombre && k === 0) fichiers.forEach((f, i) => fs.writeFileSync(path.join(SHOTS, `republier-kit-photo-${NUMS[k]}-${i + 1}.jpg`), f.octets));
        }
        await pg.waitForTimeout(400); await pg.screenshot({ path: cap('0-kit') });
        // Le suivi de chaque article porte SA marque (la nouvelle annonce se reconnaîtra) ; « Pas à pas » ramène à l'article 1.
        const suivisKit = await pg.evaluate((ids) => { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); return ids.map((id) => (r[id] ? Number(r[id].marqueId) : null)); }, IDS);
        dit(suivisKit.every((x, k) => x && x === kitLus[IDS[k]]), `F8 ${T} kit : le suivi de chaque article porte SA marque`, suivisKit);
        dit(ids.join(',') === IDS.map((id) => kitLus[id]).join(','), `F8 ${T} le kit et le parcours article par article posent la MÊME marque pour chaque article`, { ids, kit: kitLus });
        dit(!(await deborde(pg)), `F6 ${T} rien ne déborde`);
        dit(!errs.length, `F6 ${T} aucune erreur de page`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
      finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier à la main, plusieurs articles : parcours vert');
  process.exit(ko ? 1 : 0);
})();
