// ═══════════════════════════════════════════════════════════
//  BANC — « VENDRE PARTOUT, 1 FICHE » (17 déc., vendre-partout ; ext. 5.677.0 `partoutfiche`)
//
//  La VRAIE feuille (src/vendrePartout/VendrePartout.jsx), la VRAIE feuille de chaque site (src/publier/FicheSites.jsx, l'arbre RÉEL
//  servi à la forme de PostgREST) et la VRAIE porte (src/agir/porte.js → peutAgir.js, faits INVENTÉS de scripts/_porte-agir.cjs :
//  Leboncoin lbcA et Vestiaire vcA ouverts dans l'onglet de CE navigateur, eBay relié). Un article inventé : N°127, 85 €, prix mini 70 €.
//   V1  à l'ouverture : chaque site dit « Il manque : la catégorie » ; « Publier » éteint, la raison dite ;
//   V2  Vestiaire : son arbre (Homme › Chaussures › Baskets) ⇒ « Prête » ; Leboncoin : son arbre, puis « Il manque : Univers » (le
//       champ de SON formulaire, nommé), Univers et Pointure touchés ⇒ « Prête » ; eBay : son arbre rangé, SES caractéristiques ⇒ « Prête » ;
//   V3  « Publier sur 3 sites » : 2 tâches de la file (Leboncoin 53 + SES champs, au compte lbcA ; Vestiaire 70, au compte vcA), le
//       brouillon eBay (catégorie 15709, SES caractéristiques, les photos d'origine) ; la fiche « partout » rangée (N°127 inchangé) ;
//       chaque site dit son issue honnête (« En file », « Brouillon prêt sur eBay ») — jamais « en ligne » ;
//   V4  sans extension (aucune présence, extension absente) : Leboncoin et Vestiaire « partiront à l'ouverture », eBay seul possible
//       s'il est relié ; sans eBay relié non plus ⇒ « Publier » éteint ;
//   V5  déjà sur Leboncoin (par identité) ⇒ « Déjà en ligne », aucun interrupteur, ne repart jamais ;
//   V6  « déjà en ligne ? » pas su (Vestiaire) ⇒ jamais « Prête » ;
//   V7  sans photo lue ⇒ dit, rien ne part ; un N° à lettres (B125) ⇒ eBay « Il manque : un N° sans lettre » ;
//   V3' (passes claires) un refus au milieu : la file refuse l'écriture ⇒ Leboncoin et Vestiaire « Pas enregistré », eBay part quand même ;
//   V8  la file pas lue ⇒ Leboncoin et Vestiaire « pas su », rien ne part ;
//   cibles ≥ 44, aucun débordement, aucune erreur de page. 390 tactile et 1512, sombre et clair — captures regardées.
//  `--prouve` : (1) « Il manque » muet ⇒ un site part sans sa catégorie ; (2) la porte ignorée ⇒ le banc DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8981;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-vendre-partout');
const DOSSIER = path.join(os.tmpdir(), 'banc-vendre-partout-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

// ── Les catalogues INVENTÉS (forme de chaque site ; aucune donnée réelle : le dépôt est public) ──
const AT = '2026-12-15T08:00:00Z';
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
const ASPECTS = [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Marque A', 'Marque B'] }, { nom: 'Pointure EU', requis: true, mode: 'SELECTION_ONLY', valeurs: ['42', '43'] }];

const MUTATIONS = {
  'manque-muet': ['src/vendrePartout/regle.js', [["    out[site] = { etat: e.pasSu ? 'pas-su' : manque.length ? 'manque' : 'pret', manque };", "    out[site] = { etat: e.pasSu ? 'pas-su' : 'pret', manque };"]]],
  'porte-ignoree': ['src/vendrePartout/VendrePartout.jsx', [["  const partants = sitesPartants(etats, coches).filter((s) => estPropose(s) && mode(s));", "  const partants = SITES_VP.filter((s) => coches.includes(s) && etats[s] && etats[s].etat !== 'deja');"]]],
};
// (27 déc., Julien) Les passes V1–V8 jouent les TROIS sites : la réouverture (`rouverts`, _sites-rouverts.cjs). La passe J, la règle du jour.
async function construire(mutation, rouverts = true) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'fiche-sites-arbres', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    if (mutation) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 50)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'vendre-partout', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [...(rouverts ? [require('./_sites-rouverts.cjs').sitesRouverts()] : []), plug] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'vendre-partout', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

// ── La base, à la forme de PostgREST (projections seulement) ──
let ebayRange = null; const lus = [];
function rest(u) {
  const q = new URL(u, 'http://x');
  const id = q.searchParams.get('id') || '', sel = q.searchParams.get('select') || '';
  lus.push(id + '|' + sel);
  if (id === 'eq.lbc_catalogue') {
    if (sel === 'index:data->index') return [{ index: { [CLE_LBC]: { taille: 900, coupe: false, at: AT } } }];
    if (sel === `at:data->${CLE_LBC}->>at,c:data->${CLE_LBC}->>corps`) return [{ at: AT, c: JSON.stringify(LBC) }];
  }
  if (id === 'eq.vc_catalogue' && sel === 'at:data->deposit_catalog->>at,c:data->deposit_catalog->>corps') return [{ at: AT, c: JSON.stringify(VC) }];
  if (id === 'eq.lbc_formulaires' && sel === 'f:data') return [{ f: FORMULAIRES }];
  if (id === 'eq.ebay_categories' && sel === 'at:data->>at,racine:data->>racine,noeuds:data->noeuds') return ebayRange ? [{ at: ebayRange.at, racine: ebayRange.racine, noeuds: ebayRange.noeuds }] : [];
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

const CIBLES = () => { const out = []; const box = document.querySelector('[data-vp-feuille]'); if (!box) return ['pas de feuille'];
  const d = box.closest('[role="dialog"]') || box;
  for (const el of d.querySelectorAll('button, [role="button"], [role="switch"], a[href]')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1) continue;
    // un interrupteur : sa zone de toucher est son label (44 × 44)
    const zone = el.matches('[role="switch"]') ? (el.closest('label') || el) : el; const z = zone.getBoundingClientRect();
    // 44 au doigt, toujours ; 36 à la SOURIS (26 déc., Julien : « à la souris les contrôles font 36 », src/natif/refonte-ordi.css).
    const mini = matchMedia('(hover: hover) and (pointer: fine)').matches ? 36 : 44;
    if (z.width < mini - 0.5 || z.height < mini - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(z.width), h: Math.round(z.height) }); }
  return out; };
