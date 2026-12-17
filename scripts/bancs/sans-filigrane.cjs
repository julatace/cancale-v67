// ════════════════════════════════════════════════════════════════════════════
//  BANC — « PUBLIÉE SANS LE FILIGRANE VRM · N° 281 ? » (13 déc. 2026, lot sans-filigrane)
//  Julien : « quand VRM reconnaît qu'on a publié une annonce sans qu'elle passe par le filigrane VRM, je veux qu'elle le
//  dise et qu'elle propose un numéro … La personne dit oui ou non … si elle met 280 et qu'il est déjà pris, VRM lui dit
//  et lui propose autre chose. »
//  La vraie app construite (dist/), données INVENTÉES : une annonce lue SANS filigrane (`photo_marque_111.payload.sans`),
//  N° 127 en ligne, 280 déjà servi (pool). 390 tactile et 1512, clair et sombre.
//    S1 aucun N° posé tout seul à l'annonce sans filigrane (avant : un N° neuf sans rien dire) ;
//    S2 Ma journée le dit (« Publiée sans filigrane : un N° ? ») ; la feuille montre l'article, « Publiée sans le filigrane
//       VRM », le N° proposé (le prochain libre : 281), « Oui, N° 281 », « Non, je choisis » ;
//    S3 « Non » ⇒ son N° : « 280 » ⇒ « Le N° 280 est déjà pris » et « Prendre le N° 281 » ; « B12 » ⇒ ancien N° refusé ;
//    S4 un N° libre (« 300 ») ⇒ attribué : rangé dans `vrm_sans_filigrane_reponses`, posé sur l'annonce par la numérotation ;
//    S5 « Oui » au N° proposé ⇒ ce N° posé ; un plein par écran, rien ne déborde, aucune erreur.
//  §6.1 : sur le code d'avant, S1 est rouge (le N° 281 est posé seul) et S2 à S5 aussi (aucun `data-sans-filigrane`).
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
const VIEILLE = ann(9210, { title: 'Nike Air Max 90 blanc taille 42', photo: SIX[0], photoCount: 6, created_at_ts: s - 86400 * 3 });
// La nouvelle annonce publiée depuis l'appli Vinted, SANS passer par le filigrane VRM (l'extension a lu ses 6 photos : aucune marque).
const SANS = ann(9400, { title: 'Asics Gel Lyte III gris taille 43', brand_title: 'Asics', photo: 'https://images1.vinted.net/t/r/f800/3.jpeg', photoCount: 6, created_at_ts: s - 600 });
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// N° déjà donnés : 127 (en ligne), 280 (une vente passée, au pool) — « 280 » doit être refusé.
const etat = { ecrites: new Map(), posts: [] };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' } }, vinted_used_numeros: [127, 280], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: 'ab'.repeat(32), at: auj.toISOString() }, ...(etat.reponses ? { vrm_sans_filigrane_reponses: etat.reponses } : {}) });
const lignes = () => [
  { id: 'main', data: MAIN() },
  { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: [VIEILLE, SANS], pagination: { total_entries: 2 } } } },
  { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois.', photos: SIX }, 9400: { description: 'Gel Lyte III portées deux fois.', photos: SIX } } },
  // (17 déc., ci-vrai-design) Un vendeur RÉEL a ses ventes, ses achats et sa boîte LUS (vides ici). Sans eux, le vrai Aujourd'hui
  // (src/natif/ecrans/Aujourdhui.jsx) attend ses lectures et ne publie jamais « À régler » (où vit cette question depuis le 19 nov.) :
  // une fiction du banc. Mesuré : avec ces trois lignes, la publication porte « sans-filigrane » (onglet Annonces).
  { id: 'harvest_111_orders_sold', data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
  { id: 'harvest_111_inbox', data: { capturedAt: new Date().toISOString(), payload: { conversations: [] } } },
  { id: 'photo_marque_111', data: { type: 'photo_marques', payload: { version: 1, marques: {}, sans: { 9400: new Date().toISOString() }, photos: { 9400: { a: '', b: '' } } } } },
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

const lsNum = (pg) => ls(pg, 'vinted_annonce_numeros').then((x) => (x && x[9400] && x[9400].numero) || '');
(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const seul = process.env.BANC_SEUL || '';
  for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 390, height: 844 }, false, '390-clair'], [{ width: 1512, height: 945 }, false, '1512-clair'], [{ width: 1512, height: 945 }, true, '1512-sombre']]) {
    if (seul && seul !== nom) continue;
    console.log(`\n── ${nom}`);
    for (const parcours of ['choisir', 'oui']) {
      etat.reponses = null; etat.ecrites.clear();
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        let job = await attendre(pg, () => !!document.querySelector('[data-job="sans-filigrane"], [data-v2-ecran="aujourdhui"]'), 30000);
        // (17 déc., ci-vrai-design) Dans le VRAI design, Aujourd'hui n'a plus de liste « À faire » : ses groupes sont PUBLIÉS
        // (src/designV2/aRegler.js) et vivent en tête de LEUR onglet — « sans-filigrane » ⇒ Annonces (« À régler »). Le banc attend
        // la publication, va dans Annonces et y cherche la rangée : la même question, à l'endroit où le vendeur la trouve.
        const vrai = await pg.evaluate(() => !document.querySelector('[data-job="sans-filigrane"]') && !!document.querySelector('[data-v2-ecran="aujourdhui"]'));
        if (vrai) {
          await attendre(pg, () => Object.keys(localStorage).some((k) => k.startsWith('vrm_a_regler_v1') && /"sans-filigrane"/.test(localStorage.getItem(k) || '')), 30000);
          await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' })));
          // « À régler » est replié quand rien ne presse : le vendeur le touche pour l'ouvrir — le banc fait CE toucher.
          await attendre(pg, () => !!document.querySelector('[data-v2-regler="annonces"]'), 20000);
          if (await pg.$('[data-v2-regler="annonces"][data-v2-regler-ouvert="0"]')) await clic(pg, '[data-v2-regler="annonces"] .n-groupe-repli');
          job = await attendre(pg, () => !!document.querySelector('[data-v2-regler-groupe="sans-filigrane"]'), 20000);
        } else job = await pg.evaluate(() => !!document.querySelector('[data-job="sans-filigrane"]'));
        dit(!!job, `${nom} ${parcours} : S2 ${vrai ? 'Annonces · À régler' : 'Ma journée'} dit « Publiée sans filigrane : un N° ? »`);
        dit(!(await lsNum(pg)), `${nom} ${parcours} : S1 aucun N° posé tout seul à l'annonce sans filigrane`, await lsNum(pg));
        if (parcours === 'choisir') await pg.screenshot({ path: path.join(SHOTS, `sf-0-journee-${nom}.png`) });
        await clic(pg, vrai ? '[data-v2-regler-groupe="sans-filigrane"]' : '[data-job="sans-filigrane"] button, button[data-job="sans-filigrane"]');
        const F = '[data-sans-filigrane="9400"]';
        const ouv = await attendre(pg, (f) => !!document.querySelector(f), 8000, F);
        dit(!!ouv, `${nom} ${parcours} : S2 la feuille s'ouvre sur CETTE annonce`);
        const prop = await pg.$eval(`${F} [data-sf-propose]`, (x) => x.dataset.sfPropose).catch(() => '');
        const txt = await pg.$eval(F, (x) => x.innerText).catch(() => '');
        // (13 déc., finition) « sans filigrane » est dit par le titre de la feuille ; la RAISON est sur la carte de l'article (`data-sf-dit`).
        const raison = await pg.$eval(`${F} [data-sf-dit]`, (x) => x.textContent.trim()).catch(() => '');
        dit(prop === '281' && /Publiée sans filigrane/.test(txt) && raison.length > 0 && /Asics Gel Lyte/.test(txt) && await pg.$(`${F} [data-sf-oui="281"]`) && await pg.$(`${F} [data-sf-non]`),
          `${nom} ${parcours} : S2 l'article, « Publiée sans filigrane » et sa raison, N° 281 proposé, Oui / Non`, { prop, raison });
        dit((await pleinsVus(pg, F)).length === 1 && !(await deborde(pg)), `${nom} ${parcours} : S5 un plein, rien ne déborde`, await pleinsVus(pg, F));
        if (parcours === 'choisir') {
          await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(SHOTS, `sf-1-question-${nom}.png`) });
          await clic(pg, `${F} [data-sf-non]`);
          await pg.fill(`${F} [data-sf-saisie]`, '280');
          await clic(pg, `${F} [data-sf-attribuer]`);
          const refus = await attendre(pg, (f) => { const r = document.querySelector(f + ' [data-sf-refus]'); return r ? { r: r.dataset.sfRefus, t: r.innerText, p: (document.querySelector(f + ' [data-sf-prendre]') || {}).dataset?.sfPrendre } : null; }, 4000, F);
          dit(refus && refus.r === 'pris' && /280 est déjà pris/.test(refus.t) && refus.p === '281', `${nom} : S3 « 280 » ⇒ « Le N° 280 est déjà pris » et « Prendre le N° 281 »`, refus);
          await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `sf-2-pris-${nom}.png`) });
          await pg.fill(`${F} [data-sf-saisie]`, 'B12');
          await clic(pg, `${F} [data-sf-attribuer]`);
          const arch = await pg.$eval(`${F} [data-sf-refus]`, (x) => x.dataset.sfRefus).catch(() => '');
          dit(arch === 'archive', `${nom} : S3 « B12 » ⇒ un ancien N°, jamais redonné`, arch);
          await pg.fill(`${F} [data-sf-saisie]`, '300');
          await clic(pg, `${F} [data-sf-attribuer]`);
        } else {
          await clic(pg, `${F} [data-sf-oui]`);
        }
        const attendu = parcours === 'choisir' ? '300' : '281';
        const rep = await attendre(pg, () => { try { const x = JSON.parse(localStorage.getItem('vrm_sans_filigrane_reponses') || 'null'); return x && x[9400]; } catch (_) { return null; } }, 4000);
        dit(rep && rep.choix === 'oui' && rep.numero === attendu, `${nom} ${parcours} : S4 SA réponse rangée (N° ${attendu})`, rep);
        const pose = await attendre(pg, () => { try { const x = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || 'null'); return x && x[9400] && x[9400].numero; } catch (_) { return null; } }, 15000);
        dit(pose === attendu, `${nom} ${parcours} : S4 le N° ${attendu} est posé sur l'annonce par la numérotation`, pose);
        const plusDeJob = await attendre(pg, () => !document.querySelector('[data-job="sans-filigrane"], [data-v2-regler-groupe="sans-filigrane"]'), 8000);
        dit(!!plusDeJob, `${nom} ${parcours} : la question disparaît de Ma journée`);
        if (parcours === 'choisir') await pg.screenshot({ path: path.join(SHOTS, `sf-3-fait-${nom}.png`) });
        dit(!errs.length, `${nom} ${parcours} : aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${nom} ${parcours} : a levé`, String(e && e.message || e).slice(0, 300)); }
      await ctx.close();
    }
  }
  await b.close(); srv.close();
  console.log(ko ? `\n❌ ${ko} rouge(s) — captures : ${SHOTS}` : `\n✅ tout est vert — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
