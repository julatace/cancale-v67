// AUDIT — LES PETITS MORCEAUX DE L'OUVERTURE, RÉUNIS (scripts/_morceaux-reunis.cjs, 1er janv. 2027)
//   M1 la liste : aucun module en double, aucun dans deux groupes, aucune feuille de style ni paquet node_modules ; neuf fichiers sur dix existent
//   M2 la règle, sur un faux projet : rien de réuni qui importe un module resté dehors ; les pièces par leur nom ; React et son aide ensemble
//   M3 vite.config.js s'en sert, avec `onlyExplicitManualChunks` (sans lui, tout ce qu'un module importe le suivrait)
//   M4 le build livré (dist/, s'il est là) : les deux morceaux existent, AUCUNE boucle d'imports statiques entre morceaux ;
//      les pages publiques n'en chargent aucun
// DIST=dossier pour juger un autre build.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), DIST = process.env.DIST || path.join(R, 'dist');
const { GROUPES, morceaux, ranger } = require('./_morceaux-reunis.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + d)); };

const tous = Object.values(GROUPES).flat();
dit(tous.length > 100 && new Set(tous).size === tous.length, `M1 ${tous.length} modules, aucun en double`);
const interdits = tous.filter((m) => /\.css$|node_modules|^\//.test(m));
dit(!interdits.length, 'M1 ni feuille de style, ni paquet, ni chemin absolu', interdits.join(', '));
const perdus = tous.filter((m) => !fs.existsSync(path.join(R, m.split('#')[0])));
dit(perdus.length <= tous.length / 10, `M1 les fichiers existent (${perdus.length} disparus, sans effet ; un sur dix au plus, sinon refaire la mesure)`, perdus.slice(0, 8).join(', '));

// Un faux projet : page → i18n ; a et b réunis ; c importe App (qui importe a) ; d importe c ; la pièce lue est « x » (numéro changé).
const g0 = Object.keys(GROUPES)[0], garde = GROUPES[g0]; GROUPES[g0] = ['src/a.js', 'src/b.js', 'src/c.js', 'src/d.js', 'src/p.js#x'];
const src = (l) => ({ body: l.map(([source, noms]) => ({ type: 'ImportDeclaration', source: { value: source }, specifiers: noms.map((n) => ({ type: 'ImportSpecifier', imported: { name: n } })) })) });
const mod = (l = [], plus = {}) => ({ importedIds: l.map(([s]) => '/r/src/' + s), exports: [], ast: src(l), ...plus });
const P = { 'page.js': mod([['i18n.js', ['tr']]], { isEntry: true }), 'i18n.js': mod(), 'App.js': mod([['a.js', ['a']], ['c.js', ['c']]]), 'a.js': mod([['b.js', ['b']], ['p.js', ['x']]]), 'b.js': mod([['i18n.js', ['tr']]]),
  'c.js': mod([['App.js', ['z']]]), 'd.js': mod([['c.js', ['c']]]), 'p.js': mod([['p.piece7.js', ['x']], ['p.piece8.js', ['y']]], { exports: ['x', 'y'] }), 'p.piece7.js': mod([], { exports: ['x'] }), 'p.piece8.js': mod([['App.js', ['z']]], { exports: ['y'] }) };
const info = (id) => P[id.replace('/r/src/', '')] || null, ids = Object.keys(P).map((k) => '/r/src/' + k);
const ou = ranger('/r', ids, info), dans = [...ou.keys()].map((k) => k.slice(7)).sort().join(' ');
dit(dans === 'a.js b.js p.piece7.js', 'M2 réuni seulement ce dont tous les imports sont là : ni « c » (importe App, qui l’importe), ni « d » (importe « c »)', dans);
dit(ou.has('/r/src/p.piece7.js') && !ou.has('/r/src/p.piece8.js'), 'M2 une pièce est reconnue par son nom, pas par son numéro');
const f = morceaux('/r'), M = { getModuleIds: () => ids, getModuleInfo: info };
dit(f('/r/node_modules/react-dom/index.js', M) === 'react' && f('\0commonjsHelpers.js', M) === 'react' && f('/r/src/App.js', M) === undefined && f('/r/src/a.js', M) === g0, 'M2 React et son aide CommonJS ensemble ; un module non nommé : Rollup décide');
GROUPES[g0] = garde;

const conf = fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8').replace(/\/\/.*$/gm, '');
dit(/onlyExplicitManualChunks:\s*true/.test(conf) && /manualChunks:\s*morceaux\(/.test(conf), 'M3 vite.config.js range par cette liste, et seulement les modules nommés');

const A = path.join(DIST, 'assets');
if (!fs.existsSync(A)) console.log('  ·  M4 pas de dist/ ici : jugé là où le build est fait');
else {
  const js = fs.readdirSync(A).filter((f) => f.endsWith('.js'));
  const de = new Map(js.map((f) => [f, [...new Set([...fs.readFileSync(path.join(A, f), 'utf8').matchAll(/(?:^|[;}\n])\s*(?:import|export)\s*(?:[\w$*{][^"'();]*?from\s*)?["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]))].filter((x) => js.includes(x))]));
  dit([...de.values()].reduce((a, l) => a + l.length, 0) > js.length, 'M4 les imports entre morceaux sont lus');
  const boucles = [], etat = new Map();
  for (const d of js) {   // parcours en profondeur, sans récursion
    if (etat.get(d)) continue;
    const pile = [[d, 0]]; etat.set(d, 1);
    while (pile.length) {
      const h = pile[pile.length - 1], l = de.get(h[0]);
      if (h[1] >= l.length) { etat.set(h[0], 2); pile.pop(); continue; }
      const n = l[h[1]++];
      if (etat.get(n) === 1) boucles.push(pile.slice(pile.findIndex((x) => x[0] === n)).map((x) => x[0]).concat(n).join(' → '));
      else if (!etat.get(n)) { etat.set(n, 1); pile.push([n, 0]); }
    }
  }
  dit(!boucles.length, 'M4 aucune boucle entre morceaux', boucles.slice(0, 3).join(' | '));
  for (const g of Object.keys(GROUPES)) dit(js.some((f) => f.startsWith(g + '-')), `M4 le morceau « ${g} » est livré`);
  const accueil = js.filter((f) => /^(?:Accueil|Tarifs)-/.test(f)), vus = new Set(accueil), pile = [...accueil];
  while (pile.length) for (const n of de.get(pile.pop())) if (!vus.has(n)) { vus.add(n); pile.push(n); }
  const tires = [...vus].filter((f) => Object.keys(GROUPES).some((g) => f.startsWith(g + '-')));
  dit(accueil.length > 0 && !tires.length, 'M4 l’accueil public et /tarifs n’en chargent aucun', accueil.length ? tires.join(', ') : 'morceaux publics introuvables');
}
console.log(ko ? `\n❌ audit-morceaux-reunis : ${ko} rouge(s)` : '\n✅ audit-morceaux-reunis : vert'); process.exit(ko ? 1 : 0);
