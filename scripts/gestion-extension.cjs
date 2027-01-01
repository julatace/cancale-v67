#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES PAGES « GESTION » DE L'EXTENSION CALCULENT AVEC LES RÈGLES DE L'APP (26 déc., ro-gestion)
//  `vinted-sync-extension/vrm-gestion-regles.js` est une COPIE REFABRIQUÉE PAR CE SCRIPT — jamais modifiée à la main (§5) :
//   · src/gestionExt/modele.js et tout ce qu'il importe de src/ (prévision URSSAF, seuils, DAC7, export comptable, graphiques) ;
//   · les règles de src/App.jsx qu'il demande sous le nom `app-regles` : chaque déclaration est recopiée TELLE QUELLE, avec
//     celles dont elle dépend (l'arbre Babel suit les noms), rien de plus.
//  Le navigateur de l'app est remplacé par UN objet : `load(cle, defaut)` lit les clés que le panneau a lues en base.
//  Sans option : VÉRIFIE que la copie est à jour. `--recopie` : la réécrit. `--src <arbre>` : juge un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SORTIE = path.join(RACINE, 'vinted-sync-extension', 'vrm-gestion-regles.js');
const NM = path.join(__dirname, '..', 'node_modules');
const RACINES = ['beneficeDe', 'beneficeDuMoisPub', 'tauxUrssaf', 'regimeFiscal', 'regimeValide', 'urssafConcerne', 'montantPeriodeUrssaf', 'nextUrssafDeadline', 'moisPeriodeUrssaf', 'moisDeclare', 'aPayerUrssaf', 'comptaChargesMois', 'comptaChargesAnnee', 'suiviUrssaf', 'beneficePeriode', 'joursAuVersement'];
// Ce que l'app lit du navigateur ou de React : remplacé, jamais recopié.
const SHIM = `
let DONNEES = {};
export const poserDonnees = (d) => { DONNEES = d && typeof d === 'object' ? d : {}; };
const load = (k, d) => (DONNEES[k] === undefined || DONNEES[k] === null ? d : DONNEES[k]);
const AUTH = { user: null };
const tr = () => '';
const localeCourante = () => 'fr-FR';   // (31 déc.) jamais src/i18n ici : il embarquait les cinq langues (124 Ko ⇒ 9,5 Mo dans le panneau)
`;
const SHIMES = new Set(['load', 'AUTH', 'tr', 'localeCourante']);