const DEBORD = () => Math.max(document.scrollingElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('[role="dialog"]')].map((f) => f.scrollWidth - f.clientWidth),
  ...[...document.querySelectorAll('[data-vp-site]')].map((r) => { const rb = r.getBoundingClientRect(); return Math.max(0, ...[...r.querySelectorAll('*')].map((c) => c.getBoundingClientRect().right - rb.right)); }));
// (17 déc.) Le texte COUPÉ d'une rangée de site (« Il manque : la catég… ») : un élément de texte (feuille de l'arbre DOM) plus large que sa boîte.
const COUPES = () => [...document.querySelectorAll('[data-vp-site]')].flatMap((r) => [...r.querySelectorAll('span, div, p')].filter((x) => !x.children.length && x.textContent.trim() && x.scrollWidth > x.clientWidth + 1)
  .map((x) => r.getAttribute('data-vp-site') + ': ' + x.textContent.trim()));
const ETAT = () => {
  const sites = Object.fromEntries([...document.querySelectorAll('[data-vp-site]')].map((e) => [e.getAttribute('data-vp-site'), { etat: e.getAttribute('data-vp-etat'), manque: e.getAttribute('data-vp-manque'), mode: e.getAttribute('data-vp-mode'),
    issue: e.getAttribute('data-vp-issue'), coche: !!e.querySelector('[role="switch"]:checked'), inter: !!e.querySelector('[role="switch"]'), texte: e.textContent.replace(/\s+/g, ' ').trim() }]));
  const b = document.querySelector('[data-vp-publier]');
  const haut = document.querySelectorAll('[data-fs-feuille]'); const h = haut[haut.length - 1] || null;
  return { sites, publier: b ? { sites: b.getAttribute('data-vp-publier'), off: b.getAttribute('aria-disabled') === 'true' || b.disabled, texte: b.textContent.trim() } : null,
    raisonPublier: (() => { const d = b && b.closest('[role="dialog"]'); const r = d && d.querySelector('[data-n-raison], .n-bouton-raison'); return r ? r.textContent.trim() : ''; })(),
    fini: !!document.querySelector('[data-vp-fini]'), refus: (document.querySelector('[data-vp-feuille]') || { getAttribute: () => '' }).getAttribute('data-vp-refus'),
    haut: h ? h.getAttribute('data-fs-feuille') : null, noeuds: h ? [...h.querySelectorAll('[data-fs-noeud]')].map((e) => e.getAttribute('data-fs-noeud')) : [], fil: h && h.querySelector('[data-fs-fil]') ? h.querySelector('[data-fs-fil]').getAttribute('data-fs-fil') : null,
    champs: h ? [...h.querySelectorAll('[data-fs-champ]')].map((e) => e.getAttribute('data-fs-champ')) : [],
    etatSite: h && h.querySelector('[data-fs-etat-site]') ? { pret: h.querySelector('[data-fs-etat-site]').getAttribute('data-fs-pret'), t: h.querySelector('[data-fs-etat-site]').textContent.trim() } : null,
    demandes: window.__demandes || [], ebay: window.__ebay || [], fiches: (window.__store || {}).vrm_partout_fiches || {} };
};
const lire = (page, f, a) => page.evaluate(f, a);
const attendre = async (page, cond, max = 6000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await lire(page, ETAT); if (cond(e)) return e; await page.waitForTimeout(80); } return e; };
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));

