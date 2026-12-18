// Banc : « REPUBLIER À LA MAIN » CONSEILLÉ + LE KIT DE PLUSIEURS ANNONCES (10 nov., lot AP).
// Julien (9 nov., demande 17) : « la conseiller (moins risquée) et la rendre attirante ;
// transmettre les photos retouchées à la galerie du téléphone ; … les descriptions en
// sélection multiple ».
// Données INVENTÉES (dépôt public), 390 px tactile (iPhone : menu de partage avec fichiers,
// noté) et 1512 px (téléchargement), clair et sombre. Il exige :
//   C. la vue Republier d'Annonces : le conseil « À la main » en tête ; deux paires cochées ⇒
//      « À la main · 2 » en bouton PRINCIPAL, « Par VRM · 2 » en second ;
//   K. le kit : une carte par paire (N°, titre, description telle qu'elle partira avec le
//      N°42 en bas) ; « Copier » le N° ⇒ « N°42 » ; la description ⇒ son texte ; « Tout
//      copier » ⇒ les deux blocs dans l'ordre de ses clics ; « Photos » ⇒ les 2 photos
//      réglées envoyées à la galerie (iPhone) ou téléchargées (ordinateur) ;
//   P. « Pas à pas » ouvre la feuille en cinq étapes (« Paire 1/2 ») ; à l'étape Photos,
//      une photo préparée s'enregistre SEULE (VRM-42-02.jpg) ;
//   N. « Ouvrir Vinted » (kit) note le suivi des deux paires : la vue demande de désigner
//      la nouvelle annonce (« Reprendre ») — le N° ne suit que par son clic ;
//   F. rien n'est parti chez Vinted ; cibles de 44 px ; aucun débordement ; aucune erreur.
// §6.1 : sur le code d'avant, la vue n'a ni conseil ni « À la main » ⇒ rouge.
require('../_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 9937;
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s = Math.floor(auj / 1000);
// (18 déc.) Une photo INVENTÉE de taille réelle (600 × 750, texture et forme), comme republier-simple : depuis le filigrane
// OBLIGATOIRE (déc.), une image de 40 × 50 ne porte pas de marque relisible — la préparation restait « Pas vérifiée » et rien
// ne s'enregistrait (rouge avant ce lot, masqué par la vue disparue). L'aperçu réglé se mesure toujours sur un <img> réel.
const PNG = (() => {
  const zlib = require('zlib'); const W = 600, H = 750, k = 1;
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let q = 0; q < 8; q++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc((W * 3 + 1) * H); let g = 1234 + k * 977;
  const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
  const cx = W * 0.45, cy = H * 0.55, r = 190, teinte = [170, 40, 40];
  for (let y = 0; y < H; y++) { brut[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) {
    const o = y * (W * 3 + 1) + 1 + x * 3, dans = ((x - cx) ** 2) / (r * r * 2.2) + ((y - cy) ** 2) / (r * r * 0.45) < 1, semelle = dans && y > cy + r * 0.35;
    const fond = 224 + 14 * Math.sin(x / 41 + k) * Math.cos(y / 33) + (rnd() - 0.5) * 10;
    const c = semelle ? [240, 240, 236] : dans ? teinte.map((v) => v + 30 * Math.sin((x + y) / 7) + (rnd() - 0.5) * 24) : [fond, fond - 2, fond - 6];
    for (let i = 0; i < 3; i++) brut[o + i] = Math.max(0, Math.min(255, Math.round(c[i])));
  } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
})();
const ann = (id, o) => Object.assign({ id, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 10, favourite_count: 1, nPhotos: 2, descLen: 60, color1: 'Blanc', catalog_id: 1242, created_at_ts: s - 40 * 86400 }, o);
const ITEMS_111 = [
  ann(9102, { title: 'Salomon XT-6 blanc taille 40', brand_title: 'Salomon', size_title: '40' }),
  ann(9103, { title: 'Adidas Spezial noir taille 38', brand_title: 'Adidas', size_title: '38', price: { amount: '60.0', currency_code: 'EUR' } }),
];
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const MAIN = { vinted_annonce_numeros: { 9102: { numero: '42' }, 9103: { numero: '43' } }, vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: 'ab'.repeat(32), at: auj.toISOString() } };
const lignes = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items: ITEMS_111, pagination: { total_entries: ITEMS_111.length } } } },
  { id: 'coffre_111_9102', data: { title: 'Salomon XT-6 blanc taille 40', desc: 'Salomon XT-6 portées deux fois, boîte d’origine.', brand: 'Salomon', size: '40', etat: 'Très bon état', price: 49, photos: ['https://images1.vinted.net/t/a/f800/1.jpeg', 'https://images1.vinted.net/t/a/f800/2.jpeg'] } },
  { id: 'coffre_111_9103', data: { title: 'Adidas Spezial noir taille 38', desc: 'Spezial noires, semelle propre.\n\nq', brand: 'Adidas', size: '38', etat: 'Bon état', price: 60, photos: ['https://images1.vinted.net/t/b/f800/1.jpeg'] } },
];
const VERSION = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.322.0';
const PONT = (o) => {
  const post = (m) => window.postMessage(m, '*');
  window.__envois = [];
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, ext: 'banc-ext', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: '111', login: 'compte_test' }, cmds: {} } });
    if (d.__vmr === 'photo') post({ __vmr: 'photo:result', reqId: d.reqId, dataUrl: o.png });
    if (d.__vmr === 'cmd') {
      if (['republierVinted', 'recreerVinted', 'publierBrouillon'].includes(d.cmd)) window.__envois.push({ cmd: d.cmd, id: d.id || d.draftId });
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, etape: 'recent' } });
    }
  });
  post({ __vmr: 'ready', version: o.version });
};

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec un autre BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function contexte(b, vp, sombre) {
  const ctx = await b.newContext({ acceptDownloads: true, viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (sb && !localStorage.getItem('vinted_dark')) localStorage.setItem('vinted_dark', 'true'); } catch (_) {} }, sombre);
  await pg.addInitScript(PONT, { version: VERSION, png: 'data:image/png;base64,' + PNG.toString('base64') });
  // 390 tactile = iPhone : le menu de partage avec fichiers (noté) ; 1512 : aucun partage => téléchargement.
  await pg.addInitScript((tel) => { window.__partages = []; if (tel) { navigator.canShare = () => true; navigator.share = async (o) => { window.__partages.push((o.files || []).map((f) => f.name)); }; } else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} } }, vp.width < 600);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const t = r.request().resourceType();
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (t === 'image' && /vinted\.net/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    if (['image', 'media', 'font'].includes(t)) return r.abort();
    return r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 4000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); };
