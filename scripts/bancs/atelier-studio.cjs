// ═══════════════════════════════════════════════════════════
//  BANC — LE STUDIO PHOTO (11 déc. 2026, lot studio-photo-11dec)
//  Julien : « l'onglet où on prend les photos avec VRM : beaucoup mieux, plus qualitatif ; une vraie animation quand le
//  filigrane s'applique » ; puis : le studio ne fait QUE les photos ; « Enregistrer » pose le filigrane (animé) et range UN
//  dossier ; « Publier » part d'un dossier CHOISI ; « VRM numérote » ou « Je numérote » ; d'où vient le N° se VOIT.
//  Le VRAI atelier (src/atelier/Atelier.jsx + Studio.jsx), la VRAIE marque à clé (src/enAttente/photos.js), une base INVENTÉE,
//  la FAUSSE caméra de Chromium (--use-fake-device-for-media-stream : aucune vraie photo). Mesures (data-* et nombres) :
//   V  le viseur plein écran s'ouvre, caméra prête ; le déclencheur prend 3 vues (« 3/N ») ; reprendre une vue range
//      l'ancienne « En plus » ; « Terminer » ⇒ l'atelier, la caméra ARRÊTÉE (aucune piste vivante) ;
//   E  « Enregistrer » ⇒ la feuille : VRM numérote (aucun champ exigé) / Je numérote (N° déjà servi ⇒ refusé, dit) ; la note
//      est facultative ; aucune création avant SON « Enregistrer » ;
//   G  la gravure : une animation par VRAIE pose ; l'image montrée = l'image filigranée écrite au dossier, octet pour octet,
//      et sa marque se relit (l'identifiant du dossier) ; images arrêtées image par image (0 → 860 ms) ; mouvement réduit ⇒
//      fondu seul ; « Passer » finit tout de suite ;
//   D  le dossier : N°, filigrane n/n, le parcours (par VRM / par toi) ; chaque image affichée relue = SON dossier ;
//   P  « Publier » : la liste des dossiers enregistrés, le choix ouvre la fiche ;
//   +  cibles ≥ 44, aucun débordement, ni orange ni violet, aucune erreur de page.
//  `--prouve` : mutations (gravure sur une image RETOUCHÉE ; création avant Enregistrer ; caméra jamais arrêtée ; mouvement
//  réduit ignoré ; guide replacé en haut, petit) ⇒ le banc DOIT rougir. Captures : SHOTS (390 tactile et 1512, clair et sombre) — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8968;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-studio');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-studio-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'gravure-retouchee': ['src/atelier/Studio.jsx', '<img src={src} alt="" draggable="false" data-stu-grave-img=""/>', '<img src={src} alt="" draggable="false" data-stu-grave-img="" style={{ filter: \'brightness(1.08)\' }} ref={(el) => { if (el && el.src && !el.dataset.x) { el.dataset.x = 1; const c = document.createElement(\'canvas\'); const i = new Image(); i.onload = () => { c.width = i.width; c.height = i.height; const g = c.getContext(\'2d\'); g.filter = \'blur(1px)\'; g.drawImage(i, 0, 0); el.src = c.toDataURL(\'image/jpeg\', 0.7); }; i.src = el.src; } }}/>'],
  'cree-avant': ['src/atelier/Atelier.jsx', "const continuerPhotos = () => { setRaison(''); setRaisonEnr(''); setFeuilleEnr(true); };", "const continuerPhotos = () => { setRaison(''); setRaisonEnr(''); setFeuilleEnr(true); M.creerArticleEnAttente({ photos: [], marquer: false }); };"],
  // (12 déc., studio-qualite) l'arrêt passe par `arreterFlux` ; plus aucun guide : un guide remis DOIT rougir.
  'camera-vivante': ['src/atelier/Studio.jsx', 'const f = refFlux.current; refFlux.current = null; arreterFlux(f); if (refVideo.current) refVideo.current.srcObject = null; };', 'const f = refFlux.current; refFlux.current = null; void f; if (refVideo.current) refVideo.current.srcObject = null; };'],
  'guide-remis': ['src/atelier/Studio.jsx', '<div className="stu-cadre" data-stu-cadre="" data-stu-cadre-mode={mode}>', '<div className="stu-cadre" data-stu-cadre="" data-stu-cadre-mode={mode}><svg className="pg-cadre" data-pg-cadre="semelle"><path d="M0 0"/></svg>'],
  'reduit-ignore': ['src/atelier/Studio.jsx', 'export function Gravure({ poses, total, numero, fini, onFini, attente = \'\' }) {\n  const reduit = mouvementReduit();', 'export function Gravure({ poses, total, numero, fini, onFini, attente = \'\' }) {\n  const reduit = false;'],
};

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
    b.onLoad({ filter: /src[\\/]atelier[\\/](Atelier|Studio)\.jsx$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation) { const [f, de, vers] = MUTATIONS[mutation]; if (a.path.endsWith(f.split('/').pop())) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); } }
      return { contents: s, loader: 'jsx' };
    });
    b.onLoad({ filter: /src[\\/]atelier[\\/]atelier-vente\.css$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation && MUTATIONS[mutation][0].endsWith('.css')) { const [, de, vers] = MUTATIONS[mutation]; if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); }
      return { contents: s, loader: 'css' };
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

