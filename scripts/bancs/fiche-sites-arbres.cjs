// ═══════════════════════════════════════════════════════════
//  BANC — LA CATÉGORIE ET LES CHAMPS DE CHAQUE SITE SE CHOISISSENT (16 déc., fiche-sites)
//
//  Julien : « est-ce que dans l'application, on a toutes les catégories de tous les sites pour pouvoir les sélectionner en
//  amont ? […] ça fait des écritures, ça fait pas des cases à cocher […] je dois les écrire à la main ».
//  Le VRAI atelier (src/atelier/Atelier.jsx : la fiche, « Sur chaque site », « Où vendre ») et les VRAIS modules
//  (src/publier/arbres.js, arbresLecture.js, ChoixArbre.jsx, FicheSites.jsx, Publier.jsx). La base inventée sert, à la FORME de
//  PostgREST (projections `data->>…`), le catalogue de Vinted, celui de Leboncoin (`lbc_catalogue` : l'index, puis fdata), le
//  catalogue de dépôt de Vestiaire, les formulaires de Leboncoin ; eBay est simulé (`categories` = la VRAIE compaction serveur
//  api/_lib/ebay-arbre.js d'un arbre inventé ; `parametres` = des caractéristiques inventées).
//   A1  la catégorie de Vinted : plus rien à écrire — l'arbre (3 racines), descendre (fil d'Ariane, remonter), la feuille choisie ;
//   A2  la recherche dans TOUT l'arbre (« vase » ⇒ Maison › Décoration › Vases, seule) ;
//   A3  état, couleur : des puces ; la taille = la grille de Vinted ; la rangée Vinted dit « Prête » ;
//   A4  Leboncoin : SON arbre (« Toutes catégories » n'en est pas une), puis SON formulaire : « Il manque : Univers… », choisis ⇒ « Prête » ;
//   A5  Vestiaire : univers › catégorie › sous-catégorie ⇒ « Prête » ;
//   A6  eBay jamais chargé : « Charge une fois les catégories d’eBay » ; chargé ⇒ rangé (projection) ; SES caractéristiques
//       (texte libre là où eBay l'accepte, liste sinon) ⇒ « Prête » ;
//   A7  « Continuer » : la fiche enregistrée porte l'identifiant Vinted et SES choix par site ;
//   A8  « Publier » : la tâche Leboncoin porte l'identifiant 53 et SES champs, la tâche Vestiaire son identifiant, le brouillon eBay
//       la catégorie 15709 et SES caractéristiques, la tâche Vinted le chemin exact ;
//   P   (22 déc., ia-categories) « Proposé » : la catégorie complète de Vinted, Leboncoin, Vestiaire et la pointure de Leboncoin
//       proposées d'après le titre (règles : pas de modèle dans le Chromium du banc), rien de posé avant SON toucher ;
//   B1  catalogues jamais lus ⇒ la phrase de CHAQUE site (« Ouvre Vinted une fois pour charger les catégories »), aucune liste ;
//   B2  lecture ratée ⇒ « Pas lu pour l’instant » + Réessayer, qui relit ;
//   cibles ≥ 44, aucun débordement, aucune erreur de page. 390 tactile et 1512, sombre et clair — captures regardées.
//  `--prouve` : (1) les choix de la fiche retirés de la tâche ; (2) un arbre inventé quand rien n'est lu ⇒ le banc DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 8974;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-fiche-sites-arbres');
const DOSSIER = path.join(os.tmpdir(), 'banc-fiche-sites-arbres-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

// ── Les catalogues INVENTÉS, à la forme de chaque site (aucune donnée réelle : le dépôt est public) ──
const AT = '2026-12-15T08:00:00Z';
const VINTED = { catalogs: [
  { id: 1904, title: 'Femmes', catalogs: [{ id: 4, title: 'Vêtements', catalogs: [{ id: 10, title: 'Robes', catalogs: [] }] }] },
  { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }, { id: 1238, title: 'Bottes', catalogs: [] }] }, { id: 2050, title: 'Vêtements', catalogs: [{ id: 2051, title: 'Vestes', catalogs: [] }] }] },
  { id: 1918, title: 'Maison', catalogs: [{ id: 1920, title: 'Décoration', catalogs: [{ id: 1934, title: 'Vases', catalogs: [] }] }] },
] };
const GRILLES = { 1242: { options: [{ id: 776, t: '42' }, { id: 777, t: '43' }] } };
const CLE_LBC = 'api_leboncoin_fr_api_frontend_v1_data_v7_fdata';
const LBC = { categories: [{ id: '0', label: 'Toutes catégories', subcategories: [
  { id: '8', label: 'Mode', subcategories: [{ id: '22', label: 'Vêtements' }, { id: '53', label: 'Chaussures' }] },
  { id: '70', label: 'Maison & Jardin', subcategories: [{ id: '19', label: 'Décoration' }] }] }] };
const FORMULAIRES = { 53: { at: AT, champs: [{ cle: 'univers', libelle: 'Univers', obligatoire: true, choix: ['Homme', 'Femme', 'Enfant'] }, { cle: 'shoe_size', libelle: 'Pointure', obligatoire: true, choix: ['41', '42', '43'] }, { cle: 'couleur', libelle: 'Couleur', obligatoire: false, choix: ['Blanc', 'Noir'] }] } };
const VC = { data: [{ id: '2', title: 'Homme', categories: [{ id: '7', title: 'Chaussures', subCategories: [{ id: '70', title: 'Baskets' }, { id: '71', title: 'Bottes' }] }] }, { id: '1', title: 'Femme', categories: [{ id: '3', title: 'Sacs', subCategories: [{ id: '30', title: 'Cabas' }] }] }] };
const EBAY_BRUT = { categoryTreeVersion: '130', rootCategoryNode: { category: { categoryId: '0', categoryName: 'Root' }, childCategoryTreeNodes: [
  { category: { categoryId: '11450', categoryName: 'Vêtements, accessoires' }, childCategoryTreeNodes: [
    { category: { categoryId: '93427', categoryName: 'Chaussures homme' }, childCategoryTreeNodes: [{ category: { categoryId: '15709', categoryName: 'Baskets' }, leafCategoryTreeNode: true }] }] },
  { category: { categoryId: '99', categoryName: 'Autres' }, leafCategoryTreeNode: true }] } };
