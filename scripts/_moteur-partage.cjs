// (31 déc. 2026, v19-vitesse) LES CALCULS DE `Comptabilite` PARTAGÉS ENTRE LES MOTEURS MONTÉS, posés AU BUILD (greffon `moteurPartage`,
// vite.config.js ; src/moteurPartage.js dit la règle). Le dépôt ne change pas ; `VRM_SANS_PARTAGE=1` livre comme avant (mesure).
//
// Pour chaque `useMemo` / `useMemoParesseux` écrit au premier niveau du composant, l'analyse (Babel) suit tout ce que le calcul lit dans le
// composant, à travers les fonctions du composant qu'il appelle :
//   · PARTAGÉ : chaque lecture est une valeur, comparée à la reprise (les dépendances écrites, plus `lus` : ce qu'il lit et qu'elles taisent) ;
//   · sinon IDENTITÉ seulement (toujours refait) : il lit une `ref`, un poseur d'état, une fonction mémorisée, un `let` de module ; une de ses
//     dépendances n'est pas lue (un « tic » : il lit un état caché) ; il lit une valeur déclarée plus bas ; ou il ne lit rien (sa propre réserve).
'use strict';
const path = require('path');
const R = path.join(__dirname, '..');
const FICHIER = path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), COMPOSANT = 'Comptabilite', MODULE = '../moteurPartage.js';
// Une `ref` qui n'est qu'une réserve, refaite quand ses entrées changent (elle ne porte aucune donnée propre).
const RESERVES = new Set(['finsAchatVues']);
const LIES = new Set(['memoVersion', 'memoRendu', 'useCalculParVersion', 'useCallback', 'useLecteurParesseux']);

function analyser(src) {
  const parser = require(path.join(R, 'node_modules', '@babel', 'parser')), traverse = require(path.join(R, 'node_modules', '@babel', 'traverse')).default;
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  let C = null; traverse(ast, { FunctionDeclaration(p) { if (!C && p.node.id && p.node.id.name === COMPOSANT) C = p; if (C) p.skip(); } });
  if (!C) throw new Error(`_moteur-partage : ${COMPOSANT} introuvable`);
  const B = C.scope.bindings; const poseurs = new Set();
  for (const [n, b] of Object.entries(B)) { const d = b.path.node; if (d.type === 'VariableDeclarator' && d.id.type === 'ArrayPattern') d.id.elements.forEach((e, i) => { if (i > 0 && e && e.type === 'Identifier' && e.name === n) poseurs.add(n); }); }
  const memo = new Map();
  const genre = (n) => { if (!memo.has(n)) memo.set(n, (() => { const b = B[n]; if (b.kind === 'param') return 'val'; const d = b.path.node; if (d.type === 'FunctionDeclaration') return 'fn'; if (d.type !== 'VariableDeclarator' || !d.init) return 'val';
    if (b.constantViolations.length) return 'change'; if (/Function/.test(d.init.type)) return 'fn'; if (/^(String|Numeric|Boolean|Null)Literal$/.test(d.init.type)) return 'const';
    if (d.init.type === 'CallExpression') { const c = d.init.callee, m = c.name || (c.property && c.property.name); if (m === 'useRef') return 'ref'; if (LIES.has(m)) return 'lie'; } return 'val'; })()); return memo.get(n); };
  const lire = (depart) => { const vals = new Set(), refus = new Set(), vus = new Set();
    const aller = (q) => q.traverse({ Identifier: voir, JSXIdentifier: voir });
    const voir = (x) => { if (!x.isReferencedIdentifier()) return; const n = x.node.name, b = x.scope.getBinding(n);
      if (b && b === B[n]) { const g = genre(n); if (g === 'const') return; if (g === 'ref') { if (!RESERVES.has(n)) refus.add('ref ' + n); return; } if (g === 'lie' || g === 'change') { refus.add(g + ' ' + n); return; } if (poseurs.has(n)) { refus.add('poseur ' + n); return; }
        if (g === 'fn') { if (!vus.has(n)) { vus.add(n); aller(b.path.node.type === 'VariableDeclarator' ? b.path.get('init') : b.path); } return; } vals.add(n); }
      else if (b && b.scope.block.type === 'Program' && (b.kind === 'let' || b.kind === 'var')) refus.add('module ' + n); };
    aller(depart); return { vals, refus }; };
  const out = [], noms = {};
  C.traverse({ CallExpression(p) { const h = p.node.callee.name; if ((h !== 'useMemo' && h !== 'useMemoParesseux') || p.getFunctionParent() !== C) return;
    const deps = p.node.arguments[1]; if (!deps || deps.type !== 'ArrayExpression' || (h === 'useMemo' && p.node.arguments.length !== 2)) return;
    const { vals, refus } = lire(p.get('arguments.0')); const D = new Set(); const raisons = [...refus];
    for (const e of deps.elements) { if (!e || e.type === 'SpreadElement') { raisons.push('dépendance illisible'); continue; }
      if (e.type === 'Identifier') { D.add(e.name); if (!vals.has(e.name) && !(B[e.name] && ['fn', 'const'].includes(genre(e.name)))) raisons.push('dépendance pas lue ' + e.name); continue; }
      let base = e; while (base && /Member/.test(base.type)) base = base.object;   // `sales.items` : lu si `sales` l'est
      if (!base || base.type !== 'Identifier' || !vals.has(base.name)) raisons.push('dépendance pas lue ' + src.slice(e.start, e.end).slice(0, 40)); }
    const lus = [...vals].filter((n) => !D.has(n)).sort();
    for (const n of lus) if (B[n].kind !== 'param' && B[n].path.node.start > p.node.start) raisons.push('déclarée plus bas ' + n);
    if (!vals.size) raisons.push('ne lit rien');
    const n0 = (p.node.arguments[2] && p.node.arguments[2].value) || (p.parent.type === 'VariableDeclarator' && p.parent.id.type === 'Identifier' ? p.parent.id.name : 'l');
    noms[n0] = (noms[n0] || 0) + 1; const nom = noms[n0] > 1 ? n0 + '~' + noms[n0] : n0;
    out.push({ nom, hook: h, ligne: p.node.loc.start.line, lus, raisons, debut: p.node.start, finNom: p.node.callee.end, finDeps: deps.end, fin: p.node.end }); } });
  return out;
}
let dernier = null;
function partager(src) {
  if (dernier && dernier.src === src) return dernier.r;
  const L = analyser(src), E = [];
  for (const o of L) { const ok = !o.raisons.length; const lus = o.lus.length ? `[${o.lus.join(', ')}]` : 'null';
    if (o.hook === 'useMemoParesseux') { if (!ok) continue; E.push([o.debut, o.finNom, '__vrmMP'], [o.fin - 1, o.fin - 1, `, ${lus}`]); continue; }
    E.push([o.debut, o.finNom, ok ? '__vrmMM' : '__vrmMI'], [o.finDeps, o.finDeps, `, ${JSON.stringify('m:' + o.nom)}${ok && o.lus.length ? ', ' + lus : ''}`]); }
  E.sort((a, b) => b[0] - a[0]); let code = src; for (const [a, b, t] of E) code = code.slice(0, a) + t + code.slice(b);
  const r = { code: `import { useMemoMoteur as __vrmMM, useMemoIdentite as __vrmMI, useMemoParesseuxMoteur as __vrmMP } from ${JSON.stringify(MODULE)};\n` + code, calculs: L };
  dernier = { src, r }; return r;
}
module.exports = { analyser, partager, FICHIER };