// Cibles ≥ 44 dans une boîte ; aucune teinte orange / violette (racine §3, src/CLAUDE.md).
const CIBLES = (sel) => { const out = []; for (const box of document.querySelectorAll(sel)) for (const el of box.querySelectorAll('button, [role="button"], [role="radio"], label.stu-rond, label.stu-pilule')) {
  const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
  if (b.width < 43.5 || b.height < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || el.className || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = [];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320); };
  for (const el of document.querySelectorAll('[data-atv] *, [data-stu-viseur] *, [data-stu-enregistrer] *')) { if (el.tagName === 'IMG' || el.tagName === 'VIDEO') continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
// Chaque commande du viseur est ENTIÈRE dans l'écran (la bande des vues défile : elle seule peut sortir).
const DEDANS = (sel) => { const out = []; for (const el of document.querySelectorAll(sel + ' button, ' + sel + ' label')) { if (el.closest('.stu-vues')) continue;
  const b = el.getBoundingClientRect(); if (b.width <= 1) continue; if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20), l: Math.round(b.left), r: Math.round(b.right), w: innerWidth }); }
  return out; };
async function visuels(page, nom, quoi, sel) {
  const de = await page.evaluate(DEDANS, sel); dit(!de.length, `${nom} ${quoi} : chaque commande entière dans l'écran`, de);
  const c = await page.evaluate(CIBLES, sel); dit(!c.length, `${nom} ${quoi} : cibles ≥ 44`, c);
  const d = await page.evaluate(DEBORD); dit(d <= 0, `${nom} ${quoi} : aucun débordement`, d);
  const t = await page.evaluate(TEINTES); dit(!t.length, `${nom} ${quoi} : ni orange ni violet`, t);
}

