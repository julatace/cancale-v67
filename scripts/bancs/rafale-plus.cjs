// ═══════════════════════════════════════════════════════════
//  BANC — LA RAFALE, LA GRILLE, LA PRÉPARATION PAS À PAS ET LA FEUILLE DU « + » (1er déc., lot rafale-plus)
//  Julien : « je ne peux en faire qu'une et je dois toucher "Utiliser". Je veux faire une rafale de 15 photos d'affilée, et après
//  "Utiliser". Pouvoir les mettre dans l'ordre » ; « Fusionne tout avec le bouton + du milieu, mais fais un truc plus beau » ;
//  « quand on reçoit les photos, que ça fasse une animation où ça analyse et ça modifie les photos jusqu'à la fin du processus ».
//  Construit outils/en-attente/rafale.jsx (esbuild, hors paquet de prod) : la VRAIE barre, la VRAIE feuille du « + », la VRAIE feuille
//  « Préparer mes photos » (`Creer`) et son appareil, sur une base INVENTÉE ; la caméra est la caméra simulée de Chromium (une mire
//  inventée), les photos de la galerie sont des PNG fabriqués ici. Mesures (data-* et nombres, jamais un libellé) :
//   N. le « + » ouvre UNE feuille : Photos (en grand), Préparer, Publier, Scanner, Relier — chacune part (aucune perdue) ; ≥ 44 ;
//   A. (23 déc.) « Photos » ouvre le viseur du Studio DANS VRM ; 15 touchers du déclencheur ⇒ 15 vignettes, l'appareil reste ouvert ; le compteur dit 15 ;
//      « Terminer (15) » ferme et garde les 15 ;
//   T. TENU (la mise au format retenue par le banc) : 0 / 15 prêtes tant qu'aucune n'est finie, chaque photo en « analyse » (balayage),
//      aucune coche ; relâchées une à une ⇒ le nombre de prêtes suit EXACTEMENT les fins (1, 2, … 15), la coche arrive avec la fin ;
//   O. ranger : appui long + glisser au doigt (la 3e à la 1re place), ← → au clavier, ☆ couverture, × retirer ⇒ l'ordre ENREGISTRÉ
//      (les photos reçues par `creerArticleEnAttente`) = l'ordre de la grille, une retirée n'est pas enregistrée ;
//   (1er janv. 2027) l'offre Tout VRM est SERVIE (`plan=pro`) : depuis le 21 déc. (Julien : l'étiquetage dès 20 €) la marque n'est posée
//      que dans cette offre — le banc ne la servait pas, aucune marque n'était tentée, aucune ne pouvait rater ;
//   M. la marque ratée sur UNE photo (rendue impossible par le banc) ⇒ cette photo dit « Marque ratée » + « Réessayer », SANS coche,
//      l'étape « Marque » n'est pas cochée ; « Réessayer » ⇒ marquée, puis enregistrée, puis la fiche N° (le dossier) ;
//   E. l'enregistrement raté ⇒ chaque photo « Pas enregistrée » + « Réessayer », aucune coche, « Continuer sans les photos » ;
//   R. pas d'appareil autorisé ⇒ dit + « Choisir dans mes photos » (multiple, sans capture) : 3 choisies ⇒ 3 photos ;
//   F. fluidité à 390 px avec 15 photos : aucun décalage de mise en page (CLS = 0) pendant toute la préparation ; les longues tâches notées.
//  `--prouve` : mutations (la coche sur une photo en erreur ; le compteur de prêtes qui compte TOUTES les photos ; le déclencheur qui
//  n'ajoute pas la photo ; Publier retiré de la feuille du « + ») ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire), 390 tactile ×2 et 1512, clair et sombre — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8961;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-rafale-plus');
const DOSSIER = path.join(os.tmpdir(), 'banc-rafale-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function png(seed, w = 360, h = 480) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const dans = (x - w / 2) ** 2 + (y - h / 2) ** 2 < (w / 3) ** 2; const v = dans ? 70 + 50 * Math.sin((x + y + seed * 17) / 13) : 215; const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v; raw[i + 1] = v * 0.95; raw[i + 2] = v * 0.9; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });
// Le plafond de la ligne studio (src/studioPhoto.js, propriété du lot « étagère ») : 25 photos si le plafond le permet, sinon le plafond.
const PLAFOND = (() => { const m = /export const PHOTOS_MAX_PAR_PAIRE = ([^;]+);/.exec(fs.readFileSync(path.join(RACINE, 'src', 'studioPhoto.js'), 'utf8')); const v = m ? Number(m[1].trim()) : NaN; return Number.isFinite(v) ? v : Infinity; })();
const NGAL = 25;   // (fusion étagère) le dossier n'a plus de plafond : 25 photos, rangées en pages de PLAFOND

// La caméra : celle, simulée, de Chromium (`--use-fake-device-for-media-stream` : une mire animée, inventée, aucune vraie image) ;
// `refus` : getUserMedia rejette comme un refus d'autorisation (NotAllowedError).
const CAMERA = (refus) => (refus ? `(() => { const md = navigator.mediaDevices; if (md) md.getUserMedia = async () => { window.__gum = (window.__gum || 0) + 1; const e = new Error('refusé'); e.name = 'NotAllowedError'; throw e; }; })();` : '');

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
    // Le banc TIENT la mise au format (`window.__tenir`) et peut rendre une marque impossible (`window.__echecMarque`) : les VRAIES
    // fonctions tournent ensuite, inchangées.
    b.onLoad({ filter: /src[\\/]enAttente[\\/]photos\.js$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      s = s.replace('export async function preparerPhoto(', 'async function preparerPhoto0(')
        + '\nexport async function preparerPhoto(f, o) { if (window.__tenir) await window.__tenir(); return preparerPhoto0(f, o); }\n';
      s = s.replace('export async function marquerPhotos(', 'async function marquerPhotos0(')
        + '\nexport async function marquerPhotos(imgs, o) { window.__nMarques = (window.__nMarques || 0) + 1; if (window.__echecMarque && window.__echecMarque(imgs[0])) return null; return marquerPhotos0(imgs, o); }\n';
      return { contents: s, loader: 'js' };
    });
    // (1er janv. 2027) D'où vient chaque photo mise au format (22 déc., annonce-complete : redressée, recadrée avant la marque) : la VRAIE
    // fonction tourne, le banc note seulement sortie → entrée, pour suivre chaque photo de la grille jusqu'à l'enregistrement.
    b.onLoad({ filter: /src[\\/]serie[\\/]traitement\.js$/ }, (a) => {
      const s0 = fs.readFileSync(a.path, 'utf8'), s = s0.replace('export async function traiterPhoto(', 'async function traiterPhoto0(');
      if (s === s0) throw new Error('traiterPhoto introuvable');
      return { contents: s + '\nexport async function traiterPhoto(im, ...x) { const r = await traiterPhoto0(im, ...x); if (r && r.img) (window.__venuDe = window.__venuDe || new Map()).set(r.img, im); return r; }\n', loader: 'js' };
    });
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/]enAttente[\\/](Rafale|EnAttente)\.jsx$|src[\\/]atelier[\\/]Studio\.jsx$|outils[\\/]en-attente[\\/]rafale\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8'); const avant = s;
      if (mutation === 'coche-erreur' && /Rafale\.jsx$/.test(a.path)) s = s.replace("const FAIT = new Set(['pret', 'marque', 'enregistre']);", "const FAIT = new Set(['pret', 'marque', 'enregistre', 'erreur-marque', 'erreur-enreg']);");
      if (mutation === 'faux-progres' && /EnAttente\.jsx$/.test(a.path)) s = s.replace("const nPrets = photos.filter((p) => p.etat === 'pret').length;", 'const nPrets = photos.length;');
      // (1er janv. 2027) l'appareil de la création est le `Viseur` du Studio depuis le 23 déc. : la mutation vise SA prise.
      if (mutation === 'declencheur' && /Studio\.jsx$/.test(a.path)) s = s.replace('const l = [...refPrises.current, ...neuves];', 'const l = [...refPrises.current.slice(0, 1), ...neuves];');
      if (mutation === 'sans-publier' && /rafale\.jsx$/.test(a.path)) s = s.replace("{ cle: 'publier',", "false && { cle: 'publier',").replace('const ACTIONS = [', 'const ACTIONS0 = [') + '\n';
      if (mutation === 'sans-publier' && /rafale\.jsx$/.test(a.path)) s = s.replace('actions={ACTIONS}', 'actions={ACTIONS0.filter(Boolean)}');
      if (s === avant && (mutation === 'coche-erreur' && /Rafale\.jsx$/.test(a.path) || mutation === 'declencheur' && /Studio\.jsx$/.test(a.path) || mutation === 'faux-progres' && /EnAttente\.jsx$/.test(a.path) || mutation === 'sans-publier' && /rafale\.jsx$/.test(a.path))) throw new Error('mutation non appliquée : ' + mutation);
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'rafale.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const GRILLE = () => {
  const g = [...document.querySelectorAll('[data-ea-grille]')].filter((x) => x.getClientRects().length).pop();
  const t = g ? [...g.querySelectorAll(':scope > .ea-tuile')] : [];
  const prets = document.querySelector('[data-ea-compte-photos]');
  return { n: t.length, cles: t.map((x) => x.getAttribute('data-ea-tuile')), etats: t.map((x) => x.getAttribute('data-etat')), coches: t.map((x) => !!x.querySelector('[data-ea-coche]')),
    balayages: t.filter((x) => x.querySelector('.ea-tuile-balayage')).length, prets: prets ? Number(prets.getAttribute('data-ea-prets')) : null,
    apres: t.map((x) => { const i = x.querySelector('[data-ea-apres]'); return i ? i.src.length + ':' + i.src.slice(-40) : null; }) };
};
// (1er janv. 2027) 44 px au DOIGT (§7) ; à la souris, les boutons des feuilles font 40 et la croix 36 (src/natif/refonte-reglages.css) : 36 au moins.
const CIBLES = (sel) => { const min = matchMedia('(pointer: coarse)').matches ? 44 : 36; const out = []; const box = document.querySelector(sel); if (!box) return ['pas de ' + sel];
  for (const el of box.querySelectorAll('button, [role="button"], label')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.closest('[hidden]')) continue;
    if (el.classList.contains('n-lu-seul') && b.width < 2 && b.height < 2) continue;   // (1er janv. 2027) « Fermer » pour le lecteur d'écran seul (1 px, 1,02 pendant le ressort de l'île) : pas une cible au doigt
    if (b.width < min - 0.5 || b.height < min - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const teinteInterdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 45) || (h >= 260 && h <= 320); };

