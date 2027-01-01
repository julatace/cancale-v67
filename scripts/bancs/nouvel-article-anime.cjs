// ═══════════════════════════════════════════════════════════
//  BANC — « NOUVEL ARTICLE » : LE ROBOT QUI REMPLIT SOUS SES YEUX (23 déc. 2026, lot nouvel-article-anime)
//  Julien (23 déc.) : « c'est pas hyper clair », « une animation avec le robot qui remplit tout, en continuité », « qu'on voit
//  toutes les photos », « qu'on puisse interrompre et qu'après il puisse reprendre automatiquement », « pour les états, mets
//  d'office très bon état, sois tolérant ».
//  La VRAIE feuille (`Creer` global, src/enAttente/EnAttente.jsx) bâtie par outils/en-attente/preparer.jsx sur une base INVENTÉE,
//  des photos INVENTÉES ; 390 × 844 tactile (agent iPhone, les règles) et 1512 × 900 (l'IA de Chrome SIMULÉE, qui LIT « Bon état »
//  sans aucun défaut), clair et sombre, plus 390 mouvement réduit. Jugé par attributs et valeurs, jamais un libellé :
//   G. la galerie : TOUTES les photos (data-na-galerie = 3), la principale en premier ; toucher une vignette la met en principale ;
//   T. la lecture des photos est une REQUÊTE TENUE (le catalogue de Vinted, route tenue par le banc) : pendant, le robot REGARDE
//      (balayage, sauf mouvement réduit), « Pause » au pied, aucun champ écrit ;
//   I. INTERROMPRE pendant : il touche le titre ⇒ le robot s'arrête SUR le titre ; il l'écrit ; la requête relâchée, la file est
//      prête et RIEN n'est écrit tant qu'il est en pause ;
//   B. le BROUILLON : la feuille fermée puis rouverte ⇒ « repris », même étape, SES photos (3), SON titre, la pause gardée ;
//   R. REPRENDRE : « Continuer » ⇒ le robot écrit chaque champ, un par un, dans l'ordre de la file, lettre à lettre (jamais en
//      mouvement réduit), SON titre jamais réécrit ; fini ⇒ « Continuer » (le plein) ;
//   E. l'ÉTAT par défaut « Très bon état » (390 : aucune lecture d'état ; 1512 : l'IA lisait « Bon état » sans défaut) ;
//   F. « Refaire ce champ » relance le titre SEUL ; la fiche créée porte l'état et le titre ; le brouillon est effacé ; rouverte, la
//      feuille repart de zéro.
//  `--prouve` : le banc construit le code d'AVANT (la base de la branche) puis chaque MUTATION (ecrase, pause-ignoree,
//  sans-brouillon, etat-strict, sans-galerie) — chacun DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire) — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8967;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-nouvel-article-anime');
const DOSSIER = path.join(os.tmpdir(), 'banc-nouvel-article-anime-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MON_TITRE = 'Mon titre à moi';
// (23 déc.) SA marque est DIFFÉRENTE de ce que l'analyse rend (« Nike », sûre) : seul un champ où l'analyse dit autre chose
// que lui prouve « jamais écraser sa saisie » (le titre, l'analyse le rend tel quel : un écrasement ne s'y voit pas).
const MA_MARQUE = 'Adidas';

// Un PNG INVENTÉ : un fond clair, un objet gris (la teinte varie par photo pour les distinguer).
function png(seed, w = 360, h = 450) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w * 0.34), dy = (y - h / 2) / (h * 0.22); const dans = dx * dx + dy * dy < 1;
    const v = dans ? 80 + seed * 18 + 14 * Math.sin((x + seed * 7) / 9) : 238 - (y / h) * 18; const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v; raw[i + 1] = v; raw[i + 2] = dans ? v + 4 : v - 2; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });

