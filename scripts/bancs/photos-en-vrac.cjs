// ═══════════════════════════════════════════════════════════
//  BANC — « PHOTOS EN VRAC » (23 déc., photos-en-vrac ; docs/passation/2026-12-23-photos-en-vrac.md)
//  Julien : « 100 photos… ça divise le lot en 10… ça reconnaît quelle photo va avec quel article, et après ça publie tout » ;
//  « une vraie animation d'analyse pour regarder ». Page construite par esbuild (outils/serie/banc.jsx : le VRAI Serie.jsx, le
//  VRAI Vrac.jsx, le vrai worker de lecture). Photos INVENTÉES (scripts/_vrac-jeu.cjs, des chaussures dessinées) encodées en
//  JPEG dans la page, avec une heure de prise de vue EXIF posée par le banc. Aucune donnée réelle, aucune écriture en base.
//  Mesures (data-* et nombres) :
//   I. l'import (le « + ») part droit dans l'analyse ; le compteur avance photo par photo ; la photo lue est balayée ;
//   H. une lecture TENUE (le début du fichier n'arrive pas) BLOQUE l'avancée : compteur figé, la photo tenue balayée et pas « lue » ;
//   G. les groupes proposés (jeu à intercalaires : chaque article retrouvé exactement) ; jeu à pièges : un groupe « à vérifier » ;
//   D. un groupe douteux BLOQUE « Valider » ; son toucher « C'est bon » le lève ;
//   M. déplacer une photo d'un article à l'autre : 2 touchers ; fusionner : 1 toucher ;
//   J. l'IA (simulée) : une requête TENUE bloque l'avancée ; son verdict sûr tranche la frontière ;
//   R. reprise : fermer pendant l'analyse ⇒ « Reprendre » repart sans relire ; fermer à la grille ⇒ prix gardés ;
//   P. prix dans la grille, « Tout publier » : un N° par article, la file de publication ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet ni rouge, aucune clé crue, UN bouton plein, mouvement réduit.
//  390 tactile et 1512, clair et sombre. `--prouve` : mutations ⇒ le banc DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 8987;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-photos-en-vrac');
const DOSSIER = path.join(os.tmpdir(), 'banc-photos-en-vrac-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'doute-ignore': ['src/serie/vrac/regrouper.js', [["const d = douteux(groupes).length; if (d) return { ok: false, raison: 'douteux', n: d };", '']]],
  'anime-avant-calcul': ['src/serie/vrac/Vrac.jsx', [["setIci(i); changer(i, { etat: 'lecture' });", "setIci(i); changer(i, { etat: 'lu' });"]]],
  'compte-la-lecture': ['src/serie/vrac/Vrac.jsx', [["const lus = items.filter((x) => x.etat === 'lu' || x.etat === 'erreur').length;", "const lus = items.filter((x) => x.etat === 'lu' || x.etat === 'erreur' || x.etat === 'lecture').length;"]]],
  'deplacer-casse': ['src/serie/vrac/regrouper.js', [['  if (de.cle === versCle) return groupes;', '  return groupes;']]],
  'brouillon-oublie': ['src/serie/vrac/brouillon.js', [["export const garderEtat = (e) => tx('etat', 'readwrite', (s) => s.put({ ...e, v: 1, at: Date.now() }, 'courant'));", 'export const garderEtat = async () => true;']]],
  'ia-sans-tenue': ['src/serie/vrac/Vrac.jsx', [['let v = null; try { v = await juge.trancher([blob(j - 2), blob(j - 1)], blob(j)); } catch (_) { v = null; }', 'let v = null; try { juge.trancher([blob(j - 2), blob(j - 1)], blob(j)); } catch (_) { v = null; }']]],
  'intercalaire-ignore': ['src/serie/vrac/regrouper.js', [["const intercalaires = on('separateur') ? ordre1.filter((i) => photos[i].emp && photos[i].emp.uni) : [];", 'const intercalaires = [];']]],
  'prix-grille-ignore': ['src/serie/Serie.jsx', [['return { ...o, champs: { ...o.champs, prix: v }, marques: m };', 'return o;']]],
  'derniere-photo-oubliee': ['src/serie/vrac/Vrac.jsx', [['const changer = (i, patch) => { const n = refItems.current.map((x, k) => (k === i ? { ...x, ...patch } : x)); refItems.current = n; setItems(n); };', 'const changer = (i, patch) => setItems((l) => { const n = l.map((x, k) => (k === i ? { ...x, ...patch } : x)); refItems.current = n; return n; });']]],
  'groupes-sans-valider': ['src/serie/Serie.jsx', [["else if (vue === 'vrac') pied = piedVrac;", "else if (vue === 'vrac') pied = null;"]]],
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

// ── Le jeu : les dessins de scripts/_vrac-jeu.cjs (360×480), encodés en JPEG DANS la page, l'EXIF posé ici ──
let SEG = null;
const exifTxt = (ms) => { const d = new Date(ms); const p = (x) => String(x).padStart(2, '0'); return `${d.getUTCFullYear()}:${p(d.getUTCMonth() + 1)}:${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`; };
async function fichiersDuJeu(page, opts) {
  const L = lot({ W: 180, H: 240, ...opts });
  const out = [];
  for (let k = 0; k < L.photos.length; k += 10) {
    const part = L.photos.slice(k, k + 10).map((p) => ({ w: p.w, h: p.h, b64: Buffer.from(p.rgba.buffer).toString('base64') }));
    const jpgs = await page.evaluate((l) => l.map((p) => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const b = Uint8ClampedArray.from(atob(p.b64), (x) => x.charCodeAt(0)); c.getContext('2d').putImageData(new ImageData(b, p.w, p.h), 0, 0); return c.toDataURL('image/jpeg', 0.88).split(',')[1]; }), part);
    for (let j = 0; j < jpgs.length; j++) {
      const p = L.photos[k + j]; let buf = Buffer.from(jpgs[j], 'base64');
      if (p.t != null) buf = Buffer.concat([buf.subarray(0, 2), Buffer.from(SEG(exifTxt(p.t))), buf.subarray(2)]);
      out.push({ nom: `IMG_${String(1000 + k + j)}.jpg`, b64: buf.toString('base64'), lastModified: 1766500000000 });   // la date du fichier : la même pour toutes (copiées d'un coup)
    }
  }
  return { fichiers: out, verite: L.verite, nArticles: L.verite.length };
}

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
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(se|na|vr)\.[a-zA-Z][\w.-]*/g) || []))].slice(0, 6);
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

