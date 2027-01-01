// AUDIT — LES PETITS MORCEAUX DE L'OUVERTURE, RÉUNIS (scripts/_morceaux-reunis.cjs, 1er janv. 2027)
//   M1 la liste : aucun module en double, aucun dans deux groupes, aucune feuille de style ni paquet node_modules ; neuf fichiers sur dix existent
//   M2 la règle : React et son aide CommonJS ensemble ; un module inconnu n'est rangé nulle part
//   M3 vite.config.js s'en sert, avec `onlyExplicitManualChunks` (sans lui, tout ce qu'un module importe le suivrait)
//   M4 le build livré (dist/, s'il est là) : les deux morceaux existent, AUCUNE boucle d'imports statiques entre morceaux ;
//      les pages publiques n'en chargent aucun
// DIST=dossier pour juger un autre build.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), DIST = process.env.DIST || path.join(R, 'dist');
const { GROUPES, morceauDe } = require('./_morceaux-reunis.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + d)); };

const tous = Object.values(GROUPES).flat();
dit(tous.length > 100 && new Set(tous).size === tous.length, `M1 ${tous.length} modules, aucun en double`);
const interdits = tous.filter((m) => /\.css$|node_modules|^\//.test(m));
dit(!interdits.length, 'M1 ni feuille de style, ni paquet, ni chemin absolu', interdits.join(', '));
const perdus = tous.filter((m) => !fs.existsSync(path.join(R, m.replace(/\.(?:piece|section)\d+(?=\.jsx?$)/, ''))));
dit(perdus.length <= tous.length / 10, `M1 les fichiers existent (${perdus.length} disparus, sans effet ; un sur dix au plus, sinon refaire la mesure)`, perdus.slice(0, 8).join(', '));

dit(morceauDe('/r', '/r/node_modules/react-dom/index.js') === 'react' && morceauDe('/r', '\0commonjsHelpers.js') === 'react', 'M2 React et son aide CommonJS dans le même morceau');
dit(morceauDe('/r', '/r/src/App.jsx') === undefined && morceauDe('/r', '/r/node_modules/autre/x.js') === undefined, 'M2 un module non nommé : Rollup décide');
dit(Object.entries(GROUPES).every(([g, l]) => morceauDe('/r', '/r/' + l[0]) === g), 'M2 chaque groupe range ses modules');

const conf = fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8').replace(/\/\/.*$/gm, '');
dit(/onlyExplicitManualChunks:\s*true/.test(conf) && /manualChunks:\s*\(id\)\s*=>\s*morceauDe\(/.test(conf), 'M3 vite.config.js range par cette liste, et seulement les modules nommés');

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