// Les MUTATIONS : la règle réaffaiblie dans le vrai code (le texte visé DOIT exister).
const MUTATIONS = {
  ecrase: { fichier: 'src/enAttente/EnAttente.jsx', de: "    if (R.touches.has(k)) return false;\n    if (String(refV.current[k] || '').trim() && !R.refaire.has(k)) return false;\n", vers: '',
    et: [{ fichier: 'src/enAttente/EnAttente.jsx', de: "ORDRE_ANALYSE.filter((k) => props[k] && !String(refV.current[k] || '').trim() && !refRb.current.touches.has(k))", vers: 'ORDRE_ANALYSE.filter((k) => props[k])' },
      { fichier: 'src/enAttente/robotRemplit.js', de: '    if (touches.has(x.cle) || faits.has(x.cle)) continue;\n    if (s(v[x.cle]) && !refaire.has(x.cle)) continue;\n', vers: '    if (faits.has(x.cle)) continue;\n' }] },
  'pause-ignoree': { fichier: 'src/enAttente/EnAttente.jsx', de: "        if (R.pause) { etatRb({ etat: 'pause', cle: '', texte: '', pauseSur: R.pauseSur }); return; }", vers: '' },
  'sans-brouillon': { fichier: 'src/enAttente/EnAttente.jsx', de: '    const b = lireBrouillon(); if (!brouillonUtile(b)) return false;', vers: '    const b = null; if (!brouillonUtile(b)) return false;' },
  'etat-strict': { fichier: 'src/publier/etatTolerant.js', de: "  return { valeur: ETAT_PAR_DEFAUT, sur: true, par: 'regles',", vers: "  if (p) return { valeur: p, sur: false, par: 'ia' }; return { valeur: '', sur: false, par: 'regles'," },
  'sans-deja': { fichier: 'src/enAttente/SourcesPhotos.jsx', de: "    const f = x && x.fiche; if (!f || !f.numero || !onArticle) return;", vers: '    return;' },
  'sans-galerie': { fichier: 'src/enAttente/Remplissage.jsx', de: '      {autres.map((p, i) => (', vers: '      {[].map((p, i) => (' },
};
function construire({ ancien = false, mutation = '' } = {}) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  let base = null;
  if (ancien) { try { base = execFileSync('git', ['merge-base', 'HEAD', 'origin/claude/train-app-6-23dec'], { cwd: RACINE, encoding: 'utf8' }).trim(); } catch (_) { base = 'origin/main'; } }
  const montre = (f) => execFileSync('git', ['show', `${base}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const remplace = {};
  if (ancien) for (const f of ['src/enAttente/EnAttente.jsx', 'src/enAttente/FicheGuidee.jsx', 'src/publier/annonceVinted.js']) remplace[path.join(RACINE, f)] = montre(f);
  // Une mutation peut toucher plusieurs endroits (`et`) : la règle tenue À DEUX niveaux (la règle pure ET la garde de l'écran).
  if (mutation) for (const M of [MUTATIONS[mutation], ...(MUTATIONS[mutation].et || [])]) { const f = path.join(RACINE, M.fichier); const t = remplace[f] || fs.readFileSync(f, 'utf8'); if (!t.includes(M.de)) throw new Error('mutation introuvable : ' + mutation); remplace[f] = t.replace(M.de, M.vers); }
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onLoad({ filter: /\.(jsx?|cjs)$/ }, (a) => (remplace[a.path] != null ? { contents: remplace[a.path], loader: 'jsx', resolveDir: path.dirname(a.path) } : undefined));
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/v1/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Ce que montre la feuille ouverte.
const ETAT = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = f ? (f.closest('[role="dialog"]') || f) : document.body;
  const vis = (e) => e && e.getClientRects().length > 0;
  const et = box.querySelector('[data-na-etape]'); const rb = box.querySelector('[data-na-robot-etat]'); const g = box.querySelector('[data-na-galerie]');
  const val = (k) => { const e = box.querySelector(`[data-na-saisie="${k}"]`); return e ? e.value : null; };
  const choisi = (k) => { const e = box.querySelector(`[data-na-choix="${k}"][aria-checked="true"]`); return e ? e.getAttribute('data-na-valeur') : ''; };
  const texte = (box.innerText || '').replace(/\s+/g, ' ');
  return {
    ouverte: !!f, etape: et ? et.getAttribute('data-na-etape') : null, n: et ? Number(et.getAttribute('data-na-etape-n')) : 0, total: et ? Number(et.getAttribute('data-na-etape-total')) : 0,
    robot: rb ? { etat: rb.getAttribute('data-na-robot-etat'), champ: rb.getAttribute('data-na-robot-champ'), fait: Number(rb.getAttribute('data-na-robot-fait')), total: Number(rb.getAttribute('data-na-robot-total')) } : null,
    galerie: g ? Number(g.getAttribute('data-na-galerie')) : 0, principale: (box.querySelector('[data-na-principale]') || { getAttribute: () => null }).getAttribute('data-na-principale'),
    vignettes: [...box.querySelectorAll('[data-na-vignette]')].map((e) => e.getAttribute('data-na-vignette')),
    balayage: !!box.querySelector('.na-galerie .na-balayage'), tampon: !!box.querySelector('.na-galerie [data-na-tampon]'),
    pause: vis(box.querySelector('[data-na-pause]')), reprendre: vis(box.querySelector('[data-na-reprendre][data-n-variante="plein"]')),
    continuer: vis(box.querySelector('[data-na-continuer="details"][data-n-variante="plein"]')),
    pleins: [...box.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length,
    remplis: [...box.querySelectorAll('[data-na-champ][data-na-rempli]')].map((e) => e.getAttribute('data-na-champ')),
    verifier: [...box.querySelectorAll('[data-na-champ][data-na-verifier]')].map((e) => e.getAttribute('data-na-champ')),
    titre: val('titre'), marque: val('marque'), description: val('description'), etat: choisi('etat'), couleur: choisi('couleur'),
    categorie: ((box.querySelector('[data-na-ouvrir="categorie"]') || {}).textContent || '').trim(),
    reprise: vis(box.querySelector('[data-na-reprise]')), refaire: [...box.querySelectorAll('[data-na-refaire]')].map((e) => e.getAttribute('data-na-refaire')),
    ia: /(^|[^\p{L}])(IA|AI)([^\p{L}]|$)/u.test(texte), clesBrutes: (texte.match(/\bna\.[a-z]+\.[a-zA-Z]+\b/g) || []).slice(0, 4),
    debord: document.scrollingElement.scrollWidth - innerWidth,
  };
};
// Le journal du robot : chaque champ qu'il écrit (ordre) et chaque valeur PARTIELLE vue dans ce champ (lettre à lettre).
const ESPION = () => {
  window.__rbJournal = { ordre: [], partiels: 0 };
  const obs = new MutationObserver(() => {
    const e = document.querySelector('[data-na-robot-ecrit="1"]'); if (!e) return;
    const k = e.getAttribute('data-na-champ'); const J = window.__rbJournal;
    if (J.ordre[J.ordre.length - 1] !== k) J.ordre.push(k);
    const s = e.querySelector('input, textarea'); if (s && s.value && e.getAttribute('data-vu') !== s.value) { e.setAttribute('data-vu', s.value); J.partiels++; }
  });
  obs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
};
const CIBLES = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = f ? (f.closest('[role="dialog"]') || f) : document.body; const out = [];
  for (const el of box.querySelectorAll('[data-na-flux] button, [data-na-flux] input:not([type="file"]):not([hidden]), [data-na-flux] textarea')) {
    const b = el.getBoundingClientRect(); if (b.width <= 1 || b.bottom < 0 || b.top > innerHeight || el.closest('[hidden],[aria-hidden="true"],.n-pourquoi')) continue;
    if (el.matches('input[type="checkbox"]')) continue;
    if (b.height < 43.5 || b.width < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return out;
};
const ORDRE_ROBOT = ['titre', 'description', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'motsCles', 'colis'];

// S. (23 déc., créer-une-annonce — Julien : « avec des photos de la galerie, des photos à prendre ou les articles qu'on a déjà pris
// en photo dans VRM ») La 1re étape : TROIS tuiles égales, entières, dans le premier écran ; « Déjà photographiés » montre les
// ARTICLES du Studio (une fiche avec son N°, jamais une photo seule) et choisir l'un reprend SA fiche (son N°, son titre).
async function passeSources(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme, ...(tactile ? { userAgent: UA_IPHONE } : {}) });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`; const toucher = (sel) => (tactile ? page.tap(sel) : page.click(sel));
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1&deja=1`);
  await page.waitForSelector('nav[data-n-onglets] [data-nav-plus]', { timeout: 15000 });
  await toucher('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(350);
  await toucher('[data-nv-action="preparer"]'); await page.waitForSelector('[data-na-sources]', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(600);
  const t = await page.evaluate(() => [...document.querySelectorAll('[data-na-sources] [data-na-source]')].filter((b) => b.getClientRects().length).map((b) => {
    const q = b.getBoundingClientRect(); return { s: b.getAttribute('data-na-source'), w: Math.round(q.width), h: Math.round(q.height), haut: Math.round(q.top), bas: Math.round(q.bottom), texte: (b.innerText || '').replace(/\s+/g, ' ').trim() }; }));
  const egales = t.length === 3 && Math.max(...t.map((x) => x.w)) - Math.min(...t.map((x) => x.w)) <= 2 && Math.max(...t.map((x) => x.h)) - Math.min(...t.map((x) => x.h)) <= 2;
  dit(egales && t.map((x) => x.s).join(',') === 'galerie,prendre,vrm' && t.every((x) => x.h >= 44 && x.haut >= 0 && x.bas <= hauteur && x.texte.length > 3),
    `${nom} S. trois tuiles égales (Galerie · Prendre des photos · Déjà photographiés), entières dans le premier écran`, t);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `0-sources-${nom}.png`) });
  await toucher('[data-na-source="vrm"]').catch(() => {});
  await page.waitForSelector('[data-na-deja] [data-stu-prep-ligne]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const lignes = await page.evaluate(() => [...document.querySelectorAll('[data-na-deja] [data-stu-prep-ligne]')].map((e) => e.getAttribute('data-stu-prep-ligne')));
  dit(lignes.includes('230') && lignes.every((n) => n && n.trim()), `${nom} S. « Déjà photographiés » liste les ARTICLES du Studio, chacun par son N°`, lignes);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `0-deja-${nom}.png`) });
  await page.locator('[data-na-deja] [data-stu-prep-ligne="230"]').first().click({ timeout: 6000 }).catch(() => {});
  await page.waitForSelector('[data-na-existant]', { timeout: 8000 }).catch(() => {});
  const ex = await page.evaluate(() => { const e = document.querySelector('[data-na-existant]'); return e ? e.getAttribute('data-na-existant') : null; });
  dit(ex === '230', `${nom} S. choisir l'article reprend SA fiche (N° 230 gardé, pas un N° neuf)`, ex);
  dit(!erreurs.length, `${nom} S. aucune erreur de page`, erreurs);
  await ctx.close();
}

async function passe(nav, { largeur, hauteur, tactile, theme, ia = false, reduit = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme,
    reducedMotion: reduit ? 'reduce' : 'no-preference', ...(tactile ? { userAgent: UA_IPHONE } : {}) });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}${ia ? '-ia' : ''}${reduit ? '-reduit' : ''}`;
  const toucher = (sel) => (tactile ? page.tap(sel) : page.click(sel));
  const etat = () => page.evaluate(ETAT);
  const ouvrir = async () => {
    await toucher('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(350);
    await toucher('[data-nv-action="preparer"]'); await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(600);
    // (30 déc., studiofix) L'annonce commencée n'est plus reprise d'office : elle est PROPOSÉE ; il touche « Reprendre ».
    if (await page.$('[data-na-offre-reprendre]')) { await toucher('[data-na-offre-reprendre]'); await page.waitForTimeout(600); }
  };
  const fermer = async () => { await page.click('.n-feuille-croix').catch(() => {}); await page.waitForFunction(() => ![...document.querySelectorAll('[data-ea-creer]')].some((e) => e.getBoundingClientRect().height > 0), null, { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(400); };
  const photo = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${nom}.png`), timeout: 90000 }).catch(() => console.log("  ℹ️  capture pas prise : " + n)); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1${ia ? '&ia=1&iams=300&plan=pro&etatia=' + encodeURIComponent('Bon état') : ''}`);
  await page.waitForSelector('nav[data-n-onglets] [data-nav-plus]', { timeout: 15000 });
  await ouvrir();
  let e = await etat();
  dit(e.etape === 'photos' && e.total === 5, `${nom} un parcours en 5 étapes, il commence aux photos`, { etape: e.etape, total: e.total });
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2), fichier(3)]);
  await page.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '3'; }, null, { timeout: 12000 }).catch(() => {});

  // T. La lecture est une REQUÊTE TENUE : le catalogue de Vinted lu par l'analyse, tenu jusqu'au geste.
  let relacher = null; let tenue = false;
  const tenir = new Promise((ok) => { relacher = ok; });
  await page.route('**/rest/v1/app_data?id=eq.vinted_catalogue*', async (r) => { tenue = true; await tenir; await r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }).catch(() => {}); });
  await toucher('[data-na-continuer="photos"]').catch(() => {});
  for (let i = 0; i < 60 && !tenue; i++) await page.waitForTimeout(100);
  await page.waitForTimeout(300);
  e = await etat();
  dit(tenue, `${nom} T. la lecture des photos attend une vraie requête (tenue par le banc)`, tenue);
  dit(e.etape === 'details' && e.n === 2 && e.robot && e.robot.etat === 'regarde' && !e.remplis.length, `${nom} T. pendant la lecture : « Les détails », le robot REGARDE, aucun champ écrit`, { etape: e.etape, robot: e.robot, remplis: e.remplis });
  dit(e.galerie === 3 && e.vignettes.length === 2 && !!e.principale, `${nom} G. la galerie montre TOUTES les photos (la principale + 2)`, { g: e.galerie, v: e.vignettes });
  dit(reduit ? !e.balayage : e.balayage, `${nom} T. la photo principale ${reduit ? 'SANS balayage (mouvement réduit)' : 'balayée pendant la lecture'}`, e.balayage);
  dit(e.pause && e.pleins === 0, `${nom} T. au pied, « Pause » (aucun plein tant qu'il lit)`, { pause: e.pause, pleins: e.pleins });
  dit(!tactile || !e.ia, `${nom} iPhone : jamais le mot « IA »`, e.ia);
  await photo('1-regarde');
  // G. Toucher une vignette la met en principale (puis on remet l'ordre).
  { const avant = e.principale; const v1 = e.vignettes[0];
    await toucher(`[data-na-vignette="${v1}"]`).catch(() => {}); await page.waitForTimeout(250);
    const g = await etat(); dit(g.principale === v1 && g.vignettes.includes(avant), `${nom} G. toucher une photo la met en principale`, { avant, v1, apres: g.principale });
    await toucher(`[data-na-vignette="${avant}"]`).catch(() => {}); await page.waitForTimeout(250); }

  // I. INTERROMPRE pendant la lecture : il touche le titre, l'écrit.
  await page.locator('[data-na-saisie="titre"]').scrollIntoViewIfNeeded().catch(() => {});
  await toucher('[data-na-saisie="titre"]').catch(() => {});
  await page.fill('[data-na-saisie="titre"]', MON_TITRE).catch(() => {});
  await page.waitForTimeout(250);
  e = await etat();
  dit(e.robot && e.robot.etat === 'pause' && e.robot.champ === 'titre' && e.reprendre && e.pleins === 1, `${nom} I. toucher le titre ARRÊTE le robot sur le titre ; « Continuer » (le seul plein)`, { robot: e.robot, reprendre: e.reprendre, pleins: e.pleins });
  await photo('2-pause');
  // Puis SA marque, toujours pendant la lecture (l'analyse rendra « Nike »).
  await page.locator('[data-na-saisie="marque"]').scrollIntoViewIfNeeded().catch(() => {});
  await page.fill('[data-na-saisie="marque"]', MA_MARQUE).catch(() => {});
  await page.waitForTimeout(150);
  relacher();
  await page.waitForFunction(() => { const r = document.querySelector('[data-na-robot-etat]'); return r && Number(r.getAttribute('data-na-robot-total')) > 0; }, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(500);
  e = await etat();
  dit(e.robot && e.robot.total > 3 && e.robot.etat === 'pause' && !e.remplis.length && e.titre === MON_TITRE, `${nom} I. la lecture finie, la file est prête (${e.robot && e.robot.total} champs) et RIEN n'est écrit pendant la pause`, { robot: e.robot, remplis: e.remplis, titre: e.titre });

  // B. LE BROUILLON : fermer, rouvrir ⇒ repris là où il était.
  await page.waitForTimeout(400);
  await fermer();
  await ouvrir();
  await page.waitForSelector('[data-na-reprise]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(500);
  e = await etat();
  dit(e.reprise && e.etape === 'details' && e.galerie === 3 && e.titre === MON_TITRE && e.robot && e.robot.etat === 'pause' && e.robot.total > 3,
    `${nom} B. rouverte : « repris », même étape, ses 3 photos, SON titre, la pause gardée`, { reprise: e.reprise, etape: e.etape, g: e.galerie, titre: e.titre, robot: e.robot });
  await photo('3-repris');
  // (27 déc., capture de Julien : photo principale grise, 200 px de vide, « champs soulignés » sans champ à l'écran) La mise en page du
  // brouillon repris : aucun trou de plus de 48 px entre deux blocs, et le premier champ se voit sans défiler.
  const COMPO = () => { const F = document.querySelector('[data-na-flux]'), c = F.closest('.n-feuille-corps') || F.parentElement; let y = null, trou = 0; for (const el of F.children) { const r = el.getBoundingClientRect(); if (r.height < 1) continue; if (y != null) trou = Math.max(trou, Math.round(r.top - y)); y = r.bottom; }
    const ch = document.querySelector('[data-na-champ]'), P = document.querySelector('.n-feuille-pied'); const vides = [...document.querySelectorAll('[data-na-galerie] img')].filter((i) => i.complete && !i.naturalWidth).length;
    const G = document.querySelector('[data-na-galerie]'); const videDansGalerie = G ? Math.round(G.getBoundingClientRect().bottom - Math.max(...[...G.children].map((x) => x.getBoundingClientRect().bottom))) : 0;
    return { trou, videDansGalerie, vides, champ: ch ? Math.round(ch.getBoundingClientRect().top) : null, bas: P ? Math.round(P.getBoundingClientRect().top) : innerHeight, large: c && c.scrollWidth - c.clientWidth }; };
  { const c = await page.evaluate(COMPO); dit(c.trou <= 48 && c.videDansGalerie <= 48 && !c.vides && c.champ != null && c.champ < c.bas, `${nom} B. mise en page : aucun trou > 48 px, aucune photo vide, le premier champ à l'écran`, c); }
  // P. LES PHOTOS PERDUES : l'iPhone a vidé les fichiers (la ligne d'IndexedDB est là, ses octets ne se lisent plus) ⇒ dit, et « Remettre ».
  await page.waitForTimeout(400); await fermer();
  // (28 déc.) le rangement de `v18-vers-ebay` : UNE entrée par photo (`p:<clé>`), ses octets ET la photo préparée. Les octets seuls partis ⇒ la
  // préparée revient, rien n'est perdu ; les deux partis ⇒ perdues, dites. Avant, un `Blob` seul (le renvoi vers un fichier) : tout était perdu.
  const abimer = (quoi) => page.evaluate((q) => new Promise((ok) => { const r = indexedDB.open('vrm-na-brouillon', 1); r.onsuccess = () => { const t = r.result.transaction('photos', 'readwrite'), m = t.objectStore('photos'), vus = []; const c = m.openCursor();
    c.onsuccess = () => { const k = c.result; if (!k) return; const x = k.value; vus.push(String(k.key).startsWith('p:') && x.octets ? x.octets.byteLength : 0); k.update({ ...x, octets: new ArrayBuffer(0), ...(q === 'tout' ? { img: '' } : {}) }); k.continue(); };
    t.oncomplete = () => { r.result.close(); ok(vus); }; }; r.onerror = () => ok([]); }), quoi);
  const garde = await abimer('octets');
  dit(garde.length === 3 && garde.every((x) => x > 100), `${nom} P. les OCTETS des photos sont rangés, pas un renvoi vers un fichier de l'appareil`, garde);
  await ouvrir(); await page.waitForTimeout(900);
  { const e2 = await etat(); const c = await page.evaluate(COMPO); dit(e2.galerie === 3 && !c.vides && !(await page.$('[data-na-perdues]')), `${nom} P. octets perdus, photo préparée gardée ⇒ ses 3 photos reviennent`, { g: e2.galerie, c }); }
  await page.waitForTimeout(400); await fermer(); await abimer('tout');
  await ouvrir(); await page.waitForSelector('[data-na-perdues]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(300);
  // (28 déc., etapeDeReprise) Une photo perdue ramène à l'étape 1, où elles se remettent ; sa saisie est revue à l'étape 2 (1er janv. : le banc suivait encore l'ancien bouton de l'étape 2).
  { const p = await page.evaluate(() => { const l = [...document.querySelectorAll('[data-na-perdues]')], e = l[0], b = document.querySelector('[data-na-box] [data-ea-fichiers], [data-ea-fichiers]'), z = b && (b.closest('label') || b.parentElement); return { fois: l.length, n: e && e.getAttribute('data-na-perdues'), h: z && Math.round(z.getBoundingClientRect().height), galerie: !!document.querySelector('[data-na-galerie]'), etape: (document.querySelector('[data-na-etape]') || { getAttribute: () => null }).getAttribute('data-na-etape') }; });
    dit(p.fois === 1 && p.n === '3' && p.h >= 44 && !p.galerie && !!(await page.$('[data-na-continuer="photos"]')), `${nom} P. photos perdues : dit (3) UNE fois, à l'étape Photos, de quoi les remettre ≥ 44 px, aucun carré vide`, p); }
  await photo('3b-perdues');
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2), fichier(3)]).catch(() => {}); await page.waitForTimeout(1500);
  { const vis = await page.$$eval('[data-na-perdues]', (l) => l.length); dit(vis === 0, `${nom} P. photos remises : plus dites perdues`, vis); }
  await toucher('[data-na-continuer="photos"]').catch(() => {}); await page.waitForTimeout(900);
  { const e2 = await etat(); const c = await page.evaluate(COMPO); dit(e2.galerie === 3 && e2.etape === 'details' && !c.vides && (await page.inputValue('[data-na-saisie="titre"]').catch(() => '')) === MON_TITRE && !(await page.$('[data-na-perdues]')), `${nom} P. photos remises : la galerie revient, SON titre gardé`, { g: e2.galerie, c }); }

  // R. REPRENDRE : le robot écrit chaque champ, un par un ; SON titre n'est jamais réécrit.
  await page.evaluate(ESPION);
  await toucher('[data-na-reprendre]').catch(() => {});
  let vuEcrire = false;
  for (let i = 0; i < 80 && !vuEcrire; i++) { await page.waitForTimeout(50); vuEcrire = await page.evaluate(() => !!document.querySelector('[data-na-robot-ecrit="1"][data-na-champ="description"]')); }
  if (vuEcrire) await photo('4-ecrit');
  await page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  e = await etat();
  const J = await page.evaluate(() => window.__rbJournal || { ordre: [], partiels: 0 });
  const idx = J.ordre.map((k) => ORDRE_ROBOT.indexOf(k));
  dit(e.robot && e.robot.etat === 'fini' && e.continuer && e.pleins === 1, `${nom} R. le robot finit ; « Continuer » (le seul plein)`, { robot: e.robot, continuer: e.continuer });
  dit(J.ordre.length >= 4 && !J.ordre.includes('titre') && idx.every((x, k) => x >= 0 && (k === 0 || x > idx[k - 1])), `${nom} R. les champs écrits UN PAR UN, dans l'ordre de la file, jamais le titre (${J.ordre.join(' → ')})`, J.ordre);
  dit(reduit ? J.partiels <= J.ordre.length : J.partiels > J.ordre.length, `${nom} R. ${reduit ? 'mouvement réduit : posés sans écriture lettre à lettre' : 'écrits lettre à lettre (valeurs partielles vues)'}`, J);
  dit(e.titre === MON_TITRE && !e.remplis.includes('titre'), `${nom} R. SA saisie gagne : le titre est le sien, sans marque VRM`, { titre: e.titre, remplis: e.remplis });
  dit(e.marque === MA_MARQUE && !e.remplis.includes('marque') && !J.ordre.includes('marque'), `${nom} R. SA marque gagne (« ${MA_MARQUE} », l'analyse disait « Nike ») : jamais réécrite, sans marque VRM`, { marque: e.marque, remplis: e.remplis, ordre: J.ordre });
  dit(['description', 'categorie', 'etat', 'couleur'].every((k) => e.remplis.includes(k)) && (e.description || '').length > 10, `${nom} R. description, catégorie, état, couleur remplis par VRM`, { remplis: e.remplis, d: e.description });
  dit(e.etat === 'Très bon état', `${nom} E. l'état par défaut « Très bon état »${ia ? ' (l’IA lisait « Bon état », aucun défaut)' : ''}`, e.etat);
  dit(!e.clesBrutes.length && e.debord <= 0, `${nom} aucune clé brute, rien ne déborde`, { c: e.clesBrutes, d: e.debord });
  if (tactile) dit(!(await page.evaluate(CIBLES)).length, `${nom} cibles ≥ 44`, await page.evaluate(CIBLES));
  await photo('5-fini');
  // (27 déc.) L'APERÇU vivant : à côté du formulaire à l'ordinateur (le titre et la photo de la fiche), absent au téléphone.
  { const a = await page.evaluate(() => { const c = document.querySelector('[data-na-apercu]'), F = document.querySelector('[data-na-flux]'), r = c && c.getBoundingClientRect(), i = c && c.querySelector('img'); return { vu: !!(r && r.width > 2), aCote: !!(r && F && r.left >= F.getBoundingClientRect().right - 1), titre: c && (c.querySelector('.eapc-apercu-titre') || {}).textContent, saisi: (document.querySelector('[data-na-saisie="titre"]') || {}).value, photo: !!(i && i.naturalWidth), reste: c && c.querySelectorAll('[data-na-reste-champ]').length }; });
    dit(largeur < 700 ? !a.vu : a.vu && a.aCote && a.titre === a.saisi && a.photo && a.reste > 0, `${nom} A. l'aperçu : ${largeur < 700 ? 'pas au téléphone' : 'à côté, le titre et la photo de la fiche, ce qui reste à remplir'}`, a); }

  // F. « Refaire ce champ » : le titre seul, réécrit par VRM sur SON toucher.
  dit(e.refaire.includes('titre'), `${nom} F. « Refaire » proposé sur le titre`, e.refaire);
  const descAvant = e.description;
  await page.locator('[data-na-refaire="titre"]').scrollIntoViewIfNeeded().catch(() => {});
  await toucher('[data-na-refaire="titre"]').catch(() => {});
  await page.waitForTimeout(300);
  await page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
  e = await etat();
  dit(e.titre && e.titre !== MON_TITRE && e.remplis.includes('titre') && e.description === descAvant, `${nom} F. « Refaire » réécrit le titre SEUL (${e.titre})`, { titre: e.titre, d: e.description === descAvant });
  const titreFinal = e.titre;
  // Jusqu'à la création.
  await toucher('[data-na-continuer="details"]').catch(() => {}); await page.waitForTimeout(350);
  await page.fill('[data-na-saisie="prix"]', '65').catch(() => {});
  await toucher('[data-na-continuer="prix"]').catch(() => {}); await page.waitForTimeout(500);
  await toucher('[data-ea-reserver]').catch(() => {});
  await page.waitForSelector('[data-ea-fait]', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(600);
  const st = await page.evaluate(() => ({ f: Object.values(window.__lireStore('vrm_fiches_neuves') || {}).find((x) => x.origine === 'en-attente') || null, b: localStorage.getItem('vrm_na_brouillon') }));
  dit(!!st.f && st.f.etat === 'Très bon état' && st.f.titre === titreFinal, `${nom} F. la fiche créée porte l'état et le titre`, st.f && { etat: st.f.etat, titre: st.f.titre });
  dit(!st.b, `${nom} F. l'article créé : le brouillon est effacé`, st.b && st.b.slice(0, 80));
  await fermer(); if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `6-ferme-${nom}.png`) });
  if (erreurs.length) { dit(false, `${nom} F. fermée après la création : erreur de page`, erreurs); erreurs.length = 0; }
  await ouvrir();
  e = await etat();
  dit(e.etape === 'photos' && !e.reprise, `${nom} F. rouverte après la création : un nouvel article, rien de repris`, { etape: e.etape, reprise: e.reprise });
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' },
    { largeur: 1512, hauteur: 900, tactile: false, theme: 'light', ia: true }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark', ia: true },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light', reduit: true }];
  let echec = 0;
  try {
    if (PROUVE) {
      // Le code d'avant, puis chaque mutation : chacun DOIT rougir (sur la passe qui juge sa règle).
      const essais = [['ancien', { ancien: true }, passes[0]], ...Object.keys(MUTATIONS).map((m) => [m, { mutation: m }, m === 'etat-strict' ? passes[2] : passes[0]])];
      if (process.env.SEULES) { const garder = new Set(process.env.SEULES.split(',')); for (let i = essais.length - 1; i >= 0; i--) if (!garder.has(essais[i][0])) essais.splice(i, 1); }
      for (const [nomE, opt, p] of essais) {
        await construire(opt); rouges = 0; verts = 0;
        try { if (nomE === 'sans-deja') await passeSources(nav, p); else await passe(nav, p); } catch (err) { rouges++; }
        console.log(rouges ? `  ✅ ${nomE} : ${rouges} rouge(s)` : `  ❌ ${nomE} : passe (le banc ne le voit pas)`);
        if (!rouges) echec++;
      }
      rouges = echec;
    } else {
      await construire(process.env.MUTER ? { mutation: process.env.MUTER } : {});   // MUTER=<nom> : voir CE que la mutation change, ligne à ligne
      for (const p of (process.env.PASSES ? process.env.PASSES.split(',').map(Number).map((i) => passes[i]) : passes)) await passe(nav, p);
      if (!process.env.PASSES || process.env.SOURCES) for (const i of [0, 3]) await passeSources(nav, passes[i]);
    }
  } catch (err) { rouges++; console.log('❌ ' + (err && err.stack || err)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ le banc ne sait pas échouer' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
