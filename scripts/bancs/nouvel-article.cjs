// ═══════════════════════════════════════════════════════════
//  BANC — « NOUVEL ARTICLE » PAS À PAS (21 déc. 2026, lot nouvel-article)
//  Julien (21 déc.) : « prix d'achat, c'est débile », « pas très bien accompagné », « il manque beaucoup de champs »,
//  « une petite animation quand ça analyse la photo », « on ne sait pas quand l'IA intervient ».
//  La VRAIE feuille (`Creer` global, src/enAttente/EnAttente.jsx), construite par outils/en-attente/preparer.jsx sur une base
//  INVENTÉE, des photos INVENTÉES (PNG fabriqués ici) ; l'IA du navigateur SIMULÉE à l'ordinateur (?ia=1, aucune clé).
//  390 × 844 tactile (agent iPhone) et 1512 × 900, clair et sombre. On juge par attributs et nombres (jamais un libellé) :
//   E. la frise : « étape n sur 5 » à chaque écran (data-na-etape-n / -total), un seul plein, « Retour » dès l'étape 2 ;
//   A. aucun prix d'achat demandé, à aucune étape (data-ea-champ / data-na-saisie « prixAchat ») ; rien écrit dans
//      `vinted_buyprice_by_num` ; l'étape « Prix » dit « pas encore relié à un achat » ;
//   C. TOUS les champs du formulaire : titre, marque, modèle, catégorie, taille, état, couleur(s), description ;
//      prix, colis ; les sites (Vinted et eBay ; Leboncoin et Vestiaire dans les passes « -rouverts ») ; la matière quand Vinted la propose ;
//   I. l'analyse est ANNONCÉE avant (data-na-annonce), se voit pendant (data-na-analyse="encours", balayage), puis donne son
//      bilan (data-na-remplis / data-na-averifier) = le nombre de champs marqués « rempli » / « à vérifier » ; toucher un champ
//      « à vérifier » l'éteint ; iPhone : jamais « IA » ; ordinateur avec modèle : mode « ia » ; sans modèle : UNE ligne ;
//      mouvement réduit : aucun balayage ;
//   F. « Créer l'article » ⇒ étape 8 « prêt », « Publier » (le seul plein), « Relier à un achat », la fiche porte les champs.
//   P. (21 déc., publier-refonte — le parcours de Julien) photos (+ filigrane : l'interrupteur avec Tout VRM, sinon la ligne de
//      l'offre) → analyse (Continuer éteint pendant) → description PROPOSÉE (Accepter = le plein ; Modifier ⇒ la saisie) → titre
//      PROPOSÉ (Accepter) → champs → prix PROPOSÉ d'après SES articles du même modèle (au moins deux ; sinon rien) → où → prêt.
//  (23 déc., nouvel-article-anime) Le parcours tient en 5 étapes : photos → les détails (le robot lit puis écrit chaque champ,
//  plus d'écrans « description » et « titre » à accepter : il les écrit, il les corrige) → prix → où → prêt ; l'état par défaut
//  « Très bon état ». L'interruption, la reprise et le brouillon : scripts/bancs/nouvel-article-anime.cjs.
//  `--prouve` : le banc construit aussi le code d'AVANT (git show origin/main:…) — il DOIT rougir (prix d'achat, frise, annonce).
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
const PORT = Number(process.env.BANC_PORT) || 8961;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-nouvel-article');
const DOSSIER = path.join(os.tmpdir(), 'banc-nouvel-article-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

// Un PNG INVENTÉ : un fond clair, un objet gris foncé au centre (la couleur que la règle doit lire : « Gris »).
function png(seed, w = 360, h = 450) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w * 0.34), dy = (y - h / 2) / (h * 0.22); const dans = dx * dx + dy * dy < 1;
    const v = dans ? 96 + 14 * Math.sin((x + seed * 7) / 9) : 238 - (y / h) * 18; const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v; raw[i + 1] = v; raw[i + 2] = dans ? v + 4 : v - 2; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
