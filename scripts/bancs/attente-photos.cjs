// ═══════════════════════════════════════════════════════════
//  BANC — LES PHOTOS DE L'ARTICLE EN ATTENTE, MODIFIABLES DANS SA FICHE (2 déc., lot attente-photos)
//  Julien (2 déc., iPhone, la feuille « Article en attente ») : « Ici je veux pouvoir modifier et ajouter des photos. »
//  Construit la page du banc en-attente (outils/en-attente/banc.jsx : le VRAI dossier, la VRAIE fiche, base INVENTÉE) ; la base
//  Supabase est SIMULÉE ici (page.route) au comparer-et-échanger de PostgREST (`data->>rev`) : le dossier N°215 a 6 photos PNG
//  fabriquées ici (aucune vraie image). Mesures (data-* et nombres, jamais un libellé) :
//   B. la fiche N°215 montre la BANDE des 6 photos, la 1re = la photo du haut de la fiche ; aucun débordement ; cibles ≥ 44 au doigt (390) ;
//      un seul bouton plein dans la fiche ;
//   C. ☆ sur la 4e ⇒ ENREGISTRÉE 1re (la ligne studio relue), la fiche dit l'ordre du dépôt et la couverture, la photo du haut suit ;
//   K. ← → au clavier (ordinateur) / appui long + glisser au doigt (téléphone) ⇒ l'ordre ENREGISTRÉ suit ; chaque image intacte ;
//   X. × ⇒ la photo disparaît, « Annuler » ⇒ revenue, RIEN écrit ; × puis 5 s ⇒ retirée en base, les autres intactes ;
//   A. Photothèque (3 PNG) sur un dossier MARQUÉ (clé du vendeur, id 4242) : écriture TENUE ⇒ les 3 disent « enregistrement » ;
//      relâchée ⇒ 9 photos en base, les 6 d'avant intactes et à leur place, chaque nouvelle porte la marque LUE (id 4242) ;
//   L. lecture ratée ⇒ rien écrit, la bande revient à l'ordre enregistré, c'est dit ;
//   E. toucher une photo l'ouvre ; « Appliquer » (réglages du studio) ⇒ l'image change en base, l'original gardé, la marque relue
//      (4242) ; « Original » ⇒ l'image d'avant revient ;
//   R. « Rafale » ouvre l'appareil de VRM (caméra simulée de Chromium, une mire inventée) ; 2 photos ⇒ ajoutées au dossier.
//  `--prouve` : mutations (photos ajoutées sans marque ; retrait écrit tout de suite ; bande pas remise après une lecture ratée ;
//  fiche pas mise à jour) ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire), 390 tactile ×2 et 1512, clair et sombre — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8973;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-attente-photos');
const DOSSIER = path.join(os.tmpdir(), 'banc-attente-photos-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

// Une image INVENTÉE (PNG) : un fond clair, un ovale « chaussure » teinté par `seed`, un peu de grain.
function png(seed, w = 300, h = 400) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); let s = seed * 7919 + 1;
  const teinte = [[60, 70, 90], [150, 60, 50], [40, 110, 80], [170, 150, 60], [90, 60, 130], [30, 30, 35], [120, 120, 125], [70, 120, 160], [160, 100, 60]][seed % 9];
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff; const g = (s % 21) - 10;
    const dans = ((x - w / 2) / (w * 0.38)) ** 2 + ((y - h * 0.6) / (h * 0.16)) ** 2 < 1;
    const i = y * (w * 3 + 1) + 1 + x * 3; for (let c = 0; c < 3; c++) raw[i + c] = Math.max(0, Math.min(255, (dans ? teinte[c] + 30 * Math.sin((x + seed * 9) / 11) : 214 - y / 12) + g)); } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const dataPng = (i) => 'data:image/png;base64,' + png(i).toString('base64');
