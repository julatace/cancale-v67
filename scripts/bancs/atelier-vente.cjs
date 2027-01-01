// ═══════════════════════════════════════════════════════════
//  BANC — L'ATELIER DE MISE EN VENTE (9 déc., lot atelier-vente)
//  Julien : photos « comme Vinted » avec la bande dessous ; la caméra DANS VRM ou la galerie (31 déc., écran blanc : plus jamais
//  l'appareil du téléphone) ; « Marquage · n sur N » puis « Enregistrer dans la galerie » ; cent photos en vrac triées en
//  articles, rien créé avant SON « Valider » ; l'IA de Chrome proposée SEULEMENT sur ordinateur.
//  Construit outils/atelier-vente/banc.jsx (esbuild, hors paquet de prod) : le VRAI atelier (src/atelier/Atelier.jsx), la VRAIE
//  marque à clé, sur une base INVENTÉE ; les photos sont DESSINÉES dans la page (scripts/_images-synthetiques.cjs : aucune vraie
//  photo). Mesures (data-* et nombres, jamais un libellé) :
//   A. (31 déc.) l'appareil = la caméra de la page, demandée UNE fois (refusée dans ce banc ⇒ la photothèque, dite) ; la galerie = multiple ;
//      aucun champ `capture`. (20 déc.) Depuis le studio photo (11-12 déc., docs/passation/2026-12-11-studio-photo.md, 2026-12-12-studio-qualite.md)
//      « Photo » ouvre le VISEUR de VRM : sans caméra, « Choisir dans mes photos » (et sa vignette, la
//      galerie), « Terminé » rend les photos à l'atelier ; à l'ordinateur le viseur (caméra refusée ici) se referme, le dépôt reste ;
//      1 photo puis 5 de la galerie ⇒ bande de 6, la 1re « Couverture » ; ← → range, × retire ;
//   M. « Continuer » ⇒ marquage TENU (le banc retient chaque marque) : « 0/N », puis 1/N … N/N exactement avec les fins ; aucune
//      fiche créée avant ce toucher ; « Enregistrer dans la galerie » ⇒ la feuille de partage reçoit N fichiers « N{n°}-i.jpg »
//      dont la marque à clé se RELIT (l'identifiant du dossier) ; écran « dans ta galerie » ; la fiche (puces) ; la fin (plaque) ;
//   V. ~45 photos en vrac (5 articles, une photo intruse, une paire photographiée deux fois) : tri ⇒ paquets ; AUCUNE création
//      avant « Valider » ; « à revoir » en tête ; chaque paquet net = UN article ; déplacer l'intrus ⇒ le paquet redevient pur ;
//      fusionner les jumeaux ; Valider ⇒ une création par paquet, N° qui se suivent depuis le plus haut servi ; « Remplir ».
//   O. (1512, ?ia=1 : une API Prompt simulée, texte seul) guidage la 1re fois, « lit ce que tu écris, pas les photos »,
//      champ pas sûr en gris « à vérifier » ; (390, la même API présente) AUCUNE trace d'IA.
//   + cibles ≥ 44, aucun débordement, aucune teinte orange / violette, aucune erreur de page.
//  `--prouve` : mutations (création au tri ; marquage qui annonce N/N d'emblée ; appareil en « multiple » ; IA sur iPhone ;
//  intrus pas déplacé) ⇒ le banc DOIT rougir. Captures : SHOTS, 390 tactile et 1512, clair et sombre — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const { dessiner, jeu } = require(path.join(RACINE, 'scripts', '_images-synthetiques.cjs'));
const PORT = Number(process.env.BANC_PORT) || 8967;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-vente');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

