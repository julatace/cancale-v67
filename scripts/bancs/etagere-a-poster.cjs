// Banc : « L'ÉTAGÈRE EN PHOTOS, AVEC À POSTER » (1er déc. 2026, lot etagere-a-poster) — données INVENTÉES (dépôt public).
//
// Julien : « Je peux les ranger dans l'étagère même si je ne les ai pas encore publiées, donc il leur faut un statut qui les
// distingue, pour voir ce qui reste à poster quand je regarde l'étagère. L'étagère doit être plus visuelle et plus belle. »
// Pour chaque rendu (390 tactile clair et sombre, 1512 clair et sombre) :
//   E1  l'ÉTAGÈRE en photos s'ouvre d'entrée : une place par case, photo + plaque N°, une place libre discrète ;
//   E2  le dossier préparé N°20, rangé AVANT publication : « À poster » sur sa place (pointillé + mot) ; N°21 (pas rangé) dans
//       « À ranger » avec « À poster » ; la vendue N°3 « À expédier » ;
//   E3  les nombres par statut en tête : Tout 9 · En ligne 5 · À poster 3 · Vendu, à expédier 1 ;
//   E4  le filtre « À poster » estompe tout le reste de l'étagère (la place ne bouge pas) ;
//   E5  PUBLIÉ : l'annonce Vinted du N°20 apparaît (la référence lue a donné le N° — src/enAttente.js) ⇒ « En ligne », la
//       MÊME place (mA:5), le MÊME N°, `vrm_slots` et le pool des N° identiques (aucun N° écrit ni réattribué) ;
//   Q   aucune erreur, pas de défilement de côté, places et filtres ≥ 44 px, un plein au plus.
// `SHOT=prefixe` : captures (jamais commitées). Lancer : BANC_PORT=8971 node scripts/bancs/etagere-a-poster.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();
const EX = path.join(__dirname, '..', '..', 'public', 'exemple');
const PHOTOS = fs.readdirSync(EX).filter((x) => /-400\.webp$/.test(x)).sort();
const ph = (k) => '/exemple/' + PHOTOS[k % PHOTOS.length];
const dataUrl = (k) => 'data:image/webp;base64,' + fs.readFileSync(path.join(EX, PHOTOS[k % PHOTOS.length])).toString('base64');