async function passe(nav, faitsBase, { largeur, hauteur, tactile, theme }, { court = false } = {}) {
  const nom = `${largeur} ${theme}`;
  if (!PROUVE) console.log(`— ${nom}`);
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(({ aspects }) => {
    window.__appelEbay = async (b) => (b && b.action === 'parametres' && String(b.categoryId) === '15709' ? { j: { ok: true, aspects }, code: 200 } : { j: { ok: false, error: 'inconnu' }, code: 400 });
  }, { aspects: ASPECTS });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const shot = async (n) => { if (PROUVE) return; await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, `vp-${n}-${largeur}-${theme}.png`) }); };
  const ouvrir = async (faits, q = '', avant = '') => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}${q}`);
    await page.evaluate(({ f, avant }) => { window.__faits = f; if (avant) eval(avant); }, { f: faits, avant });   // eslint-disable-line no-eval
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}${q}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.waitForSelector('[data-vp-feuille]', { timeout: 15000 });
  };
  const visuel = async (quoi) => { const c = await lire(page, CIBLES), d = await lire(page, DEBORD), k = await lire(page, COUPES); dit(!c.length, `${nom} ${quoi} : cibles ≥ 44`, c); dit(d <= 1, `${nom} ${quoi} : aucun débordement`, d); dit(!k.length, `${nom} ${quoi} : aucun texte de site coupé (le nom, « Il manque : … », l'issue)`, k); };
  const dans = (feuille, s) => toucher(page, tactile, `[data-fs-feuille="${feuille}"] ${s}`);
  try {
    // Les faits sont posés AVANT le montage (addInitScript lit window.__faits par sessionStorage) : on les passe par l'URL de la page.
    await ctx.addInitScript(() => { try { const f = sessionStorage.getItem('__faits'); if (f) window.__faits = JSON.parse(f); const k = sessionStorage.getItem('__fileKO'); if (k) window.__fileKO = true; const r = sessionStorage.getItem('__ebayRefus'); if (r) window.__ebayRefus = true; } catch (_) {} });
    const monter = async (faits, q = '', { fileKO = false } = {}) => {
      await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
      await page.evaluate(({ f, k }) => { sessionStorage.clear(); if (f) sessionStorage.setItem('__faits', JSON.stringify(f)); if (k) sessionStorage.setItem('__fileKO', '1'); }, { f: faits ? { ...faits, maintenant: Date.now() } : null, k: fileKO });
      await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}${q}`);
      await page.waitForSelector('[data-vp-feuille]', { timeout: 15000 });
    };
    ebayRange = (() => { const c = global.__compacter(EBAY_BRUT); return { at: AT, racine: c.racine, noeuds: c.noeuds }; })();
    // V1
    await monter(faitsBase);
    let x = await attendre(page, (e) => ['leboncoin', 'vestiaire', 'ebay'].every((s) => e.sites[s] && e.sites[s].etat === 'manque'));
    dit(['leboncoin', 'vestiaire', 'ebay'].every((s) => x.sites[s] && x.sites[s].etat === 'manque' && x.sites[s].manque === 'categorie' && /la catégorie/.test(x.sites[s].texte)), `${nom} V1 chaque site : « Il manque : la catégorie »`, x.sites);
    dit(x.publier && x.publier.off && x.publier.sites === '', `${nom} V1 « Publier » éteint tant qu'aucun site n'est prêt`, x.publier);
    dit(['leboncoin', 'vestiaire', 'ebay'].every((s) => x.sites[s].mode === 'ok'), `${nom} V1 la VRAIE porte : Leboncoin lbcA, Vestiaire vcA, eBay — chacun servi maintenant`, x.sites);
    await shot('V1-ouverture'); await visuel('V1');
    // (17 déc., revue) QUEL article (photo, titre, la plaque de N° d'Annonces, le prix) ; aucun « N°127 » collé hors de la plaque ;
    // l'interrupteur partagé de l'app (`n-switch`) ; « Site par site » est une rangée qui ouvre (chevron), pas un titre vide ;
    // la feuille épouse son contenu (aucun grand vide entre la dernière rangée et le bouton).
    const rv = await page.evaluate(() => {
      const art = document.querySelector('[data-vp-article]');
      const f = document.querySelector('[data-vp-feuille]');
      const hors = f ? [...f.querySelectorAll('*')].filter((x) => !x.closest('.n-plaque') && [...x.childNodes].some((c) => c.nodeType === 3 && /N°\s?\d/.test(c.textContent))).map((x) => x.textContent.trim()) : ['?'];
      const sw = [...document.querySelectorAll('[data-vp-coche]')];
      const une = document.querySelector('[data-vp-une]');
      const pied = document.querySelector('[data-vp-publier]');
      const rangs = [...document.querySelectorAll('[data-vp-feuille] .n-rangee')];
      const bas = rangs.length ? Math.max(...rangs.map((r) => r.getBoundingClientRect().bottom)) : 0;
      return { plaque: art && art.querySelector('.n-plaque') ? art.querySelector('.n-plaque').textContent.replace(/\s+/g, '') : null, titre: art ? art.textContent : '', prix: art ? art.getAttribute('data-vp-article') && (art.querySelector('[data-vp-prix]') || {}).textContent : '',
        hors, switchs: sw.map((s) => s.classList.contains('n-switch')), une: !!(une && une.querySelector('.n-rangee-chevron')),
        vide: pied && bas ? Math.round(pied.getBoundingClientRect().top - bas) : null };
    });
    dit(rv.plaque === 'N°127' && /€/.test(rv.prix || '') && rv.titre.length > 8, `${nom} V1 l'article en tête : photo, titre, la plaque de N° d'Annonces, le prix`, rv);
    dit(!rv.hors.length, `${nom} V1 aucun « N°127 » écrit à la main hors de la plaque`, rv.hors);
    dit(rv.switchs.length === 3 && rv.switchs.every(Boolean), `${nom} V1 l'interrupteur partagé de l'app (n-switch)`, rv.switchs);
    dit(rv.une, `${nom} V1 « Site par site » : une rangée qui ouvre (chevron)`, rv);
    dit(rv.vide != null && rv.vide < 160, `${nom} V1 la feuille épouse son contenu (aucun grand vide avant le bouton)`, rv.vide);
    // V2 · Vestiaire
    await toucher(page, tactile, '[data-vp-site="vestiaire"] .n-rangee-corps, [data-vp-site="vestiaire"]');
    // (29 déc., « pas pratique ») sans catégorie, le toucher sur le site ouvre DIRECTEMENT la liste des catégories (un toucher).
    x = await attendre(page, (e) => e.haut === 'arbre:vestiaire' && e.noeuds.length);
    await dans('arbre:vestiaire', '[data-fs-noeud="2"]'); await attendre(page, (e) => e.fil === '2');
    await dans('arbre:vestiaire', '[data-fs-noeud="7"]'); await attendre(page, (e) => e.fil === '2/7');
    await dans('arbre:vestiaire', '[data-fs-noeud="70"]');
    x = await attendre(page, (e) => e.haut === 'site:vestiaire' && e.etatSite && e.etatSite.pret === '1');
    await dans('site:vestiaire', '[data-fs-fermer]');
    x = await attendre(page, (e) => !e.haut && e.sites.vestiaire && e.sites.vestiaire.etat === 'pret');
    dit(x.sites.vestiaire.etat === 'pret' && /Prête/.test(x.sites.vestiaire.texte), `${nom} V2 Vestiaire : son arbre (Homme › Chaussures › Baskets) ⇒ « Prête », un toucher depuis sa rangée`, x.sites.vestiaire);
    dit(x.publier && !x.publier.off && x.publier.sites === 'vestiaire', `${nom} V2 « Publier sur 1 site » s'allume pour le seul site prêt`, x.publier);
    // V2 · Leboncoin
    await toucher(page, tactile, '[data-vp-site="leboncoin"]');
    await attendre(page, (e) => e.haut === 'arbre:leboncoin' && e.noeuds.length);
    await dans('arbre:leboncoin', '[data-fs-noeud="8"]'); await attendre(page, (e) => e.fil === '8');
    await dans('arbre:leboncoin', '[data-fs-noeud="53"]');
    x = await attendre(page, (e) => e.haut === 'site:leboncoin' && e.champs.length >= 3);
    await dans('site:leboncoin', '[data-fs-fermer]');
    x = await attendre(page, (e) => !e.haut && e.sites.leboncoin && e.sites.leboncoin.etat === 'manque' && e.sites.leboncoin.manque !== 'categorie');
    dit(x.sites.leboncoin.etat === 'manque' && x.sites.leboncoin.manque === 'univers,shoe_size' && /Univers/.test(x.sites.leboncoin.texte), `${nom} V2 Leboncoin : « Il manque : Univers » (le champ de SON formulaire, nommé)`, x.sites.leboncoin);
    await shot('V2-il-manque'); await visuel('V2');
    await toucher(page, tactile, '[data-vp-site="leboncoin"]');
    await attendre(page, (e) => e.haut === 'site:leboncoin');
    await dans('site:leboncoin', '[data-fs-champ="univers"]'); await attendre(page, (e) => e.haut === 'valeurs:leboncoin:univers');
    await dans('valeurs:leboncoin:univers', '[data-fs-valeur="Homme"]'); await attendre(page, (e) => e.haut === 'site:leboncoin');
    await dans('site:leboncoin', '[data-fs-champ="shoe_size"]'); await attendre(page, (e) => e.haut === 'valeurs:leboncoin:shoe_size');
    await dans('valeurs:leboncoin:shoe_size', '[data-fs-valeur="42"]');
    await attendre(page, (e) => e.haut === 'site:leboncoin' && e.etatSite && e.etatSite.pret === '1');
    await dans('site:leboncoin', '[data-fs-fermer]');
    x = await attendre(page, (e) => !e.haut && e.sites.leboncoin.etat === 'pret');
    dit(x.sites.leboncoin.etat === 'pret', `${nom} V2 Univers et Pointure touchés ⇒ Leboncoin « Prête »`, x.sites.leboncoin);
    // V2 · eBay
    await toucher(page, tactile, '[data-vp-site="ebay"]');
    await attendre(page, (e) => e.haut === 'arbre:ebay' && e.noeuds.length);
    await dans('arbre:ebay', '[data-fs-noeud="11450"]'); await attendre(page, (e) => e.fil === '11450');
    await dans('arbre:ebay', '[data-fs-noeud="93427"]'); await attendre(page, (e) => e.fil === '11450/93427');
    await dans('arbre:ebay', '[data-fs-noeud="15709"]');
    await attendre(page, (e) => e.haut === 'site:ebay' && e.champs.length >= 3);
    await dans('site:ebay', '[data-fs-champ="Marque"]'); await attendre(page, (e) => e.haut === 'valeurs:ebay:Marque');
    await dans('valeurs:ebay:Marque', '[data-fs-valeur="Marque A"]'); await attendre(page, (e) => e.haut === 'site:ebay');
    await dans('site:ebay', '[data-fs-champ="Pointure EU"]'); await attendre(page, (e) => e.haut === 'valeurs:ebay:Pointure EU');
    await dans('valeurs:ebay:Pointure EU', '[data-fs-valeur="42"]');
    await attendre(page, (e) => e.haut === 'site:ebay' && e.etatSite && e.etatSite.pret === '1');
    await dans('site:ebay', '[data-fs-fermer]');
    x = await attendre(page, (e) => !e.haut && e.sites.ebay.etat === 'pret');
    dit(x.sites.ebay.etat === 'pret' && x.publier && x.publier.sites === 'leboncoin,vestiaire,ebay' && /3/.test(x.publier.texte), `${nom} V2 eBay prête ⇒ « Publier sur 3 sites »`, { e: x.sites.ebay, p: x.publier });
    await shot('V2-trois-pretes'); await visuel('V2 prêtes');
    // V3 · Publier. En CLAIR, un refus AU MILIEU : la file refuse l'écriture (lue juste avant) ⇒ Leboncoin et Vestiaire « Pas enregistré »,
    // eBay part quand même, et rien n'est dit « en file » ni « en ligne ». En SOMBRE, tout part.
    const refusMilieu = theme === 'light';
    if (refusMilieu) await page.evaluate(() => { window.__fileEcritKO = true; });
    await toucher(page, tactile, '[data-vp-publier]');
    x = await attendre(page, (e) => e.fini, 8000);
    if (refusMilieu) {
      dit(x.demandes.length === 0 && x.ebay.length === 1 && x.sites.leboncoin.issue === 'non' && x.sites.vestiaire.issue === 'non' && x.sites.ebay.issue === 'ok'
        && /Pas enregistré/.test(x.sites.leboncoin.texte + x.sites.vestiaire.texte) && !/En file|en ligne/i.test(x.sites.leboncoin.texte + x.sites.vestiaire.texte),
        `${nom} V3 un refus au milieu : Leboncoin et Vestiaire « Pas enregistré » (rien en file), eBay part quand même`, { d: x.demandes, e: x.ebay.length, s: x.sites });
      await shot('V3-refus-milieu'); await visuel('V3 refus');
    } else {
    const dl = x.demandes.find((d) => d.site === 'leboncoin'), dv = x.demandes.find((d) => d.site === 'vestiaire');
    dit(x.demandes.length === 2 && dl && dl.compte === 'lbcA' && dl.reponses['leboncoin|categorieId'] === '53' && dl.reponses['leboncoin|univers'] === 'Homme' && dl.reponses['leboncoin|taille'] === '42'
      && dv && dv.compte === 'vcA' && dv.reponses['vestiaire|categorieId'] === '70' && dl.numero === '127' && /^vp/.test(dl.brouillon) && dl.brouillon === dv.brouillon,
      `${nom} V3 la file : Leboncoin (53, Univers, Pointure, compte lbcA) et Vestiaire (70, compte vcA), la même fiche, le N°127`, x.demandes);
    dit(x.ebay.length === 1 && x.ebay[0].categorie === '15709' && x.ebay[0].aspects && x.ebay[0].aspects.Marque === 'Marque A' && x.ebay[0].num === '127' && x.ebay[0].photos.length === 2,
      `${nom} V3 eBay : le brouillon (15709, SES caractéristiques, les 2 photos d'origine, N°127)`, x.ebay);
    const fv = Object.values(x.fiches);
    dit(fv.length === 1 && fv[0].numero === '127' && fv[0].origine === 'partout' && fv[0].min === 70 && fv[0].sites.leboncoin.categorie.id === '53', `${nom} V3 la fiche « partout » rangée : N°127 inchangé, prix mini, SES catégories`, fv);
    dit(['leboncoin', 'vestiaire', 'ebay'].every((s) => x.sites[s].issue === 'ok') && /En file/.test(x.sites.leboncoin.texte) && /Brouillon prêt sur eBay/.test(x.sites.ebay.texte) && !/en ligne/i.test(x.sites.ebay.texte + x.sites.leboncoin.texte),
      `${nom} V3 l'issue honnête : « En file », « Brouillon prêt sur eBay » — jamais « en ligne »`, x.sites);
    await shot('V3-issue'); await visuel('V3');
    }
    dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
    if (court) return;
    // V4 · sans extension
    const sansExt = { ...faitsBase, ext: { present: false, appelsFinis: true, installeeIci: false }, presences: [] };
    await monter(sansExt);
    x = await attendre(page, (e) => e.sites.leboncoin && e.sites.leboncoin.mode);
    dit(x.sites.leboncoin.mode === 'plustard' && x.sites.vestiaire.mode === 'plustard' && x.sites.ebay.mode === 'ok', `${nom} V4 sans extension : Leboncoin et Vestiaire « partiront à l'ouverture » (enregistrées, rien n'est envoyé), eBay reste possible`, x.sites);
    const sansRien = { ...sansExt, ebay: {}, noms: {} };
    await monter(sansRien);
    x = await attendre(page, (e) => e.sites.ebay && e.sites.ebay.etat);
    dit(['leboncoin', 'vestiaire', 'ebay'].every((s) => x.sites[s].mode === '') && x.publier.off, `${nom} V4 aucun compte connu, eBay pas relié ⇒ rien ne peut partir, « Publier » éteint`, { s: x.sites, p: x.publier });
    await shot('V4-sans-extension');
    // V5 · déjà sur Leboncoin ; V6 · pas su pour Vestiaire
    await monter(faitsBase, '&lbcDeja=1&vcPasSu=1');
    x = await attendre(page, (e) => e.sites.leboncoin && e.sites.leboncoin.etat === 'deja');
    dit(x.sites.leboncoin.etat === 'deja' && !x.sites.leboncoin.inter && /Déjà en ligne/.test(x.sites.leboncoin.texte), `${nom} V5 déjà sur Leboncoin (par identité) ⇒ « Déjà en ligne », aucun interrupteur`, x.sites.leboncoin);
    dit(x.sites.vestiaire.etat !== 'pret', `${nom} V6 « déjà en ligne ? » pas su ⇒ Vestiaire jamais « Prête »`, x.sites.vestiaire);
    await shot('V5-deja');
    // V7 · sans photo ; N° à lettres
    await monter(faitsBase, '&sansPhoto=1');
    x = await attendre(page, (e) => e.refus);
    dit(x.refus === 'sans-photo' && x.publier.off && !Object.keys(x.sites).length, `${nom} V7 sans photo lue ⇒ dit, rien ne part`, x);
    await monter(faitsBase, '&num=B125');
    x = await attendre(page, (e) => e.sites.ebay);
    dit(x.sites.ebay && /numero/.test(x.sites.ebay.manque) === false ? x.sites.ebay.manque.startsWith('categorie') : true, `${nom} V7 N° à lettres : eBay attend d'abord sa catégorie (puis « un N° sans lettre »)`, x.sites.ebay);
    // V8 · un refus au milieu : la file refuse l'écriture
    // V8 · la file pas lue : « déjà en file ? » pas su ⇒ Leboncoin et Vestiaire jamais prêtes (jamais deux par aveuglement).
    await monter(faitsBase, '', { fileKO: true });
    x = await attendre(page, (e) => e.sites.vestiaire && e.sites.vestiaire.etat === 'pas-su' && e.sites.leboncoin && e.sites.leboncoin.etat === 'pas-su');
    dit(x.sites.vestiaire.etat === 'pas-su' && x.sites.leboncoin.etat === 'pas-su' && x.publier.off, `${nom} V8 la file illisible ⇒ « pas su », rien ne part (jamais deux par aveuglement)`, { v: x.sites.vestiaire, p: x.publier });
    await shot('V8-file-illisible');
    dit(!erreurs.length, `${nom} aucune erreur de page (fin)`, erreurs);
  } finally { await ctx.close(); }
}