async function glisserAuDoigt(page, de, vers) {
  const r = await page.evaluate(([a, b]) => { const t = [...document.querySelectorAll('[data-ea-grille] > .ea-tuile')]; const q = (e) => { const x = e.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 + 10 }; }; return [q(t[a]), q(t[b])]; }, [de, vers]);
  const cdp = await page.context().newCDPSession(page);
  const pt = (p) => [{ x: p.x, y: p.y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(r[0]) });
  await page.waitForTimeout(450);   // l'appui long
  for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt({ x: r[0].x + (r[1].x - r[0].x) * k / 10, y: r[0].y + (r[1].y - r[0].y) * k / 10 }) }); await page.waitForTimeout(16); }
  await page.waitForTimeout(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));

async function passe(nav, { largeur, hauteur, tactile, theme, complet }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.grantPermissions(['camera']).catch(() => {});
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${nom}.png`) }); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&plan=pro`);
  await page.waitForSelector('[data-nv-ouvrir]', { timeout: 15000 });
  // N · le « + »
  const fondPlus = await page.evaluate(() => { const d = document.querySelector('[data-nv-ouvrir] .n-onglet-plus-disque') || document.querySelector('[data-nv-ouvrir]'); const c = getComputedStyle(d); return { fond: c.backgroundColor, image: c.backgroundImage }; });
  // (1er janv. 2027) À l'ordinateur le « + » est SECONDAIRE, à plat (src/natif/finitions.css : « Nouveau » secondaire ; un seul plein par écran).
  dit(!teinteInterdite(fondPlus.fond) && (tactile ? /gradient/.test(fondPlus.image) : fondPlus.image === 'none'), `${nom} N. le « + » : ${tactile ? 'un galet perle (dégradé)' : 'à plat, secondaire'}, ni orange ni violet`, fondPlus);
  await shot('barre');
  await toucher(page, tactile, '[data-nv-ouvrir]');
  await page.waitForSelector('[data-nv-feuille]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(450);
  const nv = await page.evaluate(() => { const L = [...document.querySelectorAll('[data-nv-action]')]; const g = document.querySelector('[data-nv-en-attente]'); return { attente: g ? g.getAttribute('data-nv-en-attente') : null, cles: L.map((x) => x.getAttribute('data-nv-action')), principal: L.filter((x) => x.matches('.is-principal, .nv-v4-plein')).map((x) => x.getAttribute('data-nv-action')),
    debord: document.scrollingElement.scrollWidth - innerWidth }; });
  await shot('nouveau');
  dit(['photos', 'galerie', 'publier', 'scanner', 'relier', 'en-attente'].every((k) => nv.cles.includes(k)) && nv.cles[0] === 'photos' && nv.principal.join() === 'photos' && nv.debord <= 0 && nv.attente === '2',
    `${nom} N. la feuille du « + » : Photos (en grand, la 1re), Depuis mes photos, Publier, Scanner, Relier, « Mes N° en attente · 2 » — aucune action perdue`, nv);
  dit(!(await page.evaluate(CIBLES, '[data-nv-feuille]')).length, `${nom} N. tuiles ≥ ${tactile ? 44 : 36}`, await page.evaluate(CIBLES, '[data-nv-feuille]'));
  // Chaque geste part (Publier, Scanner, Relier : notés ; Photos : l'appareil, plus bas).
  for (const k of ['publier', 'scanner', 'relier', 'en-attente']) {
    await page.evaluate(() => window.dispatchEvent(new Event('vrm:nouveau'))); await page.waitForTimeout(380);
    await toucher(page, tactile, `[data-nv-action="${k}"]`); await page.waitForTimeout(380);
  }
  const gestes = await page.evaluate(() => window.__gestes.slice());
  dit(gestes.join() === 'publier,scanner,relier,en-attente', `${nom} N. Publier, Scanner, Relier, « Mes N° en attente » partent de la feuille (et la ferment)`, gestes);
  // A · Photos ⇒ l'appareil ; 15 prises
  await page.evaluate(() => window.dispatchEvent(new Event('vrm:nouveau'))); await page.waitForTimeout(380);
  await toucher(page, tactile, '[data-nv-action="photos"]');
  // (23 déc., créer-une-annonce — Julien : « Prendre des photos » = LA prise de vue du Studio, pas un second appareil) L'appareil
  // de la création est le `Viseur` du Studio (src/atelier/Studio.jsx) : au téléphone l'appareil DU TÉLÉPHONE (aucun flux,
  // `capture="environment"`, une photo par ouverture, on reste dans le viseur) ; à l'ordinateur le flux de la caméra.
  if (tactile) {
    await page.waitForSelector('[data-stu-viseur][data-stu-mode="natif"]', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(600);
    const etatCam = await page.evaluate(() => { const r = document.querySelector('[data-stu-viseur]'); const i = r && r.querySelector('[data-stu-natif-input]');
      return { mode: r && r.getAttribute('data-stu-mode'), video: !!(r && r.querySelector('video')), capture: i ? i.getAttribute('capture') : null, accept: i ? i.getAttribute('accept') : null }; });
    dit(etatCam.mode === 'natif' && etatCam.capture === 'environment' && /^image\//.test(etatCam.accept || ''), `${nom} A. « Photos » ouvre le viseur du Studio DANS VRM, déclencheur = l'appareil photo du téléphone`, etatCam);
    await page.evaluate(() => { window.__portes = []; window.__tenir = () => new Promise((ok) => window.__portes.push(ok)); });
    for (let i = 0; i < 15; i++) { await page.setInputFiles('[data-stu-natif-input]', fichier(60 + i)); await page.waitForTimeout(60); }
  } else {
  await page.waitForSelector('[data-stu-viseur][data-etat="pret"]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  const etatCam = await page.evaluate(() => { const r = document.querySelector('[data-stu-viseur]'); const v = r && r.querySelector('video'); return { etat: r && r.getAttribute('data-etat'), w: v ? v.videoWidth : 0 }; });
  dit(etatCam.etat === 'pret' && etatCam.w > 0, `${nom} A. « Photos » ouvre le viseur du Studio DANS VRM (le flux de la caméra arrière)`, etatCam);
  await page.evaluate(() => { window.__portes = []; window.__tenir = () => new Promise((ok) => window.__portes.push(ok)); });
  // Le déclencheur est éteint le temps de SA prise (src/atelier/Studio.jsx, `occupe`) : on touche dès qu'il se rallume, comme une personne.
  for (let i = 0; i < 15; i++) { await page.click('[data-stu-declencheur]', { timeout: 8000 }); await page.waitForTimeout(160); }
  }
  await page.waitForFunction(() => { const r = document.querySelector('[data-stu-viseur]'); return r && Number(r.getAttribute('data-stu-prises')) >= 15; }, null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(250);
  const cam = await page.evaluate(() => ({ prises: (document.querySelector('[data-stu-viseur]') || { getAttribute: () => null }).getAttribute('data-stu-prises'),
    terminer: (document.querySelector('[data-stu-terminer]') || { getAttribute: () => null }).getAttribute('data-stu-terminer'), ouvert: !!document.querySelector('[data-stu-viseur]') }));
  await shot('appareil');
  dit(cam.prises === '15' && cam.terminer === '15' && cam.ouvert, `${nom} A. 15 touchers ⇒ 15 prises, le viseur reste ouvert, « Terminé (15) »`, cam);
  dit(!(await page.evaluate(CIBLES, '[data-stu-viseur]')).length, `${nom} A. commandes du viseur ≥ 44`, await page.evaluate(CIBLES, '[data-stu-viseur]'));
  // F · le décalage de mise en page compté pendant toute la préparation
  // (1er janv. 2027) Un mot réécrit SUR PLACE n'est pas un décalage : « Continuer » → « Encore 3 : … » dans le même bouton, même haut, même
  // hauteur, même milieu (ou même bord droit) — Chrome compte pourtant le nouveau début du texte. Un pixel de haut en plus reste rouge.
  await page.evaluate(() => { const pres = (a, b) => Math.abs(a - b) <= 1;
    const surPlace = (e) => { const l = e.sources || []; return l.length > 0 && l.length < 5 && l.every(({ node, previousRect: p, currentRect: c }) => node && (node.nodeType === 3 || !node.children.length) && Math.abs(p.top - c.top) < 0.5 && Math.abs(p.height - c.height) < 0.5 && (pres(p.left + p.right, c.left + c.right) || pres(p.right, c.right))); };
    window.__cls = 0; window.__longues = []; try { window.__sauts = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput && !surPlace(e)) { window.__cls += e.value; window.__sauts.push({ v: Math.round(e.value * 1e4) / 1e4, qui: (e.sources || []).map((x) => x.node && x.node.nodeType === 1 ? (x.node.className || x.node.tagName) + '[' + Math.round(x.previousRect.top) + '→' + Math.round(x.currentRect.top) + ']' : String(x.node && x.node.nodeName)).slice(0, 4) }); } }).observe({ type: 'layout-shift', buffered: false }); } catch (_) {}
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues.push(Math.round(e.duration)); }).observe({ type: 'longtask' }); } catch (_) {} });
  await toucher(page, tactile, '[data-stu-terminer]');
  await page.waitForFunction(() => !document.querySelector('[data-stu-viseur]'), null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(500);
  // T · tenu : rien n'est fini
  const t0 = await page.evaluate(GRILLE);
  await shot('analyse');
  dit(t0.n === 15 && t0.prets === 0 && t0.etats[0] === 'analyse' && t0.etats.slice(1).every((e) => e === 'file') && t0.balayages === 1 && !t0.coches.some(Boolean), `${nom} T. tenu : 15 photos, 0 / 15 prêtes, la 1re « analyse » (balayée), les 14 autres attendent leur tour, aucune coche`, t0);
  const suite = [];
  for (let k = 1; k <= 15; k++) {
    await page.waitForFunction(() => window.__portes.length > 0, null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => { const p = window.__portes.shift(); if (p) p(); });
    await page.waitForFunction((k) => Number(document.querySelector('[data-ea-compte-photos]').getAttribute('data-ea-prets')) >= k, k, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(40);
    const g = await page.evaluate(GRILLE); suite.push(g.prets + '/' + g.coches.filter(Boolean).length);
    if (k === 6) await shot('revele');
  }
  await page.evaluate(() => { window.__tenir = null; });
  dit(suite.join(' ') === Array.from({ length: 15 }, (_, i) => `${i + 1}/${i + 1}`).join(' '), `${nom} T. les prêtes suivent EXACTEMENT les fins réelles, la coche avec elles (1 … 15)`, suite);
  await page.waitForTimeout(500);
  await shot('grille');
  // O · ranger
  let g = await page.evaluate(GRILLE);
  const avant = g.cles.slice();
  if (tactile) await glisserAuDoigt(page, 2, 0);
  else { const r = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-ea-grille] > .ea-tuile')]; const q = (e) => { const x = e.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 + 12 }; }; return [q(t[2]), q(t[0])]; });
    await page.mouse.move(r[0].x, r[0].y); await page.mouse.down(); await page.mouse.move(r[0].x - 10, r[0].y, { steps: 3 }); await page.mouse.move(r[1].x, r[1].y, { steps: 10 }); await page.mouse.up(); }
  await page.waitForTimeout(350);
  g = await page.evaluate(GRILLE);
  const attendu1 = [avant[2], avant[0], avant[1], ...avant.slice(3)];
  dit(g.cles.join() === attendu1.join(), `${nom} O. ${tactile ? 'appui long + glisser au doigt' : 'glisser à la souris'} : la 3e passe 1re`, { avant: avant.slice(0, 4), apres: g.cles.slice(0, 4) });
  await page.focus('[data-ea-grille] > .ea-tuile:nth-child(4) [role="button"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80);
  g = await page.evaluate(GRILLE);
  const attendu2 = attendu1.slice(); [attendu2[3], attendu2[4]] = [attendu2[4], attendu2[3]];
  dit(g.cles.join() === attendu2.join(), `${nom} O. → au clavier : la 4e passe 5e`, g.cles.slice(0, 6));
  await toucher(page, tactile, `[data-ea-mettre-couverture="${attendu2[7]}"]`); await page.waitForTimeout(80);
  const attendu3 = [attendu2[7], ...attendu2.filter((_, i) => i !== 7)];
  await toucher(page, tactile, `[data-ea-retirer="${attendu3[10]}"]`); await page.waitForTimeout(120);
  const attendu4 = attendu3.filter((_, i) => i !== 10);
  g = await page.evaluate(GRILLE);
  dit(g.cles.join() === attendu4.join() && g.n === 14, `${nom} O. ☆ met la 8e en couverture, × retire la 11e (14 restent)`, { n: g.n });
  const ordreImgs = await page.evaluate(() => [...document.querySelectorAll('[data-ea-grille] > .ea-tuile')].map((t) => { const i = t.querySelector('[data-ea-apres]'); return i ? i.src.length + ':' + i.src.slice(-60) : ''; }));
  dit(!(await page.evaluate(CIBLES, '[data-ea-grille]')).length, `${nom} O. ×, ☆ et chaque photo ≥ 44`, await page.evaluate(CIBLES, '[data-ea-grille]'));
  // M · la marque ratée sur la 3e photo (une fois)
  // (1er janv. 2027) Désignée par son RANG : les photos sont marquées une à une, dans l'ordre de la grille. Depuis le 22 déc.
  // (annonce-complete) chaque photo est redressée et mise au format ENTRE la grille et la marque : l'image à marquer n'est plus, à
  // l'octet, celle de la tuile — la panne visait une image qui n'existait plus, elle ne tombait jamais.
  await page.evaluate(() => { let n = 0; window.__echecMarque = () => { n++; return n === 3; }; window.__tenirEnreg = () => new Promise((ok) => { window.__lacherEnreg = ok; }); });
  for (const e of ['photos', 'details', 'prix']) { await page.click(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); }   // (21 déc.) pas à pas jusqu'à « Créer l'article »
  await toucher(page, tactile, '[data-ea-reserver]');
  await page.waitForSelector('[data-ea-erreur="erreur-marque"]', { timeout: 15000 }).catch(() => {});
  await page.waitForSelector('[data-ea-sans-marque]', { timeout: 20000 }).catch(() => {});   // les autres marquées, il attend SA réponse
  await page.waitForTimeout(250);
  const m1 = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-ea-trt] .ea-tuile')]; const e = t.find((x) => x.getAttribute('data-etat') === 'erreur-marque');
    return { erreur: e ? Number(e.getAttribute('data-ea-rang')) : null, cocheSurErreur: e ? !!e.querySelector('[data-ea-coche]') : null, reessayer: e ? !!e.querySelector('[data-ea-reessayer]') : false,
      etape: (document.querySelector('[data-ea-etape="marque"]') || {}).getAttribute ? document.querySelector('[data-ea-etape="marque"]').getAttribute('data-etat') : '',
      dossier: (document.querySelector('[data-ea-dossier-carte]') || {}).getAttribute ? document.querySelector('[data-ea-dossier-carte]').getAttribute('data-ea-dossier-carte') : '',
      marquees: t.filter((x) => x.getAttribute('data-etat') === 'marque').length }; });
  await shot('marque-ratee');
  dit(m1.erreur === 3 && m1.cocheSurErreur === false && m1.reessayer && m1.etape === 'erreur' && m1.dossier === '231' && m1.marquees === 13,
    `${nom} M. marque ratée sur la 3e : « Marque ratée » + « Réessayer », SANS coche ; l'étape n'est pas cochée ; dossier N°231 ; 13 marquées`, m1);
  await toucher(page, tactile, '[data-ea-erreur="erreur-marque"] [data-ea-reessayer]');
  await page.waitForFunction(() => document.querySelectorAll('[data-ea-trt] .ea-tuile[data-etat="enregistrement"]').length === 14, null, { timeout: 10000 }).catch(() => {});
  const m2 = await page.evaluate(() => ({ enreg: document.querySelectorAll('[data-ea-trt] .ea-tuile[data-etat="enregistrement"]').length, etape: document.querySelector('[data-ea-etape="marque"]').getAttribute('data-etat'), enr: document.querySelector('[data-ea-etape="enreg"]').getAttribute('data-etat') }));
  await shot('enregistrement');
  dit(m2.enreg === 14 && m2.etape === 'fait' && m2.enr === 'encours', `${nom} M. « Réessayer » ⇒ marquée ; l'étape « Marque » cochée ; « Enregistrer » en cours (tenu)`, m2);
  await page.evaluate(() => window.__lacherEnreg && window.__lacherEnreg());
  await page.waitForSelector('[data-ea-fait]', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);
  const recu = await page.evaluate(() => { const r = window.__recu || { photos: [] }; return { n: r.photos.length, cles: r.photos.map((x) => (window.__venuDe && window.__venuDe.get(x)) || x).map((s) => s.length + ':' + s.slice(-60)), marquees: r.finales.every((x, i) => x !== r.photos[i]), fait: (document.querySelector('[data-ea-fait]') || {}).getAttribute ? document.querySelector('[data-ea-fait]').getAttribute('data-ea-fait') : '' }; });
  await shot('fiche');
  dit(recu.n === 14 && recu.cles.join('|') === ordreImgs.join('|'), `${nom} O. l'ordre ENREGISTRÉ = l'ordre de la grille (14 photos, la retirée absente)`, { n: recu.n });
  dit(recu.marquees && recu.fait === '231', `${nom} M. les 14 enregistrées marquées, la fiche N°231 s'affiche`, recu.fait);
  const perf = await page.evaluate(() => ({ cls: Math.round((window.__cls || 0) * 10000) / 10000, sauts: (window.__sauts || []).slice(0, 8), longues: (window.__longues || []).slice(0, 40) }));
  dit(perf.cls === 0, `${nom} F. aucun décalage de mise en page pendant toute la préparation (CLS ${perf.cls})`, perf);
  if (!PROUVE) console.log(`     (longues tâches : ${perf.longues.length}, max ${perf.longues.length ? Math.max(...perf.longues) : 0} ms — la mise au format tourne sur le fil principal)`);
  if (complet) {
    // E · l'enregistrement raté
    await page.evaluate(() => { window.__echecMarque = null; window.__tenirEnreg = null; window.__enregRate = true; });
    await toucher(page, tactile, '[data-ea-suivant]'); await page.waitForTimeout(300);
    await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2)]);
    await page.waitForFunction(() => document.querySelector('[data-ea-compte-photos]').getAttribute('data-ea-prets') === '2', null, { timeout: 10000 }).catch(() => {});
    for (const e of ['photos', 'details', 'prix']) { await page.click(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); }   // (21 déc.) pas à pas jusqu'à « Créer l'article »
    await toucher(page, tactile, '[data-ea-reserver]');
    await page.waitForSelector('[data-ea-erreur="erreur-enreg"]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(200);
    const e = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-ea-trt] .ea-tuile')]; return { erreurs: t.filter((x) => x.getAttribute('data-etat') === 'erreur-enreg').length, coches: t.filter((x) => x.querySelector('[data-ea-coche]')).length,
      reessayer: document.querySelectorAll('[data-ea-reessayer]').length, continuer: !!document.querySelector('[data-ea-continuer]'), etape: document.querySelector('[data-ea-etape="enreg"]').getAttribute('data-etat') }; });
    await shot('enreg-rate');
    dit(e.erreurs === 2 && e.coches === 0 && e.reessayer === 2 && e.continuer && e.etape === 'erreur', `${nom} E. enregistrement raté : chaque photo « Pas enregistrée » + « Réessayer », aucune coche, « Continuer sans les photos »`, e);
  }
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

