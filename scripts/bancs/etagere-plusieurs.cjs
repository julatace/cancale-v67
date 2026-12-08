// Banc : « PLUSIEURS ARTICLES DANS UNE CASE » (1er déc. 2026, lot etagere-plusieurs) — données INVENTÉES (dépôt public).
//
// Julien : « 3 pulls que tu mets sur le même niveau qu'une paire de chaussures, ça prend pas la même place mais ils sont
// rangés à côté ». Pour chaque rendu (390 tactile clair et sombre, 1512 clair et sombre) :
//   E1  la case mA:0 (tient 4) porte la paire N°1 et les pulls N°30, 31, 32 CÔTE À CÔTE : quatre photos, quatre plaques
//       (chacune SON N°), « 4/4 » ; aucun rouge (deux N° dans une case ne sont pas un doublon) ;
//   E2  la case mA:4 (tient 3) porte N°5 : la place qui reste en deux creux, « 1/3 » ;
//   E3  toucher un creux de mA:4 ⇒ la liste à ranger ; choisir N°33 ⇒ rangé À CÔTÉ de N°5, SANS question : `vrm_slots` a
//       N°33 sur mA:4, toutes les autres cases et le pool des N° identiques (aucun N° écrit ni réattribué), « 2/3 » ;
//   Q   aucune erreur, pas de défilement de côté de la page, places ≥ 44 px, aucune feuille de question ouverte.
// `SHOT=prefixe` : captures (jamais commitées). Lancer : BANC_PORT=8972 node scripts/bancs/etagere-plusieurs.cjs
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