const CLE = 'c0ffee'.repeat(10) + 'c0ff';   // la clé de marque INVENTÉE du vendeur du banc (64 hex)

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    // La page du banc en-attente, avec : la base studio qui ÉCRIT (withOwner), les textes du studio, le magasin exposé, les
    // lectures de marque exposées (les VRAIES fonctions de src/enAttente/photos.js).
    b.onLoad({ filter: /outils[\\/]en-attente[\\/]banc\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      s = s.replace("STUDIO_BASE: { url: location.origin, auth: () => ({}) },", "STUDIO_BASE: { url: location.origin, auth: (x) => ({ ...(x || {}) }), withOwner: (o) => ({ ...o, owner: 'banc' }) },");
      s = s.replace("import frAvant from", "import frMeme from '../../src/i18n/langues/fr/memePhoto.js';\nimport * as PHB from '../../src/enAttente/photos.js';\nimport frAvant from");
      s = s.replace("ajouterSourceApp(frNatif);", "ajouterSourceApp(frMeme); window.__PH = PHB; ajouterSourceApp(frNatif);");
      s = s.replace("window.__lireStore = (k) => store[k];", "window.__lireStore = (k) => store[k]; window.__store = store;");
      return { contents: s, loader: 'jsx' };
    });
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/]enAttente[\\/]PhotosArticle\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8'); const avant = s;
      if (mutation === 'sans-marque') s = s.replace("const marque = marqueAPoser(fiche(), (M.load('vrm_cle_marque', null) || {}).cle);\n    if (marque.type", "const marque = { type: 'aucune' };\n    if (marque.type");
      if (mutation === 'retrait-direct') s = s.replace('const DELAI_ANNULER = 5000;', 'const DELAI_ANNULER = 0;');
      if (mutation === 'pas-remise') s = s.replace("if (vivant.current) { setPhotos(avant); dire(", "if (vivant.current) { dire(");
      if (mutation === 'fiche-oubliee') s = s.replace('M.modifierArticleEnAttente(f.id, ficheApres(fiche(), r.photos, empreintes));', '');
      if (s === avant) throw new Error('mutation sans effet : ' + mutation);
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// LA BASE SIMULÉE (côté banc) : app_data { id → data } ; la vraie forme des projections (`select=id,data->photos`, `select=data`,
// `p:data->photos->0->>img`), PATCH gardé par `data->>rev`, POST 409 si la ligne existe. `tenir` : une promesse qui retient les
// écritures ; `panneLecture` : la relecture du dossier (like.) rate.
function base() {
  const B = { lignes: {}, ecritures: 0, tenir: null, panneLecture: false };
  B.poser = () => { B.lignes = { studio_photos_215: { numero: '215', cle: '215', rev: 2, photos: Array.from({ length: 6 }, (_, i) => ({ id: 'e1banc-' + i, img: dataPng(i), at: '2026-12-01T10:00:00.000Z' })) } }; };
  B.poser();
  B.route = async (route) => {
    const req = route.request(); const u = decodeURIComponent(req.url()); const meth = req.method();
    const json = (s, b) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
    if (meth === 'GET') {
      const like = /id=like\.([\w]+)\*/.exec(u), eq = /id=eq\.([\w]+)/.exec(u), dans = /id=in\.\(([^)]*)\)/.exec(u);
      if (like) { if (B.panneLecture) return json(500, {}); return json(200, Object.entries(B.lignes).filter(([k]) => k.startsWith(like[1])).map(([id, d]) => ({ id, photos: d.photos }))); }
      if (eq) return json(200, B.lignes[eq[1]] ? [{ id: eq[1], data: B.lignes[eq[1]] }] : []);
      if (dans) return json(200, dans[1].split(',').filter((k) => B.lignes[k]).map((k) => ({ id: k, p: (B.lignes[k].photos[0] || {}).img })));
      return json(200, []);
    }
    if (B.tenir) await B.tenir;
    B.ecritures++;
    const corps = JSON.parse(req.postData() || '{}');
    if (meth === 'POST') { const l = Array.isArray(corps) ? corps[0] : corps; if (B.lignes[l.id]) return json(409, {}); B.lignes[l.id] = l.data; return json(201, [l]); }
    const eq = /id=eq\.([\w]+)/.exec(u); const rv = /data->>rev=(eq\.(\d+)|is\.null)/.exec(u);
    const cur = B.lignes[eq && eq[1]]; const revCur = cur && Number.isSafeInteger(cur.rev) ? cur.rev : null;
    if (!cur || revCur !== (rv && rv[2] != null ? Number(rv[2]) : null)) return json(200, []);
    B.lignes[eq[1]] = corps.data; return json(200, [{ id: eq[1] }]);
  };
  B.ids = () => Object.entries(B.lignes).filter(([k]) => /^studio_photos_215(_s\d+)?$/.test(k)).sort().flatMap(([, d]) => d.photos.map((p) => p.id));
  B.img = (id) => { for (const d of Object.values(B.lignes)) for (const p of d.photos || []) if (p.id === id) return p; return null; };
  return B;
}