async function passeRefus(nav, theme) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(CAMERA(true));
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&plan=pro`);
  await page.waitForSelector('[data-nv-ouvrir]', { timeout: 15000 });
  // « Depuis mes photos » du « + » : la galerie s'ouvre DU geste ; 25 photos ⇒ la préparation de TOUTES (aucun plafond d'écran).
  await page.tap('[data-nv-ouvrir]'); await page.waitForTimeout(450);
  const capte = await page.evaluate(() => { const i = document.querySelector('[data-nv-action="galerie"] input[type="file"]'); return i ? { multiple: i.multiple, capture: i.getAttribute('capture') } : null; });
  dit(capte && capte.multiple && capte.capture === null, `390-${theme} G. « Depuis mes photos » est l'entrée fichier elle-même (plusieurs, sans capture)`, capte);
  await page.setInputFiles('[data-nv-action="galerie"] input[type="file"]', Array.from({ length: NGAL }, (_, i) => fichier(40 + i)));
  await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `galerie25-390-${theme}.png`) });
  await page.waitForFunction((n) => { const c = document.querySelector('[data-ea-compte-photos]'); return c && c.getAttribute('data-ea-prets') === String(n); }, NGAL, { timeout: 60000 }).catch(() => {});
  const g25 = await page.evaluate(GRILLE);
  dit(g25.n === NGAL && g25.prets === NGAL && g25.coches.filter(Boolean).length === NGAL, `390-${theme} G. ${NGAL} photos choisies ⇒ ${NGAL} tuiles, ${NGAL} / ${NGAL} prêtes, ${NGAL} coches (plafond de la ligne : ${PLAFOND})`, { n: g25.n, prets: g25.prets });
  await page.keyboard.press('Escape').catch(() => {}); await page.evaluate(() => { const b = document.querySelector('[data-n-feuille-couche] .n-voile'); if (b) b.click(); }); await page.waitForTimeout(450);
  await page.tap('[data-nv-ouvrir]'); await page.waitForTimeout(450);
  await page.tap('[data-nv-action="photos"]');
  // (12 déc. soir) au téléphone, jamais de flux (donc jamais « refusé ») : l'appareil photo du téléphone, et « Importer »
  // (plusieurs, sans capture) qui ajoute les photos à la bande ; « Terminer » les rend.
  await page.waitForSelector('[data-stu-viseur]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const i = document.querySelector('input[data-stu-galerie-input]'); return { repli: (document.querySelector('[data-stu-viseur]') || {}).getAttribute ? document.querySelector('[data-stu-viseur]').getAttribute('data-stu-mode') : '', multiple: i ? i.multiple : false, capture: i ? i.getAttribute('capture') : 'x', gum: window.__gum || 0 }; });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `natif-390-${theme}.png`) });
  dit(r.repli === 'natif' && r.multiple && r.capture === null && r.gum === 0, `390-${theme} R. au téléphone : l'appareil photo du téléphone, aucun flux demandé, « Importer » (plusieurs, sans capture)`, r);
  await page.setInputFiles('input[data-stu-galerie-input]', [fichier(3), fichier(4), fichier(5)]);
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]') && document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '3', null, { timeout: 8000 }).catch(() => {});
  await page.tap('[data-stu-terminer]', { force: true });
  await page.waitForFunction(() => document.querySelector('[data-ea-compte-photos]') && document.querySelector('[data-ea-compte-photos]').getAttribute('data-ea-prets') === '3', null, { timeout: 10000 }).catch(() => {});
  const g = await page.evaluate(GRILLE);
  dit(g.n === 3 && g.prets === 3, `390-${theme} R. 3 choisies ⇒ 3 photos prêtes dans le dossier`, g);
  dit(!erreurs.length, `390-${theme} R. aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light', complet: true }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' }];
  try {
    if (PROUVE) {
      let tout = true;
      for (const mut of ['coche-erreur', 'faux-progres', 'declencheur', 'sans-publier']) {
        await construire(mut); rouges = 0; verts = 0;
        try { await passe(nav, passes[0]); } catch (e) { rouges++; }   // une mutation qui casse le parcours compte comme rouge
        console.log(rouges ? `  ✅ mutation « ${mut} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mut} » : rien n'a rougi`);
        if (!rouges) tout = false;
      }
      rouges = tout ? 0 : 1;
    } else {
      await construire(null);
      const seules = (process.env.PASSES || '').split(',').filter(Boolean).map(Number);
      for (const [i, p] of passes.entries()) if (!seules.length || seules.includes(i)) await passe(nav, p);
      if (!seules.length || seules.includes(9)) { await passeRefus(nav, 'light'); await passeRefus(nav, 'dark'); }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
