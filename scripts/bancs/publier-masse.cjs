// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER EN MASSE » (24 déc., publier-masse ; docs/passation/2026-12-24-publier-masse.md)
//  Julien : « je mets mes 150 photos… l'IA trie tout, regroupe par annonce, fait toutes mes annonces… Et si l'extension s'éteint
//  au cours du processus, tout est gardé dans VRM, et VRM dit bien que tout est gardé. »
//  Le VRAI Serie.jsx (outils/serie/banc.jsx), 150+ photos INVENTÉES (scripts/_vrac-jeu.cjs, chaussures dessinées, EXIF posé ici),
//  base inventée (file et journal tenus dans la page). Aucune donnée réelle, aucune écriture en base. Mesures (data-* et nombres) :
//   F. la frise : Photos → Articles → Annonces → En ligne, l'étape juste ;
//   G. les groupes sont une PROPOSITION : rien n'est créé ni écrit avant SON « Valider » ;
//   K. la garde dite APRÈS l'écriture du journal, et honnête (photos sur l'appareil ⇒ « Annonces gardées dans VRM ») ;
//   $. le prix proposé par l'IA n'est JAMAIS posé sans SON « Publier à ces prix » (aucune fiche avant) ;
//   C. COUPURE au milieu (la file refuse après la création des fiches, puis la page est fermée) ⇒ à la réouverture le bilan est dit,
//      « Publier » REMET les mêmes fiches en file : aucun N° de plus, aucune fiche de plus, une tâche par article ;
//   L. « En ligne » prouvé par l'identifiant rendu (la file) ; rouvert ⇒ aucun article republié ;
//   D. Brouillon pour tous ⇒ chaque tâche porte `mode: brouillon` ;
//   P. le fond choisi pour tous retraite les photos (détourage local), l'original gardé ;
//   M. « Mes modèles d'annonce » : l'aperçu suit le modèle ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet ni rouge, aucune clé crue, UN bouton plein.
//  `BANC_LARGEURS` (défaut 1512-clair,390-sombre,390-clair,1512-sombre). `--prouve` : mutations ⇒ le banc DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(RACINE, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const { lot } = require(path.join(__dirname, '..', '_vrac-jeu.cjs'));
const PORT = Number(process.env.BANC_PORT) || 8991;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-masse');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-masse-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };
const MUTATIONS = {
  'recree-a-la-reprise': ['src/masse/journal.js', [["      if ((!j || !ACTIVES.includes(j.etat)) && destinationDe(a, tous) !== 'plusTard' && s(a.ficheId) && s(a.numero)) out.remettre.push(a);\n      continue;", "      if (etatDe(a) === 'pret' && !(s(a.itemId))) out.creer.push(a);\n      continue;"]]],
  'prix-sans-accord': ['src/masse/journal.js', [["    if (!prixAccorde(a)) { out.prixAttente.push(a); continue; }", ""]]],
  'preuve-apres-file': ['src/serie/Serie.jsx', [["        changerArt(i, { ficheId: String((fiche && fiche.id) || ''), numero: String(r.numero), maj: Date.now() });", ""]]],
  'garde-avant-ecriture': ['src/serie/Serie.jsx', [["setGarde({ ou: ouEstGarde({ local: true, nuage: ok === true,", "setGarde({ ou: ouEstGarde({ local: true, nuage: true,"]]],
  'publie-ignore': ['src/masse/journal.js', [["    if (s(a.itemId) || s(a.brouillonId)) continue;", ""], ["  if (s(a.itemId)) return 'publie';", ""]]],
  'brouillon-ignore': ['src/serie/Serie.jsx', [["if (destinationDe(art, tous) === 'brouillon') d.mode = 'brouillon';", ""]]],
};
function plug(mutation) {
  return { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (mutation) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 60)); s = s.split(de).join(vers); }
        return { contents: s, loader: /\.jsx$/.test(a.path) ? 'jsx' : /\.css$/.test(a.path) ? 'css' : 'js', resolveDir: path.dirname(a.path) }; });
    }
  } };
}
async function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const commun = { bundle: true, loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.url': 'self.location.href' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug(mutation)] };
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'outils', 'serie', 'banc.jsx')], outfile: path.join(DOSSIER, 'a', 'banc.js') });
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'src', 'serie', 'pixels.worker.js')], outfile: path.join(DOSSIER, 'a', 'pixels.worker.js'), format: 'esm' });
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'src', 'serie', 'vrac', 'vrac.worker.js')], outfile: path.join(DOSSIER, 'a', 'vrac.worker.js'), format: 'esm' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'serie', 'index.html'), path.join(DOSSIER, 'a', 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.includes('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, 'a', u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// 44 px au doigt ; 36 px dessinés à la souris (docs/design/NATIF.md « Mesures », refonte-ordi.css).
const CIBLES = () => { const out = []; const MIN = matchMedia('(hover: hover) and (pointer: fine)').matches ? 36 : 44; const box = document.querySelector('[data-se]') || document.body;
  for (const el of box.querySelectorAll('button, [role="switch"], [role="radio"], input:not([type="file"]), label.se-choisir')) { const r = el.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1 || el.disabled) continue;
    const b = { width: el.offsetWidth || r.width, height: el.offsetHeight || r.height };   // la taille posée (un appui en cours la réduit de 3 %)
    if (b.width < MIN - 0.5 || b.height < MIN - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out.slice(0, 6); };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-se]') || document.body;
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25 || mx < 0.3) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320) || h < 12 || h > 345; };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('svg')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(se|na|vr|pmasse)\.[a-zA-Z][\w.-]*/g) || []))].slice(0, 6);
const PLEINS = () => [...document.querySelectorAll('[data-se] [data-n-variante="plein"]')].filter((b) => b.getBoundingClientRect().width > 1).length;
async function visuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44 au doigt, 36 à la souris`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange, ni violet, ni rouge`, await page.evaluate(TEINTES));
  dit(!(await page.evaluate(CLES_CRUES)).length, `${nom} ${quoi} : aucun texte resté en clé (tr)`, await page.evaluate(CLES_CRUES));
  const p = await page.evaluate(PLEINS); dit(p <= 1, `${nom} ${quoi} : au plus UN bouton plein`, p);
}
// Une capture : la machine du banc est parfois chargée (navigateur logiciel) ; deux essais, puis rouge — sans arrêter le parcours.
async function capture(page, fichier, opts = {}) {
  for (let k = 0; k < 2; k++) { try { await page.screenshot({ path: path.join(SHOTS, fichier), timeout: 90000, ...opts }); return true; } catch (_) {} }
  const diag = await page.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); }; requestAnimationFrame(f);
    setTimeout(() => ok({ images: n, animations: document.getAnimations().length, noeuds: document.querySelectorAll('*').length }), 1500); })).catch((e) => String(e));
  dit(false, 'capture ' + fichier + ' : pas prise', diag); return false;
}
const toucher = async (page, tactile, sel) => { await page.evaluate((q) => { const e = document.querySelector(q); if (e) e.scrollIntoView({ block: 'center' }); }, sel).catch(() => {}); await page.waitForTimeout(120); return tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }); };
const att = (page, quoi, arg, ms = 60000) => page.waitForFunction(quoi, arg, { timeout: ms });
const compteur = (page) => page.getAttribute('[data-vrac-compteur]', 'data-vrac-compteur').catch(() => '');
const groupesVus = (page) => page.evaluate(() => [...document.querySelectorAll('[data-vrac-groupe]')].map((g) => ({ n: Number(g.getAttribute('data-vrac-n')), doute: g.getAttribute('data-vrac-doute') === '1', photos: [...g.querySelectorAll('[data-vrac-photo]')].map((p) => Number(p.getAttribute('data-vrac-photo'))) })));
const cle = (l) => l.slice().sort((a, b) => a - b).join(',');


