// ═══════════════════════════════════════════════════════════
//  BANC — LE FILIGRANE DU STUDIO, AVEC LE VRAI `creerArticleEnAttente` (14 déc. 2026, lot filigrane-dossiers)
//  Julien (photo de son iPhone, 14 déc.) : « Dossier N° 316 · 4 photos », « Filigrane 0/4 », « Sans marque : VRM ne les
//  reconnaîtra pas seul » — « ça met que le filigrane n'a pas marché ».
//  LA CAUSE (mesurée ici) : `save` d'App.jsx n'écrit qu'au bout de 500 ms (`_saveTimers[k] = setTimeout(executer, 500)`), et
//  `creerArticleEnAttente`, après avoir marqué les photos, relisait la fiche par `load` (le stockage d'AVANT) : marquées en
//  moins de 500 ms ⇒ fiche « introuvable » ⇒ jamais `marquees` ⇒ l'écran disait 0/4 et « Sans marque » alors que CHAQUE photo
//  portait la marque. Les bancs d'avant remplaçaient `creerArticleEnAttente` par une copie : ils ne pouvaient pas le voir.
//  Ici : le VRAI atelier (Atelier.jsx, Studio.jsx), le VRAI `creerArticleEnAttente` TIRÉ d'App.jsx, la VRAIE marque à clé
//  (src/enAttente/photos.js), et un magasin qui écrit comme `save` (500 ms ; `chargerPublie` rend la valeur en attente) — ce
//  modèle est vérifié sur le code d'App.jsx (M). Chromium ET WebKit (le moteur de Safari / iPhone).
//   M  le modèle du magasin = App.jsx (save différé de 500 ms, setItem dans `executer`, chargerPublie lit l'attente) ;
//   F  4 photos ⇒ « Dossier N° 231 » : la frise dit « Filigrane 4/4 » (étape faite), aucune phrase « Sans marque » ;
//      chaque image du dossier, relue, porte l'identifiant de SA fiche ; la fiche écrite dit « marquées » (et son registre) ;
//   E  « Marquer mes photos » éteint : la frise dit « Éteint dans Réglages » (jamais « 0/4 », un faux échec) ;
//   +  aucune erreur de page ; capture 390 sombre.
//  `--prouve` : le banc lancé depuis l'arbre d'AVANT (git archive) doit rougir — voir le rapport du lot.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const pw = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8971;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-filigrane-reel');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-filigrane-reel-build-' + process.pid);
const MOTEURS = (process.env.MOTEURS || 'chromium,webkit').split(',').map((x) => x.trim()).filter(Boolean);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
// M — le modèle du magasin doit rester celui d'App.jsx (sinon le banc mesurerait une fiction).
{
  const a = sansCommentaires(app);
  const save = a.slice(a.indexOf('const save = (k,v,quand) => {'), a.indexOf('const saveFrais ='));
  dit(/_saveTimers\[k\] = setTimeout\(executer, 500\)/.test(save) && /const executer = \(\) => \{[\s\S]*localStorage\.setItem\(k,txt\)/.test(save), 'M `save` écrit le stockage 500 ms après le geste (le magasin du banc fait pareil)');
  dit(/const chargerPublie = \(k, def\) => \(Object\.prototype\.hasOwnProperty\.call\(_saveEnAttente, k\) \? _saveEnAttente\[k\] : load\(k, def\)\)/.test(a), 'M `chargerPublie` rend la valeur en attente, sinon `load`');
  dit(/const load = \(k,d\) => \{[\s\S]{0,400}localStorage\.getItem\(k\)/.test(a), 'M `load` lit le stockage (pas la valeur en attente)');
}
// (20 déc., train 4) `creerArticleEnAttente` a quitté App.jsx pour src/ecrans/GestesDifferes.js (chargé à la demande ; App.jsx n'en
// garde qu'un relais `import()`). Le VRAI code est lu là où il vit : App.jsx d'abord (un arbre d'avant), sinon GestesDifferes.js.
const GD = path.join(RACINE, 'src', 'ecrans', 'GestesDifferes.js');
const ICI = app.includes('async function creerArticleEnAttente(') ? { src: app, ou: 'App.jsx' } : fs.existsSync(GD) ? { src: fs.readFileSync(GD, 'utf8'), ou: 'src/ecrans/GestesDifferes.js' } : { src: '', ou: '—' };
const debut = ICI.src.indexOf('async function creerArticleEnAttente(');
const SRC = (() => { const t = ICI.src; if (debut < 0) return ''; const a = t.indexOf('{', debut); let n = 0; for (let k = a; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}') { n--; if (!n) return t.slice(debut, k + 1); } } return ''; })();
dit(!!SRC, `creerArticleEnAttente trouvée (${ICI.ou})`);
if (!SRC) process.exit(1);

function construire() {
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const R = (p) => JSON.stringify(path.join(RACINE, p));
  // Le VRAI `creerArticleEnAttente`, ses voisins d'App.jsx posés sur le magasin du banc (même sémantique que `save`/`load`/`chargerPublie`).
  fs.writeFileSync(path.join(DOSSIER, 'creer-reel.gen.js'), `
import * as FC from ${R('src/enAttente/filigraneCle.js')};
import * as PH from ${R('src/enAttente/photos.js')};
import { CLE_PUBLIER_REGLAGES, descriptionTypePour } from ${R('src/publier/reglagesPublier.js')};
import { prPoserDescriptionType } from ${R('src/publier/pretRobot.js')};
let ST = null; const attente = {}, minuteurs = {};
const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\\d)/, '');
const lu = (k, d) => (ST[k] === undefined || ST[k] === null ? d : ST[k]);
const deps = {
  numeroEcritActif: () => !!(ST.vrm_numero_ecrit && ST.vrm_numero_ecrit.actif), numerotationPermise: () => true, isCloudReady: () => true,
  assurerVersionNumerotation: async () => true,
  numerosServisLus: async () => { const l = ('vinted_used_numeros' in attente ? attente.vinted_used_numeros : ST.vinted_used_numeros) || []; return { int: l.map((x) => parseInt(x, 10)).filter(Number.isFinite), cles: new Set(l.map(cleNum)) }; },
  cleNum, prochainLibre: (ints) => Math.max(0, ...ints) + 1, prefixeNumeros: () => '', entreePool: (n) => String(n), triPool: (a, b) => parseInt(a, 10) - parseInt(b, 10),
  load: lu,
  save: (k, v) => { attente[k] = v; clearTimeout(minuteurs[k]); minuteurs[k] = setTimeout(() => { ST[k] = v; delete attente[k]; delete minuteurs[k]; }, 500); },
  chargerPublie: (k, d) => (Object.prototype.hasOwnProperty.call(attente, k) ? attente[k] : lu(k, d)),
  emettreClesRelues: () => {}, cleMarqueVendeur: () => (ST.vrm_cle_marque && ST.vrm_cle_marque.cle) || null, STUDIO_BASE: {},
  window, CustomEvent,
  // (20 déc.) les voisins que GestesDifferes.js importe (les VRAIS modules : la description type posée à la création)
  CLE_PUBLIER_REGLAGES, descriptionTypePour, prPoserDescriptionType,
  __imp: async (m) => (/filigraneCle/.test(m) ? FC : /enAttente\\/photos/.test(m) ? PH : /studioPhoto/.test(m) ? { ajouterPhotosDossier: async () => ({ ok: true }) } : {}),
};
const creer = new Function(...Object.keys(deps), ${JSON.stringify(SRC.replace(/\bimport\(/g, '__imp(') + '\nreturn creerArticleEnAttente;')})(...Object.values(deps));
window.__attente = attente;
window.__creerReel = async (c, store) => {
  ST = store; const t0 = performance.now();
  const r = await creer(c);
  window.__dureeCreation = Math.round(performance.now() - t0);
  window.__creations.push({ n: (c.photos || []).length, numero: r && r.numero, marquer: c.marquer });
  window.__finales = (r && r.finales) || [];
  window.__fiche = r && r.fiche;
  return r;
};
`);
  fs.writeFileSync(path.join(DOSSIER, 'entree.jsx'), `import './creer-reel.gen.js';\nimport ${R('outils/atelier-vente/banc.jsx')};\n`);
  return esbuild.build({ entryPoints: [path.join(DOSSIER, 'entree.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
      b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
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

// Quatre photos JPEG (aucune vraie photo : des aplats et des formes), fabriquées par le navigateur lui-même.
const PHOTOS = () => Promise.all([0, 1, 2, 3].map((n) => new Promise((ok) => {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; const g = cv.getContext('2d');
  // (20 déc., marque v3) Un fond chaud et des aplats rectangulaires : la v3 se lit sur des photos (audit-filigrane-v3, 36/36 sur
  // les vignettes réelles) ; sur l'ancien semis d'ellipses pastel elle ne se relisait pas, MÊME marquée à la main hors du studio
  // (mesuré : « rien », score 0,35) — le banc aurait jugé l'image inventée, pas le studio.
  g.fillStyle = `hsl(${25 + n * 40},45%,45%)`; g.fillRect(0, 0, 1200, 900);
  for (let i = 0; i < 99; i++) { g.fillStyle = `hsl(${(i * 37 + n * 50) % 360},40%,50%)`; g.fillRect((i * 97 + n * 31) % 1200, (i * 53 + n * 17) % 900, 80, 60); }
  cv.toBlob((b) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(b); }, 'image/jpeg', 0.9);
})));

async function passe(nav, moteur, { theme = 'dark', eteint = false }) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: moteur !== 'firefox', deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${moteur}-390-${theme}${eteint ? '-eteint' : ''}`;
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-ouvrir]');
  if (eteint) await page.evaluate(() => { window.__store.vrm_marquer_photos = { actif: false }; });
  await page.evaluate(() => window.__ouvrir({ appareil: false }));
  await page.waitForSelector('[data-atv-ecran="photos"]', { timeout: 15000 });
  const b64 = await page.evaluate(PHOTOS);
  // Une photo à la fois (le studio : un seul article ; plusieurs d'un coup ouvriraient le tri en paquets).
  for (let i = 0; i < b64.length; i++) {
    const fichier = { name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b64[i], 'base64') };
    if (i === 0) await page.setInputFiles('[data-atv-galerie-bouton] input[type=file]', fichier);
    else { await page.tap('[data-atv-plus]', { force: true }); await page.waitForSelector('[data-atv-imp="galerie"] input[type=file]', { state: 'attached', timeout: 8000 }); await page.setInputFiles('[data-atv-imp="galerie"] input[type=file]', fichier); }
    await page.waitForFunction((n) => { const e = document.querySelector('[data-atv-ecran="photos"]'); return e && e.getAttribute('data-atv-n') === String(n); }, i + 1, { timeout: 15000 });
  }
  await page.waitForFunction(() => { const b = document.querySelector('[data-stu-enregistrer-bouton]'); return b && !b.disabled; }, null, { timeout: 15000 });
  await page.tap('[data-stu-enregistrer-bouton]', { force: true });
  await page.waitForSelector('[data-stu-go]');
  await page.tap('[data-stu-go]', { force: true });
  // (20 déc.) Pas de dossier : on dit POURQUOI (erreurs de page, créations tentées, état de la frise) au lieu d'un simple délai dépassé.
  try { await page.waitForSelector('[data-stu-dossier-enregistre]:not([data-stu-dossier-enregistre=""])', { timeout: 60000 }); }
  catch (err) { const d = await page.evaluate(() => ({ creations: window.__creations, frise: [...document.querySelectorAll('[data-stu-etape]')].map((e) => e.getAttribute('data-stu-etape') + ':' + e.textContent.slice(0, 40)) })).catch(() => null);
    throw new Error('aucun dossier enregistré — ' + JSON.stringify({ erreurs: erreurs.slice(0, 3), ...(d || {}) }).slice(0, 600)); }
  await page.waitForTimeout(900);   // au-delà des 500 ms de `save` : la fiche est écrite
  const e = await page.evaluate(async () => {
    const et = document.querySelector('[data-stu-etape="filigrane"]');
    const imgs = [...document.querySelectorAll('[data-stu-finale]')].map((i) => i.getAttribute('src'));
    const lus = []; for (const s of imgs) { const r = await window.__lireMarqueSrc(s); lus.push(r && r.etat === 'lu' ? r.id : null); }
    const f = window.__fiche || {};
    const ecrite = (window.__store.vrm_fiches_neuves || {})[f.id] || null;
    return { titre: (document.querySelector('[data-atv-titre]') || {}).textContent, etape: et ? et.textContent : '', fait: !!(et && et.classList.contains('is-fait')), etat: et ? et.getAttribute('data-stu-filigrane') : '',
      sansMarque: !!document.querySelector('[data-atv-sans-marque]'), n: imgs.length, lus, marqueId: f.marqueId || null,
      ecriteMarquees: !!(ecrite && ecrite.marquees), ecriteRegistre: !!(ecrite && Array.isArray(ecrite.registre) && ecrite.registre.length), duree: window.__dureeCreation };
  });
  await page.screenshot({ path: path.join(SHOTS, `${nom}-dossier.png`) });
  console.log(`   (${nom} : création ${e.duree} ms — titre « ${e.titre} »)`);
  if (!eteint) {
    dit(e.n === 4 && e.lus.every((x) => x != null && x === e.marqueId), `${nom} F les 4 images du dossier, relues, portent l'identifiant de SA fiche`, { lus: e.lus, attendu: e.marqueId });
    dit(e.fait && /4\s*\/\s*4/.test(e.etape) && !e.sansMarque, `${nom} F la frise dit « Filigrane 4/4 » (faite), aucune phrase « Sans marque »`, e);
    dit(e.ecriteMarquees && e.ecriteRegistre, `${nom} F la fiche écrite dit « marquées », avec son registre`, e);
  } else {
    dit(e.lus.every((x) => x == null) && !e.ecriteMarquees, `${nom} E éteint : aucune photo marquée, la fiche ne le prétend pas`, e);
    dit(!/0\s*\/\s*4/.test(e.etape) && e.etat === 'eteint' && !e.fait, `${nom} E éteint : la frise dit « éteint », jamais « 0/4 » (un faux échec)`, e);
  }
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  await construire();
  const serveur = await servir();
  try {
    for (const moteur of MOTEURS) {
      let nav = null;
      try { nav = await pw[moteur].launch(moteur === 'chromium' ? { executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] } : {}); }
      catch (err) { dit(false, `${moteur} : navigateur introuvable (${String(err.message || err).split('\n')[0].slice(0, 120)})`); continue; }
      console.log('— ' + moteur);
      for (const p of [{ theme: 'dark' }, { theme: 'light', eteint: true }]) { try { await passe(nav, moteur, p); } catch (err) { dit(false, `${moteur} ${p.theme}${p.eteint ? ' éteint' : ''} : ${String(err.message || err).slice(0, 240)}`); } }
      await nav.close();
    }
  } finally { serveur.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
