// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES PIÈCES D'ÉCRANS ÉCLATÉES AU BUILD RESTENT LE MÊME CODE
//         node scripts/audit-pieces-eclatees.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (30 déc., v18-allege) scripts/_pieces-eclatees.cjs éclate au build src/ecrans/PiecesEcrans.jsx en un relais et
// des modules (vite.config.js `piecesEclatees`). Cet audit EXÉCUTE la vraie découpe sur le vrai fichier et juge :
//   1. rien n'est refusé, le fichier est bien éclaté (au moins 20 modules) ;
//   2. chaque nom exporté par le fichier l'est par le relais, une fois, depuis le module qui le déclare ;
//   3. chaque déclaration de tête est dans UN module, avec le MÊME texte (rien d'ajouté, rien de perdu) ;
//   4. chaque module se lit, et tout nom de tête qu'il lit y est déclaré ou importé (aucun import oublié) ;
//   5. les modules ne se lisent pas en rond et n'importent jamais le relais (pas d'évaluation dans un autre ordre) ;
//   6. ce qui a un effet à l'évaluation, et les feuilles de style, restent importés par le relais
//      (la règle de scripts/_sections-differees.cjs `examinerModule`) : la cascade ne bouge pas ;
//   7. un `let` de tête (un état partagé) refuse la découpe ; deux fonctions qui se lisent l'une l'autre restent ensemble ;
//   8. vite.config.js pose le greffon après les sections et avant React, et sert les modules.
// `--prouve` : chaque mutation (en mémoire) réaffaiblit la règle ; l'audit doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const R = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(__dirname, '_pieces-eclatees.cjs'), 'utf8');
const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
const traverse = require(path.join(R, 'node_modules', '@babel', 'traverse')).default;
const S = require('./_sections-differees.cjs');
const parse = (t) => parser.parse(t, { sourceType: 'module', plugins: ['jsx'] });

