// ═══════════════════════════════════════════════════════════
//  BANC — APRÈS LE FILIGRANE, LA SUITE ; « EN PRÉPARATION » (17 déc. 2026, lot studio-suite)
//  Julien (capture de SON iPhone, sombre : « Filigrane · N° 389 · 8 sur 8 », la photo, la bande, puis RIEN) : « j'ai mis le
//  filigrane sur mes photos, et après je suis bloqué ici, on ne me propose plus rien, je ne peux même pas retrouver mes annonces
//  en cours de création ».
//  LA CAUSE (mesurée ici) : la gravure attendait le RETOUR de `creerArticleEnAttente`, qui ne revient qu'après le registre ET le
//  rangement des 8 photos dans le dossier (`ajouterPhotosDossier`, des écritures réseau : des secondes sur un téléphone, sans
//  fin si le réseau cale) ; l'écran « 8 sur 8 » restait muet tout ce temps. Puis « Terminé » fermait tout, sans suite.
//  Ici : le VRAI atelier (Atelier.jsx, Studio.jsx, EnPreparation.jsx), le VRAI `creerArticleEnAttente` TIRÉ d'App.jsx (sa
//  marque à clé, son registre), un magasin qui écrit comme `save` (500 ms), et un rangement des photos RETENU par le banc
//  (`window.__tenirRangement`, un réseau lent) — le chemin de Julien, à 390 px sombre, « comme Julien » (iPhone, baskets
//  dessinées : scripts/bancs/_comme-julien.cjs) :
//   A  8 photos filigranées, rangement retenu : la suite se montre — « Préparer l'annonce » (le SEUL plein de l'écran), « Plus
//      tard » ; la phrase « Je range les photos… » le dit ; cibles ≥ 44 ;
//   P  « Préparer l'annonce » ⇒ la fiche de CET article, avec SES photos (les images filigranées) ; le rangement qui finit
//      ensuite ne la quitte pas ;
//   R  retour ⇒ l'accueil du studio : « En préparation », la rangée de CE N° (sa photo, ce qui manque) ;
//   T  toucher la rangée ⇒ la fiche reprend, ses photos, sur ce qui manque ;
//   L  un autre article, « Plus tard » ⇒ l'accueil du studio, les deux articles « En préparation » ;
//   +  aucun débordement, ni orange ni violet, aucune erreur de page. Captures : SHOTS.
//  `--prouve` : mutations (pas de `surFiche` ; « Plus tard » qui ferme ; accueil sans le groupe ; retour de la fiche qui ferme ;
//  reprise sans photos) ⇒ chacune DOIT rougir. Et lancé depuis l'arbre d'AVANT (git archive origin/main), le banc rougit.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const pw = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const J = require('./_comme-julien.cjs');
const PORT = Number(process.env.BANC_PORT) || 8974;
const PROUVE = process.argv.includes('--prouve');
// 390 sombre tactile par défaut (le téléphone de Julien) ; BANC_LARGEUR=1512 BANC_THEME=light pour les autres captures.
const LARGEUR = Number(process.env.BANC_LARGEUR) || 390, THEME = process.env.BANC_THEME === 'light' ? 'light' : 'dark', TACTILE = LARGEUR < 600;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-studio-suite');
const DOSSIER = path.join(os.tmpdir(), 'banc-studio-suite-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'sans-surfiche': ['App.jsx', "if (typeof c.surFiche === 'function')", 'if (false)'],
  'plus-tard-ferme': ['Atelier.jsx', 'onClick={vider} data-stu-plus-tard=""', 'onClick={fermer} data-stu-plus-tard=""'],
  'accueil-vide': ['EnPreparation.jsx', 'if (!liste.length) return null;', 'return null;'],
  'retour-ferme': ['Atelier.jsx', "else if (ficheOuverte.retour === 'studio') vider();", "else if (ficheOuverte.retour === 'studio') fermer();"],
  'reprise-sans-photos': ['Atelier.jsx', 'let finales = PHOTOS_SEANCE.get(String(f.id)) || [];', 'let finales = [];'],
};