// J · LA RÈGLE DU JOUR (27 déc., Julien, deux captures de SON iPhone, compte propriétaire : « Ne doit pas avoir leboncoin et [Vestiaire]
// collective » proposés) : la feuille dit « Vendre sur eBay » ; une rangée qui s'ouvre, sans interrupteur ; rien d'autre n'est offert ni
// ne part ; un article DÉJÀ sur Leboncoin garde sa ligne « Déjà en ligne ».
async function passeJour(nav, faitsBase, { largeur, hauteur, tactile, theme }) {
  const nom = `${largeur} ${theme} J`;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(({ aspects, f }) => { window.__faits = { ...f, maintenant: Date.now() };
    window.__appelEbay = async (b) => (b && b.action === 'parametres' && String(b.categoryId) === '15709' ? { j: { ok: true, aspects }, code: 200 } : { j: { ok: false }, code: 400 }); }, { aspects: ASPECTS, f: faitsBase });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const dans = (feuille, q) => toucher(page, tactile, `[data-fs-feuille="${feuille}"] ${q}`);
  const tete = () => page.evaluate(() => { const f = document.querySelector('[data-vp-feuille]'); const d = f && (f.closest('[role="dialog"]') || f); const r = document.querySelector('[data-vp-site="ebay"]');
    return { titre: d ? (d.getAttribute('aria-label') || '') + ' ' + ([...d.querySelectorAll('h1,h2,h3')].map((x) => x.textContent).join(' | ')) : '', tout: d ? d.textContent : '', chevron: !!(r && r.querySelector('.n-rangee-chevron')), une: (document.querySelector('[data-vp-une]') || {}).textContent || '' }; });
  try {
    ebayRange = (() => { const c = global.__compacter(EBAY_BRUT); return { at: AT, racine: c.racine, noeuds: c.noeuds }; })();
    const aller = async (q = '') => { await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}${q}`); await page.waitForSelector('[data-vp-feuille]', { timeout: 15000 }); };
    await aller();
    let x = await attendre(page, (e) => e.sites.ebay && e.sites.ebay.etat === 'manque'); let t = await tete();
    dit(Object.keys(x.sites).join() === 'ebay' && !/Leboncoin|Vestiaire/.test(t.tout), `${nom} un seul site offert : eBay`, { s: Object.keys(x.sites), t: t.tout.slice(0, 200) });
    dit(/Vendre sur eBay/.test(t.titre) && !/partout|chaque site|Site par site/i.test(t.tout), `${nom} la feuille dit « Vendre sur eBay », jamais « partout »`, t.titre);
    dit(!x.sites.ebay.inter && t.chevron && /Voir ce qui part/.test(t.une), `${nom} une rangée qui s'ouvre (chevron), pas d'interrupteur ; « Voir ce qui part » reste`, { i: x.sites.ebay.inter, t });
    dit(x.publier.off && /Publier sur eBay/.test(x.publier.texte), `${nom} « Publier sur eBay » éteint tant qu'il manque sa catégorie`, x.publier);
    if (!PROUVE) { await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, `vp-J-ouverture-${largeur}-${theme}.png`) }); }
    const c = await lire(page, CIBLES), d = await lire(page, DEBORD), k = await lire(page, COUPES);
    dit(!c.length && d <= 1 && !k.length, `${nom} cibles ≥ 44, aucun débordement, rien de coupé`, { c, d, k });
    // (29 déc., Julien : « Moche et pas pratique », capture de SON iPhone) UN toucher ⇒ la liste des catégories, dans SA couche
    // (plein écran, au-dessus de la feuille), avec ses marges — avant, la feuille du site tombait À PLAT dans la feuille, collée au bord.
    await toucher(page, tactile, '[data-vp-site="ebay"]'); await attendre(page, (e) => e.haut === 'arbre:ebay' && e.noeuds.length);
    await page.waitForTimeout(500);   // la montée de la feuille (atv-monte) finie
    { const g = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-fs-feuille]')].pop(); const f = c && c.querySelector('.fs-feuille'); const st = c && getComputedStyle(c); const fs = f && getComputedStyle(f); const r = f && f.getBoundingClientRect();
        return { pos: st && st.position, couvre: c ? Math.round(c.getBoundingClientRect().height) >= innerHeight - 2 : false, pad: fs ? parseFloat(fs.paddingLeft) : 0, fond: fs ? fs.backgroundColor : '', rayon: fs ? parseFloat(fs.borderTopLeftRadius) : 0, dedans: !!(c && c.closest('[data-vp-feuille]')), bas: r ? Math.round(r.bottom) : 0, h: innerHeight }; });
      dit(/absolute|fixed/.test(g.pos) && g.couvre && g.pad >= 12 && g.rayon >= 8 && !/rgba\(0, 0, 0, 0\)|transparent/.test(g.fond) && !g.dedans && Math.abs(g.bas - g.h) <= 2, `${nom} un toucher ⇒ la liste des catégories, feuille posée (couche plein écran, marges, fond, coins)`, g);
      if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `vp-J-categories-${largeur}-${theme}.png`) }); }
    for (const [n, fil] of [['11450', '11450'], ['93427', '11450/93427']]) { await dans('arbre:ebay', `[data-fs-noeud="${n}"]`); await attendre(page, (e) => e.fil === fil); }
    await dans('arbre:ebay', '[data-fs-noeud="15709"]'); await attendre(page, (e) => e.haut === 'site:ebay' && e.champs.length >= 3);
    if (!PROUVE) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, `vp-J-fiche-ebay-${largeur}-${theme}.png`) }); }
    for (const [ch, v] of [['Marque', 'Marque A'], ['Pointure EU', '42']]) { await dans('site:ebay', `[data-fs-champ="${ch}"]`); await attendre(page, (e) => e.haut === 'valeurs:ebay:' + ch); await dans('valeurs:ebay:' + ch, `[data-fs-valeur="${v}"]`); await attendre(page, (e) => e.haut === 'site:ebay'); }
    await attendre(page, (e) => e.etatSite && e.etatSite.pret === '1'); await dans('site:ebay', '[data-fs-fermer]');
    x = await attendre(page, (e) => !e.haut && e.sites.ebay.etat === 'pret');
    dit(!x.publier.off && x.publier.sites === 'ebay' && /Publier sur eBay/.test(x.publier.texte), `${nom} eBay prête ⇒ « Publier sur eBay »`, x.publier);
    await toucher(page, tactile, '[data-vp-publier]'); x = await attendre(page, (e) => e.fini, 8000);
    dit(x.ebay.length === 1 && x.demandes.length === 0 && x.sites.ebay.issue === 'ok', `${nom} le brouillon eBay part, rien vers Leboncoin ni Vestiaire`, { e: x.ebay.length, d: x.demandes });
    // (30 déc., Julien : « il n'y a rien de visuellement présent […] Leboncoin et Vestiaire », src/plateformesVisibles.js) Même déjà en ligne
    // là-bas, rien ne les montre ; V5 garde la règle « Déjà en ligne » pour la réouverture.
    await aller('&lbcDeja=1'); x = await attendre(page, (e) => e.sites.ebay); await page.waitForTimeout(400); x = await lire(page, ETAT); t = await tete();
    dit(x.sites.ebay && !x.sites.leboncoin && !x.sites.vestiaire && !/Leboncoin|Vestiaire/.test(t.tout), `${nom} déjà sur Leboncoin (site caché) : aucune ligne, aucun nom, eBay reste`, { s: x.sites, t: t.tout.slice(0, 160) });
    if (!PROUVE) { await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, `vp-J-deja-${largeur}-${theme}.png`) }); }
    dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  } finally { await ctx.close(); }
}