const MUTATIONS = {
  'cree-au-tri': ["setPaquets(pq); setEtape('paquets'); }", "setPaquets(pq); setEtape('paquets'); M.creerArticleEnAttente({ photos: [], marquer: false }); }"],
  'faux-progres': ['surMarque: (fait, total, img, numero) => { if (seance.current !== s0) return; setMarque({ fait, total, numero });', 'surMarque: (fait, total, img, numero) => { if (seance.current !== s0) return; setMarque({ fait: total, total, numero });'],
  'appareil-du-telephone': null,   // (31 déc.) dans src/atelier/Studio.jsx (MUT_FICHIERS)
  'ia-iphone': ["const iaLa = ordinateur && ia.etat !== 'absente'", "const iaLa = ia.etat !== 'absente'"],
  'deplacer-rien': ['onClick={() => { setPaquets((l) => deplacerPhoto(l, deplacer, p.id)); setDeplacer(null); }}', 'onClick={() => { setDeplacer(null); }}'],
  'telephone-sans-camera': null,   // (20 déc.) seulement dans src/atelier/camera.js (MUT_FICHIERS)
};
// (20 déc. ; 31 déc., écran blanc) Les mutations des autres fichiers : l'appareil du téléphone remis dans le viseur, et le téléphone
// privé de la caméra de la page (src/atelier/camera.js).
const MUT_FICHIERS = {
  'appareil-du-telephone': [[/src[\\/]atelier[\\/]Studio\.jsx$/, [['multiple={reste > 1} className="atv-fichier" onChange={galerie} data-stu-choisir-input=""', 'capture="environment" className="atv-fichier" onChange={galerie} data-stu-choisir-input=""']]]],
  'telephone-sans-camera': [[/src[\\/]atelier[\\/]camera\.js$/, [['export const cameraDirectPossible = () => { try', 'export const cameraDirectPossible = () => { if (cameraNative()) return false; try']]]],
};
// (mutation ia-iphone) l'effet qui ne demande l'API que sur ordinateur doit sauter aussi.
const MUT_SUITE = { 'ia-iphone': [['if (!ordinateur) return undefined;\n    let vivant = true;', 'let vivant = true;']] };
// (mutation ia-iphone) …et la règle « téléphone ⇒ jamais d'IA » de src/atelier/iaFiche.js affaiblie (l'écran et le module ont chacun leur verrou).
const MUT_IA = { 'ia-iphone': [["if (n.userAgentData && typeof n.userAgentData.mobile === 'boolean' && n.userAgentData.mobile) return true;", ''], ['if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return true;', '']] };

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
    // Le banc LIT les photos de l'atelier (le nom du fichier dessiné ⇒ son article) : une ligne posée par le banc, rien d'autre.
    if (MUT_IA[mutation]) b.onLoad({ filter: /src[\\/]atelier[\\/]iaFiche\.js$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      for (const [de, vers] of MUT_IA[mutation]) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); }
      return { contents: s, loader: 'js' };
    });
    for (const [filtre, paires] of MUT_FICHIERS[mutation] || []) b.onLoad({ filter: filtre }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); }
      return { contents: s, loader: 'jsx' };
    });
    b.onLoad({ filter: /src[\\/]atelier[\\/]Atelier\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      const ancre = 'const refPhotos = React.useRef([]);';   // (1er janv.) la liste n'est plus recopiée pendant un rendu (a721a840f3)
      if (!s.includes(ancre)) throw new Error('ancre du banc absente');
      s = s.replace(ancre, ancre + ' window.__atvPhotos = photos;');
      if (mutation && MUTATIONS[mutation]) {
        for (const [de, vers] of [MUTATIONS[mutation], ...(MUT_SUITE[mutation] || [])]) {
          if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation);
          s = s.split(de).join(vers);
        }
      }
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-vente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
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

// Dans la page : dessine les photos (JPEG, `lastModified` = l'heure de prise) et les pose sur un <input type=file>.
const POSER = `async (sel, liste) => {
  const dessiner = ${dessiner.toString()};
  const fichiers = [];
  for (const x of liste) {
    const w = 480, h = 360; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const d = g.createImageData(w, h); dessiner(d.data, w, h, x.params); g.putImageData(d, 0, 0);
    const b = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9));
    fichiers.push(new File([b], x.nom, { type: 'image/jpeg', lastModified: x.heure }));
  }
  const inp = typeof sel === 'string' ? [...document.querySelectorAll(sel)].pop() : sel;
  if (!inp) return 'pas de champ ' + sel;
  const dt = new DataTransfer(); for (const f of fichiers) dt.items.add(f);
  inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  return fichiers.length;
}`;
const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  for (const el of box.querySelectorAll('button, [role="button"], label.atv-pilule, label.atv-ligne')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.closest('.atv-paquet-photos') || el.closest('.atv-bande')) { if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: 'vig', w: Math.round(b.width), h: Math.round(b.height) }); continue; }
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
// Orange / ambre / violet : interdits (racine §3, src/CLAUDE.md). Le fond, le texte, les bordures de chaque élément de l'atelier.
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320); };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('img')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const ECRAN = () => { const e = document.querySelector('[data-atv-ecran]'); return e ? e.getAttribute('data-atv-ecran') : ''; };
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));