const attendre = async (pg, f, ms = 8000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const pressePapier = (pg) => pg.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (_) { return null; } });
const petitsDans = (pg, sel) => pg.$$eval(`${sel} button, ${sel} a[href]`, (l) => l.filter((x) => { if (x.closest('[hidden]')) return false; const r = x.getBoundingClientRect(); return r.height && r.height < 43.5; }).map((x) => (x.getAttribute('aria-label') || x.textContent || x.tagName).trim().slice(0, 24)));
const poseeLa = (pg, sel) => attendre(pg, `(() => { const f = document.querySelector(${JSON.stringify(sel)}); if (!f) return null; const r = f.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 150 && !document.getAnimations().some((a) => a.playState === 'running') ? 1 : null; })()`, 12000);

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      for (const sombre of [false, true]) {
        const T = `${vp.width}${sombre ? ' sombre' : ' clair'}`;
        if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
        const tel = vp.width < 600;
        const nomF = (x) => path.join(SHOTS, `republier-kit-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
        console.log(`── ${T}`);
        const { ctx, pg, errs } = await contexte(b, vp, sombre);
        try {
          // ── C : « À la main » conseillé, en tête ──
          // (18 déc.) La vue « Republier » d'Annonces (conseil en tête, « À la main · 2 » / « Par VRM · 2 », `?tab=republier`)
          // n'est plus rendue depuis l'Annonces v4 (tableau à l'ordinateur, « Actions » au téléphone) : ce banc ne l'ouvrait plus
          // (rouge avant ce lot). L'intention se juge où le choix vit aujourd'hui — deux annonces cochées ⇒ « Republier » ⇒ la
          // feuille du CHOIX pour 2 : « À la main » d'abord, disponible ; « Par VRM » en second groupe. Retiré : « un seul
          // " Tout décocher " » (la vue qui le portait n'existe plus).
          await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('[data-tt-ligne*="9102"], [data-eg-article="vinted#9102"], [data-eg-actions], [data-v4-rond="menu"]', { timeout: 30000 }).catch(() => {});
          await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
          await pg.waitForTimeout(1200);
          const coche = (id) => `[data-tt-ligne*="${id}"] input.n-tt-coche`;
          if (await pg.$(coche('9102'))) {
            for (const id of ['9102', '9103']) await pg.locator(coche(id)).first().check({ force: true, timeout: 5000 }).catch(() => {});
            await pg.waitForSelector('[data-tt-action-directe="recreer"]', { timeout: 8000 }).catch(() => {});
            if (!(await pg.$('[data-tt-action-directe="recreer"]'))) { await clic(pg, '[data-tt-action-bas]'); await pg.waitForSelector('[data-tt-action="recreer"]', { timeout: 6000 }).catch(() => {}); }
            for (let e = 0; e < 3 && !(await pg.$('[data-choix-republier]')); e++) { await pg.waitForTimeout(e ? 600 : 250); await clic(pg, '[data-tt-action-directe="recreer"], [data-tt-action="recreer"]'); await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 4000 }).catch(() => {}); }
          } else {
            if (!(await pg.locator('[data-eg-actions]:visible').count()) && await pg.locator('[data-v4-rond="menu"]:visible').count()) await clic(pg, '[data-v4-rond="menu"]');
            await pg.locator('[data-eg-actions]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
            await pg.locator('[data-eg-actions]:visible').first().click().catch(() => {});
            await pg.waitForTimeout(500);
            if (!(await pg.locator('[data-eg-action="recreer"]:visible').count())) { await pg.locator('[data-eg-avance]:visible').first().click().catch(() => {}); await pg.waitForTimeout(500); }
            await pg.locator('[data-eg-action="recreer"]:visible').first().click().catch(() => {});
            await pg.waitForSelector('[data-eg-article="vinted#9102"]', { timeout: 8000 }).catch(() => {});
            for (const id of ['9102', '9103']) { await pg.locator(`[data-eg-article="vinted#${id}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(250); }
            await attendre(pg, () => (document.querySelector('[data-eg-lancer="recreer"][data-eg-n="2"]') ? 1 : null), 6000);
            await pg.locator('[data-eg-lancer="recreer"]:visible').first().click().catch(() => {});
          }
          await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 8000 }).catch(() => {});
          const choix = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); if (!f) return null; const g = [...f.querySelectorAll('[data-choix-groupe]')].map((x) => x.getAttribute('data-choix-groupe')); const m = f.querySelector('[data-choix-republier-option="main"]'); return { n: f.getAttribute('data-choix-republier'), groupes: g.join(','), mainOk: m && m.getAttribute('data-choix-ok') }; });
          dit(choix && choix.n === '2' && /^main,auto/.test(choix.groupes) && choix.mainOk === '1', `C ${T} deux paires cochées ⇒ le choix pour 2 : « À la main » en tête, disponible ; « Par VRM » en second`, JSON.stringify(choix));
          await pg.waitForTimeout(600); await pg.screenshot({ path: nomF('1-vue') });
          // ── K : le kit ──
          await clic(pg, '[data-choix-republier-option="main"]');
          // (15 nov., parcours guidé) « À la main · 2 » ouvre la feuille guidée (« Paire 1/2 ») ; le kit
          // (toutes d'un coup) est à un toucher dedans : « Voir les 2 d'un coup ».
          await pg.waitForSelector('[data-repub-main="9102"] [data-main-toutes="2"]', { timeout: 8000 });
          await clic(pg, '[data-main-toutes="2"]');
          await pg.waitForSelector('[data-kit-main="2"]', { timeout: 8000 });
          await poseeLa(pg, '[data-kit-main]');
          const lu = await attendre(pg, () => { const l = [...document.querySelectorAll('[data-kit-paire]')]; return l.length === 2 && l.every((x) => x.getAttribute('data-kit-lue') === '1') ? l.map((x) => x.getAttribute('data-kit-paire')).join(',') : null; });
          dit(lu === '9102,9103', `K ${T} une carte par paire, dans l’ordre de ses clics, fiches lues`, lu);
          const desc1 = await pg.evaluate(() => (document.querySelector('[data-kit-paire="9102"] [data-kit-desc]') || {}).textContent || '');
          dit(/boîte d’origine\.\s+N°42$/.test(desc1), `K ${T} la description telle qu’elle partira (N°42 en bas, Réglages → Numéros)`, JSON.stringify(desc1.slice(-30)));
          await clic(pg, '[data-kit-copier-num="9102"]'); await pg.waitForTimeout(250);
          const cN = await pressePapier(pg);
          dit(cN === 'N°42', `K ${T} « Copier » le N° ⇒ « N°42 »`, JSON.stringify(cN));
          await clic(pg, '[data-kit-copier-desc="9103"]'); await pg.waitForTimeout(250);
          const cD = await pressePapier(pg);
          // (18 déc.) Décision de Julien du 1er déc. (src/republierReglages.js) : la lettre au hasard est RETIRÉE et « une lettre
          // d'avant n'est jamais retirée non plus » — la description part MOT POUR MOT. L'ancienne attente (« lettre retirée »)
          // contredisait cette décision ; le N° posé par la règle d'étiquette (desc_fin) reste exigé, une fois.
          dit(/^Spezial noires, semelle propre\.\n\n/.test(cD || '') && /\bq\b/.test(cD || '') && ((cD || '').match(/N°43/g) || []).length === 1, `K ${T} « Copier » la description ⇒ son texte mot pour mot (l’ancienne lettre gardée, décision du 1er déc.), le N°43 posé une fois`, JSON.stringify(cD));
          await clic(pg, '[data-kit-tout-copier]'); await pg.waitForTimeout(250);
          const cT = await pressePapier(pg) || '';
          dit(cT.indexOf('N°42 · Salomon') === 0 && cT.indexOf('N°43 · Adidas') > cT.indexOf('boîte d’origine'), `K ${T} « Tout copier » : N° + titre + description de chacune, dans l’ordre`, JSON.stringify(cT.slice(0, 40)));
          // Photos : préparer puis enregistrer (iPhone) ; ordinateur : téléchargées d'un coup.
          const dl = []; pg.on('download', (d) => dl.push(d.suggestedFilename()));
          await clic(pg, '[data-kit-photos="9102"]');
          if (tel) { await attendre(pg, () => /Enregistrer les 2/.test((document.querySelector('[data-kit-photos="9102"]') || {}).textContent || '') || null); await clic(pg, '[data-kit-photos="9102"]'); }
          const fait = await attendre(pg, () => (document.querySelector('[data-kit-photos="9102"]') || {}).getAttribute ? document.querySelector('[data-kit-photos="9102"]').getAttribute('data-kit-photos-fait') : null, 30000);   // (15 nov.) sous charge, la préparation de 2 photos dépasse 8 s
          const partages = await pg.evaluate(() => window.__partages);
          if (tel) dit(fait === 'partage' && partages.length === 1 && partages[0].join(',') === 'VRM-42-01.jpg,VRM-42-02.jpg', `K ${T} iPhone : les 2 photos réglées partent au menu de partage (« Enregistrer les images » ⇒ Photos)`, JSON.stringify({ fait, partages }));
          else { await pg.waitForTimeout(500); dit(fait === 'telecharge' && dl.join(',') === 'VRM-42-01.jpg,VRM-42-02.jpg', `K ${T} ordinateur : les 2 photos réglées téléchargées`, JSON.stringify({ fait, dl })); }
          const p1 = await petitsDans(pg, '[data-kit-main]');
          // (15 nov.) §7 : 44 px AU DOIGT ; à la souris (1512) le bouton fait 32 px depuis le Studio (rouge déjà sur ea152a4b).
          if (tel) dit(!p1.length, `F ${T} cibles ≥ 44 px (kit)`, p1.join(' | '));
          await pg.waitForTimeout(400); await pg.screenshot({ path: nomF('2-kit') });
          // ── (11 nov., lot DJ8) E : les gestes de chaque carte dans l'ORDRE où il les fait ──
          const ordre = await pg.evaluate(() => [...document.querySelectorAll('[data-kit-paire="9102"] [data-kit-etape]')].map((x) => x.getAttribute('data-kit-etape')).join(','));
          dit(ordre === 'photos,vinted,coller', `E ${T} chaque carte : 1 photos · 2 Vinted · 3 coller N° et description`, ordre);
          // « Vinted ↗ » d'UNE carte note le suivi de CETTE paire seulement. (18 déc.) Les photos enregistrées juste avant ont déjà
          // pu ouvrir le suivi de la 1re (photosAt) : on juge ce que CE toucher ajoute (le suivi `at` de Vinted ouvert).
          const ouvertsAvant = await pg.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); return Object.keys(v).filter((k) => v[k] && v[k].at); } catch (_) { return []; } });
          const [pop1] = await Promise.all([pg.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), clic(pg, '[data-kit-ouvrir-paire="9103"]')]);
          if (pop1) await pop1.close().catch(() => {});
          const un = await pg.evaluate(async (av) => { for (let i = 0; i < 40; i++) { try { const v = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); const n = Object.keys(v).filter((k) => v[k] && v[k].at && !av.includes(k)); if (n.length) { await new Promise((r) => setTimeout(r, 400)); const v2 = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); return Object.keys(v2).filter((k) => v2[k] && v2[k].at && !av.includes(k)).sort().join(','); } } catch (_) {} await new Promise((r) => setTimeout(r, 200)); } return null; }, ouvertsAvant);
          dit(un === '9103', `E ${T} « Vinted ↗ » d’une carte : le suivi de CETTE paire seulement (par son identifiant)`, un);
          // (11 nov., « gagner du temps ») le même clic a COPIÉ la description de CETTE paire.
          const descAttendue = await pg.evaluate(() => { const d = document.querySelector('[data-kit-paire="9103"] [data-kit-desc]'); return d ? d.innerText.trim() : null; });
          const pp = await pressePapier(pg);
          const copieOk = await pg.getAttribute('[data-kit-ouvrir-paire="9103"]', 'data-kit-ouvrir-copie');
          const lue9103 = await pg.getAttribute('[data-kit-paire="9103"]', 'data-kit-lue');
          dit(lue9103 === '1' && copieOk === '1' && pp != null && descAttendue && pp.trim() === descAttendue, `E ${T} « Vinted ↗ » copie aussi la description de cette paire (un geste de moins)`, { copieOk, pp: pp && pp.slice(0, 60), descAttendue: descAttendue && descAttendue.slice(0, 60) });
          // ── N : « Ouvrir Vinted » note le suivi ──
          const [pop] = await Promise.all([pg.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), clic(pg, '[data-kit-ouvrir-vinted]')]);
          if (pop) await pop.close().catch(() => {});
          const suivi = await attendre(pg, () => { try { const v = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); return v['9102'] && v['9103'] ? Object.keys(v).sort().join(',') : null; } catch (_) { return null; } });
          dit(suivi === '9102,9103', `N ${T} « Ouvrir Vinted » note le suivi des deux paires (par leur identifiant)`, suivi);
          // ── P : pas à pas, une photo seule ──
          await clic(pg, '[data-kit-pas-a-pas]');
          await pg.waitForSelector('[data-repub-main="9102"]', { timeout: 8000 });
          await poseeLa(pg, '[data-repub-main]');
          dit((await pg.getAttribute('[data-repub-main]', 'data-main-rang')) === '1/2' && !(await pg.$('[data-kit-main]')), `P ${T} « Pas à pas » : la feuille pas à pas, « Paire 1/2 », le kit fermé`);
          // (18 déc., écran simple) plus d'onglet « Photos » à ouvrir : elles sont le pas 1 ; déjà enregistrées (parties seules juste
          // après son toucher), la rangée « Photos enregistrées » les rouvre.
          if (await pg.$('[data-repub-main] [data-rgs-voir-photos="0"]')) { await clic(pg, '[data-repub-main] [data-rgs-voir-photos="0"]'); await pg.waitForTimeout(400); }
          // (23 nov., Julien : « Une seule ? Touche son bouton sur la photo » — confus) Une photo seule : retirer l'autre
          //  d'un toucher dans la grille, puis LE bouton du pied ⇒ seule la 2e part (VRM-42-01.jpg : la 1re de celles qui restent).
          await attendre(pg, () => document.querySelector('[data-repub-main] [data-rg-photo-choix="0"]') ? 1 : null);
          await clic(pg, '[data-repub-main] [data-rg-photo-choix="0"]');
          await attendre(pg, () => { const x = document.querySelector('[data-repub-main] [data-main-telecharger]'); return x && x.getAttribute('data-rg-photos-pretes') === '1' ? 1 : null; }, 20000);
          const avant = dl.length, avantP = (await pg.evaluate(() => window.__partages.length));
          await clic(pg, '[data-repub-main] [data-rg-pied] [data-main-telecharger]');
          await pg.waitForTimeout(800);
          const une = await pg.evaluate(() => ({ p: window.__partages.slice(-1)[0] || [], tuile: !!document.querySelector('[data-repub-main] [data-rg-photo] [data-main-photo-une]') }));
          const seule = tel ? (await pg.evaluate(() => window.__partages.length)) === avantP + 1 && une.p.join(',') === 'VRM-42-01.jpg' : dl.slice(avant).join(',') === 'VRM-42-01.jpg';
          dit(seule && !une.tuile, `P ${T} une photo seule : l’autre retirée d’un toucher, puis le bouton du pied (aucun bouton posé sur la tuile)`, JSON.stringify({ une, dl: dl.slice(avant) }));
          const p2 = await petitsDans(pg, '[data-repub-main]');
          if (tel) dit(!p2.length, `F ${T} cibles ≥ 44 px (photos)`, p2.join(' | '));
          await pg.screenshot({ path: nomF('3-photo-seule') });
          await clic(pg, '[data-repub-main] button[aria-label="Fermer"]');
          await pg.waitForTimeout(400);
          // Retiré le 18 déc. : « la vue demande de désigner les deux nouvelles annonces (" Reprendre ") » et « le conseil passe
          // avant les suivis » — la vue « Republier » qui les portait n'est plus rendue (Annonces v4). Ce qu'ils gardaient reste
          // exigé ailleurs : les deux suivis notés (N, ci-dessus) ; la feuille d'un suivi revient à SON pas (reprise-rechargement
          // R3) ; le N° ne suit QUE par une identité (sa marque) ou SA réponse « C'est elle ? Oui » (republier-main-candidates :
          // une ressemblance seule n'est jamais reliée).
          const suivisN = await pg.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}'); return ['9102', '9103'].filter((id) => v[id] && !v[id].nouvelId).length; } catch (_) { return -1; } });
          dit(suivisN === 2, `N ${T} les deux suivis attendent leur nouvelle annonce : aucun N° passé sans identité ni son clic`, String(suivisN));
          await pg.screenshot({ path: nomF('4-suivis') });
          dit((await pg.evaluate(() => window.__envois.length)) === 0, `F ${T} rien n’est parti chez Vinted (c’est lui qui publie)`);
          const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          dit(deb <= 1, `F ${T} aucun débordement horizontal`, deb);
          dit(!errs.length, `F ${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } catch (e) { dit(false, `${T} le parcours s’arrête`, e.message.split('\n')[0]); await pg.screenshot({ path: nomF('erreur') }).catch(() => {}); }
        await ctx.close();
      }
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\nKO  ${ko} contrôle(s) rouge(s) — captures : ${SHOTS}` : `\nOK  à la main conseillé, kit de plusieurs annonces — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
