#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA NUMÉROTATION DES ANNONCES, CÔTÉ SERVEUR — COPIE REFABRIQUÉE (§5, §11)
//  Le passage qui donne un N° a UN propriétaire : l'effet <numerotation-passage> de
//  src/ecrans/Comptabilite.jsx (et ses règles d'App.jsx). Ce script en fabrique la copie
//  api/_lib/numerotation-passage.js : le même texte, ses dépendances retrouvées dans le code
//  (jamais recopiées à la main) ; ce qui vient de l'écran (listes lues) est donné par l'appelant.
//    node scripts/recopie-numerotation-serveur.cjs            → refabrique la copie
//    node scripts/recopie-numerotation-serveur.cjs --verifier → rouge si elle diffère
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const racine = path.resolve(__dirname, '..');
const SORTIE = path.join(racine, 'api/_lib/numerotation-passage.js');
const F = { compta: 'src/ecrans/Comptabilite.jsx', app: 'src/App.jsx' };

// Donnés par le serveur (ce que l'écran lit) ou sans objet sur un serveur.
const DONNES = ['load', 'listings', 'listingDates', 'reservesNum', 'recreesNum', 'txnItem', 'sales', 'eaMarques', 'eaMarquesSans', 'eaCouv', 'empreintesVinted', 'venduesVinted',
  'numeros', 'usedNumeros', 'saleOv', 'pairsLost', 'repubMain', 'prefNum', 'garageGrid', 'extSait'];
const SANS_OBJET = { horsLigneMaintenant: '() => false', chargerPublie: 'load', vcCarte: '(k) => lireObjet(k)', enregistrerGaleries: '() => {}', noterLectureNumero: '() => {}' };
// Les calculs de l'écran (`useMemo`) dont le passage se sert, dans l'ordre : le même texte, exécuté une fois.
const MEMOS = ['garageNums', 'takenNums', 'takenCles', 'repubMainEff', 'recreesEff', 'masqueesSurEtagere', 'numVentesParIdentite'];
const GLOBAUX = new Set(['Array', 'Boolean', 'Date', 'JSON', 'Map', 'Math', 'Number', 'Object', 'Set', 'String', 'RegExp', 'undefined', 'isNaN', 'isFinite', 'parseInt', 'parseFloat', 'NaN', 'Infinity', 'Error', 'Intl']);