// (1er janv. 2027) LE FORMULAIRE SUIT LA CATÉGORIE (26 déc., Julien — src/publier/champsCategorie.js) : la matière n'est demandée QUE si Vinted
// la propose pour CETTE catégorie, avec SES valeurs. Le banc sert donc les trois cas, à la forme de PostgREST (catalogue, schéma
// `vinted_champs_{id}`, grille) : 'avec' (le schéma lu la porte) · 'sans' (lu, elle n'y est pas) · absent (rien de lu chez Vinted).
const CATALOGUE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }] }] }] };
const TAILLES = ['38', '39', '40', '41', '42', '43', '44', '45', '46'].map((t, i) => ({ id: 770 + i, t }));
const MATIERES = [{ id: 43, t: 'Cuir' }, { id: 44, t: 'Toile' }];
const champsServis = (schema) => [{ code: 'size', nom: 'Taille', requis: true, multi: false, options: TAILLES },
  { code: 'status', nom: 'État', requis: true, multi: false, options: [{ id: 6, t: 'Neuf avec étiquette' }, { id: 2, t: 'Très bon état' }, { id: 3, t: 'Bon état' }] },
  ...(schema === 'avec' ? [{ code: 'material', nom: 'Matière', requis: false, multi: true, max: 3, options: MATIERES }] : [])];
function servirSchema(url, schema) {
  const q = new URL(url).searchParams, id = q.get('id') || '', sel = q.get('select') || '';
  if (!schema) return [];
  if (id === 'eq.vinted_catalogue') return [{ at: '2026-12-20T08:00:00Z', ...(/corps/.test(sel) ? { c: JSON.stringify(CATALOGUE) } : {}) }];
  if (id === 'eq.vinted_champs_1242') return [{ at: '2026-12-20T08:00:00Z', c: champsServis(schema) }];
  if (/vinted_tailles_1242/.test(id)) return [{ id: 'vinted_tailles_1242', o: TAILLES, s: null }];
  return [];
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });

// `avant` : la feuille d'origin/main (le code d'avant), pour prouver que le banc rougit.
// `rouverts` : Leboncoin et Vestiaire rouverts (_sites-rouverts.cjs) — leur chemin reste jugé ; sans : la règle du JOUR, celle livrée.
function construire(avant, rouverts = false) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const ancien = avant ? execFileSync('git', ['show', 'origin/main:src/enAttente/EnAttente.jsx'], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 }) : null;
  // L'adresse de la base du banc et son en-tête (sans eux, le catalogue et le schéma de Vinted n'étaient jamais lus ici).
  const appBanc = path.join(DOSSIER, 'app-banc.gen.js'); fs.writeFileSync(appBanc, "export const SUPABASE_URL = ''; export const sbAuth = () => ({});\n");
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: appBanc }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (ancien) b.onLoad({ filter: /src[\\/]enAttente[\\/]EnAttente\.jsx$/ }, () => ({ contents: ancien, loader: 'jsx', resolveDir: path.join(RACINE, 'src', 'enAttente') }));
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [...(rouverts ? [require('./_sites-rouverts.cjs').sitesRouverts()] : []), muter] })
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