async function passe(nav, { largeur, hauteur, tactile, theme, moi = false, reduit = false, images = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: reduit ? 'reduce' : 'no-preference', permissions: ['camera'] });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.clock.install(); await page.clock.resume();
  const nom = `S${largeur}-${theme}${reduit ? '-reduit' : ''}${moi ? '-moi' : ''}`;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${nom}-${n}.png`) }); };
  // (12 déc. soir, studio-qualite — Julien sur son iPhone : « Toujours le même pb de merde », la pastille ROUGE du direct) la caméra en
  // direct à l'ORDINATEUR seulement ; sur un écran TACTILE, l'appareil photo DU TÉLÉPHONE (`<input capture>`), getUserMedia jamais
  // appelé (src/atelier/camera.js). Le banc juge les deux : un viseur en direct revenu sur le tactile ROUGIT ici (V-natif).
  await page.goto(`http://127.0.0.1:${PORT}/?camera=1&theme=${theme}`);
  await page.waitForSelector('[data-banc-ouvrir]');
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  if (tactile) {
    // V (tactile) — l'appareil photo du téléphone : aucun flux, le déclencheur est un champ `capture`, chaque photo s'ajoute.
    let natifVu = true; try { await page.waitForSelector('[data-stu-viseur][data-stu-mode="natif"]', { timeout: 15000 }); } catch (_) { natifVu = false; }
    const etatN = await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); const inp = document.querySelector('[data-stu-viseur] [data-stu-natif-input]');
      return { etat: v ? v.getAttribute('data-etat') : 'absent', mode: v ? v.getAttribute('data-stu-mode') : '', capture: inp ? inp.getAttribute('capture') : null, flux: (window.__flux || []).length, video: !!document.querySelector('[data-stu-viseur] video') }; });
    dit(natifVu && etatN.etat === 'natif' && etatN.capture === 'environment' && etatN.flux === 0 && !etatN.video,
      `${nom} V-natif tactile : l'appareil photo du téléphone (capture="environment"), aucun flux en direct, aucun viseur vidéo`, etatN);
    if (!natifVu) { await shot('00-natif-ko'); await ctx.close(); return; }
    await shot('01-natif');
    const img = path.join(__dirname, '..', '..', 'public', 'icon-512.png');
    for (let i = 1; i <= 3; i++) {
      await page.setInputFiles('[data-stu-viseur] [data-stu-natif-input]', img);
      await page.waitForFunction((n) => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === String(n), i, { timeout: 8000 });
    }
    const compte = await page.evaluate(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises'));
    dit(compte === '3', `${nom} V trois photos du téléphone ⇒ 3 photos`, compte);
    await page.waitForTimeout(450);
    await shot('02-natif-3');
    await visuels(page, nom, 'viseur', '[data-stu-viseur]');
    // Une 4e photo s'ajoute (aucune photo jetée), comme au direct.
    await page.setInputFiles('[data-stu-viseur] [data-stu-natif-input]', img);
    let quatreN = true; try { await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '4', null, { timeout: 8000 }); } catch (_) { quatreN = false; }
    dit(quatreN, `${nom} V une 4e photo s'ajoute (aucune photo jetée)`);
    await toucher(page, tactile, '[data-stu-terminer]');
    await page.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 8000 });
    const fluxN = await page.evaluate(() => (window.__flux || []).length);
    dit(fluxN === 0, `${nom} V « Terminer » : aucun flux n'a jamais été ouvert`, fluxN);
  } else {
    // V — le viseur.
    let pret = true; try { await page.waitForSelector('[data-stu-viseur][data-etat="pret"]', { timeout: 15000 }); } catch (_) { pret = false; }
    dit(pret, `${nom} V le viseur plein écran s'ouvre, caméra prête`, await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); return v ? v.getAttribute('data-etat') : 'absent'; }));
    if (!pret) { await shot('00-viseur-ko'); await ctx.close(); return; }
    await page.waitForTimeout(300);
    // (12 déc., studio-qualite — Julien : « arrête de supposer des chaussures ») AUCUN guide de vue dans le cadre, ni bande de vues.
    const guide = await page.evaluate(() => ({ pg: document.querySelectorAll('[data-stu-viseur] [data-pg-cadre], [data-stu-viseur] .pg-cadre').length, cases: document.querySelectorAll('[data-stu-case], [data-stu-vue]').length }));
    dit(guide.pg === 0 && guide.cases === 0, `${nom} V aucun guide de vue dans le cadre, aucune vue imposée`, guide);
    await shot('01-viseur');
    for (let i = 1; i <= 3; i++) {
      await toucher(page, tactile, '[data-stu-declencheur]');
      await page.waitForFunction((n) => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === String(n), i, { timeout: 8000 });
      await page.waitForTimeout(80);
    }
    const compte = await page.evaluate(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises'));
    dit(compte === '3', `${nom} V trois prises ⇒ 3 photos`, compte);
    await page.waitForTimeout(450);
    await shot('02-viseur-3');
    await visuels(page, nom, 'viseur', '[data-stu-viseur]');
    // Reprendre la 1re vue : l'ancienne passe « En plus ».
    await toucher(page, tactile, '[data-stu-declencheur]');
    let quatre = true; try { await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '4', null, { timeout: 8000 }); } catch (_) { quatre = false; }
    dit(quatre, `${nom} V une 4e prise s'ajoute (aucune photo jetée)`);
    await toucher(page, tactile, '[data-stu-terminer]');
    await page.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 8000 });
    const vivantes = await page.evaluate(() => ({ flux: window.__flux.length, vivantes: window.__flux.reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0) }));
    dit(vivantes.flux >= 1 && vivantes.vivantes === 0, `${nom} V « Terminer » : la caméra est ARRÊTÉE (aucune piste vivante sur ${vivantes.flux} flux)`, vivantes);
  }
  await page.waitForSelector('[data-stu-enregistrer-bouton]', { timeout: 15000 });
  await page.waitForFunction(() => { const b = document.querySelector('[data-stu-enregistrer-bouton]'); return b && !b.disabled; }, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  await shot('03-photos');
  await visuels(page, nom, 'photos', '[data-atv]');
  dit(await page.evaluate(() => window.__creations.length === 0), `${nom} E rien n'est créé avant « Enregistrer »`, await page.evaluate(() => window.__creations));
  // E — la feuille.
  await toucher(page, tactile, '[data-stu-enregistrer-bouton]');
  await page.waitForSelector('[data-stu-enregistrer]');
  await page.waitForTimeout(350);
  const exige = await page.evaluate(() => ({ go: !document.querySelector('[data-stu-go]').disabled, mode: document.querySelector('[data-stu-mode]').getAttribute('data-stu-mode'), creees: window.__creations.length }));
  dit(exige.go && exige.mode === 'vrm' && exige.creees === 0, `${nom} E VRM numérote : « Enregistrer » prêt sans aucun champ ; rien créé à l'ouverture de la feuille`, exige);
  await shot('04-feuille-vrm');
  await visuels(page, nom, 'feuille', '[data-stu-enregistrer]');
  if (moi) {
    await toucher(page, tactile, '[data-stu-mode-moi]');
    await page.fill('[data-stu-numero]', '229');
    await toucher(page, tactile, '[data-stu-go]');
    await page.waitForSelector('[data-stu-raison]', { timeout: 15000 });
    const refus = await page.evaluate(() => ({ creees: window.__creations.filter((c) => c.numero).length, raison: !!document.querySelector('[data-stu-raison]') }));
    const refus2 = await page.evaluate(() => ({ mode: document.querySelector('[data-stu-mode]').getAttribute('data-stu-mode'), num: (document.querySelector('[data-stu-numero]') || {}).value }));
    dit(refus.creees === 0 && refus.raison && refus2.mode === 'moi' && refus2.num === '229', `${nom} E « Je numérote » : un N° déjà servi (229) est refusé et dit ; rien créé ; SON choix et SON N° restent à corriger`, { ...refus, ...refus2 });
    await page.fill('[data-stu-numero]', '512');
    dit(!(await page.$('[data-stu-raison]')), `${nom} E un autre N° tapé ⇒ la raison du refus s'efface`);
    await page.fill('[data-stu-note]', 'Semelle un peu jaunie');
    await page.waitForTimeout(250);
    await shot('05-feuille-moi');
  }
  // G — la gravure, image par image : la 1re pose seule (les suivantes retenues), les animations arrêtées à t.
  await page.evaluate(() => { window.__lachers = []; window.__tenirMarque = () => new Promise((r) => window.__lachers.push(r)); });
  await toucher(page, tactile, '[data-stu-go]');
  await page.waitForFunction(() => window.__lachers.length === 1, null, { timeout: 15000 });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1500));
  await page.evaluate(() => window.__lachers.shift()());
  await page.waitForSelector('[data-stu-grave="joue"]', { timeout: 15000 });
  const anims = await page.evaluate(() => document.querySelector('[data-stu-grave="joue"]').getAnimations({ subtree: true }).map((a) => ({ nom: a.animationName || '', d: a.effect && a.effect.getComputedTiming().endTime })));
  const fin = Math.max(0, ...anims.map((a) => Number(a.d) || 0));
  if (reduit) dit(fin > 0 && fin <= 300 && !anims.some((a) => /balaye|estampe/.test(a.nom)), `${nom} G mouvement réduit : un fondu seul (≤ 300 ms, ni balayage ni estampage)`, anims);
  else dit(fin >= 600 && fin <= 900 && ['balaye', 'estampe', 'scintille', 'eclat'].every((k) => anims.some((a) => a.nom.includes(k))), `${nom} G la gravure : balayage, code qui scintille, N° gravé (ressort), éclat — 600–900 ms (${fin} ms)`, anims);
  // À la fin de l'animation, aucun calque ne reste sur la photo : on voit l'image filigranée telle quelle (et la plaque du N°).
  const finCalques = await page.evaluate((fin) => { const g = document.querySelector('[data-stu-grave="joue"]'); const an = g.getAnimations({ subtree: true }); for (const a of an) { a.pause(); a.currentTime = fin; }
    const o = {}; for (const k of ['code', 'lumiere', 'eclat']) { const e = g.querySelector('.stu-grave-' + k); o[k] = e ? Number(getComputedStyle(e).opacity) : 0; }
    o.img = getComputedStyle(g.querySelector('[data-stu-grave-img]')).filter; for (const a of an) a.play(); return o; }, fin);
  dit(finCalques.code === 0 && finCalques.lumiere === 0 && finCalques.eclat === 0 && finCalques.img === 'none', `${nom} G à la fin, aucun calque sur la photo (elle reste le fichier filigrané)`, finCalques);
  // Le rythme : mouvement réduit ⇒ la photo suivante après le fondu (~220 ms) ; sinon après la gravure entière (860 ms).
  await page.clock.runFor(300);
  const apres300 = await page.evaluate(() => document.querySelector('[data-stu-gravure]').getAttribute('data-stu-gravure'));
  dit(reduit ? /^1\//.test(apres300) : /^0\//.test(apres300), `${nom} G le rythme : ${reduit ? 'fondu ⇒ vue après 220 ms' : 'la gravure se voit en entier (rien avant 860 ms)'}`, apres300);
  if (images && !PROUVE) {
    for (const t of [0, 120, 220, 320, 420, 520, 620, 720, 800, 860]) {
      await page.evaluate((t) => { for (const a of document.querySelector('[data-stu-grave="joue"]').getAnimations({ subtree: true })) { a.pause(); a.currentTime = t; } }, t);
      await page.locator('.stu-grave-scene').screenshot({ path: path.join(SHOTS, `${nom}-06-gravure-${String(t).padStart(3, '0')}ms.png`) });
    }
    await page.evaluate(() => { for (const a of document.querySelector('[data-stu-grave="joue"]').getAnimations({ subtree: true })) a.play(); });
  }
  // L'image montrée PENDANT l'animation = la photo filigranée produite (octet pour octet) ; sa marque se relit.
  const pendant = await page.evaluate(async () => { const src = document.querySelector('[data-stu-grave-img]').getAttribute('src'); const r = await window.__lireMarqueSrc(src); return { src: src.slice(0, 64), long: src.length, id: r && r.etat === 'lu' ? r.id : null, img: src }; });
  await page.clock.resume();
  await page.evaluate(() => { window.__tenirMarque = null; for (const r of window.__lachers.splice(0)) r(); });
  await page.waitForSelector('[data-stu-dossier-enregistre]', { timeout: 30000 });
  const apres = await page.evaluate(() => ({ finales: window.__finales, cree: window.__creations[window.__creations.length - 1], fiche: Object.values(window.__store.vrm_fiches_neuves).find((f) => f.numero === window.__creations[window.__creations.length - 1].numero) }));
  dit(pendant.img === apres.finales[0] && pendant.id === apres.fiche.marqueId, `${nom} G l'image de la gravure = la photo filigranée écrite au dossier (octet pour octet), sa marque relue = SON dossier (${pendant.id})`, { pendant: pendant.src, id: pendant.id, attendu: apres.fiche && apres.fiche.marqueId, egal: pendant.img === apres.finales[0] });
  // D — le dossier.
  await page.waitForTimeout(400);
  const dossier = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('[data-stu-finale]')].map((i) => i.getAttribute('src'));
    const lus = []; for (const s of imgs) { const r = await window.__lireMarqueSrc(s); lus.push(r && r.etat === 'lu' ? r.id : null); }
    const par = document.querySelector('[data-stu-parcours]'); return { n: imgs.length, egales: imgs.every((s, i) => s === window.__finales[i]), lus, par: par ? par.getAttribute('data-stu-parcours') : '', faits: document.querySelectorAll('[data-stu-etape].is-fait').length };
  });
  const attenduNum = moi ? '512' : '231';
  dit(apres.cree.numero === attenduNum && apres.fiche.numeroPar === (moi ? 'moi' : 'vrm') && (!moi || apres.cree.note === 'Semelle un peu jaunie'), `${nom} D le N° : ${moi ? 'le sien (512)' : 'par VRM, le plus haut + 1 (231)'} ; note ${moi ? 'gardée' : 'facultative'}`, apres.cree);
  dit(dossier.n === 4 && dossier.egales && dossier.lus.every((x) => x === apres.fiche.marqueId) && dossier.par === (moi ? 'moi' : 'vrm') && dossier.faits === 2,
    `${nom} D le dossier : 4 photos, chacune = l'image écrite, chacune relue = SON dossier ; parcours « par ${moi ? 'toi' : 'VRM'} », N° et filigrane faits`, dossier);
  await shot('07-dossier');
  await visuels(page, nom, 'dossier', '[data-atv]');
  // P — Publier : choisir un dossier.
  await page.evaluate(() => window.__ouvrir({ publier: true }));
  await page.waitForSelector('[data-stu-dossiers]', { timeout: 10000 });
  await page.waitForTimeout(300);
  const nd = await page.evaluate(() => document.querySelector('[data-stu-dossiers]').getAttribute('data-stu-dossiers'));
  dit(nd === '2' && await page.$(`[data-stu-dossier="${attenduNum}"]`) && await page.$('[data-stu-autre-site]'), `${nom} P Publier : les 2 dossiers enregistrés, et « Une annonce déjà en ligne »`, nd);
  await shot('08-publier');
  await visuels(page, nom, 'publier', '[data-atv]');
  await toucher(page, tactile, `[data-stu-dossier="${attenduNum}"]`);
  let fiche = true; try { await page.waitForSelector('[data-atv-ecran="fiche"], [data-atv-etape="fiche"]', { timeout: 15000 }); } catch (_) { fiche = false; }
  dit(fiche, `${nom} P le dossier choisi ouvre la fiche (c'est là seulement qu'il la remplit)`, await page.evaluate(() => { const e = document.querySelector('[data-atv-ecran]'); return e && e.getAttribute('data-atv-ecran'); }));
  await page.waitForTimeout(300);
  await shot('09-fiche');
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const serveur = await servir();
  const passes = PROUVE ? [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light', moi: true }] : [
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light', moi: true, images: true },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'dark', images: true },
    { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' },
    { largeur: 1512, hauteur: 945, tactile: false, theme: 'dark', moi: true },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light', reduit: true },
  ];
  try {
    if (!PROUVE) {
      await construire('');
      for (const p of passes) { console.log(`— ${p.largeur} ${p.theme}${p.reduit ? ' mouvement réduit' : ''}${p.moi ? ' · je numérote' : ''}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} ${p.theme} : ${String(e.message || e).slice(0, 200)}`); } }
      console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
    } else {
      let attrapees = 0;
      for (const m of Object.keys(MUTATIONS)) {
        rouges = 0; verts = 0;
        await construire(m);
        const p = m === 'reduit-ignore' ? { ...passes[0], reduit: true } : passes[0];
        try { await passe(nav, p); } catch (e) { rouges++; }
        console.log((rouges ? '  ✅ rougit : ' : '  ❌ NE rougit PAS : ') + m + ` (${rouges})`); if (rouges) attrapees++;
      }
      rouges = attrapees === Object.keys(MUTATIONS).length ? 0 : 1;
      console.log(rouges ? '❌ --prouve : une mutation passe' : '✅ --prouve : chaque mutation rougit');
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  process.exit(rouges ? 1 : 0);
})();