async function parcours(browser, { nom, largeur, tactile, sombre, calme }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light', reducedMotion: calme ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const url = (q) => `http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=60&masque=forme${sombre ? '&theme=dark' : ''}${q || ''}`;
  try {
    // ── I/H. L'import part droit dans l'analyse ; une lecture tenue bloque ──
    await page.goto(url()); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await page.reload(); await page.waitForSelector('[data-se]');
    const J = await fichiersDuJeu(page, { seed: 3, n: 6, intercalaires: true });
    await page.evaluate(() => { window.__tenirLecture = false; });
    const tImport = Date.now();
    await page.evaluate((l) => window.__monterFichiers(l), J.fichiers);
    await page.waitForSelector('[data-vrac="lecture"]', { timeout: 20000 });
    dit(true, `${nom} I : les photos du « + » partent droit dans l'analyse (${J.fichiers.length} photos)`);
    await att(page, () => { const c = document.querySelector('[data-vrac-compteur]'); return c && Number(c.getAttribute('data-vrac-compteur').split('/')[0]) >= 6; }, null, 30000);
    // H. La lecture TENUE
    await page.evaluate(() => { window.__tenirLecture = true; });
    await att(page, () => window.__lectureTenue === true, null, 10000);
    await page.waitForTimeout(150);
    const c1 = await compteur(page);
    await page.waitForTimeout(1200);
    const c2 = await compteur(page);
    const tenu = await page.evaluate(() => { const lu = document.querySelector('[data-vrac-lu="1"]'); const nLu = document.querySelectorAll('[data-vrac-etat="lu"],[data-vrac-etat="erreur"]').length;
      return { lu: lu ? lu.getAttribute('data-vrac-etat') : null, balai: !!(lu && lu.querySelector('.vr-balai')), nLu, compteur: document.querySelector('[data-vrac-compteur]').getAttribute('data-vrac-compteur') }; });
    dit(c1 === c2 && c1 !== '', `${nom} H : lecture tenue ⇒ le compteur ne bouge pas (${c1} puis ${c2})`, { c1, c2 });
    dit(tenu.lu === 'lecture' && tenu.balai, `${nom} H : la photo tenue est balayée et PAS « lue »`, tenu);
    dit(Number(tenu.compteur.split('/')[0]) === tenu.nLu, `${nom} H : le compteur = les photos VRAIMENT lues`, tenu);
    await capture(page, `${nom}-1-analyse-en-cours.png`);
    await visuels(page, nom, 'analyse');
    // Pause / reprise
    await toucher(page, tactile, '[data-vrac-pause-btn="0"]');
    dit(await page.getAttribute('[data-vrac]', 'data-vrac-pause') === '1', `${nom} I : « Pause » met l'analyse en pause`);
    await page.evaluate(() => { window.__tenirLecture = false; });
    await page.waitForTimeout(600);
    const cp1 = await compteur(page); await page.waitForTimeout(700); const cp2 = await compteur(page);
    dit(Number(cp2.split('/')[0]) - Number(cp1.split('/')[0]) <= 0, `${nom} I : en pause, plus rien n'avance (${cp1} ⇒ ${cp2})`);
    await toucher(page, tactile, '[data-vrac-pause-btn="1"]');
    // ── G. Les groupes proposés (intercalaires : exacts) ──
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 300000, state: 'attached' });
    if (!PROUVE) console.log(`     (analyse de ${J.fichiers.length} photos : ${Math.round((Date.now() - tImport) / 100) / 10} s avec ~3 s de tenue et de pause, navigateur logiciel du banc)`);
    await page.waitForTimeout(500);
    const gs = await groupesVus(page);
    const vrais = new Set(J.verite.map((l) => cle(l)));
    const exacts = gs.filter((g) => vrais.has(cle(g.photos))).length;
    dit(gs.length === J.nArticles && exacts === J.nArticles, `${nom} G : intercalaires ⇒ ${exacts}/${J.nArticles} articles retrouvés exactement`, { n: gs.length, exacts, gs: gs.map((g) => g.photos.join(',')), verite: J.verite.map((l) => l.join(',')), etats: await page.evaluate(() => [...document.querySelectorAll('[data-vrac-photo]')].filter((x) => x.getAttribute('data-vrac-etat') !== 'lu').map((x) => x.getAttribute('data-vrac-photo') + ':' + x.getAttribute('data-vrac-etat'))) });
    dit(Number(await page.getAttribute('[data-vrac-pellicule]', 'data-vrac-pellicule').catch(() => '0')) === J.fichiers.length - J.verite.flat().length, `${nom} G : les intercalaires sont mis de côté (jamais publiés)`);
    await capture(page, `${nom}-2-groupes.png`, { animations: 'disabled' });
    await visuels(page, nom, 'groupes');
    // ── M. Déplacer une photo (2 touchers), la remettre ; fusionner (1 toucher), puis revenir par « couper » ──
    const p0 = gs[0].photos[gs[0].photos.length - 1];
    await toucher(page, tactile, `[data-vrac-choisir="${p0}"]`);
    await page.waitForSelector('[data-vrac-ici="1"]');
    await capture(page, `${nom}-3-deplacer.png`, { animations: 'disabled' });
    await toucher(page, tactile, '[data-vrac-ici="1"]');
    const gm = await groupesVus(page);
    dit(gm[0].n === gs[0].n - 1 && gm[1].n === gs[1].n + 1 && gm[1].photos.includes(p0), `${nom} M : déplacer une photo en 2 touchers`, { avant: [gs[0].n, gs[1].n], apres: [gm[0].n, gm[1].n] });
    await toucher(page, tactile, `[data-vrac-choisir="${p0}"]`); await toucher(page, tactile, '[data-vrac-ici="0"]');
    const gr = await groupesVus(page);
    dit(gr[0].photos.includes(p0) && gr.length === gs.length, `${nom} M : et la remettre`);
    const sousLeDoigt = async (q) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return 'absent'; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { ok: !!h && (h === e || e.contains(h)), dessus: h ? (h.className || h.tagName) + '' : null, actions: !!document.querySelector('[data-vrac-actions]'), b: [Math.round(b.top), Math.round(b.height)] }; }, q);
    const avantFusion = await sousLeDoigt('[data-vrac-fusion="1"]');
    // (machine du banc très chargée : un appui tenu trop longtemps devient un appui long, sans clic — un second essai, dit)
    await toucher(page, tactile, '[data-vrac-fusion="1"]');
    if (!(await att(page, (n) => document.querySelectorAll('[data-vrac-groupe]').length === n, gs.length - 1, 3000).then(() => true, () => false))) { console.log('     (fusion : second appui)'); await toucher(page, tactile, '[data-vrac-fusion="1"]'); }
    await page.waitForTimeout(300);
    const gf = await groupesVus(page);
    dit(gf.length === gs.length - 1 && gf[0].n === gs[0].n + gs[1].n, `${nom} M : fusionner en 1 toucher`, { n: gf.map((g) => g.n), avantFusion });
    const premiere2 = gs[1].photos[0];
    await toucher(page, tactile, `[data-vrac-choisir="${premiere2}"]`); await toucher(page, tactile, `[data-vrac-couper="${premiere2}"]`);
    const gc = await groupesVus(page);
    dit(gc.length === gs.length && gc[1].n === gs[1].n, `${nom} M : « Nouvel article dès ici » la recoupe`, gc.map((g) => g.n));
    dit(await page.getAttribute('[data-vrac-valider]', 'data-vrac-valider-ok') === '1', `${nom} D : rien de douteux ⇒ « Valider » permis`);
    // ── R1. Fermer à la validation, reprendre ⇒ les mêmes groupes ──
    await page.waitForTimeout(500);   // (l'écriture du brouillon dans IndexedDB : quelques ms ; fermer DANS ces ms perd le dernier geste)
    await page.reload(); await page.waitForSelector('[data-se-reprendre]', { timeout: 15000 });
    dit(true, `${nom} R : rouvert ⇒ « Reprendre ma série »`);
    await toucher(page, tactile, '[data-se-reprendre]');
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 15000, state: 'attached' });
    const grp = await groupesVus(page);
    dit(grp.length === gc.length && grp.every((g, i) => cle(g.photos) === cle(gc[i].photos)), `${nom} R : les mêmes ${gc.length} articles, ses gestes compris`);
    // ── P. Valider ⇒ la grille ; les prix dans la grille ; publier ──
    await toucher(page, tactile, '[data-vrac-valider]');
    await page.waitForSelector('[data-se-vue="grille"]', { timeout: 15000 });
    await page.waitForSelector('[data-se-prog-fini="1"]', { state: 'attached', timeout: 120000 });
    await att(page, () => ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), null, 60000);
    const nArt = await page.evaluate(() => document.querySelectorAll('[data-se-art]').length);
    dit(nArt === J.nArticles, `${nom} P : ${J.nArticles} articles dans la grille (le parcours de chaque article)`, nArt);
    for (let i = 0; i < nArt; i++) { const s = `[data-se-prix-grille="${i}"]`; await page.locator(s).scrollIntoViewIfNeeded(); await page.fill(s, String(40 + i * 5)); }
    await page.waitForTimeout(600);
    const prixPoses = await page.evaluate(() => [...document.querySelectorAll('[data-se-prix-grille]')].map((x) => x.value));
    dit(prixPoses.every((v, i) => v === String(40 + i * 5)), `${nom} P : un prix par article, saisi dans la grille`, prixPoses);
    await capture(page, `${nom}-4-grille-prix.png`, { animations: 'disabled' });
    await visuels(page, nom, 'grille');
    // R2. Fermer à la grille ⇒ les prix reviennent
    await page.reload(); await page.waitForSelector('[data-se-reprendre]', { timeout: 15000 });
    await toucher(page, tactile, '[data-se-reprendre]');
    await page.waitForSelector('[data-se-prog-fini="1"]', { state: 'attached', timeout: 120000 });
    await att(page, () => ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), null, 60000);
    const prixRepris = await page.evaluate(() => [...document.querySelectorAll('[data-se-prix-grille]')].map((x) => x.value));
    dit(prixRepris.length === nArt && prixRepris.every((v, i) => v === String(40 + i * 5)), `${nom} R : après fermeture, ses prix sont gardés`, prixRepris);
    // Chaque article encore « à vérifier » : ouvert, validé (son regard), puis « Tout publier »
    for (let i = 0; i < nArt; i++) {
      if ((await page.getAttribute(`[data-se-art="${i}"]`, 'data-se-etat')) !== 'verifier') continue;
      await toucher(page, tactile, `[data-se-ouvrir="${i}"]`); await page.waitForSelector('[data-se-relu]');
      if (await page.$('[data-se-accepter="titre"]')) await toucher(page, tactile, '[data-se-accepter="titre"]');   // SON regard sur le titre proposé
      const pr = page.locator('[data-se-relu] [data-na-saisie="prix"]');
      dit((await pr.inputValue()) === String(40 + i * 5), `${nom} P : article ${i + 1} ouvert : le prix saisi dans la grille y est`, await pr.inputValue());
      // la pointure : le jeu n'a pas d'étiquette, c'est SA saisie (jamais devinée)
      for (const q of ['taille-autre', 'taille']) { const t = page.locator(`[data-se-relu] [data-na-saisie="${q}"]`); if (await t.count()) { if ((await t.inputValue()) === '') await t.fill('42'); break; } }
      if (i === 0 && !PROUVE) console.log('     (IA appelée ' + (await page.evaluate(() => window.__iaAppels)) + ' fois ; fiche 1 : ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-se-relu] [data-na-champ]')].map((c) => c.getAttribute('data-na-champ') + '=' + ((c.querySelector('input,textarea') || {}).value || (c.querySelector('.na-rangee-val') || {}).textContent || (c.querySelector('[aria-pressed="true"],[aria-checked="true"]') || {}).textContent || '∅')))) + ')');
      await toucher(page, tactile, '[data-se-valider]'); await page.waitForTimeout(400); if (await page.$('[data-se-vue="article"]')) await toucher(page, tactile, '[data-se-retour]');   // (31 déc.) valider mène au suivant à vérifier : retour à la grille
    await page.waitForSelector('[data-se-vue="grille"]');
    }
    if (!PROUVE) console.log('     (états après sa relecture : ' + (await page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => e.getAttribute('data-se-etat')).join(','))) + ')');
    // (l'IA de Chrome, simulée, a posé catégorie et état ; lui a relu chaque article et posé la pointure)
    const pret = Number(await page.getAttribute('[data-se-publier]', 'data-se-publier'));
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, (n) => window.__crees.length >= n, pret, 30000).catch(() => {});
    await att(page, (n) => Object.keys(window.__file().jobs).length >= n, pret, 15000).catch(() => {});   // la file s'écrit APRÈS la dernière fiche
    const crees = await page.evaluate(() => ({ n: window.__crees.length, nums: window.__crees.map((c) => c.numero), file: Object.keys(window.__file().jobs).length }));
    dit(pret === nArt && crees.n === nArt && new Set(crees.nums).size === nArt && crees.file >= nArt, `${nom} P : « Tout publier » : ${nArt} articles, un N° chacun, dans la file`, { pret, ...crees });
    // (28 déc.) Le brouillon vit JUSQU'À LA PREUVE : en file, il reste (rien à perdre) mais plus rien ne repart ; tout en ligne ⇒ effacé,
    // l'écran ouvert (ordinateur) comme fermé pendant que la file finit (téléphone) ; un seul article pas encore en ligne ⇒ gardé.
    const garde = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('vrm-photos-vrac'); r.onsuccess = () => { try { const t = r.result.transaction('etat', 'readonly').objectStore('etat').get('courant'); t.onsuccess = () => { r.result.close(); ok(t.result ? { n: (t.result.articles || []).length, fiches: (t.result.articles || []).filter((x) => x && x.ficheId).length } : null); }; t.onerror = () => ok('?'); } catch (_) { ok('?'); } }; r.onerror = () => ok('?'); }));
    await page.waitForTimeout(700);
    const g1 = await garde(), encore = Number(await page.getAttribute('[data-se-publier]', 'data-se-publier').catch(() => 0)) || 0;
    dit(g1 && g1.n === nArt && g1.fiches === nArt && encore === 0, `${nom} R : en file ⇒ le brouillon garde les ${nArt} fiches, plus rien à republier`, { g1, encore });
    const enLigne = (n) => page.evaluate((k) => { window.__fileMaj((jobs) => { Object.keys(jobs).forEach((c, i) => { if (i < k) jobs[c] = { ...jobs[c], etat: 'fait', id: String(9100000 + i), lien: '' }; }); return jobs; }); localStorage.setItem('banc_file', JSON.stringify(window.__file())); localStorage.setItem('banc_store', '{}'); }, n);
    if (tactile) {
      await enLigne(nArt - 1); await page.goto(url('&garder=1')); await page.waitForSelector('[data-se]'); await page.waitForTimeout(1200);
      dit(!!(await garde()) && !!(await page.$('[data-se-reprendre]')), `${nom} R : écran fermé, un article pas encore en ligne ⇒ « Reprendre » reste`);
      await enLigne(nArt); await page.goto(url('&garder=1')); await page.waitForSelector('[data-se]'); await page.waitForTimeout(1200);
      dit((await garde()) === null && !(await page.$('[data-se-reprendre]')), `${nom} R : écran fermé, tout en ligne ⇒ le brouillon s'efface`, await garde());
    } else {
      await enLigne(nArt); await page.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } }))); await page.waitForTimeout(1500);
      dit((await garde()) === null, `${nom} R : tout publié ⇒ le brouillon s'efface`, await garde());
    }
    await page.evaluate(() => { localStorage.removeItem('banc_file'); localStorage.removeItem('banc_store'); });

    // ── D/J. Le jeu à pièges : un groupe « à vérifier » bloque ; l'IA (tenue) tranche ──
    await page.goto(url('&juge=1')); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await page.reload(); await page.waitForSelector('[data-se]');
    const J2 = await fichiersDuJeu(page, { seed: 4, n: 8 });
    await page.evaluate(() => { window.__jugeReponse = null; });
    await page.evaluate((l) => window.__monterFichiers(l), J2.fichiers);
    const ia = await att(page, () => window.__jugeTenu === true || !!document.querySelector('[data-vrac="groupes"]'), null, 90000).then(() => page.evaluate(() => window.__jugeTenu === true));
    if (ia) {
      const phrase1 = await page.getAttribute('[data-vrac-phrase]', 'data-vrac-phrase');
      await page.waitForTimeout(1000);
      const t = await page.evaluate(() => ({ phase: document.querySelector('[data-vrac]').getAttribute('data-vrac'), appels: window.__jugeAppels, vue: document.querySelectorAll('[data-vrac-ia="1"]').length }));
      dit(t.phase === 'ia' && t.appels === 1 && t.vue >= 1 && phrase1 === 'ia', `${nom} J : la requête de l'IA TENUE bloque l'avancée (une seule à la fois, les photos regardées balayées)`, { ...t, phrase1 });
      await capture(page, `${nom}-5-ia-tenue.png`);
      // « pas sûr » à chaque fois : rien ne change, les frontières restent à vérifier
      for (let k = 0; k < 40 && (await page.evaluate(() => window.__jugeTenu)); k++) { await page.evaluate(() => window.__relacherJuge()); await page.waitForTimeout(80); }
    } else dit(false, `${nom} J : l'IA n'a été appelée sur aucune frontière douteuse`);
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 300000, state: 'attached' });
    const gd = await groupesVus(page);
    const nD = gd.filter((g) => g.doute).length;
    dit(nD >= 1, `${nom} D : le jeu à pièges a des groupes « à vérifier » (${nD})`, gd.map((g) => g.n + (g.doute ? '?' : '')));
    dit(await page.getAttribute('[data-vrac-valider]', 'data-vrac-valider-ok') === '0', `${nom} D : un groupe douteux BLOQUE « Valider »`);
    await toucher(page, tactile, '[data-vrac-valider]');
    dit(await page.evaluate(() => !!document.querySelector('[data-vrac="groupes"]')), `${nom} D : le toucher de « Valider » bloqué ne fige rien`);
    await capture(page, `${nom}-6-douteux.png`, { animations: 'disabled' });
    await visuels(page, nom, 'douteux');
    for (let k = 0; k < 30; k++) { const b = await page.$('[data-vrac-ok]'); if (!b) break; await toucher(page, tactile, '[data-vrac-ok]'); await page.waitForTimeout(60); }
    dit(await page.getAttribute('[data-vrac-valider]', 'data-vrac-valider-ok') === '1', `${nom} D : « C'est bon » sur chacun ⇒ « Valider » permis`);
  } catch (e) { dit(false, `${nom} : parcours interrompu`, String(e && e.message || e).slice(0, 400)); try { await capture(page, `${nom}-echec.png`); } catch (_) {} }
  return { ctx, erreurs };
}

