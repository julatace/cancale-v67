// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES MODULES ÉCLATÉS AU BUILD RESTENT LE MÊME CODE
//         node scripts/audit-pieces-eclatees.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (30 déc., v18-allege) scripts/_pieces-eclatees.cjs éclate au build src/ecrans/PiecesEcrans.jsx et les modules du
// morceau App listés dans FICHIERS en un relais et des modules (vite.config.js `piecesEclatees`). Cet audit EXÉCUTE la
// vraie découpe sur chaque vrai fichier et juge, pour chacun :
//   1. rien n'est refusé, le fichier est éclaté (Comptabilite.jsx : le texte APRÈS la découpe de ses sections, comme au build) ;
//   2. chaque nom exporté l'est par le relais, une fois : depuis le module qui le déclare, ou depuis la source de l'import
//      qu'il ré-exporte ; un `export … from` d'origine reste dans le relais ;
//   3. chaque instruction de tête (déclaration OU instruction) est dans UN module, avec le MÊME texte, et dans un module
//      les instructions gardent l'ordre du fichier ;
//   4. chaque module se lit, et tout nom de tête qu'il lit y est déclaré ou importé (aucun import oublié) ;
//      un `let`/`var` n'est écrit que dans son module (une liaison importée ne s'écrit pas) ; une instruction de tête est
//      dans le module de tout ce qu'elle lit ;
//   5. les modules ne se lisent pas en rond et n'importent jamais le relais ;
//   6. ce qui a un effet à l'évaluation, et les feuilles de style, restent importés par le relais — jugé par
//      scripts/_sections-differees.cjs `examinerModule` sur TOUT le sous-graphe (rien tenu pour déjà évalué) ; chaque
//      module qui s'évalue avec un effet est importé par le relais, dans l'ordre du fichier, et n'en lit aucun placé après ;
//   7. sur des témoins : un `let` écrit par A reste avec A ; deux fonctions qui se lisent restent ensemble ;
//      `const x = creer()` est évalué par le relais ; un import réécrit refuse ;
//   8. vite.config.js pose le greffon après les sections et avant React, et sert les modules ;
//   9. App.jsx éclaté : la part française du démarrage reste servie à la pièce d'App qui importe fr.js ;
//  10. une boucle d'imports n'est admise que pour App.jsx (la raison : scripts/_pieces-eclatees.cjs BOUCLE_ADMISE).
// `--prouve` : chaque mutation (en mémoire) réaffaiblit la règle ; l'audit doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const R = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(__dirname, '_pieces-eclatees.cjs'), 'utf8');
const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
const traverse = require(path.join(R, 'node_modules', '@babel', 'traverse')).default;
const S = require('./_sections-differees.cjs');
const parse = (t) => parser.parse(t, { sourceType: 'module', plugins: ['jsx'] });
const SEUL = process.env.PIECES_SEUL ? process.env.PIECES_SEUL.split(',') : null;   // pour la mise au point : quelques fichiers

