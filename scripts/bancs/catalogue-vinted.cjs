// ═══════════════════════════════════════════════════════════
//  BANC — LES VRAIS CHOIX DE VINTED DANS LA FICHE (20 déc., catalogue-vinted, ext. `cataloguechamps`)
//
//  Julien : « il faut absolument que l'extension capte un coup toutes les marques proposées par Vinted. Pour après pouvoir faire
//  une liste déroulante […] pour les catégories, pour les tailles, pour les états, pour tout […] en fonction de chaque catégorie,
//  il faut que l'extension puisse s'adapter à ce que Vinted demande. »
//  Le VRAI atelier (src/atelier/Atelier.jsx, src/publier/ChoixVinted.jsx, catalogueVinted*.js) sur une base INVENTÉE servie à la
//  FORME de PostgREST : l'arbre de Vinted, le schéma capté de chaque catégorie (`vinted_champs_{id}`), les marques captées
//  (`vinted_catalogue_marques`), les couleurs (`vinted_listes`). L'extension est simulée (`extSait`, `vmrCmd`).
//   C1  la marque : la feuille des marques de Vinted, leur nombre et « liste en cours de remplissage » (jamais « complète ») ;
//       taper filtre ; SA frappe fait chercher l'extension (recherche apprise) et la marque trouvée s'ajoute ; choisie ⇒ son id ;
//   C2  la catégorie dans SON arbre ; Baskets ⇒ EXACTEMENT ses champs : taille (grille), état (SES valeurs), aucune matière ;
//   C3  Vases ⇒ aucune taille ; état, matière (SES valeurs, obligatoire), ses autres champs (liste ⇒ puces ; sans liste ⇒
//       « À remplir sur Vinted ») ;
//   C4  une catégorie jamais ouverte sur Vinted ⇒ le geste : « Ouvre « Vendre » sur vinted.fr et choisis cette catégorie une fois. » ;
//   C5  « Continuer » : la fiche porte les identifiants (catalog_id, brand_id, size_id, status_id, color_ids) ; le paquet du DÉPÔT
//       (src/depot/regles.js, celui que l'extension reçoit) les porte ;
//   C6  marques jamais captées ⇒ « Ouvre « Vendre » sur vinted.fr une fois », aucune liste ;
//   cibles ≥ 44, aucun débordement, aucune erreur de page. 390 tactile et 1512, sombre et clair — captures regardées.
//  (« une capture partielle n'écrase pas une complète » se juge côté extension, sur le vrai fond : scripts/audit-catalogue-vinted.cjs.)
//  `--prouve` : chaque mutation (schéma ignoré, ids pas enregistrés, recherche de l'extension coupée, liste dite complète) DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 8976;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-catalogue-vinted');
const DOSSIER = path.join(os.tmpdir(), 'banc-catalogue-vinted-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

// ── Ce que l'extension a capté, INVENTÉ, à la forme des lignes qu'elle écrit (aucune donnée réelle : le dépôt est public) ──
const AT = '2026-12-20T08:00:00Z';
const VINTED = { catalogs: [
  { id: 1904, title: 'Femmes', catalogs: [{ id: 4, title: 'Vêtements', catalogs: [{ id: 10, title: 'Robes', catalogs: [] }] }] },
  { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }, { id: 1238, title: 'Bottes', catalogs: [] }] }] },
  { id: 1918, title: 'Maison', catalogs: [{ id: 1920, title: 'Décoration', catalogs: [{ id: 1934, title: 'Vases', catalogs: [] }] }] },
] };
const GRILLES = { 1242: { options: [{ id: 776, t: '42' }, { id: 777, t: '43' }] } };
// `vinted_champs_{id}.champs` : ce que `champsGrilleVinted` tire de la réponse de `item_upload/attributes` (audit-catalogue-vinted E1).
const CHAMPS = {
  1242: [{ code: 'size', nom: 'Taille', requis: true, multi: false, options: [{ id: 776, t: '42' }, { id: 777, t: '43' }] },
    { code: 'status', nom: 'État', requis: true, multi: false, options: [{ id: 6, t: 'Neuf avec étiquette' }, { id: 2, t: 'Très bon état' }] }],
  1934: [{ code: 'status', nom: 'État', requis: true, multi: false, options: [{ id: 6, t: 'Neuf avec étiquette' }, { id: 2, t: 'Très bon état' }, { id: 3, t: 'Bon état' }] },
    { code: 'material', nom: 'Matière', requis: true, multi: true, max: 3, options: [{ id: 43, t: 'Verre' }, { id: 44, t: 'Céramique' }] },
    { code: 'style', nom: 'Style', requis: false, multi: false, options: [{ id: 901, t: 'Moderne' }, { id: 902, t: 'Rétro' }] },
    { code: 'measurements', nom: 'Mesures', requis: false, multi: false, options: [] }],
};
const MARQUES = { 53: 'Nike', 1452: 'Nike ACG', 14: 'Adidas' };
const ADRESSE = { chemin: '/api/v2/brands', cle: 'keyword', autres: { per_page: '20' } };
const COULEURS = { 1: 'Noir', 3: 'Gris', 12: 'Blanc' };

