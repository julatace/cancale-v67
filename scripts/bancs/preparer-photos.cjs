// ═══════════════════════════════════════════════════════════
//  BANC — LE « + » DE LA BARRE ET « PRÉPARER MES PHOTOS » (30 nov., lot marque-lue)
//  Julien : « un onglet où je prépare mes photos […] un dossier à part à chaque fois et ça attribue à chaque fois un numéro ;
//  ça modifie la photo pour que ça puisse reconnaître » ; puis « mets un plus en plein milieu en bas, même sur téléphone ».
//  Construit outils/en-attente/preparer.jsx (esbuild, hors paquet de prod) : la VRAIE BarreOnglets (son `centre`) et la VRAIE
//  feuille (`Creer` global) sur une base INVENTÉE ; des photos INVENTÉES (PNG fabriqués ici). 390 × 844 tactile, 320 × 568
//  tactile, 1512 × 900 ; clair et sombre. Mesures (data-* et nombres) :
//   B. la barre : 5 onglets de même largeur (± 2 px) sur une rangée, libellés entiers, et RIEN d'autre dedans ; le « + » est en
//      haut, hors de la barre, ≥ 44 × 44, jamais `aria-current`, le toucher au centre tombe sur lui ; rien ne déborde.
//      (1er janv. 2027) Julien, 4 déc. au soir : « mets le + en haut de la page à côté du Scan » — ce banc jugeait encore l'ancien rond
//      au milieu de la barre (30 nov.), que l'app ne monte plus (src/App.jsx, `BarreOnglets` sans `centre`) ;
//   F. le « + » ouvre la feuille ; « Prendre une photo » et « Choisir dans mes photos » côte à côte (même hauteur) ;
//      l'entrée de prise : capture="environment" + multiple ; celle de la photothèque : multiple, sans capture ;
//   M. plusieurs prises d'affilée s'ajoutent au MÊME dossier (1 + 1 + 3 = 5), la feuille reste ouverte ;
//   (1er janv. 2027) l'offre Tout VRM est SERVIE (`plan=pro`) : depuis le 21 déc. la marque n'est posée que dans cette offre
//      (src/abonnement/filigraneOffre.js) ; « Marquer mes photos » est à l'étape Photos, sous « Réglages des photos » (un pli) ;
//   R. « Marquer mes photos » allumé sans réglage posé ; « Réserver » ⇒ le N° = le plus haut servi + 1 (jamais un trou) ;
//      la marque LUE sur la photo réservée = SON N° ; « Article suivant » ⇒ dossier vide, N° suivant (jamais le même) ;
//   L. une marque lue sur SON annonce Leboncoin (inventée) relie la fiche seule (`vrm_lbc_liens`, par: 'marque') ;
//   P. un seul plein par feuille ; cibles ≥ 44 (tactile) ; aucune couleur orange / violette sur le « + ».
//  `--prouve` : mutations (une colonne de moins dans la barre : un onglet passe à la ligne ; la marque éteinte par défaut) ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire) — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));   // les adresses de public/ (/brands/*) restent externes, la même règle pour tous les bancs
const PORT = Number(process.env.BANC_PORT) || 8953;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-preparer-photos');
const DOSSIER = path.join(os.tmpdir(), 'banc-preparer-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };

// Un PNG INVENTÉ (dégradé, disque, grain) : aucune photo réelle.
function png(seed, w = 480, h = 600) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); let s = seed * 9301 + 49297;
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { s = (s * 9301 + 49297) % 233280; const g = (s / 233280 - 0.5) * 16; const dans = (x - w / 2) ** 2 + (y - h / 2) ** 2 < (w / 3) ** 2;
    const v = dans ? 90 + 40 * Math.sin((x + y + seed * 13) / 11) : 205 + 25 * Math.sin(x / 41 + seed) * Math.cos(y / 57); const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v + g; raw[i + 1] = v * 0.96 + g; raw[i + 2] = v * 0.9 + g; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/](natif[\\/]BarreOnglets|enAttente[\\/]EnAttente)\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'sans-colonne') s = s.replace("'--n-onglets-n': onglets.length || 1", "'--n-onglets-n': (onglets.length || 1) - 1");
      if (mutation === 'marque-eteinte') s = s.replace("'actif' in r ? !!r.actif : true;", "'actif' in r ? !!r.actif : false;");
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/rest/v1/app_data') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const BARRE = () => {
  const nav = document.querySelector('nav[data-n-onglets]'); const r = nav.getBoundingClientRect();
  const enfants = [...nav.children].filter((x) => x.offsetWidth > 0);
  const tabs = [...nav.querySelectorAll(':scope > .n-onglet')].map((b) => { const q = b.getBoundingClientRect(); const l = b.querySelector('.n-onglet-libelle'); return { w: q.width, x: q.left, coupe: l.scrollWidth > l.clientWidth + 1, police: parseFloat(getComputedStyle(l).fontSize) }; });
  const p = document.querySelector('[data-nav-plus]'); const q = p ? p.getBoundingClientRect() : null; const disque = p; const qd = disque ? disque.getBoundingClientRect() : null;
  const hit = q ? document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) : null;
  const fond = disque ? getComputedStyle(disque).backgroundColor : '';
  const t0 = enfants.length ? enfants[0].getBoundingClientRect().top : 0;
  const uneLigne = enfants.every((e) => { const q = e.getBoundingClientRect(); return Math.abs(q.top - t0) <= 2 && q.bottom <= r.bottom + 1.5 && q.right <= r.right + 0.5; });
  return { uneLigne, n: tabs.length, larg: tabs.map((t) => Math.round(t.w)), coupes: tabs.filter((t) => t.coupe).length, police: Math.min(...tabs.map((t) => t.police)), autres: enfants.filter((e) => !e.classList.contains('n-onglet')).length, horsBarre: !!p && !nav.contains(p) && p.getBoundingClientRect().bottom < r.top,
    plus: q ? { w: Math.round(qd.width), h: Math.round(qd.height), cw: Math.round(q.width), ch: Math.round(q.height), cx: q.left + q.width / 2 } : null, touche: !!hit && !!p && p.contains(hit), courant: p ? p.getAttribute('aria-current') : 'x',
    dans: q ? q.left >= 0 && q.top >= 0 && q.right <= innerWidth + 0.5 : false, debord: document.scrollingElement.scrollWidth - innerWidth, fond, vw: innerWidth };
};
const MESURE = () => {
  const dlg = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = dlg ? (dlg.closest('[role="dialog"]') || dlg) : document.body;
  const r = { pleins: box.querySelectorAll('[data-n-variante="plein"]').length, cibles: [], debord: document.scrollingElement.scrollWidth - innerWidth };
  for (const el of box.querySelectorAll('button, [role="button"], input:not([type="file"]):not([hidden])')) {
    const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || b.bottom < 0 || b.top > innerHeight || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (el.matches('input[type="checkbox"]') && el.closest('.n-rangee') && el.closest('.n-rangee').getBoundingClientRect().height >= 44) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return r;
};
// Orange (teinte 15–45°) ou violet (260–320°) saturé : refusés (§3 Palette).
const teinteInterdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 45) || (h >= 260 && h <= 320); };