const ATTENDRE_ANALYSE = (page, ms = 900000) => att(page, () => document.querySelector('[data-se-prog-fini="1"]') && ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), null, ms);
// 150+ photos : deux lots du jeu mis bout à bout (le second une heure après), une feuille blanche entre deux articles.
function grandLot(gros) {
  if (!gros) return lot({ W: 180, H: 240, seed: 3, n: 5, intercalaires: true, pieges: false });
  const A = lot({ W: 120, H: 160, seed: 3, n: 12, intercalaires: true, pieges: false }), B = lot({ W: 120, H: 160, seed: 7, n: 6, intercalaires: true, pieges: false });
  const fin = Math.max(...A.photos.map((p) => p.t)) + 3600e3; const t0 = Math.min(...B.photos.map((p) => p.t));
  const inter = { ...A.photos.find((p) => p.verite === -1), t: fin - 20e3 };
  const photos = [...A.photos, inter, ...B.photos.map((p) => ({ ...p, t: p.t - t0 + fin }))];
  const k = A.photos.length + 1;
  return { photos, verite: [...A.verite, ...B.verite.map((l) => l.map((i) => i + k))] };
}
let SEG = null;
const exifTxt = (ms) => { const d = new Date(ms); const p = (x) => String(x).padStart(2, '0'); return `${d.getUTCFullYear()}:${p(d.getUTCMonth() + 1)}:${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`; };
async function fichiersDe(page, L) {
  const out = [];
  for (let k = 0; k < L.photos.length; k += 10) {
    const part = L.photos.slice(k, k + 10).map((p) => ({ w: p.w, h: p.h, b64: Buffer.from(p.rgba.buffer).toString('base64') }));
    const jpgs = await page.evaluate((l) => l.map((p) => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const b = Uint8ClampedArray.from(atob(p.b64), (x) => x.charCodeAt(0)); c.getContext('2d').putImageData(new ImageData(b, p.w, p.h), 0, 0); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; }), part);
    for (let j = 0; j < jpgs.length; j++) { const p = L.photos[k + j]; let buf = Buffer.from(jpgs[j], 'base64'); if (p.t != null) buf = Buffer.concat([buf.subarray(0, 2), Buffer.from(SEG(exifTxt(p.t))), buf.subarray(2)]); out.push({ nom: `IMG_${String(2000 + k + j)}.jpg`, b64: buf.toString('base64'), lastModified: 1766500000000 }); }
  }
  return out;
}
const etats = (page) => page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => { const s = e.querySelector('[data-ms-statut]'); return s ? s.getAttribute('data-ms-statut') : e.getAttribute('data-se-etat'); }));
async function relireAVerifier(page, tactile) {
  const n = await page.evaluate(() => document.querySelectorAll('[data-se-art]').length);
  for (let i = 0; i < n; i++) {
    if ((await page.getAttribute(`[data-se-art="${i}"]`, 'data-se-etat')) !== 'verifier') continue;
    await toucher(page, tactile, `[data-se-ouvrir="${i}"]`); await page.waitForSelector('[data-se-relu]');
    for (const q of ['taille-autre', 'taille']) { const t = page.locator(`[data-se-relu] [data-na-saisie="${q}"]`); if (await t.count()) { if ((await t.inputValue()) === '') await t.fill('42'); break; } }
    await toucher(page, tactile, '[data-se-valider]'); await page.waitForTimeout(400); if (await page.$('[data-se-vue="article"]')) await toucher(page, tactile, '[data-se-retour]');   // (31 déc.) valider mène au suivant à vérifier : retour à la grille
    await page.waitForSelector('[data-se-vue="grille"]');
  }
}
const enHaut = (page) => page.evaluate(() => { const e = document.querySelector('[data-ms-frise]'); if (e) e.scrollIntoView({ block: 'start' }); });
async function parcours(browser, { nom, largeur, tactile, sombre, complet }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light' });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const url = (q) => `http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=40&masque=forme&prixia=1&modeles=1&garder=1${sombre ? '&theme=dark' : ''}${q || ''}`;
  try {
    await page.goto(url()); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { localStorage.clear(); const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await page.reload(); await page.waitForSelector('[data-se]');
    dit(await page.getAttribute('[data-ms-frise]', 'data-ms-frise') === 'photos', `${nom} F : la frise s'ouvre sur « Photos »`);
    await capture(page, `${nom}-0-photos.png`, { animations: 'disabled' });
    const L = grandLot(complet);
    const fichiers = await fichiersDe(page, L);
    const nArt = L.verite.length;
    if (!PROUVE) console.log(`     (${fichiers.length} photos inventées, ${nArt} articles)`);
    const t0 = Date.now();
    await page.evaluate((l) => window.__monterFichiers(l), fichiers);
    await page.waitForSelector('[data-vrac="lecture"]', { timeout: 30000 });
    dit(await page.getAttribute('[data-ms-frise]', 'data-ms-frise') === 'articles', `${nom} F : l'analyse est l'étape « Articles »`);
    await page.waitForTimeout(1500);
    await capture(page, `${nom}-1-analyse.png`);
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 900000, state: 'attached' });
    if (!PROUVE) console.log(`     (analyse : ${Math.round((Date.now() - t0) / 1000)} s)`);
    await page.waitForTimeout(600);
    const nG = await page.evaluate(() => document.querySelectorAll('[data-vrac-groupe]').length);
    dit(nG === nArt, `${nom} G : ${nG}/${nArt} articles proposés`, nG);
    dit(await page.evaluate(() => window.__crees.length) === 0 && !(await page.evaluate(() => (JSON.parse(localStorage.getItem('banc_journal') || 'null') || { articles: [] }).articles.length)), `${nom} G : rien de créé ni d'écrit dans VRM avant SON « Valider »`);
    await capture(page, `${nom}-2-articles.png`, { animations: 'disabled' });
    await visuels(page, nom, 'articles');
    for (let k = 0; k < 40; k++) { const b = await page.$('[data-vrac-ok]'); if (!b) break; await toucher(page, tactile, '[data-vrac-ok]'); await page.waitForTimeout(60); }
    await toucher(page, tactile, '[data-vrac-valider]');
    await page.waitForSelector('[data-se-vue="grille"]', { timeout: 20000 });
    await ATTENDRE_ANALYSE(page);
    await relireAVerifier(page, tactile);
    await page.waitForTimeout(2500);
    const g = await page.evaluate(() => ({ ou: (document.querySelector('[data-ms-garde]') || { getAttribute: () => '' }).getAttribute('data-ms-garde'), ecr: window.__journalEcritures || 0, n: (JSON.parse(localStorage.getItem('banc_journal') || 'null') || { articles: [] }).articles.length }));
    dit(g.ou === 'textes' && g.ecr > 0 && g.n === nArt, `${nom} K : journal écrit (${g.n} articles) ⇒ « Annonces gardées dans VRM » (photos sur l'appareil : dit, jamais « tout »)`, g);
    dit(await page.getAttribute('[data-ms-frise]', 'data-ms-frise') === 'annonces', `${nom} F : la grille est l'étape « Annonces »`);
    dit(await page.evaluate(() => window.__prixIA || 0) >= nArt, `${nom} $ : un prix proposé par l'IA pour chaque article`, await page.evaluate(() => window.__prixIA));
    await enHaut(page);
    await capture(page, `${nom}-3-annonces.png`, { animations: 'disabled' });
    await visuels(page, nom, 'annonces');
    await toucher(page, tactile, '[data-se-ouvrir="0"]'); await page.waitForSelector('[data-se-relu]');
    await page.evaluate(() => { const e = document.querySelector('[data-ms-dest-article]'); if (e) e.scrollIntoView({ block: 'start' }); });
    await page.waitForTimeout(300);
    await capture(page, `${nom}-4-article-fond.png`, { animations: 'disabled' });
    await visuels(page, nom, 'article');
    await toucher(page, tactile, '[data-se-retour]'); await page.waitForSelector('[data-se-vue="grille"]');
    if (complet || nom === '390-sombre') {
      const avant = await page.evaluate(() => window.__masques || 0);
      if (!(await page.$('[data-ms-fonds="tous"]'))) await toucher(page, tactile, '[data-ms-studio-ouvrir]');
      await toucher(page, tactile, '[data-ms-fonds="tous"] [data-ms-fond="studio"]');
      await page.waitForTimeout(800);
      await att(page, () => !/Détourage \d/.test((document.querySelector('[data-ms-studio="tous"]') || {}).textContent || ''), null, 900000).catch(() => {});
      await page.waitForTimeout(500);
      const apres = await page.evaluate(() => window.__masques || 0);
      dit(apres - avant >= nArt && await page.getAttribute('[data-ms-fonds="tous"] [data-ms-fond="studio"]', 'aria-checked') === 'true', `${nom} P : fond « Studio » pour tous ⇒ ${apres - avant} photos détourées ici`, { avant, apres });
      await page.evaluate(() => { const e = document.querySelector('[data-ms-studio="tous"]'); if (e) e.scrollIntoView({ block: 'start' }); });
      await capture(page, `${nom}-5-fonds.png`, { animations: 'disabled' });
      await enHaut(page);
    }
    await toucher(page, tactile, '[data-se-publier]');
    await page.waitForSelector('[data-ms-prix]', { timeout: 15000 });
    dit(Number(await page.getAttribute('[data-ms-prix]', 'data-ms-prix')) === nArt && await page.evaluate(() => window.__crees.length) === 0, `${nom} $ : « Publier à ces prix ? » pour les ${nArt} prix de l'IA, aucune fiche créée avant`);
    await page.waitForTimeout(500);
    await capture(page, `${nom}-6-prix.png`, { animations: 'disabled' });
    await visuels(page, nom, 'prix');
    if (complet) {
      await page.evaluate(() => { window.__fileKoUneFois = true; });
      await toucher(page, tactile, '[data-ms-prix-oui]');
      await att(page, (n) => window.__fileRefusee >= 1 && window.__crees.length >= n, nArt, 180000).catch(() => {});
      const c1 = await page.evaluate(() => ({ crees: window.__crees.length, file: Object.keys(window.__file().jobs).length }));
      dit(c1.crees === nArt && c1.file === 0, `${nom} C : coupure — ${c1.crees} fiches créées, la file n'a rien reçu`, c1);
      await page.waitForTimeout(2600);
      await page.reload(); await page.waitForSelector('[data-se-reprendre]', { timeout: 20000 });
      await toucher(page, tactile, '[data-se-reprendre]');
      await ATTENDRE_ANALYSE(page);
      await page.waitForTimeout(2600);
      const b = await page.evaluate(() => { const g = document.querySelector('[data-ms-garde]'); return { bilan: g.getAttribute('data-ms-bilan'), txt: g.innerText, ou: g.getAttribute('data-ms-garde') }; });
      dit(/en file/.test(b.txt) && b.ou === 'vrm', `${nom} C : rouvert ⇒ « ${b.txt.split('\n').slice(0, 2).join(' · ')} »`, b);
      await enHaut(page);
      await capture(page, `${nom}-7-reprise.png`, { animations: 'disabled' });
      const nCrees = await page.evaluate(() => window.__nFiches().length);
      // (1er janv.) Il reste à les remettre en file ⇒ le compte Vinted qui les recevra se choisit encore (les réglages ne se cachent qu'une fois TOUT parti).
      dit(await page.evaluate(() => { const x = document.querySelector('[data-se-compte-choix]'); return !!x && x.getBoundingClientRect().height > 0; }), `${nom} C : à remettre en file ⇒ le choix du compte reste là`);
      await toucher(page, tactile, '[data-se-publier]');
      await att(page, (n) => Object.keys(window.__file().jobs).length >= n, nArt, 60000).catch(() => {});
      const c2 = await page.evaluate(() => ({ crees: window.__nFiches().length, file: Object.keys(window.__file().jobs), nums: window.__nFiches(), prixVu: !!document.querySelector('[data-ms-prix]') }));
      dit(c2.crees === nCrees && nCrees === nArt && c2.file.length === nArt && new Set(c2.nums).size === nArt && !c2.prixVu, `${nom} C : « Publier » REMET les ${nArt} mêmes fiches en file — 0 fiche de plus, 0 N° de plus, une tâche chacune`, { crees: c2.crees, avant: nCrees, file: c2.file.length });
      await page.evaluate(() => { const ks = Object.keys(window.__file().jobs); window.__fileMaj((j) => { ks.slice(0, 3).forEach((k, i) => { j[k] = { ...j[k], etat: 'fait', id: String(8100000 + i), lien: 'https://www.vinted.fr/items/' + (8100000 + i) }; }); j[ks[3]] = { ...j[ks[3]], etat: 'en-cours' }; return j; }); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); });
      await att(page, () => document.querySelectorAll('[data-ms-statut="publie"]').length >= 3, null, 20000).catch(() => {});
      const st = await etats(page);
      dit(st.filter((x) => x === 'publie').length === 3 && st.filter((x) => x === 'enFile').length === nArt - 3, `${nom} L : 3 « En ligne » (prouvé par l'identifiant), ${nArt - 3} en file`, st);
      await page.waitForTimeout(2300);
      await enHaut(page);
      await capture(page, `${nom}-8-en-ligne.png`, { animations: 'disabled' });
      await page.reload(); await page.waitForSelector('[data-se-reprendre]', { timeout: 20000 });
      await toucher(page, tactile, '[data-se-reprendre]'); await ATTENDRE_ANALYSE(page); await page.waitForTimeout(1200);
      const c3 = await page.evaluate(() => ({ crees: window.__nFiches().length, file: Object.keys(window.__file().jobs).length, publier: document.querySelector('[data-se-publier]') ? document.querySelector('[data-se-publier]').getAttribute('data-se-publier') : (document.querySelector('[data-ms-fermer-fini]') ? '0' : '?') }));
      dit(c3.crees === nArt && c3.file === nArt && c3.publier === '0', `${nom} L : rouvert après publication ⇒ rien à republier (0), ${c3.crees} fiches, ${c3.file} tâches`, c3);
    } else {
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(700);
      await att(page, () => !document.querySelector('[data-ms-prix]'), null, 8000).catch(() => {});
      await page.waitForTimeout(600);
      if (await page.$('[data-ms-prix]')) { const f = await page.$('[data-ms-prix] button[aria-label]'); if (f) await f.click().catch(() => {}); await page.waitForTimeout(500); }
      await toucher(page, tactile, '[data-ms-pourtous] [data-ms-dest="brouillon"]');
      await toucher(page, tactile, '[data-se-publier]');
      await page.waitForSelector('[data-ms-prix-oui]', { timeout: 15000 }); await page.waitForTimeout(900);
      await toucher(page, tactile, '[data-ms-prix-oui]');
      await att(page, (n) => Object.keys(window.__file().jobs).length >= n, nArt, 60000).catch(() => {});
      const j = await page.evaluate(() => Object.values(window.__file().jobs).map((x) => x.mode || ''));
      dit(j.length === nArt && j.every((m) => m === 'brouillon'), `${nom} D : Brouillon pour tous ⇒ ${j.length} tâches « brouillon »`, j);
      await page.waitForTimeout(1800);
      await enHaut(page);
      await capture(page, `${nom}-7-en-file.png`, { animations: 'disabled' });
    }
    await page.evaluate(() => { const e = document.querySelector('[data-ms-ouvrir-modeles]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await toucher(page, tactile, '[data-ms-ouvrir-modeles]');
    await page.waitForSelector('[data-ms-modeles]', { timeout: 15000 });
    await toucher(page, tactile, '[data-ms-famille="chaussures"]');
    // (1er janv.) L'aperçu suit la famille touchée : attendu sur la réponse, plus sur 500 ms (machine chargée ⇒ l'aperçu d'avant) ; jamais venue ⇒ rouge.
    await page.waitForFunction(() => /Nike Air Max 90 - taille 42 - blanc/i.test((document.querySelector('[data-ms-apercu-titre]') || {}).textContent || ''), null, { timeout: 6000 }).catch(() => {});
    const ap = await page.evaluate(() => document.querySelector('[data-ms-apercu-titre]').textContent);
    dit(/Nike Air Max 90 - taille 42 - blanc/i.test(ap), `${nom} M : l'aperçu suit le modèle (« ${ap} »)`, ap);
    await capture(page, `${nom}-9-modeles.png`, { animations: 'disabled' });
    await visuels(page, nom, 'modeles');
  } catch (e) { dit(false, `${nom} : parcours interrompu`, String(e && e.message || e).slice(0, 400)); try { await capture(page, `${nom}-echec.png`); } catch (_) {} }
  return { ctx, erreurs };
}

// eBay (24,99 € : Vinted ET eBay) : le choix des sites, puis un BROUILLON eBay par article (SKU VRM-{N°}), jamais deux.
async function parcoursEbay(browser, { nom, largeur, tactile, sombre }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light' });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?plan=illimite&ia=1&iams=40&masque=forme&prixia=1&modeles=1${sombre ? '&theme=dark' : ''}`); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { localStorage.clear(); const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await page.reload(); await page.waitForSelector('[data-se]');
    const L = lot({ W: 180, H: 240, seed: 5, n: 4, intercalaires: true, pieges: false }); const nArt = L.verite.length;
    await page.evaluate((l) => window.__monterFichiers(l), await fichiersDe(page, L));
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 900000, state: 'attached' });
    for (let k = 0; k < 40; k++) { const b = await page.$('[data-vrac-ok]'); if (!b) break; await toucher(page, tactile, '[data-vrac-ok]'); await page.waitForTimeout(60); }
    await toucher(page, tactile, '[data-vrac-valider]'); await page.waitForSelector('[data-se-vue="grille"]'); await ATTENDRE_ANALYSE(page); await relireAVerifier(page, tactile);
    dit(!!(await page.$('[data-ms-pourtous] [data-ms-site="deux"]')), `${nom} E : 24,99 € ⇒ « Vinted · eBay · Les deux » proposé`);
    await toucher(page, tactile, '[data-ms-pourtous] [data-ms-site="deux"]');
    await page.evaluate(() => { const e = document.querySelector('[data-ms-pourtous]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(400);
    await capture(page, `${nom}-e1-sites.png`, { animations: 'disabled' });
    await toucher(page, tactile, '[data-se-publier]'); await page.waitForSelector('[data-ms-prix-oui]', { timeout: 15000 }); await page.waitForTimeout(900); await toucher(page, tactile, '[data-ms-prix-oui]');
    await att(page, (n) => window.__ebay.length >= n, nArt, 60000).catch(() => {});
    await page.waitForTimeout(1500);
    const e = await page.evaluate(() => ({ ebay: window.__ebay.map((x) => x.sku + ':' + x.prix + ':' + x.photos), file: Object.keys(window.__file().jobs).length, chips: document.querySelectorAll('[data-ms-ebay="brouillon"]').length }));
    dit(e.ebay.length === nArt && new Set(e.ebay.map((x) => x.split(':')[0])).size === nArt && e.file === nArt && e.chips === nArt, `${nom} E : ${nArt} articles ⇒ ${nArt} tâches Vinted + ${nArt} brouillons eBay (SKU VRM-N°, prix accordé)`, e);
    await enHaut(page);
    await capture(page, `${nom}-e2-ebay-brouillons.png`, { animations: 'disabled' });
    await visuels(page, nom, 'ebay');
  } catch (e) { dit(false, `${nom} E : interrompu`, String(e && e.message || e).slice(0, 300)); }
  return { ctx, erreurs };
}
async function lancer(mutation) {
  rouges = 0; verts = 0;
  await construire(mutation);
  const serveur = await servir();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const tailles = (process.env.BANC_LARGEURS || (PROUVE ? '1512-clair' : '1512-clair,390-sombre,390-clair,1512-sombre')).split(',');
    for (const t of tailles) {
      const [l, th] = t.split('-'); const conf = { nom: t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre', complet: (t === '1512-clair' && process.env.BANC_COMPLET !== '0') || process.env.BANC_COMPLET === '1' };
      const r = await parcours(browser, conf); dit(!r.erreurs.length, `${conf.nom} : aucune erreur de page`, r.erreurs); await r.ctx.close();
    }
    if (!PROUVE && process.env.BANC_EBAY !== '0') for (const t of (process.env.BANC_EBAY_LARGEURS || '1512-clair,390-sombre').split(',')) { const [l, th] = t.split('-'); const r = await parcoursEbay(browser, { nom: t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre' }); dit(!r.erreurs.length, `${t} E : aucune erreur de page`, r.erreurs); await r.ctx.close(); }
  } finally { await browser.close(); serveur.close(); }
  return rouges;
}
(async () => {
  SEG = (await import(path.join(RACINE, 'src', 'serie', 'vrac', 'exif.js'))).segmentExif;
  if (!PROUVE) {
    const r = await lancer(null);
    console.log(`\n${r ? '❌' : '✅'} publier-masse : ${verts} verts, ${r} rouge(s) — captures ${SHOTS}`);
    fs.rmSync(DOSSIER, { recursive: true, force: true });
    process.exit(r ? 1 : 0);
  }
  let manque = 0;
  for (const m of Object.keys(MUTATIONS).filter((k) => !process.env.MUTATIONS || process.env.MUTATIONS.split(',').includes(k))) {
    let r = 0; try { r = await lancer(m); } catch (e) { r = -1; console.log('  ⚠️ ' + m + ' : ' + String(e.message).slice(0, 200)); }
    console.log(`  ${r > 0 ? '✅' : '❌'} mutation « ${m} » : ${r > 0 ? r + ' rouge(s)' : 'le banc reste vert'}`);
    if (!(r > 0)) manque++;
  }
  fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(manque ? `\n❌ ${manque} mutation(s) passent` : '\n✅ chaque mutation rougit le banc');
  process.exit(manque ? 1 : 0);
})();