function reglesApp(RACINES_APP = RACINES) {
  const parser = require(path.join(NM, '@babel/parser')), traverse = require(path.join(NM, '@babel/traverse')).default;
  const { sourceApp } = require('./_source-app.cjs');
  // (1er janv. 2027) Un relais d'App.jsx vers un morceau différé (`const x = async (...a) => { … import('./ecrans/…') … m.x(...a) }`) porte le nom
  // de la vraie fonction, recollée plus loin : ici on ne garde que la vraie.
  const src = sourceApp(RACINE).replace(/^const (\w+) = async \(\.\.\.a\) => \{[^\n]*import\('\.\/ecrans\/[^\n]*\bm\.\1\(\.\.\.a\)[^\n]*$/gm, ''), ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const decl = new Map(), imp = new Map();
  for (const n of ast.program.body) {
    const d = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n;
    if (n.type === 'ImportDeclaration') { for (const s of n.specifiers) if (!imp.has(s.local.name)) imp.set(s.local.name, { de: n.source.value, nom: s.type === 'ImportSpecifier' ? s.imported.name : s.type === 'ImportDefaultSpecifier' ? 'default' : '*' }); continue; }
    if (d.type === 'FunctionDeclaration') decl.set(d.id.name, d);
    else if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const nom of Object.keys(require(path.join(NM, '@babel/types')).getBindingIdentifiers(v.id))) decl.set(nom, d);
  }
  const libres = new Map();
  traverse(ast, { Program(p) { p.traverse({ ReferencedIdentifier(q) { const b = q.scope.getBinding(q.node.name); if (b && b.scope !== p.scope) return; const haut = q.findParent((x) => x.parentPath && x.parentPath.isProgram()); if (!haut) return; const n = haut.node, d = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n; (libres.get(d) || libres.set(d, new Set()).get(d)).add(q.node.name); } }); p.stop(); } });
  const pris = new Set(), importes = new Map(), pile = RACINES_APP.slice();
  while (pile.length) {
    const nom = pile.pop(); if (SHIMES.has(nom)) continue;
    const d = decl.get(nom);
    if (!d) { if (imp.has(nom)) importes.set(nom, imp.get(nom)); else if (RACINES_APP.includes(nom)) throw new Error(`« ${nom} » introuvable dans App.jsx`); continue; }
    if (pris.has(d)) continue; pris.add(d);
    for (const x of libres.get(d) || []) pile.push(x);
  }
  const corps = [...pris].sort((a, b) => a.start - b.start).map((d) => src.slice(d.start, d.end));
  const I = [...importes].map(([l, x]) => (x.nom === 'default' ? `import ${l} from '${x.de}';` : x.nom === '*' ? `import * as ${l} from '${x.de}';` : `import { ${x.nom} as ${l} } from '${x.de}';`));
  return { texte: [...I, SHIM, ...corps, `export { ${RACINES_APP.join(', ')} };`].join('\n'), noms: corps.length, imports: [...importes.values()].map((x) => x.de) };
}

async function fabriquer() {
  const R = reglesApp();
  if (process.argv.includes('--dit')) console.log(R.noms + ' déclarations, imports : ' + [...new Set(R.imports)].join(' ') + '\n' + R.texte.slice(0, 200000).split('\n').map((l) => /^(const|let|function|async function) \w+/.exec(l)).filter(Boolean).map((m) => m[0]).join(' · '));
  const esbuild = require(path.join(NM, 'esbuild'));
  const r = await esbuild.build({ entryPoints: [path.join(RACINE, 'src/gestionExt/modele.js')], absWorkingDir: RACINE, bundle: true, format: 'iife', globalName: '__vrmGestionRegles', write: false, legalComments: 'none', charset: 'utf8', target: 'es2019', treeShaking: true, metafile: true, minifySyntax: true, minifyWhitespace: true, define: { localStorage: 'undefined' },
    plugins: [{ name: 'app-regles', setup(b) { b.onResolve({ filter: /^app-regles$/ }, () => ({ path: 'app-regles', namespace: 'app-regles' })); b.onLoad({ filter: /.*/, namespace: 'app-regles' }, () => ({ contents: R.texte, resolveDir: path.join(RACINE, 'src'), loader: 'jsx' })); } }] });
  if (process.argv.includes('--dit')) console.log(Object.entries(Object.values(r.metafile.outputs)[0].inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 30).map(([k, v]) => `${v.bytesInOutput} ${k}`).join('\n'));
  return '// vrm-gestion-regles.js — COPIE REFABRIQUÉE de src/gestionExt/modele.js et des règles de l’app qu’il importe, par\n// scripts/gestion-extension.cjs --recopie. NE PAS MODIFIER ICI (§5 : une règle, un propriétaire).\n' + r.outputFiles[0].text + 'globalThis.__vrmGestionRegles = __vrmGestionRegles;\n';
}
// Le même module « deltas » dans le fond (il écrit la ligne) : un bloc entre deux balises de background.js.
const FOND = path.join(RACINE, 'vinted-sync-extension', 'background.js'), BLOC = /(\/\/ <gestion-deltas>[^\n]*\n)([\s\S]*?)(\/\/ <\/gestion-deltas>)/;
async function fondAvec(texte) {
  const esbuild = require(path.join(NM, 'esbuild'));
  const r = await esbuild.build({ entryPoints: [path.join(RACINE, 'src/gestionExt/deltas.js')], absWorkingDir: RACINE, bundle: true, format: 'iife', globalName: 'GESTION_DELTAS', write: false, legalComments: 'none', charset: 'utf8', target: 'es2019' });
  if (!BLOC.test(texte)) throw new Error('balises <gestion-deltas> absentes de background.js');
  return texte.replace(BLOC, (_, a, _b, c) => a + r.outputFiles[0].text + c);
}
module.exports = { fabriquer, reglesApp, SORTIE, RACINE };
if (require.main === module) (async () => {
  let texte; try { texte = await fabriquer(); } catch (e) { console.log('❌ ' + (e && (e.stack || e.message))); process.exit(1); }
  if (process.argv.includes('--recopie')) { fs.writeFileSync(SORTIE, texte); fs.writeFileSync(FOND, await fondAvec(fs.readFileSync(FOND, 'utf8'))); console.log('✅ vrm-gestion-regles.js refabriqué (' + Math.round(texte.length / 1024) + ' Ko)'); return; }
  let actuel = null; try { actuel = fs.readFileSync(SORTIE, 'utf8'); } catch (_) {}
  const f = fs.readFileSync(FOND, 'utf8'), ok = actuel === texte && (await fondAvec(f)) === f;
  console.log(`  ${ok ? '✅' : '❌'} vrm-gestion-regles.js (et <gestion-deltas> du fond) : la copie à jour des règles de l'app${ok ? '' : ' — lancer node scripts/gestion-extension.cjs --recopie'}`);
  process.exit(ok ? 0 : 1);
})();