const MUTATIONS = {
  'schema-ignore': ['src/atelier/Atelier.jsx', [['const FV = champsCat && Array.isArray(champsCat.champs) ? champsFiche(champsCat.champs) : null;', 'const FV = null;']]],
  'ids-pas-enregistres': ['src/atelier/Atelier.jsx', [['champs.vintedIds = idsAvecLibelles(', 'champs.vintedIdsX = idsAvecLibelles(']]],
  'recherche-coupee': ['src/publier/ChoixVinted.jsx', [['const r = await chercherMarquesExtension(M, t);', 'const r = null;']]],
  'liste-complete': ['src/publier/ChoixVinted.jsx', [['data-cv-complet="0">{tr(\'cv.marques.enCours\', { n: etat.n })}', 'data-cv-complet="1">{etat.n}']]],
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
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'fiche-sites-arbres', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

// ── La base, à la forme de PostgREST. `marques` : 'plein' · 'jamais' (la ligne n'existe pas) ──
let modeMarques = 'plein'; const lus = [];
function rest(u) {
  const q = new URL(u, 'http://x');
  const id = q.searchParams.get('id') || '', sel = q.searchParams.get('select') || '';
  lus.push(id + '|' + sel);
  if (id === 'eq.vinted_catalogue') {
    if (sel === 'at:data->>at') return [{ at: AT }];
    if (sel === 'c:data->>corps') return [{ c: JSON.stringify(VINTED) }];
    if (sel === 'at:data->>at,c:data->>corps') return [{ at: AT, c: JSON.stringify(VINTED) }];
  }
  if (id === 'eq.vinted_catalogue_marques') {
    if (modeMarques === 'jamais') return [];
    if (sel === 'at:data->>at,n:data->>n,a:data->adresse') return [{ at: AT, n: String(Object.keys(MARQUES).length), a: ADRESSE }];
    if (sel === 'm:data->marques') return [{ m: MARQUES }];
  }
  const ch = /^eq\.vinted_champs_(\d+)$/.exec(id);
  if (ch && sel === 'at:data->>at,c:data->champs') return CHAMPS[ch[1]] ? [{ at: AT, c: CHAMPS[ch[1]] }] : [];
  if (id === 'eq.vinted_listes' && sel === 'c:data->couleurs') return [{ c: COULEURS }];
  if (/^eq\.(lbc_catalogue|vc_catalogue|ebay_categories|lbc_formulaires)$/.test(id)) return [];
  const m = /^in\.\((.*)\)$/.exec(id);
  if (m && sel === 'id,o:data->options,s:data->sansTaille') return m[1].split(',').map((x) => x.replace('vinted_tailles_', '')).filter((c) => GRILLES[c]).map((c) => ({ id: 'vinted_tailles_' + c, o: GRILLES[c].options, s: null }));
  return null;
}
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url);
  if (u.startsWith('/rest/v1/app_data') && req.method === 'POST') { req.on('data', () => {}); req.on('end', () => { res.writeHead(201); res.end(); }); return; }
  if (u.startsWith('/rest/v1/app_data')) { const r = rest(u); if (!r) { res.writeHead(400); res.end('[]'); return; } res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r)); return; }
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
    const x = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
    const dessus = document.elementFromPoint(x, y); if (b.top >= 0 && b.bottom <= innerHeight && dessus && !el.contains(dessus) && !dessus.contains(el)) continue;
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const DEBORD = () => Math.max(document.scrollingElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.fs-feuille, .atv-feuille')].map((f) => f.scrollWidth - f.clientWidth),
  ...[...document.querySelectorAll('.fs-ligne, .atv-champ')].flatMap((r) => { const rb = (r.closest('.atv-liste, .atv-carte') || r).getBoundingClientRect(); if (rb.width <= 1) return [0]; return [...r.querySelectorAll('*')].filter((c) => !c.closest('.atv-puces:not(.is-ligne), .fs-fil')).map((c) => { const b = c.getBoundingClientRect(); return b.width > 0 ? Math.round(b.right - rb.right) : 0; }); }));
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
const lire = (page, f, a) => page.evaluate(f, a);
const ETAT = () => {
  const a = (s, k) => { const e = document.querySelector(s); return e ? e.getAttribute(k) : null; };
  const t = (s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  const haut = document.querySelectorAll('[data-fs-feuille]'); const h = haut[haut.length - 1] || null;
  const dans = (s) => (h ? [...h.querySelectorAll(s)] : []);
  const puces = (k) => [...document.querySelectorAll(`[data-atv-puce="${k}"]`)].map((e) => e.getAttribute('data-atv-valeur') || e.textContent.trim());
  return { haut: h ? h.getAttribute('data-fs-feuille') : null, hautTexte: h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 400) : '',
    noeuds: dans('[data-fs-noeud]').map((e) => e.getAttribute('data-fs-noeud')), fil: h && h.querySelector('[data-fs-fil]') ? h.querySelector('[data-fs-fil]').getAttribute('data-fs-fil') : null,
    resultats: dans('[data-fs-feuille-id]').map((e) => e.getAttribute('data-fs-feuille-id')),
    marquesEtat: h && h.querySelector('[data-cv-marques]') ? h.querySelector('[data-cv-marques]').getAttribute('data-cv-marques') : null,
    marquesN: h && h.querySelector('[data-cv-marques-n]') ? h.querySelector('[data-cv-marques-n]').getAttribute('data-cv-marques-n') : null,
    complet: h && h.querySelector('[data-cv-complet]') ? h.querySelector('[data-cv-complet]').getAttribute('data-cv-complet') : null,
    marquesListe: dans('[data-cv-marque]').map((e) => e.getAttribute('data-cv-marque')),
    marqueId: a('[data-atv-champ="marqueVinted"]', 'data-cv-marque-id'), marque: t('[data-cv-choisir-marque]'),
    schema: a('[data-cv-schema]', 'data-cv-schema'), codes: a('[data-cv-schema]', 'data-cv-codes'), note: a('[data-cv-champs]', 'data-cv-champs'), noteTexte: t('[data-cv-champs]'),
    taille: !!document.querySelector('[data-atv-champ="taille"]'), tailles: [...document.querySelectorAll('[data-atv-taille-option]')].map((e) => e.getAttribute('data-atv-taille-option')),
    etats: puces('etat'), matieres: puces('matiere'), matiere: !!document.querySelector('[data-atv-champ="matiere"]'), couleurs: puces('couleur'),
    attrs: [...document.querySelectorAll('[data-cv-attr]')].map((e) => ({ c: e.getAttribute('data-cv-attr'), r: e.getAttribute('data-cv-requis'), o: [...e.querySelectorAll('[data-cv-option]')].map((x) => x.getAttribute('data-cv-option')).join(), surVinted: !!e.querySelector('[data-cv-sur-vinted]') })),
    cat: t('[data-atv-choisir="categorie"]'), catEtat: a('[data-atv-cat]', 'data-atv-cat') };
};
const attendre = async (page, cond, max = 6000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await lire(page, ETAT); if (cond(e)) return e; await page.waitForTimeout(80); } return e; };

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const nom = `${largeur} ${theme}`;
  if (!PROUVE) console.log(`— ${nom}`);
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(() => {
    window.__extSait = (k) => (k === 'cataloguechamps' ? 'ok' : 'absente');
    // La recherche apprise, rejouée par l'extension (forme de `chercherMarquesVinted`) : « adi » trouve une marque que la liste n'a pas.
    window.__vmrCmd = async (m) => (m && m.cmd === 'marquesVintedChercher' ? { accepte: true, marques: /^adi/i.test(m.q || '') ? [{ id: 162, t: 'Adidas Originals' }] : [] } : null);
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const shot = async (n) => { if (!PROUVE) { await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); } };
  const ouvrir = async () => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.evaluate(() => window.__ouvrir({ ficheId: 'efs401abc', vue: 'fiche' }));
    await page.waitForSelector('[data-atv-ecran="fiche"]', { timeout: 20000 });
  };
  const visuel = async (quoi) => { const c = await lire(page, CIBLES), d = await lire(page, DEBORD); dit(!c.length, `${nom} ${quoi} : cibles ≥ 44`, c); dit(d <= 0, `${nom} ${quoi} : aucun débordement`, d); };
  const auVu = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
  const dans = (feuille, s) => toucher(page, tactile, `[data-fs-feuille="${feuille}"] ${s}`);
  const categorie = async (chemin) => {
    await auVu('[data-atv-choisir="categorie"]'); await toucher(page, tactile, '[data-atv-choisir="categorie"]');
    await attendre(page, (e) => e.haut === 'arbre:vinted' && e.noeuds.length);
    if (chemin.length && (await lire(page, ETAT)).fil) { await dans('arbre:vinted', '[data-fs-cran=""]'); await attendre(page, (e) => e.fil === ''); }
    for (let i = 0; i < chemin.length; i++) { await dans('arbre:vinted', `[data-fs-noeud="${chemin[i]}"]`); if (i < chemin.length - 1) await attendre(page, (e) => e.fil === chemin.slice(0, i + 1).join('/')); }
    return attendre(page, (e) => !e.haut && e.catEtat === 'exacte');
  };
  try {
    modeMarques = 'plein';
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`); await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
    await ouvrir();
    // C1 · la marque
    let x = await attendre(page, (e) => e.marqueId);
    dit(x.marqueId === '53', `${nom} C1 « Nike » écrit sur la fiche = la marque 53 de Vinted (exacte et seule dans SA liste)`, x);
    await auVu('[data-cv-choisir-marque]'); await toucher(page, tactile, '[data-cv-choisir-marque]');
    x = await attendre(page, (e) => e.haut === 'marques:vinted' && e.marquesEtat === 'liste');
    dit(x.marquesN === '3' && x.complet === '0' && /3 marques · liste en cours de remplissage/.test(x.hautTexte) && x.marquesListe.join() === '53,1452', `${nom} C1 la feuille des marques : 3 captées, « liste en cours de remplissage », filtrée sur « Nike » (Nike, Nike ACG)`, x);
    await shot('C1-marques'); await visuel('C1 marques');
    await page.fill('[data-fs-feuille="marques:vinted"] [data-fs-cherche]', 'adid');
    x = await attendre(page, (e) => e.marquesListe.join() === '14');
    dit(x.marquesListe.join() === '14', `${nom} C1 taper « adid » filtre : Adidas seule`, x.marquesListe);
    await page.fill('[data-fs-feuille="marques:vinted"] [data-fs-cherche]', 'adi');
    x = await attendre(page, (e) => e.marquesListe.includes('162'), 5000);
    const cmds = await lire(page, () => (window.__cmds || []).map((c) => c.cmd + ':' + c.q));
    dit(x.marquesListe.includes('162') && x.marquesN === '4' && cmds.includes('marquesVintedChercher:adi'), `${nom} C1 SA frappe « adi » : l’extension cherche chez Vinted, « Adidas Originals » s’ajoute (4 marques)`, { x: x.marquesListe, n: x.marquesN, cmds });
    await shot('C1b-marques-recherche');
    await dans('marques:vinted', '[data-cv-marque="162"]');
    x = await attendre(page, (e) => !e.haut && e.marqueId === '162');
    dit(x.marqueId === '162' && /Adidas Originals/.test(x.marque || ''), `${nom} C1 « Adidas Originals » touchée : la fiche porte la marque 162`, x);

    // C2 · Baskets : exactement ses champs
    x = await categorie([5, 1231, 1242]);
    x = await attendre(page, (e) => e.schema === 'lu');
    dit(x.schema === 'lu' && x.codes === 'size,status' && x.tailles.join() === '42,43' && x.etats.join() === 'Neuf avec étiquette,Très bon état' && !x.matiere && !x.attrs.length,
      `${nom} C2 Baskets : taille (42, 43), état (SES 2 valeurs), ni matière ni autre champ — exactement ce que Vinted demande`, x);
    await auVu('[data-cv-schema]'); await shot('C2-baskets'); await visuel('C2');

    // C3 · Vases : aucune taille ; état, matière, autres
    x = await categorie([1918, 1920, 1934]);
    x = await attendre(page, (e) => e.schema === 'lu' && /material/.test(e.codes || ''));
    const style = x.attrs.find((a) => a.c === 'style'), mes = x.attrs.find((a) => a.c === 'measurements');
    dit(x.codes === 'status,material,style,measurements' && !x.taille && x.etats.join() === 'Neuf avec étiquette,Très bon état,Bon état' && x.matieres.join() === 'Verre,Céramique'
      && style && style.r === '0' && style.o === '901,902' && mes && mes.surVinted && x.attrs.length === 2,
      `${nom} C3 Vases : aucune taille ; état (3), matière (Verre, Céramique), Style en puces, Mesures « À remplir sur Vinted »`, x);
    await auVu('[data-cv-schema]'); await shot('C3-vases'); await visuel('C3');

    // C4 · Bottes : jamais ouverte sur Vinted ⇒ le geste
    x = await categorie([5, 1231, 1238]);
    x = await attendre(page, (e) => e.note === 'jamais');
    dit(x.note === 'jamais' && /Ouvre « Vendre » sur vinted\.fr et choisis cette catégorie une fois/.test(x.noteTexte || '') && x.schema === 'jamais', `${nom} C4 Bottes jamais ouverte sur Vinted : le geste dit`, x);
    await auVu('[data-cv-champs]'); await shot('C4-geste'); await visuel('C4');

    // C5 · Baskets, taille, état, couleur ⇒ Continuer ⇒ les identifiants
    await categorie([5, 1231, 1242]); await attendre(page, (e) => e.schema === 'lu' && e.tailles.length);
    await auVu('[data-atv-taille-option="42"]'); await toucher(page, tactile, '[data-atv-taille-option="42"]');
    await auVu('[data-atv-puce="etat"]'); await toucher(page, tactile, '[data-atv-puce="etat"][data-atv-valeur="Très bon état"]');
    await auVu('[data-atv-puce="couleur"]'); await toucher(page, tactile, '[data-atv-puce="couleur"][data-atv-valeur="Blanc"]');
    x = await lire(page, ETAT);
    dit(x.couleurs.join() === 'Noir,Gris,Blanc', `${nom} C5 les couleurs : la liste de Vinted (captée), pas une liste écrite à la main`, x.couleurs);
    await toucher(page, tactile, '[data-atv-continuer="fiche"]');
    await page.waitForTimeout(500);
    const f = await lire(page, () => window.__store.vrm_fiches_neuves.efs401abc);
    const i = (f && f.vintedIds) || {};
    dit(i.catalog_id === 1242 && i.brand_id === 162 && i.size_id === 776 && i.status_id === 2 && (i.color_ids || []).join() === '12' && i.libelles && i.libelles.marque === 'Adidas Originals',
      `${nom} C5 la fiche enregistrée porte catalog_id 1242, brand_id 162, size_id 776, status_id 2, color_ids [12] (et les libellés d’où ils viennent)`, i);
    const p = global.__payloadDepot(f, []);
    dit(p.ids && p.ids.catalog_id === 1242 && p.ids.brand_id === 162 && p.ids.size_id === 776 && p.ids.status_id === 2, `${nom} C5 le paquet du dépôt (celui que l’extension reçoit) porte ces identifiants`, p.ids);

    // C6 · marques jamais captées
    modeMarques = 'jamais';
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`); await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
    await ouvrir();
    await auVu('[data-cv-choisir-marque]'); await toucher(page, tactile, '[data-cv-choisir-marque]');
    x = await attendre(page, (e) => e.haut === 'marques:vinted' && e.marquesEtat);
    dit(x.marquesEtat === 'jamais' && /Ouvre « Vendre » sur vinted\.fr une fois/.test(x.hautTexte) && !x.marquesListe.length && !(await lire(page, () => !!document.querySelector('[data-fs-feuille="marques:vinted"] [data-fs-cherche]'))),
      `${nom} C6 marques jamais captées : « Ouvre « Vendre » sur vinted.fr une fois », aucune liste ni recherche`, x);
    await shot('C6-marques-jamais'); await visuel('C6');
    dit(!lus.some((l) => /vinted_(catalogue|champs|listes)/.test(l) && /\|(data|\*)?$/.test(l)), `${nom} lectures projetées seulement (jamais select=data)`, lus.slice(-6));
    dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  } finally { await ctx.close(); }
}
(async () => {
  global.__payloadDepot = (await import('file://' + path.join(RACINE, 'src', 'depot', 'regles.js'))).payloadDepot;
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
        try { await passe(nav, passes[1]); } catch (_) { rouges++; }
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