const ASPECTS = [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Nike', 'Adidas'] }, { nom: 'Pointure EU', requis: true, mode: 'SELECTION_ONLY', valeurs: ['42', '43'] }, { nom: 'Couleur', requis: false, recommande: true, mode: 'FREE_TEXT', valeurs: ['Blanc'] }];

const MUTATIONS = {
  'tache-sans-choix': ['src/atelier/Publier.jsx', [['reponses: rep, attendre });', 'reponses, attendre });'], ['preparerEbayEnAttente(M, f, { categorie: cat, ...(deFiche', 'preparerEbayEnAttente(M, f, { categorie: ((f0 || {}).atelierPub || {}).ebayCat || cat, ...(false && deFiche']]],
  'sous-titre-redit': ['src/publier/FicheSites.jsx', [['<span className="atv-ligne-txt"><b>{NOMS[site]}</b></span>', '<span className="atv-ligne-txt"><b>{NOMS[site]}</b><small className="fs-chemin">Aucune catégorie choisie</small></span>']]],
  'arbre-invente': ['src/publier/arbresLecture.js', [["if (!l) return null; if (!l[0] || !l[0].c) return { jamais: true };", "if (!l) return null; if (!l[0] || !l[0].c) return { brut: '{\"catalogs\":[{\"id\":1,\"title\":\"Tout\"}],\"categories\":[{\"id\":\"1\",\"label\":\"Tout\"}],\"data\":[{\"id\":\"1\",\"title\":\"Tout\"}]}', at: '' };"]]],
};
async function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'fiche-sites-arbres', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onResolve({ filter: /agir[\\/]porte\.js$/ }, (a) => (/src[\\/]atelier[\\/]Publier\.jsx$/.test(a.importer) ? { path: path.join(RACINE, 'outils', 'atelier-publier', 'porte-banc.js') } : undefined));
    if (mutation) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 50)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'fiche-sites-arbres', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [require('./_sites-rouverts.cjs').sitesRouverts(), plug] });   // (27 déc., Julien) les arbres des quatre sites, réouverts ; la règle du jour : audit-sites-proposes C2
  fs.copyFileSync(path.join(RACINE, 'outils', 'fiche-sites-arbres', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

// ── La base, à la forme de PostgREST. `mode` : 'plein' (tout lu) · 'vide' (rien jamais lu) · 'panne' (503 sur les catalogues) ──
let mode = 'plein'; const lus = [], ecrits = []; let ebayRange = null;
const CATALOGUES = /^eq\.(vinted_catalogue|lbc_catalogue|vc_catalogue|ebay_categories|lbc_formulaires)$/;
function rest(u) {
  const q = new URL(u, 'http://x');
  const id = q.searchParams.get('id') || '', sel = q.searchParams.get('select') || '';
  lus.push(id + '|' + sel);
  if (CATALOGUES.test(id) && mode === 'panne') return 503;
  const vide = mode === 'vide';
  if (id === 'eq.vinted_catalogue') {
    if (vide) return [];
    if (sel === 'at:data->>at') return [{ at: AT }];
    if (sel === 'c:data->>corps') return [{ c: JSON.stringify(VINTED) }];
    if (sel === 'at:data->>at,c:data->>corps') return [{ at: AT, c: JSON.stringify(VINTED) }];
  }
  if (id === 'eq.lbc_catalogue') {
    if (vide) return [];
    if (sel === 'index:data->index') return [{ index: { [CLE_LBC]: { taille: 900, coupe: false, at: AT }, api_leboncoin_fr_finder_search: { taille: 50, coupe: false, at: AT } } }];
    if (sel === `at:data->${CLE_LBC}->>at,c:data->${CLE_LBC}->>corps`) return [{ at: AT, c: JSON.stringify(LBC) }];
  }
  if (id === 'eq.vc_catalogue') {
    if (vide) return [];
    if (sel === 'at:data->deposit_catalog->>at,c:data->deposit_catalog->>corps') return [{ at: AT, c: JSON.stringify(VC) }];
  }
  if (id === 'eq.lbc_formulaires' && sel === 'f:data') return vide ? [] : [{ f: FORMULAIRES }];
  if (id === 'eq.ebay_categories' && sel === 'at:data->>at,racine:data->>racine,noeuds:data->noeuds') return ebayRange ? [{ at: ebayRange.at, racine: ebayRange.racine, noeuds: ebayRange.noeuds }] : [];
  const m = /^in\.\((.*)\)$/.exec(id);
  if (m && sel === 'id,o:data->options,s:data->sansTaille') return m[1].split(',').map((x) => x.replace('vinted_tailles_', '')).filter((c) => GRILLES[c]).map((c) => ({ id: 'vinted_tailles_' + c, o: GRILLES[c].options, s: null }));
  return null;
}
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url);
  if (u.startsWith('/rest/v1/app_data') && req.method === 'POST') {
    let corps = ''; req.on('data', (c) => { corps += c; }); req.on('end', () => {
      try { const l = JSON.parse(corps); for (const r of l) { ecrits.push({ id: r.id, n: r.data && Array.isArray(r.data.noeuds) ? r.data.noeuds.length : -1, at: r.data && r.data.at, owner: r.owner }); if (r.id === 'ebay_categories') ebayRange = r.data; } } catch (_) {}
      res.writeHead(201); res.end(); });
    return;
  }
  if (u.startsWith('/rest/v1/app_data')) { const r = rest(u); if (r === 503) { res.writeHead(503); res.end(); return; } if (!r) { res.writeHead(400); res.end('[]'); return; } res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r)); return; }
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const p = u.split('?')[0];
  const f = path.join(DOSSIER, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  for (const el of box.querySelectorAll('button, [role="button"], label.atv-pilule, label.atv-ligne, input[type="search"]')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.closest('.atv-puces') && !el.closest('.atv-puces.is-ligne')) continue;
    const r = el.closest('.fs-fil'); if (r) { const rb = r.getBoundingClientRect(); if (b.right < rb.left || b.left > rb.right) continue; }
    // une rangée cachée derrière une feuille ouverte ne compte pas (seule la feuille du dessus se touche)
    const x = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
    const dessus = document.elementFromPoint(x, y); if (b.top >= 0 && b.bottom <= innerHeight && dessus && !el.contains(dessus) && !dessus.contains(el)) continue;
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
// Le débordement : la page, chaque feuille, et chaque rangée (un état trop long qui sort de SA carte ne se voit pas au scrollWidth).
const DEBORD = () => Math.max(document.scrollingElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.fs-feuille, .atv-feuille')].map((f) => f.scrollWidth - f.clientWidth),
  ...[...document.querySelectorAll('.fs-site, .fs-ligne, .atv-champ')].flatMap((r) => { const rb = (r.closest('.atv-liste, .atv-carte') || r).getBoundingClientRect(); if (rb.width <= 1) return [0]; return [...r.querySelectorAll('*')].filter((c) => !c.closest('.atv-puces:not(.is-ligne), .fs-fil')).map((c) => { const b = c.getBoundingClientRect(); return b.width > 0 ? Math.round(b.right - rb.right) : 0; }); }));   // (une rangée de puces qui défile n'est pas un débordement)
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
const lire = (page, f, a) => page.evaluate(f, a);
const ETAT = () => {
  const t = (s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  const sites = Object.fromEntries([...document.querySelectorAll('[data-fs-sites] [data-fs-site]')].map((e) => [e.getAttribute('data-fs-site'), { pret: e.getAttribute('data-fs-pret'), manque: e.getAttribute('data-fs-manque'), texte: e.textContent.replace(/\s+/g, ' ').trim() }]));
  const couches = [...document.querySelectorAll('[data-fs-feuille]')].map((e) => e.getAttribute('data-fs-feuille'));
  const haut = document.querySelectorAll('[data-fs-feuille]'); const h = haut[haut.length - 1] || null;
  const dans = (s) => (h ? [...h.querySelectorAll(s)] : []);
  return { sites, couches, haut: h ? h.getAttribute('data-fs-feuille') : null, arbre: h && h.querySelector('[data-fs-arbre]') ? h.querySelector('[data-fs-arbre]').getAttribute('data-fs-arbre') : null,
    hautTexte: h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 400) : '',
    noeuds: dans('[data-fs-noeud]').map((e) => e.getAttribute('data-fs-noeud')), noms: dans('[data-fs-noeud] b').map((e) => e.textContent.trim()),
    fil: h && h.querySelector('[data-fs-fil]') ? h.querySelector('[data-fs-fil]').getAttribute('data-fs-fil') : null,
    resultats: dans('[data-fs-feuille-id]').map((e) => e.getAttribute('data-fs-feuille-id')),
    champs: dans('[data-fs-champ]').map((e) => ({ c: e.getAttribute('data-fs-champ'), r: e.getAttribute('data-fs-requis'), v: e.getAttribute('data-fs-val') })),
    etatSite: h && h.querySelector('[data-fs-etat-site]') ? { pret: h.querySelector('[data-fs-etat-site]').getAttribute('data-fs-pret'), t: h.querySelector('[data-fs-etat-site]').textContent.trim() } : null,
    cat: t('[data-atv-choisir="categorie"]'), catEtat: (document.querySelector('[data-atv-cat]') || {}).getAttribute ? document.querySelector('[data-atv-cat]').getAttribute('data-atv-cat') : null,
    saisies: [...document.querySelectorAll('[data-atv-saisie]')].map((e) => e.getAttribute('data-atv-saisie')) };
};
const attendre = async (page, cond, max = 6000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await lire(page, ETAT); if (cond(e)) return e; await page.waitForTimeout(80); } return e; };

