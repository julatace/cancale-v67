// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER EN SÉRIE » (21 déc., lot publier-serie ; docs/passation/2026-12-21-publier-refonte.md, Phase 2)
//  Julien, après la vidéo d'Optisell : « je vais pouvoir faire ça sur VRM », « tu fais exactement ce qu'il fait, modification des
//  photos, modification du fond… et ça doit être gratuit ». Page construite par esbuild (hors paquet de prod), base INVENTÉE :
//  outils/serie/banc.jsx — le VRAI src/serie/Serie.jsx, la VRAIE file (règles `faLigne`/`faDemande`), le worker de pixels.
//  Photos SYNTHÉTIQUES dessinées par le banc (une chaussure sur un sol encombré) ; jamais une photo réelle.
//  Mesures (data-* et nombres, jamais un libellé) :
//   A. 12 photos ⇒ 12 articles (brouillons de la série) ; « même article » sur 2 photos ⇒ 10 articles, le 1er en porte 3 ;
//   T. chaque photo traitée (progression photo par photo, 12/12), le worker a calculé, une JPEG 3:4 ;
//   F. « Fond propre » ÉTEINT par défaut ; allumé ⇒ « Studio » ; « Béton » ⇒ le fond posé, le détourage appelé, l'avant/après ;
//      la TEINTE de l'article ne bouge pas (avant/après, au centre) ;
//   G. la grille : à vérifier / prêt ; « Tout publier » n'envoie que les PRÊTS, une fois ; un N° neuf chacun ; originaux gardés ;
//   P. plafonds : file presque pleine ⇒ seulement la place restante, le reste dit ; file pas lue ⇒ rien écrit ;
//   E. extension pas connectée ⇒ « plus tard » (la tâche attend) ; compte interdit ⇒ rien n'est envoyé ;
//   O. Gratuit ⇒ la ligne de l'offre, aucun sélecteur de photos ;
//   R/F. (22 déc.) PROGRAMMER : défaut 1–2 min au hasard, fixe, plage trop courte dite ; l'aperçu = les heures écrites, au compte
//      choisi ; la file visible : annuler, maintenant, plage passée ⇒ continuer ; tuiles et états sans pilule ; bas hors de la barre ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet ni rouge, aucune clé crue, UN bouton plein.
//  390 tactile clair et 1512 sombre. `--prouve` : mutations ⇒ le banc DOIT rougir. `VIDEO=dossier` : la démo filmée (390).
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
const PORT = Number(process.env.BANC_PORT) || 8983;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-serie');
const VIDEO = process.env.VIDEO || '';
const ORT = process.env.ORT_DIST || '';   // le dossier dist/ d'onnxruntime-web 1.22.0 (le VRAI U²-Net) ; vide ⇒ le masque du banc
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-serie-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'verifier-publie': ['src/serie/serie.js', [['const prets = aPublier(articles);', "const prets = (articles || []).filter((a) => etatArticle(a) !== 'envoye');"]]],
  'plafond-ignore': ['src/serie/serie.js', [['const envoyer = prets.slice(0, place);', 'const envoyer = prets.slice();']]],
  'lecture-ratee-ecrit': ['src/serie/serie.js', [["if (jobs == null || typeof jobs !== 'object') return { envoyer: [], restent: prets.length, raison: 'file-pas-lue' };", 'if (jobs == null) jobs = {};']]],
  'lien-ignore': ['src/serie/serie.js', [['if (i > 0 && liens[i] === true && out.length)', 'if (false)']]],
  'fond-allume-defaut': ['src/serie/serie.js', [['fondPropre: r.fondPropre === true', 'fondPropre: r.fondPropre !== false']]],
  'couleur-changee': ['src/serie/serie.js', [['out[j + 2] = d[j + 2] + dl;', 'out[j + 2] = d[j + 2] + dl + 60;']]],
  'deux-fois': ['src/serie/serie.js', [["if (a.envoye) return 'envoye';", '']]],
  'originaux-perdus': ['src/serie/Serie.jsx', [['if (typeof M.garderOriginaux === \'function\') await M.garderOriginaux(r.numero, orig);', 'if (false) {}']]],
  'plus-tard-envoye-tout-de-suite': ['src/serie/Serie.jsx', [["attendre: mode === 'plustard' ? { vinted: true } : {}", 'attendre: {}']]],
  'sans-worker': ['src/serie/traitement.js', [["_w = new Worker(new URL('./pixels.worker.js', import.meta.url), { type: 'module' });", '_w = null;']]],
  'pret-vert': ['src/serie/serie.css', [['.se-etat.is-pret { background: transparent; color: var(--n-texte);', '.se-etat.is-pret { background: var(--n-vert-fond); color: var(--n-vert);']]],
  'compte-cercle': ['src/serie/serie.css', [['border-radius: 12px; border: 0; background: var(--n-gris-fond);', 'border-radius: 22px; border: 1px solid var(--n-bord-controle); background: var(--n-gris-fond);']]],
  'carte-sous-barre': ['src/serie/serie.css', [['[data-se] .se-grille { margin-bottom: var(--se-pied, 96px); }', '']]],
  // (22 déc., publication-programmee)
  'prog-sans-heure': ['src/serie/Serie.jsx', [['if (pl) { const k = poses.length; for (const d of dem) d.prog = progDemande(pl.heures[k], pl.ecarts[k], pl.fin, pl.id); }', '']]],
  'prog-tuile-pilule': ['src/serie/serie.css', [['.se-tuile { min-height: 44px; padding: 0 12px; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; border: 0;', '.se-tuile { min-height: 44px; padding: 0 12px; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 22px; border: 1px solid var(--n-bord-controle);']]],
  'etat-capsule': ['src/serie/serie.css', [['gap: 6px; min-height: 18px; padding: 0; border: 0; border-radius: 0; background: transparent;', 'gap: 6px; min-height: 18px; padding: 0 8px; border: 0; border-radius: 11px; background: var(--n-gris-fond);']]],
  'prog-annuler-ignore': ['src/serie/Serie.jsx', [["const r = quoi === 'annuler' ? await m.annulerFileAussi(M, cles) : await m.reprogrammerFileAussi(M, quoi, cles);", "const r = quoi === 'annuler' ? { ok: true } : await m.reprogrammerFileAussi(M, quoi, cles);"]]],
  'prog-plage-ignoree': ['src/serie/programme.js', [["if (z) { const tient = heures.filter((h) => h <= z).length; if (tient < N) return { ok: false, raison: 'plage-courte', tient }; }", '']]],
  'grille-pas-en-haut': ['src/serie/Serie.jsx', [['if (tuile) tuile.scrollIntoView({ block: \'center\' }); else if (el) el.scrollTop = 0;', 'if (tuile) tuile.scrollIntoView({ block: \'center\' });']]],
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
        return { contents: s, loader: /\.jsx$/.test(a.path) ? 'jsx' : /\.css$/.test(a.path) ? 'css' : 'js', resolveDir: path.dirname(a.path) }; });   // (22 déc.) une mutation de CSS se construit en CSS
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
  fs.copyFileSync(path.join(RACINE, 'outils', 'serie', 'index.html'), path.join(DOSSIER, 'a', 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.includes('/rest/')) { res.writeHead(503); res.end(); return; }
  if (u === '/modeles/u2netp.onnx') { res.writeHead(200, { 'content-type': TYPES['.onnx'] }); res.end(fs.readFileSync(path.join(RACINE, 'public', 'modeles', 'u2netp.onnx'))); return; }
  const f = path.join(DOSSIER, 'a', u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ── Les photos SYNTHÉTIQUES (dessinées dans la page : une chaussure de couleur sur un sol encombré, penchée, sous-exposée) ──
const PHOTOS = (n) => {
  const teintes = [[200, 40, 40], [30, 30, 32], [235, 235, 230], [120, 130, 140], [210, 190, 150], [40, 90, 160], [60, 140, 90], [230, 230, 235], [150, 60, 120], [20, 20, 20], [180, 170, 160], [220, 70, 60]];
  const out = [];
  for (let k = 0; k < n; k++) {
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, '#8d877c'); g.addColorStop(1, '#5f5a52'); x.fillStyle = g; x.fillRect(0, 0, 900, 1200);
    x.fillStyle = 'rgba(40,36,30,.35)'; for (let i = 0; i < 40; i++) { x.fillRect((i * 97 + k * 31) % 900, (i * 53 + k * 17) % 1200, 30 + (i % 5) * 9, 6); }
    x.save(); x.translate(450 + (k % 3 - 1) * 40, 640 + (k % 2) * 30); x.rotate((k % 5 - 2) * 0.04); x.scale(0.8 + (k % 4) * 0.12, 0.8 + (k % 4) * 0.12);
    const [r, gg, b] = teintes[k % teintes.length];
    x.fillStyle = '#f2f2ee'; x.beginPath(); x.roundRect(-300, 60, 600, 70, 30); x.fill();
    x.fillStyle = `rgb(${r},${gg},${b})`; x.beginPath(); x.moveTo(-290, 70); x.quadraticCurveTo(-300, -40, -150, -90); x.lineTo(40, -150); x.quadraticCurveTo(120, -170, 170, -90); x.quadraticCurveTo(300, -10, 290, 70); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 8; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-20 + i * 34, -120 + i * 8); x.lineTo(40 + i * 34, -100 + i * 8); x.stroke(); }
    x.restore();
    out.push(c.toDataURL('image/jpeg', 0.9));
  }
  return out;
};
// 44 px au doigt ; 36 px dessinés à la souris (docs/design/NATIF.md « Mesures », refonte-ordi.css).
const CIBLES = () => { const out = []; const MIN = matchMedia('(hover: hover) and (pointer: fine)').matches ? 36 : 44; const box = document.querySelector('[data-se]') || document.body;
  for (const el of box.querySelectorAll('button, [role="switch"], [role="radio"], input:not([type="file"]), label.se-choisir')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.matches('.se-avap-curseur')) continue;
    if (b.width < MIN - 0.5 || b.height < MIN - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out.slice(0, 6); };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-se]') || document.body;
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25 || mx < 0.3) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320) || h < 12 || h > 345; };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('svg')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(se|na|pg|ea|atv|atvp|ms|iaC|pubf|pmasse|etatia|natif|etc)\.[a-zA-Z][\w.]*/g) || []))].slice(0, 6);   // (28 déc.) + iaC (IA claire), ms (masse)
const PLEINS = () => [...document.querySelectorAll('[data-se] .n-bouton[data-n-variante="plein"], [data-se] [data-n-variante="plein"]')].filter((b) => b.getBoundingClientRect().width > 1).length;
async function visuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44 au doigt, 36 à la souris`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange, ni violet, ni rouge`, await page.evaluate(TEINTES));
  dit(!(await page.evaluate(CLES_CRUES)).length, `${nom} ${quoi} : aucun texte resté en clé (tr)`, await page.evaluate(CLES_CRUES));
  const p = await page.evaluate(PLEINS); dit(p <= 1, `${nom} ${quoi} : au plus UN bouton plein`, p);
}
const lent = VIDEO ? (ms) => new Promise((ok) => setTimeout(ok, ms)) : async () => {};
const toucher = async (page, tactile, sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {}); await lent(350); return tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }); };
const att = (page, quoi, ms = 60000) => page.waitForFunction(quoi, null, { timeout: ms });
async function choisirPhotos(page, n) {
  const urls = await page.evaluate(PHOTOS, n);
  const fichiers = urls.map((u, i) => ({ name: `synthetique-${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(u.split(',')[1], 'base64') }));
  await page.setInputFiles('[data-se-fichiers]', fichiers);
  await page.waitForFunction((k) => document.querySelectorAll('[data-se-photo]').length === k, n, { timeout: 60000 });
}
const etats = (page) => page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => e.getAttribute('data-se-etat')));
async function confirmer(page, tactile, i, prix) {
  await toucher(page, tactile, `[data-se-ouvrir="${i}"]`);
  await page.waitForSelector('[data-se-relu]');
  if (await page.$('[data-se-accepter="titre"]')) await toucher(page, tactile, '[data-se-accepter="titre"]');
  const p = page.locator('[data-se-relu] [data-na-saisie="prix"]');
  if ((await p.inputValue()) === '') { await p.scrollIntoViewIfNeeded(); await lent(300); await p.fill(String(prix)); }
  // (28 déc., bancs v18) Depuis le 22 déc. (autonomie : marque et taille JAMAIS devinées sans deux lectures concordantes), la taille
  // proposée par l'IA seule n'est pas posée : relire un article, c'est aussi choisir SA taille (son toucher, comme le prix).
  if (!(await page.$('[data-se-relu] [data-na-choix="taille"][aria-checked="true"]')) && await page.$('[data-se-relu] [data-na-choix="taille"][data-na-valeur="42"]')) await toucher(page, tactile, '[data-se-relu] [data-na-choix="taille"][data-na-valeur="42"]');
  await toucher(page, tactile, '[data-se-valider]'); await page.waitForTimeout(400); if (await page.$('[data-se-vue="article"]')) await toucher(page, tactile, '[data-se-retour]');   // (31 déc.) valider mène au suivant à vérifier : retour à la grille
   
  await page.waitForSelector('[data-se-vue="grille"]');
}

const routerOrt = async (ctx) => { if (ORT) await ctx.route(/cdn\.jsdelivr\.net\/npm\/onnxruntime-web@1\.22\.0\/dist\/(.+)$/, (r) => { const f = path.join(ORT, r.request().url().split('/dist/')[1].split('?')[0]); if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } }); }); };
async function parcours(browser, { nom, largeur, tactile, sombre }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: VIDEO ? 2 : 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light',
    ...(VIDEO ? { recordVideo: { dir: VIDEO, size: { width: largeur, height: 844 } } } : {}) });
  await routerOrt(ctx);
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const url = (q) => `http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=${VIDEO ? 700 : 150}${ORT ? '' : '&masque=forme'}${sombre ? '&theme=dark' : ''}${q || ''}`;
  try {
    // ── O. Gratuit ⇒ la ligne de l'offre ──
    await page.goto(`http://127.0.0.1:${PORT}/?plan=gratuit`); await page.waitForSelector('[data-se]');
    dit(await page.evaluate(() => document.querySelector('[data-se]').getAttribute('data-se-offre') === 'offre' && !document.querySelector('[data-se-fichiers]')), `${nom} O : Gratuit ⇒ la ligne de l'offre, aucun sélecteur`);

    // ── A/T/F/G. Le parcours entier (Béton) ──
    await page.goto(url()); await page.waitForSelector('[data-se-fichiers]');
    await page.evaluate(() => { try { localStorage.removeItem('vrm_serie_reglage'); } catch (_) {} });
    await page.reload(); await page.waitForSelector('[data-se-fichiers]');
    await lent(900);
    const N = VIDEO ? 6 : 12;
    await choisirPhotos(page, N);
    await lent(700);
    dit(await page.getAttribute('[data-se-lancer]', 'data-se-lancer') === String(N), `${nom} A : ${N} photos ⇒ ${N} articles`, await page.getAttribute('[data-se-lancer]', 'data-se-lancer'));
    dit(await page.getAttribute('[data-se-reglage]', 'data-se-reglage') === 'sans' && await page.getAttribute('[data-se-fond]', 'data-se-fond') === 'off', `${nom} F : « Fond propre » éteint par défaut`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-1-photos.png`) });
    await visuels(page, nom, 'photos');
    if (!VIDEO) {   // le regroupement : 2 photos « même article que la précédente » ⇒ N-2 articles
      await toucher(page, tactile, '[data-se-lien="1"]'); await toucher(page, tactile, '[data-se-lien="2"]');
      dit(await page.getAttribute('[data-se-lancer]', 'data-se-lancer') === String(N - 2), `${nom} A : regrouper 3 photos ⇒ ${N - 2} articles`, await page.getAttribute('[data-se-lancer]', 'data-se-lancer'));
      await toucher(page, tactile, '[data-se-lien="2"]'); await toucher(page, tactile, '[data-se-lien="1"]');
      dit(await page.getAttribute('[data-se-lancer]', 'data-se-lancer') === String(N), `${nom} A : dégrouper ⇒ ${N} articles`);
    }
    await toucher(page, tactile, '[data-se-fond]');
    dit(await page.getAttribute('[data-se-reglage]', 'data-se-reglage') === 'studio', `${nom} F : allumé ⇒ « Studio »`, await page.getAttribute('[data-se-reglage]', 'data-se-reglage'));
    await lent(600);
    await toucher(page, tactile, '[data-se-preset="beton"]');
    dit(await page.getAttribute('[data-se-reglage]', 'data-se-reglage') === 'beton', `${nom} F : « Béton » choisi`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-2-fond.png`) });
    await lent(700);
    // Un regroupement pour la suite : les photos 2 et 3 avec la 1 (hors vidéo)
    if (!VIDEO) { await toucher(page, tactile, '[data-se-lien="1"]'); await toucher(page, tactile, '[data-se-lien="2"]'); }
    const nArts = VIDEO ? N : N - 2;
    // Il a descendu la liste (préréglages en bas) avant de préparer : la grille doit quand même s'ouvrir EN HAUT.
    await page.evaluate(() => { let el = document.querySelector('[data-se-reglage]'); while (el && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement; if (el) el.scrollTop = el.scrollHeight; });
    await toucher(page, tactile, '[data-se-lancer]');
    await page.waitForSelector('[data-se-prog]'); await att(page, () => document.querySelectorAll('[data-se-art] img').length > 0, 20000).catch(() => {}); await page.waitForTimeout(250);
    const progVue = await page.evaluate(() => { const r = document.querySelector('[data-se-prog]').getBoundingClientRect(); return { haut: Math.round(r.top), bas: Math.round(r.bottom), h: innerHeight }; });
    dit(progVue.haut >= 0 && progVue.bas <= progVue.h, `${nom} T : la grille s'ouvre EN HAUT, la progression sous les yeux`, progVue);
    // T. La progression photo par photo : on la voit avancer (au moins une valeur intermédiaire)
    const vues = new Set(); const t0 = Date.now();
    while (Date.now() - t0 < 240000) { const v = await page.getAttribute('[data-se-prog]', 'data-se-prog').catch(() => ''); vues.add(v); if ((await page.getAttribute('[data-se-prog]', 'data-se-prog-fini').catch(() => '0')) === '1') break; await page.waitForTimeout(VIDEO ? 120 : 60); }
    dit([...vues].some((v) => /^\d+\/\d+$/.test(v) && v.split('/')[0] !== '0' && v.split('/')[0] !== v.split('/')[1]), `${nom} T : la progression avance photo par photo`, [...vues].slice(0, 8));
    dit(await page.getAttribute('[data-se-prog]', 'data-se-prog') === `${N}/${N}`, `${nom} T : ${N}/${N} photos traitées`, await page.getAttribute('[data-se-prog]', 'data-se-prog'));
    await att(page, () => ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), 60000);
    const ea = await etats(page);
    dit(ea.length === nArts, `${nom} A : ${nArts} articles dans la grille`, ea.length);
    if (!VIDEO) dit(await page.evaluate(() => document.querySelector('[data-se-art="0"] .se-art-n') && document.querySelector('[data-se-art="0"] .se-art-n').textContent === '3'), `${nom} A : le 1er article porte 3 photos`);
    const info = await page.evaluate(() => ({ worker: !!window.__serieWorker && window.__serieWorker(), masques: window.__masques || 0 }));
    dit(info.worker, `${nom} T : le worker a calculé les pixels`, info);
    if (!ORT) dit(info.masques >= N, `${nom} F : le détourage appelé pour chaque photo`, info);
    dit(ea.every((e) => e === 'verifier'), `${nom} G : après l'analyse, chaque article est « à vérifier » (prix, taille…)`, ea);
    dit(await page.evaluate(() => document.querySelector('[data-se-publier]').getAttribute('data-se-publier') === '0'), `${nom} G : « Tout publier » ne compte aucun prêt`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-3-grille.png`) });
    await visuels(page, nom, 'grille');
    await lent(900);
    // L'article 1 : l'avant/après (Béton), la teinte de l'article intacte, le titre accepté, le prix, valider ⇒ prêt
    await toucher(page, tactile, '[data-se-ouvrir="0"]');
    await page.waitForSelector('[data-se-avap]');
    dit(await page.getAttribute('[data-se-avap]', 'data-se-avap') === 'beton', `${nom} F : l'avant/après montre le fond Béton`, await page.getAttribute('[data-se-avap]', 'data-se-avap'));
    const teinte = await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll('[data-se-avap] img')]; const T = window.__serie.teinteMoyenne;
      const lire = (src, k) => new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = 90; c.height = 120; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 90, 120); const d = x.getImageData(0, 0, 90, 120);
        const a = new Float32Array(90 * 120); for (let p = 0; p < a.length; p++) { const r = d.data[p * 4], g = d.data[p * 4 + 1], b = d.data[p * 4 + 2]; a[p] = (Math.max(r, g, b) - Math.min(r, g, b)) > 70 ? 1 : 0; } ok(T({ data: d.data, width: 90, height: 120 }, a)); }; i.src = src; });
      return { avant: await lire(imgs[0].src), apres: await lire(imgs[1].src) };
    });
    const dh = teinte.avant && teinte.apres ? Math.min(Math.abs(teinte.avant.teinte - teinte.apres.teinte), 360 - Math.abs(teinte.avant.teinte - teinte.apres.teinte)) : 999;
    dit(dh < 8, `${nom} F : la couleur de l'article ne bouge pas (écart de teinte ${Math.round(dh)}°)`, teinte);
    // le curseur avant/après
    await page.locator('[data-se-avap-curseur]').scrollIntoViewIfNeeded();
    if (VIDEO) { for (const v of [50, 30, 12, 30, 70, 88, 60, 38]) { await page.locator('[data-se-avap-curseur]').fill(String(v)); await lent(260); } }
    else await page.locator('[data-se-avap-curseur]').fill('20');
    dit(await page.evaluate(() => getComputedStyle(document.querySelector('[data-se-avap]')).getPropertyValue('--se-x').trim() !== '50%'), `${nom} F : le curseur avant/après bouge`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-4-avap.png`) });
    await visuels(page, nom, 'article');
    { const n = erreurs.length; await page.goto('about:blank').catch(() => {}); erreurs.length = n; }   // about:blank n'est pas l'app (les scripts d'init du banc y lisent localStorage, refusé)
    // (le reste du parcours repart d'une page neuve pour les autres scénarios)
    return { page, ctx, erreurs, url };
  } catch (e) { dit(false, `${nom} : parcours interrompu`, String(e && e.message || e).slice(0, 400)); try { await page.screenshot({ path: path.join(SHOTS, `${nom}-echec.png`) }); } catch (_) {} return { page, ctx, erreurs, url, casse: true }; }
}

// ── La publication : les prêts seulement, une fois ; plafonds ; extension éteinte ; compte interdit ──
async function publication(browser, { nom, largeur, tactile, sombre }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, deviceScaleFactor: VIDEO ? 2 : 1, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light',
    ...(VIDEO ? { recordVideo: { dir: VIDEO, size: { width: largeur, height: 844 } } } : {}) });
  await routerOrt(ctx);
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const base = `http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=${VIDEO ? 600 : 100}${ORT ? '' : '&masque=forme'}${sombre ? '&theme=dark' : ''}`;
  const preparer = async (q, n, reglage) => {
    await page.goto(base + (q || '')); await page.waitForSelector('[data-se-fichiers]');
    if (reglage) await page.evaluate((r) => { localStorage.setItem('vrm_serie_reglage', JSON.stringify(r)); }, reglage); else await page.evaluate(() => localStorage.removeItem('vrm_serie_reglage'));
    await page.reload(); await page.waitForSelector('[data-se-fichiers]');
    await choisirPhotos(page, n);
    await toucher(page, tactile, '[data-se-lancer]');
    await page.waitForSelector('[data-se-prog-fini="1"]', { state: 'attached', timeout: 240000 });   // (28 déc.) la barre finie se range (ms-cache) : elle est là, plus visible
    await att(page, () => ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), 60000);
  };
  try {
    // G. 12 photos ⇒ 12 articles ; 3 confirmés ⇒ « Tout publier (3) » ⇒ 3 tâches, 3 N° neufs, originaux gardés ; les 9 autres restent
    const N = VIDEO ? 6 : 12;
    await preparer(VIDEO ? '' : '', N, VIDEO ? { fondPropre: true, preset: 'beton', fond: 'beton' } : null);
    for (let i = 0; i < 3; i++) await confirmer(page, tactile, i, 55 + i * 10);
    const e1 = await etats(page);
    dit(e1.filter((e) => e === 'pret').length === 3 && e1.filter((e) => e === 'verifier').length === N - 3, `${nom} G : 3 articles relus ⇒ 3 prêts, ${N - 3} à vérifier`, e1);
    dit(await page.getAttribute('[data-se-publier]', 'data-se-publier') === '3', `${nom} G : « Tout publier (3) »`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-5-prets.png`) });
    // (22 déc., retours de Julien sur la vidéo) « Prêt » sans vert (encre + diode) ; comptes en TUILES (aucun contour) ; la dernière
    // rangée de cartes jamais sous la barre du bas (fin de défilement : son bas au-dessus du haut de la barre).
    const vis = await page.evaluate(() => {
      const teinte = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); if (!m) return null; const [r, g, b] = m.map(Number); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 24) return 'neutre'; return g === mx && g - Math.max(r, b) > 20 ? 'vert' : 'autre'; };
      const p = document.querySelector('[data-se-etat="pret"] .se-etat'); const cs = p && getComputedStyle(p);
      const ch = [...document.querySelectorAll('.se-compte-choix')].map((b) => { const c = getComputedStyle(b); return { bord: parseFloat(c.borderTopWidth) || 0, ombre: c.boxShadow, rayon: parseFloat(c.borderTopLeftRadius) || 0, h: b.getBoundingClientRect().height }; });
      const corps = document.querySelector('[data-se] .n-feuille-corps'); if (corps) corps.scrollTop = corps.scrollHeight;
      const arts = [...document.querySelectorAll('[data-se-art]')]; const dern = arts[arts.length - 1]; const pied = document.querySelector('[data-se] .n-feuille-pied');
      return { pret: cs ? [teinte(cs.color), teinte(cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'rgb(0,0,0)' : cs.backgroundColor)] : null, ch,
        bas: dern && pied ? Math.round(pied.getBoundingClientRect().top - dern.getBoundingClientRect().bottom) : null,
        marge: (() => { const g = document.querySelector('[data-se] .se-grille'); return g && pied ? [Math.round(parseFloat(getComputedStyle(g).marginBottom) || 0), Math.ceil(pied.getBoundingClientRect().height)] : null; })(),
        recouvre: corps && pied ? pied.getBoundingClientRect().top < corps.getBoundingClientRect().bottom - 1 : null };
    });
    dit(vis.pret && !vis.pret.includes('vert'), `${nom} : « Prêt » sans vert (encre + diode)`, vis.pret);
    // (28 déc.) Depuis la refonte de la masse du 27 déc. (src/masse/masse-refonte.css, Julien : « c'est pas comme le reste de l'application »),
    // les comptes sont des cases encadrées d'UN filet (rayon 8), comme les autres choix : jamais une pilule, jamais une ombre portée, toutes pareilles.
    dit(vis.ch.length >= 1 && vis.ch.every((x) => x.bord <= 1 && !/inset/.test(x.ombre) && x.rayon >= 6 && x.rayon <= 12 && x.rayon < x.h / 2 && x.rayon === vis.ch[0].rayon), `${nom} : comptes en cases (un filet au plus, rayon 6–12, jamais une pilule)`, vis.ch);
    // (28 déc.) La refonte du 27 déc. pose le pied HORS du défilement (marge de grille 16 px) : la règle reste « défilé jusqu'au bout, la
    // dernière carte finit au-dessus du haut de la barre » ; la marge n'égale la barre que si la barre recouvre le défilement.
    dit(vis.bas != null && vis.bas >= 0 && vis.marge && (vis.recouvre ? Math.abs(vis.marge[0] - vis.marge[1]) <= 2 : true), `${nom} : la dernière carte finit au-dessus de la barre (défilé jusqu'au bout)`, vis);
    await page.evaluate(() => { const c = document.querySelector('[data-se] .n-feuille-corps'); if (c) c.scrollTop = 0; });
    await lent(800);
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, () => window.__crees.length === 3 && [...document.querySelectorAll('[data-se-etat="envoye"]')].length === 3, 30000);
    const r = await page.evaluate(() => ({ jobs: Object.values(window.__file().jobs), crees: window.__crees, orig: window.__originaux }));
    dit(r.jobs.length === 3 && r.jobs.every((j) => j.site === 'vinted' && j.etat === 'attente' && j.compte === '111' && !j.attendre), `${nom} G : 3 tâches dans la file, au nom du compte choisi, maintenant`, r.jobs);
    const nums = r.crees.map((c) => c.numero);
    dit(new Set(nums).size === 3 && nums.every((n) => Number(n) > 230), `${nom} G : 3 N° neufs, jamais un ancien`, nums);
    dit(r.crees.every((c) => c.photos >= 1 && c.photos === c.photosTraitees), `${nom} G : les photos TRAITÉES partent (JPEG)`, r.crees);
    dit(r.orig.length === 3 && r.orig.every((o) => o.n >= 1 && o.ids.every((id) => /-orig-/.test(id))), `${nom} G : les originaux gardés dans chaque dossier`, r.orig);
    const e2 = await etats(page);
    dit(e2.filter((e) => e === 'envoye').length === 3 && e2.filter((e) => e === 'verifier').length === N - 3, `${nom} G : les « à vérifier » ne sont pas partis`, e2);
    dit(await page.getAttribute('[data-se-publier]', 'data-se-publier') === '0', `${nom} G : plus rien à publier (jamais deux fois)`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-6-envoyes.png`) });
    await page.waitForTimeout(400);   // la fin du « chargement » du bouton
    await visuels(page, nom, 'envoyés');
    if (VIDEO) { await lent(2500); return { ctx, erreurs }; }

    // P. File presque pleine (195 / 200) : 12 prêts ⇒ 5 envoyés, 7 dits « attendent de la place »
    await preparer('&filePleine=195', 12, null);
    for (let i = 0; i < 12; i++) await confirmer(page, tactile, i, 40 + i);
    dit(await page.getAttribute('[data-se-publier]', 'data-se-publier') === '12', `${nom} P : 12 prêts`);
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, () => !!document.querySelector('[data-se-dit]'), 20000);
    const p = await page.evaluate(() => ({ jobs: Object.keys(window.__file().jobs).length, crees: window.__crees.length, envoyes: document.querySelectorAll('[data-se-etat="envoye"]').length, prets: document.querySelectorAll('[data-se-etat="pret"]').length }));
    dit(p.jobs === 200 && p.crees === 5 && p.envoyes === 5 && p.prets === 7, `${nom} P : la file ne dépasse jamais 200 (5 envoyés, 7 restent prêts)`, p);
    // (28 déc.) Une file pleine de publications FINIES ne bloque plus (27 déc., `faPlace`) : les 12 partent, les plus anciennes finies sortent.
    await preparer('&filePleine=195&pleineFaite=1', 12, null);
    for (let i = 0; i < 12; i++) await confirmer(page, tactile, i, 40 + i);
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, () => [...document.querySelectorAll('[data-se-etat="envoye"]')].length === 12 || !!document.querySelector('[data-se-dit]'), 30000).catch(() => {});
    const pf = await page.evaluate(() => { const j = Object.values(window.__file().jobs); return { jobs: j.length, attente: j.filter((x) => x.etat === 'attente').length, crees: window.__crees.length, envoyes: document.querySelectorAll('[data-se-etat="envoye"]').length }; });
    dit(pf.jobs === 200 && pf.attente === 12 && pf.crees === 12 && pf.envoyes === 12, `${nom} P : une file de publications finies ne bloque pas (12 envoyés, 200 lignes au plus)`, pf);
    // P. File pas lue ⇒ rien écrit, rien réservé
    await preparer('&fileKo=1', 2, null);
    for (let i = 0; i < 2; i++) await confirmer(page, tactile, i, 50);
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, () => !!document.querySelector('[data-se-dit]'), 20000);
    const k = await page.evaluate(() => ({ ecr: window.__ecritures, crees: window.__crees.length }));
    dit(k.ecr === 0 && k.crees === 0, `${nom} P : file pas lue ⇒ rien d'écrit, aucun N° réservé`, k);
    // E. Extension pas connectée ⇒ « plus tard » (la tâche attend SON accord) ; compte restreint ⇒ rien
    await preparer('', 1, null);
    await page.evaluate(() => { window.__verdict = { ok: false, raison: 'aucune' }; });
    await confirmer(page, tactile, 0, 50);
    await toucher(page, tactile, '[data-se-publier]');
    // (1er janv.) La fiche et son N° sont écrits AVANT la file (src/masse/journal.js, exprès : une coupure ne recrée rien) : lire la file dès
    // la fiche créée tombait entre les deux (rouge au hasard). On attend la réponse de l'écran, puis la file ET ce que l'écran en dit.
    await att(page, () => !!document.querySelector('[data-ms-fermer-fini]') && Object.keys(window.__file().jobs).length > 0 && /attend/.test(document.querySelector('[data-ms-cases]').getAttribute('data-ms-cases')), 20000).catch(() => {});
    const t = await page.evaluate(() => Object.values(window.__file().jobs));
    dit(t.length === 1 && t[0].attendre === true, `${nom} E : extension éteinte ⇒ enregistré, il attend`, t);
    const te = await page.evaluate(() => ({ cases: (document.querySelector('[data-ms-cases]') || { getAttribute: () => '' }).getAttribute('data-ms-cases'), pied: (document.querySelector('[data-se] .n-feuille-pied') || {}).innerText || '' }));
    dit(te.cases === 'attend:1' && !/tout seul|partent/.test(te.pied) && /Ouvre Vinted|ouvre Vinted/.test(te.pied), `${nom} E : l'écran dit qu'il attend l'extension, jamais « ça continue tout seul »`, te);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-12-eteinte.png`) });
    await preparer('', 1, null);
    await page.evaluate(() => { window.__verdict = { ok: false, raison: 'restreint' }; });
    await confirmer(page, tactile, 0, 50);
    await toucher(page, tactile, '[data-se-publier]');
    await att(page, () => !!document.querySelector('[data-se-dit]'), 20000);
    const z = await page.evaluate(() => ({ jobs: Object.keys(window.__file().jobs).length, crees: window.__crees.length }));
    dit(z.jobs === 0 && z.crees === 0, `${nom} E : compte interdit ⇒ rien n'est envoyé ni réservé`, z);
  } catch (e) { dit(false, `${nom} : publication interrompue`, String(e && e.message || e).slice(0, 400)); try { await page.screenshot({ path: path.join(SHOTS, `${nom}-echec-pub.png`) }); } catch (_) {} }
  return { ctx, erreurs };
}