function fabriquer(lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8')) {
  const src = {}, decl = {}, imports = {};
  for (const [k, f] of Object.entries(F)) {
    src[k] = lire(f); decl[k] = new Map(); imports[k] = new Map();
    const ast = parse(src[k], { sourceType: 'module', plugins: ['jsx'] });
    for (const n of ast.program.body) {
      if (n.type === 'ImportDeclaration') { for (const s of n.specifiers) if (s.type === 'ImportSpecifier') imports[k].set(s.local.name, { de: n.source.value, nom: s.imported.name || s.imported.value }); continue; }
      const d = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n;
      if (d.type === 'FunctionDeclaration') decl[k].set(d.id.name, src[k].slice(d.start, d.end));
      else if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier') decl[k].set(v.id.name, `${d.kind} ${src[k].slice(v.start, v.end)};`);
    }
  }
  const C = src.compta;
  const debut = C.indexOf('── Numérotation AUTOMATIQUE des annonces en ligne');
  const a = C.indexOf('const taken = new Set(takenNums);', debut), b = C.indexOf('// </numerotation-passage>', a);
  if (debut < 0 || a < 0 || b < 0) throw new Error('<numerotation-passage> introuvable');
  const bloc = C.slice(a, b);
  // Le premier argument de `useMemo` : lu dans l'arbre du fichier entier.
  const memos = new Map();
  traverse(parse(C, { sourceType: 'module', plugins: ['jsx'] }), { VariableDeclarator(p) {
    const { id, init } = p.node; if (id.type !== 'Identifier' || !MEMOS.includes(id.name) || memos.has(id.name)) return;
    if (init && init.type === 'CallExpression' && init.callee.name === 'useMemo') memos.set(id.name, C.slice(init.arguments[0].start, init.arguments[0].end));
  } });
  const libres = (texte) => { const g = new Set(); traverse(parse(`(function(){${texte}\n})`, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true }), { Program(p) { for (const k of Object.keys(p.scope.globals)) g.add(k); } }); return g; };
  const textes = new Map(), imp = new Map(), enCours = new Set();
  const fournis = new Set([...DONNES, ...Object.keys(SANS_OBJET), ...MEMOS, 'items']);
  const resoudre = (nom, de) => {
    if (GLOBAUX.has(nom) || fournis.has(nom) || textes.has(nom) || imp.has(nom) || enCours.has(nom)) return;
    const poser = (k) => { enCours.add(nom); const t = decl[k].get(nom); for (const x of libres(t)) resoudre(x, k); textes.set(nom, t); };
    if (decl[de].has(nom)) return poser(de);
    const i = imports[de].get(nom);
    if (i && /App\.jsx$/.test(i.de)) { if (decl.app.has(i.nom)) return poser('app'); return resoudre(i.nom, 'app'); }
    if (i) { const abs = path.posix.normalize(path.posix.join(path.posix.dirname(F[de]), i.de)); imp.set(nom, { de: '../../' + abs, nom: i.nom }); return; }
    throw new Error(`« ${nom} » : ni déclaré ni importé (${F[de]})`);
  };
  for (const x of libres(bloc)) resoudre(x, 'compta');
  for (const m of MEMOS) { if (!memos.has(m)) throw new Error('calcul introuvable : ' + m); for (const x of libres(`return (${memos.get(m)})`)) resoudre(x, 'compta'); }
  for (const x of ['mapWardrobeItem', 'numerosReserves', 'triPool', 'annoncesANumeroter', 'tableRecrees', 'versionNumerotation']) resoudre(x, decl.app.has(x) ? 'app' : 'compta');
  const parModule = new Map();
  for (const [local, i] of imp) { if (!parModule.has(i.de)) parModule.set(i.de, []); parModule.get(i.de).push(i.nom === local ? local : `${i.nom} as ${local}`); }
  return ['// ── LA NUMÉROTATION DES ANNONCES, CÔTÉ SERVEUR — COPIE REFABRIQUÉE ──',
    '// ⚠️ NE RIEN MODIFIER ICI À LA MAIN : le texte vient de src/ecrans/Comptabilite.jsx (<numerotation-passage>) et de src/App.jsx.',
    '//    Les modifier, puis : node scripts/recopie-numerotation-serveur.cjs (`--verifier` passe au rouge si cette copie diffère).',
    '/* eslint-disable */',
    ...[...parModule].sort((x, y) => x[0].localeCompare(y[0])).map(([m, l]) => `import { ${l.sort().join(', ')} } from '${m}';`),
    '', '// `load(cle, defaut)` : la ligne `main` du vendeur, relue à l’instant.', 'export function reglesNumerotation(load) {',
    ...Object.entries(SANS_OBJET).map(([k, v]) => `  const ${k} = ${v};`),
    ...[...textes.values()],
    `  return { ${['mapWardrobeItem', 'numerosReserves', 'cleNum', 'entreePool', 'triPool', 'annoncesANumeroter', 'tableRecrees', 'numeroEcritActif', 'versionNumerotation', 'photoKey', 'orderPhoto', 'passage'].join(', ')} };`,
    '  function passage(donnees) {',
    `    const { ${DONNES.filter((x) => x !== 'load').join(', ')} } = donnees;`,
    ...MEMOS.map((m) => `    const ${m} = (${memos.get(m)})();`),
    '    const items = annoncesANumeroter(listings.items, masqueesSurEtagere);',
    '    ' + bloc.trimEnd(),
    '    return { fiches: nextNum, pool: [...nextUsed], nouveaux: nouveauxNum, propositions: typeof propositionsNum === \'undefined\' ? [] : propositionsNum, prisAvant: { nums: takenNums, cles: takenCles }, attente: { republiee: republieAttente, enAttente: eaAttente.map((x) => x.id), filigrane: Object.keys(filigraneEtats), conflits: eaConflits.map((x) => x.id) }, items };',
    '  }', '}', ''].join('\n');
}
module.exports = { fabriquer };
if (require.main === module) {
  const t = fabriquer();
  if (process.argv.includes('--verifier')) {
    const ok = fs.existsSync(SORTIE) && fs.readFileSync(SORTIE, 'utf8') === t;
    console.log(ok ? '✓ la copie serveur de la numérotation est celle de l’app' : '✗ api/_lib/numerotation-passage.js diffère — node scripts/recopie-numerotation-serveur.cjs');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(SORTIE, t); console.log('écrit', SORTIE, t.length);
}