// Ce que montre la feuille ouverte (un seul dialogue de création visible).
const ETAT = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = f ? (f.closest('[role="dialog"]') || f) : document.body;
  const et = box.querySelector('[data-na-etape]');
  const vis = (e) => e && e.getClientRects().length > 0;
  const texte = (box.innerText || '').replace(/\s+/g, ' ');
  return {
    etape: et ? et.getAttribute('data-na-etape') : null, n: et ? Number(et.getAttribute('data-na-etape-n')) : 0, total: et ? Number(et.getAttribute('data-na-etape-total')) : 0,
    retour: vis(box.querySelector('[data-na-retour]')),
    pleins: [...box.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length,
    prixAchat: box.querySelectorAll('[data-ea-champ="prixAchat"], [data-na-saisie="prixAchat"], [data-na-champ="prixAchat"]').length,
    champs: [...box.querySelectorAll('[data-na-champ]')].map((e) => e.getAttribute('data-na-champ')),
    remplis: [...box.querySelectorAll('[data-na-champ][data-na-rempli]')].map((e) => e.getAttribute('data-na-champ')),
    verifier: [...box.querySelectorAll('[data-na-champ][data-na-verifier]')].map((e) => e.getAttribute('data-na-champ')),
    annonce: vis(box.querySelector('[data-na-annonce]')),
    prop: box.querySelector('[data-na-prop]') ? { cle: box.querySelector('[data-na-prop]').getAttribute('data-na-prop'), etat: box.querySelector('[data-na-prop]').getAttribute('data-na-prop-etat'), par: box.querySelector('[data-na-prop]').getAttribute('data-na-prop-par'), texte: ((box.querySelector('[data-na-prop-texte]') || {}).textContent || '').trim() } : null,
    accepter: vis(box.querySelector('[data-na-accepter][data-n-variante="plein"]')),
    prixPropose: box.querySelector('[data-na-prix-propose]') ? { p: box.querySelector('[data-na-prix-propose]').getAttribute('data-na-prix-propose'), n: box.querySelector('[data-na-prix-propose]').getAttribute('data-na-prix-n'), pris: box.querySelector('[data-na-prix-propose]').getAttribute('data-na-prix-pris') } : null,
    filigrane: box.querySelector('[data-na-filigrane]') ? 'auto' : box.querySelector('[data-filigrane-offre]') ? 'offre' : null,
    continuerOff: (() => { const b = box.querySelector('[data-na-continuer]'); return !!b && (b.disabled || b.getAttribute('aria-disabled') === 'true'); })(),
    analyse: box.querySelector('[data-na-analyse]') ? { etat: box.querySelector('[data-na-analyse]').getAttribute('data-na-analyse'), mode: box.querySelector('[data-na-analyse]').getAttribute('data-na-mode'),
      remplis: box.querySelector('[data-na-analyse]').getAttribute('data-na-remplis'), verifier: box.querySelector('[data-na-analyse]').getAttribute('data-na-averifier'),
      balayage: !!box.querySelector('.na-balayage'), trouves: [...box.querySelectorAll('[data-na-trouve]')].map((x) => x.getAttribute('data-na-trouve')), sansIa: vis(box.querySelector('[data-na-sans-ia]')) || !!document.querySelector('[data-na-pourquoi-ia="regles"]') } : null,   // (22 déc.) sans IA : la phrase de Julien sous « Pourquoi ? »
    badge: box.querySelector('[data-na-badge]') ? { k: box.querySelector('[data-na-badge]').getAttribute('data-na-badge'), t: box.querySelector('[data-na-badge]').textContent.trim() } : null,
    bulle: ((box.querySelector('.na-robot-bulle') || {}).textContent || '').trim(), robotTete: !!box.querySelector('.na-robot .vrm-robot'),
    tags: [...box.querySelectorAll('[data-na-trouve-verifier]')].map((x) => x.closest('[data-na-trouve]').getAttribute('data-na-trouve')),
    ecrits: [...box.querySelectorAll('[data-na-ecrit]')].map((x) => x.getAttribute('data-na-ecrit')), allume: !!box.querySelector('[data-na-allume="1"]'),
    tampon: !!box.querySelector('[data-na-tampon]'),
    rb: box.querySelector('[data-na-robot-etat]') ? (() => { const r = box.querySelector('[data-na-robot-etat]'); return { etat: r.getAttribute('data-na-robot-etat'), remplis: r.getAttribute('data-na-remplis'), verifier: r.getAttribute('data-na-averifier'), tete: !!r.querySelector('.vrm-robot') }; })() : null,
    galerie: { n: Number((box.querySelector('[data-na-galerie]') || { getAttribute: () => 0 }).getAttribute('data-na-galerie')), balayage: !!box.querySelector('.na-galerie .na-balayage') },
    pourquoiIa: (box.querySelector('[data-na-pourquoi-ia]') || { getAttribute: () => null }).getAttribute('data-na-pourquoi-ia'), sansIa: vis(box.querySelector('[data-na-sans-ia]')),
    clesBrutes: (texte.match(/\b(?:na|pg|atvp|atv|fs)\.[a-z]+(?:\.[a-zA-Z]+)?\b/g) || []).slice(0, 4), robot: box.querySelector('[data-na-robot]') ? box.querySelector('[data-na-robot]').getAttribute('data-na-robot') : null,
    etiquette: box.querySelector('[data-na-etiquette]') ? box.querySelector('[data-na-etiquette]').getAttribute('data-na-etiquette') : null,
    taillesBoutons: box.querySelectorAll('.na-choix-grille [data-na-choix="taille"]').length, tailleMenu: !!box.querySelector('select[data-na-saisie="taille"]'),
    // (27 déc., Julien : « on ne sait pas trop ce que l'IA fait ») Avec l'IA, la bande « ce que l'IA fait » (src/ia/IaClair.jsx) ; son « Pourquoi ? ».
    bandeIa: (() => { const b = [...box.querySelectorAll('[data-iac="annonce"]')].filter(vis)[0]; return b ? { mode: b.getAttribute('data-iac-mode'), moteur: b.getAttribute('data-iac-moteur'), pourquoi: !!b.querySelector('[data-iac-pourquoi="annonce"]') } : null; })(),
    matieres: [...box.querySelectorAll('[data-na-choix="matiere"]')].map((x) => x.getAttribute('data-na-valeur')),
    ia: /(^|[^\p{L}])(IA|AI)([^\p{L}]|$)/u.test(texte),
    sites: [...box.querySelectorAll('[data-fs-site]')].map((e) => e.getAttribute('data-fs-site')),
    achat: box.querySelector('[data-na-achat]') ? box.querySelector('[data-na-achat]').getAttribute('data-na-achat') : null,
    points: box.querySelectorAll('[data-n-glyphe="more"], [data-eg-actions]').length,
    debord: document.scrollingElement.scrollWidth - innerWidth,
  };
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

async function passe(nav, { largeur, hauteur, tactile, theme, ia = false, reduit = false, schema = '', rouverts = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme,
    reducedMotion: reduit ? 'reduce' : 'no-preference', ...(tactile ? { userAgent: UA_IPHONE } : {}),
    ...(process.env.VIDEO ? { recordVideo: { dir: process.env.VIDEO, size: { width: largeur, height: hauteur } } } : {}) });   // VIDEO=dossier : le parcours filmé
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}${ia ? '-ia' : ''}${reduit ? '-reduit' : ''}${rouverts ? '-rouverts' : ''}`;
  const toucher = (sel) => (tactile ? page.tap(sel) : page.click(sel));
  await page.route('**/rest/v1/app_data?*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(servirSchema(r.request().url(), schema)) }).catch(() => {}));
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1${ia ? '&ia=1&iams=2200&plan=pro&ventes=1' : ''}`);
  await page.waitForSelector('nav[data-n-onglets] [data-nav-plus]', { timeout: 15000 });
  await toucher('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(350);
  await toucher('[data-nv-action="preparer"]'); await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(450);
  // ÉTAPE 1 · les photos
  let e = await page.evaluate(ETAT);
  dit(e.n === 1 && e.total === 5 && e.etape === 'photos', `${nom} E. « Étape 1 sur 5 · Les photos »`, e);
  dit(e.prixAchat === 0, `${nom} A. aucun prix d'achat à l'étape des photos`, e.prixAchat);
  await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2), fichier(3)]);
  await page.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '3'; }, null, { timeout: 12000 }).catch(() => {});
  e = await page.evaluate(ETAT);
  dit(e.annonce, `${nom} I. l'analyse est annoncée AVANT (« VRM remplit la fiche depuis tes photos »)`, e.annonce);
  dit(e.filigrane === 'auto' || e.filigrane === 'offre', `${nom} P. le filigrane dès les photos : seul avec Tout VRM, sinon la ligne de l'offre`, e.filigrane);
  const filig1 = e.filigrane;
  // (21 déc., publier-serie) « Fond propre » pour CET article : Tout VRM seulement, éteint par défaut (allumé ⇒ « Studio »).
  const fondUn = await page.evaluate(() => { const c = document.querySelector('[data-se-un]'); const f = document.querySelector('[data-se-un] [data-se-fond]'); return c ? { reglage: c.getAttribute('data-se-reglage'), fond: f && f.getAttribute('data-se-fond') } : null; });
  dit(ia ? !!fondUn && fondUn.reglage === 'sans' && fondUn.fond === 'off' : !fondUn, `${nom} F. « Fond propre » : ${ia ? 'proposé avec Tout VRM, éteint par défaut' : 'absent hors Tout VRM'}`, fondUn);
  dit(e.pleins === 1 && e.debord <= 0, `${nom} E. un seul plein, rien ne déborde`, { pleins: e.pleins, debord: e.debord });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `1-photos-${nom}.png`) });
  // ÉTAPE 2 · les détails : le robot regarde les photos, puis écrit chaque champ sous ses yeux (23 déc., nouvel-article-anime)
  await toucher('[data-na-continuer="photos"]').catch(() => {});
  await page.waitForSelector('[data-na-robot-etat]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(ia ? 500 : 120);
  e = await page.evaluate(ETAT);
  dit(e.n === 2 && e.etape === 'details' && e.retour, `${nom} E. « Étape 2 sur 5 · Les détails », Retour`, { n: e.n, etape: e.etape, retour: e.retour });
  dit(e.rb && e.rb.tete && ['regarde', 'ecrit', 'fini'].includes(e.rb.etat), `${nom} M3. le robot (celui de l'extension) lit puis écrit, au-dessus de la fiche`, e.rb);
  dit(reduit ? !e.galerie.balayage : e.rb && (e.rb.etat !== 'regarde' || e.galerie.balayage), `${nom} I. pendant la lecture : la photo ${reduit ? 'SANS balayage (mouvement réduit)' : 'balayée'}`, e.galerie);
  dit(e.galerie.n === 3, `${nom} G. toutes les photos sont là (3)`, e.galerie);
  dit(!e.badge || e.badge.k === 'nom' || e.badge.k === 'principale' || (!ia ? !/IA/.test(e.badge.t) : /IA/.test(e.badge.t)), `${nom} M3. le badge dit la lecture en cours${!ia ? ' (sans « IA »)' : ' (« Analyse IA en cours… »)'}`, e.badge);
  dit(filig1 !== 'auto' || e.tampon, `${nom} M3. avec Tout VRM : le filigrane VRM se pose sur la photo d'abord`, { f: filig1, t: e.tampon });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `2-analyse-milieu-${nom}.png`) });
  await page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(500);
  e = await page.evaluate(ETAT);
  const bil = e.rb || {};
  let marques2 = { remplis: [], verifier: [] };
  dit(bil.etat === 'fini' && Number(bil.remplis) > 0, `${nom} I. le robot finit sur un bilan (${bil.remplis} remplis · ${bil.verifier} à vérifier)`, bil);
  // (1er janv. 2027) Depuis le 27 déc. l'IA se dit dans SA bande (`IaClair`), plus sous l'ancien « Pourquoi ? » (gardé pour les règles) :
  // la règle est la même — l'IA qui a servi est DITE, avec son « Pourquoi ? » ; sans IA, aucune bande ne prétend le contraire.
  dit(tactile ? !e.ia && e.pourquoiIa === 'regles' && !e.bandeIa : ia ? !!e.bandeIa && e.bandeIa.pourquoi && e.bandeIa.moteur === 'chrome' && e.pourquoiIa !== 'regles' && !e.sansIa : e.pourquoiIa === 'regles' && !e.bandeIa,
    `${nom} I. ${tactile ? 'iPhone : jamais « IA »' : ia ? 'Chrome avec modèle : l’IA lit la photo' : 'Chrome sans modèle : les règles, dit sous « Pourquoi ? »'}`, { p: e.pourquoiIa, ia: e.ia, sansIa: e.sansIa, bande: e.bandeIa });
  dit(!ia || (e.badge && e.badge.k === 'nom' && /Dunk Low Retro/.test(e.badge.t)), `${nom} M3. le badge passe au nom du modèle`, e.badge);
  dit(!e.clesBrutes.length, `${nom} M3. aucune clé de traduction brute à l'écran`, e.clesBrutes);
  dit(e.allume, `${nom} M3. le bouton principal s'allume quand le robot a fini`, e.allume);
  const st0 = await page.evaluate(() => ({ t: (document.querySelector('[data-na-saisie="titre"]') || {}).value, d: (document.querySelector('[data-na-saisie="description"]') || {}).value }));
  dit(st0.t && st0.t.length > 3 && (!ia || (st0.d && st0.d.length > 10)), `${nom} P. le titre${ia ? ' et la description' : ''} écrits par VRM sur la fiche`, st0);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `2b-analyse-fin-${nom}.png`) });
  dit(e.taillesBoutons >= 8 && !e.tailleMenu, `${nom} D. la taille se choisit en BOUTONS d'un toucher (pas un menu déroulant)`, { n: e.taillesBoutons, menu: e.tailleMenu });
  marques2 = { remplis: e.remplis, verifier: e.verifier };
  dit(e.remplis.includes('couleur') && e.remplis.includes('categorie'), `${nom} I. la couleur lue sur la photo et SA catégorie habituelle sont posées`, e.remplis);
  // (23 déc., intégration) La marque suit la DOUBLE LECTURE du 22 déc. (src/publier/autonomie.js) : l'IA seule ⇒ « à vérifier ».
  if (ia) dit(e.remplis.includes('marque') && e.remplis.includes('titre') && e.verifier.includes('taille') && e.verifier.includes('marque'), `${nom} I. l'IA : marque posée « à vérifier » (une seule lecture), taille « à vérifier », titre bâti`, e);
  // (23 déc., nouvel-article-anime) L'état : « Très bon état » par défaut (tolérant), l'IA lisant « Très bon état » ou rien.
  { const et = await page.evaluate(() => { const x = document.querySelector('[data-na-choix="etat"][aria-checked="true"]'); return x ? x.getAttribute('data-na-valeur') : ''; });
    dit(et === 'Très bon état', `${nom} E. l'état par défaut « Très bon état »`, et); }
  const C = ['titre', 'marque', 'modele', 'categorie', 'taille', 'etat', 'couleur', 'couleur2', 'description'];
  dit(C.every((k) => e.champs.includes(k)), `${nom} C. les détails : ${C.join(', ')}`, e.champs);
  dit(schema === 'avec' ? e.champs.includes('matiere') && e.matieres.join() === MATIERES.map((m) => m.t).join() : !e.champs.includes('matiere'),
    `${nom} C. la matière ${schema === 'avec' ? 'demandée, avec les valeurs de Vinted (sa catégorie la propose)' : schema ? 'absente (Vinted ne la propose pas pour cette catégorie)' : 'absente (champs de Vinted pas lus : jamais devinée)'}`, { champs: e.champs, matieres: e.matieres });
  dit(e.prixAchat === 0 && e.points === 0, `${nom} A. ni prix d'achat ni « ⋯ » dans les détails`, { prixAchat: e.prixAchat, points: e.points });
  if (tactile) dit(!(await page.evaluate(CIBLES)).length, `${nom} E. cibles ≥ 44 aux détails`, await page.evaluate(CIBLES));
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `3-details-${nom}.png`) });
  // Toucher un champ « à vérifier » l'éteint (un champ à saisie : la catégorie ouvrirait l'arbre).
  const v0 = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-na-champ][data-na-verifier]')].find((x) => x.querySelector('input, textarea')); return c ? c.getAttribute('data-na-champ') : (document.querySelector('[data-na-champ][data-na-verifier]:not([data-na-champ="categorie"])') || { getAttribute: () => '' }).getAttribute('data-na-champ'); });
  if (v0) {
    await page.locator(`[data-na-champ="${v0}"]`).first().scrollIntoViewIfNeeded().catch(() => {});
    await page.locator(`[data-na-champ="${v0}"] input, [data-na-champ="${v0}"] textarea, [data-na-champ="${v0}"] [data-na-choix][aria-checked="true"]`).first().click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(200);
    const apres = await page.evaluate(ETAT);
    dit(!apres.verifier.includes(v0) && apres.remplis.includes(v0), `${nom} I. toucher « ${v0} » (à vérifier) l'éteint, la marque VRM reste`, apres.verifier);
  }
  // La fiche ENTIÈRE à l'écran (capture haute, regardée).
  if (!PROUVE) { const vp = page.viewportSize(); await page.setViewportSize({ width: vp.width, height: 2700 });
    const st = await page.addStyleTag({ content: '[data-ea-creer], [data-ea-creer] .n-feuille-corps { max-height: none !important; height: auto !important; overflow: visible !important; } .n-feuille-couche { align-items: flex-start !important; }' });
    await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, `4-fiche-entiere-${nom}.png`) });
    await st.evaluate((n) => n.remove()); await page.setViewportSize(vp); await page.waitForTimeout(250); }
  await page.fill('[data-na-saisie="marque"]', 'Nike').catch(() => {});
  await page.locator('[data-na-choix="etat"][data-na-valeur="Très bon état"]').first().click().catch(() => {});
  // ÉTAPE 3 · le prix
  await toucher('[data-na-continuer="details"]').catch(() => {}); await page.waitForTimeout(350);
  e = await page.evaluate(ETAT);
  dit(e.n === 3 && e.champs.includes('prix') && e.champs.includes('colis') && e.achat === 'pas-relie' && e.prixAchat === 0,
    `${nom} C/A. « Étape 3 sur 5 » : prix de vente, colis, « pas encore relié à un achat », aucun prix d'achat`, e);
  dit(e.remplis.includes('colis') && marques2.remplis.length + e.remplis.length === Number(bil.remplis),
    `${nom} I. le bilan (${bil.remplis} · ${bil.verifier}) = les champs marqués des étapes 2 et 3 (${marques2.remplis.length + e.remplis.length} · ${marques2.verifier.length + e.verifier.length}), colis habituel compris`, { marques2, prix: e.remplis });
  // (23 déc., intégration IA — les deux lots mis d'accord sur LA règle de src/publier/prixDepart.js, décision de Julien du
  // 22 déc. 18 h ; le prix d'ACHAT n'est jamais deviné, il vient de l'achat RELIÉ, décision du 21 déc.) :
  //  · un prix n'est PROPOSÉ que d'après SES VENTES datées du même modèle (au moins 5), ou SON achat relié × SA marge ; ici
  //    l'article n'est relié à aucun achat ;
  //  · il n'est JAMAIS posé seul : la saisie reste vide tant que SON toucher « Prendre ce prix » ne l'a pas posé ;
  //  · sans ventes comparables (ses fiches ne sont pas vendues) : aucun prix proposé, aucune fourchette, la carte le dit.
  // Le parcours « ia » sert 5 ventes inventées du même modèle (?ventes=1 : 60, 62, 65, 68, 70 € ⇒ médiane 65 €).
  { const pr = await page.evaluate(() => { const c = document.querySelector('[data-na-prix-propose]'); return { bouton: !!document.querySelector('[data-na-prix-prendre]'), v: (document.querySelector('[data-na-saisie="prix"]') || {}).value || '', vu: !!document.querySelector('[data-na-prix-vu]'), p: c ? c.getAttribute('data-na-prix-propose') : null, n: c ? c.getAttribute('data-na-prix-n') : null, source: c ? c.getAttribute('data-na-prix-source') : null }; });
    const propose = pr.p && pr.p !== 'peu' ? pr : null;
    if (ia) {
      dit(!!propose && propose.p === '65' && propose.n === '5' && propose.source === 'ventes' && pr.bouton && pr.v === '',
        `${nom} P. le prix PROPOSÉ d’après SES 5 ventes du même modèle (65 €), jamais posé seul`, pr);
      await toucher('[data-na-prix-prendre]').catch(() => {}); await page.waitForTimeout(250);
      const v2 = await page.evaluate(() => (document.querySelector('[data-na-saisie="prix"]') || {}).value || '');
      dit(v2 === '65', `${nom} P. « Prendre ce prix » : SON toucher le pose`, v2);
    } else {
      dit(!propose && !pr.bouton && pr.v === '' && !pr.vu, `${nom} P. aucun prix posé ni proposé seul (pas de vente du même modèle ⇒ pas de fourchette)`, pr);
      await page.fill('[data-na-saisie="prix"]', '65').catch(() => {});
    }
  }
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `5-prix-${nom}.png`) });
  // ÉTAPE 4 · où
  await toucher('[data-na-continuer="prix"]').catch(() => {}); await page.waitForTimeout(500);
  e = await page.evaluate(ETAT);
  // (1er janv. 2027) 27 et 30 déc. (Julien) : Leboncoin et Vestiaire ne sont plus proposés, ni nommés hors de « Bientôt » — exactement
  // Vinted et eBay dans l'app livrée ; les quatre quand ils sont rouverts (passes « -rouverts »).
  const attendus = rouverts ? 'vinted,leboncoin,vestiaire,ebay' : 'vinted,ebay';
  const choixOu = await page.evaluate(() => [...document.querySelectorAll('[data-ea-ou-choix]')].map((x) => (x.getAttribute('data-ea-ou-choix') || '').split(':')[0]).filter((x) => x === 'leboncoin' || x === 'vestiaire').join());
  dit(e.n === 4 && e.sites.join() === attendus && choixOu === (rouverts ? 'leboncoin,vestiaire' : '') && e.pleins === 1, `${nom} C. « Étape 4 sur 5 » : ${attendus.replace(/,/g, ', ')}, rien d'autre ; un seul plein`, { n: e.n, sites: e.sites, choixOu, pleins: e.pleins });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `6-ou-${nom}.png`) });
  // ÉTAPE 5 · créer ⇒ prêt
  await toucher('[data-ea-reserver]').catch(() => {});
  await page.waitForSelector('[data-ea-fait]', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(500);
  e = await page.evaluate(ETAT);
  const st = await page.evaluate(() => ({ f: Object.values(window.__lireStore('vrm_fiches_neuves') || {}).find((x) => x.numero === '231') || null, achat: window.__lireStore('vinted_buyprice_by_num') || null, ecrits: window.__ecrits || [] }));
  const vis = await page.evaluate(() => ({ publier: !!document.querySelector('[data-na-publier][data-n-variante="plein"]'), relier: !!document.querySelector('[data-na-relier]') }));
  dit(e.n === 5 && e.pleins === 1 && vis.publier && vis.relier, `${nom} F. « Étape 5 sur 5 · C’est prêt » : Publier (seul plein), Relier à un achat`, { e, vis });
  dit(!!st.f && st.f.marque === 'Nike' && st.f.etat === 'Très bon état' && Array.isArray(st.f.couleurs) && st.f.couleurs.length > 0 && !!st.f.categorie && !!st.f.colis,
    `${nom} F. la fiche porte les champs (marque, état, couleurs, catégorie, colis)`, st.f);
  dit(!st.achat && !st.ecrits.includes('vinted_buyprice_by_num'), `${nom} A. aucun prix d'achat écrit`, st.achat);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `7-pret-${nom}.png`) });
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'], slowMo: Number(process.env.LENT) || 0 });   // LENT=ms : la vidéo à un rythme regardable
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light', schema: 'avec' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark', schema: 'sans' },
    { largeur: 1512, hauteur: 900, tactile: false, theme: 'light', ia: true }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark', schema: 'avec' },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'light', reduit: true }];
  const passesRouvertes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark', rouverts: true }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light', rouverts: true }];
  try {
    if (PROUVE) {
      await construire(true); rouges = 0; verts = 0;
      await passe(nav, passes[0]);
      console.log(rouges ? `  ✅ le code d'avant (origin/main) : ${rouges} rouge(s)` : '  ❌ le code d’avant passe');
      rouges = rouges ? 0 : 1;
    } else {
      await construire(false);
      for (const p of (process.env.PASSES ? process.env.PASSES.split(',').map(Number).map((i) => passes[i]) : passes)) await passe(nav, p);
      if (!process.env.PASSES) { await construire(false, true); for (const p of passesRouvertes) await passe(nav, p); }
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ le banc ne sait pas échouer' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