function base(publie) {
  const MOD = ['Nike Air Max 90 noire 42', 'Adidas Samba OG blanche 41', 'Salomon XT-6 grise 43', 'New Balance 550 crème 40', 'Asics Gel-Kayano 14 argent 44', 'Nike Dunk Low panda 42'];
  const NUMEROS = {};
  for (let n = 1; n <= 6; n++) NUMEROS[String(7000 + n)] = { numero: String(n), title: MOD[n - 1], photo: ph(n), accountId: '111' };
  if (publie) NUMEROS['7020'] = { numero: '20', title: 'Puma Speedcat rouge 39', photo: ph(9), accountId: '111' };
  const fiches = {
    e20: { id: 'e20', numero: '20', origine: 'en-attente', creeAt: new Date(AUJ - 86400e3).toISOString(), titre: 'Puma Speedcat rouge 39', photos: [], depot: { photos: [] } },
    e21: { id: 'e21', numero: '21', origine: 'en-attente', creeAt: new Date(AUJ - 86400e3).toISOString(), titre: 'Nike Vomero 5 beige 42', photos: [], depot: { photos: [] } },
    e22: { id: 'e22', numero: '22', origine: 'en-attente', creeAt: new Date(AUJ - 86400e3).toISOString(), titre: 'Adidas Gazelle bleue 41', photos: [], depot: { photos: [] } },
  };
  const meubles = [{ id: 'mA', name: 'Étagère entrée', cols: 4, rows: 3 }];
  const slots = { '1': { m: 'mA', i: 0 }, '2': { m: 'mA', i: 1 }, '3': { m: 'mA', i: 2 }, '4': { m: 'mA', i: 4 }, '20': { m: 'mA', i: 5 }, '22': { m: 'mA', i: 6 } };
  const enLigne = ['1', '2', '4', '5', '6', ...(publie ? ['20'] : [])].map((n) => { const id = n === '20' ? 7020 : 7000 + Number(n); const f = NUMEROS[String(id)];
    return { id, title: f.title, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' }, photo: { url: f.photo }, description: n === '20' ? 'Très bon état.\n\nRéf. VRM-20' : '' }; });
  return {
    main: { vinted_annonce_numeros: NUMEROS, vrm_meubles: meubles, vrm_slots: slots, vrm_stock_vendus: { nums: ['3'], at: AUJ }, vinted_nums_physiques: { nums: ['1', '2', '3', '4', '5', '6', '20', '21', '22'], at: AUJ },
      vrm_fiches_neuves: fiches, vinted_used_numeros: ['1', '2', '3', '4', '5', '6', '20', '21', '22'], vrm_je_vends: { choix: 'sneakers' }, vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' } },
    listings: [{ id: 'harvest_111_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), nItems: enLigne.length, payload: { items: enLigne } } }],
    studio: { studio_photos_20: dataUrl(9), studio_photos_21: dataUrl(10), studio_photos_22: dataUrl(11) },
  };
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  let p = path.join(dist, f);
  if (!fs.existsSync(p) && f.startsWith('/exemple/')) p = path.join(__dirname, '..', '..', 'public', f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const PORT = Number(process.env.BANC_PORT) || 0;

async function rendre(b, port, { tel, sombre, publie }) {
  const B = base(publie);
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 2, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (/id=eq\.main/.test(u)) return j([{ id: 'main', data: B.main }]);
    if (/id=in\.\(studio_photos_/.test(u)) return j(Object.entries(B.studio).filter(([k]) => u.includes(k)).map(([id, p]) => ({ id, p })));
    if (/id=like\.harvest_\*_listings/.test(u) || /id=eq\.harvest_111_listings/.test(u)) return j(B.listings);
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(({ m, sombre }) => { try { localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre));
    if (!sessionStorage.getItem('etg_init')) { localStorage.removeItem('vrm_stock_v2_vue'); localStorage.setItem('vrm_stock_vue', 'etagere'); /* (8 déc., stock-400) le Stock s'ouvre sur « Rangements » ; ce banc juge la Grille */ localStorage.removeItem('vrm_stock_statut'); sessionStorage.setItem('etg_init', '1'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} }, { m: B.main, sombre });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-et-etagere]', { timeout: 40000 }).catch(() => {});
  await pg.waitForSelector('[data-et-statuts]', { timeout: 15000 }).catch(() => {});
  await pg.waitForFunction(() => !!document.querySelector('[data-et-place="mA:5"] img'), null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(600);
  return { ctx, pg, errs, B };
}
const shot = async (pg, nom, sel) => { if (!process.env.SHOT) return; if (sel) { const e = pg.locator(sel).first(); await e.scrollIntoViewIfNeeded().catch(() => {}); } await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png` }).catch(() => {}); };
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && r.width > 0 && r.height > 0; };
  const place = (id) => { const e = document.querySelector(`[data-et-place="${id}"]`); return e ? { statut: e.getAttribute('data-et-statut'), num: e.getAttribute('data-case-num'), mot: (e.querySelector('.et-mot') || {}).textContent || '', img: !!e.querySelector('img'), estompe: e.hasAttribute('data-et-estompe'), plaque: ((e.querySelector('.n-plaque-numero') || {}).textContent || '') } : null; };
  const n = Object.fromEntries([...document.querySelectorAll('[data-et-statut-filtre]')].map((e) => [e.getAttribute('data-et-statut-filtre'), e.getAttribute('data-et-n')]));
  const petits = [...document.querySelectorAll('.et-place, .et-statut')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).length;
  const pleins = [...document.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const ranger21 = document.querySelector('[data-sr-groupe="aranger"] [data-sr-ligne="21"]');
  return { places: document.querySelectorAll('[data-et-place]').length, libres: document.querySelectorAll('.et-place.is-libre').length, p20: place('mA:5'), p3: place('mA:2'), p1: place('mA:0'), p22: place('mA:6'), n,
    r21: ranger21 ? { statut: ranger21.getAttribute('data-et-ligne-statut'), txt: ranger21.textContent } : null, petits, pleins, sw: document.documentElement.scrollWidth, iw: innerWidth };
});
const lireLs = (pg) => pg.evaluate(() => ({ slots: localStorage.getItem('vrm_slots'), pool: localStorage.getItem('vinted_used_numeros'), numeros: localStorage.getItem('vinted_annonce_numeros') }));

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [tel, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const nom = `${tel ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      // ── Avant publication.
      let r = await rendre(b, port, { tel, sombre, publie: false });
      let g = await lire(r.pg);
      const ls0 = await lireLs(r.pg);
      dit(g.places === 12 && g.libres === 6 && g.p1 && g.p1.img && g.p1.plaque === '1', `${nom} : E1 — l'étagère en photos d'entrée (12 places, 6 libres, photo + plaque)`, JSON.stringify({ places: g.places, libres: g.libres, p1: g.p1 }));
      dit(g.p20 && g.p20.statut === 'aposter' && g.p20.mot === 'À poster' && g.p20.img && g.p22 && g.p22.statut === 'aposter', `${nom} : E2 — dossiers N°20 et N°22 rangés avant publication : « À poster »`, JSON.stringify({ p20: g.p20, p22: g.p22 }));
      dit(g.r21 && g.r21.statut === 'aposter' && /À poster/.test(g.r21.txt), `${nom} : E2 — N°21 (pas rangé) dans « À ranger », « À poster »`, JSON.stringify(g.r21));
      dit(g.p3 && g.p3.statut === 'vendue' && g.p3.mot === 'Vendu', `${nom} : E2 — la vendue N°3 : « Vendu » (filtre « Vendu, à expédier »)`, JSON.stringify(g.p3));
      dit(g.n.tout === '9' && g.n.enligne === '5' && g.n.aposter === '3' && g.n.vendue === '1', `${nom} : E3 — nombres par statut en tête`, JSON.stringify(g.n));
      dit(!r.errs.length && g.sw <= g.iw && !g.petits && g.pleins <= 1, `${nom} : Q — sans erreur, sans défilement de côté, cibles ≥ 44, un plein au plus`, JSON.stringify({ e: r.errs.slice(0, 2), sw: g.sw, iw: g.iw, petits: g.petits, pleins: g.pleins }));
      await shot(r.pg, nom + '-etagere', '[data-et-statuts]');
      // E4 : le filtre « À poster ».
      const f = r.pg.locator('[data-et-statut-filtre="aposter"]').first(); if (tel) await f.tap(); else await f.click(); await r.pg.waitForTimeout(300);
      g = await lire(r.pg);
      dit(g.p20 && !g.p20.estompe && g.p1 && g.p1.estompe && g.p3 && g.p3.estompe, `${nom} : E4 — filtre « À poster » : le reste estompé, les places ne bougent pas`, JSON.stringify({ p20: g.p20 && g.p20.estompe, p1: g.p1 && g.p1.estompe }));
      await shot(r.pg, nom + '-filtre', '[data-et-etagere]');
      await r.ctx.close();
      // ── Publié : l'annonce du N°20 lue (référence « Réf. VRM-20 » ⇒ le N° du dossier).
      r = await rendre(b, port, { tel, sombre, publie: true });
      g = await lire(r.pg);
      const ls1 = await lireLs(r.pg);
      dit(g.p20 && g.p20.statut === 'enligne' && g.p20.num === '20' && g.p20.plaque === '20' && !g.p20.mot, `${nom} : E5 — publié ⇒ « En ligne », même place mA:5, même N°`, JSON.stringify(g.p20));
      dit(g.n.aposter === '2' && g.n.enligne === '6', `${nom} : E5 — les nombres suivent (À poster 2, En ligne 6)`, JSON.stringify(g.n));
      dit(ls1.slots === JSON.stringify(base(true).main.vrm_slots) && ls1.pool === JSON.stringify(base(true).main.vinted_used_numeros) && ls0.pool === ls1.pool, `${nom} : E5 — aucun N° écrit, réattribué ni déplacé (cases et pool identiques)`, '');
      await shot(r.pg, nom + '-publie', '[data-et-statuts]');
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\netagere-a-poster : tout est vert');
  process.exit(ko ? 1 : 0);
})();