// (21 déc., nouvel-article) « Nouvel article » est pas à pas : photos → détails → prix → où (« Créer l'article » = `data-ea-reserver`).
const allerCreer = async (page) => { for (const e of ['photos', 'details', 'prix']) { await page.click(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); } };
async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&plan=pro&barre=app`);
  await page.waitForSelector('nav[data-n-onglets] .n-onglet', { timeout: 15000, state: 'attached' }); await page.waitForSelector('[data-nav-plus]', { timeout: 15000 });
  await page.waitForTimeout(300);
  const b = await page.evaluate(BARRE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `barre-${nom}.png`) });
  dit(b.uneLigne && b.n === 5 && Math.max(...b.larg) - Math.min(...b.larg) <= 2 && b.autres === 0, `${nom} B. une seule rangée : 5 onglets égaux (${b.larg.join(' · ')}), rien d’autre dans la barre`, b);
  dit(b.plus && b.plus.w >= 44 && b.plus.h >= 44 && b.plus.cw >= 44 && b.horsBarre && b.dans && b.touche && b.courant === null, `${nom} B. le « + » : ≥ 44 × 44, en haut et hors de la barre, toucher juste, jamais « onglet actif »`, b.plus);
  dit(b.coupes === 0 && b.police >= 9 && b.debord <= 0, `${nom} B. libellés entiers (≥ 9 px), rien ne déborde`, { coupes: b.coupes, police: b.police, debord: b.debord });
  dit(!teinteInterdite(b.fond) && !/^rgb\(9\d, 2\d\d, 1\d\d\)$/.test(b.fond), `${nom} B. le « + » perle / encre, ni orange, ni violet, ni vert (${b.fond})`, b.fond);
  // F · le « + » ouvre la feuille
  // (1er déc., rafale-plus) le « + » ouvre la feuille d'actions ; « Préparer une annonce » ouvre la feuille.
  if (tactile) await page.tap('[data-nav-plus]'); else await page.click('[data-nav-plus]');
  await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(350);
  if (tactile) await page.tap('[data-nv-action="preparer"]'); else await page.click('[data-nv-action="preparer"]');
  await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(450);
  const f = await page.evaluate(() => {
    // (23 déc., créer-une-annonce) À vide, les sources en tuiles égales : « Prendre des photos » · « Galerie » (· « Déjà photographiés »).
    const p = document.querySelector('[data-na-source="prendre"]'), c = document.querySelector('[data-na-source="galerie"]');
    const ip = document.querySelector('input[capture]'), ic = document.querySelector('input[data-ea-fichiers]');
    const qp = p && p.getBoundingClientRect(), qc = c && c.getBoundingClientRect();
    return { ouverte: !!document.querySelector('[data-ea-creer][data-ea-global="1"]'), deux: !!(p && c), memeNiveau: !!(qp && qc && Math.abs(qp.top - qc.top) <= 2 && Math.abs(qp.height - qc.height) <= 2),
      prise: ip ? { capture: ip.getAttribute('capture'), multiple: ip.multiple, accept: ip.accept } : null, photo: ic ? { capture: ic.getAttribute('capture'), multiple: ic.multiple } : null,
      marquer: (document.querySelector('[data-ea-marquer]') || {}).getAttribute ? document.querySelector('[data-ea-marquer]').getAttribute('data-ea-marquer') : '' };
  });
  dit(f.ouverte && f.deux && f.memeNiveau, `${nom} F. le « + » ouvre « Créer une nouvelle annonce » : Prendre · Galerie, côte à côte, même taille`, f);
  dit(!f.prise && f.photo && f.photo.capture === null && f.photo.multiple, `${nom} F. prise : la caméra de VRM (31 déc. : aucun champ capture) ; photothèque : plusieurs d'un coup`, f);
  // (21 déc.) « Marquer mes photos » vit à l'étape « Où le publier » : lu là, plus bas.
  // M · plusieurs prises d'affilée, puis trois d'un coup
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(1)]);
  await page.waitForFunction(() => document.querySelector('[data-ea-photos]') && document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos') === '1', null, { timeout: 8000 }).catch(() => {});
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(2)]);
  await page.waitForFunction(() => document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos') === '2', null, { timeout: 8000 }).catch(() => {});
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(3), fichier(4), fichier(5)]);
  await page.waitForFunction(() => document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos') === '5', null, { timeout: 12000 }).catch(() => {});
  const nph = await page.evaluate(() => ({ n: document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos'), ouverte: !!document.querySelector('[data-ea-creer][data-ea-global="1"]') }));
  dit(nph.n === '5' && nph.ouverte, `${nom} M. 1 prise + 1 prise + 3 choisies = 5 photos dans le MÊME dossier, feuille ouverte`, nph);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `preparer-${nom}.png`) });
  const m1 = await page.evaluate(MESURE);
  dit(m1.pleins === 1 && m1.debord <= 0, `${nom} P. un seul plein, aucun débordement`, m1);
  if (tactile) dit(!m1.cibles.length, `${nom} P. cibles ≥ 44`, m1.cibles);
  // R · réserver ⇒ N° = plus haut servi + 1 (231), la marque lue = 231 ; « Article suivant » ⇒ 232
  await page.locator('[data-na-reglages-photos] [data-na-pli-ouvrir]').first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
  { const marquer = await page.evaluate(() => { const m = document.querySelector('[data-ea-marquer]'); return m ? m.getAttribute('data-ea-marquer') : ''; });
    dit(marquer === 'oui', `${nom} R. « Marquer mes photos » allumé sans réglage posé`, marquer); }
  await allerCreer(page);
  await page.click('[data-ea-reserver]');
  await page.waitForSelector('[data-ea-fait]', { timeout: 20000 }).catch(() => {});
  const n1 = await page.evaluate(() => (document.querySelector('[data-ea-fait]') || { getAttribute: () => '' }).getAttribute('data-ea-fait'));
  const lu1 = await page.evaluate(() => window.__lireMarque('231', 0)).catch((e) => ({ err: String(e) }));
  const lu3 = await page.evaluate(() => window.__lireMarque('231', 4)).catch((e) => ({ err: String(e) }));
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `reserve-${nom}.png`) });
  dit(n1 === '231', `${nom} R. N° réservé = le plus haut servi + 1 (231), jamais un trou`, n1);
  dit(lu1 && lu1.etat === 'lu' && lu1.numero === '231' && lu3 && lu3.numero === '231', `${nom} R. la marque LUE sur les photos réservées = SON N° (231)`, { lu1, lu3 });
  const m2 = await page.evaluate(MESURE);
  dit(m2.pleins === 1, `${nom} P. un seul plein (N° réservé)`, m2.pleins);
  await page.click('[data-ea-suivant]');
  await page.waitForFunction(() => document.querySelector('[data-ea-photos]') && document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos') === '0', null, { timeout: 6000 }).catch(() => {});
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(6)]);
  await page.waitForFunction(() => document.querySelector('[data-ea-photos]').getAttribute('data-ea-photos') === '1', null, { timeout: 8000 }).catch(() => {});
  await allerCreer(page);
  await page.click('[data-ea-reserver]');
  await page.waitForSelector('[data-ea-fait]', { timeout: 20000 }).catch(() => {});
  const n2 = await page.evaluate(() => (document.querySelector('[data-ea-fait]') || { getAttribute: () => '' }).getAttribute('data-ea-fait'));
  const pool = await page.evaluate(() => window.__lireStore('vinted_used_numeros'));
  dit(n2 === '232' && pool.filter((x) => x === '231').length === 1, `${nom} R. « Article suivant » : dossier neuf, N° suivant (232), 231 jamais redonné`, { n2, pool });
  // L · la marque lue sur SON annonce Leboncoin relie seule
  await page.evaluate(() => { window.__marquesLbc = { '2950000001': '231' }; });
  const nL = await page.evaluate(() => window.__relier());
  const L = await page.evaluate(() => ({ liens: window.__lireStore('vrm_lbc_liens'), f: window.__lireStore('vrm_fiches_neuves').f231 }));
  dit(nL === 1 && L.liens['2950000001'] === '231' && L.f.lienLbc && L.f.lienLbc.par === 'marque' && !L.liens['2950000002'], `${nom} L. marque lue sur SON annonce Leboncoin ⇒ reliée seule à N°231, aucune autre`, L);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 320, hauteur: 568, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' }];
  try {
    if (PROUVE) {
      let tout = true;
      for (const mut of ['sans-colonne', 'marque-eteinte']) {
        await construire(mut); rouges = 0; verts = 0;
        await passe(nav, passes[0]);
        console.log(rouges ? `  ✅ mutation « ${mut} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mut} » : rien n'a rougi`);
        if (!rouges) tout = false;
      }
      rouges = tout ? 0 : 1;
    } else {
      await construire(null);
      for (const p of passes) await passe(nav, p);
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