const MESURE = () => {
  const feuille = [...document.querySelectorAll('[data-ea-article]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const dlg = feuille ? (feuille.closest('[role="dialog"]') || feuille) : document.body;
  const r = { debord: document.scrollingElement.scrollWidth - innerWidth, pleins: dlg.querySelectorAll('[data-n-variante="plein"]').length, cibles: [] };
  const bande = dlg.querySelector('[data-eap-bande]');
  for (const el of dlg.querySelectorAll('button, a[href], [role="button"], input:not([type="file"]):not([hidden]), .n-rangee[tabindex]')) {
    const b = el.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (bande && bande.contains(el) && (b.right < bande.getBoundingClientRect().left || b.left > bande.getBoundingClientRect().right)) continue;   // hors de la bande visible
    if (el.matches('input[type="checkbox"]') && el.closest('.n-rangee') && el.closest('.n-rangee').getBoundingClientRect().height >= 44) continue;
    if (el.closest('.n-pourquoi') && el.tagName !== 'SUMMARY') continue;
    if (b.width < 43.5 || b.height < 43.5) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return r;
};
const BANDE = () => { const g = document.querySelector('[data-eap-bande]'); const t = g ? [...g.querySelectorAll(':scope > .ea-tuile')] : [];
  const tete = document.querySelector('[data-ea-article] .ea-tete img');
  return { n: t.length, cles: t.map((x) => x.getAttribute('data-ea-tuile')), etats: t.map((x) => x.getAttribute('data-etat')), tete: tete ? tete.getAttribute('src') : '',
    premiere: t[0] ? (t[0].querySelector('.ea-tuile-avant') || {}).src || '' : '', annuler: !!document.querySelector('[data-eap-annuler]'), dit: !!document.querySelector('[data-eap-dit]'),
    groupe: (document.querySelector('[data-eap]') || { getAttribute: () => '' }).getAttribute('data-eap') }; };
async function glisserAuDoigt(page, de, vers) {
  const r = await page.evaluate(([a, b]) => { const t = [...document.querySelectorAll('[data-eap-bande] > .ea-tuile')]; const q = (e) => { const x = e.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 + 10 }; }; return [q(t[a]), q(t[b])]; }, [de, vers]);
  const cdp = await page.context().newCDPSession(page);
  const pt = (p) => [{ x: p.x, y: p.y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(r[0]) });
  await page.waitForTimeout(450);
  for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt({ x: r[0].x + (r[1].x - r[0].x) * k / 10, y: r[0].y + (r[1].y - r[0].y) * k / 10 }) }); await page.waitForTimeout(16); }
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
const attendre = async (page, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await page.waitForTimeout(80); } return false; };