function charger(src) {
  const m = new Module(path.join(__dirname, '_pieces-eclatees.cjs'), module);
  m.filename = path.join(__dirname, '_pieces-eclatees.cjs'); m.paths = Module._nodeModulePaths(__dirname);
  m._compile(src, m.filename); return m.exports;
}
const sourceDe = (s) => ((s.type === 'ImportDeclaration' || ((s.type === 'ExportNamedDeclaration' || s.type === 'ExportAllDeclaration') && s.source)) ? s.source.value : null);
// les instructions de tête qui ne sont ni import ni export-liste : { noms, t (texte), s, pos }
function instructions(ast, texte) {
  const out = [];
  for (const s of ast.program.body) {
    if (s.type === 'ImportDeclaration' || s.type === 'ExportAllDeclaration' || (s.type === 'ExportNamedDeclaration' && !s.declaration)) continue;
    if (s.type === 'ExportDefaultDeclaration' && s.declaration.type === 'Identifier') continue;
    let d = s; if (s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration') d = s.declaration;
    const noms = (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id ? [d.id.name] : d.type === 'VariableDeclaration' ? d.declarations.map((x) => x.id.name) : [];
    out.push({ noms, t: texte.slice(d.start, d.end), s: d, pos: s.start });
  }
  return out;
}
const memoEx = new Map();
const effetsRef = (f) => { if (!memoEx.has(f)) memoEx.set(f, S.examinerModule(R, f, new Set(), new Map(), new Set())); return memoEx.get(f); };
const resoudre = (dir, spec) => { const b = path.resolve(dir, spec.split('?')[0]); for (const e of ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx']) { try { if (fs.statSync(b + e).isFile()) return b + e; } catch (_) {} } return null; };

// Ce que le build donne au greffon : Comptabilite.jsx arrive APRÈS la découpe de ses sections (sectionsDifferees le précède).
function texteDuBuild(fichier) {
  const t = fs.readFileSync(fichier, 'utf8');
  if (path.relative(R, fichier).split(path.sep).join('/') !== 'src/ecrans/Comptabilite.jsx') return t;
  const d = S.decouper(R, fichier, t); return d.faites.length ? d.code : t;
}
function jugerFichier(E, fichier, dit, memo) {
  const texte = texteDuBuild(fichier);
  const r = E.eclater(R, fichier, texte, { memo });
  dit(!r.refus.length && r.modules.size >= 2, `éclaté au build (${r.modules.size} modules)`, r.refus.join(' ; '));
  if (r.refus.length) return;
  const dir = path.dirname(fichier);
  const orig = parse(texte);
  const importDe = new Map(); for (const s of orig.program.body) if (s.type === 'ImportDeclaration') for (const sp of s.specifiers) importDe.set(sp.local.name, s.source.value);
  const rel = parse(r.code);
  const mods = new Map([...r.modules].map(([f, c]) => [path.basename(f), { c, ast: (() => { try { return parse(c); } catch (e) { return null; } })() }]));
  const declaresPar = new Map(); const insts = new Map();
  for (const [f, m] of mods) if (m.ast) { const l = instructions(m.ast, m.c); insts.set(f, l); for (const x of l) for (const n of x.noms) declaresPar.set(n, (declaresPar.get(n) || []).concat(f)); }
  // 2. les exports
  const exportes = []; const fromOrig = [];
  for (const s of orig.program.body) {
    if (s.type === 'ExportAllDeclaration' || (s.type === 'ExportNamedDeclaration' && s.source)) { fromOrig.push(texte.slice(s.start, s.end)); continue; }
    if (s.type === 'ExportNamedDeclaration') { if (!s.declaration) for (const sp of s.specifiers) exportes.push([sp.local.name, sp.exported.name]); else if (s.declaration.id) exportes.push([s.declaration.id.name, s.declaration.id.name]); else for (const d of s.declaration.declarations) exportes.push([d.id.name, d.id.name]); }
    if (s.type === 'ExportDefaultDeclaration') exportes.push([s.declaration.id ? s.declaration.id.name : s.declaration.name, 'default']);
  }
  const reexp = new Map();
  for (const s of rel.program.body) {
    if (s.type === 'ExportNamedDeclaration' && s.source) for (const sp of s.specifiers) { const k = sp.exported.name; reexp.set(k, (reexp.get(k) || []).concat([[s.source.value, sp.local.name]])); }
    else if (s.type === 'ExportAllDeclaration' && s.exported) reexp.set(s.exported.name, (reexp.get(s.exported.name) || []).concat([[s.source.value, '*']]));
  }
  const mauvais = exportes.filter(([loc, ex]) => {
    const l = reexp.get(ex); if (!l || l.length !== 1) return true; const [src, nom] = l[0];
    if (declaresPar.has(loc)) return nom !== loc || !(declaresPar.get(loc) || []).includes(path.basename(src));
    return importDe.get(loc) !== src;
  }).map((x) => x[1]);
  const fromPerdus = fromOrig.filter((t) => !r.code.includes(t));
  dit(!mauvais.length && !fromPerdus.length, `chaque nom exporté (${exportes.length}) l'est par le relais, une fois, de son module ou de sa source`, mauvais.slice(0, 5).join(', ') + fromPerdus.slice(0, 2).join(' '));
  // 3. chaque instruction de tête, même texte, un module, dans l'ordre
  const avant = instructions(orig, texte);
  const perdus = avant.filter((x) => { let n = 0; for (const [, l] of insts) for (const y of l) if (y.t === x.t) n++; return n !== 1; });
  let desordre = '';
  for (const [f, l] of insts) { let der = -1; for (const y of l) { const i = avant.findIndex((x) => x.t === y.t); if (i < der) desordre = f; der = i; } }
  const enTrop = [...insts].reduce((a, [, l]) => a + l.length, 0) - avant.length;
  dit(!perdus.length && !desordre && !enTrop, `chaque instruction de tête (${avant.length}) est dans UN module, même texte, dans l'ordre`, perdus.slice(0, 4).map((x) => x.noms[0] || x.t.slice(0, 30)).join(', ') + (desordre ? ' désordre ' + desordre : '') + (enTrop ? ' en trop ' + enTrop : ''));
  // 4. aucun import oublié ; aucune liaison importée écrite
  const tete = new Set(avant.flatMap((x) => x.noms)); for (const k of importDe.keys()) tete.add(k);
  const oublis = []; let illisibles = 0; const ecrits = [];
  for (const [f, m] of mods) {
    if (!m.ast) { illisibles++; continue; }
    traverse(m.ast, {
      ReferencedIdentifier(p) { const n = p.node.name; if (!tete.has(n)) return; if (!p.scope.getBinding(n)) oublis.push(f + ':' + n); },
      Program(p) {
        for (const [n, b] of Object.entries(p.scope.bindings)) if (b.kind === 'module' && b.constantViolations.length) ecrits.push(f + ':' + n);
        // une instruction de tête (sans nom) est dans le module de tout ce qu'elle touche : rien de ce qu'elle lit n'est importé d'une autre pièce
        for (const st of p.get('body')) {
          if (st.isImportDeclaration() || st.isExportNamedDeclaration() || st.isExportDefaultDeclaration() || st.isExportAllDeclaration() || /Declaration$/.test(st.node.type)) continue;
          st.traverse({ ReferencedIdentifier(q) { const b = q.scope.getBinding(q.node.name); if (b && b.kind === 'module' && b.path.parentPath.node.source && /\.piece\d+\./.test(b.path.parentPath.node.source.value)) ecrits.push(f + ':instruction lit ' + q.node.name + ' d’une autre pièce'); } });
        }
      },
    });
  }
  dit(!illisibles && !oublis.length && !ecrits.length, 'chaque module se lit, tout nom de tête lu y est déclaré ou importé, aucune liaison importée écrite', (illisibles ? illisibles + ' illisible(s) ; ' : '') + oublis.slice(0, 5).join(', ') + ecrits.slice(0, 3).join(', '));
  // 5. pas en rond, jamais le relais
  const aretes = new Map(); let versRelais = 0;
  for (const [f, m] of mods) { if (!m.ast) continue; const l = []; for (const s of m.ast.program.body) { const v = sourceDe(s); if (v && v.startsWith('./')) { const b = path.basename(v); if (mods.has(b)) l.push(b); else if (b === path.basename(fichier)) versRelais++; } } aretes.set(f, l); }
  const etat = new Map(); let rond = '';
  const dfs = (u) => { etat.set(u, 1); for (const v of aretes.get(u) || []) { if (etat.get(v) === 1) { rond = u + ' → ' + v; return; } if (!etat.get(v)) dfs(v); if (rond) return; } etat.set(u, 2); };
  for (const f of mods.keys()) if (!etat.get(f) && !rond) dfs(f);
  dit(!rond && !versRelais, 'les modules ne se lisent pas en rond et n’importent jamais le relais', rond || (versRelais ? versRelais + ' import(s) du relais' : ''));
  // 6. effets, feuilles de style, évaluations
  const relaisImporte = []; for (const s of rel.program.body) if (s.type === 'ImportDeclaration') relaisImporte.push(s.source.value);
  const attendus = [];
  for (const s of orig.program.body) {
    if (s.type !== 'ImportDeclaration') continue; const v = s.source.value;
    if (!s.specifiers.length) { attendus.push(v); continue; }
    if (!v.startsWith('.')) { if (!/^react(-dom)?(\/|$)/.test(v)) attendus.push(v); continue; }
    const f = resoudre(dir, v); if (!f) { attendus.push(v); continue; }
    const ex = effetsRef(f);
    if (!ex.pur) attendus.push(v); else for (const c of ex.css) { let x = path.relative(dir, c).split(path.sep).join('/'); if (!x.startsWith('.')) x = './' + x; attendus.push(x); }
  }
  // les modules qui s'évaluent avec un effet : dans l'ordre du fichier, sans lire un module à effet placé après eux
  const premierDe = new Map(); for (const [f, l] of insts) premierDe.set(f, Math.min(...l.map((y) => avant.findIndex((x) => x.t === y.t))));
  const aEffet = [...insts].filter(([, l]) => l.some((y) => !y.noms.length || !S.instrPure(y.s))).map(([f]) => f);
  for (const f of aEffet) attendus.push('./' + f);
  const manquent = attendus.filter((v) => !relaisImporte.includes(v));
  const ordreRelais = relaisImporte.filter((v) => aEffet.includes(path.basename(v))).map((v) => premierDe.get(path.basename(v)));
  const ordreOk = ordreRelais.every((x, i) => !i || ordreRelais[i - 1] < x);
  const atteint = (f) => { const vus = new Set(), pile = [f]; while (pile.length) for (const v of aretes.get(pile.pop()) || []) if (!vus.has(v)) { vus.add(v); pile.push(v); } return vus; };
  const avance = aEffet.filter((f) => [...atteint(f)].some((g) => aEffet.includes(g) && premierDe.get(g) > premierDe.get(f)));
  dit(!manquent.length && ordreOk && !avance.length, `effets, feuilles de style et évaluations (${attendus.length}) importés par le relais, dans l'ordre du fichier`, manquent.slice(0, 5).join(', ') + (ordreOk ? '' : ' ordre ' + ordreRelais.join(',')) + (avance.length ? ' avancé : ' + avance.join(',') : ''));
}

function juger(src, dire, opts = {}) {
  const E = charger(src);
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  const memo = new Map();
  const rouges = []; let n = 0;
  const liste = SEUL || E.FICHIERS;
  for (const rel of liste) {
    let ici = 0;
    jugerFichier(E, path.join(R, rel), (c, m, x) => { if (!c) { ici++; rouges.push(rel + ' : ' + m + (x ? ' — ' + x : '')); } }, memo);
    if (!ici) n++;
  }
  dit(!rouges.length && n === liste.length && liste.length >= 1 && E.FICHIERS.includes('src/ecrans/PiecesEcrans.jsx'),
    `chaque fichier éclaté (${liste.length}) : rien de refusé ; exports, instructions (même texte, dans l'ordre), imports, pas de rond ; effets gardés dans l'ordre`, rouges.slice(0, 6).join(' ¦ '));
  if (dire && rouges.length > 6) console.log('     … ' + (rouges.length - 6) + ' autre(s)');
  const fichier = path.join(R, E.FICHIERS[0]);
  // 7. les témoins
  const temoin = (t) => E.eclater(R, fichier, t, { memo });
  const tLet = temoin("import React from 'react';\nlet n = 0;\nexport function A() { n++; return n; }\nfunction B() { return n; }\nfunction C() { return 2; }\nexport { B, C };\n");
  const tRond = temoin("import React from 'react';\nfunction A(x) { return x ? B(x - 1) : 0; }\nfunction B(x) { return A(x); }\nfunction C() { return 1; }\nexport { A, C };\n");
  const tEffet = temoin("import { creer } from '../i18n/index.js';\nconst X = creer();\nfunction A() { return X; }\nfunction C() { return 1; }\nexport { A, C };\n");
  const tImport = temoin("import { x } from '../coque.js';\nexport function A() { x = 1; }\nexport function C() { return 1; }\n");
  const letOk = !tLet.refus.length && tLet.groupes.some((g) => g.includes('n') && g.includes('A')) && tLet.groupes.some((g) => g.length === 1 && g[0] === 'C');
  const ensemble = tRond.groupes.some((g) => g.includes('A') && g.includes('B')) && tRond.groupes.some((g) => g.length === 1 && g[0] === 'C');
  const evalue = tEffet.aEffet && tEffet.aEffet.length === 1 && tEffet.code.includes(`import ${JSON.stringify('./' + tEffet.aEffet[0])};`);
  dit(letOk && ensemble && evalue && tImport.refus.length > 0, 'témoins : un `let` reste avec qui l’écrit ; deux fonctions qui se lisent restent ensemble ; `const x = creer()` évalué par le relais ; import réécrit refusé',
    `let : ${letOk ? 'avec A' : JSON.stringify(tLet.groupes) + tLet.refus} ; A↔B : ${ensemble ? 'ensemble' : JSON.stringify(tRond.groupes)} ; creer() : ${evalue ? 'par le relais' : 'PLUS TARD'} ; import réécrit : ${tImport.refus.length ? 'refusé' : 'ACCEPTÉ'}`);
  // 8. le branchement
  const vite = opts.vite != null ? opts.vite : fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8');
  dit(/sectionsDifferees\(\), piecesEclatees\(\), react\(\)/.test(vite) && /exiger\('\.\/scripts\/_pieces-eclatees\.cjs'\)\.eclater\(RACINE, f, code, \{ memo: etat\.memo \}\)/.test(vite) && /load\(id\) \{ const b = id\.split\('\?'\)\[0\]; return modules\.has\(b\) \? modules\.get\(b\) : null; \}/.test(vite),
    'vite.config.js pose le greffon (après les sections, avant React) et sert les modules');
  // 9. App.jsx éclaté : le français de démarrage (fr.js ⇒ la part du démarrage) reste servi à la pièce d'App qui l'importe
  dit(!E.FICHIERS.includes('src/App.jsx') || (/const estApp = \(f\) => f === APP \|\| \(f\.startsWith\(APP\.replace\(\/\\\.jsx\$\/, '\.piece'\)\) && \/\\\.piece\\d\+\\\.jsx\$\/\.test\(f\)\);/.test(vite) && /!estApp\(resoudreChemin\(importer\.split\('\?'\)\[0\]\)\)\) return null;/.test(vite)),
    'App.jsx éclaté : le français du démarrage reste servi à la pièce d’App qui importe fr.js (francaisDiffere `estApp`)');
  // 10. une boucle d'imports n'est admise que pour App.jsx (raison écrite dans scripts/_pieces-eclatees.cjs)
  const tBoucle = E.BOUCLE_ADMISE ? E.BOUCLE_ADMISE.filter((f) => f !== 'src/App.jsx') : ['?'];
  dit(!tBoucle.length, 'une boucle d’imports n’est admise que pour App.jsx', tBoucle.join(', '));
  return ko;
}

if (process.argv.includes('--prouve')) {
  const remplacer = (a, b) => { if (!SRC.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); return SRC.replace(a, b); };
  const MUTS = [
    ['les imports d’un autre groupe oubliés', remplacer("for (const [h, noms] of [...deps].sort((a, b) => a[0] - b[0])) lignes.push(", "for (const [h, noms] of []) lignes.push("), {}],
    ['un import à effet tenu pour pur', remplacer("    if (!ex.pur) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); continue; }", "    if (false) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); continue; }"), {}],
    ['les feuilles de style d’un import pur oubliées', remplacer("for (const css of ex.css) { let r =", "for (const css of []) { let r ="), {}],
    ['un `let` laissé loin de qui l’écrit', remplacer("for (const v of b.constantViolations) { const j = indexDe.get(instr(v)); if (j == null) return rien('écriture de ' + nom + ' hors d’une instruction de tête'); ensemble(i, j); }", "for (const v of []) { ensemble(i, v); }"), {}],
    ['chaque déclaration seule (les cycles coupés)', remplacer('    comps = composantes(decl.length, succ);', '    comps = decl.map((_, i) => [i]);'), {}],
    ['une déclaration dupliquée dans deux modules', remplacer('for (const i of c) lignes.push(', 'for (const i of (g === 0 && comps[1] ? [...c, ...comps[1]] : c)) lignes.push('), {}],
    ['une évaluation (`const x = creer()`) laissée à plus tard', remplacer("for (const g of [...aEffet].sort((a, b) => premier(a) - premier(b))) { relais.push(", "for (const g of []) { relais.push("), {}],
    ['les évaluations dans l’ordre inverse du fichier', remplacer("for (const g of [...aEffet].sort((a, b) => premier(a) - premier(b))) { relais.push(", "for (const g of [...aEffet].sort((a, b) => premier(b) - premier(a))) { relais.push("), {}],
    ['une instruction de tête laissée seule', remplacer("if (j !== i) { succ[i].add(j); if (decl[i].instr) ensemble(i, j); }", "if (j !== i) { succ[i].add(j); }"), {}],
    ['un import réécrit accepté', remplacer("if (ecritImport.length) return rien(", "if (false) return rien("), {}],
    ['un export ré-exporté d’un import oublié', remplacer("  for (const [loc, ex] of exportesImport) {\n", "  for (const [loc, ex] of []) {\n"), {}],
    ['le français du démarrage refusé aux pièces d’App', SRC, { vite: fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8').replace("!estApp(resoudreChemin(importer.split('?')[0]))) return null;", "resoudreChemin(importer.split('?')[0]) !== APP) return null;") }],
    ['une boucle admise pour un autre fichier', remplacer("const BOUCLE_ADMISE = ['src/App.jsx'];", "const BOUCLE_ADMISE = ['src/App.jsx', 'src/RepubProgramme.jsx'];"), {}],
    ['le greffon pas posé', SRC, { vite: fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8').replace('sectionsDifferees(), piecesEclatees(), react()', 'sectionsDifferees(), react()') }],
  ];
  let rouges = 0;
  for (const [nom, src, o] of MUTS) { let ko; try { ko = juger(src, false, o); } catch (e) { ko = 1; } console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge (' + ko + ')' : 'VERT (le contrôle ne la voit pas)'}`); if (ko) rouges++; }
  const ok = rouges === MUTS.length;
  console.log(ok ? `\n✅ audit-pieces-eclatees --prouve : ${rouges}/${MUTS.length} mutations rouges` : `\n❌ audit-pieces-eclatees --prouve : ${MUTS.length - rouges} mutation(s) restée(s) verte(s)`);
  process.exit(ok ? 0 : 1);
}
const ko = juger(SRC, true);
console.log(ko ? `\n❌ audit-pieces-eclatees : ${ko} rouge(s)` : '\n✅ audit-pieces-eclatees : les modules éclatés au build restent le même code');
process.exit(ko ? 1 : 0);