function charger(src) {
  const m = new Module(path.join(__dirname, '_pieces-eclatees.cjs'), module);
  m.filename = path.join(__dirname, '_pieces-eclatees.cjs'); m.paths = Module._nodeModulePaths(__dirname);
  m._compile(src, m.filename); return m.exports;
}
const nomsDeTete = (ast) => { const n = []; for (let s of ast.program.body) { if (s.type === 'ExportNamedDeclaration' && s.declaration) s = s.declaration;
  if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') n.push([s.id.name, s]); else if (s.type === 'VariableDeclaration') for (const d of s.declarations) n.push([d.id.name, s]); } return n; };

function juger(src, dire, opts = {}) {
  const E = charger(src);
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  const cache = new Map(); const deja = S.grapheDemarrage(R, cache);
  const rouges = [];
  let n = 0;
  for (const rel of E.FICHIERS) {
    const ko0 = ko;
    const d2 = (c, m, x) => { if (!c) { ko++; rouges.push(rel + ' : ' + m + (x ? ' — ' + x : '')); } };
    jugerFichier(E, path.join(R, rel), rel === E.FICHIERS[0] && opts.texte != null ? opts.texte : null, d2, deja, cache, rel === 'src/ecrans/PiecesEcrans.jsx');
    if (ko === ko0) n++;
  }
  dit(!rouges.length && n === E.FICHIERS.length && E.FICHIERS.length >= 1, `chaque fichier éclaté (${E.FICHIERS.length}) : rien de refusé ; chaque export ré-exporté une fois de son module ; chaque déclaration dans UN module, même texte ; aucun import oublié ; pas de rond ; effets, feuilles de style et évaluations gardés par le relais`, rouges.slice(0, 6).join(' ¦ '));
  if (dire && rouges.length > 6) console.log('     … ' + (rouges.length - 6) + ' autre(s)');
  // le relais du premier fichier : ses chiffres (lisibles)
  { const r = E.eclater(R, path.join(R, E.FICHIERS[0]), fs.readFileSync(path.join(R, E.FICHIERS[0]), 'utf8'), { dejaEvalues: deja }); if (dire) console.log(`  ·  ${E.FICHIERS[0]} : ${r.modules.size} modules, relais : ${r.gardes.length} import(s) gardé(s)`); }
  const fichier = path.join(R, E.FICHIERS[0]);
  // 7. les refus et les groupes, sur des témoins en mémoire
  const temoin = (t) => E.eclater(R, fichier, t, { dejaEvalues: deja });
  const tLet = temoin("import React from 'react';\nlet n = 0;\nexport function A() { n++; return n; }\nfunction B() { return n; }\nexport { B };\n");
  const tRond = temoin("import React from 'react';\nfunction A(x) { return x ? B(x - 1) : 0; }\nfunction B(x) { return A(x); }\nfunction C() { return 1; }\nexport { A, C };\n");
  const tEffet = temoin("import { creer } from '../i18n/index.js';\nconst X = creer();\nfunction A() { return X; }\nfunction C() { return 1; }\nexport { A, C };\n");
  const ensemble = tRond.groupes.some((g) => g.includes('A') && g.includes('B')) && tRond.groupes.some((g) => g.length === 1 && g[0] === 'C');
  const evalue = tEffet.aEffet && tEffet.aEffet.length === 1 && tEffet.code.includes(`import ${JSON.stringify('./' + tEffet.aEffet[0])};`);
  dit(tLet.refus.length > 0 && !tLet.modules.size && ensemble && evalue, 'un `let` de tête refuse la découpe ; deux fonctions qui se lisent l’une l’autre restent ensemble ; un `const x = creer()` est évalué par le relais',
    `let : ${tLet.refus.length ? 'refusé' : 'ACCEPTÉ'} ; A↔B : ${ensemble ? 'ensemble' : JSON.stringify(tRond.groupes)} ; creer() : ${evalue ? 'par le relais' : 'PLUS TARD'}`);
  // 8. le branchement
  const vite = opts.vite != null ? opts.vite : fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8');
  dit(/sectionsDifferees\(\), piecesEclatees\(\), react\(\)/.test(vite) && /exiger\('\.\/scripts\/_pieces-eclatees\.cjs'\)\.eclater\(RACINE, f, code, \{ dejaEvalues: etat\.deja/.test(vite) && /load\(id\) \{ return modules\.has\(id\) \? modules\.get\(id\) : null; \}/.test(vite),
    'vite.config.js pose le greffon (après les sections, avant React) et sert les modules');
  return ko;
}

function jugerFichier(E, fichier, texteForce, dit, deja, cache, strict) {
  const texte = texteForce != null ? texteForce : fs.readFileSync(fichier, 'utf8');
  const r = E.eclater(R, fichier, texte, { dejaEvalues: deja });
  dit(!r.refus.length && r.modules.size >= (strict ? 20 : 2), `éclaté au build (${r.modules.size} modules)`, r.refus.join(' ; '));
  const orig = parse(texte);
  // 2. les exports
  const exportes = []; for (const s of orig.program.body) if (s.type === 'ExportNamedDeclaration') {
    if (!s.declaration) for (const sp of s.specifiers) exportes.push(sp.exported.name);
    else if (s.declaration.id) exportes.push(s.declaration.id.name); else for (const d of s.declaration.declarations || []) exportes.push(d.id.name); }
  const rel = parse(r.code); const reexp = new Map(); const sources = new Map();
  for (const s of rel.program.body) if (s.type === 'ExportNamedDeclaration' && s.source) for (const sp of s.specifiers) { reexp.set(sp.exported.name, (reexp.get(sp.exported.name) || 0) + 1); sources.set(sp.exported.name, [s.source.value, sp.local.name]); }
  const mods = new Map([...r.modules].map(([f, c]) => [path.basename(f), { c, ast: (() => { try { return parse(c); } catch (e) { return null; } })() }]));
  const declaresPar = new Map(); for (const [f, m] of mods) if (m.ast) for (const [n] of nomsDeTete(m.ast)) declaresPar.set(n, (declaresPar.get(n) || []).concat(f));
  const mauvais = exportes.filter((n) => { const x = sources.get(n); return reexp.get(n) !== 1 || !x || !(declaresPar.get(x[1]) || []).includes(path.basename(x[0])); });
  dit(exportes.length >= (strict ? 20 : 1) && !mauvais.length, `chaque nom exporté (${exportes.length}) l'est par le relais, une fois, depuis le module qui le déclare`, mauvais.slice(0, 5).join(', '));
  // 3. les déclarations, même texte, un module chacune
  const avant = nomsDeTete(orig);
  const txt = (s) => texte.slice(s.start, s.end).replace(/^export\s+/, '');
  const perdus = avant.filter(([n, s]) => { const l = declaresPar.get(n) || []; return l.length !== 1 || !mods.get(l[0]).c.includes(txt(s)); });
  dit(avant.length >= (strict ? 30 : 2) && !perdus.length, `chaque déclaration de tête (${avant.length}) est dans UN module, avec le même texte`, perdus.slice(0, 5).map((x) => x[0]).join(', '));
  // 4. aucun import oublié
  const tete = new Set(avant.map((x) => x[0])); for (const s of orig.program.body) if (s.type === 'ImportDeclaration') for (const sp of s.specifiers) tete.add(sp.local.name);
  const oublis = []; let illisibles = 0;
  for (const [f, m] of mods) {
    if (!m.ast) { illisibles++; continue; }
    traverse(m.ast, { ReferencedIdentifier(p) { const n = p.node.name; if (!tete.has(n)) return; if (!p.scope.getBinding(n)) oublis.push(f + ':' + n); } });
  }
  dit(!illisibles && !oublis.length, 'chaque module se lit, et tout nom de tête qu’il lit y est déclaré ou importé', (illisibles ? illisibles + ' illisible(s) ; ' : '') + oublis.slice(0, 5).join(', '));
  // 5. pas en rond, jamais le relais
  const aretes = new Map(); let versRelais = 0;
  for (const [f, m] of mods) { if (!m.ast) continue; const l = []; for (const s of m.ast.program.body) if (s.type === 'ImportDeclaration' && s.source.value.startsWith('./')) { const b = path.basename(s.source.value); if (mods.has(b)) l.push(b); else if (b === path.basename(fichier)) versRelais++; } aretes.set(f, l); }
  const etat = new Map(); let rond = '';
  const dfs = (u) => { etat.set(u, 1); for (const v of aretes.get(u) || []) { if (etat.get(v) === 1) { rond = u + ' → ' + v; return; } if (!etat.get(v)) dfs(v); if (rond) return; } etat.set(u, 2); };
  for (const f of mods.keys()) if (!etat.get(f) && !rond) dfs(f);
  dit(!rond && !versRelais, 'les modules ne se lisent pas en rond et n’importent jamais le relais', rond || (versRelais ? versRelais + ' import(s) du relais' : ''));
  // 6. effets et feuilles de style gardés par le relais
  const relaisImporte = new Set(); for (const s of rel.program.body) if (s.type === 'ImportDeclaration') relaisImporte.add(s.source.value);
  const attendus = [];
  const resoudre = (spec) => { const b = path.resolve(path.dirname(fichier), spec); for (const e of ['', '.js', '.jsx', '/index.js']) { try { if (fs.statSync(b + e).isFile()) return b + e; } catch (_) {} } return null; };
  for (const s of orig.program.body) {
    if (s.type !== 'ImportDeclaration') continue; const v = s.source.value;
    if (!s.specifiers.length) { attendus.push(v); continue; }
    if (!v.startsWith('.')) continue;
    const f = resoudre(v); if (!f || deja.has(f)) continue;
    const ex = S.examinerModule(R, f, new Set(), cache, deja);
    if (!ex.pur) attendus.push(v); else for (const c of ex.css) { let x = path.relative(path.dirname(fichier), c).split(path.sep).join('/'); if (!x.startsWith('.')) x = './' + x; attendus.push(x); }
  }
  const manquent2 = (a, ri) => a.filter((v) => !ri.has(v));
  // les déclarations dont l'évaluation fait quelque chose : leur module importé, nu, par le relais
  for (const [nn, st] of avant) if (!S.instrPure(st)) { const l = declaresPar.get(nn) || []; if (l[0]) attendus.push('./' + l[0]); }
  dit((!strict || attendus.length >= 1) && !manquent2(attendus, relaisImporte).length, `ce qui a un effet, les feuilles de style et les évaluations restent importés par le relais (${attendus.length})`, manquent2(attendus, relaisImporte).join(', '));
}

if (process.argv.includes('--prouve')) {
  const remplacer = (a, b) => { if (!SRC.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); return SRC.replace(a, b); };
  const MUTS = [
    ['les imports d’un autre groupe oubliés', remplacer("lignes.push(`import { ${[...noms].join(', ')} } from", "if (false) lignes.push(`import { ${[...noms].join(', ')} } from"), {}],
    ['un import gardé par le relais oublié (effets, feuilles de style)', remplacer('for (const css of ex.css) {', 'for (const css of []) {'), {}],
    ['un `let` accepté', remplacer("if (d.kind !== 'const') return rien(", "if (false) return rien("), {}],
    ['chaque déclaration seule (les cycles coupés)', remplacer('const comps = composantes(decl.length, succ);', 'const comps = decl.map((_, i) => [i]);'), {}],
    ['une déclaration dupliquée dans deux modules', remplacer('for (const i of c) lignes.push(', 'for (const i of (g === 0 ? [...c, ...comps[1]] : c)) lignes.push('), {}],
    ['une évaluation (`const x = creer()`) laissée à plus tard', remplacer('for (const g of [...aEffet].sort((a, b) => a - b)) { relais.push(', 'for (const g of []) { relais.push('), {}],
    ['le greffon pas posé', SRC, { vite: fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8').replace('sectionsDifferees(), piecesEclatees(), react()', 'sectionsDifferees(), react()') }],
  ];
  let rouges = 0;
  for (const [nom, src, o] of MUTS) { let ko; try { ko = juger(src, false, o); } catch (e) { ko = 1; } console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge (' + ko + ')' : 'VERT (le contrôle ne la voit pas)'}`); if (ko) rouges++; }
  const ok = rouges === MUTS.length;
  console.log(ok ? `\n✅ audit-pieces-eclatees --prouve : ${rouges}/${MUTS.length} mutations rouges` : `\n❌ audit-pieces-eclatees --prouve : ${MUTS.length - rouges} mutation(s) restée(s) verte(s)`);
  process.exit(ok ? 0 : 1);
}
const ko = juger(SRC, true);
console.log(ko ? `\n❌ audit-pieces-eclatees : ${ko} rouge(s)` : '\n✅ audit-pieces-eclatees : les pièces éclatées au build restent le même code');
process.exit(ko ? 1 : 0);
