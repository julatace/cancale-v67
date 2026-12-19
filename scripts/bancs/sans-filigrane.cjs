// ════════════════════════════════════════════════════════════════════════════
//  BANC — UNE ANNONCE PUBLIÉE SANS LE FILIGRANE VRM : SON N° EST POSÉ TOUT SEUL (17 déc. 2026)
//  Julien, 17 déc., mot pour mot : « N° posé tout seul » (remplace la question du 13 déc., « VRM propose le N° 281 / Oui /
//  Non, je choisis », et suit sa règle du 11 déc. : aucune invitation à écrire un N°). C'est un CHANGEMENT DE PRODUIT qu'il a
//  décidé, pas un banc affaibli : le banc juge la nouvelle règle, et il est rouge sur le code d'avant (la question, aucun N°).
//  La vraie app construite (dist/), données INVENTÉES : 9400 lue SANS filigrane (`photo_marque_111.payload.sans`) et sans N° ;
//  9500 lue sans filigrane mais qui PORTE déjà le N° 150 ; 9210 porte le N° 127 ; 280 déjà servi (pool). 390 tactile et 1512,
//  clair et sombre ; le vrai design par défaut (et le DOM d'avant si `BANC_DESIGN_V2=ancien`).
//    S1 9400 reçoit le prochain N° libre — 281 (du plus haut, jamais un trou, §5 (a)) — sans rien demander, marqué
//       `sansFiligrane` (jamais repris ensuite par une marque) et pas « posé à la main » ;
//    S2 un N° déjà posé ne change jamais : 9500 garde 150, 9210 garde 127 ;
//    S3 aucune question : ni « Publiée sans filigrane : un N° ? » (Ma journée, ni « À régler » publié pour Annonces), ni la
//       feuille (`data-sans-filigrane`), ni « VRM propose » ;
//    S4 posé UNE fois : après un rechargement (une autre passe de la numérotation), 9400 garde 281, le pool porte 281 une
//       fois et aucun autre N° neuf n'a été pris (282 absent) ;
//    S5 le N° se lit sur l'article dans Annonces (sa rangée dit 281) ; rien ne déborde, aucune erreur ;
//    S6 (390 sombre) SA réponse d'avant le 17 déc. (« oui, le 300 ») reste sa saisie : 300 posé, rien demandé.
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
const DEJA = ann(9500, { title: 'Puma Suede noir taille 41', brand_title: 'Puma', photo: 'https://images1.vinted.net/t/r/f800/4.jpeg', photoCount: 6, created_at_ts: s - 900 });
const VIEILLE = ann(9210, { title: 'Nike Air Max 90 blanc taille 42', photo: SIX[0], photoCount: 6, created_at_ts: s - 86400 * 3 });
// La nouvelle annonce publiée depuis l'appli Vinted, SANS passer par le filigrane VRM (l'extension a lu ses 6 photos : aucune marque).
const SANS = ann(9400, { title: 'Asics Gel Lyte III gris taille 43', brand_title: 'Asics', photo: 'https://images1.vinted.net/t/r/f800/3.jpeg', photoCount: 6, created_at_ts: s - 600 });
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// N° déjà donnés : 127 et 150 (en ligne), 280 (une vente passée, au pool) — le prochain libre est 281.
const etat = { ecrites: new Map(), posts: [] };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9500: { numero: '150' } }, vinted_used_numeros: [127, 150, 280], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: 'ab'.repeat(32), at: auj.toISOString() }, ...(etat.reponses ? { vrm_sans_filigrane_reponses: etat.reponses } : {}) });
const lignes = () => [
  { id: 'main', data: MAIN() },
  { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: [VIEILLE, SANS, DEJA], pagination: { total_entries: 3 } } } },
  { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois.', photos: SIX }, 9400: { description: 'Gel Lyte III portées deux fois.', photos: SIX }, 9500: { description: 'Suede porté une fois.', photos: SIX } } },
  // (17 déc., ci-vrai-design) Un vendeur RÉEL a ses ventes, ses achats et sa boîte LUS (vides ici). Sans eux, le vrai Aujourd'hui
  // (src/natif/ecrans/Aujourdhui.jsx) attend ses lectures et ne publie jamais « À régler » (où vit cette question depuis le 19 nov.) :
  // une fiction du banc (S3 juge aussi cette publication).
  { id: 'harvest_111_orders_sold', data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
  { id: 'harvest_111_inbox', data: { capturedAt: new Date().toISOString(), payload: { conversations: [] } } },
  { id: 'photo_marque_111', data: { type: 'photo_marques', payload: { version: 1, marques: {}, sans: { 9400: new Date().toISOString(), 9500: new Date().toISOString() }, photos: { 9400: { a: '', b: '' }, 9500: { a: '', b: '' } } } } },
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

const fiches = (pg) => ls(pg, 'vinted_annonce_numeros').then((x) => x || {});
const QUESTION = () => {
  const t = document.body ? document.body.innerText : '';
  const pub = Object.keys(localStorage).filter((k) => k.startsWith('vrm_a_regler_v1')).map((k) => localStorage.getItem(k) || '').join(' ');
  return { job: !!document.querySelector('[data-job="sans-filigrane"], [data-v2-regler-groupe="sans-filigrane"]'), feuille: !!document.querySelector('[data-sans-filigrane]'),
    propose: /VRM propose|Publiée sans filigrane : un N°/.test(t), publie: /"sans-filigrane"/.test(pub) };
};
(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const seul = process.env.BANC_SEUL || '';
  for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 390, height: 844 }, false, '390-clair'], [{ width: 1512, height: 945 }, false, '1512-clair'], [{ width: 1512, height: 945 }, true, '1512-sombre']]) {
    if (seul && seul !== nom) continue;
    console.log(`\n── ${nom}`);
    for (const parcours of nom === '390-sombre' ? ['seul', 'reponse'] : ['seul']) {
      etat.reponses = parcours === 'reponse' ? { 9400: { choix: 'oui', numero: '300', at: '2026-12-14T10:00:00.000Z' } } : null; etat.ecrites.clear();
      const attendu = parcours === 'reponse' ? '300' : '281';
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        const pose = await attendre(pg, () => { try { const x = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || 'null'); return x && x[9400] && x[9400].numero; } catch (_) { return null; } }, 30000);
        const f = await fiches(pg); const e = f[9400] || {};
        if (parcours === 'seul') {
          dit(pose === '281', `${nom} : S1 9400 (sans filigrane) reçoit tout seul le prochain N° libre, 281`, pose || '');
          dit(e.sansFiligrane === true && !e.manuelAt, `${nom} : S1 marqué « sans filigrane », pas « posé à la main »`, { sansFiligrane: e.sansFiligrane, manuelAt: e.manuelAt || null });
        } else {
          dit(pose === '300' && !!e.manuelAt, `${nom} : S6 SA réponse d'avant (« oui, le 300 ») reste sa saisie — 300 posé`, { numero: pose, manuelAt: e.manuelAt || null });
        }
        dit((f[9500] || {}).numero === '150' && (f[9210] || {}).numero === '127', `${nom} ${parcours} : S2 un N° déjà posé ne change jamais (9500 = 150, 9210 = 127)`, { 9500: (f[9500] || {}).numero, 9210: (f[9210] || {}).numero });
        // La publication d'Aujourd'hui (vrai design) arrive avec ses lectures : elle ne doit porter aucune question.
        await attendre(pg, () => Object.keys(localStorage).some((k) => k.startsWith('vrm_a_regler_v1')) || !!document.querySelector('[data-job]'), 20000);
        await pg.waitForTimeout(1500);
        const q1 = await pg.evaluate(QUESTION);
        dit(!q1.job && !q1.feuille && !q1.propose && !q1.publie, `${nom} ${parcours} : S3 Ma journée ne demande rien (ni rangée, ni feuille, ni « VRM propose », ni « À régler » publié)`, q1);
        if (parcours === 'seul') await pg.screenshot({ path: path.join(SHOTS, `sf-journee-${nom}.png`) });
        // S4 : une autre passe (rechargement) ne pose rien de plus.
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await attendre(pg, () => !!document.querySelector('[data-v2-ecran], [data-job], .vrm-fu-journee'), 20000);
        await pg.waitForTimeout(5000);
        const f2 = await fiches(pg);
        const pool = (await ls(pg, 'vinted_used_numeros')) || [];
        const nPool = (n) => pool.filter((x) => String(x) === n).length;
        const neufs = Object.entries(f2).filter(([id]) => !['9210', '9400', '9500'].includes(id)).length;
        dit((f2[9400] || {}).numero === attendu && neufs === 0 && (parcours === 'reponse' || (nPool('281') <= 1 && nPool('282') === 0)), `${nom} ${parcours} : S4 posé UNE fois (rechargé : ${attendu} gardé, 281 au pool au plus une fois, 282 jamais pris)`, { numero: (f2[9400] || {}).numero, n281: nPool('281'), n282: nPool('282'), autres: neufs });
        // S5 : le N° se lit sur l'article, dans Annonces ; et là non plus, aucune question.
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' })));
        const ligne = await attendre(pg, (n) => [...document.querySelectorAll('body *')].some((x) => x.childElementCount < 40 && x.getClientRects().length && /Asics Gel Lyte/.test(x.innerText || '') && new RegExp('\\b' + n + '\\b').test(x.innerText || '') && (x.innerText || '').length < 260), 20000, attendu);
        dit(!!ligne, `${nom} ${parcours} : S5 la rangée de l'article dans Annonces dit son N° ${attendu}`);
        const q2 = await pg.evaluate(QUESTION);
        dit(!q2.job && !q2.feuille && !q2.propose, `${nom} ${parcours} : S3 Annonces ne demande rien non plus`, q2);
        dit(!(await deborde(pg)), `${nom} ${parcours} : rien ne déborde`);
        if (parcours === 'seul') await pg.screenshot({ path: path.join(SHOTS, `sf-annonces-${nom}.png`) });
        dit(!errs.length, `${nom} ${parcours} : aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${nom} ${parcours} : a levé`, String(e && e.message || e).slice(0, 300)); }
      await ctx.close();
    }
  }
  await b.close(); srv.close();
  console.log(ko ? `\n❌ ${ko} rouge(s) — captures : ${SHOTS}` : `\n✅ tout est vert — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
