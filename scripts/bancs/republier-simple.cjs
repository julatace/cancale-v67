const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » SIMPLE (17 déc. 2026, republier-simple) — Julien : « fais comme les apps d'iPhone […] des choses
//  simples, sans trop de mots ». La vraie app construite (dist/), données INVENTÉES (l'infrastructure de republier-modes.cjs).
//    S1 la feuille montre l'article (photo en grand + N°) ;
//    S2 « En ligne → en ligne » : un ÉCRAN de confirmation qui dessine l'ordre coffre → brouillon → suppression → en ligne,
//       rien ne part avant SON toucher, « Retour » ne lance rien ;
//    S3 un seul plein, cibles 44 px, une phrase de 8 mots au plus ;
//    S4 confirmé : UNE commande, la feuille passe au suivi ;
//    S5 le suivi par article ne dit « Fait » que quand la COMMANDE le dit (attente → pris → fait servis), « Fermer » ne renvoie rien ;
//    S6–S7 à la main : la photo en grand + « Modifier » (une touche) ; maintenir-glisser une photo en couverture ; l'éditeur plein écran (un plein, 44 px), redresser ⇒ aucun coin blanc,
//       filtre, « Voir le filigrane » le dessine (aperçu seul : il ne s'enlève pas), la grille des tiers seulement sur
//       Recadrer, « OK » garde le réglage ;
//    S8–S9 rien ne déborde, aucune erreur de page.
//  Captures (SHOTS) : republier-simple-{390|1512}-{clair|sombre}-{1-choix,2-confirmer,3-suivi-file,4-suivi-encours,5-suivi-fait,
//    6-main-photo,7-editeur-ajuster,8-editeur-recadrer,9-editeur-filtres-filigrane,10-main-apres}.png.
//  §6.1 : sur origin/main, S1, S2, S4–S7 sont rouges (ni tête, ni écran de confirmation, ni suivi, ni éditeur).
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
// (17 déc., repris de republier-feuille, retiré) Une annonce MASQUÉE (toujours chez lui) et une dont VRM n'a que la
// vignette : la fiche (5 photos) n'arrive qu'après « Ouvrir sur Vinted » (l'extension la range).
const MASQ = ann(9220, { title: 'Asics Gel-Kayano 14 argent taille 41', brand_title: 'Asics', size_title: '41', is_hidden: true, photo: 'https://images1.vinted.net/t/r/f800/1.jpeg', photoCount: 2, nPhotos: 2 });
const CINQ = Array.from({ length: 5 }, (_, i) => `https://images1.vinted.net/t/r/f800/${500 + i}.jpeg`);
const A5 = ann(9221, { title: 'New Balance 550 blanc vert taille 43', brand_title: 'New Balance', size_title: '43', photo: CINQ[0], photoCount: 5, nPhotos: 5 });
// (17 déc., repris de republier-guide P, retiré) Une fiche « À publier » N°45 (inventée), publiée à la main.
const FICHE = { id: 'fiche-banc-1', numero: '45', titre: 'Asics Gel-1130 argent taille 41', prix: 70, description: 'Neuves, jamais portées.', marque: 'Asics', taille: '41', etat: 'Neuf avec étiquette', couleur: 'Argent', photos: ['https://images1.vinted.net/t/r/f800/3.jpeg'], creeAt: auj.toISOString(), origine: 'dupliquer' };
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }, { id: 2, vinted_user_id: '222', login: 'compte_deux', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const CLE = 'ab'.repeat(32);
const etat = { phase: 1, ecrites: new Map(), marqueId: null, posts: [], connecte: false, attente: false, ficheCinq: false };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.phase === 3 ? [VIEILLE, ...ANN_N] : etat.phase === 4 ? [VIEILLE, MASQ, A5] : [VIEILLE], pagination: { total_entries: etat.phase === 3 ? 5 : etat.phase === 4 ? 3 : 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: (etat.phase === 1 || etat.phase === 5) ? [] : [NOUVELLE, JUMELLE], pagination: { total_entries: (etat.phase === 1 || etat.phase === 5) ? 0 : 2 } } } },
    { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', photos: SIX }, ...Object.fromEntries(NOMBRES.map((n, k) => [9301 + k, { description: `Gel portées une fois, ${n} photos, boîte d’origine.`, photos: PHOTOS_N(n, k + 1) }])) } },
    { id: 'coffre_111_9210', data: { title: 'Nike Air Max 90 blanc taille 42', desc: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: 79, photos: SIX } },
  ];
  // Phase 2 : l'extension a lu la marque sur la nouvelle annonce (compte 222) ; la jumelle porte un AUTRE identifiant.
  if (etat.phase === 2 && etat.marqueId) l.push({ id: 'photo_marque_222', data: { type: 'photo_marques', payload: { version: 1, marques: { 9290: 'k' + etat.marqueId, 9291: 'k' + ((etat.marqueId % 1000000) + 7) } } } });
  // (15 déc., republier-modes) CONNECTÉ : un ordinateur allumé (la forme de `publierPresence`) a le compte 111 dans son onglet,
  // extension 5.663.0 (`repubmodes`). À VALIDER : le coffre d'une autre annonce (9302, N° 132) porte un brouillon « En ligne →
  // brouillon » prêt, l'ancienne pas retirée — la forme écrite par `recreerParRequetes` (attente, publier faux, fait).
  if (etat.connecte) l.push({ id: 'presence_aaaaaaaaaaaaaaaa', data: { v: 1, at: new Date().toISOString(), atMs: Date.now(), ver: '5.663.0', code: '5.663.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: '111', nom: 'compte_principal' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  if (etat.attente) l.push({ id: 'coffre_111_9302', data: { id: '9302', uid: '111', title: 'Asics Gel 6 photos taille 41', price: 79, photos: PHOTOS_N(6, 2),
    versBrouillon: { etat: 'fait', attente: true, publier: false, supprime: false, draftId: '88001', titre: 'Asics Gel 6 photos taille 41', prix: 74, num: '132', uid: '111', methode: 'requetes', majAt: new Date(Date.now() - 600000).toISOString() } } });
  if (etat.phase === 5) { const m = l.find((x) => x.id === 'main'); if (m) m.data = { ...m.data, vinted_used_numeros: [...m.data.vinted_used_numeros, 45], vrm_fiches_neuves: { [FICHE.id]: FICHE } }; }
  if (etat.phase === 4) {
    const d = l.find((x) => x.id === 'vinted_item_details'); if (d && etat.ficheCinq) d.data = { ...d.data, 9221: { description: 'NB 550 jamais portées.', photos: CINQ } };
    // l'annonce ouverte sur Vinted, l'extension range aussi sa fiche (coffre) : la description d'où part le texte à copier
    if (etat.ficheCinq) l.push({ id: 'coffre_111_9221', data: { title: 'New Balance 550 blanc vert taille 43', desc: 'NB 550 jamais portées.', brand: 'New Balance', size: '43', etat: 'Très bon état', price: 79, photos: CINQ } });
    l.push({ id: 'coffre_111_9220', data: { title: 'Asics Gel-Kayano 14 argent taille 41', desc: 'Kayano 14 portées une fois.', brand: 'Asics', size: '41', price: 49, photos: ['https://images1.vinted.net/t/r/f800/1.jpeg', 'https://images1.vinted.net/t/r/f800/2.jpeg'] } });
    const m = l.find((x) => x.id === 'main'); if (m) m.data = { ...m.data, vinted_annonce_numeros: { ...m.data.vinted_annonce_numeros, 9220: { numero: '140' }, 9221: { numero: '141' } }, vinted_used_numeros: [...m.data.vinted_used_numeros, 140, 141] };
  }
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