async function passe(nav, { largeur, hauteur, tactile, theme, complet }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme, permissions: ['camera'] });
  const page = await ctx.newPage();
  const B = base(); await page.route('**/rest/v1/app_data**', B.route);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  const shot = (q) => (PROUVE ? null : page.screenshot({ path: path.join(SHOTS, `${q}-${nom}.png`) }));
  const toucher = (sel) => (tactile ? page.tap(sel) : page.click(sel));
  await page.goto(`http://127.0.0.1:${PORT}/?v=plein&theme=${theme}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  // Le dossier N°215 est MARQUÉ (clé du vendeur, identifiant 4242) : les photos ajoutées doivent l'être aussi.
  await page.evaluate((cle) => { const s = window.__store; s.vrm_cle_marque = { v: 1, cle }; s.vrm_fiches_neuves.e1banc = { ...s.vrm_fiches_neuves.e1banc, marquees: true, marqueId: 4242,
    depot: { photos: ['e1banc-0', 'e1banc-1', 'e1banc-2', 'e1banc-3', 'e1banc-4', 'e1banc-5'], couverture: 'e1banc-0' } }; }, CLE);
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-fiche="215"]', { timeout: 8000 });
  await page.click('[data-ea-fiche="215"]');
  await page.waitForSelector('[data-eap-bande]', { timeout: 8000 });
  await page.waitForTimeout(500);
  let g = await page.evaluate(BANDE);
  const m0 = await page.evaluate(MESURE);
  await shot('fiche');
  dit(g.n === 6 && g.cles.join() === 'e1banc-0,e1banc-1,e1banc-2,e1banc-3,e1banc-4,e1banc-5' && g.tete && g.tete === g.premiere, `${nom} B. la bande des 6 photos, la 1re = la photo du haut`, g);
  dit(m0.debord <= 0 && (!tactile || !m0.cibles.length) && m0.pleins === 1, `${nom} B. aucun débordement, ${tactile ? 'cibles ≥ 44 au doigt, ' : ''}un seul bouton plein`, m0);

  // C · couverture
  await page.click('[data-eap-bande] [data-ea-mettre-couverture="e1banc-3"]', { force: true });
  await attendre(page, async () => B.ids()[0] === 'e1banc-3');
  await page.waitForTimeout(250);
  g = await page.evaluate(BANDE);
  const fiche1 = await page.evaluate(() => window.__store.vrm_fiches_neuves.e1banc.depot);
  dit(B.ids().join() === 'e1banc-3,e1banc-0,e1banc-1,e1banc-2,e1banc-4,e1banc-5' && g.cles[0] === 'e1banc-3' && g.tete === B.img('e1banc-3').img, `${nom} C. ☆ ⇒ la 4e ENREGISTRÉE 1re, la photo du haut suit`, { base: B.ids(), g });
  dit(fiche1 && fiche1.couverture === 'e1banc-3' && fiche1.photos.join() === B.ids().join(), `${nom} C. la fiche suit : ordre du dépôt = ordre du dossier, couverture = la 1re`, fiche1);

  // K · ranger
  if (process.env.SONDE) await page.evaluate(() => { window.__ev2 = []; for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, (e) => { if (window.__ev2.length < 40) window.__ev2.push(t + ':' + Math.round(e.clientX)); }, true); });
  await page.evaluate(() => { const b = document.querySelector('[data-eap-bande]'); if (b) b.scrollLeft = 0; }); await page.waitForTimeout(900); await page.evaluate(() => { const b = document.querySelector('[data-eap-bande]'); if (b) b.scrollLeft = 0; }); await page.waitForTimeout(100);
  if (tactile) await glisserAuDoigt(page, 1, 2);
  else { await page.focus('[data-eap-bande] > .ea-tuile:nth-child(2) .ea-tuile-cadre'); await page.keyboard.press('ArrowRight'); }
  if (process.env.SONDE) console.log(await page.evaluate(() => [window.__ev2.join(' '), [...document.querySelectorAll('[data-eap-bande] > .ea-tuile')].map((t) => Math.round(t.getBoundingClientRect().left)).join(',')]));
  const voulu = 'e1banc-3,e1banc-1,e1banc-0,e1banc-2,e1banc-4,e1banc-5';
  const ouverteApresGlisser = await page.evaluate(() => !!document.querySelector('[data-eap-photo]'));
  await attendre(page, async () => B.ids().join() === voulu);
  const intactes = B.ids().every((id) => B.img(id).img === dataPng(Number(id.slice(-1))));
  dit(B.ids().join() === voulu && intactes, `${nom} K. ${tactile ? 'appui long + glisser au doigt' : '→ au clavier'} ⇒ l'ordre ENREGISTRÉ suit, chaque image intacte`, B.ids());
  dit(!ouverteApresGlisser, `${nom} K. ranger n'ouvre pas la photo`);

  // X · retirer, annuler
  let e0 = B.ecritures;
  await page.click('[data-eap-bande] [data-ea-retirer="e1banc-2"]', { force: true });
  await page.waitForTimeout(250);
  g = await page.evaluate(BANDE);
  const cache = !g.cles.includes('e1banc-2') && g.annuler;
  if (complet) await shot('annuler');
  await toucher('[data-eap-annuler]');
  await page.waitForTimeout(5600);
  g = await page.evaluate(BANDE);
  dit(cache && g.cles.includes('e1banc-2') && B.ecritures === e0 && B.ids().length === 6, `${nom} X. × puis « Annuler » ⇒ la photo revient, RIEN écrit`, { cache, g: g.cles, ecr: B.ecritures - e0 });
  await page.click('[data-eap-bande] [data-ea-retirer="e1banc-2"]', { force: true });
  await attendre(page, async () => B.ids().length === 5, 9000);
  dit(B.ids().join() === 'e1banc-3,e1banc-1,e1banc-0,e1banc-4,e1banc-5', `${nom} X. × puis 5 s ⇒ retirée en base, les autres intactes et à leur place`, B.ids());

  // A · ajouter (photothèque), écriture TENUE
  let lacher; B.tenir = new Promise((ok) => { lacher = ok; });
  await page.setInputFiles('[data-eap-fichiers]', [7, 8, 6].map((i) => ({ name: `ajout-${i}.png`, mimeType: 'image/png', buffer: png(i) })));
  const vuTenu = await attendre(page, async () => { const x = await page.evaluate(BANDE); return x.n === 8 && x.etats.slice(5).every((e) => e === 'enregistrement'); });
  if (complet || !tactile) await shot('ajout-tenu');
  B.tenir = null; lacher();
  await attendre(page, async () => B.ids().length === 8);
  await page.waitForTimeout(400);
  g = await page.evaluate(BANDE);
  const neuves = B.ids().slice(5);
  const lus = await page.evaluate(async ([imgs, cle]) => Promise.all(imgs.map((s) => window.__PH.lireMarqueCleImage(s, cle))), [neuves.map((id) => B.img(id).img), CLE]);
  dit(vuTenu, `${nom} A. écriture tenue ⇒ les 3 photos ajoutées disent « enregistrement »`);
  dit(B.ids().slice(0, 5).join() === 'e1banc-3,e1banc-1,e1banc-0,e1banc-4,e1banc-5' && neuves.length === 3 && g.n === 8 && g.etats.every((e) => e === 'garde'), `${nom} A. relâchée ⇒ 8 en base, les 5 d'avant intactes et à leur place`, { base: B.ids(), g });
  dit(lus.length === 3 && lus.every((l) => l && l.etat === 'lu' && Number(l.id) === 4242), `${nom} A. chaque photo ajoutée porte la marque du dossier, LUE (id 4242)`, lus);

  // L · lecture ratée
  e0 = B.ecritures; B.panneLecture = true;
  const avantL = B.ids().join();
  await page.click('[data-eap-bande] [data-ea-mettre-couverture="e1banc-5"]', { force: true });
  await attendre(page, async () => (await page.evaluate(BANDE)).dit);
  await page.waitForTimeout(300);
  g = await page.evaluate(BANDE); B.panneLecture = false;
  if (complet) await shot('lecture-ratee');
  dit(B.ecritures === e0 && B.ids().join() === avantL && g.cles.slice(0, 5).join() === avantL.split(',').slice(0, 5).join() && g.dit, `${nom} L. lecture ratée ⇒ rien écrit, la bande revient à l'ordre enregistré, c'est dit`, { ecr: B.ecritures - e0, g: g.cles });

  // E · ouvrir, retoucher, original
  await page.waitForTimeout(5200);
  if (process.env.SONDE) { await page.evaluate(() => { window.__ev = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, (e) => window.__ev.push(t + ':' + (e.target.className || e.target.tagName)), true); }); }
  await toucher('[data-eap-bande] > .ea-tuile:nth-child(2) .ea-tuile-cadre');
  if (process.env.SONDE) { await page.waitForTimeout(500); console.log(await page.evaluate(() => window.__ev)); }
  await page.waitForSelector('[data-eap-photo="e1banc-1"]', { timeout: 6000 });
  await page.waitForTimeout(450);
  const mV = await page.evaluate(() => { const d = document.querySelector('[data-eap-photo]'); const dlg = d.closest('[role="dialog"]') || d; const c = [];
    for (const el of dlg.querySelectorAll('button, [role="button"], summary')) { const b = el.getBoundingClientRect(); if (b.width && b.height && b.bottom > 0 && b.top < innerHeight && (b.width < 43.5 || b.height < 43.5)) c.push((el.textContent || '').trim().slice(0, 20) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); }
    return { cibles: c, debord: document.scrollingElement.scrollWidth - innerWidth }; });
  await shot('photo');
  dit((!tactile || !mV.cibles.length) && mV.debord <= 0, `${nom} E. la photo ouverte : ${tactile ? 'cibles ≥ 44 au doigt, ' : ''}aucun débordement`, mV);
  const avantE = B.img('e1banc-1').img;
  await toucher('[data-eap-retoucher]');
  await attendre(page, async () => { const p = B.img('e1banc-1'); return p && p.original; }, 15000);
  const pE = B.img('e1banc-1');
  const luE = pE && pE.original ? await page.evaluate(([s, cle]) => window.__PH.lireMarqueCleImage(s, cle), [pE.img, CLE]) : null;
  dit(pE && pE.original === avantE && pE.img !== avantE && luE && luE.etat === 'lu' && Number(luE.id) === 4242, `${nom} E. « Appliquer » ⇒ l'image change en base, l'original gardé, la marque relue (4242)`, { original: !!(pE && pE.original), lu: luE });
  if (complet) await shot('retouchee');
  await page.waitForSelector('[data-eap-original]', { timeout: 5000 }).catch(() => {});
  await toucher('[data-eap-original]');
  await attendre(page, async () => { const p = B.img('e1banc-1'); return p && !p.original; });
  dit(B.img('e1banc-1').img === avantE && !B.img('e1banc-1').original, `${nom} E. « Original » ⇒ l'image d'avant revient`);
  await page.evaluate(() => { const c = [...document.querySelectorAll('.n-feuille-croix')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (c) c.click(); });
  await page.waitForTimeout(500);

  // R · la rafale
  if (complet || !tactile) {
    await toucher('[data-eap-rafale]');
    const pret = await attendre(page, async () => page.evaluate(() => { const r = document.querySelector('[data-ea-rafale]'); return r && r.getAttribute('data-etat') === 'pret'; }), 10000);
    if (pret) { for (let i = 0; i < 2; i++) { await page.click('[data-ea-raf-declencheur]', { force: true }); await attendre(page, async () => page.evaluate((n) => Number((document.querySelector('[data-ea-rafale]') || { getAttribute: () => 0 }).getAttribute('data-ea-prises')) >= n, i + 1), 6000); } }
    await page.waitForTimeout(300);
    if (complet) await shot('rafale');
    await page.click('[data-ea-raf-terminer]', { force: true }).catch(() => {});
    await attendre(page, async () => B.ids().length === 10, 12000);
    dit(pret && B.ids().length === 10 && B.ids().slice(0, 8).join() === 'e1banc-3,e1banc-1,e1banc-0,e1banc-4,e1banc-5,' + neuves.join(), `${nom} R. « Rafale » : l'appareil de VRM, 2 prises ⇒ ajoutées à la fin du dossier`, B.ids());
    await page.waitForTimeout(400);
    await shot('apres-rafale');
  }
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light', complet: true }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' }];
  try {
    if (PROUVE) {
      let tout = true;
      for (const mut of ['sans-marque', 'retrait-direct', 'pas-remise', 'fiche-oubliee']) {
        await construire(mut); rouges = 0; verts = 0;
        try { await passe(nav, passes[2]); } catch (e) { rouges++; }
        console.log(rouges ? `  ✅ mutation « ${mut} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mut} » : rien n'a rougi`);
        if (!rouges) tout = false;
      }
      rouges = tout ? 0 : 1;
    } else {
      await construire(null);
      const seules = (process.env.PASSES || '').split(',').filter(Boolean).map(Number);
      for (const [i, p] of passes.entries()) if (!seules.length || seules.includes(i)) { console.log(`— ${p.largeur} ${p.theme}`); await passe(nav, p); }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