// L'IA SÛRE tranche (verdicts tirés de la vérité du jeu) : la frontière décidée n'est plus douteuse.
async function iaSure(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1512, height: 960 } });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=60&masque=forme&juge=1`); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    const J = await fichiersDuJeu(page, { seed: 4, n: 8 });
    // le juge du banc répond la vérité (« même article ? ») pour la frontière qu'il regarde
    const art = []; J.verite.forEach((l, k) => l.forEach((i) => { art[i] = k; }));
    await page.evaluate((a) => { window.__art = a; window.__jugeReponse = () => { const av = Number(document.querySelector('[data-vrac-ia="1"]') && [...document.querySelectorAll('[data-vrac-ia="1"]')].map((x) => Number(x.getAttribute('data-vrac-photo')))[0]); const ap = [...document.querySelectorAll('[data-vrac-ia="1"]')].map((x) => Number(x.getAttribute('data-vrac-photo'))).pop(); return { meme: a[av] === a[ap], sur: true }; }; }, art);
    await page.evaluate((l) => window.__monterFichiers(l), J.fichiers);
    for (let k = 0; k < 1500; k++) { const fin = await page.evaluate(() => !!document.querySelector('[data-vrac="groupes"]')); if (fin) break; if (await page.evaluate(() => window.__jugeTenu)) await page.evaluate(() => window.__relacherJuge()); await page.waitForTimeout(100); }
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 300000, state: 'attached' });
    const gs = await groupesVus(page);
    const vrais = new Set(J.verite.map((l) => cle(l)));
    const exacts = gs.filter((g) => vrais.has(cle(g.photos))).length;
    const appels = await page.evaluate(() => window.__jugeAppels);
    dit(appels >= 1, `1512 J : l'IA appelée sur ${appels} frontière(s) douteuse(s) seulement`, appels);
    console.log(`     (jeu à pièges, graine 4 : ${exacts}/${J.nArticles} articles exacts avec l'IA sûre, ${gs.filter((g) => g.doute).length} encore à vérifier)`);
    dit(gs.filter((g) => g.doute).length < 3, `1512 J : l'IA sûre lève les doutes qu'elle tranche`, gs.map((g) => g.n + (g.doute ? '?' : '')));
  } catch (e) { dit(false, `1512 J : interrompu`, String(e && e.message || e).slice(0, 300)); }
  return { ctx, erreurs };
}

async function lancer(mutation) {
  rouges = 0; verts = 0;
  await construire(mutation);
  const serveur = await servir();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const tailles = (process.env.BANC_LARGEURS || (PROUVE ? '390-clair' : '390-clair,390-sombre,1512-clair,1512-sombre,390-calme')).split(',');
    for (const t of tailles) {
      const [l, th] = t.split('-'); const conf = { nom: t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre', calme: th === 'calme' };
      const r = await parcours(browser, conf); dit(!r.erreurs.length, `${conf.nom} : aucune erreur de page`, r.erreurs); await r.ctx.close();
    }
    if (!PROUVE) { const r = await iaSure(browser); dit(!r.erreurs.length, '1512 J : aucune erreur de page', r.erreurs); await r.ctx.close(); }
  } finally { await browser.close(); serveur.close(); }
  return rouges;
}

(async () => {
  SEG = (await import(path.join(RACINE, 'src', 'serie', 'vrac', 'exif.js'))).segmentExif;
  if (!PROUVE) {
    const r = await lancer(null);
    console.log(`\n${r ? '❌' : '✅'} photos-en-vrac : ${verts} verts, ${r} rouge(s) — captures ${SHOTS}`);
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