async function passe(nav, { largeur, hauteur, tactile, theme }, { seulB = false } = {}) {
  const nom = `${largeur} ${theme}`;
  if (!PROUVE) console.log(`— ${nom}`);
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(({ arbre, aspects }) => {
    window.__appelEbay = async (b) => {
      if (b && b.action === 'categories') return { j: { ok: true, ...arbre }, code: 200 };
      if (b && b.action === 'parametres' && String(b.categoryId) === '15709') return { j: { ok: true, aspects }, code: 200 };
      return { j: { ok: false, error: 'inconnu' }, code: 400 };
    };
  }, { arbre: (() => { const c = global.__compacter(EBAY_BRUT); return { arbre: '71', marche: 'EBAY_FR', version: c.version, racine: c.racine, noeuds: c.noeuds }; })(), aspects: ASPECTS });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const shot = async (n) => { if (!PROUVE) await page.waitForTimeout(450); if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  const ouvrir = async (vue = 'fiche') => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.evaluate((v) => window.__ouvrir({ ficheId: 'efs401abc', vue: v }), vue);
    await page.waitForSelector(`[data-atv-ecran="${vue}"]`, { timeout: 20000 });
  };
  const visuel = async (quoi) => {
    const c = await lire(page, CIBLES), d = await lire(page, DEBORD);
    dit(!c.length, `${nom} ${quoi} : cibles ≥ 44`, c); dit(d <= 0, `${nom} ${quoi} : aucun débordement`, d);
  };
  const auVu = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
  const dansHaut = (s) => `[data-fs-feuille]:last-of-type ${s}`;
  const toucherDans = async (feuille, s) => toucher(page, tactile, `[data-fs-feuille="${feuille}"] ${s}`);
  try {
    if (!seulB) {
      mode = 'plein'; ebayRange = null; ecrits.length = 0;
      await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`); await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
      await ouvrir('fiche');
      let x = await attendre(page, (e) => e.sites.vinted);
      dit(x.sites.vinted && x.sites.vinted.pret === '0' && /categorie/.test(x.sites.vinted.manque) && ['leboncoin', 'vestiaire', 'ebay'].every((s) => x.sites[s] && x.sites[s].pret === '0'), `${nom} fiche neuve : « Sur chaque site », chaque site dit ce qui manque`, x.sites);
      dit(!x.saisies.some((s) => ['categorie', 'etat', 'couleur', 'couleur2', 'matiere'].includes(s)), `${nom} A1 plus AUCUNE catégorie, état, couleur ou matière à écrire au clavier`, x.saisies);
      await auVu('[data-fs-sites]');
      // (16 déc., revue de la capture A0) UNE ligne par site : le nom, l'état à droite ; aucun sous-titre qui redit « Il manque : la catégorie »,
      // aucun texte coupé (ellipse) ni sur deux lignes à 390.
      const lignes = await page.evaluate(() => [...document.querySelectorAll('[data-fs-sites] [data-fs-site]')].map((r) => {
        const txt = [...r.querySelectorAll('b, small, [data-fs-etat]')]; const h = (el) => el.getBoundingClientRect().height;
        return { site: r.getAttribute('data-fs-site'), sous: r.querySelectorAll('small').length,
          coupe: txt.filter((el) => el.scrollWidth > el.clientWidth + 1).length,
          deuxLignes: txt.filter((el) => h(el) > parseFloat(getComputedStyle(el).lineHeight || '20') * 1.5).length };
      }));
      dit(lignes.length === 4 && lignes.every((l) => !l.sous && !l.coupe && !l.deuxLignes), `${nom} A0 « Sur chaque site » : une ligne par site (nom + état), rien de redit ni coupé`, lignes);
      await shot('A0-fiche-sites'); await visuel('A0');

      // A1 · l'arbre de Vinted
      await auVu('[data-atv-choisir="categorie"]');
      await toucher(page, tactile, '[data-atv-choisir="categorie"]');
      x = await attendre(page, (e) => e.haut === 'arbre:vinted' && e.noeuds.length);
      dit(x.haut === 'arbre:vinted' && x.noeuds.join() === '1904,5,1918' && x.noms.join() === 'Femmes,Hommes,Maison' && /Lues sur Vinted/.test(x.hautTexte), `${nom} A1 la feuille « Catégorie Vinted » : les 3 racines de SON arbre, la date de lecture dite`, x);
      await shot('A1-arbre-racines'); await visuel('A1 racines');
      await toucherDans('arbre:vinted', '[data-fs-noeud="5"]');
      x = await attendre(page, (e) => e.fil === '5');
      await toucherDans('arbre:vinted', '[data-fs-noeud="1231"]');
      x = await attendre(page, (e) => e.fil === '5/1231');
      dit(x.fil === '5/1231' && x.noeuds.join() === '1242,1238', `${nom} A1 descendre : Hommes › Chaussures, ses feuilles (Baskets, Bottes), le fil d’Ariane`, x);
      await shot('A1b-arbre-descendre'); await visuel('A1 descendre');
      await toucherDans('arbre:vinted', '[data-fs-cran=""]');
      x = await attendre(page, (e) => e.fil === '');
      dit(x.fil === '' && x.noeuds.length === 3, `${nom} A1 « Tout » dans le fil : remonte aux racines`, x);
      await toucherDans('arbre:vinted', '[data-fs-noeud="5"]'); await attendre(page, (e) => e.fil === '5');
      await toucherDans('arbre:vinted', '[data-fs-noeud="1231"]'); await attendre(page, (e) => e.fil === '5/1231');
      await toucherDans('arbre:vinted', '[data-fs-noeud="1242"]');
      x = await attendre(page, (e) => !e.haut && e.catEtat === 'exacte');
      dit(!x.haut && /Hommes › Chaussures › Baskets/.test(x.cat || '') && x.catEtat === 'exacte', `${nom} A1 la feuille touchée : « Hommes › Chaussures › Baskets », exacte, la feuille se ferme`, x);

      // A2 · la recherche
      await toucher(page, tactile, '[data-atv-choisir="categorie"]');
      x = await attendre(page, (e) => e.haut === 'arbre:vinted' && e.noeuds.length);
      dit(x.fil === '5/1231' && (await lire(page, () => !!document.querySelector('[data-fs-feuille="arbre:vinted"] [data-fs-noeud="1242"][aria-pressed="true"]'))), `${nom} A2 rouverte : à SON choix (coché), un cran au-dessus`, x);
      await page.fill('[data-fs-feuille="arbre:vinted"] [data-fs-cherche]', 'vase');
      x = await attendre(page, (e) => e.resultats.length);
      dit(x.resultats.join() === '1934' && /Maison › Décoration/.test(x.hautTexte), `${nom} A2 « vase » : la seule feuille de TOUT l’arbre qui le contient, avec son chemin`, x);
      await shot('A2-recherche'); await visuel('A2');
      await page.fill('[data-fs-feuille="arbre:vinted"] [data-fs-cherche]', 'pantalon');
      x = await attendre(page, (e) => /Aucune catégorie/.test(e.hautTexte));
      dit(!x.resultats.length && /Aucune catégorie pour « pantalon »/.test(x.hautTexte), `${nom} A2 rien de « voisin » : « Aucune catégorie pour « pantalon » »`, x.hautTexte);
      await toucherDans('arbre:vinted', '[data-fs-fermer]');
      await attendre(page, (e) => !e.haut);

      // A3 · taille (grille), état, couleur ⇒ Vinted prête
      await page.waitForSelector('[data-atv-taille-option="42"]', { timeout: 6000 });
      await auVu('[data-atv-taille-option="42"]');
      await toucher(page, tactile, '[data-atv-taille-option="42"]');
      await auVu('[data-atv-puce="etat"]');
      await toucher(page, tactile, '[data-atv-puce="etat"][data-atv-valeur="Très bon état"]');
      await toucher(page, tactile, '[data-atv-puce="couleur"][data-atv-valeur="Blanc"]');
      x = await attendre(page, (e) => e.sites.vinted && e.sites.vinted.pret === '1');
      const puces = await lire(page, () => ({ etat: [...document.querySelectorAll('[data-atv-puce="etat"][aria-checked="true"]')].map((e) => e.textContent), couleur: [...document.querySelectorAll('[data-atv-puce="couleur"][aria-checked="true"]')].map((e) => e.textContent), nEtat: document.querySelectorAll('[data-atv-puce="etat"]').length }));
      dit(x.sites.vinted.pret === '1' && /Prête/.test(x.sites.vinted.texte) && puces.etat.join() === 'Très bon état' && puces.couleur.join() === 'Blanc' && puces.nEtat === 5, `${nom} A3 état et couleur touchés dans la liste ; la rangée Vinted dit « Prête »`, { v: x.sites.vinted, puces });
      await auVu('[data-atv-champ="etat"]'); await shot('A3-puces'); await visuel('A3');

      // A4 · Leboncoin : son arbre, son formulaire
      await auVu('[data-fs-site="leboncoin"]');
      await toucher(page, tactile, '[data-fs-site="leboncoin"]');
      x = await attendre(page, (e) => e.haut === 'site:leboncoin');
      dit(x.etatSite && x.etatSite.pret === '0' && /la catégorie/.test(x.etatSite.t), `${nom} A4 la fiche Leboncoin : « Il manque : la catégorie »`, x.etatSite);
      await toucherDans('site:leboncoin', '[data-fs-champ="categorie"]');
      x = await attendre(page, (e) => e.haut === 'arbre:leboncoin' && e.noeuds.length);
      dit(x.noeuds.join() === '8,70', `${nom} A4 l’arbre de Leboncoin : « Toutes catégories » n’en est pas une (Mode, Maison & Jardin)`, x);
      await toucherDans('arbre:leboncoin', '[data-fs-noeud="8"]'); await attendre(page, (e) => e.fil === '8');
      await shot('A4-lbc-arbre');
      await toucherDans('arbre:leboncoin', '[data-fs-noeud="53"]');
      x = await attendre(page, (e) => e.haut === 'site:leboncoin' && e.champs.length >= 4);
      const req = x.champs.filter((c) => c.r === '1').map((c) => c.c).join();
      dit(req === 'univers,shoe_size' && x.champs.some((c) => c.c === 'couleur' && c.r === '0') && x.etatSite.pret === '0' && /Univers/.test(x.etatSite.t), `${nom} A4 SON formulaire pour Chaussures : Univers et Pointure obligatoires, Couleur facultative ; « Il manque : Univers… »`, x);
      await shot('A4b-lbc-champs'); await visuel('A4');
      await toucherDans('site:leboncoin', '[data-fs-champ="univers"]');
      await attendre(page, (e) => e.haut === 'valeurs:leboncoin:univers');
      await toucherDans('valeurs:leboncoin:univers', '[data-fs-valeur="Homme"]');
      await attendre(page, (e) => e.haut === 'site:leboncoin');
      await toucherDans('site:leboncoin', '[data-fs-champ="shoe_size"]');
      await attendre(page, (e) => e.haut === 'valeurs:leboncoin:shoe_size');
      await toucherDans('valeurs:leboncoin:shoe_size', '[data-fs-valeur="42"]');
      x = await attendre(page, (e) => e.haut === 'site:leboncoin' && e.etatSite && e.etatSite.pret === '1');
      dit(x.etatSite && x.etatSite.pret === '1' && /Prête/.test(x.etatSite.t), `${nom} A4 Univers et Pointure touchés : « Prête »`, x.etatSite);
      await shot('A4c-lbc-prete');
      await toucherDans('site:leboncoin', '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);

      // A5 · Vestiaire
      await toucher(page, tactile, '[data-fs-site="vestiaire"]');
      await attendre(page, (e) => e.haut === 'site:vestiaire');
      await toucherDans('site:vestiaire', '[data-fs-champ="categorie"]');
      await attendre(page, (e) => e.haut === 'arbre:vestiaire' && e.noeuds.length);
      await toucherDans('arbre:vestiaire', '[data-fs-noeud="2"]'); await attendre(page, (e) => e.fil === '2');
      await toucherDans('arbre:vestiaire', '[data-fs-noeud="7"]'); await attendre(page, (e) => e.fil === '2/7');
      await toucherDans('arbre:vestiaire', '[data-fs-noeud="70"]');
      x = await attendre(page, (e) => e.haut === 'site:vestiaire' && e.etatSite && e.etatSite.pret === '1');
      dit(x.etatSite && x.etatSite.pret === '1' && (await lire(page, () => (document.querySelector('[data-fs-feuille="site:vestiaire"] [data-fs-chemin]') || {}).getAttribute('data-fs-chemin'))) === '2/7/70', `${nom} A5 Vestiaire : Homme › Chaussures › Baskets (2/7/70) ⇒ « Prête »`, x.etatSite);
      await toucherDans('site:vestiaire', '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);

      // A6 · eBay : jamais chargé, puis chargé
      await toucher(page, tactile, '[data-fs-site="ebay"]');
      await attendre(page, (e) => e.haut === 'site:ebay');
      await toucherDans('site:ebay', '[data-fs-champ="categorie"]');
      x = await attendre(page, (e) => e.haut === 'arbre:ebay' && e.arbre === 'jamais');
      dit(x.arbre === 'jamais' && /Charge une fois les catégories d’eBay/.test(x.hautTexte) && !x.noeuds.length, `${nom} A6 eBay jamais chargé : « Charge une fois les catégories d’eBay », aucune liste`, x);
      await shot('A6-ebay-jamais'); await visuel('A6 jamais');
      await toucherDans('arbre:ebay', '[data-fs-charger-ebay]');
      x = await attendre(page, (e) => e.haut === 'arbre:ebay' && e.noeuds.length);
      dit(x.noeuds.join() === '11450,99' && ecrits.some((w) => w.id === 'ebay_categories' && w.n === 4 && w.owner === 'banc'), `${nom} A6 chargé : l’arbre d’eBay (compacté par le serveur) montré ET rangé (ebay_categories, 4 nœuds, au nom du vendeur)`, { x: x.noeuds, ecrits });
      await toucherDans('arbre:ebay', '[data-fs-noeud="11450"]'); await attendre(page, (e) => e.fil === '11450');
      await toucherDans('arbre:ebay', '[data-fs-noeud="93427"]'); await attendre(page, (e) => e.fil === '11450/93427');
      await toucherDans('arbre:ebay', '[data-fs-noeud="15709"]');
      x = await attendre(page, (e) => e.haut === 'site:ebay' && e.champs.length >= 4);
      dit(x.champs.filter((c) => c.r === '1').map((c) => c.c).join() === 'Marque,Pointure EU' && /Marque/.test(x.etatSite.t), `${nom} A6 SES caractéristiques pour Baskets : Marque et Pointure EU obligatoires`, x);
      await toucherDans('site:ebay', '[data-fs-champ="Marque"]');
      await attendre(page, (e) => e.haut === 'valeurs:ebay:Marque');
      await page.fill('[data-fs-feuille="valeurs:ebay:Marque"] [data-fs-cherche]', 'Puma');
      await page.waitForSelector('[data-fs-feuille="valeurs:ebay:Marque"] [data-fs-libre]', { timeout: 4000 });
      await shot('A6b-ebay-texte-libre');
      await toucherDans('valeurs:ebay:Marque', '[data-fs-libre]');
      await attendre(page, (e) => e.haut === 'site:ebay');
      await toucherDans('site:ebay', '[data-fs-champ="Pointure EU"]');
      await attendre(page, (e) => e.haut === 'valeurs:ebay:Pointure EU');
      await page.fill('[data-fs-feuille="valeurs:ebay:Pointure EU"] [data-fs-cherche]', '44').catch(() => {});
      const libreListe = await lire(page, () => !!document.querySelector('[data-fs-feuille="valeurs:ebay:Pointure EU"] [data-fs-libre]'));
      dit(!libreListe, `${nom} A6 « Pointure EU » (liste d’eBay) : aucun texte libre proposé`, libreListe);
      await page.fill('[data-fs-feuille="valeurs:ebay:Pointure EU"] [data-fs-cherche]', '').catch(() => {});
      await toucherDans('valeurs:ebay:Pointure EU', '[data-fs-valeur="42"]');
      x = await attendre(page, (e) => e.haut === 'site:ebay' && e.etatSite && e.etatSite.pret === '1');
      dit(x.etatSite && x.etatSite.pret === '1' && x.champs.find((c) => c.c === 'Marque').v === 'Puma', `${nom} A6 Marque « Puma » (texte libre accepté par eBay) et Pointure 42 : « Prête »`, x);
      await shot('A6c-ebay-prete'); await visuel('A6');
      await toucherDans('site:ebay', '[data-fs-fermer]');
      x = await attendre(page, (e) => !e.haut && Object.values(e.sites).every((s) => s.pret === '1'));
      dit(Object.values(x.sites).every((s) => s.pret === '1') && Object.keys(x.sites).join() === 'vinted,leboncoin,vestiaire,ebay', `${nom} A6 « Sur chaque site » : les 4 sites « Prête »`, x.sites);
      await auVu('[data-fs-sites]'); await shot('A6d-tous-prets'); await visuel('A6 tous');

      // A7 · « Continuer » : la fiche enregistrée
      await toucher(page, tactile, '[data-atv-continuer="fiche"]');
      await page.waitForTimeout(500);
      const f = await lire(page, () => window.__store.vrm_fiches_neuves.efs401abc);
      const s = f.sites || {};
      dit(f.catalogId === '1242' && f.categorie === 'Hommes > Chaussures > Baskets' && f.taille === '42' && f.etat === 'Très bon état' && (f.couleurs || []).join() === 'Blanc'
        && s.leboncoin && s.leboncoin.categorie.id === '53' && s.leboncoin.attributs.univers === 'Homme' && s.vestiaire.categorie.id === '70' && s.ebay.categorie.id === '15709' && s.ebay.attributs.Marque === 'Puma',
      `${nom} A7 la fiche enregistrée : catalogId 1242, chemin exact, et SES choix par site (53, 70, 15709 + champs)`, f);

      // A8 · « Publier » : ce qui part
      await ouvrir('ou-vendre');
      await page.waitForFunction(() => { const e = document.querySelector('[data-atvp-comptes]'); return e && !e.getAttribute('aria-busy'); }, null, { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(600);
      // (le bouton change d'écran sous le doigt : le geste est rendu tout de suite, sans attendre que Playwright le revoie)
      // (1er janv. 2027) « Publier cet article » a quatre étapes depuis le 21 déc. (publier-refonte) : « Continuer » jusqu'à « Vérifier ».
      for (let i = 0; i < 5 && !(await page.evaluate(() => !!document.querySelector('[data-atvp-publier]'))); i++) { await page.evaluate(() => { const b = document.querySelector('[data-pg-continuer]'); if (b) b.click(); }); await page.waitForTimeout(300); }
      await page.waitForFunction(() => { const e = document.querySelector('[data-pg-recap-site="ebay"]'); return e && e.getAttribute('data-pg-recap-etat') !== 'lecture'; }, null, { timeout: 6000 }).catch(() => {});
      const rE = await lire(page, () => { const e = document.querySelector('[data-pg-recap-site="ebay"]'); return e && { etat: e.getAttribute('data-pg-recap-etat'), champ: e.getAttribute('data-pg-recap-champ') }; });
      dit(rE && rE.etat === 'pret', `${nom} A8 « Vérifier » : eBay « Prêt » avec SES caractéristiques choisies dans la fiche`, rE);
      await page.evaluate(() => document.querySelector('[data-atvp-publier]').click());
      await page.waitForFunction(() => window.__demandes.length >= 3 && window.__ebay.some((e) => e.quoi === 'preparer'), null, { timeout: 8000 }).catch(() => {});
      const d = await lire(page, () => ({ demandes: window.__demandes, ebay: window.__ebay }));
      const dl = d.demandes.find((x) => x.site === 'leboncoin'), dv = d.demandes.find((x) => x.site === 'vestiaire'), di = d.demandes.find((x) => x.site === 'vinted'), pe = d.ebay.find((x) => x.quoi === 'preparer');
      dit(dl && dl.reponses['leboncoin|categorieId'] === '53' && dl.reponses['leboncoin|sous'] === 'Chaussures' && dl.reponses['leboncoin|univers'] === 'Homme' && dl.reponses['leboncoin|taille'] === '42' && dl.reponses.categorie === 'chaussures/baskets/homme',
        `${nom} A8 la tâche Leboncoin porte l’identifiant 53, « Chaussures », Univers « Homme », Pointure 42, et la catégorie VRM de l’identifiant Vinted`, dl);
      dit(dv && dv.reponses['vestiaire|categorieId'] === '70' && dv.reponses['vestiaire|univers'] === 'Homme' && dv.reponses['vestiaire|sous'] === 'Baskets', `${nom} A8 la tâche Vestiaire porte l’identifiant 70 et Homme › Chaussures › Baskets`, dv);
      dit(pe && pe.categorie === '15709' && pe.aspects && pe.aspects.Marque === 'Puma' && pe.aspects['Pointure EU'] === '42', `${nom} A8 le brouillon eBay : la catégorie 15709 et SES caractéristiques`, pe);
      dit(di && di.compte === '111', `${nom} A8 la tâche Vinted part (la fiche porte le chemin exact et l’identifiant 1242)`, di);
      await shot('A8-publie');

      // P · (22 déc., ia-categories) « Proposé » : la catégorie COMPLÈTE de chaque site (jusqu'à la feuille) et la pointure, d'après
      // le titre et la description — ici par les RÈGLES (le Chromium du banc n'a pas le modèle) ; rien n'est posé sans SON toucher.
      await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
      await page.evaluate(() => { try { localStorage.clear(); localStorage.setItem('banc_store', JSON.stringify({ vrm_fiches_neuves: { efs401abc: { id: 'efs401abc', numero: '401', origine: 'en-attente', creeAt: '2026-12-16T09:00:00Z',
        titre: 'Baskets Nike Air Max 90 homme', modele: 'Air Max 90', marque: 'Nike', taille: '42', description: 'Chaussures de sport, très bon état.', categorie: '', etat: '', couleurs: [], colis: 'moyen', prix: 65, min: '55', marquees: true,
        depot: { photos: ['p1', 'p2', 'p3'], couverture: 'p1' } } }, vinted_buyprice_by_num: { 401: 40 }, vinted_annonce_numeros: {} })); } catch (_) {} });
      await ouvrir('fiche');
      const PROP = () => [...document.querySelectorAll('[data-fs-propose]')].filter((e) => e.getClientRects().length).map((e) => ({ site: e.getAttribute('data-fs-propose'), par: e.getAttribute('data-fs-propose-par'),
        chemins: [...e.querySelectorAll('[data-fs-propose-chemin]')].map((b) => b.getAttribute('data-fs-propose-chemin')), texte: e.textContent.replace(/\s+/g, ' ').trim() }));
      const attendreP = async (site) => { const fin = Date.now() + 8000; let p = []; while (Date.now() < fin) { p = await lire(page, PROP); if (p.some((x) => x.site === site && x.chemins.length)) break; await page.waitForTimeout(100); } return p.find((x) => x.site === site) || null; };
      let pv = await attendreP('vinted');
      x = await lire(page, ETAT);
      dit(pv && pv.par === 'regles' && pv.chemins.join() === '5/1231/1242' && /Proposé/.test(pv.texte) && x.catEtat === 'vide', `${nom} P1 Vinted : « Hommes › Chaussures › Baskets » PROPOSÉE, la catégorie reste vide tant qu’il n’a pas touché`, { pv, cat: x.catEtat });
      await auVu('[data-fs-propose="vinted"]'); await shot('P1-vinted-propose'); await visuel('P1');
      await toucher(page, tactile, '[data-fs-propose="vinted"] [data-fs-propose-id="1242"]');
      x = await attendre(page, (e) => e.catEtat === 'exacte');
      dit(x.catEtat === 'exacte' && /Hommes › Chaussures › Baskets/.test(x.cat || '') && !(await lire(page, () => !!document.querySelector('[data-fs-propose="vinted"]'))), `${nom} P1 un toucher : la catégorie posée, la proposition s’efface`, x.cat);
      // Leboncoin : la catégorie, puis la pointure dans SON formulaire.
      await auVu('[data-fs-site="leboncoin"]'); await toucher(page, tactile, '[data-fs-site="leboncoin"]'); await attendre(page, (e) => e.haut === 'site:leboncoin');
      const pl = await attendreP('leboncoin');
      dit(pl && pl.chemins.join() === '8/53' && (await lire(page, () => document.querySelector('[data-fs-feuille="site:leboncoin"] [data-fs-chemin]').getAttribute('data-fs-chemin'))) === ''
        && !(await lire(page, () => !!document.querySelector('[data-fs-feuille="site:leboncoin"] [data-fs-perimee]'))), `${nom} P2 Leboncoin : « Mode › Chaussures » proposée, rien de posé (et pas « N’existe plus » sans choix)`, pl);
      await shot('P2-lbc-propose'); await visuel('P2');
      await toucherDans('site:leboncoin', '[data-fs-propose-id="53"]');
      x = await attendre(page, (e) => e.champs.some((c) => c.c === 'shoe_size'));
      await page.waitForSelector('[data-fs-propose-attributs="leboncoin"]', { timeout: 6000 }).catch(() => {});
      const pa = await lire(page, () => { const e = document.querySelector('[data-fs-propose-attributs="leboncoin"]'); return e ? { cles: e.getAttribute('data-fs-propose-cles'), texte: e.textContent.replace(/\s+/g, ' ').trim() } : null; });
      dit(pa && pa.cles === 'shoe_size' && /Pointure : 42/.test(pa.texte) && x.champs.find((c) => c.c === 'shoe_size').v === '', `${nom} P3 Leboncoin : « Pointure : 42 » proposée dans SA liste (Univers jamais deviné), rien de posé`, { pa, champs: x.champs });
      await auVu('[data-fs-propose-attributs="leboncoin"]'); await shot('P3-lbc-attributs'); await visuel('P3');
      await toucherDans('site:leboncoin', '[data-fs-propose-valider="attributs"]');
      x = await attendre(page, (e) => (e.champs.find((c) => c.c === 'shoe_size') || {}).v === '42');
      dit((x.champs.find((c) => c.c === 'shoe_size') || {}).v === '42' && !(x.champs.find((c) => c.c === 'univers') || {}).v, `${nom} P3 un toucher : Pointure 42 posée, Univers laissé à lui`, x.champs);
      await toucherDans('site:leboncoin', '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);
      // Vestiaire : univers › catégorie › sous-catégorie ; « Pourquoi ? » ne parle pas d'IA quand ce sont les règles.
      await auVu('[data-fs-site="vestiaire"]'); await toucher(page, tactile, '[data-fs-site="vestiaire"]'); await attendre(page, (e) => e.haut === 'site:vestiaire');
      const pc = await attendreP('vestiaire');
      await toucherDans('site:vestiaire', '[data-fs-propose-pourquoi]');
      const raison = await lire(page, () => { const e = document.querySelector('[data-fs-propose-raison]'); return e ? { par: e.getAttribute('data-fs-propose-raison'), t: e.textContent } : null; });
      dit(pc && pc.chemins.join() === '2/7/70' && raison && raison.par === 'regles' && !/\bIA\b|Chrome/.test(raison.t + pc.texte), `${nom} P4 Vestiaire : « Homme › Chaussures › Baskets » proposée ; « Pourquoi ? » sans IA ici`, { pc, raison });
      await shot('P4-vc-pourquoi'); await visuel('P4');
      await toucherDans('site:vestiaire', '[data-fs-propose-id="70"]');
      x = await attendre(page, (e) => e.etatSite && e.etatSite.pret === '1');
      dit(x.etatSite && x.etatSite.pret === '1', `${nom} P4 un toucher : Vestiaire « Prête »`, x.etatSite);
      await toucherDans('site:vestiaire', '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);
    }

    // B1 · rien jamais lu : la phrase de chaque site
    mode = 'vide'; ebayRange = null;
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`); await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
    await ouvrir('fiche');
    await auVu('[data-atv-choisir="categorie"]');
    await toucher(page, tactile, '[data-atv-choisir="categorie"]');
    let y = await attendre(page, (e) => e.haut === 'arbre:vinted' && e.arbre === 'jamais');
    dit(y.arbre === 'jamais' && /Ouvre Vinted une fois pour charger les catégories/.test(y.hautTexte) && !y.noeuds.length && !(await lire(page, () => !!document.querySelector('[data-fs-feuille="arbre:vinted"] [data-fs-cherche]'))),
      `${nom} B1 Vinted jamais lu : « Ouvre Vinted une fois pour charger les catégories », aucune liste ni recherche`, y);
    await shot('B1-vinted-jamais'); await visuel('B1');
    await toucherDans('arbre:vinted', '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);
    for (const [site, phrase] of [['leboncoin', /Ouvre Leboncoin une fois pour charger les catégories/], ['vestiaire', /Ouvre Vestiaire une fois pour charger les catégories/]]) {
      await auVu(`[data-fs-site="${site}"]`);
      await toucher(page, tactile, `[data-fs-site="${site}"]`); await attendre(page, (e) => e.haut === 'site:' + site);
      await toucherDans('site:' + site, '[data-fs-champ="categorie"]');
      y = await attendre(page, (e) => e.haut === 'arbre:' + site && e.arbre === 'jamais');
      dit(y.arbre === 'jamais' && phrase.test(y.hautTexte) && !y.noeuds.length, `${nom} B1 ${site} jamais lu : sa phrase, aucune liste`, y.hautTexte);
      if (site === 'leboncoin') await shot('B1b-lbc-jamais');
      await toucherDans('arbre:' + site, '[data-fs-fermer]'); await attendre(page, (e) => e.haut === 'site:' + site);
      await toucherDans('site:' + site, '[data-fs-fermer]'); await attendre(page, (e) => !e.haut);
    }
    // B2 · lecture ratée : « Pas lu pour l'instant » + Réessayer
    mode = 'panne';
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    await ouvrir('fiche');
    await auVu('[data-atv-choisir="categorie"]');
    await toucher(page, tactile, '[data-atv-choisir="categorie"]');
    y = await attendre(page, (e) => e.haut === 'arbre:vinted' && e.arbre === 'pas-su');
    dit(y.arbre === 'pas-su' && /Pas lu pour l’instant/.test(y.hautTexte) && !y.noeuds.length, `${nom} B2 lecture ratée : « Pas lu pour l’instant », aucune liste`, y);
    await shot('B2-pas-su');
    mode = 'plein';
    await toucherDans('arbre:vinted', '[data-fs-reessayer]');
    y = await attendre(page, (e) => e.haut === 'arbre:vinted' && e.noeuds.length);
    dit(y.noeuds.join() === '1904,5,1918', `${nom} B2 « Réessayer » relit : l’arbre arrive`, y);
    dit(!lus.some((l) => /\|data$|\|\*$|\|$/.test(l) && /catalogue|categories|formulaires/.test(l) && !/lbc_formulaires\|f:data/.test(l)), `${nom} lectures projetées seulement (jamais select=data sur un catalogue)`, lus.filter((l) => /catalogue|categories/.test(l)).slice(-8));
    dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  } finally { await ctx.close(); }
}
(async () => {
  global.__compacter = (await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay-arbre.js'))).compacterArbreEbay;
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [
    { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' },
  ];
  try {
    if (PROUVE) {
      let manquees = 0;
      for (const mu of Object.keys(MUTATIONS)) {
        await construire(mu); rouges = 0; verts = 0;
        try { await passe(nav, passes[1], { seulB: mu === 'arbre-invente' }); } catch (_) { rouges++; }
        console.log(rouges ? `  ✅ mutation « ${mu} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mu} » : rien n’a rougi`);
        if (!rouges) manquees++;
      }
      rouges = manquees;
    } else {
      await construire(null);
      for (const p of passes) { try { await passe(nav, p); } catch (e) { dit(false, `${p.largeur} ${p.theme} · passe`, String(e && e.stack || e)); } }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
