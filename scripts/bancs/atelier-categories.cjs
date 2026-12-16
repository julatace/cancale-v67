// ═══════════════════════════════════════════════════════════
//  BANC — TOUTES LES CATÉGORIES DE VINTED DANS L'ATELIER (15 déc., publier-prepare-robot)
//
//  Julien : « C'est plutôt les photos qu'on a prises, que VRM attribue en numéro, que l'on transforme en annonce. On doit avoir
//  toutes les catégories, absolument tout. » Le VRAI atelier (src/atelier/Atelier.jsx, la fiche d'un article numéroté), le VRAI
//  module des catégories (src/publier/categoriesVinted.js) ; la base inventée sert, à la FORME de PostgREST, le catalogue de
//  Vinted (`vinted_catalogue`, `data->>at`, `data->>corps`) et les grilles (`vinted_tailles_{id}` : `data->options`,
//  `data->sansTaille`).
//   K1  une robe (Femmes > Vêtements > Robes, grille S/M/L lue) : la taille est la grille de Vinted (S, M, L), rien d'office ;
//       « M » touché ⇒ choisi ; « Continuer » ⇒ l'article ENREGISTRÉ porte taille « M » et le chemin exact ;
//   K2  un vase : « vase » tapé dans la catégorie ⇒ la feuille « Maison > Décoration > Vases » trouvée dans TOUT le catalogue ;
//       touchée ⇒ « Pas de taille pour cette catégorie » ; enregistré sans taille ;
//   K3  une jupe dont la grille n'est pas lue ⇒ saisie libre + « Grille lue par l'extension, sur l'ordinateur » (jamais devinée) ;
//   K4  « Robes » seul (pas un chemin de Vinted) ⇒ « Pas une catégorie de Vinted : choisis-en une » + les feuilles proposées ;
//   cibles ≥ 44, aucun débordement, aucune erreur de page. 390 tactile et 1512, sombre et clair — captures regardées.
//  `--prouve` : la grille ignorée (taille libre partout) ⇒ le banc DOIT rougir. Sur le code d'avant (349dd292cf) : rouge.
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
const PORT = Number(process.env.BANC_PORT) || 8971;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-categories');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-cat-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

// Un catalogue INVENTÉ, de la forme que Vinted sert (`catalogs` imbriqués) : femmes, hommes, maison, électronique.
const ARBRE = { catalogs: [
  { id: 1904, title: 'Femmes', catalogs: [{ id: 4, title: 'Vêtements', catalogs: [{ id: 10, title: 'Robes', catalogs: [] }, { id: 11, title: 'Jupes', catalogs: [] }] }, { id: 16, title: 'Chaussures', catalogs: [{ id: 2632, title: 'Baskets', catalogs: [] }] }] },
  { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }] }] },
  { id: 1918, title: 'Maison', catalogs: [{ id: 1920, title: 'Décoration', catalogs: [{ id: 1934, title: 'Vases', catalogs: [] }, { id: 1935, title: 'Bougies', catalogs: [] }] }] },
  { id: 2309, title: 'Électronique', catalogs: [{ id: 3661, title: 'Jeux vidéo et consoles', catalogs: [{ id: 3025, title: 'Consoles', catalogs: [] }] }] },
] };
const GRILLES = { 10: { options: [{ id: 206, t: 'S' }, { id: 207, t: 'M' }, { id: 208, t: 'L' }] }, 1934: { options: [], sansTaille: true } };
const AT = '2026-12-15T08:00:00Z';