// ── (22 déc., publication-programmee) PROGRAMMER : jour, début, plage, espacement ; l'aperçu = ce qui est écrit ; la file visible,
//    annuler, maintenant, continuer après la plage ; tuiles + diode (aucune pilule) ; le bas jamais sous la barre.
async function programmation(browser, { nom, largeur, tactile, sombre }) {
  const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light' });
  await routerOrt(ctx);
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=80${ORT ? '' : '&masque=forme'}${sombre ? '&theme=dark' : ''}`); await page.waitForSelector('[data-se-fichiers]');
    await page.evaluate(() => localStorage.removeItem('vrm_serie_reglage')); await page.reload(); await page.waitForSelector('[data-se-fichiers]');
    await choisirPhotos(page, 3);
    await toucher(page, tactile, '[data-se-lancer]');
    await page.waitForSelector('[data-se-prog-fini="1"]', { state: 'attached', timeout: 240000 });   // (28 déc.) la barre finie se range (ms-cache) : elle est là, plus visible
    await att(page, () => ![...document.querySelectorAll('[data-se-art]')].some((e) => ['attente', 'traitement', 'analyse'].includes(e.getAttribute('data-se-etat'))), 60000);
    for (let i = 0; i < 3; i++) await confirmer(page, tactile, i, 50 + i * 5);
    dit(await page.getAttribute('[data-se-ouvrir-prog]', 'data-se-ouvrir-prog').catch(() => null) === '3', `${nom} R : 3 prêts ⇒ « Programmer » à côté de « Tout publier (3) »`);
    // États en texte + diode : aucune capsule (fond, rayon) sur aucun état
    const caps = await page.evaluate(() => [...document.querySelectorAll('.se-etat')].map((e) => { const c = getComputedStyle(e); return { fond: c.backgroundColor, rayon: parseFloat(c.borderTopLeftRadius) || 0, diode: parseFloat(getComputedStyle(e, '::before').width) || 0 }; }));
    dit(caps.length >= 3 && caps.every((c) => /rgba\(0, 0, 0, 0\)|transparent/.test(c.fond) && c.rayon === 0 && c.diode === 6), `${nom} R : chaque état = texte + diode 6 px, aucune capsule`, caps.slice(0, 3));
    await page.screenshot({ path: path.join(SHOTS, `${nom}-7-prets-programmer.png`) });
    await toucher(page, tactile, '[data-se-ouvrir-prog]');
    await page.waitForSelector('[data-se-programmer="3"]');
    const t0 = await page.evaluate(() => Date.now());
    const heures = async () => page.evaluate(() => [...document.querySelectorAll('[data-se-prog-h]')].map((e) => Number(e.getAttribute('data-se-prog-h'))));
    let h = await heures();
    const ec = h.slice(1).map((x, i) => x - h[i]);
    dit(h.length === 3 && h[0] >= t0 + 60000 && ec.every((e) => e >= 60000 && e <= 120000), `${nom} R : par défaut, au hasard 1 à 2 min, au moins 1 min devant soi`, { d: h[0] - t0, ec });
    const tuiles = await page.evaluate(() => [...document.querySelectorAll('.se-tuile')].map((b) => { const c = getComputedStyle(b); return { bord: parseFloat(c.borderTopWidth) || 0, rayon: parseFloat(c.borderTopLeftRadius) || 0, h: b.getBoundingClientRect().height }; }));
    dit(tuiles.length >= 9 && tuiles.every((x) => x.bord === 0 && x.rayon >= 10 && x.rayon <= 12 && x.h >= 44), `${nom} R : jours et espacement en tuiles (rayon 10–12, aucun contour, 44 px)`, tuiles.slice(0, 3));
    await page.screenshot({ path: path.join(SHOTS, `${nom}-8-programmer.png`) });
    await visuels(page, nom, 'programmer');
    // Fixe, toutes les 5 min
    await toucher(page, tactile, '[data-se-prog-mode="fixe"]');
    await page.fill('[data-se-prog-min]', '5');
    h = await heures();
    dit(h.length === 3 && h[1] - h[0] === 300000 && h[2] - h[1] === 300000, `${nom} R : fixe 5 min ⇒ l'aperçu suit`, h);
    // Une plage trop courte ⇒ dit, et rien ne se programme
    await toucher(page, tactile, '[data-se-prog-plage]');
    const debut = await page.inputValue('[data-se-prog-debut]');
    const [hh, mm] = debut.split(':').map(Number); const fin = new Date(2026, 0, 1, hh, mm + 6); const finTxt = String(fin.getHours()).padStart(2, '0') + ':' + String(fin.getMinutes()).padStart(2, '0');
    await page.fill('[data-se-prog-fin]', finTxt);
    dit(await page.getAttribute('[data-se-prog-raison]', 'data-se-prog-raison').catch(() => '') === 'plage-courte' && await page.getAttribute('[data-se-programmer-ok]', 'data-se-programmer-ok') === '0', `${nom} R : plage de 6 min pour 3 articles toutes les 5 min ⇒ dit, rien à programmer`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-9-plage-courte.png`) });
    await toucher(page, tactile, '[data-se-prog-plage]');
    h = await heures();
    await toucher(page, tactile, '[data-se-programmer-ok]');
    await page.waitForSelector('[data-se-file="3"]', { timeout: 20000 });
    const jobs = await page.evaluate(() => Object.entries(window.__file().jobs).map(([cle, j]) => ({ cle, ...j })).sort((a, b) => a.prog.a - b.prog.a));
    dit(jobs.length === 3 && jobs.every((j, i) => j.prog && j.prog.a === h[i] && j.compte === '111' && j.attendre === true && j.etat === 'attente') && jobs[1].prog.e === 300000, `${nom} R : 3 tâches écrites à l'heure de l'aperçu, au compte choisi, l'écart gardé`, jobs.map((j) => [j.prog && j.prog.a - h[0], j.compte, j.attendre]));
    dit(await page.evaluate(() => window.__crees.length) === 3, `${nom} R : 3 N° réservés (un par article)`);
    const rang = await page.evaluate(() => [...document.querySelectorAll('[data-se-file-l]')].map((e) => e.getAttribute('data-se-file-etat')));
    dit(rang.join() === 'programmee,programmee,programmee', `${nom} F : la file visible, chaque entrée « programmée »`, rang);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-10-file.png`) });
    await visuels(page, nom, 'file');
    // Annuler la 1re ; la 2e maintenant
    await toucher(page, tactile, `[data-se-annuler="${jobs[0].cle}"]`);
    await page.waitForFunction((c) => (window.__file().jobs[c] || {}).etat === 'annule', jobs[0].cle, { timeout: 10000 }).catch(() => {});
    dit(await page.evaluate((c) => (window.__file().jobs[c] || {}).etat, jobs[0].cle) === 'annule' && await page.getAttribute(`[data-se-file-l="${jobs[0].cle}"]`, 'data-se-file-etat').catch(() => '') === 'annulee', `${nom} F : « Annuler » : la tâche est annulée, dit dans la file`);
    await toucher(page, tactile, `[data-se-maintenant="${jobs[1].cle}"]`);
    await page.waitForTimeout(300);
    const j1 = await page.evaluate((c) => window.__file().jobs[c].prog, jobs[1].cle);
    dit(j1 && Math.abs(j1.a - Date.now()) < 10000 && j1.e === 0, `${nom} F : « Maintenant » : elle part dès que l'extension la voit`, j1);
    // Plage passée sur la 3e ⇒ « Continuer » : elle repart dans 1 min, plage levée
    await page.evaluate((c) => { window.__fileMaj((j) => { j[c].prog = { ...j[c].prog, a: Date.now() - 600000, j: Date.now() - 60000 }; return j; }); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); }, jobs[2].cle);
    await page.waitForSelector('[data-se-plage-passee="1"]', { timeout: 10000 }).catch(() => {});
    dit(!!(await page.$('[data-se-plage-passee="1"]')), `${nom} F : plage passée ⇒ VRM demande (Continuer / Tout annuler)`);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-11-plage-passee.png`) });
    await toucher(page, tactile, '[data-se-continuer]');
    await page.waitForTimeout(300);
    const j2 = await page.evaluate((c) => window.__file().jobs[c].prog, jobs[2].cle);
    dit(j2 && j2.j === 0 && j2.a > Date.now() + 30000 && j2.a < Date.now() + 70000, `${nom} F : « Continuer » : repart dans 1 min, plage levée`, j2);
    // Le bas de la file jamais sous la barre du bas
    const bas = await page.evaluate(() => { const c = document.querySelector('[data-se] .n-feuille-corps'); if (c) c.scrollTop = c.scrollHeight; const l = [...document.querySelectorAll('[data-se-file-l]')].pop(); const p = document.querySelector('[data-se] .n-feuille-pied'); return l && p ? Math.round(p.getBoundingClientRect().top - l.getBoundingClientRect().bottom) : null; });
    dit(bas != null && bas >= 0, `${nom} F : la dernière entrée finit au-dessus de la barre du bas`, bas);
  } catch (e) { dit(false, `${nom} : programmation interrompue`, String(e && e.message || e).slice(0, 400)); try { await page.screenshot({ path: path.join(SHOTS, `${nom}-echec-prog.png`) }); } catch (_) {} }
  return { ctx, erreurs };
}

async function lancer(mutation) {
  rouges = 0; verts = 0;
  await construire(mutation);
  const serveur = await servir();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const tailles = (process.env.BANC_LARGEURS || (VIDEO ? '390-clair' : '390-clair,1512-sombre')).split(',');
    for (const t of tailles) {
      const [l, th] = t.split('-'); const conf = { nom: (VIDEO ? 'video-' : '') + t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre' };
      if (!process.env.SEULEMENT || process.env.SEULEMENT === 'parcours') { const r = await parcours(browser, conf); dit(!r.erreurs.length, `${conf.nom} : aucune erreur de page (parcours)`, r.erreurs); await r.ctx.close(); }
      if (!process.env.SEULEMENT || process.env.SEULEMENT === 'publication') { const r = await publication(browser, conf); dit(!r.erreurs.length, `${conf.nom} : aucune erreur de page (publication)`, r.erreurs); await r.ctx.close(); }
      if (!VIDEO && (!process.env.SEULEMENT || process.env.SEULEMENT === 'programmation')) { const r = await programmation(browser, conf); dit(!r.erreurs.length, `${conf.nom} : aucune erreur de page (programmation)`, r.erreurs); await r.ctx.close(); }
    }
  } finally { await browser.close(); serveur.close(); }
  return rouges;
}

(async () => {
  if (!PROUVE) {
    const r = await lancer(null);
    console.log(`\n${r ? '❌' : '✅'} publier-serie : ${verts} verts, ${r} rouge(s) — captures ${SHOTS}${VIDEO ? ' — vidéo ' + VIDEO : ''}`);
    fs.rmSync(DOSSIER, { recursive: true, force: true });
    process.exit(r ? 1 : 0);
  }
  let manque = 0;
  // `MUTATIONS=a,b` : seulement celles-là (un lot qui n'a touché que leur règle)
  for (const m of Object.keys(MUTATIONS).filter((k) => !process.env.MUTATIONS || process.env.MUTATIONS.split(',').includes(k))) {
    let r = 0; try { r = await lancer(m); } catch (e) { r = -1; console.log('  ⚠️ ' + m + ' : ' + String(e.message).slice(0, 200)); }
    console.log(`  ${r > 0 ? '✅' : '❌'} mutation « ${m} » : ${r > 0 ? r + ' rouge(s)' : 'le banc reste vert'}`);
    if (!(r > 0)) manque++;
  }
  fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(manque ? `\n❌ ${manque} mutation(s) passent` : '\n✅ chaque mutation rougit le banc');
  process.exit(manque ? 1 : 0);
})();