async function controlesVisuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange ni violet`, await page.evaluate(TEINTES));
}

// (20 déc.) « Photo » ouvre le viseur de VRM (11 déc.) : `viseurPrendre` pose des photos par son déclencheur (au téléphone,
// l'appareil photo DU TÉLÉPHONE, <input capture>) puis « Terminé » ; `viseurFermer` le referme sans photo (« Annuler »).
async function viseurPrendre(page, tactile, liste) {
  await page.waitForSelector('[data-stu-viseur] [data-stu-choisir-input]', { timeout: 8000 }).catch(() => {});
  const r = await page.evaluate(`(${POSER})('[data-stu-viseur] [data-stu-choisir-input]', ${JSON.stringify(liste)})`);
  await page.waitForSelector(`[data-stu-viseur][data-stu-prises="${liste.length}"]`, { timeout: 6000 }).catch(() => {});
  await toucher(page, tactile, '[data-stu-viseur] [data-stu-terminer]').catch(() => {});
  await page.waitForFunction(() => !document.querySelector('[data-stu-viseur]'), null, { timeout: 4000 }).catch(() => {});
  return r;
}
// (20 déc.) « Continuer » ouvre la feuille « Enregistrer le dossier » (11 déc. : rien n'est créé avant SON « Enregistrer ») ;
// « VRM numérote » (le choix par défaut) puis « Enregistrer ». Rend le nombre de fiches créées AVANT ce toucher.
async function enregistrerDossier(page, tactile) {
  await page.waitForSelector('[data-stu-enregistrer] [data-stu-go]', { timeout: 6000 }).catch(() => {});
  const avant = await page.evaluate(() => window.__creations.length);
  await toucher(page, tactile, '[data-stu-enregistrer] [data-stu-go]').catch(() => {});
  return avant;
}
async function viseurFermer(page, tactile) {
  await page.waitForSelector('[data-stu-viseur]', { timeout: 8000 }).catch(() => {});
  await toucher(page, tactile, '[data-stu-viseur] [data-stu-fermer]').catch(() => {});
  await page.waitForFunction(() => !document.querySelector('[data-stu-viseur]'), null, { timeout: 4000 }).catch(() => {});
}

// ── A + M : un article, photos par l'appareil natif et la galerie, marquage, galerie, fiche ─────────────────────────────
async function passeArticle(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `A${largeur}-${theme}`;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-ouvrir]', { timeout: 15000 });
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  await page.waitForSelector('[data-atv-ecran="photos"]', { timeout: 6000 });
  // « Photo » ouvre le viseur de VRM tout de suite (11 déc.) — au téléphone en mode « natif » (12 déc.).
  await page.waitForSelector('[data-stu-viseur]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(350);
  const ins = await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); const a = document.querySelector('[data-stu-viseur] [data-stu-choisir-input]'); const g = document.querySelector('[data-stu-viseur] [data-stu-galerie-input]');
    return { viseur: v ? v.getAttribute('data-stu-mode') : null, etat: v ? v.getAttribute('data-etat') : null, gum: window.__getUserMedia, video: !!document.querySelector('[data-stu-viseur] video'), appareil: a ? { capture: a.getAttribute('capture'), multiple: a.multiple, accept: a.accept } : null, galerie: g ? { capture: g.getAttribute('capture'), multiple: g.multiple } : null }; });
  await shot('A1-vide');
  // (31 déc., écran blanc) Au téléphone AUSSI, la caméra de la page est demandée ; refusée dans ce banc ⇒ dit, et la photothèque.
  if (largeur < 1024) dit(ins.viseur === 'galerie' && ins.etat === 'refus' && ins.gum >= 1 && ins.appareil && ins.appareil.capture === null && ins.appareil.multiple && /image/.test(ins.appareil.accept) && ins.galerie && ins.galerie.multiple && ins.galerie.capture === null,
    `${nom} A. « Photo » = la caméra de VRM, demandée ; refusée ⇒ la photothèque, plusieurs, jamais l'appareil du téléphone`, ins);
  else {
    // L'ordinateur : le viseur (caméra refusée dans ce banc) se referme par « Annuler » ; la zone de dépôt reste.
    await toucher(page, tactile, '[data-stu-viseur] [data-stu-fermer]').catch(() => {});
    await page.waitForFunction(() => !document.querySelector('[data-stu-viseur]'), null, { timeout: 4000 }).catch(() => {});
    const dep = await page.evaluate(() => { const d = document.querySelector('[data-stu-geste="importer"] [data-atv-galerie-input]'); return { viseur: !!document.querySelector('[data-stu-viseur]'), depot: d ? { multiple: d.multiple, capture: d.getAttribute('capture') } : null }; });
    dit(ins.viseur && !dep.viseur && dep.depot && dep.depot.multiple && dep.depot.capture === null, `${nom} A. ordinateur : le viseur se referme, la zone de dépôt (plusieurs photos, sans capture)`, { ins, dep });
  }
  await controlesVisuels(page, nom, 'A1');
  const art = jeu({ n: 1, min: 6, max: 6, graine: 11 });
  const liste = art.map((x, i) => ({ nom: `a0-${i}.jpg`, heure: x.heure, params: x.params }));
  // une photo par l'appareil du téléphone (le déclencheur du viseur, puis « Terminé ») ou le dépôt, puis cinq par « + » ⇒ Importer ⇒ Galerie
  const r1 = await page.evaluate(`(${POSER})(${JSON.stringify(largeur < 1024 ? '[data-stu-viseur] [data-stu-choisir-input]' : '[data-stu-geste="importer"] [data-atv-galerie-input]')}, ${JSON.stringify(liste.slice(0, 1))})`);
  if (largeur < 1024) {
    await page.waitForSelector('[data-stu-viseur][data-stu-prises="1"]', { timeout: 6000 }).catch(() => {});
    await toucher(page, tactile, '[data-stu-viseur] [data-stu-terminer]').catch(() => {});
    await page.waitForFunction(() => !document.querySelector('[data-stu-viseur]'), null, { timeout: 4000 }).catch(() => {});
  }
  await page.waitForFunction(() => document.querySelector('[data-atv-ecran="photos"]') && document.querySelector('[data-atv-ecran="photos"]').getAttribute('data-atv-n') === '1', null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(400);
  await shot('A4-une');
  await toucher(page, tactile, '[data-atv-plus]');
  await page.waitForSelector('[data-atv-importer]', { timeout: 4000 }).catch(() => {});
  const imp = await page.evaluate(() => { const g = document.querySelector('[data-atv-imp="galerie"] input'), a = document.querySelector('button[data-atv-imp="appareil"]'); return { g: g && g.multiple && g.getAttribute('capture') === null, a: !!a && !document.querySelector('input[capture]') }; });
  await shot('M1-importer');
  dit(imp.g && imp.a, `${nom} A. « + » ⇒ Importer : Galerie (plusieurs) · Appareil photo (une à la fois, sans voyant)`, imp);
  await page.evaluate(`(${POSER})('[data-atv-imp="galerie"] input', ${JSON.stringify(liste.slice(1))})`);
  await page.waitForFunction(() => document.querySelector('[data-atv-bande]') && document.querySelector('[data-atv-bande]').getAttribute('data-atv-bande') === '6', null, { timeout: 6000 }).catch(() => {});
  await page.waitForFunction(() => [...document.querySelectorAll('[data-atv-photo]')].every((x) => x.getAttribute('data-etat') === 'pret'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  const b0 = await page.evaluate(() => ({ n: document.querySelectorAll('[data-atv-photo]').length, couv: !!document.querySelector('[data-atv-photo] .atv-couv'), ordre: (window.__atvPhotos || []).map((p) => p.source.name), ecran: document.querySelector('[data-atv-ecran]').getAttribute('data-atv-ecran') }));
  await shot('A5-six');
  dit(r1 === 1 && b0.n === 6 && b0.couv && b0.ecran === 'photos' && b0.ordre.join() === liste.map((x) => x.nom).join(), `${nom} A. 1 + 5 ⇒ la bande de 6 sous la grande, la 1re « Couverture » (une paire = pas de tri)`, b0);
  await controlesVisuels(page, nom, 'A5');
  // ranger au clavier (la 3e vers la gauche), retirer la 6e
  await page.focus('[data-atv-bande] .atv-bande-place:nth-child(3) [data-atv-photo]'); await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(120);
  const sixieme = await page.evaluate(() => window.__atvPhotos[5].cle);
  await toucher(page, tactile, `[data-atv-retirer="${sixieme}"]`); await page.waitForTimeout(200);
  const ordre = await page.evaluate(() => window.__atvPhotos.map((p) => p.source.name));
  dit(ordre.join() === ['a0-0.jpg', 'a0-2.jpg', 'a0-1.jpg', 'a0-3.jpg', 'a0-4.jpg'].join(), `${nom} A. ← range (la 3e passe 2e), × retire (5 restent)`, ordre);
  const avant = await page.evaluate(() => window.__creations.length);
  dit(avant === 0, `${nom} A. aucune fiche créée avant « Continuer »`, avant);
  // Au téléphone : JAMAIS de flux (aucun voyant). À l'ordinateur, seul le viseur du studio le demande (11 déc.), vidéo SEULE.
  if (largeur < 1024) dit((await page.evaluate(() => window.__getUserMedia)) === 1 && (await page.evaluate(() => window.__contraintes.every((c) => c && c.audio === false) && window.__flux.length === 0)), `${nom} A. la caméra demandée UNE fois, par le viseur seul, jamais le micro ; refusée ⇒ aucun flux`);
  else { const c = await page.evaluate(() => window.__contraintes || []); dit(c.length <= 1 && c.every((x) => x && !x.audio), `${nom} A. ordinateur : la caméra demandée par le seul viseur, une fois, sans micro`, c); }
  // M · marquage TENU
  await page.evaluate(() => { window.__portesM = []; window.__tenirMarque = () => new Promise((ok) => window.__portesM.push(ok)); });
  await toucher(page, tactile, '[data-atv-continuer="photos"]');
  const avantEnr = await enregistrerDossier(page, tactile);
  dit(avantEnr === 0, `${nom} M. la feuille « Enregistrer le dossier » : aucune fiche créée avant SON « Enregistrer »`, avantEnr);
  await page.waitForSelector('[data-atv-ecran="marquage"]', { timeout: 6000 }).catch(() => {});
  await page.waitForFunction(() => window.__portesM.length > 0, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(150);
  const suite = [await page.evaluate(() => (document.querySelector('[data-atv-marque]') || {}).getAttribute ? document.querySelector('[data-atv-marque]').getAttribute('data-atv-marque') : '')];
  await shot('M2-marquage');
  for (let k = 1; k <= 5; k++) {
    await page.evaluate(() => { const p = window.__portesM.shift(); if (p) p(); });
    await page.waitForFunction((k) => { const e = document.querySelector('[data-atv-marque]'); return e && Number(e.getAttribute('data-atv-marque').split('/')[0]) >= k; }, k, { timeout: 8000 }).catch(() => {});
    if (k < 5) await page.waitForFunction(() => window.__portesM.length > 0, null, { timeout: 8000 }).catch(() => {});
    suite.push(await page.evaluate(() => { const e = document.querySelector('[data-atv-marque]'); return e ? e.getAttribute('data-atv-marque') : '?'; }));
  }
  await page.evaluate(() => { window.__tenirMarque = null; });
  // (20 déc.) Depuis le studio (11 déc.) l'écran du marquage est la GRAVURE (une animation par vraie pose, jugée par atelier-studio) ;
  // les cases cochées sont sur l'écran d'après : 5, une par photo marquée.
  dit(suite.join(' ') === '0/5 1/5 2/5 3/5 4/5 5/5', `${nom} M. « Marquage · n sur N » suit EXACTEMENT les marques posées (0/5 … 5/5)`, suite);
  await page.waitForSelector('[data-atv-ecran="marquees"]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
  const cases = await page.evaluate(() => ({ m: (document.querySelector('[data-atv-ecran="marquees"]') || { getAttribute: () => '' }).getAttribute('data-atv-marque'), n: document.querySelectorAll('[data-atv-case="fait"]').length }));
  dit(cases.m === '5/5' && cases.n === 5, `${nom} M. marquées : 5/5, une case cochée par photo`, cases);
  const cr = await page.evaluate(() => window.__creations.slice());
  dit(cr.length === 1 && cr[0].n === 5 && cr[0].numero === '231' && cr[0].atelier === 'article', `${nom} M. UNE fiche, 5 photos, N° 231 (le plus haut servi + 1, jamais un trou)`, cr);
  await shot('M3-marquees');
  await controlesVisuels(page, nom, 'M3');
  await toucher(page, tactile, '[data-atv-enregistrer]');
  await page.waitForSelector('[data-atv-ecran="galerie"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
  const part = await page.evaluate(async () => { const l = window.__partages[0] || []; const lus = []; for (let j = 0; j < l.length; j++) lus.push(await window.__lireMarque(0, j)); return { noms: l.map((f) => f.name), lus, id: window.__store.vrm_fiches_neuves.f231 && window.__store.vrm_fiches_neuves.f231.marqueId }; });
  dit(part.noms.join() === ['N231-1.jpg', 'N231-2.jpg', 'N231-3.jpg', 'N231-4.jpg', 'N231-5.jpg'].join() && part.lus.length === 5 && part.lus.every((x) => x && x.etat === 'lu' && x.id === part.id),
    `${nom} M. « Enregistrer dans la galerie » ⇒ la feuille de partage reçoit 5 photos, la marque à clé du dossier se RELIT sur chacune`, part);
  dit((await page.evaluate(ECRAN)) === 'galerie', `${nom} M. écran « dans ta galerie » (poste où tu veux)`, await page.evaluate(ECRAN));
  await page.waitForSelector('[data-atv-sites]:not([data-atv-sites=""])', { timeout: 4000 }).catch(() => {});
  await shot('M5-galerie');
  await controlesVisuels(page, nom, 'M5');
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
  // La fiche, puis la fin (avant l'enregistrement) : un second contexte, même parcours court.
  const ctx2 = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const p2 = await ctx2.newPage(); const err2 = []; p2.on('pageerror', (e) => err2.push(String(e.message || e)));
  const shot2 = async (n) => { if (!PROUVE) await p2.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  await p2.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await p2.waitForSelector('[data-banc-ouvrir]', { timeout: 15000 });
  await p2.evaluate(() => window.__ouvrir({ appareil: true }));
  await p2.waitForSelector('[data-atv-ecran="photos"]', { timeout: 6000 });
  if (largeur < 1024) await viseurPrendre(p2, tactile, liste.slice(0, 1));
  else { await viseurFermer(p2, tactile); await p2.evaluate(`(${POSER})('[data-stu-geste="importer"] [data-atv-galerie-input]', ${JSON.stringify(liste.slice(0, 1))})`); }
  await p2.waitForSelector('[data-atv-plus]', { timeout: 6000 });
  await toucher(p2, tactile, '[data-atv-plus]'); await p2.waitForSelector('[data-atv-importer]', { timeout: 4000 }).catch(() => {});
  await p2.evaluate(`(${POSER})('[data-atv-imp="galerie"] input', ${JSON.stringify(liste.slice(1, 3))})`);
  await p2.waitForFunction(() => document.querySelectorAll('[data-atv-photo][data-etat="pret"]').length === 3, null, { timeout: 15000 }).catch(() => {});
  await toucher(p2, tactile, '[data-atv-continuer="photos"]');
  await enregistrerDossier(p2, tactile);
  await p2.waitForSelector('[data-atv-ecran="marquees"]', { timeout: 20000 }).catch(() => {});
  // (17 déc., studio-suite) après le filigrane, UNE suite : « Préparer l'annonce » (la fiche de CET article).
  await p2.waitForSelector('[data-stu-preparer]:not([disabled])', { timeout: 8000 }).catch(() => {});
  await toucher(p2, tactile, '[data-stu-preparer]');
  await p2.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 6000 }).catch(() => {});
  await p2.waitForTimeout(350);
  await shot2('A7-fiche');
  await controlesVisuels(p2, nom, 'A7');
  const puces = await p2.evaluate(() => ({ marque: document.querySelectorAll('[data-atv-puce="marque"]').length, taille: document.querySelectorAll('[data-atv-puce="taille"]').length, etat: document.querySelectorAll('[data-atv-puce="etat"]').length, ia: !!document.querySelector('[data-atv-ia]') }));
  dit(puces.marque > 0 && puces.taille > 0 && puces.etat > 0, `${nom} A7. la fiche propose des puces (marque, taille, état)`, puces);
  await toucher(p2, tactile, '[data-atv-puce="marque"]');
  await p2.fill('#atv-modele', 'Gel 1130');
  await toucher(p2, tactile, '[data-atv-puce="taille"]');
  await toucher(p2, tactile, '[data-atv-puce="etat"]');
  await p2.waitForTimeout(150);
  await shot2('A8-relue');
  await toucher(p2, tactile, '[data-atv-continuer="fiche"]');
  await p2.waitForSelector('[data-atv-ecran="ou-vendre"]', { timeout: 6000 }).catch(() => {});
  await p2.waitForTimeout(350);
  // (22 déc., train ext 11) « Où vendre » est guidé en 4 étapes (sites → détails → prix → vérifier, `ETAPES_PUBLIER`, publier-refonte) :
  //    les tuiles (N°, case, prix) sont à l'étape « prix », « Publier sur N sites » et « Enregistrer dans la galerie » à « vérifier ».
  //    Le banc passe les étapes par « Continuer » et relève chaque élément là où il doit être ; une étape qui refuse ⇒ rien vu ⇒ ROUGE.
  const vu = { tuiles: false, publier: false, enreg: false };
  for (let i = 0; i < 5; i++) {
    const e = await p2.evaluate(() => ({ tuiles: !!document.querySelector('[data-atv-ecran="ou-vendre"] [data-atvp-tuiles]'), publier: !!document.querySelector('[data-atvp-publier]'), enreg: !!document.querySelector('[data-atv-enregistrer]'), suite: !!document.querySelector('[data-pg-continuer]') }));
    vu.tuiles = vu.tuiles || e.tuiles; vu.publier = vu.publier || e.publier; vu.enreg = vu.enreg || e.enreg;
    if (e.publier || !e.suite) break;
    // à l'étape « prix », un article neuf n'a pas encore de prix : le banc tape le sien (le geste de l'utilisateur), rien d'autre
    if (e.tuiles) { const champ = await p2.$('[data-atvp-tuiles] input.atvp-saisie'); if (champ && !(await champ.inputValue())) await champ.fill('45'); }
    await toucher(p2, tactile, '[data-pg-continuer]'); await p2.waitForTimeout(300);
  }
  const fin = await p2.evaluate((v) => ({ modif: window.__modifs.slice(-1)[0] || null, ouVendre: !!document.querySelector('[data-atv-ecran="ou-vendre"]') && v.tuiles, publier: v.publier, enreg: v.enreg }), vu);
  dit(fin.modif && fin.modif.modele === 'Gel 1130' && fin.modif.marque && fin.modif.taille && fin.modif.etat && fin.ouVendre && fin.publier && fin.enreg,
    `${nom} M6. la fiche ENREGISTRÉE sur le dossier (modèle, marque, taille, état), puis « Où vendre » (tuiles, « Publier sur N sites », « Enregistrer dans la galerie »)`, fin);
  await shot2('M6-fin');
  await controlesVisuels(p2, nom, 'M6');
  dit(!err2.length, `${nom} fiche : aucune erreur de page`, err2);
  await ctx2.close();
}

// ── V + O : des photos en vrac ⇒ paquets ⇒ Valider ⇒ fiches ; l'IA (ordinateur seulement) ─────────────────────────────
async function passeVrac(nav, { largeur, hauteur, tactile, theme, ia }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme,
    userAgent: tactile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' : undefined });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `V${largeur}-${theme}`;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}${ia ? '&ia=1' : ''}`);
  await page.waitForSelector('[data-banc-ouvrir]', { timeout: 15000 });
  // 5 articles ; une photo de l'article 0 prise au milieu de l'article 2 ; l'article 4 = la paire de l'article 1 (photographiée deux fois)
  const lot = jeu({ n: 5, min: 7, max: 10, graine: 23, intrus: [0, 2], jumeaux: [1, 4] });
  const liste = lot.map((x, i) => ({ nom: `a${x.article}-${String(i).padStart(2, '0')}${x.intrus ? '-intrus' : ''}.jpg`, heure: x.heure, params: x.params }));
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  await page.waitForSelector('[data-atv-ecran="photos"]', { timeout: 6000 });
  await viseurFermer(page, tactile);   // le vrac part de la galerie (ou du dépôt) de l'atelier, pas du viseur
  await page.evaluate(() => { window.__ecrans = []; const o = new MutationObserver(() => { const e = document.querySelector('[data-atv-ecran]'); const v = e && e.getAttribute('data-atv-ecran'); if (v && window.__ecrans[window.__ecrans.length - 1] !== v) window.__ecrans.push(v + ':' + window.__creations.length); }); o.observe(document.body, { subtree: true, childList: true, attributes: true }); });
  await page.evaluate(`(${POSER})(${JSON.stringify(largeur < 1024 ? '[data-atv-galerie-input]' : '[data-stu-geste="importer"] [data-atv-galerie-input]')}, ${JSON.stringify(liste)})`);
  await page.waitForSelector('[data-atv-ecran="tri"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(60);
  await shot('V2-tri');
  await page.waitForSelector('[data-atv-ecran="paquets"]', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  const lire = () => page.evaluate(() => {
    const nomDe = new Map((window.__atvPhotos || []).map((p) => [p.cle, p.source.name]));
    const cartes = [...document.querySelectorAll('[data-atv-paquet]')];
    return { ecran: document.querySelector('[data-atv-ecran]').getAttribute('data-atv-ecran'), revoir: Number(document.querySelector('[data-atv-ecran]').getAttribute('data-atv-revoir')),
      paquets: cartes.map((c) => ({ id: c.getAttribute('data-atv-paquet'), raison: c.getAttribute('data-atv-raison'), nb: Number(c.getAttribute('data-atv-nb')),
        noms: [...c.querySelectorAll('[data-atv-vig]')].map((v) => nomDe.get(v.getAttribute('data-atv-vig'))), intrus: [...c.querySelectorAll('[data-atv-intrus]')].map((v) => nomDe.get(v.getAttribute('data-atv-vig'))) })),
      creations: window.__creations.length, ecrans: window.__ecrans.slice() };
  });
  const v0 = await lire();
  await shot('V3-paquets');
  await controlesVisuels(page, nom, 'V3');
  const articleDe = (n) => (/^a(\d+)/.exec(n || '') || [])[1];
  dit(v0.ecran === 'paquets' && v0.paquets.length === 5, `${nom} V. 45 photos en vrac ⇒ 5 paquets (l'heure de prise + la ressemblance)`, v0.paquets.map((p) => p.raison + ':' + p.nb));
  dit(v0.creations === 0 && v0.ecrans.every((e) => e.endsWith(':0')), `${nom} V. AUCUNE fiche créée pendant le tri ni à l'écran des paquets`, v0.ecrans);
  const premierPret = v0.paquets.findIndex((p) => p.raison === 'pret');
  dit(v0.revoir >= 1 && v0.paquets.slice(0, v0.revoir).every((p) => p.raison !== 'pret') && (premierPret === -1 || premierPret >= v0.revoir), `${nom} V. les paquets « à revoir » en tête`, v0.paquets.map((p) => p.raison));
  const desaccord = v0.paquets.find((p) => p.raison === 'desaccord');
  dit(desaccord && desaccord.intrus.length === 1 && /intrus/.test(desaccord.intrus[0]), `${nom} V. la photo intruse est signalée dans son paquet (« à vérifier »)`, desaccord);
  // déplacer l'intrus vers le paquet de son article (le banc trouve lequel par le nom du fichier dessiné)
  if (desaccord && desaccord.intrus[0]) {
    const a = articleDe(desaccord.intrus[0]);
    const vers = v0.paquets.find((p) => p !== desaccord && p.noms.filter((n) => articleDe(n) === a).length >= 3);
    const cle = await page.evaluate((n) => (window.__atvPhotos.find((p) => p.source.name === n) || {}).cle, desaccord.intrus[0]);
    await toucher(page, tactile, `[data-atv-vig="${cle}"]`);
    await page.waitForSelector('[data-atv-deplacer]', { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(300);
    await shot('V8-deplacer');
    await controlesVisuels(page, nom, 'V8');
    if (vers) await toucher(page, tactile, `[data-atv-vers="${vers.id}"]`);
    await page.waitForTimeout(300);
  }
  const v1 = await lire();
  const purs = v1.paquets.every((p) => new Set(p.noms.map(articleDe)).size === 1 || p.nb > p.noms.length);
  dit(purs && !v1.paquets.some((p) => p.raison === 'desaccord'), `${nom} V. après « Déplacer » : chaque paquet = UN article`, v1.paquets.map((p) => p.raison + ':' + [...new Set(p.noms.map(articleDe))].join('+')));
  // fusionner les jumeaux (même paire photographiée deux fois), puis « C'est bon » sur ce qui reste à revoir
  const semblable = v1.paquets.find((p) => p.raison === 'semblable');
  dit(!!semblable, `${nom} V. la paire photographiée deux fois est dite « semblable » (proposée à fusionner)`, v1.paquets.map((p) => p.raison));
  if (semblable) await toucher(page, tactile, `[data-atv-fusionner="${semblable.id}"]`);
  await page.waitForTimeout(250);
  for (let k = 0; k < 6; k++) { const a = await page.$('[data-atv-accepter]'); if (!a) break; await toucher(page, tactile, '[data-atv-accepter]'); await page.waitForTimeout(150); }
  const v2 = await lire();
  dit(v2.paquets.length === 4 && v2.revoir === 0 && v2.creations === 0, `${nom} V. fusionnés : 4 articles, rien à revoir, toujours AUCUNE fiche`, { n: v2.paquets.length, revoir: v2.revoir, c: v2.creations });
  await shot('V3-corriges');
  await toucher(page, tactile, '[data-atv-valider]');
  await page.waitForSelector('[data-atv-ecran="creees"]', { timeout: 30000 }).catch(() => {});
  // (31 déc.) Les fiches arrivent une par une (une écriture chacune) : attendre les quatre, pas un délai — machine chargée, 400 ms n'en voyait que deux.
  await page.waitForFunction(() => document.querySelectorAll('[data-atv-creee]').length >= 4 && window.__creations.length >= 4, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(400);
  const cr = await page.evaluate(() => ({ c: window.__creations.slice(), lignes: [...document.querySelectorAll('[data-atv-creee]')].map((x) => x.getAttribute('data-atv-creee')) }));
  const attendus = v2.paquets.map((p) => p.nb);
  dit(cr.c.length === 4 && cr.c.map((x) => x.numero).join() === '231,232,233,234' && cr.c.every((x) => x.atelier === 'vrac') && cr.c.map((x) => x.n).sort().join() === attendus.slice().sort().join() && cr.lignes.join() === '231,232,233,234',
    `${nom} V. Valider ⇒ 4 fiches, une par paquet (ses photos), N° 231 → 234 qui se suivent`, cr);
  await shot('V4-creees');
  await controlesVisuels(page, nom, 'V4');
  // O · la fiche de la 1re, l'IA
  if (ia) await page.evaluate(() => { window.__iaReponse = { marque: { valeur: 'Asics', sur: true }, modele: { valeur: 'Gel 1130', sur: true }, taille: { valeur: '43', sur: false }, etat: { valeur: 'Très bon état', sur: true }, couleur: { valeur: 'Blanc', sur: true }, description: { valeur: '', sur: false } }; });
  await toucher(page, tactile, '[data-atv-remplir-premiere]');
  await page.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(600);
  if (largeur >= 1024 && ia) {
    const g = await page.evaluate(() => ({ guide: !!document.querySelector('[data-atv-ia-guide]'), ia: (document.querySelector('[data-atv-ia]') || { getAttribute: () => '' }).getAttribute('data-atv-ia'), image: (document.querySelector('[data-atv-ia]') || { getAttribute: () => '' }).getAttribute('data-atv-ia-image') }));
    await shot('O1-guide');
    dit(g.guide && g.ia === 'disponible' && g.image === '0', `${nom} O. ordinateur, IA de Chrome disponible (texte seul) : guidage la 1re fois ; lecture des photos NON supposée`, g);
    await toucher(page, tactile, '[data-atv-ia-plus-tard]'); await page.waitForTimeout(200);
    await page.fill('[data-atv-ia-texte]', 'asics gel 1130 blanche taille 43 très bon état');
    await toucher(page, tactile, '[data-atv-ia-remplir]');
    await page.waitForFunction(() => document.querySelector('#atv-marque') && document.querySelector('#atv-marque').value, null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(250);
    const o = await page.evaluate(() => ({ marque: document.querySelector('#atv-marque').value, taille: document.querySelector('#atv-taille').value, inc: [...document.querySelectorAll('[data-atv-incertain="1"]')].map((x) => x.getAttribute('data-atv-champ')), verifier: document.querySelectorAll('[data-atv-a-verifier]').length,
      gris: (() => { const e = document.querySelector('[data-atv-incertain="1"] input'); return e ? getComputedStyle(e).color : ''; })(), noir: getComputedStyle(document.querySelector('#atv-marque')).color, textes: (window.__iaTextes || []).length }));
    await shot('O2-remplie');
    dit(o.marque === 'Asics' && o.taille === '43' && o.inc.join() === 'taille' && o.verifier === 1 && o.gris !== o.noir && o.textes === 1, `${nom} O. « Remplir » : les champs posés, celui qui n'est pas sûr en gris « à vérifier »`, o);
    await controlesVisuels(page, nom, 'O2');
  } else {
    const t = await page.evaluate(() => ({ ia: document.querySelectorAll('[data-atv-ia], [data-atv-ia-guide], [data-atv-ia-remplir]').length, mot: /\bIA\b|Gemini|Nano|intelligence/i.test(document.querySelector('[data-atv]').innerText), demandes: (window.__iaTextes || []).length }));
    await shot('A7-fiche-vrac');
    dit(!t.ia && !t.mot && !t.demandes, `${nom} O. iPhone (l'API présente quand même) : AUCUNE trace d'IA`, t);
  }
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [
    () => passeArticle(nav, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }),
    () => passeVrac(nav, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark', ia: true }),
    () => passeArticle(nav, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' }),
    () => passeVrac(nav, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark', ia: true }),
    () => passeArticle(nav, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }),
    () => passeVrac(nav, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light', ia: true }),
  ];
  try {
    if (PROUVE) {
      let tout = true;
      const cibles = { 'cree-au-tri': [1], 'faux-progres': [0], 'appareil-multiple': [0], 'ia-iphone': [1], 'deplacer-rien': [1], 'flux-telephone': [0] };
      for (const mut of Object.keys(MUTATIONS).filter((k) => !process.env.MUTS || process.env.MUTS.split(',').includes(k))) {
        await construire(mut); rouges = 0; verts = 0;
        for (const i of cibles[mut]) { try { await passes[i](); } catch (e) { rouges++; } }
        console.log(rouges ? `  ✅ mutation « ${mut} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mut} » : rien n'a rougi`);
        if (!rouges) tout = false;
      }
      rouges = tout ? 0 : 1;
    } else {
      await construire(null);
      const seules = (process.env.PASSES || '').split(',').filter(Boolean).map(Number);
      for (const [i, p] of passes.entries()) if (!seules.length || seules.includes(i)) await p();
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