const MUTATION = ['const g = catExacte ? CV.grilleDe(v.categorie) : null;', 'const g = null;'];
function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  // L'app : seulement ce que les catégories lisent (l'adresse de la base = ce serveur, sans clé).
  const appStub = path.join(DOSSIER, 'app-categories-banc.js');
  fs.writeFileSync(appStub, "export const SUPABASE_URL = '';\nexport const sbAuth = () => ({});\n");
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: appStub }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (mutation) b.onLoad({ filter: /src[\\/]atelier[\\/]Atelier\.jsx$/ }, (a) => {
      const s = fs.readFileSync(a.path, 'utf8');
      if (!s.includes(MUTATION[0])) throw new Error('mutation non appliquée');
      return { contents: s.split(MUTATION[0]).join(MUTATION[1]), loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-vente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-vente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const lus = [];
// PostgREST, à la forme : la projection demandée est rendue (jamais une ligne brute).
function rest(u) {
  const q = new URL(u, 'http://x');
  const id = q.searchParams.get('id') || '', sel = q.searchParams.get('select') || '';
  lus.push(id + '|' + sel);
  if (id === 'eq.vinted_catalogue' && sel === 'at:data->>at') return [{ at: AT }];
  if (id === 'eq.vinted_catalogue' && sel === 'c:data->>corps') return [{ c: JSON.stringify(ARBRE) }];
  const m = /^in\.\((.*)\)$/.exec(id);
  if (m && sel === 'id,o:data->options,s:data->sansTaille') return m[1].split(',').map((x) => x.replace('vinted_tailles_', '')).filter((c) => GRILLES[c]).map((c) => ({ id: 'vinted_tailles_' + c, o: GRILLES[c].options, s: GRILLES[c].sansTaille === true ? true : null }));
  return null;
}
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url);
  if (u.startsWith('/rest/v1/app_data')) { const r = rest(u.replace('select=at:data->>at,c:data->>corps', 'select=c:data->>corps')); if (r && /select=at:data->>at,c:data->>corps/.test(u)) r[0].at = AT; if (!r) { res.writeHead(400); res.end('[]'); return; } res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r)); return; }
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const p = u.split('?')[0];
  const f = path.join(DOSSIER, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  for (const el of box.querySelectorAll('button, [role="button"], label.atv-pilule, label.atv-ligne')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.closest('.atv-puces') && !el.closest('.atv-puces.is-ligne')) continue;   // les puces défilantes (comme atelier-vente)
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const TAILLE = () => { const t = document.querySelector('[data-atv-taille]'); const c = document.querySelector('[data-atv-cat]');
  return { etat: t ? t.getAttribute('data-atv-taille') : null, options: [...document.querySelectorAll('[data-atv-taille-option]')].map((b) => b.getAttribute('data-atv-taille-option')),
    choisie: [...document.querySelectorAll('[data-atv-taille-option][aria-checked="true"]')].map((b) => b.getAttribute('data-atv-taille-option')),
    texte: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', saisie: !!document.querySelector('[data-atv-saisie="taille"]'),
    cat: c ? c.getAttribute('data-atv-cat') : null, catTexte: c ? c.textContent.replace(/\s+/g, ' ').trim() : '',
    pucesCat: [...document.querySelectorAll('[data-atv-puce="categorie"]')].map((b) => b.textContent.trim()), pucesTaille: [...document.querySelectorAll('[data-atv-puce="taille"]')].map((b) => b.textContent.trim()) }; };
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
const attendre = async (page, cond, max = 6000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await page.evaluate(TAILLE); if (cond(e)) return e; await page.waitForTimeout(80); } return e; };