// ── Les contrôles « republier simple » (17 déc.) ──────────────────────────────────────────────────────────────────────
const posteCmd = () => [...etat.ecrites.entries()].filter(([, d]) => d && d.geste === 'republier');
const poserEtatCmd = (e, en) => { for (const [id, d] of posteCmd()) etat.ecrites.set(id, { ...d, etat: e, ...(e === 'pris' ? { prisLe: Date.now() } : {}), ...(e === 'fait' ? { prisLe: d.prisLe || Date.now() - 60000, finiLe: Date.now() } : {}), ...(en || {}) }); };
const mots = (t) => String(t).split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
// Les textes VISIBLES de l'étape à l'écran (hors « Pourquoi ? ») — repris de republier-feuille.
const textesVisibles = (pg, F) => pg.evaluate((f) => {
  // (18 déc.) l'écran simple : ses trois pas ([data-rgs]) + l'étape visible (photos rouvertes), s'il y en a une
  const secs = [document.querySelector(`${f} [data-main-section]:not([hidden])`), document.querySelector(`${f} [data-rgs]`)].filter(Boolean); if (!secs.length) return null;
  const l = [];
  for (const el of secs.flatMap((sec) => [...sec.querySelectorAll('p, span, div, summary, h3, figcaption, label, output')])) {
    if (el.closest('details[data-pourquoi], .vrm-pourquoi, [data-main-champ] .vrm-main-valeur, details:not([open]) > :not(summary), .vrm-sel-liste')) continue;
    if ([...el.childNodes].every((n) => n.nodeType !== 3 || !n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (t) l.push(t);
  }
  return l;
}, F);
// Le libellé d'un geste du pied rendu sur plus d'une ligne (Range.getClientRects) — repris de republier-feuille.
const piedCoupe = (pg, F) => pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rg-pied] button, ${f} [data-rg-pied] a`)].filter((x) => x.getBoundingClientRect().height > 0).map((x) => {
  let lignes = 1; const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.textContent.trim()) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const tops = [...r.getClientRects()].filter((q) => q.width > 0.5).map((q) => q.top).sort((a, b) => a - b);
    let k = tops.length ? 1 : 0; for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] > 4) k++;
    lignes = Math.max(lignes, k);
  }
  return { t: x.textContent.trim().slice(0, 30), lignes };
}).filter((x) => x.lignes > 1), F);
// Ce que la page a mis dans le presse-papiers : relu (focus rendu à la page), sinon le dernier écrit (noté à l'écriture).
const pressePapier = async (pg) => { await pg.bringToFront().catch(() => {}); return pg.evaluate(async () => { try { const t = await navigator.clipboard.readText(); if (t) return t; } catch (_) {} return window.__copie == null ? null : window.__copie; }); };
const clicPopup = async (pg, sel) => { const [pop] = await Promise.all([pg.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), clic(pg, sel)]); if (pop) await pop.close().catch(() => {}); return pop; };
// (18 déc., republier-main-simple) L'écran simple de « Republier à la main » : une fois ses photos enregistrées (au
// téléphone, le partage part seul juste après son toucher), elles se ROUVRENT par la rangée « Photos enregistrées ».
const rouvrirPhotos = async (pg, F) => {
  const r = await pg.$(`${F} [data-rgs-voir-photos="0"]`);
  if (r) { await clic(pg, `${F} [data-rgs-voir-photos="0"]`); await pg.waitForTimeout(400); }
  return pg.evaluate((f) => { const s = document.querySelector(`${f} [data-main-section="photos"]`); return !!(s && !s.hidden && s.getBoundingClientRect().height > 0); }, F);
};
const etatsLignes = (pg) => pg.$$eval('[data-rs-ligne]', (l) => l.map((x) => x.getAttribute('data-rs-ligne-etat')));
const coinsBlancs = (pg, sel) => pg.evaluate((s) => { const i = document.querySelector(s); if (!i) return null; const st = getComputedStyle(i); return { t: st.transform, of: st.objectFit }; }, sel);
(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      const cap = (x) => path.join(SHOTS, `republier-simple-${vp.width}-${sombre ? 'sombre' : 'clair'}-${x}.png`);
      console.log('── ' + T);
      // ── A. Automatique, en ligne → en ligne : choix → confirmation (l'ordre dessiné) → suivi par article ───────────────
      if (!process.env.SANS_AUTO) {
      etat.phase = 3; etat.ecrites = new Map(); etat.posts = []; etat.connecte = true; etat.attente = false;
      const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
      try {
        const vu = await ouvrirChoix(pg, 9210);
        await attendre(pg, () => { const o = document.querySelector('[data-choix-republier-option="auto-enligne"]'); return o && o.getAttribute('data-choix-ok') === '1' ? 1 : null; }, 10000);
        const tete = await pg.evaluate(() => { const f = document.querySelector('[data-choix-republier]'); const t = f && f.querySelector('[data-rs-tete]'); const im = t && t.querySelector('img');
          return t && { photo: !!im, w: im ? Math.round(im.getBoundingClientRect().width) : 0, num: /127/.test(t.innerText) }; });
        dit(vu && tete && tete.photo && tete.w >= 56 && tete.num, `S1 ${T} la feuille montre l’article : sa photo en grand et son N°`, tete);
        await pg.waitForTimeout(400); await pg.screenshot({ path: cap('1-choix') });
        await clic(pg, '[data-choix-republier-option="auto-enligne"]');
        const conf = await attendre(pg, () => (document.querySelector('[data-rs-ecran="confirmer"] [data-rs-confirmer]') ? 1 : null), 6000);
        const ordre = await pg.$$eval('[data-rs-ordre-pas]', (l) => l.map((x) => x.getAttribute('data-rs-ordre-pas')));
        dit(!!conf && etat.posts.length === 0, `S2 ${T} « En ligne → en ligne » : un écran de confirmation, rien n’est parti`, { conf, posts: etat.posts.length });
        dit(ordre.join('>') === 'coffre>brouillon>suppression>enligne', `S2 ${T} l’ordre dessiné : coffre → brouillon → suppression → en ligne`, ordre);
        const pleins = await pleinsVus(pg, '[data-choix-republier]');
        dit(pleins.length === 1, `S3 ${T} un seul bouton plein (confirmer)`, pleins);
        const petits = await cibles44(pg, '[data-choix-republier]');
        dit(!petits.length, `S3 ${T} cibles ≥ 44 px`, petits);
        const mots = await pg.evaluate(() => { const p = document.querySelector('[data-rs-phrase]'); return p ? p.textContent.trim().split(/\s+/).length : 99; });
        dit(mots <= 8, `S3 ${T} une phrase de 8 mots au plus`, mots);
        await pg.screenshot({ path: cap('2-confirmer') });
        // Retour : rien n'est parti, la feuille revient au choix
        await clic(pg, '[data-rs-retour]'); await pg.waitForTimeout(300);
        dit(etat.posts.length === 0 && !!(await pg.$('[data-rs-ecran="choix"]')), `S2 ${T} « Retour » ne lance rien`);
        await clic(pg, '[data-choix-republier-option="auto-enligne"]');
        await attendre(pg, () => (document.querySelector('[data-rs-confirmer-ok]') ? 1 : null), 6000);
        // dès le toucher, les états de la ligne sont relevés toutes les 30 ms (premier rendu compris) : jamais « Fait » tant que la
        // commande servie dit « attente »
        await pg.evaluate(() => { window.__etatsRs = []; const t0 = Date.now(); const f = () => { for (const l of document.querySelectorAll('[data-rs-ligne]')) window.__etatsRs.push(l.getAttribute('data-rs-ligne-etat')); if (Date.now() - t0 < 4000) setTimeout(f, 30); }; f(); });
        await clic(pg, '[data-rs-confirmer-ok]');
        const suivi = await attendre(pg, () => (document.querySelector('[data-rs-ecran="suivi"] [data-rs-bilan]') ? 1 : null), 8000);
        const cmds = posteCmd();
        dit(!!suivi && cmds.length === 1 && String(cmds[0][1].args.id) === '9210' && !cmds[0][1].args.mode, `S4 ${T} confirmé : UNE commande (séquence entière) pour CET article, la feuille suit`, cmds.map(([, d]) => d.args));
        await pg.waitForTimeout(1200);
        const e1 = await etatsLignes(pg);
        const vus = [...new Set(await pg.evaluate(() => window.__etatsRs || []))];
        dit(e1.length === 1 && e1[0] === 'attente' && vus.length > 0 && !vus.includes('fait'), `S5 ${T} tant que l’extension n’a rien écrit : « En file », jamais « Fait »`, { e1, vus });
        await pg.screenshot({ path: cap('3-suivi-file') });
        poserEtatCmd('pris');
        const e2 = await attendre(pg, () => { const l = document.querySelector('[data-rs-ligne]'); return l && l.getAttribute('data-rs-ligne-etat') === 'pris' ? 1 : null; }, 9000);
        dit(!!e2 && (await pg.$eval('[data-rs-bilan]', (x) => x.getAttribute('data-rs-bilan'))) === 'encours', `S5 ${T} prise par l’extension : « En cours »`);
        await pg.screenshot({ path: cap('4-suivi-encours') });
        poserEtatCmd('fait');
        const e3 = await attendre(pg, () => { const l = document.querySelector('[data-rs-ligne]'); return l && l.getAttribute('data-rs-ligne-etat') === 'fait' ? 1 : null; }, 9000);
        const bilan = await pg.$eval('[data-rs-bilan]', (x) => x.getAttribute('data-rs-bilan')).catch(() => '');
        dit(!!e3 && bilan === 'tout', `S5 ${T} « Fait » quand la commande le dit : bilan calme`, { e3, bilan });
        await pg.waitForTimeout(400); await pg.screenshot({ path: cap('5-suivi-fait') });
        dit(!(await deborde(pg)), `S8 ${T} rien ne déborde (suivi)`);
        dit((await pleinsVus(pg, '[data-choix-republier]')).length === 1, `S8 ${T} un seul plein (Fermer)`);
        await clic(pg, '[data-rs-fermer]'); await pg.waitForTimeout(500);
        dit(!(await pg.$('[data-choix-republier]')) && posteCmd().length === 1, `S5 ${T} « Fermer » ferme sans rien renvoyer`);
        dit(!errs.length, `S9 ${T} aucune erreur de page (automatique)`, errs.slice(0, 3));
      } catch (e) { dit(false, `${T} automatique`, e.message); await pg.screenshot({ path: cap('erreur-a') }).catch(() => {}); }
      finally { await ctx.close(); } }
      // ── B. À la main : la carte photo, l'éditeur plein écran (Ajuster · Filtres · Recadrer), le filigrane montré ─────────
      etat.phase = 1; etat.ecrites = new Map(); etat.posts = []; etat.connecte = false; etat.attente = false;
      if (!process.env.SANS_MAIN) { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        try {
          await ouvrirChoix(pg, 9210);
          await clic(pg, '[data-choix-republier-option="main"]');
          const F = '[data-repub-main="9210"]';
          const carte = await attendre(pg, (f) => { const c = document.querySelector(`${f} [data-rsp]`); return c && c.querySelector('[data-rsp-photo] img') ? 1 : null; }, 40000, F);
          dit(!!carte, `S6 ${T} à la main : la photo en grand, un bouton « Modifier »`);
          // la préparation finie (les photos marquées), puis la carte au milieu de l'écran
          await attendre(pg, (f) => (document.querySelector(`${f} [data-rgm-revele="1"]`) ? 1 : null), 60000, F);
          await pg.waitForTimeout(2500);
          // (18 déc.) l'écran simple : enregistrées (le partage est parti juste après son toucher) ⇒ « Photos enregistrées » les rouvre
          dit(await rouvrirPhotos(pg, F), `S6 ${T} ses photos restent à portée (la rangée « Photos enregistrées » les rouvre)`);
          await pg.evaluate((f) => { const c = document.querySelector(`${f} [data-rsp]`); if (c) c.scrollIntoView({ block: 'center' }); }, F);
          await pg.waitForTimeout(600); await pg.screenshot({ path: cap('6-main-photo') });
          // « Modifier » se lit comme un bouton : une touche dont le fond se distingue de la carte, 44 px
          const mod = await pg.evaluate((f) => { const c = document.querySelector(`${f} [data-rsp]`), m = c && c.querySelector('[data-rsp-modifier]'); if (!m) return null; const r = m.getBoundingClientRect(); return { fond: getComputedStyle(m).backgroundColor, carte: getComputedStyle(c).backgroundColor, h: Math.round(r.height), touche: m.classList.contains('sb-touche') }; }, F);
          dit(mod && mod.touche && mod.h >= 44 && mod.fond !== mod.carte && !/rgba\(0, 0, 0, 0\)|transparent/.test(mod.fond), `S6 ${T} « Modifier » : une touche (fond distinct de la carte, 44 px)`, mod);
          // (repris de republier-feuille H3/H2, retiré) les tuiles : la photo, son rang (« Couverture » sur la 1re), aucun bouton posé
          // dessus, rien qui sorte ; un seul plein dans la feuille, dans le pied
          const tu = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-main-photos]`); const t = g ? [...g.querySelectorAll('[data-rg-photo]')] : []; const fr = g ? g.getBoundingClientRect() : null;
            return { n: t.length, premiere: t[0] ? t[0].textContent.trim() : '', boutons: t.reduce((k, x) => k + [...x.querySelectorAll('button, a, [role="button"]')].filter((y) => !y.matches('[data-rg-photo-choix]')).length, 0), chev: t.filter((x) => { const a = x.querySelector('.rg2-rang'), c = x.querySelector('.rg2-coche'); if (!a || !c) return false; const A = a.getBoundingClientRect(), C = c.getBoundingClientRect(); return !(A.right <= C.left || C.right <= A.left || A.bottom <= C.top || C.bottom <= A.top); }).length, dehors: fr ? t.filter((x) => { const r = x.getBoundingClientRect(); return r.right > fr.right + 1 || r.left < fr.left - 1; }).length : -1,
              pleins: [...document.querySelectorAll(`${f} [data-n-variante="plein"], ${f} .vrm-b-primaire`)].filter((x) => !x.closest('[hidden]') && x.getBoundingClientRect().height > 0).map((x) => !!x.closest('[data-rg-pied]')) }; }, F);
          dit(tu.n === 6 && /Couverture/.test(tu.premiere) && tu.boutons === 0 && tu.chev === 0 && tu.dehors === 0, `S6 ${T} 6 tuiles : la photo, son rang (« Couverture » sur la 1re) et la case — aucun autre bouton, rien ne chevauche ni ne sort`, tu);
          dit(tu.pleins.length === 1 && tu.pleins[0], `S6 ${T} un seul plein dans la feuille, dans le pied`, tu.pleins);
          // (repris de republier-feuille, retiré) maintenir puis glisser : la 4e photo passe en couverture, aucune retirée
          const tel = vp.width < 600;
          const ordre0 = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-rg-ordre]`); return g ? { o: g.getAttribute('data-rg-ordre').split(','), n: g.getAttribute('data-rg-photos-choisies') } : null; }, F);
          const boite = (i) => pg.evaluate(([f, k]) => { const x = document.querySelectorAll(`${f} [data-rg-photo]`)[k]; if (!x) return null; const r = x.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [F, i]);
          await pg.evaluate((f) => { const x = document.querySelectorAll(`${f} [data-rg-photo]`)[3]; if (x) x.scrollIntoView({ block: 'center' }); }, F); await pg.waitForTimeout(250);
          const a3 = await boite(3), a0 = await boite(0);
          if (a3 && a0) {
            if (tel) {
              const cdp = await ctx.newCDPSession(pg);
              await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a3.x, y: a3.y }] });
              await pg.waitForTimeout(450);
              for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a3.x + (a0.x - a3.x) * k / 6, y: a3.y + (a0.y - a3.y) * k / 6 }] }); await pg.waitForTimeout(40); }
              await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            } else {
              await pg.mouse.move(a3.x, a3.y); await pg.mouse.down();
              for (let k = 1; k <= 8; k++) { await pg.mouse.move(a3.x + (a0.x - a3.x) * k / 8, a3.y + (a0.y - a3.y) * k / 8); await pg.waitForTimeout(30); }
              await pg.mouse.up();
            }
            await pg.waitForTimeout(400);
          }
          const ordre1 = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-rg-ordre]`); return g ? { o: g.getAttribute('data-rg-ordre').split(','), n: g.getAttribute('data-rg-photos-choisies') } : null; }, F);
          const attendu = ordre0 && ordre0.o.length >= 4 ? [ordre0.o[3], ...ordre0.o.slice(0, 3), ...ordre0.o.slice(4)].join(',') : '?';
          dit(ordre1 && ordre1.o.join(',') === attendu && ordre1.n === ordre0.n, `S6 ${T} ${tel ? 'maintenir puis glisser' : 'glisser'} : la 4e photo passe en couverture, aucune retirée`, { avant: ordre0, apres: ordre1 });
          await pg.evaluate((f) => { const c = document.querySelector(`${f} [data-rsp]`); if (c) c.scrollIntoView({ block: 'center' }); }, F); await pg.waitForTimeout(300);
          await clic(pg, `${F} [data-rsp-modifier]`);
          const ed = await attendre(pg, () => (document.querySelector('[data-ed] [data-ed-photo]') ? 1 : null), 15000);
          dit(!!ed, `S7 ${T} « Modifier » ouvre l’éditeur plein écran`);
          await pg.waitForTimeout(600);
          const pl = await pg.$$eval('[data-ed] [data-n-variante="plein"]', (l) => l.filter((x) => x.getBoundingClientRect().height > 0).length);
          const pt = await cibles44(pg, '[data-ed]');
          dit(pl === 1 && !pt.length, `S7 ${T} éditeur : un seul plein (OK), cibles ≥ 44 px`, { pl, pt });
          await pg.screenshot({ path: cap('7-editeur-ajuster') });
          // Recadrer : redresser de 8° ⇒ la photo grossit d'elle-même (aucun coin blanc)
          await clic(pg, '[data-ed-mode="recadrer"]'); await pg.waitForTimeout(250);
          await pg.$eval('[data-ed-curseur="rot"]', (x) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(x, '8'); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); });
          await pg.waitForTimeout(300);
          const tr8 = await coinsBlancs(pg, '[data-ed-photo]');
          const m = /matrix\(([^)]+)\)/.exec((tr8 && tr8.t) || ''); const [a, bb] = m ? m[1].split(',').map(Number) : [1, 0]; const echelle = Math.hypot(a, bb);
          // la règle de `cssApercuPhoto` : à 8° dans un cadre 4:5, l'échelle couvrante est (4·cos8° + 5·sin8°) / 4 ≈ 1,164
          const th = 8 * Math.PI / 180, requise = Math.max((4 * Math.cos(th) + 5 * Math.sin(th)) / 4, (4 * Math.sin(th) + 5 * Math.cos(th)) / 5);
          dit(echelle >= requise - 0.005, `S7 ${T} redresser de 8° : la photo couvre le cadre (aucun coin blanc)`, { echelle: Math.round(echelle * 1000) / 1000, requise: Math.round(requise * 1000) / 1000 });
          await pg.screenshot({ path: cap('8-editeur-recadrer') });
          await clic(pg, '[data-ed-mode="filtres"]'); await pg.waitForTimeout(250);
          await clic(pg, '[data-ed] [data-rg-retouche="lumineuse"]'); await pg.waitForTimeout(250);
          const tiers = await pg.evaluate(() => [...document.querySelectorAll('[data-ed] .vrm-ed-tiers')].filter((x) => x.getBoundingClientRect().width > 0).length);
          dit(tiers === 0, `S7 ${T} Filtres : la grille des tiers n'est pas sur la photo (Recadrer seulement)`, tiers);
          // Le filtre choisi se VOIT (comme Photos) : une seule tuile entourée, son nom en gras — même sur une photo redressée
          const choix = await pg.evaluate(() => [...document.querySelectorAll('[data-ed] [data-rg-retouche]')].filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => { const img = x.querySelector('.vrm-ed-filtre-img'), nom = x.querySelector('.vrm-ed-filtre-nom'); return { cle: x.getAttribute('data-rg-retouche'), anneau: getComputedStyle(img).boxShadow, gras: Number(getComputedStyle(nom).fontWeight) }; }));
          dit(choix.length === 1 && choix[0].cle === 'lumineuse' && /4px/.test(choix[0].anneau) && choix[0].gras >= 700, `S7 ${T} Filtres : la tuile choisie (Lumineuse) a un anneau net et son nom en gras, une seule`, choix);
          // Le filigrane : il SE MONTRE, il ne s'enlève pas
          await clic(pg, '[data-ed-voir-marque]'); await pg.waitForTimeout(300);
          const fil = await pg.evaluate(() => !!document.querySelector('[data-ed-marque-vue]'));
          dit(fil, `S7 ${T} « Voir le filigrane » le dessine sur la photo`);
          await pg.screenshot({ path: cap('9-editeur-filtres-filigrane') });
          await clic(pg, '[data-ed-ok]'); await pg.waitForTimeout(600);
          const apres = await pg.evaluate((f) => { const c = document.querySelector(`${f} [data-rsp]`); return { ed: !!document.querySelector('[data-ed]'), ret: c && (c.querySelector('[data-rsp-retouche]') || {}).getAttribute && c.querySelector('[data-rsp-retouche]').getAttribute('data-rsp-retouche') }; }, F);
          dit(!apres.ed && apres.ret === 'fine', `S7 ${T} « OK » garde le réglage (filtre lumineuse, redressé gardé = réglage fin) et ferme`, apres);
          await pg.screenshot({ path: cap('10-main-apres') });
          dit(!(await deborde(pg)), `S8 ${T} rien ne déborde (à la main)`);
          dit(!errs.length, `S9 ${T} aucune erreur de page (à la main)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} à la main`, e.message); await pg.screenshot({ path: cap('erreur-b') }).catch(() => {}); }
        finally { await ctx.close(); } }
      // ── C. (repris de republier-feuille, retiré) masquée ≠ supprimée ; il manque des photos ; textes courts, pied net ──
      etat.phase = 4; etat.ecrites = new Map(); etat.posts = []; etat.connecte = false; etat.attente = false; etat.ficheCinq = false;
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        await pg.addInitScript(() => { try { const c = navigator.clipboard; if (c && c.writeText) { const w = c.writeText.bind(c); c.writeText = (t) => { window.__copie = String(t); return w(t).catch(() => {}); }; } } catch (_) {} });
        try {
          // Une annonce MASQUÉE (toujours chez lui, pas en ligne) : « Republier » ne lui est pas proposé — republier commence
          // par supprimer l'ancienne EN LIGNE ; masquée ≠ en ligne (pas su ⇒ aucun geste). (L'ancien H1 vérifiait qu'une fois
          // ouverte, « Supprimer » n'était pas cochée ; depuis le 14 déc. elle ne s'ouvre plus du tout.) Téléphone : le « ⋯ » de la rangée.
          if (vp.width < 600) {
            const gM = '[data-ad-gestes="vinted#9220"]', gV = '[data-ad-gestes="vinted#9210"]';
            // Les gestes de CETTE rangée (le toucher peut tomber sur la rangée et ouvrir la fiche : on repart de la liste, 3 fois au plus)
            const gestesDe = async (g) => {
              for (let essai = 0; essai < 3; essai++) {
                await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
                await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
                await pg.waitForSelector(g, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1000);
                await decouvrirGestes(pg, g); await clic(pg, g);
                if (await pg.waitForSelector('[data-ad-geste="fiche"]', { timeout: 5000 }).catch(() => null)) return pg.$$eval('[data-ad-geste]', (x) => x.map((y) => y.getAttribute('data-ad-geste')));
              }
              return [];
            };
            const lV = await gestesDe(gV);
            const lM = await gestesDe(gM);
            dit(lM.length > 0 && !lM.includes('action:recreer') && lV.includes('action:recreer'), `S10 ${T} annonce masquée : « Republier » n’est pas proposé (masquée ≠ en ligne), il l’est pour l’annonce en ligne`, { masquee: lM, enligne: lV });
          }
          await ouvrirChoix(pg, 9221);
          await clic(pg, '[data-choix-republier-option="main"]');
          const F5 = '[data-repub-main="9221"]';
          const m = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rg-photos-manque]`); return x ? { t: x.textContent.trim(), boutons: x.querySelectorAll('a, button').length, ouvrir: !!x.querySelector('[data-rg-ouvrir-annonce]'), relire: !!document.querySelector(`${f} [data-rg-relire-photos]`) } : null; }, 20000, F5);
          dit(m && m.boutons === 1 && m.ouvrir && !m.relire && mots(m.t.replace(/Ouvrir sur Vinted/, '')) <= 8, `S12 ${T} il en manque : une ligne courte et UN bouton « Ouvrir sur Vinted » (aucun « Relire les photos »)`, m);
          if (m && m.ouvrir) {
            await clicPopup(pg, `${F5} [data-rg-ouvrir-annonce]`);
            etat.ficheCinq = true;
            await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
            const cinq = await attendre(pg, (f) => { const g = document.querySelector(`${f} [data-main-photos]`); return g && g.getAttribute('data-main-photos') === '5' && !document.querySelector(`${f} [data-rg-photos-manque]`) ? 5 : null; }, 45000, F5);
            dit(cinq === 5, `S12 ${T} de retour dans VRM, sans toucher : les 5 photos sont là`, cinq);
            // Textes de l'étape Photos : une phrase courte (≤ 8 mots) chacune ; le pied, chaque geste sur une ligne
            await pg.waitForTimeout(800);
            const tx = await textesVisibles(pg, F5); const longs = (tx || []).filter((t) => mots(t) > 8);
            dit(tx && !longs.length, `S11 ${T} étape Photos : chaque texte visible ≤ 8 mots (le reste sous « Pourquoi ? »)`, longs.slice(0, 3));
            const coupes = await piedCoupe(pg, F5);
            dit(!coupes.length, `S11 ${T} pied : chaque geste sur une ligne`, coupes);
            // (18 déc., republier-main-simple) L'écran simple : plus de « Suivant » entre étapes — chaque pas s'ouvre quand le
            // précédent est PROUVÉ. Le chemin de Julien : enregistrer ses photos (le plein du pied) ⇒ pas 2 « Supprime l'ancienne »
            // (textes courts, pied net), puis SON « C'est fait » ⇒ pas 3 « Publie la nouvelle », où vivent les textes à copier.
            await clic(pg, `${F5} [data-main-telecharger]`);
            const p2 = await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs="2"]`) ? 2 : null), 30000, F5);
            dit(p2 === 2, `S11 ${T} photos enregistrées ⇒ pas 2 « Supprime l’ancienne »`, p2);
            await pg.waitForTimeout(400);
            { const t = await textesVisibles(pg, F5); const lg = (t || []).filter((x) => mots(x) > 8);
              dit(t && t.length && !lg.length, `S11 ${T} pas 2 (supprimer) : chaque texte visible ≤ 8 mots`, lg.slice(0, 3));
              const ck = await piedCoupe(pg, F5); dit(!ck.length, `S11 ${T} pas 2 (supprimer) : pied, chaque geste sur une ligne`, ck); }
            await clic(pg, `${F5} [data-rgm-moi]`);
            const p3 = await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs="3"]`) ? 3 : null), 15000, F5);
            dit(p3 === 3 && etat.posts.length === 0, `S11 ${T} son « C’est fait » ⇒ pas 3 « Publie la nouvelle », rien n’est parti chez Vinted`, { p3, posts: etat.posts.length });
            await pg.waitForTimeout(400);
            { const t = await textesVisibles(pg, F5); const lg = (t || []).filter((x) => mots(x) > 8);
              dit(t && t.length && !lg.length, `S11 ${T} pas 3 (créer) : chaque texte visible ≤ 8 mots`, lg.slice(0, 3));
              const ck = await piedCoupe(pg, F5); dit(!ck.length, `S11 ${T} pas 3 (créer) : pied, chaque geste sur une ligne`, ck); }
            // (repris de republier-guide R4 / republier-main T, retirés) Créer : les champs dans l'ordre du formulaire
            // Vinted, chacun son « Copier » ; la description copiée finit par le N° (Réglages → Numéros) ; le prix copié ;
            // « Ouvrir Vinted » mène au dépôt (items/new) ; rien n'est parti chez Vinted. (18 déc.) Sous « Titre, description, prix » du pas 3.
            await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rgs-textes]`); if (d && !d.open) d.querySelector('summary').click(); }, F5); await pg.waitForTimeout(400);
            await pg.screenshot({ path: cap('11-main-pas3-textes') });
            const champs = await pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rgs-textes] [data-main-champ]`)].map((x) => x.getAttribute('data-main-champ')).join(','), F5);
            dit(/^titre,description,.*prix$/.test(champs) && /marque/.test(champs) && /taille/.test(champs) && /etat/.test(champs), `S13 ${T} Créer : les champs dans l’ordre du formulaire Vinted, chacun son « Copier »`, champs);
            await clic(pg, `${F5} [data-main-copier="description"]`); await pg.waitForTimeout(300);
            const cD = await pressePapier(pg);
            dit(/jamais portées\.\s*\n+N°141$/.test(cD || ''), `S13 ${T} la description copiée finit par le N°141 (Réglages → Numéros)`, cD);
            await clic(pg, `${F5} [data-main-copier="prix"]`); await pg.waitForTimeout(300);
            const cP = await pressePapier(pg), dit2 = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-main-copier="prix"]`); return x ? x.textContent.trim() : ''; }, F5);
            dit(cP === '79' && /Copié/.test(dit2), `S13 ${T} « Copier » met le prix (79) dans le presse-papiers et dit « Copié »`, { cP, dit2 });
            const hrefN = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-main-ouvrir-vinted]`); return x ? x.getAttribute('href') : null; }, F5);
            dit(/^https:\/\/www\.vinted\.fr\/items\/new/.test(hrefN || '') && etat.posts.length === 0, `S13 ${T} « Ouvrir Vinted » mène au dépôt (items/new) ; rien n’est parti chez Vinted`, { hrefN, posts: etat.posts.length });
            // (repris de republier-main R/I, retiré) le prix à la main : « −10 % » sur 79 € ⇒ 71,10 €, le prix copié est celui-là ;
            // la baisse ne survit pas à la feuille (rouverte, elle repart de « Garder » — sa règle du 29 oct.).
            await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rg-repli-prix]`); if (d && !d.open) d.querySelector('summary').click(); }, F5); await pg.waitForTimeout(300);
            await clic(pg, `${F5} [data-main-reduc="-10"]`); await pg.waitForTimeout(400);
            const res = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-main-prix-resultat]`); return x ? x.getAttribute('data-main-prix-resultat') : null; }, F5);
            await clic(pg, `${F5} [data-main-copier="prix"]`); await pg.waitForTimeout(300);
            const cP2 = await pressePapier(pg);
            dit(res === '7110' && /^71[.,]10?$/.test(cP2 || ''), `S14 ${T} « −10 % » sur 79 € ⇒ 71,10 €, et c’est le prix copié`, { res, cP2 });
            // (repris de republier-feuille H5/H10) chaque étape : textes ≤ 8 mots, pied sur une ligne par geste — (18 déc.) joué
            // plus haut sur les pas 2 et 3 de l'écran simple. Retiré le 18 déc. : la boucle « Suivant » sur supprimer → créer → fini
            // (l'écran simple n'a plus de navigation libre entre étapes) ; le pas 4 « Retrouvée » n'arrive qu'avec la nouvelle
            // annonce reconnue, ses textes et sa fermeture sont jugés par republier-main-candidates (S3).
          }
          // rouverte : la baisse repart de « Garder »
          await ouvrirChoix(pg, 9221);
          await clic(pg, '[data-choix-republier-option="main"]');
          if (await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs="3"]`) ? 1 : null), 20000, F5)) {
            // (18 déc.) rouverte au pas 3 (photos et suppression prouvées) : « Prix et titre » sous « Titre, description, prix »
            await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rgs-textes]`); if (d && !d.open) d.querySelector('summary').click(); }, F5); await pg.waitForTimeout(300);
            await pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rg-repli-prix]`); if (d && !d.open) d.querySelector('summary').click(); }, F5); await pg.waitForTimeout(300);
            const garde = await pg.evaluate((f) => { const g = document.querySelector(`${f} [data-main-reduc="aucun"]`), m = document.querySelector(`${f} [data-main-reduc="-10"]`); return { garder: g && g.getAttribute('aria-pressed'), moins10: m && m.getAttribute('aria-pressed'), res: (document.querySelector(`${f} [data-main-prix-resultat]`) || { getAttribute: () => null }).getAttribute('data-main-prix-resultat') }; }, F5);
            dit(garde.garder === 'true' && garde.moins10 !== 'true' && garde.res === '7900', `S14 ${T} rouverte, la feuille repart de « Garder » (79 €) : la baisse ne survit pas`, garde);
          } else dit(false, `S14 ${T} rouverte, la feuille repart de « Garder »`, 'feuille absente');
          dit(!(await deborde(pg)), `S8 ${T} rien ne déborde (masquée, photos manquantes)`);
          dit(!errs.length, `S9 ${T} aucune erreur de page (masquée, photos manquantes)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} masquée / photos manquantes`, e.message); await pg.screenshot({ path: cap('erreur-c') }).catch(() => {}); }
        finally { await ctx.close(); } }
      // ── D. (repris de republier-guide P, retiré) Publier à la main une fiche « À publier » : le N° de la fiche, une fois ──
      etat.phase = 5; etat.ecrites = new Map(); etat.posts = []; etat.connecte = false; etat.attente = false;
      { const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        await pg.addInitScript(() => { try { const c = navigator.clipboard; if (c && c.writeText) { const w = c.writeText.bind(c); c.writeText = (t) => { window.__copie = String(t); return w(t).catch(() => {}); }; } } catch (_) {} });
        const tel = vp.width < 600; const dl = []; pg.on('download', (d) => dl.push(d.suggestedFilename()));
        try {
          await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' });
          const bt = await attendre(pg, () => (document.querySelector('[data-fiche-neuve-main="45"]') ? 1 : null), 25000);
          await pg.waitForTimeout(2500);   // la numérotation de l'écran posée (lectures finies) avant de relever le pool
          const poolAvant = JSON.stringify(await pg.evaluate(() => localStorage.getItem('vinted_used_numeros')));
          dit(bt === 1, `S15 ${T} « À publier » : la fiche N°45 a « À la main »`);
          if (bt !== 1) throw new Error('pas de bouton « À la main » sur la fiche');
          await clic(pg, '[data-fiche-neuve-main="45"]');
          const FP = '[data-publier-main="45"]';
          await pg.waitForSelector(FP, { timeout: 10000 });
          dit((await pg.getAttribute(`${FP} [data-rg-etapes]`, 'data-rg-etapes')) === 'photos,creer,fini', `S15 ${T} trois étapes (photos · créer · fini)`);
          await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-main-telecharger]`); return x && x.getAttribute('data-rg-photos-pretes') === '1' ? 1 : null; }, 20000, FP);
          const avP = await pg.evaluate(() => (window.__partages || []).length), avD = dl.length;
          await clic(pg, `${FP} [data-main-telecharger]`); await pg.waitForTimeout(1200);
          if (tel) { const p2 = await pg.evaluate(() => (window.__partages || []).slice(-1)[0] || null); const n2 = await pg.evaluate(() => (window.__partages || []).length); dit(n2 === avP + 1 && p2 && JSON.stringify(p2).includes('VRM-45-01.jpg'), `S15 ${T} iPhone : UN toucher, la photo de la fiche partagée (VRM-45-01.jpg)`, p2); }
          else dit(dl.slice(avD).join(',') === 'VRM-45-01.jpg', `S15 ${T} ordinateur : la photo téléchargée d’un toucher (VRM-45-01.jpg)`, dl.slice(avD));
          await clic(pg, `${FP} [data-main-suivant="creer"]`); await pg.waitForTimeout(300);
          await clic(pg, `${FP} [data-main-copier="description"]`); await pg.waitForTimeout(300);
          const dP = await pressePapier(pg);
          dit(/^Neuves, jamais portées\.\s*\n+N°45$/.test(dP || ''), `S15 ${T} la description copiée porte le N°45 de la fiche`, dP);
          const chP = await pg.$$eval(`${FP} [data-main-section="creer"] [data-main-champ]`, (l) => l.map((x) => x.getAttribute('data-main-champ')).join(','));
          dit(chP === 'titre,description,categorie,marque,taille,etat,couleur,prix', `S15 ${T} tous les champs de la fiche à copier, dans l’ordre de Vinted`, chP);
          await clic(pg, `${FP} [data-main-suivant="fini"]`); await pg.waitForTimeout(300);
          dit((await pg.getAttribute(`${FP} [data-rg-fin]`, 'data-rg-fin')) === 'pas-su', `S15 ${T} pas encore vue ⇒ « pas encore vue », jamais devinée`);
          // Une annonce lue porte maintenant le N°45 (la preuve qui sort la fiche de « À publier »).
          await pg.evaluate(() => { const v = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); v['9401'] = { numero: '45' }; localStorage.setItem('vinted_annonce_numeros', JSON.stringify(v)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vinted_annonce_numeros' } })); });
          const finP = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rg-fin]`); return x && x.getAttribute('data-rg-fin') === 'fait' ? x.textContent : null; }, 10000, FP);
          dit(finP && /publié · N°45/.test(finP), `S15 ${T} « C’est publié · N°45 », relu par le N° de la fiche`, finP);
          const travP = await attendre(pg, () => { try { const l = JSON.parse(localStorage.getItem('vrm_suivi_travaux') || '[]'); return l.some((t) => t && t.id === 'm-publier-main-fiche-banc-1') ? 1 : null; } catch (_) { return null; } });
          dit(travP === 1, `S15 ${T} noté dans « Ce que VRM a fait »`);
          const poolApres = JSON.stringify(await pg.evaluate(() => localStorage.getItem('vinted_used_numeros')));
          dit(poolAvant === poolApres, `S15 ${T} aucun N° neuf donné par la publication (le N° de la fiche, une fois)`, { poolAvant, poolApres });
          dit(!errs.length, `S9 ${T} aucune erreur de page (publier à la main)`, errs.slice(0, 3));
        } catch (e) { dit(false, `${T} publier à la main`, e.message); await pg.screenshot({ path: cap('erreur-d') }).catch(() => {}); }
        finally { await ctx.close(); } }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier simple : choix, confirmation, suivi, photo — vert');
  process.exit(ko ? 1 : 0);
})();
