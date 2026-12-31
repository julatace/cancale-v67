// ══════════════════════════════════════════════════════════════════════════
//  AUDIT — LES TAILLES, PAR FAMILLE (31 déc. 2026) · src/famillesTaille.js, exécuté, et ses consommateurs
//  Julien : « pour les stats de taille, adapte s'il y a des livres ou des vêtements ».
//    F  la famille vient du chemin de la catégorie : enfants à part, leurs chaussures avec les pointures, sacs et lunettes = accessoires ;
//    O  chaque système dans son ordre (XS → XXL, W30/L32, mois → ans, taille unique à la fin) ;
//    R  38 pantalon ≠ 38 chaussure ; catégorie pas lue ⇒ « autres », l'exception bornée ; un livre ⇒ sa catégorie, jamais une taille ;
//    A  Annonces (filtres, regrouper), Statistiques, Stock passent par CETTE règle ;  V  trois vendeurs inventés.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.RACINE || path.join(__dirname, '..');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const FT = 'src/famillesTaille.js';
const MUTATIONS = {
  'enfants-perdus': [FT, "if (enfant && (f === 'vetements' || f === 'enfants')) return 'enfants';", ''],
  'enfant-chaussure': [FT, "(f === 'vetements' || f === 'enfants')", "(f === 'vetements' || f === 'enfants' || f === 'chaussures')"],
  'sac-sans-famille': [FT, "return ACCESSOIRES.has(f) ? 'accessoires' : f;", 'return f;'],
  'alphabetique': [FT, 'return { sys: \'lettres\', rang: [1, i] };', "return { sys: 'lettres', rang: [1, l.charCodeAt(0)] };"],
  'mois-egal-ans': [FT, "(/^(ans?|y)/.test(m[3]) ? 12 : 1)", '1'],
  'unique-melee': [FT, "return { sys: 'unique', rang: [9] };", "return { sys: 'unique', rang: [0] };"],
  'virgule': [FT, ".replace(/^(\\d{1,3})\\.(\\d{1,2})$/, '$1,$2')", ''],
  'cle-sans-famille': [FT, "multi ? r.sec + ':' + r.nu : r.nu", 'r.nu'],
  'exception-ouverte': [FT, "const seules = lues.has('chaussures') && !nombresAilleurs;", "const seules = lues.has('chaussures');"],
  'exception-sans-preuve': [FT, "const seules = lues.has('chaussures') && !nombresAilleurs;", 'const seules = !nombresAilleurs;'],
  'exception-lettres': [FT, "(seules && estPointure(t) ? 'chaussures' : 'autres')", "(seules ? 'chaussures' : 'autres')"],
  'non-lues-tues': [FT, 'nonLues += 1', 'nonLues += 0'],
  'livre-taille': [FT, "if (f && (SANS_TAILLE.includes(f) ||", "if (f && (false ||"],
  'ordre-familles': [FT, "ORDRE_FAMILLES.indexOf(x.sec) - ORDRE_FAMILLES.indexOf(y.sec)", '0'],
  'filtre-melange': ['src/articles/facettes.js', 'ent.taille = [rt.cle];', 'ent.taille = [rt.nu];'],
  'ancien-choix-perdu': ['src/articles/facettes.js', "ent.tailleNue !== NON && vou.includes(ent.tailleNue)", 'false'],
  'stock-sans-famille': ['src/idees29/tailles.js', 'famille: (l && l.fam) || null', 'famille: null'],
};
async function charger(mutation) {
  const m = mutation ? MUTATIONS[mutation] : null; let touche = 0;
  const plug = { name: 'mut', setup(b) { b.onLoad({ filter: /[\\/]src[\\/].*\.jsx?$/ }, (a) => { let s = fs.readFileSync(a.path, 'utf8');
    if (m && path.relative(R, a.path).split(path.sep).join('/') === m[0]) { if (s.split(m[1]).length !== 2) throw new Error('ancre introuvable : ' + mutation); s = s.replace(m[1], () => m[2]); touche++; }
    return { contents: s, loader: 'jsx' }; }); } };
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fam-')), 'm.cjs');
  await esbuild.build({ stdin: { contents: "export * as T from './src/famillesTaille.js'; export * as F from './src/articles/facettes.js'; export * as G from './src/articles/groupesArticles.js'; export * as P from './src/idees29/tailles.js';", resolveDir: R, loader: 'js' }, bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'error', plugins: [plug], define: { 'import.meta.env': '{}' }, loader: { '.css': 'empty', '.svg': 'empty', '.png': 'empty' } });
  if (m && !touche) throw new Error('mutation sans effet : ' + mutation);
  return require(out);
}
const lireS = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
function juger({ T, F, G, P }, dit) {
  const f = T.familleTailleDeChemin, ord = (l, sec) => l.slice().sort((a, b) => T.comparerTailles(a, b, sec)).join('|');
  dit(f('Femmes > Vêtements > Robes') === 'vetements' && f('Hommes > Chaussures > Baskets') === 'chaussures' && f('') === '', 'F1 vêtements, chaussures ; chemin vide ⇒ pas su');
  dit(f('Enfants > Vêtements pour filles > Robes') === 'enfants' && f('Enfants > Chaussures') === 'chaussures', 'F2 enfants : un âge ; leurs chaussures : une pointure', [f('Enfants > Vêtements pour filles > Robes'), f('Enfants > Chaussures')]);
  dit(f('Femmes > Sacs > Sacs à main') === 'accessoires' && f('Hommes > Accessoires > Ceintures') === 'accessoires' && f('Divertissement > Livres > Romans') === 'livres' && f('Maison > Déco') === 'maison', 'F3 accessoires ; livres ; maison');
  const cat = T.tableTailles({ catalogs: [{ id: 1, title: 'Divertissement', catalogs: [{ id: 2, title: 'Livres', catalogs: [{ id: 3, title: 'Romans' }] }] }, { id: 5, title: 'Hommes', catalogs: [{ id: 6, title: 'Chaussures' }] }] });
  dit(cat && cat['3'].join() === 'livres,Romans' && cat['6'].join() === 'chaussures' && T.tableTailles({}) === null, 'F4 la table du catalogue : le nom de la feuille seulement où il remplace la taille', cat);
  dit(ord(['XL', 'S / 36 / 8', 'XXL', 'M', 'XS', 'L']) === 'XS|S / 36 / 8|M|L|XL|XXL', 'O1 XS → XXL, jamais alphabétique', ord(['XL', 'S / 36 / 8', 'XXL', 'M', 'XS', 'L']));
  dit(ord(['38', 'W32 / L34', 'M', 'W30 / L32', '36', 'Taille unique']) === 'M|36|38|W30 / L32|W32 / L34|Taille unique', 'O2 lettres, chiffrées, W/L, taille unique à part', ord(['38', 'W32 / L34', 'M', 'W30 / L32', '36', 'Taille unique']));
  dit(ord(['2 ans / 92 cm', '12-18 mois / 80 cm', '10 ans / 140 cm', '3 mois / 62 cm']) === '3 mois / 62 cm|12-18 mois / 80 cm|2 ans / 92 cm|10 ans / 140 cm', 'O3 mois puis ans', ord(['2 ans / 92 cm', '12-18 mois / 80 cm', '10 ans / 140 cm', '3 mois / 62 cm']));
  dit(ord(['42', '38,5', '38', '42,5']) === '38|38,5|42|42,5' && T.cleTaille('38.5') === T.cleTaille('38,5'), 'O4 demi-pointures ; « 38.5 » = « 38,5 »');
  const e = (cle, taille, famille) => ({ cle, taille, famille }), rg = (l, o) => { const r = T.rangerTailles(l, o); return { ...r, k: Object.fromEntries([...r.de].map(([a, b]) => [a, b.cle])) }; };
  let r = rg([e(1, '38', ['chaussures']), e(2, '38', ['vetements']), e(3, '38', null), e(4, '', ['vetements'])]);
  dit(r.k[1] !== r.k[2] && r.sections.join() === 'chaussures,vetements,autres', 'R1 38 pantalon ≠ 38 chaussure ; pas lue ⇒ autres', r);
  dit(r.k[3] === 'autres:38' && r.nonLues === 0, 'R2 des tailles en nombres ailleurs ⇒ un « 38 » pas lu n’est rangé nulle part'); dit(r.k[4] === '__nr', 'R3 sans taille : à part');
  r = rg([e(1, '42', ['chaussures']), e(2, '43', null), e(3, 'M', null), e(4, 'M', ['vetements'])]);
  dit(r.k[2] === 'chaussures:43' && r.nonLues === 1 && r.k[3] === 'autres:m', 'R4 l’exception bornée : un nombre seul, compté ; jamais une lettre', r.k);
  r = rg([e(1, '43', null), e(2, 'M', null)]); dit(r.sections.join() === 'autres' && !r.multi && r.k[1] === '43', 'R5 aucune catégorie lue ⇒ une seule section, rien de conclu', r);
  r = rg([e(1, '', ['livres', 'Romans']), e(2, '', ['livres', 'BD']), e(3, '', ['livres', 'Romans'])]);
  dit(r.sections.join() === 'livres' && [...r.de.values()].every((x) => x.categorie && !x.non) && r.k[1] === r.k[3], 'R6 un livre : sa catégorie, jamais « sans taille »', r.k);
  dit(T.sansAucuneTaille(['livres']) && !T.sansAucuneTaille(['livres', 'chaussures']) && !T.sansAucuneTaille([]), 'R7 le bloc s’appelle « Catégorie » seulement si rien n’a de taille');
  // A : Annonces — filtres et groupes
  const art = (cle, taille, fam, condition = '') => ({ cle, etat: 'enligne', prix: 10, depuis: 1, annonces: [{ site: 'vinted', id: String(cle), compte: '1', taille, condition, marque: '', etat: 'enligne', prix: 10 }], fam });
  const L = [art(1, '38', ['chaussures']), art(2, '38', ['vetements']), art(3, 'XL', ['vetements']), art(4, 'S', ['vetements']), art(5, '', ['livres', 'Romans'], 'Très bon état')], X = F.indexer(L, { familleDe: (a) => a.fam });
  const o = F.optionsFacettes(L, {}, X);
  dit(o.taille.map((x) => x.cle).join() === 'chaussures:38,vetements:s,vetements:xl,vetements:38,livres:c:romans', 'A1 les filtres : une section par famille, chacune dans son ordre', o.taille.map((x) => x.cle));
  dit(F.filtrerFacettes(L, { taille: ['vetements:38'] }, X).map((a) => a.cle).join() === '2', 'A2 cocher le 38 des vêtements ne montre pas les chaussures', F.filtrerFacettes(L, { taille: ['vetements:38'] }, X).map((a) => a.cle));
  dit(F.filtrerFacettes(L, { taille: ['38'] }, X).map((a) => a.cle).join() === '1,2', 'A3 un choix rangé avant (« 38 ») vaut encore');
  const g = G.grouperArticles(L, 'taille', { index: X }); dit(g.map((x) => x.cle + '=' + x.n).join() === 'chaussures:38=1,vetements:s=1,vetements:xl=1,vetements:38=1,livres:c:romans=1' && o.etat.length === 2, 'A4 « Regrouper » : les mêmes groupes ; l’état lu', g.map((x) => x.cle));
  const st = P.groupesPointures([{ pointure: '38', fam: ['chaussures'] }, { pointure: '38', fam: ['vetements'] }]); dit(st.length === 2 && P.filtrerPointure([{ pointure: '38', fam: ['chaussures'] }, { pointure: '38', fam: ['vetements'] }], st[0].cle).length === 1, 'A5 le Stock aussi', st);
  dit(P.pointureLue('Taille unique') === 'Taille unique' && P.pointureLue('taille 42.5') === '42,5', 'A5 bis « Taille unique » reste dite en entier dans le Stock');
  dit(/sort\(\(p, q\) => comparerRangees\(/.test(lireS('src/graphes/Graphes.jsx')), 'A6 Statistiques : le même ordre');
  // branchements : la règle est lue, aucune autre copie de l'ordre des tailles
  const gx = lireS('src/graphes/Graphes.jsx'), cl = lireS('src/categoriesLecture.js'), app = lireS('src/App.jsx');
  dit(/rangerVentes\(x\.Ep/.test(gx) && /nommerTailles\(brutes/.test(lireS('src/argent/releveStats.js')), 'A7 Statistiques et Argent rangent par cette règle');
  dit(/codes->>catalog_id/.test(cl) && /order->items->0->>catalog_id/.test(app) && /r\.ci2 != null\) continue/.test(app), 'A8 la catégorie est lue où elle est (page de l’annonce, commande) ; un lot : pas su');
  dit(!/nombreTaille|RANG_LETTRES|LETTRES = /.test(lireS('src/articles/facettes.js') + lireS('src/articles/groupesArticles.js') + lireS('src/natif/ecrans/AnnoncesFacettes.jsx') + lireS('src/graphes/calculs.js') + lireS('src/idees29/tailles.js')), 'A9 une seule règle d’ordre');
  // V : trois vendeurs
  const V = { baskets: [e(1, '42', ['chaussures']), e(2, '42,5', ['chaussures']), e(3, '43', null)], enfants: [e(1, 'M', ['vetements']), e(2, 'W32 / L34', ['vetements']), e(3, '4 ans / 104 cm', ['enfants'])], livres: [e(1, '', ['livres', 'Romans']), e(2, '', ['jeux', 'Jeux de cartes'])] };
  const s = Object.fromEntries(Object.entries(V).map(([k, l]) => [k, T.rangerTailles(l).sections.join()]));
  dit(s.baskets === 'chaussures' && s.enfants === 'vetements,enfants' && s.livres === 'livres,jeux', 'V trois vendeurs : une section, deux, et aucune taille pour les livres', s);
}
(async () => {
  let rouges = 0, verts = 0;
  juger(await charger(''), (ok, q, d) => { ok ? verts++ : rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d))); });
  if (process.argv.includes('--prouve')) for (const k of Object.keys(MUTATIONS)) { let r = 0; try { juger(await charger(k), (ok) => { if (!ok) r++; }); } catch (x) { if (/ancre|sans effet/.test(x.message)) { r = -1; console.log(x.message); } else r = 1; }
    if (r > 0) { verts++; console.log('  ✅ mutation « ' + k + ' » vue (' + r + ' rouge)'); } else { rouges++; console.log('  ❌ mutation « ' + k + ' » PAS vue'); } }
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`); process.exit(rouges ? 1 : 0);
})().catch((x) => { console.error(x); process.exit(2); });