function base() {
  const ART = { 1: 'Nike Air Max 90 noire 42', 2: 'Adidas Samba OG blanche 41', 3: 'Salomon XT-6 grise 43', 5: 'New Balance 550 crème 40',
    30: 'Pull col rond gris M', 31: 'Pull marin rayé L', 32: 'Pull laine bleu M', 33: 'Pull camionneur beige L' };
  const NUMEROS = {};
  for (const n of Object.keys(ART)) NUMEROS[String(7000 + Number(n))] = { numero: String(n), title: ART[n], photo: ph(Number(n)), accountId: '111' };
  const meubles = [{ id: 'mA', name: 'Étagère entrée', cols: 4, rows: 3, places: { '1:1': 4, '2:1': 3 } }];
  const slots = { '1': { m: 'mA', i: 0 }, '30': { m: 'mA', i: 0 }, '31': { m: 'mA', i: 0 }, '32': { m: 'mA', i: 0 }, '2': { m: 'mA', i: 1 }, '3': { m: 'mA', i: 2 }, '5': { m: 'mA', i: 4 } };
  const enLigne = Object.keys(ART).map((n) => { const id = 7000 + Number(n); const f = NUMEROS[String(id)];
    return { id, title: f.title, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: { url: f.photo }, description: '' }; });
  const nums = Object.keys(ART);
  return {
    main: { vinted_annonce_numeros: NUMEROS, vrm_meubles: meubles, vrm_slots: slots, vrm_stock_vendus: { nums: [], at: AUJ }, vinted_nums_physiques: { nums, at: AUJ },
      vrm_fiches_neuves: {}, vinted_used_numeros: nums, vrm_je_vends: { choix: 'autre' }, vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' } },
    listings: [{ id: 'harvest_111_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), nItems: enLigne.length, payload: { items: enLigne } } }],
    studio: {},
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

async function rendre(b, port, { tel, sombre }) {
  const B = base();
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
  await pg.waitForFunction(() => document.querySelectorAll('[data-et-place="mA:0"] [data-et-article] img').length >= 4, null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(600);
  return { ctx, pg, errs, B };
}
const shot = async (pg, nom, sel) => { if (!process.env.SHOT) return; if (sel) { const e = pg.locator(sel).first(); await e.scrollIntoViewIfNeeded().catch(() => {}); } await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png` }).catch(() => {}); };
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && r.width > 0 && r.height > 0; };
  const cas = (id) => { const e = document.querySelector(`[data-et-place="${id}"]`); if (!e) return null;
    const arts = [...e.querySelectorAll('[data-et-article]')];
    return { multi: e.getAttribute('data-et-multi'), places: e.getAttribute('data-et-places'), cap: (e.querySelector('[data-et-cap]') || {}).textContent || '',
      nums: arts.map((a) => (a.querySelector('.n-plaque-numero') || {}).textContent || '').join(','), imgs: arts.filter((a) => a.querySelector('img')).length,
      reste: e.querySelectorAll('[data-et-reste]').length, statuts: arts.map((a) => a.getAttribute('data-et-statut')).join(','), large: Math.round(e.getBoundingClientRect().width) }; };
  const petits = [...document.querySelectorAll('.et-place, .et-statut')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).length;
  const rouges = document.querySelectorAll('[data-et-statut="doublon"], [data-n-doublon]').length;
  const feuille = !!document.querySelector('[data-ask-choix], [role="alertdialog"]');
  return { c0: cas('mA:0'), c4: cas('mA:4'), simple: !!document.querySelector('button[data-et-place="mA:1"]'), petits, rouges, feuille, sw: document.documentElement.scrollWidth, iw: innerWidth };
});
const lireLs = (pg) => pg.evaluate(() => ({ slots: JSON.parse(localStorage.getItem('vrm_slots') || 'null'), pool: localStorage.getItem('vinted_used_numeros'), meubles: localStorage.getItem('vrm_meubles') }));

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [tel, sombre] of [[true, false], [true, true], [false, false], [false, true]]) {
      const nom = `${tel ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      const r = await rendre(b, port, { tel, sombre });
      let g = await lire(r.pg);
      const ls0 = await lireLs(r.pg);
      dit(g.c0 && g.c0.multi === '4' && g.c0.places === '4' && g.c0.nums === '1,30,31,32' && g.c0.imgs === 4 && g.c0.cap === '4/4' && !g.rouges, `${nom} : E1 — la paire et 3 pulls côte à côte, chacun SA plaque, « 4/4 », aucun rouge`, JSON.stringify({ c0: g.c0, rouges: g.rouges }));
      dit(g.c4 && g.c4.multi === '1' && g.c4.reste === 2 && g.c4.cap === '1/3' && g.simple, `${nom} : E2 — case qui tient 3 : N°5 et deux creux, « 1/3 » ; une case d'hier reste simple`, JSON.stringify(g.c4));
      dit(!r.errs.length && g.sw <= g.iw && !g.petits, `${nom} : Q — sans erreur, sans défilement de côté, cibles ≥ 44`, JSON.stringify({ e: r.errs.slice(0, 2), sw: g.sw, iw: g.iw, petits: g.petits }));
      await shot(r.pg, nom + '-case', '[data-et-place="mA:0"]');
      // E3 : un creux de mA:4 ⇒ la liste ⇒ N°33.
      const creux = r.pg.locator('[data-et-reste="mA:4"]').first(); await creux.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await creux.tap(); else await creux.click();
      // (4 déc.) la ligne de la feuille « placer » porte SON N° en donnée (`data-placer-num`) ; sa plaque n'écrit plus « N° » en texte.
      const choix = r.pg.locator('[data-placer-num="33"]').last();
      await choix.waitFor({ timeout: 8000 }).catch(() => {});
      await shot(r.pg, nom + '-liste');
      if (tel) await choix.tap().catch(() => {}); else await choix.click().catch(() => {});
      await r.pg.waitForTimeout(900);
      g = await lire(r.pg);
      const ls1 = await lireLs(r.pg);
      const autres = (s) => JSON.stringify(Object.fromEntries(Object.entries(s || {}).filter(([k]) => k !== '33').sort()));
      dit(ls1.slots && ls1.slots['33'] && ls1.slots['33'].m === 'mA' && ls1.slots['33'].i === 4 && autres(ls1.slots) === autres(ls0.slots) && ls1.pool === ls0.pool && ls1.meubles === ls0.meubles,
        `${nom} : E3 — N°33 rangé à côté de N°5 (mA:4), rien d'autre ne bouge, aucun N° écrit`, JSON.stringify({ s33: ls1.slots && ls1.slots['33'], memePool: ls1.pool === ls0.pool }));
      dit(!g.feuille && g.c4 && g.c4.multi === '2' && g.c4.nums === '5,33' && g.c4.cap === '2/3', `${nom} : E3 — sans question ; la case montre N°5 et N°33, « 2/3 »`, JSON.stringify({ feuille: g.feuille, c4: g.c4 }));
      await shot(r.pg, nom + '-apres', '[data-et-place="mA:4"]');
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\netagere-plusieurs : tout est vert');
  process.exit(ko ? 1 : 0);
})();
