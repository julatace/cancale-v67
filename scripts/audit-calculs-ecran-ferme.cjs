// ═══════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES CALCULS D'UN ÉCRAN FERMÉ (1er janv., src/siOuvert.js)
//    node scripts/audit-calculs-ecran-ferme.cjs [--mutation=nom] [--prouve]
//  `siOuvert(ouvert, deps)` arrête un `useMemo` tant que son écran est fermé. Ce qui pourrait casser : un écran OUVERT, une publication
//  (Aujourd'hui, Argent, pastilles, recherche, export, widget) qui lirait une valeur pas refaite. Jugé sur CHAQUE usage d'App et Comptabilite :
//   F1  fermé (toutes les valeurs des variables de la condition essayées), le calcul rend une valeur FIXE, qui ne dépend d'aucune donnée : la
//       même qu'avant ce lot. Aucun lecteur, où qu'il soit, ne peut donc voir de différence ; le cas inverse (calcul arrêté alors que
//       l'écran est ouvert) est rouge ;
//   F2  aucun de ces calculs n'écrit ni ne publie (sinon l'arrêter tairait quelqu'un) ;
//   F3  ses dépendances sont écrites en liste (relisible, un nombre fixe) ;
//   F4  la VRAIE fonction jouée avec les règles de React : ouverture, donnée arrivée ouverte, fermeture, donnée arrivée fermée, réouverture,
//       ouvert ⇒ toujours la valeur du moment ; fermé ⇒ aucun recalcul ; nombre de dépendances constant.
// ═══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const parser = require('@babel/parser');
const R = path.join(__dirname, '..');
const FICHIERS = ['src/App.jsx', 'src/ecrans/Comptabilite.jsx'];
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const C = 'src/ecrans/Comptabilite.jsx', O = 'src/siOuvert.js';
const MUTATIONS = {
  'trop-ferme': [C, "siOuvert(curSub === 'achats' && asoOuvert === 'lots', [curSub, asoOuvert, buys.items", "siOuvert(curSub === 'achats' && asoOuvert === 'delai', [curSub, asoOuvert, buys.items"],
  'ecran-trop-etroit': [C, "siOuvert(curSub === 'achats', [curSub, buysBase])", "siOuvert(curSub === 'achats' && asoOuvert === 'lots', [curSub, asoOuvert, buysBase])"],
  'ferme-lit-une-donnee': [C, 'if (!glisserOuvert) return [];', 'if (!glisserOuvert) return liensAchats;'],
  'publie': [C, 'if (!showSourcing) return null;', "if (!showSourcing) return null; save('vrm_x', 1);"],
  'dependances-perdues': [O, '[true, ...deps]', '[true, ...deps.map(() => null)]'],
  'toujours-ferme': [O, '(ouvert ?', '(ouvert && false ?'],
  'toujours-ouvert': [O, '(ouvert ?', '(ouvert || true ?'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const rouge = r.status === 1 && /❌ F\d/.test(r.stdout);
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'} ${(r.stdout.match(/❌ F\d[^\n]*/) || [''])[0].slice(0, 110)}`); if (!rouge) rate++; }
  process.exit(rate ? 1 : 0);
}
const lire = (f) => { let s = fs.readFileSync(path.join(R, f), 'utf8'); const M = MUTATIONS[MUT];
  if (M && M[0] === f) { if (!s.includes(M[1])) { console.log('mutation introuvable'); process.exit(2); } s = s.replace(M[1], () => M[2]); } return s; };
if (MUT && !MUTATIONS[MUT]) { console.log('mutation inconnue'); process.exit(2); }
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };

// Les noms LUS par une expression (une propriété `a.b` compte pour `a`).
const noms = (n, out = new Set()) => { (function m(x, parent, cle) { if (!x || typeof x.type !== 'string') return;
  if (x.type === 'Identifier' && !(parent && ((parent.type === 'MemberExpression' && cle === 'property' && !parent.computed) || (parent.type === 'ObjectProperty' && cle === 'key')))) out.add(x.name);
  for (const k of Object.keys(x)) { if (k === 'loc') continue; const v = x[k]; if (Array.isArray(v)) v.forEach((y) => m(y, x, k)); else if (v && v.type) m(v, x, k); } })(n); return out; };
