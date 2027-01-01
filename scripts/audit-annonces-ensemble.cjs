// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — ANNONCES : VUE D'ENSEMBLE, REGROUPER, COMPTES, BROUILLONS (31 déc. 2026). Aucune donnée réelle, aucun réseau.
//  Julien : « une vision plus globale de mes annonces ; trier par marque, par taille ; on ne voit pas le nom du compte ; deux
//  brouillons ne sont pas sur mon Vinted ; ces filtres ne sont vraiment pas beaux du tout ».
//  EXÉCUTE les vrais modules (esbuild, en mémoire) :
//    G  grouper : la marque et la taille du CHAMP lu (jamais le titre), « sans marque lue » compté et en dernier, chaque article une
//       fois (deux fois seulement par compte), un prix ou une date pas lus dans LEUR groupe, la valeur = `valeurStockAffiche`, et la
//       somme des valeurs des groupes = la valeur de tout (celle qu'Annonces publie) ;
//    C  comptes : un article dit SON compte ; plusieurs comptes affichés ⇒ plusieurs, un seul ⇒ un ;
//    B  brouillons : vieux de plus de 24 h ⇒ « ancien » et ses jours ; date pas lue ⇒ ancien, aucun nombre inventé ; origine prouvée
//       par identifiant ; publié depuis ou écarté ⇒ sort ; remontré par une lecture plus récente ⇒ revient ; « pas su » ne fait rien sortir ;
//    F  la feuille : comptes triés par nombre, ceux à 0 repliés, un coché jamais replié, « pas su » n'est pas 0, date seulement si ancienne.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const R = process.env.RACINE || path.join(__dirname, '..');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const MUTATIONS = {
  'valeur-sans-regle': ['src/articles/groupesArticles.js', 'const v = valeurStockAffiche(x.articles);', 'const v = { n: x.articles.length, centimes: x.articles.reduce((s, a) => s + (a.prix || 0) * 100, 0), nSans: 0, nDouble: 0 };'],
  'non-devant': ['src/articles/groupesArticles.js', 'g.sort((x, y) => (x.non - y.non) ||', 'g.sort((x, y) => (y.non - x.non) ||'],
  'prix-zero': ['src/articles/groupesArticles.js', "typeof p === 'number' && Number.isFinite(p) && p > 0 ?", 'true ?'],
  'date-inventee': ['src/articles/groupesArticles.js', 'if (depuis == null || !Number.isFinite(Number(depuis))) return -1;', ''],
  'borne-haute': ['src/articles/groupesArticles.js', 'p >= a && p < b', 'p > a && p <= b'],
  'compte-oublie': ['src/articles/groupesArticles.js', "const cle = x.site + ':' + x.compte;\n    if (!vus.has(cle)) vus", "const cle = x.site;\n    if (!vus.has(cle)) vus"],
  'ancien-jamais': ['src/articles/brouillonsOrigine.js', 'ancien: age == null || age > BROUILLON_LECTURE_MAX_MS', 'ancien: false'],
  'jours-inventes': ['src/articles/brouillonsOrigine.js', 'jours: age == null ? null : Math.floor(age / JOUR)', 'jours: Math.floor((age || 0) / JOUR)'],
  'ecarte-ignore': ['src/articles/brouillonsOrigine.js', 'if (Number.isFinite(e) && !(vu != null && vu > e)) return true;', ''],
  'ecarte-pour-toujours': ['src/articles/brouillonsOrigine.js', '!(vu != null && vu > e)', 'true'],
  'publie-ignore': ['src/articles/brouillonsOrigine.js', "i.etat === 'publie'", "i.etat === 'jamais'"],
  'autre-compte': ['src/articles/brouillonsOrigine.js', "const sien = i && String(i.uid || '') === String(x.compte || '');", 'const sien = !!i;'],
  'vide-au-rang': ['src/filtres/pieces.jsx', 'const replie = vides.length > 1 && pleins.length > 0;', 'const replie = false;'],
  'pas-su-zero': ['src/filtres/pieces.jsx', "const zero = (c) => Number(c.n) === 0 && c.n != null && !choisis.includes(c.cle);", "const zero = (c) => !Number(c.n) && !choisis.includes(c.cle);"],
  'coche-replie': ['src/filtres/pieces.jsx', "c.n != null && !choisis.includes(c.cle);", 'c.n != null;'],
  'sans-tri': ['src/filtres/pieces.jsx', '(Number(y.c.n) || 0) - (Number(x.c.n) || 0) || x.i - y.i', 'x.i - y.i'],
  'site-cache': ['src/natif/ecrans/AnnoncesCase.jsx', 'if (sites) return', 'if (false) return'],
  'site-du-premier': ['src/natif/ecrans/AnnoncesCase.jsx', '<LogoSite site={x.site} taille={12}', '<LogoSite site={c.site} taille={12}'],
  'site-en-texte': ['src/natif/ecrans/AnnoncesCase.jsx', '<span className="ens-cpt-t">{nomDe(c)}{comptes.length > 1 ? \' +\' + (comptes.length - 1) : \'\'}</span></span>;\n  return', '<span className="ens-cpt-t">{NOM_SITE[c.site]} {nomDe(c)}</span></span>;\n  return'],
  'date-toujours': ['src/filtres/pieces.jsx', 'maintenant - ms > LECTURE_ANCIENNE_MS', 'true'],
};
async function charger(mutation) {
  const m = mutation ? MUTATIONS[mutation] : null; let touche = 0;
  const plug = { name: 'mut', setup(b) {
    b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
    b.onLoad({ filter: /[\\/]src[\\/].*\.jsx?$/ }, (a) => { let s = fs.readFileSync(a.path, 'utf8');
      if (m && path.relative(R, a.path).split(path.sep).join('/') === m[0]) { if (s.split(m[1]).length !== 2) throw new Error('ancre introuvable : ' + mutation); s = s.replace(m[1], () => m[2]); touche++; }
      return { contents: s, loader: 'jsx' }; });
  } };
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ens-')), 'm.cjs');
  await esbuild.build({ stdin: { contents: `export * as G from './src/articles/groupesArticles.js'; export * as B from './src/articles/brouillonsOrigine.js'; export * as P from './src/filtres/pieces.jsx'; export * as S from './src/stockValeurAffiche.js'; export * as N from './src/annoncesEnLignePub.js'; export { MotCompte } from './src/natif/ecrans/AnnoncesCase.jsx';
    import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; export { React, renderToStaticMarkup };`, resolveDir: R, loader: 'jsx' },
    bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'error', plugins: [plug], define: { 'import.meta.env': '{}' }, loader: { '.png': 'empty', '.svg': 'empty', '.webp': 'empty' }, jsx: 'transform' });
  if (m && !touche) throw new Error('mutation sans effet : ' + mutation);
  return require(out);
}
async function juger(M, dit) {
  const { G, B, P, S } = M, J = 86400000, t0 = Date.parse('2026-12-31T12:00:00Z');
  let n = 0; const art = (o) => ({ cle: 'vinted#' + (++n), titre: o.titre || '', prix: o.prix === undefined ? 40 : o.prix, depuis: o.depuis === undefined ? t0 - 3 * J : o.depuis, etat: o.etat || 'enligne', doublon: !!o.doublon,
    annonces: o.annonces || [{ site: 'vinted', id: String(n), compte: o.compte || 'A', pseudo: 'compte_' + (o.compte || 'A').toLowerCase(), etat: o.etat || 'enligne', prix: o.prix === undefined ? 40 : o.prix, marque: o.marque || '', taille: o.taille || '' }] });
  const L = [art({ marque: 'Nike', taille: '42', prix: 20 }), art({ marque: 'NIKE ', taille: '43', prix: 100 }), art({ marque: 'Adidas', taille: '9' }), art({ marque: '', titre: 'Salomon XT-6 taille 44', prix: null, depuis: null }), art({ marque: 'Nike', taille: '42', prix: 49.99, depuis: t0 - 7 * J }),
    art({ marque: 'Adidas', taille: '42', compte: 'B', etat: 'masquee', prix: 999 }), art({ marque: 'Nike', taille: 'XS', compte: 'B', prix: 200, depuis: t0 - 61 * J })];
  const deux = art({ annonces: [{ site: 'vinted', id: 'x', compte: 'A', pseudo: 'compte_a', etat: 'enligne', prix: 30, marque: 'Puma', taille: '40' }, { site: 'vinted', id: 'y', compte: 'B', pseudo: 'compte_b', etat: 'enligne', prix: 30, marque: 'Puma', taille: '40' }], prix: 30 });
  const T = [...L, deux], par = (k, a = T) => G.grouperArticles(a, k, { maintenant: t0 }), de = (l, c) => l.find((g) => g.cle === c);
  const mq = par('marque');
  dit(de(mq, 'nike') && de(mq, 'nike').n === 4 && de(mq, 'nike').libelle === 'Nike', 'G1 « Nike » et « NIKE » : un groupe de 4');
  dit(!mq.some((g) => /salomon/i.test(g.cle + g.libelle)), 'G2 une marque écrite seulement dans un titre n’est jamais un groupe');
  dit(mq[mq.length - 1].non && mq[mq.length - 1].n === 1, 'G3 « sans marque lue » compté, en dernier');
  for (const k of ['marque', 'taille', 'prix', 'anciennete']) dit(par(k).reduce((s, g) => s + g.n, 0) === T.length, `G4 ${k} : chaque article une fois`);
  const v = S.valeurStockAffiche(T);
  for (const k of ['marque', 'taille', 'prix', 'anciennete']) dit(par(k).reduce((s, g) => s + (g.valeur || 0), 0) === v.centimes, `G5 ${k} : la somme des valeurs = la valeur en vente (${v.centimes})`);
  dit(de(mq, 'adidas').valeur === 4000 && de(mq, 'adidas').nEnLigne === 1, 'G6 une masquée est comptée dans le groupe, jamais dans la valeur en vente');
  dit(mq[mq.length - 1].valeur === null && mq[mq.length - 1].nSansPrix === 1, 'G7 aucun prix lu ⇒ valeur pas sue, jamais 0');
  const pr = par('prix'); dit(de(pr, 'p1').n === 4 && de(pr, 'p3').n === 1 && de(pr, 'p4').n === 2 && !de(pr, 'p0'), 'G8 bornes de prix : 20 € dans « 20 à 50 », 100 € dans « 100 à 200 », 200 € au-dessus', pr.map((g) => g.cle + ':' + g.n));
  dit(pr[pr.length - 1].non && pr[pr.length - 1].n === 1, 'G9 prix pas lu : son groupe, en dernier');
  const ag = par('anciennete'); dit(ag[ag.length - 1].non && de(ag, 'a1').n === 1 && de(ag, 'a3').n === 1, 'G10 date pas lue : son groupe ; 7 jours dans « 7 à 30 »', ag.map((g) => g.cle + ':' + g.n));
  const cp = par('compte'); dit(cp.length === 2 && de(cp, 'vinted:A').n === 6 && de(cp, 'vinted:B').n === 3 && G.partage(cp, T.length), 'G11 par compte : un article sur deux comptes est sous les deux, et c’est dit', cp.map((g) => g.cle + ':' + g.n));
  const tl = par('taille').filter((g) => !g.non).map((g) => g.libelle); dit(tl.join() === '9,40,42,43,XS', 'G12 tailles par nombre, les lettres après', tl);
  dit(G.comptesArticle(deux).length === 2 && G.comptesAffiches(L.filter((a) => a.annonces[0].compte === 'A')).length === 1 && G.comptesAffiches(T).length === 2, 'C1 les comptes affichés : un seul ou plusieurs');
  // brouillons
  const O = (x, c = {}) => B.origineBrouillon({ id: '1', compte: 'A', ...x }, { maintenant: t0, ...c });
  dit(O({ vuLe: t0 - 12 * J }).ancien && O({ vuLe: t0 - 12 * J }).jours === 12, 'B1 vu il y a 12 jours ⇒ ancien, 12');
  dit(!O({ vuLe: t0 - 3600e3 }).ancien, 'B2 vu il y a une heure ⇒ pas ancien');
  dit(O({ vuLe: null }).ancien && O({ vuLe: null }).jours === null, 'B3 date pas lue ⇒ ancien, aucun nombre');
  dit(O({}, { infos: { 1: { uid: 'A', vrm: 'true' } } }).origine === 'vrm' && O({}, { infos: { 1: { uid: 'Z', vrm: 'true' } } }).origine === 'vinted', 'B4 « Préparé par VRM » : le même identifiant ET le même compte');
  dit(O({}, { reprises: new Set(['1']) }).origine === 'reprendre' && O({}).origine === 'vinted', 'B5 republication à reprendre : prouvée par le coffre');
  const so = (it, c) => B.brouillonSorti({ id: '1', ...it }, { compte: 'A', ...c });
  dit(so({ _vrmBrLu: t0 - 5 * J }, { ecartes: { 1: new Date(t0).toISOString() } }), 'B6 écarté par lui ⇒ sort');
  dit(!so({ _vrmBrLu: t0 }, { ecartes: { 1: new Date(t0 - J).toISOString() } }), 'B7 remontré par une lecture plus récente ⇒ revient');
  dit(so({ _vrmBrLu: t0 - J }, { infos: { 1: { uid: 'A', etat: 'publie', at: new Date(t0).toISOString() } } }), 'B8 publié depuis ⇒ sort');
  dit(!so({ _vrmBrLu: t0 }, { infos: null, ecartes: null }) && !so({ _vrmBrLu: null }, {}), 'B9 « pas su » ne fait rien sortir');
  // la feuille
  const rendu = (o) => M.renderToStaticMarkup(M.React.createElement(P.ListeComptesFiltre, { onToucher() {}, attrsDe: (c) => ({ 'data-c': c.cle }), ...o }));
  const cs = [['z1', 0], ['a', 1], ['z2', 0], ['gros', 85], ['su', null]].map(([cle, k]) => ({ cle, uid: cle, site: 'vinted', libelle: cle, n: k }));
  const h = rendu({ comptes: cs, lus: new Map([['gros', Date.now() - 3600e3], ['a', Date.now() - 9 * J]]) }), ord = [...h.matchAll(/data-c="([^"]+)"/g)].map((x) => x[1]);
  dit(ord.join() === 'gros,a,su' && /data-flt-vides="2"/.test(h), 'F1 le plus fourni d’abord, deux comptes à 0 repliés, « pas su » en vue', ord);
  dit((h.match(/data-flt-lu/g) || []).length === 1, 'F2 la date seulement sur la lecture ancienne', (h.match(/data-flt-lu/g) || []).length);
  dit([...rendu({ comptes: cs, choisis: ['z1'] }).matchAll(/data-c="([^"]+)"/g)].map((x) => x[1]).includes('z1'), 'F3 un compte coché à 0 reste en vue');
  // plusieurs sites mêlés : la marque de CHAQUE site sur l'avatar de SON compte, aucun mot de plus ; un seul site ⇒ aucune marque ici
  const deuxS = [{ cle: 'vinted:1', site: 'vinted', compte: '1', pseudo: 'compte_a' }, { cle: 'ebay:p', site: 'ebay', compte: 'p', pseudo: 'compte_b' }];
  const mot = (p) => M.renderToStaticMarkup(M.React.createElement(M.MotCompte, p)), texte = (h) => h.slice(h.indexOf('ens-cpt-t')).replace(/^[^>]*>/, '').replace(/<[^>]*>/g, '');
  const mele = mot({ comptes: deuxS, sites: true }), marques = [...mele.matchAll(/data-site="([^"]+)"/g)].map((x) => x[1]);
  dit(marques.join() === 'vinted,ebay', 'S1 sites mêlés : le logo de chaque site sur l’avatar de son compte', marques);
  dit(texte(mele) === 'compte_a +1' && texte(mot({ comptes: [deuxS[1]], sites: true })) === 'compte_b', 'S2 aucun mot de plus que le compte', texte(mele));
  dit(!/data-site=/.test(mot({ comptes: [deuxS[0]] })), 'S3 un seul site affiché : pas de logo répété');
  const sEg = fs.readFileSync(path.join(R, 'src/ecrans/AnnoncesEgalite.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
  const bloc = (sEg.match(/const ensemble = React\.useMemo\(\(\) => \{[\s\S]*?\n {2}\}, \[/) || [''])[0];
  dit(/vuesFavorisEnLigne\(modeleF\.articles/.test(bloc) && /valeurStockAffiche\(modeleF\.articles/.test(bloc) && !/\.reduce\(|\.filter\(\(a\)/.test(bloc), 'E1 la bande ne recompte rien : les règles publiées, sur les articles des pilules');
}
(async () => {
  let rouges = 0, verts = 0;
  const M = await charger('');
  await juger(M, (ok, q, d) => { ok ? verts++ : rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d))); });
  if (process.argv.includes('--prouve') || process.argv.includes('--mutation')) {
    for (const k of Object.keys(MUTATIONS)) { let r = 0; try { await juger(await charger(k), (ok) => { if (!ok) r++; }); } catch (e) { r = /ancre|sans effet/.test(e.message) ? -1 : 1; if (r < 0) console.log(e.message); }
      if (r > 0) { verts++; console.log('  ✅ mutation « ' + k + ' » vue (' + r + ' rouge)'); } else { rouges++; console.log('  ❌ mutation « ' + k + ' » PAS vue'); } }
  }
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
