// ═══════════════════════════════════════════════════════════
//  BANC — « RÈGLES PAR ARTICLE, FILIGRANE, VRAC » (1er janv. 2027, v25-publier ; docs/passation/2027-01-01-publier-regles-filigrane.md)
//  Julien : « publier comme on veut, quand on veut. Appliquer des règles sur des articles et pas sur d'autres. » · « que ça puisse
//  reconnaître avec le filigrane » · « Faut pas que tu oublies le filigrane dans n'importe quelle situation. »
//  Le VRAI Serie.jsx, Vrac.jsx, ReglesArticles.jsx (outils/serie/banc.jsx), photos et base INVENTÉES. Mesures (data-* et nombres) :
//   V. vrac : des photos déjà filigranées ⇒ « Déjà dans VRM · N° 3 », jamais validées ; deux photos déplacées d'un geste, « Annuler »,
//      fusion par « Choisir ses photos » ;
//      et la VRAIE marque posée puis relue (1512-clair), sans simulation ;
//   R. règles : deux articles COCHÉS reçoivent une exception, le troisième non ; lisible sur la carte ; retirée d'un toucher ;
//   F. le filigrane visible réglé ici, aperçu dessiné ;
//   E. le marquage RATE ⇒ rien ne part (sauf l'article « sans »), la raison sur la carte ; il remarche ⇒ tout part, aucune fiche de plus ;
//   H. l'heure et le compte de l'exception arrivent dans la file ; les autres gardent le général ;
//   X. réglage éteint ⇒ aucune marque ; extension trop ancienne ⇒ rien n'est créé, dit ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet ni rouge, aucune clé crue, UN bouton plein.
//  `BANC_LARGEURS` (défaut 390-clair,1512-clair,390-sombre,1512-sombre). `--prouve` : mutations ⇒ le banc DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 7261;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-regles');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-regles-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };const MUTATIONS = {
  'regle-sur-tous': ['src/serie/Serie.jsx', [["poserSur(ids, (o) => poserRegles(o, choix).article);", "poserSur(articles.map((x) => x.id), (o) => poserRegles(o, choix).article);"]]],
  'echec-silencieux': ['src/serie/Serie.jsx', [["if (!g || !g.ok) { nFili++; arreter(art.id, phraseFiligrane(g && g.raison)); continue; }", ""]]],
  'deja-valide': ['src/serie/vrac/filigranesVrac.js', [[".filter((g) => !g.deja)", ""]]],
  'compte-ignore': ['src/serie/Serie.jsx', [["const compteDe = (x) => String(x.compte || compte);", "const compteDe = () => String(compte);"]]],
  'heure-ignoree': ['src/serie/Serie.jsx', [["if (aSonHeure) d.prog = progDemande(art.quand, 0, 0, 'q' + art.id); else ", ""]]],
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
}const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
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
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(se|na|vr|pmasse|sr|fg)\.[a-zA-Z][\w.-]*/g) || []))].slice(0, 6);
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
const CLE = 'cd'.repeat(32);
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
const puces = (page) => page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => { const p = e.querySelector('[data-sr-puces]'); return p ? p.getAttribute('data-sr-puces') : ''; }));
async function parcours(browser, { nom, largeur, tactile, sombre }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light' });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const L = lot({ W: 180, H: 240, seed: 3, n: 5, intercalaires: true, pieges: false }); const V = L.verite; const nomDe = (i) => `IMG_${String(2000 + i)}.jpg`;
  const lues = Object.fromEntries(V[4].map((i) => [nomDe(i), 77]));
  await page.addInitScript(({ lues: l, cle }) => { window.__marquesLues = l; window.__cleMarque = cle; window.__fichesAvant = { h9: { id: 'h9', numero: '3', titre: 'Déjà là', marqueId: 77, marquees: true } }; }, { lues, cle: CLE });
  const url = `http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=40&masque=forme&prixia=1${sombre ? '&theme=dark' : ''}`;
  try {
    await page.goto(url); await page.waitForSelector('[data-se]');
    await page.evaluate(() => new Promise((ok) => { localStorage.clear(); const r = indexedDB.deleteDatabase('vrm-photos-vrac'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await page.reload(); await page.waitForSelector('[data-se]');
    if (!PROUVE && nom.endsWith('1512-clair')) { const w = await page.evaluate(async (cle) => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1600; const g = c.getContext('2d'); let x = 7; const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
        for (let k = 0; k < 2600; k++) { g.fillStyle = `rgb(${60 + r() * 150 | 0},${60 + r() * 150 | 0},${60 + r() * 150 | 0})`; g.fillRect(r() * 1200, r() * 1600, 8 + r() * 120, 8 + r() * 120); } return window.__marqueVraie(c.toDataURL('image/jpeg', 0.92), cle, 77); }, CLE);
      dit(w.pose && w.lu && w.lu.etat === 'lu' && Number(w.lu.id) === 77 && !(w.nue && w.nue.etat === 'lu') && !(w.autreCle && w.autreCle.etat === 'lu'), `${nom} V : la VRAIE marque posée puis relue (article 77, ${w.ms} ms) ; photo nue ou autre clé ⇒ rien de lu`, w); }
    await page.evaluate((l) => window.__monterFichiers(l), await fichiersDe(page, L));
    await page.waitForSelector('[data-vrac="groupes"]', { timeout: 900000, state: 'attached' });
    await att(page, () => document.querySelector('[data-vrac-deja]'), null, 60000).catch(() => {});
    await page.waitForTimeout(500);
    const deja = await page.evaluate(() => [...document.querySelectorAll('[data-vrac-deja]')].map((g) => ({ n: g.getAttribute('data-vrac-deja'), ph: [...g.querySelectorAll('[data-vrac-photo]')].length || Number(g.getAttribute('data-vrac-n')), ouvrable: !!g.querySelector('[data-vrac-choisir]') })));
    dit(deja.length === 1 && deja[0].n === '3' && deja[0].ph === V[4].length && !deja[0].ouvrable, `${nom} V : les photos déjà filigranées ⇒ « Déjà dans VRM · N° 3 », à part`, deja);
    const gs = () => page.evaluate(() => [...document.querySelectorAll('[data-vrac-groupe]:not([data-vrac-deja])')].map((g) => [...g.querySelectorAll('[data-vrac-choisir]')].map((b) => Number(b.getAttribute('data-vrac-choisir')))));
    const g0 = await gs();
    await toucher(page, tactile, `[data-vrac-choisir="${g0[0][0]}"]`); await toucher(page, tactile, `[data-vrac-choisir="${g0[0][1]}"]`);
    dit(await page.getAttribute('[data-vrac-aide]', 'data-vrac-aide') === '2', `${nom} V : deux photos choisies à la fois`);
    await capture(page, `${nom}-1-vrac.png`, { animations: 'disabled' }); await visuels(page, nom, 'vrac');
    await toucher(page, tactile, '[data-vrac-groupe="1"] [data-vrac-ici]');
    const g1 = await gs(); dit(g1[1].length === g0[1].length + 2 && g1[1].includes(g0[0][0]) && g1.flat().length === g0.flat().length, `${nom} V : elles partent ensemble dans l’article 2, aucune perdue`, { g0, g1 });
    await toucher(page, tactile, '[data-vrac-annuler]'); const g2 = await gs(); dit(JSON.stringify(g2) === JSON.stringify(g0), `${nom} V : « Annuler » rend les articles d’avant`, g2);
    await toucher(page, tactile, '[data-vrac-tout="3"]'); await toucher(page, tactile, '[data-vrac-groupe="2"] [data-vrac-ici]');
    const g3 = await gs(); dit(g3.length === g0.length - 1 && g3.flat().length === g0.flat().length, `${nom} V : deux articles fusionnés en deux touchers`, g3.map((x) => x.length));
    await toucher(page, tactile, '[data-vrac-annuler]');
    for (let k = 0; k < 40; k++) { const b = await page.$('[data-vrac-ok]'); if (!b) break; await toucher(page, tactile, '[data-vrac-ok]'); await page.waitForTimeout(60); }
    await toucher(page, tactile, '[data-vrac-valider]'); await page.waitForSelector('[data-se-vue="grille"]', { timeout: 20000 }); await ATTENDRE_ANALYSE(page);
    const n = await page.evaluate(() => document.querySelectorAll('[data-se-art]').length); dit(n === 4, `${nom} V : « Valider » ne prend pas l’article déjà dans VRM (${n}/4)`, n);
    await relireAVerifier(page, tactile);
    // ── R : deux cochés, une exception ──
    await toucher(page, tactile, '[data-sr-coche="0"]'); await toucher(page, tactile, '[data-sr-coche="1"]');
    const prix0 = await page.evaluate(() => [...document.querySelectorAll('[data-se-art] input[inputmode="decimal"]')].map((i) => i.value));
    await capture(page, `${nom}-2-coches.png`, { animations: 'disabled' });
    await toucher(page, tactile, '[data-sr-ouvrir="2"]'); await page.waitForSelector('[data-sr="2"]'); await page.waitForTimeout(700);
    dit(await page.evaluate(() => document.querySelector('[data-sr-choix="visible:sans"]').disabled && !!document.querySelector('[data-sr-note="visible"]').textContent), `${nom} R : le filigrane visible par article attend l’extension, dit`);
    await toucher(page, tactile, '[data-sr-choix="reco:sans"]'); await toucher(page, tactile, '[data-sr-choix="prix:moins"]'); await page.fill('[data-sr-prix-v]', '10');
    await page.evaluate(() => { const s = document.querySelector('[data-sr-bloc="reco"]'); if (s) s.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(300);
    await capture(page, `${nom}-3-regles.png`, { animations: 'disabled' });
    await page.evaluate(() => { const s = document.querySelector('[data-sr-bloc="prix"]'); if (s) s.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(300); await capture(page, `${nom}-3b-regles.png`, { animations: 'disabled' });
    await toucher(page, tactile, '[data-sr-appliquer]'); await page.waitForTimeout(900);
    const p1 = await puces(page); dit(p1[0] === 'reco,prix' && p1[1] === 'reco,prix' && p1[2] === '' && p1[3] === '', `${nom} R : l’exception est sur les deux cochés, pas sur les autres`, p1);
    const prix1 = await page.evaluate(() => [...document.querySelectorAll('[data-se-art] input[inputmode="decimal"]')].map((i) => i.value));
    dit(Number(prix1[0]) === Math.round(Number(prix0[0]) * 0.9) && prix1[2] === prix0[2], `${nom} R : −10 % sur les cochés seuls`, { prix0, prix1 });
    await enHaut2(page); await capture(page, `${nom}-4-exceptions.png`, { animations: 'disabled' }); await visuels(page, nom, 'exceptions');
    await toucher(page, tactile, '[data-sr-retour="1"]'); await page.waitForTimeout(300);
    const p2 = await puces(page); const prix2 = await page.evaluate(() => [...document.querySelectorAll('[data-se-art] input[inputmode="decimal"]')].map((i) => i.value));
    dit(p2[0] === 'reco,prix' && p2[1] === '' && prix2[1] === prix0[1], `${nom} R : « Comme les autres » d’UN toucher, le prix d’avant revient`, { p2, prix2 });
    // L'heure et le compte sur le 3e seul.
    await toucher(page, tactile, '[data-sr-coche="2"]'); await toucher(page, tactile, '[data-sr-ouvrir="1"]'); await page.waitForSelector('[data-sr="1"]'); await page.waitForTimeout(600);
    await toucher(page, tactile, '[data-sr-choix="moment:heure"]');
    const quand = await page.evaluate(() => { const d = new Date(Date.now() + 3 * 3600e3); d.setSeconds(0, 0); const p = (x) => String(x).padStart(2, '0'); return [d.getTime(), `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`]; });
    await page.fill('[data-sr-heure]', quand[1]); await toucher(page, tactile, '[data-sr-choix="compte:222"]');
    await page.waitForTimeout(200); await capture(page, `${nom}-5-moment.png`, { animations: 'disabled' });
    await toucher(page, tactile, '[data-sr-appliquer]'); await page.waitForTimeout(900);
    dit((await puces(page))[2] === 'quand,compte', `${nom} R : SON heure et SON compte sur le 3e article`, await puces(page));
    // ── F : le filigrane visible ──
    await toucher(page, tactile, '[data-sr-fili-ouvrir]'); await page.waitForSelector('[data-sr-visible]'); await toucher(page, tactile, '[data-sr-visible]');
    await page.waitForSelector('[data-sr-texte]'); dit(!!(await page.$('[data-sr-vide]')), `${nom} F : allumé sans texte ⇒ « Écris ton texte », jamais un faux « posé »`);
    await page.fill('[data-sr-texte]', 'Atelier Banc'); await page.press('[data-sr-texte]', 'Tab'); await att(page, () => document.querySelector('[data-sr-apercu="1"]'), null, 15000).catch(() => {});
    await toucher(page, tactile, '[data-sr-place="bas-gauche"]'); await page.waitForTimeout(400);
    const fv = await page.evaluate(() => ({ r: window.__store.vrm_filigrane_visible, ap: !!document.querySelector('[data-sr-apercu="1"]') })); const cpt = Object.entries((fv.r && fv.r.comptes) || {});
    dit(fv.ap && cpt.length === 1 && cpt[0][1].actif && cpt[0][1].texte === 'Atelier Banc' && cpt[0][1].position === 'bas-gauche', `${nom} F : réglé pour CE compte, aperçu dessiné`, fv);
    await page.evaluate(() => { const e = document.querySelector('[data-sr-fili]'); if (e) e.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(200);
    await capture(page, `${nom}-6-filigrane.png`, { animations: 'disabled' }); await visuels(page, nom, 'filigrane');
    // ── X : extension trop ancienne ⇒ rien n'est créé ──
    const publier = async () => { await toucher(page, tactile, '[data-se-publier]'); await page.waitForTimeout(900); if (await page.$('[data-ms-prix-oui]')) { await toucher(page, tactile, '[data-ms-prix-oui]'); } await page.waitForTimeout(400); await att(page, () => !document.querySelector('[data-se-publier][aria-busy="true"]'), null, 60000).catch(() => {}); await page.waitForTimeout(1500); };
    const etat = () => page.evaluate(() => ({ crees: window.__crees.map((c) => ({ m: c.marquer, c: String(c.compte) })), file: Object.values(window.__file().jobs).map((j) => ({ n: String(j.numero || j.num || ''), c: String(j.compte || ''), p: j.prog ? j.prog.a || j.prog.at || j.prog.debut || j.prog : null })), st: [...document.querySelectorAll('[data-se-art] [data-ms-statut]')].map((e) => e.getAttribute('data-ms-statut')), txt: [...document.querySelectorAll('[data-se-art]')].map((e) => e.innerText.replace(/\s+/g, ' ')) }));
    await page.evaluate(() => { window.__extSait = { filigranevisible: 'retard' }; }); await publier();
    const e0 = await etat(); const surFv = e0.txt.filter((t) => /extension/i.test(t)).length;
    dit(e0.crees.length === 1 && e0.crees[0].c === '222' && surFv === 3, `${nom} X : extension trop ancienne ⇒ les 3 articles de CE compte s’arrêtent avec la raison, sans brûler un N° ; l’autre compte n’est pas gêné`, { crees: e0.crees, surFv, st: e0.st });
    await capture(page, `${nom}-7-arret.png`, { animations: 'disabled' });
    // ── E : le marquage rate ──
    await page.evaluate(() => { window.__extSait = null; window.__marqueRate = true; }); await publier();
    const e1 = await etat(); dit(e1.crees.length === 4 && e1.file.length === 2 && e1.crees.filter((c) => !c.m).length === 1, `${nom} E : marquage raté ⇒ seuls partent l’article « sans » et celui déjà en file ; 2 arrêtés, dits`, { f: e1.file, c: e1.crees, st: e1.st });
    dit(e1.txt.filter((t) => /Filigrane pas posé/i.test(t)).length === 2, `${nom} E : la raison est sur les cartes arrêtées`, e1.txt);
    await page.evaluate(() => { window.__marqueRate = false; }); await publier();
    const e2 = await etat(); dit(e2.crees.length === 4 && e2.file.length === 4, `${nom} E : il remarche ⇒ tout est en file, aucune fiche ni N° de plus`, { c: e2.crees.length, f: e2.file });
    const pr = e2.file.filter((f) => f.p); dit(pr.length === 1 && pr[0].c === '222' && JSON.stringify(pr[0].p).includes(String(quand[0])), `${nom} H : SON heure et SON compte sont dans la file pour lui seul`, { pr, quand });
    await enHaut2(page); await capture(page, `${nom}-8-file.png`, { animations: 'disabled' });
  } catch (e) { dit(false, `${nom} : parcours interrompu`, String(e && e.message || e).slice(0, 400)); try { await capture(page, `${nom}-echec.png`); } catch (_) {} }
  return { ctx, erreurs };
}
const enHaut2 = (page) => page.evaluate(() => { const e = document.querySelector('[data-sr-barre]') || document.querySelector('[data-se-art]'); if (e) e.scrollIntoView({ block: 'start' }); });
async function lancer(mutation) {
  rouges = 0; verts = 0; await construire(mutation); const serveur = await servir();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const t of (process.env.BANC_LARGEURS || (PROUVE ? '1512-clair' : '390-clair,1512-clair,390-sombre,1512-sombre')).split(',')) { const [l, th] = t.split('-'); const r = await parcours(browser, { nom: t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre' }); dit(!r.erreurs.length, `${t} : aucune erreur de page`, r.erreurs); await r.ctx.close(); } }
  finally { await browser.close(); serveur.close(); }
  return rouges;
}
(async () => {
  SEG = (await import(path.join(RACINE, 'src', 'serie', 'vrac', 'exif.js'))).segmentExif;
  if (!PROUVE) { const r = await lancer(null); console.log(`\n${r ? '❌' : '✅'} publier-regles : ${verts} verts, ${r} rouge(s) — captures ${SHOTS}`); fs.rmSync(DOSSIER, { recursive: true, force: true }); process.exit(r ? 1 : 0); }
  let ko = 0; for (const m of Object.keys(MUTATIONS)) { const r = await lancer(m); console.log(`${r ? '✅' : '❌'} mutation ${m} ⇒ ${r} rouge(s)`); if (!r) ko++; }
  fs.rmSync(DOSSIER, { recursive: true, force: true }); process.exit(ko ? 1 : 0);
})();