const vals = (src, n) => { const v = new Set([null, '', 'x']); for (const m of src.matchAll(new RegExp(`\\b${n} ?[!=]== ?'([^']*)'`, 'g'))) v.add(m[1]); return [...v]; };
const GLOBAUX = new Set(['undefined', 'Map', 'Set', 'Array', 'Object']);
const usages = [];
for (const f of FICHIERS) {
  const s = lire(f); const a = parser.parse(s, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }); const src = (n) => s.slice(n.start, n.end);
  let vus = 0;
  (function m(x) { if (!x || typeof x.type !== 'string') return;
    if (x.type === 'CallExpression' && x.callee.name === 'siOuvert') vus++;
    if (x.type === 'CallExpression' && x.callee.name === 'useMemo' && x.arguments[1] && x.arguments[1].type === 'CallExpression' && x.arguments[1].callee.name === 'siOuvert') {
      const d = x.arguments[1], corps = x.arguments[0].body; let test = null, rendu = null;
      if (corps.type === 'ConditionalExpression') { test = corps.test; rendu = corps.consequent; }
      else if (corps.type === 'BlockStatement' && corps.body[0] && corps.body[0].type === 'IfStatement') { test = corps.body[0].test; let c = corps.body[0].consequent; if (c.type === 'BlockStatement') c = c.body.length === 1 ? c.body[0] : {}; rendu = c.type === 'ReturnStatement' ? c.argument : null; }
      usages.push({ f, ligne: x.loc.start.line, porte: d.arguments[0], deps: d.arguments[1], test, rendu, corps, src });
    }
    for (const k of Object.keys(x)) { if (k === 'loc') continue; const v = x[k]; if (Array.isArray(v)) v.forEach(m); else if (v && v.type) m(v); } })(a.program);
  const juges = usages.filter((u) => u.f === f).length;
  dit(vus === juges, `F0 ${f} : ${vus} siOuvert, tous lus par l’audit`, `${juges} lus`);
}
dit(usages.length >= 30, `F0 ${usages.length} calculs jugés`);
// `||` de gauche à droite : le premier terme vrai suffit, les termes suivants (les données) ne sont jamais lus.
const termes = (n) => (n.type === 'LogicalExpression' && n.operator === '||' ? [...termes(n.left), ...termes(n.right)] : [n]);
const bad1 = [], bad2 = [], bad3 = [];
for (const u of usages) {
  const ou = `${u.f.split('/').pop()}:${u.ligne}`;
  if (!u.test || !u.rendu) { bad1.push(ou + ' pas de « fermé ⇒ rien » en première ligne'); continue; }
  const v = [...noms(u.porte)].filter((n) => !GLOBAUX.has(n)), porte = u.src(u.porte);
  const fermes = termes(u.test).filter((t) => [...noms(t)].every((n) => v.includes(n))).map(u.src).join(' || ') || 'false';
  // (a) fermé pour siOuvert ⇒ fermé pour le calcul ; (b) ouvert pour siOuvert ⇒ les vraies dépendances : rien à prouver de plus.
  const cas = v.reduce((l, n) => l.flatMap((c) => vals(porte + fermes, n).map((x) => ({ ...c, [n]: x }))), [{}]);
  for (const c of cas) { const arg = Object.keys(c), val = Object.values(c); let p, q; try { p = new Function(...arg, `return (${porte});`)(...val); q = new Function(...arg, `return !!(${fermes});`)(...val); } catch (e) { bad1.push(ou + ' ' + e.message); break; }
    if (!p && !q) { bad1.push(`${ou} arrêté alors que l’écran est ouvert ${JSON.stringify(c)}`); break; } }
  const lus = [...noms(u.rendu)].filter((n) => !GLOBAUX.has(n)); if (lus.length) bad1.push(`${ou} fermé, il rend ${lus.join(', ')}`);
  const t = u.src(u.corps).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const e = /\b(save|publier\w*|dispatchEvent|setItem|removeItem|ecrire\w*|fetch)\(/.exec(t) || /(?:^|[^.\w])(set[A-Z]\w*)\(/.exec(t); if (e) bad2.push(`${ou} ${e[1]}`);
  if (u.deps.type !== 'ArrayExpression' || !u.deps.elements.length || u.deps.elements.some((x) => !x || x.type === 'SpreadElement')) bad3.push(`${ou} dépendances pas écrites en liste`);
}
dit(!bad1.length, 'F1 fermé, chaque calcul rend la valeur fixe d’avant ; jamais arrêté écran ouvert', bad1.join(' · '));
dit(!bad2.length, 'F2 aucun de ces calculs n’écrit ni ne publie', bad2.join(' · '));
dit(!bad3.length, 'F3 les dépendances sont écrites, en liste', bad3.join(' · '));

// F4 — la vraie fonction, avec la règle de React : on recalcule si UNE dépendance change (Object.is), jamais sinon.
const ctx = {}; vm.createContext(ctx); vm.runInContext(lire(O).replace(/export const/g, 'var'), ctx);
let n = 0, prec = null, val; const tailles = new Set();
const rendre = (ouvert, a, b) => { const d = Array.from(ctx.siOuvert(ouvert, [a, b])); tailles.add(d.length); if (!prec || d.some((x, i) => !Object.is(x, prec[i]))) { n++; val = ouvert ? `${a}+${b}` : null; } prec = d; return val; };
const pas = [[false, 1, 1], [false, 2, 1], [false, 3, 1], [true, 3, 1], [true, 3, 1], [true, 4, 1], [true, 4, null], [false, 4, null], [false, 5, 2], [true, 5, 2], [false, 5, 2], [true, 5, 2], [true, null, null], [false, null, null], [true, null, null]];
const faux = []; let fermesRefaits = 0;
pas.forEach(([o, a, b], i) => { const av = n, v = rendre(o, a, b), att = o ? `${a}+${b}` : null; if (v !== att) faux.push(`pas ${i} : ${v} au lieu de ${att}`); if (!o && i && !pas[i - 1][0] && n !== av) fermesRefaits++; });
dit(!faux.length, 'F4 ouvert, rouvert, donnée arrivée fermé ou ouvert ⇒ toujours la valeur du moment', faux.join(' · '));
dit(fermesRefaits === 0, 'F4 fermé ⇒ aucun recalcul quand une donnée arrive', String(fermesRefaits));
dit(tailles.size === 1, 'F4 le nombre de dépendances ne change jamais', [...tailles].join());
console.log(`\n${ko ? '❌' : '✅'} audit-calculs-ecran-ferme : ${ok} verts, ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