const FICHES = {
  e301: { id: 'e301', numero: '301', origine: 'en-attente', titre: 'Robe Zara fleurie', marque: 'Zara', taille: '', etat: 'Très bon état', categorie: 'Femmes > Vêtements > Robes', couleurs: ['Bleu'], creeAt: '2026-12-15T09:00:00Z' },
  e302: { id: 'e302', numero: '302', origine: 'en-attente', titre: 'Vase en grès bleu', marque: '', taille: '', etat: 'Très bon état', categorie: '', couleurs: ['Bleu'], creeAt: '2026-12-15T09:01:00Z' },
  e303: { id: 'e303', numero: '303', origine: 'en-attente', titre: 'Jupe plissée', marque: 'H&M', taille: '', etat: 'Bon état', categorie: 'Femmes > Vêtements > Jupes', couleurs: ['Noir'], creeAt: '2026-12-15T09:02:00Z' },
};

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const nom = `${largeur} ${theme}`;
  if (!PROUVE) console.log(`— ${nom}`);
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  const ouvrir = async (id) => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    await page.waitForSelector('[data-banc-ouvrir]', { timeout: 15000 });
    await page.evaluate((f) => { try { localStorage.removeItem('vrm_cat_feuilles_vinted'); } catch (_) {} window.__store.vrm_fiches_neuves = { ...window.__store.vrm_fiches_neuves, ...f }; }, FICHES);
    await page.evaluate((i) => window.__ouvrir({ ficheId: i }), id);
    await page.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 20000 });
  };
  const visuel = async (quoi) => {
    const c = await page.evaluate(CIBLES), d = await page.evaluate(DEBORD);
    dit(!c.length, `${nom} ${quoi} : cibles ≥ 44`, c); dit(d <= 0, `${nom} ${quoi} : aucun débordement`, d);
  };
  try {
    // K1 · la robe : la grille S/M/L de Vinted.
    await ouvrir('e301');
    let x = await attendre(page, (e) => e.etat === 'lue');
    dit(x.etat === 'lue' && x.options.join() === 'S,M,L' && !x.choisie.length && !x.saisie && x.cat === 'exacte', `${nom} K1 la robe : la taille est la grille de Vinted (S, M, L), rien de choisi d'office, pas de saisie libre`, x);
    await page.evaluate(() => { const e = document.querySelector('[data-atv-champ="taille"]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await shot('K1-robe-grille');
    await visuel('K1');
    await toucher(page, tactile, '[data-atv-taille-option="M"]');
    x = await attendre(page, (e) => e.choisie.join() === 'M', 3000);
    dit(x.choisie.join() === 'M', `${nom} K1 « M » touché : choisi`, x);
    await shot('K1b-robe-m');
    await toucher(page, tactile, '[data-atv-continuer="fiche"]');
    await page.waitForTimeout(400);
    let mod = await page.evaluate(() => window.__modifs.slice(-1)[0] || null);
    dit(mod && mod.id === 'e301' && mod.taille === 'M' && mod.categorie === 'Femmes > Vêtements > Robes', `${nom} K1 « Continuer » : l'article enregistré porte la taille « M » et le chemin exact de Vinted`, mod);

    // K2 · le vase : la recherche dans TOUT le catalogue ; sans taille.
    await ouvrir('e302');
    // (16 déc., fiche-sites) la catégorie se CHOISIT dans l'arbre de Vinted : « vase » cherché dans la feuille
    await toucher(page, tactile, '[data-atv-choisir="categorie"]');
    await page.waitForSelector('[data-fs-feuille="arbre:vinted"] [data-fs-cherche]', { timeout: 8000 });
    await page.fill('[data-fs-feuille="arbre:vinted"] [data-fs-cherche]', 'vase');
    await page.waitForSelector('[data-fs-feuille-id]', { timeout: 6000 }).catch(() => {});
    const res = await page.evaluate(() => [...document.querySelectorAll('[data-fs-feuille-id]')].map((e) => e.getAttribute('data-fs-feuille-id')));
    dit(res.join() === '1934', `${nom} K2 « vase » cherché : la feuille « Maison > Décoration > Vases » trouvée dans tout le catalogue de Vinted`, res);
    await shot('K2-vase-recherche');
    await toucher(page, tactile, '[data-fs-feuille-id="1934"]');
    x = await attendre(page, (e) => e.etat === 'sans');
    dit(x.cat === 'exacte' && x.etat === 'sans' && /Pas de taille pour cette catégorie/.test(x.texte) && !x.saisie, `${nom} K2 la feuille touchée : « Pas de taille pour cette catégorie », aucune saisie de taille`, x);
    await shot('K2b-vase-sans-taille');
    await visuel('K2');
    await toucher(page, tactile, '[data-atv-continuer="fiche"]');
    await page.waitForTimeout(400);
    mod = await page.evaluate(() => window.__modifs.slice(-1)[0] || null);
    dit(mod && mod.id === 'e302' && mod.categorie === 'Maison > Décoration > Vases' && mod.taille === '', `${nom} K2 enregistré : catégorie exacte de Vinted, sans taille`, mod);

    // K3 · la jupe : grille pas lue.
    await ouvrir('e303');
    x = await attendre(page, (e) => e.etat === 'pas-lue');
    dit(x.etat === 'pas-lue' && !x.pucesTaille.some((t) => /^\d+$/.test(t)) && x.saisie && /Grille lue par l’extension, sur l’ordinateur/.test(x.texte) && !x.options.length, `${nom} K3 la jupe (grille pas lue) : saisie libre + « Grille lue par l’extension, sur l’ordinateur », jamais devinée`, x);
    await page.evaluate(() => { const e = document.querySelector('[data-atv-champ="taille"]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await shot('K3-jupe-pas-lue');

    // K4 · « Robes » seul : pas une catégorie de Vinted.
    // (16 déc.) une ancienne fiche dont la catégorie a été ÉCRITE « Robes » (plus possible aujourd'hui)
    await page.evaluate(() => { window.__store.vrm_fiches_neuves = { ...window.__store.vrm_fiches_neuves, e304: { id: 'e304', numero: '304', origine: 'en-attente', titre: 'Robe', marque: '', taille: '', etat: 'Bon état', categorie: 'Robes', couleurs: ['Noir'], creeAt: '2026-12-15T09:03:00Z' } }; });
    await page.evaluate(() => window.__ouvrir({ ficheId: 'e304' }));
    await page.waitForTimeout(400);
    x = await attendre(page, (e) => e.cat === 'hors');
    dit(x.cat === 'hors' && /Pas une catégorie de Vinted/.test(x.catTexte) && x.pucesCat.includes('Femmes > Vêtements > Robes') && x.etat === 'categorie' && !x.pucesTaille.length, `${nom} K4 « Robes » seul : « Pas une catégorie de Vinted : choisis-en une », la feuille proposée, la taille attend la catégorie (aucune pointure proposée)`, x);
    await page.evaluate(() => { const e = document.querySelector('[data-atv-champ="categorie"]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await shot('K4-hors-catalogue');
    await visuel('K4');
    dit(lus.some((l) => l.startsWith('in.(vinted_tailles_')) && !lus.some((l) => /\|data$|\|\*$/.test(l)), `${nom} lectures projetées seulement (jamais select=data)`, lus.slice(-6));
    dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  } finally { await ctx.close(); }
}
(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [
    { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' },
  ];
  try {
    if (PROUVE) {
      await construire(true); rouges = 0; verts = 0;
      try { await passe(nav, passes[1]); } catch (_) { rouges++; }
      console.log(rouges ? `  ✅ mutation « grille ignorée » : ${rouges} rouge(s)` : '  ❌ mutation « grille ignorée » : rien n’a rougi');
      rouges = rouges ? 0 : 1;
    } else {
      await construire(false);
      for (const p of passes) { try { await passe(nav, p); } catch (e) { dit(false, `${p.largeur} ${p.theme} · passe`, String(e && e.stack || e)); } }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ la mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