const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const debut = app.indexOf('async function creerArticleEnAttente(');
const SRC0 = (() => { if (debut < 0) return ''; const a = app.indexOf('{', debut); let n = 0; for (let k = a; k < app.length; k++) { if (app[k] === '{') n++; else if (app[k] === '}') { n--; if (!n) return app.slice(debut, k + 1); } } return ''; })();
if (!SRC0) { dit(false, 'creerArticleEnAttente trouvée dans App.jsx'); process.exit(1); }

function construire(mutation) {
  const mut = mutation ? MUTATIONS[mutation] : null;
  let SRC = SRC0;
  if (mut && mut[0] === 'App.jsx') { if (!SRC.includes(mut[1])) throw new Error('mutation non appliquée : ' + mutation); SRC = SRC.split(mut[1]).join(mut[2]); }
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const R = (p) => JSON.stringify(path.join(RACINE, p));
  // Le VRAI `creerArticleEnAttente` (comme scripts/bancs/atelier-filigrane-reel.cjs) ; le rangement des photos RETENU par le banc.
  fs.writeFileSync(path.join(DOSSIER, 'creer-reel.gen.js'), `
import * as FC from ${R('src/enAttente/filigraneCle.js')};
import * as PH from ${R('src/enAttente/photos.js')};
let ST = null; const attente = {}, minuteurs = {};
const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\\d)/, '');
const lu = (k, d) => (ST[k] === undefined || ST[k] === null ? d : ST[k]);
const deps = {
  numeroEcritActif: () => false, numerotationPermise: () => true, isCloudReady: () => true, assurerVersionNumerotation: async () => true,
  numerosServisLus: async () => { const l = ('vinted_used_numeros' in attente ? attente.vinted_used_numeros : ST.vinted_used_numeros) || []; return { int: l.map((x) => parseInt(x, 10)).filter(Number.isFinite), cles: new Set(l.map(cleNum)) }; },
  cleNum, prochainLibre: (ints) => Math.max(0, ...ints) + 1, prefixeNumeros: () => '', entreePool: (n) => String(n), triPool: (a, b) => parseInt(a, 10) - parseInt(b, 10),
  load: lu,
  save: (k, v) => { attente[k] = v; clearTimeout(minuteurs[k]); minuteurs[k] = setTimeout(() => { ST[k] = v; delete attente[k]; delete minuteurs[k]; }, 500); },
  chargerPublie: (k, d) => (Object.prototype.hasOwnProperty.call(attente, k) ? attente[k] : lu(k, d)),
  emettreClesRelues: () => {}, cleMarqueVendeur: () => (ST.vrm_cle_marque && ST.vrm_cle_marque.cle) || null, STUDIO_BASE: {},
  descriptionTypePour: () => null, prPoserDescriptionType: (f) => f, CLE_PUBLIER_REGLAGES: 'vrm_publier_reglages',
  window, CustomEvent,
  __imp: async (m) => (/filigraneCle/.test(m) ? FC : /enAttente\\/photos/.test(m) ? PH
    : /studioPhoto/.test(m) ? { ajouterPhotosDossier: async () => { window.__rangements = (window.__rangements || 0) + 1; if (window.__tenirRangement) await window.__tenirRangement(); return { ok: true }; } } : {}),
};
const creer = new Function(...Object.keys(deps), ${JSON.stringify(SRC.replace(/\bimport\(/g, '__imp(') + '\nreturn creerArticleEnAttente;')})(...Object.values(deps));
window.__creerReel = async (c, store) => {
  ST = store;
  const r = await creer(c);
  window.__creations.push({ n: (c.photos || []).length, numero: r && r.numero });
  window.__finales = (r && r.finales) || [];
  window.__fiche = r && r.fiche;
  return r;
};
// Le magasin tel qu'il sera relu : la valeur en attente de « save », sinon le stockage.
window.__lirePublie = (k) => (Object.prototype.hasOwnProperty.call(attente, k) ? attente[k] : ST && ST[k]);
`);
  fs.writeFileSync(path.join(DOSSIER, 'entree.jsx'), `import './creer-reel.gen.js';\nimport ${R('outils/atelier-vente/banc.jsx')};\n`);
  return esbuild.build({ entryPoints: [path.join(DOSSIER, 'entree.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
      b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
      if (mut && mut[0] !== 'App.jsx') b.onLoad({ filter: new RegExp('src[\\\\/]atelier[\\\\/]' + mut[0].replace('.', '\\.') + '$') }, (a) => {
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(mut[1])) throw new Error('mutation non appliquée : ' + mutation);
        return { contents: s.split(mut[1]).join(mut[2]), loader: 'jsx' };
      });
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-vente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Des baskets DESSINÉES (« comme Julien », aucune vraie photo), mises en JPEG par le navigateur.
const PHOTOS = (svgs) => Promise.all(svgs.map((svg) => new Promise((ok, ko) => {
  const i = new Image(); i.onload = () => { const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1200; cv.getContext('2d').drawImage(i, 0, 0, 1200, 1200);
    cv.toBlob((b) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(b); }, 'image/jpeg', 0.9); };
  i.onerror = ko; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
})));
const CIBLES = (sel) => { const out = []; for (const box of document.querySelectorAll(sel)) for (const el of box.querySelectorAll('button, [role="button"], label')) {
  const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
  if (b.width < 43.5 || b.height < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = [];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320); };
  for (const el of document.querySelectorAll('.atv-couche *')) { if (el.tagName === 'IMG' || el.closest('svg')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
// Visible = dans l'écran ET pas caché sous autre chose (le pied, une feuille) : l'élément au centre de sa boîte est lui.
const visible = (sel) => { const e = document.querySelector(sel); if (!e) return false; const b = e.getBoundingClientRect(); if (!(b.width > 1 && b.height > 1 && b.bottom <= innerHeight + 0.5 && b.top >= -0.5) || getComputedStyle(e).visibility === 'hidden') return false;
  const x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!x && (x === e || e.contains(x)); };

const toucher = (page, sel, o) => (TACTILE ? page.tap(sel, o || { force: true }) : page.click(sel, o || { force: true }));
async function ajouterPhotos(page, b64) {
  for (let i = 0; i < b64.length; i++) {
    const fichier = { name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b64[i], 'base64') };
    if (i === 0) await page.setInputFiles('[data-atv-galerie-bouton] input[type=file]', fichier);
    else { await toucher(page, '[data-atv-plus]', { force: true }); await page.waitForSelector('[data-atv-imp="galerie"] input[type=file]', { state: 'attached', timeout: 8000 }); await page.setInputFiles('[data-atv-imp="galerie"] input[type=file]', fichier); }
    await page.waitForFunction((n) => { const e = document.querySelector('[data-atv-ecran="photos"]'); return e && e.getAttribute('data-atv-n') === String(n); }, i + 1, { timeout: 15000 });
  }
  await page.waitForFunction(() => { const b = document.querySelector('[data-stu-enregistrer-bouton]'); return b && !b.disabled; }, null, { timeout: 15000 });
}

async function passe(nav) {
  const ctx = await nav.newContext({ viewport: { width: LARGEUR, height: TACTILE ? 844 : 900 }, hasTouch: TACTILE, isMobile: TACTILE, colorScheme: THEME, deviceScaleFactor: TACTILE ? 2 : 1, ...(J.contexte(LARGEUR, pw) || {}) });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${LARGEUR}-${THEME === 'dark' ? 'sombre' : 'clair'}-${n}.png`) }); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${THEME}`);
  await page.waitForSelector('[data-banc-ouvrir]');
  await page.evaluate(() => window.__ouvrir({ appareil: false }));
  await page.waitForSelector('[data-atv-ecran="photos"]', { timeout: 15000 });
  const b64 = await page.evaluate(PHOTOS, Array.from({ length: 8 }, (_, i) => J.vignette('studio-suite-389-' + (i % 3))));
  await ajouterPhotos(page, b64);
  await shot('00-photos');
  // Le rangement des photos (réseau) est RETENU : la suite doit se montrer sans l'attendre.
  await page.evaluate(() => { window.__lachers = []; window.__tenirRangement = () => new Promise((r) => window.__lachers.push(r)); });
  await toucher(page, '[data-stu-enregistrer-bouton]', { force: true });
  await page.waitForSelector('[data-stu-go]');
  await toucher(page, '[data-stu-go]', { force: true });
  await page.waitForFunction(() => { const g = document.querySelector('[data-stu-gravure]'); return (g && g.getAttribute('data-stu-gravure') === '8/8') || document.querySelector('[data-stu-suite]'); }, null, { timeout: 40000 }).catch(() => {});
  if (PROUVE) { const p = await page.$('[data-stu-passer]'); if (p) await (TACTILE ? p.tap({ force: true }) : p.click({ force: true })).catch(() => {}); }
  // La gravure de la dernière photo, puis le temps qu'un humain regarde : la suite est là, ou l'écran reste muet.
  let suite = true; try { await page.waitForSelector('[data-stu-preparer]', { state: 'visible', timeout: 6000 }); } catch (_) { suite = false; }
  await page.waitForTimeout(400);
  await shot('01-apres-filigrane');
  const A = await page.evaluate(({ v }) => { const vis = new Function('return ' + v)();
    const e = document.querySelector('[data-atv-ecran]');
    const pleins = [...document.querySelectorAll('.atv-couche .atv-pilule-plein, .atv-couche .sb-btn-plein')].filter((x) => { const b = x.getBoundingClientRect(); return b.width > 1 && b.height > 1; });
    const p = document.querySelector('[data-stu-preparer]');
    return { ecran: e && e.getAttribute('data-atv-ecran'), preparer: vis('[data-stu-preparer]') && !!p && !p.disabled, plusTard: vis('[data-stu-plus-tard]'), pleins: pleins.length,
      plein: pleins[0] ? pleins[0].hasAttribute('data-stu-preparer') : false, envoi: vis('[data-stu-envoi]') || vis('[data-stu-range]'), rangements: window.__rangements || 0, lachers: (window.__lachers || []).length,
      finale0: (document.querySelector('[data-stu-finale="0"]') || {}).src || '', numero: (window.__creations[0] || {}).numero || (document.querySelector('[data-stu-dossier-enregistre]') || { getAttribute: () => '' }).getAttribute('data-stu-dossier-enregistre') };
  }, { v: visible.toString() });
  dit(suite && A.preparer && A.plusTard, 'A 8/8 filigranées, rangement des photos encore en cours : « Préparer l’annonce » et « Plus tard » sont là', A);
  dit(A.pleins === 1 && A.plein, 'A un seul bouton plein à l’écran : « Préparer l’annonce »', A);
  dit(A.envoi, 'A la phrase dit que les photos se rangent (jamais un écran muet)', A);
  const c = await page.evaluate(CIBLES, '[data-stu-suite]'); dit(suite && !c.length, 'A cibles de la suite ≥ 44 px', c);
  // Rien coupé sous le pied : à l'ouverture (défilé en haut), la frise du N° finit au-dessus de la barre des boutons.
  const coupe = await page.evaluate(() => { const f = document.querySelector('[data-stu-parcours]'), p = document.querySelector('[data-stu-suite]'); if (!f || !p) return null;
    return { bas: Math.round(f.getBoundingClientRect().bottom), pied: Math.round(p.getBoundingClientRect().top) }; });
  dit(!!coupe && coupe.bas <= coupe.pied, 'A le dossier tient : la frise (N°, filigrane) finit au-dessus des boutons, rien coupé', coupe);
  if (!suite) { dit(!erreurs.length, 'aucune erreur de page', erreurs); await ctx.close(); return; }
  // P — « Préparer l'annonce » : la fiche de CET article, avec SES photos filigranées.
  await toucher(page, '[data-stu-preparer]', { force: true });
  await page.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
  const P = await page.evaluate(() => ({ fiche: !!document.querySelector('[data-atv-ecran="fiche"]'), imgs: [...document.querySelectorAll('.atv-mini-bande img, .atv-fiche-photo img')].map((i) => i.src) }));
  dit(P.fiche && P.imgs.length === (TACTILE ? 6 : 1) && P.imgs[0] === A.finale0, 'P « Préparer l’annonce » ⇒ la fiche, avec SES photos filigranées (la 1re = la couverture)', { fiche: P.fiche, n: P.imgs.length, meme: P.imgs[0] === A.finale0 });
  await shot('02-fiche');
  // Le rangement finit pendant qu'il remplit : la fiche reste.
  await page.evaluate(() => { window.__tenirRangement = null; for (const r of (window.__lachers || []).splice(0)) r(); });
  await page.waitForTimeout(900);
  dit(await page.evaluate(() => !!document.querySelector('[data-atv-ecran="fiche"]')), 'P le rangement qui finit ensuite ne quitte pas la fiche');
  // R — retour ⇒ l'accueil du studio, « En préparation ».
  await toucher(page, '[data-atv-ecran="fiche"] [data-atv-fermer]', { force: true });
  await page.waitForSelector('[data-stu-prep-ligne]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(300);
  const Rr = await page.evaluate((n) => { const l = document.querySelector(`[data-stu-prep-ligne="${n}"]`); const e = document.querySelector('[data-atv-ecran]');
    return { ecran: e && e.getAttribute('data-atv-ecran'), n: e && e.getAttribute('data-atv-n'), groupe: (document.querySelector('[data-stu-prep]') || { getAttribute: () => null }).getAttribute('data-stu-prep'),
      ligne: !!l, img: l && l.querySelector('img') ? l.querySelector('img').src : '', manque: l && l.getAttribute('data-stu-prep-manque'), texte: l ? l.textContent : '', h: l ? Math.round(l.getBoundingClientRect().height) : 0 }; }, A.numero);
  dit(Rr.ecran === 'photos' && Rr.n === '0' && Rr.ligne, `R retour de la fiche ⇒ l’accueil du studio, « En préparation » montre le N° ${A.numero}`, Rr);
  dit(Rr.img === A.finale0 && !!Rr.manque && /\d+\s*photos/.test(Rr.texte) && Rr.h >= 44, 'R la rangée : sa photo, son nombre de photos, ce qui manque ; ≥ 44 px', Rr);
  const nom = await page.evaluate((n) => { const l = document.querySelector(`[data-stu-prep-ligne="${n}"]`); return { b: l ? l.querySelector('b').textContent : '', s: l ? l.querySelector('small').textContent : '' }; }, A.numero);
  dit(/Article sans titre/.test(nom.b) && !/photos/.test(nom.b) && /^\d+ photos · /.test(nom.s), 'R sans titre connu : « Article sans titre », les photos et ce qui manque sur la 2e ligne', nom);
  const asics = await page.evaluate(() => { const l = document.querySelector('[data-stu-prep-ligne="228"]'); return l ? l.querySelector('b').textContent : ''; });
  dit(/Asics Gel 1130/.test(asics), 'R un titre connu nomme la rangée (« Asics Gel 1130 »)', asics);
  const t1 = await page.evaluate(TEINTES); dit(!t1.length, 'R ni orange ni violet', t1);
  const d1 = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d1 <= 0, 'R aucun débordement', d1);
  await shot('03-en-preparation');
  // T — toucher la rangée ⇒ la fiche reprend : ses photos, amenée sur ce qui manque.
  if (Rr.ligne) {
    await toucher(page, `[data-stu-prep-ligne="${A.numero}"]`, { force: true });
    await page.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(700);
    const T = await page.evaluate((m) => ({ fiche: !!document.querySelector('[data-atv-ecran="fiche"]'), imgs: [...document.querySelectorAll('.atv-mini-bande img, .atv-fiche-photo img')].map((i) => i.src),
      vise: !!document.querySelector(`[data-atv-champ="${m}"][data-atv-vise]`), champ: !!document.querySelector(`[data-atv-champ="${m}"]`) }), Rr.manque);
    dit(T.fiche && T.imgs.length === (TACTILE ? 6 : 1) && T.imgs[0] === A.finale0, 'T toucher la rangée ⇒ la fiche reprend, avec SES photos', { fiche: T.fiche, n: T.imgs.length });
    dit(!T.champ || T.vise, `T la fiche est amenée sur ce qui manque (« ${Rr.manque} »)`, T);
    await shot('04-reprise');
    await toucher(page, '[data-atv-ecran="fiche"] [data-atv-fermer]', { force: true });
    await page.waitForSelector('[data-stu-prep-ligne]', { timeout: 6000 }).catch(() => {});
  }
  // L — un autre article, « Plus tard » ⇒ l'accueil du studio, les deux « En préparation ».
  const b2 = await page.evaluate(PHOTOS, [J.vignette('studio-suite-390-a'), J.vignette('studio-suite-390-b')]);
  await ajouterPhotos(page, b2);
  await toucher(page, '[data-stu-enregistrer-bouton]', { force: true });
  await page.waitForSelector('[data-stu-go]');
  await toucher(page, '[data-stu-go]', { force: true });
  await page.waitForSelector('[data-stu-passer], [data-stu-plus-tard]', { timeout: 20000 }).catch(() => {});
  { const p = await page.$('[data-stu-passer]'); if (p) await (TACTILE ? p.tap({ force: true }) : p.click({ force: true })).catch(() => {}); }
  let pt = true; try { await page.waitForSelector('[data-stu-plus-tard]', { state: 'visible', timeout: 8000 }); } catch (_) { pt = false; }
  if (pt) await toucher(page, '[data-stu-plus-tard]', { force: true });
  await page.waitForTimeout(500);
  const L = await page.evaluate((n1) => { const e = document.querySelector('[data-atv-ecran]'); const n2 = (window.__creations[1] || {}).numero;
    return { ouvert: !!document.querySelector('.atv-couche'), ecran: e && e.getAttribute('data-atv-ecran'), n1: !!document.querySelector(`[data-stu-prep-ligne="${n1}"]`), n2: !!document.querySelector(`[data-stu-prep-ligne="${n2}"]`), numero2: n2 }; }, A.numero);
  dit(pt && L.ouvert && L.ecran === 'photos' && L.n1 && L.n2, '« Plus tard » ⇒ l’accueil du studio ; les deux articles attendent « En préparation »', L);
  await shot('05-plus-tard');
  dit(!erreurs.length, 'aucune erreur de page', erreurs);
  await ctx.close();
}

async function lancer(mutation) {
  rouges = 0; verts = 0;
  fs.mkdirSync(DOSSIER, { recursive: true });
  await construire(mutation);
  const serveur = await servir();
  let nav = null;
  try {
    nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
    try { await passe(nav); } catch (err) { dit(false, 'passe : ' + String(err.message || err).slice(0, 240)); }
  } finally { if (nav) await nav.close(); serveur.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  return rouges;
}

(async () => {
  if (PROUVE) {
    let mal = 0;
    for (const m of Object.keys(MUTATIONS)) { const r = await lancer(m); console.log(`  ${r ? '✅' : '❌'} mutation « ${m} » ⇒ ${r ? r + ' rouge(s)' : 'AUCUN rouge'}`); if (!r) mal++; }
    console.log(mal ? `❌ ${mal} mutation(s) passent inaperçues` : '✅ chaque mutation rougit le banc');
    process.exit(mal ? 1 : 0);
  }
  const r = await lancer(null);
  console.log(`${verts} vert(s), ${r} rouge(s) · captures : ${SHOTS}`);
  process.exit(r ? 1 : 0);
})();