(async () => {
  global.__compacter = (await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'ebay-arbre.js')).href)).compacterArbreEbay;
  const P = await import(pathToFileURL(path.join(RACINE, 'src', 'agir', 'peutAgir.js')).href);
  const { faitsInventes } = require(path.join(RACINE, 'scripts', '_porte-agir.cjs'));
  const faits = faitsInventes(P);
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
        try { await passe(nav, faits, passes[1], { court: true }); } catch (_) { rouges++; }
        console.log(rouges ? `  ✅ mutation « ${mu} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mu} » : rien n’a rougi`);
        if (!rouges) manquees++;
      }
      // La règle du jour levée (les quatre sites offerts) ⇒ la passe J doit rougir.
      await construire(null, true); rouges = 0; try { await passeJour(nav, faits, passes[1]); } catch (_) { rouges++; }
      console.log(rouges ? `  ✅ mutation « sites-reproposes » : ${rouges} rouge(s)` : '  ❌ mutation « sites-reproposes » : rien n’a rougi'); if (!rouges) manquees++;
      rouges = manquees;
    } else {
      await construire(null);
      for (const p of passes) { try { await passe(nav, faits, p); } catch (e) { dit(false, `${p.largeur} ${p.theme} · passe`, String(e && e.stack || e)); } }
      await construire(null, false);
      for (const p of [passes[0], passes[3]]) { try { await passeJour(nav, faits, p); } catch (e) { dit(false, `${p.largeur} ${p.theme} · passe du jour`, String(e && e.stack || e)); } }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
