#!/usr/bin/env node
// ── AUDIT : UNE VENTE EN LOT, LA MÊME PARTOUT (30 déc., v18-lotapp) ──
// Julien, 30 déc. au soir, sur une vente en lot de 2 articles : « c'est marqué deux lots, deux articles », « je vois que le premier
// article », « je veux le détail de mes deux articles dans l'application […] l'application, c'est un compte rendu global ».
// Exécute les VRAIES règles et RENDS les vrais composants (esbuild + react-dom/server), données INVENTÉES, titres IDENTIQUES :
//   P1 « Lot · 2 articles » / « Lot · 3 articles » (pluriel par tr()), jamais « Lot 2 articles » brut, jamais « N lots »
//   P2 chaque article a SA ligne, dans l'ordre de la transaction : SON N° par identifiant d'annonce (titres identiques), son titre,
//      sa taille ; inconnu ⇒ « — » (« N° — », « Taille — »)
//   P3 une annonce seule titrée « Lot 2 paires … » n'est pas un lot ; un lot pas encore lu le dit (« pas encore lus »), sans N° inventé
//   P4 la fiche (mode `fiche`) ouvre le détail de CHAQUE article sans bouton ; la rangée montre la liste sans toucher
//   P5 le modèle des rangées « En route » porte le lot (avant : seul « À envoyer ») ; la recherche trouve un lot par le N° d'un article
//   P6 branché : rangée, « En route », fiche, volet, Aujourd'hui, scanner — le titre du lot et ses articles (lu dans le source)
//   P7 les cinq langues ont le titre du lot au pluriel ; aucune ne dit « lots » pour un lot
// Rouge sur le code d'avant (origin/main et la branche v18-ext-5819b-29dec : src/venteLotVue.js n'existait pas, la fiche ne
// montrait que le premier article). `--mutation` : réaffaiblit la règle (titre brut, N° du premier article) ⇒ doit virer au rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
let rouges = 0, verts = 0;
const dit = (ok, msg, detail) => { if (ok) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (detail ? ' — ' + String(detail).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');

// ── Les données INVENTÉES : deux et trois articles au MÊME titre, chacun SON identifiant d'annonce ──
const art = (id, titre, prix, taille, photo = true) => ({ id, title: titre, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, size_title: taille, photos: photo ? [{ url: `https://images1.vinted.net/t/b${id % 4}/a${id}.jpg` }] : [] });
const tx = (items) => ({ transaction: { items_count: items.length, order: { items } } });
const MEME = 'Nike Air Max 90 blanche';
const DEUX = tx([art(900001, MEME, 40, '42'), art(900002, MEME, 40, '43')]);
const TROIS = tx([art(900011, MEME, 30, '41'), art(900012, MEME, null, null, false), art(900013, MEME, 30, '41')]);
// Les fiches, rangées dans le DÉSORDRE (une règle par ressemblance ou par rang tomberait à côté) ; 900012 n'a pas de fiche.
const FICHES = { 900013: '303', 900002: '273', 900011: '301', 900001: '237' };
const opts = { numeroDeItem: (id) => FICHES[id] || null, numeroDePhoto: () => null, liens: null, cle: (n) => String(n).trim().toUpperCase() };

async function charger() {
  const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
  const entree = `
    export * from './natif/ArticlesLot.jsx';
    export { resumeVenteLot } from './venteLot.js';
    export * as VUE from './venteLotVue.js';
    export { rangeeRoute, rangeeEnvoyer, filtrerRangs } from './ventes/modeleVentes.js';
    export { tr, ajouterSourceApp } from './i18n/index.js';
    export { default as FR } from './i18n/langues/fr.js';`;
  const sortie = path.join(R, 'src', `__audit-vente-lot-partout-${process.pid}.cjs`);   // jamais écrit : compilé en mémoire
  const res = await esbuild.build({
    stdin: { contents: entree, resolveDir: path.join(R, 'src'), sourcefile: 'entree.jsx', loader: 'jsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', outfile: sortie, jsx: 'automatic',
    loader: { '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.woff2': 'empty' }, external: ['react', 'react-dom'], logLevel: 'silent',
    nodePaths: [path.join(R, 'node_modules')],
  });
  const store = {};
  global.localStorage = global.localStorage || { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  global.window = global.window || { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), innerWidth: 390, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, localStorage: global.localStorage };
  if (typeof navigator === 'undefined') global.navigator = { languages: ['fr-FR'], language: 'fr-FR' };
  const Module = require('module');
  const mod = new Module(sortie, module);
  mod.filename = sortie; mod.paths = Module._nodeModulePaths(R);
  mod._compile(res.outputFiles[0].text, sortie);
  return mod.exports;
}
const texte = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '\'').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
const attrs = (h, nom) => [...h.matchAll(new RegExp(`${nom}="([^"]*)"`, 'g'))].map((m) => m[1]);

(async () => {
  let M = null;
  if (!fs.existsSync(path.join(R, 'src', 'venteLotVue.js'))) dit(false, 'P0 src/venteLotVue.js existe (la vue d’un lot, une règle pour tous les écrans)');
  try { M = await charger(); } catch (e) { dit(false, 'P0 les composants du lot se compilent et se chargent', String((e && e.errors && e.errors[0] && e.errors[0].text) || e).slice(0, 200)); }
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const rendre = (C, p) => { const e0 = console.error; console.error = () => {}; try { return RDS.renderToStaticMarkup(React.createElement(C, p)); } finally { console.error = e0; } };
  const Numero = ({ n }) => React.createElement('b', { 'data-plaque': n }, 'N° ' + n);

  if (M && M.VUE && M.ListeArticlesLot) {
    try { if (M.ajouterSourceApp) M.ajouterSourceApp(M.FR); } catch (_) {}   // le français de l'app (posé par l'app au démarrage)
    const l2 = M.resumeVenteLot(DEUX, 8000, opts), l3 = M.resumeVenteLot(TROIS, 9000, opts);
    let titre2 = M.titreVenteLot(l2, 'Lot 2 articles'), titre3 = M.titreVenteLot(l3, 'Lot 3 articles');
    if (MUTATION) { titre2 = 'Lot 2 articles'; titre3 = 'Lot 3 articles'; }
    // P1
    dit(titre2 === 'Lot · 2 articles' && titre3 === 'Lot · 3 articles', 'P1 le titre d’un lot : « Lot · 2 articles », « Lot · 3 articles »', `${titre2} | ${titre3}`);
    dit(!/\blots\b/i.test(titre2 + titre3) && !/^Lot \d/.test(titre2), 'P1b jamais « N lots », jamais le titre brut de Vinted', `${titre2}`);
    // P2 — la liste de la rangée
    let lot2 = l2, lot3 = l3;
    if (MUTATION) { const a0 = l2.articles[0]; lot2 = { ...l2, articles: l2.articles.map(() => a0) }; }
    const h2 = rendre(M.ListeArticlesLot, { lot: lot2, titre: 'Lot 2 articles', Numero });
    const h3 = rendre(M.ListeArticlesLot, { lot: lot3, titre: 'Lot 3 articles', Numero });
    dit(attrs(h2, 'data-lot-art').join() === '900001,900002' && attrs(h2, 'data-lot-art-num').join() === '237,273', 'P2 lot de 2, titres identiques : une ligne par article, N°237 et N°273 par identifiant d’annonce', `${attrs(h2, 'data-lot-art')} / ${attrs(h2, 'data-lot-art-num')}`);
    dit(attrs(h3, 'data-lot-art').join() === '900011,900012,900013' && attrs(h3, 'data-lot-art-num').join() === '301,,303', 'P2b lot de 3, titres identiques : N°301, « N° — », N°303 (fiches dans le désordre, jamais deviné)', `${attrs(h3, 'data-lot-art-num')}`);
    const t2 = texte(h2), t3 = texte(h3);
    dit((t2.match(new RegExp(MEME, 'g')) || []).length === 2 && /Taille 42/.test(t2) && /Taille 43/.test(t2), 'P2c chaque article dit SON titre et SA taille (42, 43)', t2);
    dit(/N° —/.test(t3) && /Taille —/.test(t3) && (t3.match(/Taille 41/g) || []).length === 2, 'P2d l’inconnu s’écrit « — » (N°, taille), rien d’inventé', t3);
    // P2e (1er janv. 2027) — le titre d'une RANGÉE : deux articles, une ligne chacun ; au-delà, « +N » et TOUS les N° connus
    const r2 = rendre(M.TitreLot, { lot: lot2, titre: 'Lot 2 articles' }), r3 = rendre(M.TitreLot, { lot: lot3, titre: 'Lot 3 articles' });
    dit(attrs(r2, 'data-lot-art').join() === '900001,900002' && attrs(r2, 'data-lot-art-num').join() === '237,273' && !/data-lot-deux-plus/.test(r2), 'P2e la rangée : ses deux articles, N°237 et N°273', texte(r2));
    dit(attrs(r3, 'data-lot-art').join() === '900011,900012' && attrs(r3, 'data-lot-deux-plus').join() === '1' && /301/.test(texte(r3)) && /N° —/.test(texte(r3)) && /303/.test(texte(r3)), 'P2f lot de 3 : deux lignes, « +1 », et le N°303 du troisième écrit (jamais un carton oublié)', texte(r3));
    // P3
    dit(M.titreVenteLot(null, 'Lot 2 paires de chaussettes') === null && M.VUE.nombreDuTitreLot('Lot 2 paires de chaussettes') === null, 'P3 une annonce seule titrée « Lot 2 paires … » n’est pas un lot');
    const att = { lu: false, attente: false, passu: false, n: null, articles: [], nums: [], nonRelies: 0 };
    const hAtt = rendre(M.ListeArticlesLot, { lot: att, titre: 'Lot 2 articles', Numero });
    dit(M.titreVenteLot(att, 'Lot 2 articles') === 'Lot · 2 articles' && /pas encore lus/.test(texte(hAtt)) && !/data-lot-art=/.test(hAtt), 'P3b pas encore lu : « Lot · 2 articles », « Articles du lot pas encore lus », aucun N°', texte(hAtt));
    // P4 — la fiche
    const hf = rendre(M.ArticlesLotLigne, { lot: lot3, tx: '1', fiche: true, titre: 'Lot 3 articles', Numero, onRelier() {} });
    dit(attrs(hf, 'data-lot-sous').join() === '900011,900012,900013' && !/data-lot-voir/.test(hf) && /data-lot-ouvert="1"/.test(hf), 'P4 la fiche ouvre CHAQUE article (photo, N°, titre, taille, prix), sans bouton', attrs(hf, 'data-lot-sous').join());
    dit(/data-lot-relier="900012"/.test(hf) && !/data-lot-relier="900011"/.test(hf), 'P4b « Relier » seulement sur l’article sans N° (SON clic)');
    const hr = rendre(M.ArticlesLotLigne, { lot: lot2, tx: '1', titre: 'Lot 2 articles', Numero });
    dit(attrs(hr, 'data-lot-art').length === 2 && /data-lot-voir/.test(hr) && attrs(hr, 'data-lot-sous').length === 0, 'P4c la rangée : la liste des 2 articles sans toucher, les prix sous « Prix et parts du lot »');
    // P5 — le modèle
    const rr = M.rangeeRoute({ cle: 'v:1', titre: titre2, lot: l2 });
    dit(!!(rr.lot && rr.lot.articles && rr.lot.articles.length === 2), 'P5 une rangée « En route » porte le lot (avant : seul « À envoyer »)', JSON.stringify(Object.keys(rr)).slice(0, 80));
    const re = M.rangeeEnvoyer({ cle: 'v:2', titre: titre3, lot: l3 });
    dit((M.filtrerRangs([rr, re], '273') || []).map((r) => r.cle).join() === 'v:1' && (M.filtrerRangs([rr, re], '303') || []).map((r) => r.cle).join() === 'v:2', 'P5b la recherche trouve un lot par le N° d’un de SES articles');
  } else dit(false, 'P1–P5 la vue d’un lot (venteLotVue + ListeArticlesLot) n’existe pas');

  // P6 — branché (le source, commentaires retirés)
  const C = sansCom(lire('src/ecrans/Comptabilite.jsx')), V = sansCom(lire('src/natif/ecrans/Ventes.jsx')), A = sansCom(lire('src/natif/ecrans/Aujourdhui.jsx')), B = sansCom(lire('src/natif/ecrans/VentesBureau.jsx'));
  dit(/const titreLotDe = \(o\) => \(o \? titreVenteLot\(lotDeVente\(o\), o\.title\)/.test(C), 'P6 une règle du titre (`titreLotDe`) dans l’écran qui a les sources');
  dit(/titre: titreLotDe\(o\) \|\| titre, photo,/.test(C), 'P6b « À envoyer » : le titre du lot');
  dit(/titre: \(x\.site === 'vinted' && titreLotDe\(o\)\) \|\| x\.titre/.test(C) && /lot: x\.site === 'vinted' && o \? lotPourVue\(o\) : null/.test(C) && /const lotPourVue = \(o\) => \{\s*const l = o \? lotDeVente\(o\) : null;/.test(C), 'P6c « En route » : le titre et les articles du lot');
  dit(/titre: titreLotDe\(o\) \|\| o\.title \|\| '', photo: orderPhoto\(o\), lot: lotJ/.test(C) && /pied=\{c\.lot \? <ListeArticlesLot/.test(A) && /c\.lot \? <PileLot/.test(A), 'P6d Aujourd’hui « À envoyer » : la pile, les N° et les articles');
  dit(/const vignette = \(r, Photo, taille = 56\) => r && r\.lot \? <PileLot/.test(V), 'P6e Ventes : toute vignette d’une vente en lot est la pile (rangée, En route, fiche)');
  const v4 = (/function DetailVenteV4[\s\S]*?\n}\n/.exec(V) || [''])[0], dv = (/export function DetailVente\([\s\S]*?\n}\n/.exec(V) || [''])[0];
  // (30 déc., v18-lotapp2) la fiche d'un lot est la maquette 1 validée : le héros puis une rangée par article (src/natif/FicheLot.jsx).
  dit(/<HerosLot r=\{r\}/.test(v4) && /<ColisLot r=\{r\}/.test(v4) && /<HerosLot r=\{r\}/.test(dv) && /<ColisLot r=\{r\}/.test(dv), 'P6f la fiche de la vente (téléphone et volet) montre chaque article', `${v4.length} ${dv.length}`);
  dit((V.match(/r\.lot \? <TitreLot lot=\{r\.lot\}/g) || []).length === 2 && /titreNoeud: <TitreLot lot=\{r\.lot\}/.test(B), 'P6g chaque rangée de Ventes (téléphone, En route, ordinateur) dit les articles du lot à la place du titre');
  dit(/\.\.\.\(\(r\.lot && r\.lot\.articles\) \|\| \[\]\)\.flatMap/.test(B), 'P6h l’ordinateur trouve un lot par ses articles');
  const T = sansCom(lire('src/ecrans/VentesToutes.jsx')), TT = sansCom(lire('src/natif/ecrans/VentesTableau.jsx'));
  dit(/usePublierLots\(/.test(C) && /lots\[String\(l\.id\)\]/.test(T) && /lot \? <TitreLot/.test(T) && /lot \? <PileLot/.test(T) && /l\.lot \? \{[^\n]*titreNoeud: <TitreLot/.test(TT), 'P6j « Terminées » et « Toutes » : le lot de CETTE transaction, ses photos et ses articles');
  dit(/titre: titreLotDe\(o\) \|\| o\.title \|\| '', num: numeroVente\(o, b\), photo: orderPhoto/.test(C), 'P6i le scanner de bordereaux : le titre du lot');

  // P7 — les langues
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${l}/venteLot29.js`);
    const m = /"lot29\.titre":\s*\{\s*one:\s*"([^"]+)",\s*other:\s*"([^"]+)"\s*\}/.exec(s);
    dit(!!m && /\{n\}/.test(m[2]) && !/\blots\b|\blotti\b|\blotes\b/i.test(m[2]), `P7 ${l} : le titre du lot au pluriel (« ${m ? m[2] : '—'} »)`);
  }

  console.log(`\n${verts} ✅ · ${rouges} ❌${MUTATION ? ' (mutation : du rouge est attendu)' : ''}`);
  process.exit(rouges ? 1 : 0);
})();
