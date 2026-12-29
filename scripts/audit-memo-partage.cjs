// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT « UN CALCUL GARDÉ ENTRE DEUX VISITES » (28 déc., lot fluidite — Julien : « l'app fluide »).
//    node scripts/audit-memo-partage.cjs             ⇒ les règles, sur le vrai src/memoPartage.js (EXÉCUTÉ)
//    node scripts/audit-memo-partage.cjs --mutations ⇒ chaque règle réaffaiblie dans une copie : l'audit doit y être ROUGE
//  Il juge :
//   M. `memoPartage` rend le calcul d'avant SEULEMENT si ses entrées sont les mêmes, si aucune clé du stockage qu'il a lue
//      n'a été écrite, si la mémoire de module n'a pas bougé ; sinon il le refait. Un calcul repris dans un calcul suivi
//      transmet ses clés lues (le calcul englobant se refait quand elles changent).
//   C. `stableParContenu` : la valeur d'avant pour un contenu EXACTEMENT égal ; `undefined`/absent, `NaN`/`null`, `-0`/`0`,
//      l'ordre d'un Set, une Date ou un Set d'objets ne sont jamais confondus (valeur neuve) ; `null`/`undefined` passent tels quels.
//   L. `stableListe` : la liste d'avant si chaque élément a les mêmes clés et les mêmes valeurs ; le moindre écart ⇒ la neuve.
//   B. Branchements : Messages (FilsTous) regroupe ses fils par `useMemoPartage` avec la signature des conversations dans ses
//      entrées ; Messages et Stock sont des écrans gardés.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

// Un stockage d'appareil simulé AVANT le module (src/versionDonnees.js pose sa surveillance sur Storage.prototype).
function poserFenetre() {
  class Storage { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
  const w = { Storage, addEventListener() {} };
  w.localStorage = new Storage();
  global.window = w;
  return w;
}

async function juger(dossier, muet) {
  const w = poserFenetre();
  // Le MÊME module que celui que src/memoPartage.js importe (une seule surveillance du stockage) ; un dossier par passage.
  const v = await import(pathToFileURL(path.join(dossier, 'versionDonnees.js')).href);
  const m = await import(pathToFileURL(path.join(dossier, 'memoPartage.js')).href);
  let ok = 0, ko = 0; const KO = [];
  const dit = (bon, quoi) => { if (bon) ok++; else { ko++; KO.push(quoi); } if (!muet) console.log((bon ? '  ✅ ' : '  ❌ ') + quoi); };
  const LS = w.localStorage;

  // ── M ──
  let n = 0; const a = { x: 1 }, b = { x: 1 };
  const f = () => { n++; LS.getItem('k1'); return { n }; };
  const r1 = m.memoPartage('t', [a, 'z'], f), r2 = m.memoPartage('t', [a, 'z'], f);
  dit(n === 1 && r1 === r2, 'M1 mêmes entrées ⇒ le calcul d\'avant, même identité, pas refait');
  m.memoPartage('t', [b, 'z'], f);
  dit(n === 2, 'M2 une entrée d\'une autre identité (même contenu) ⇒ refait (le contrat d\'un useMemo)');
  m.memoPartage('t', [a, 'z', 3], f);
  dit(n === 3, 'M3 une entrée de plus ⇒ refait');
  n = 0; m.oublierMemoPartage();
  m.memoPartage('s', [a], f); LS.setItem('k1', 'v'); m.memoPartage('s', [a], f);
  dit(n === 2, 'M4 une clé du stockage lue par le calcul, écrite depuis ⇒ refait');
  m.memoPartage('s', [a], f); LS.setItem('autre', 'v'); m.memoPartage('s', [a], f);
  dit(n === 2, 'M5 une clé qu\'il ne lit pas, écrite ⇒ pas refait');
  v.toucherMemoire(); m.memoPartage('s', [a], f);
  dit(n === 3, 'M6 la mémoire de module a bougé ⇒ refait');
  m.memoPartage('s', [a], f); LS.clear(); m.memoPartage('s', [a], f);
  dit(n === 4, 'M7 stockage vidé ⇒ refait');
  // Un calcul repris DANS un calcul suivi : ses clés lues comptent pour l'englobant.
  m.memoPartage('in', [a], () => LS.getItem('k2'));          // fait une fois
  const { lu } = v.suivreStockage(() => m.memoPartage('in', [a], () => LS.getItem('k2')));   // repris
  LS.setItem('k2', 'neuf');
  dit(!v.stockageInchange(lu), 'M8 un calcul repris transmet ses clés lues au calcul qui l\'englobe');
  // Plusieurs instances aux entrées différentes : chacune garde la sienne.
  n = 0; m.oublierMemoPartage(); const c = {};
  const x1 = m.memoPartage('p', [a], f), x2 = m.memoPartage('p', [c], f), x3 = m.memoPartage('p', [a], f);
  dit(n === 2 && x1 === x3 && x1 !== x2, 'M9 deux instances aux entrées différentes : chacune retrouve la sienne');

  // ── C ──
  const S = (nom, val) => m.stableParContenu(nom, val);
  const o1 = { a: 1, l: [1, 2], s: new Set(['x', 'y']), mp: new Map([['k', { z: 1 }]]) };
  S('c1', o1);
  const o2 = { a: 1, l: [1, 2], s: new Set(['x', 'y']), mp: new Map([['k', { z: 1 }]]) };
  dit(S('c1', o2) === o1, 'C1 même contenu exact (Set, Map comprises) ⇒ la valeur d\'avant');
  const neuve = (nom, x, y) => { S(nom, x); return S(nom, y) === y; };
  dit(neuve('c2', { a: undefined }, {}), 'C2 `undefined` ≠ clé absente');
  dit(neuve('c3', [NaN], [null]), 'C3 NaN ≠ null');
  dit(neuve('c4', { v: -0 }, { v: 0 }), 'C4 -0 ≠ 0');
  dit(neuve('c5', { s: new Set(['a', 'b']) }, { s: new Set(['b', 'a']) }), 'C5 un Set dans un autre ordre ⇒ valeur neuve');
  dit(neuve('c6', { d: new Date(0) }, { d: new Date(0) }), 'C6 une Date ⇒ jamais comparée (valeur neuve)');
  dit(neuve('c7', { s: new Set([{ a: 1 }]) }, { s: new Set([{ a: 1 }]) }), 'C7 un Set d\'objets ⇒ jamais comparé (valeur neuve)');
  dit(neuve('c8', { a: 1, b: 2 }, { a: 1, b: 3 }), 'C8 une valeur différente ⇒ valeur neuve');
  dit(neuve('c9', { t: '\u0000vrm:u' }, { t: undefined }), 'C9 un texte qui imite une marque ≠ undefined');
  dit(neuve('c10', { mp: new Map([['k', 1]]) }, { mp: {} }) && neuve('c10b', { mp: new Map([['k', 1]]) }, { mp: { k: 1 } }), 'C10 une Map ≠ un objet (vide ou aux mêmes clés)');
  dit(S('c11', null) === null && S('c11', undefined) === undefined, 'C11 null et undefined passent tels quels (trois états)');
  { const p = { a: 1, at: 5 }; m.stableParContenu('c12', p, { sauf: ['at'] }); const q = { a: 1, at: 9 };
    dit(m.stableParContenu('c12', q, { sauf: ['at'] }) === p && m.stableParContenu('c12', { a: 2, at: 9 }, { sauf: ['at'] }).a === 2, 'C12 `sauf` : seule la clé nommée est ignorée'); }
  { const p = { a: 1 }, q = { a: 2 }; S('c13', p); S('c13', q);
    dit(S('c13', { a: 1 }) === p && S('c13', { a: 2 }) === q, 'C13 deux écrans montés à la fois (deux contenus) : chacun retrouve le sien'); }

  // ── L ──
  const c0 = { id: 1 };
  const l1 = [{ c: c0, paire: { n: 'B12' }, compte: 'x' }];
  m.stableListe('l', l1);
  dit(m.stableListe('l', [{ c: c0, paire: { n: 'B12' }, compte: 'x' }]) === l1, 'L1 mêmes éléments (même conversation, paire au même contenu) ⇒ la liste d\'avant');
  const l2 = [{ c: c0, paire: { n: 'B13' }, compte: 'x' }];
  dit(m.stableListe('l', l2) === l2, 'L2 une paire différente ⇒ la liste neuve');
  const l4 = [{ c: c0, paire: { n: 'B13' }, compte: 'x', attend: true }];
  dit(m.stableListe('l', l4) === l4, 'L3 une clé de plus ⇒ la liste neuve');
  const l5 = [...l4, { c: c0 }];
  dit(m.stableListe('l', l5) === l5, 'L4 un élément de plus ⇒ la liste neuve');
  const l6 = [{ c: c0, paire: { n: 'B13' }, compte: 'y', attend: true }, { c: c0 }];
  dit(m.stableListe('l', l6) === l6, 'L5 un texte différent ⇒ la liste neuve');
  const l6b = [l6[0]];
  dit(m.stableListe('l', l6b) === l6b, 'L5b un élément de moins ⇒ la liste neuve');
  const l7 = [{ c: c0, paire: { n: 'B13' }, compte: 'y', attend: true }, { c: c0, d: new Date(0) }];
  m.stableListe('l', l7);
  const l8 = [{ c: c0, paire: { n: 'B13' }, compte: 'y', attend: true }, { c: c0, d: new Date(0) }];
  dit(m.stableListe('l', l8) === l8, 'L6 une valeur qui n\'est pas simple (Date neuve) ⇒ la liste neuve');
  return { ok, ko, KO };
}

function branchements(dit) {
  const fils = fs.readFileSync(path.join(RACINE, 'src/ecrans/FilsTous.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const g = /useMemoPartage\(gardeFils\('groupes'\),[\s\S]*?\},\s*\[([^\]]*)\]\);/.exec(fils);
  dit(!!g && /sigVinted/.test(g[1]) && /vintedGarde/.test(g[1]) && /autres/.test(g[1]) && /ebayTous/.test(g[1]) && /relies/.test(g[1]), 'B1 Messages : le regroupement des fils est gardé, avec la signature des conversations et toutes ses entrées');
  dit(/const gardeFils = \(nom\) => 'fils:' \+ nom \+ ':' \+ String\(\(AUTH\.user && AUTH\.user\.id\) \|\| ''\)/.test(fils), 'B2 Messages : un calcul gardé PAR vendeur (son identité dans le nom)');
  const eg = fs.readFileSync(path.join(RACINE, 'src/ecransGardes.jsx'), 'utf8');
  const l = /export const ECRANS_GARDABLES = \[([^\]]*)\]/.exec(eg); const mx = /export const MAX_GARDES = (\d+)/.exec(eg);
  const L = l ? l[1].split(',').map((s) => s.trim().replace(/'/g, '')) : [];
  dit(L.includes('messages') && L.includes('garage') && mx && +mx[1] >= L.length, 'B3 Messages et Stock sont des écrans gardés, une place pour chaque écran gardable');
}

const MUTATIONS = [
  ['memes toujours vrai', 'memoPartage.js', 'memes(g.deps, deps) && stockageInchange', 'true && stockageInchange'],
  ['stockage ignoré', 'memoPartage.js', '&& stockageInchange(g.lu)) {', ') {'],
  ['mémoire ignorée', 'memoPartage.js', 'g.mem === versionMemoire() && ', ''],
  ['clés non transmises', 'memoPartage.js', '      noterCles(g.lu);\n', ''],
  ['une seule place', 'memoPartage.js', 'const PLACES = 4;', 'const PLACES = 1;'],
  ['undefined confondu', 'memoPartage.js', "if (brut === undefined) return MARQUE + 'u';", ''],
  ['NaN, -0 confondus', 'memoPartage.js', "if (typeof brut === 'number') return Number.isFinite(brut) && !Object.is(brut, -0) ? brut : MARQUE + String(Object.is(brut, -0) ? '-0' : brut);", ''],
  ['marque imitée', 'memoPartage.js', "return brut.startsWith(MARQUE) ? MARQUE + 's' + brut : brut;", 'return brut;'],
  ['Set trié', 'memoPartage.js', 'const l = [...brut]; if', 'const l = [...brut].sort(); if'],
  ['Date acceptée', 'memoPartage.js', "if (p !== Object.prototype && p !== null) throw new Error('pas simple');", ''],
  ['Set d\'objets accepté', 'memoPartage.js', "const l = [...brut]; if (!l.every(simple)) throw new Error('pas simple');", 'const l = [...brut];'],
  ['Map = objet', 'memoPartage.js', "return { [MARQUE + 'Map']: l }; }", 'return Object.fromEntries(l); }'],
  ['sauf ignore tout', 'memoPartage.js', '.filter(([c]) => !sauf.includes(c))', '.filter(() => false)'],
  ['une seule place par contenu', 'memoPartage.js', '...l].slice(0, PLACES));   // plusieurs écrans', '].slice(0, PLACES));   // plusieurs écrans'],
  ['liste : longueur ignorée', 'memoPartage.js', 'a.length === l.length && ', ''],
  ['liste : clés ignorées', 'memoPartage.js', 'if (kx.length !== ky.length) return false;', ''],
  ['liste : valeurs ignorées', 'memoPartage.js', ' || !egalValeur(x[kx[i]], y[kx[i]])', ''],
  ['noterCles muet', 'versionDonnees.js', 'for (const [k] of lu.cles) notees.add(k);', ''],
];

(async () => {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, fichier, de, vers] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'memo-partage-'));
      for (const f of ['memoPartage.js', 'versionDonnees.js']) {
        let s = fs.readFileSync(path.join(RACINE, 'src', f), 'utf8');
        if (f === fichier) { if (!s.includes(de)) { console.log('  ⚠️  mutation « ' + nom + ' » : texte introuvable'); process.exitCode = 1; } s = s.split(de).join(vers); }
        fs.writeFileSync(path.join(d, f), s);
      }
      fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
      const r = await juger(d, true);
      fs.rmSync(d, { recursive: true, force: true });
      console.log((r.ko ? '  ✅ rouge ' : '  ❌ VERTE ') + '« ' + nom + ' »' + (r.ko ? ' — ' + r.KO[0] : ''));
      if (r.ko) rouges++; else process.exitCode = 1;
    }
    console.log(`\naudit-memo-partage --mutations : ${rouges}/${MUTATIONS.length} mutation(s) rouges`);
    return;
  }
  const r = await juger(path.join(RACINE, 'src'), false);
  let ok = r.ok, ko = r.ko;
  branchements((bon, quoi) => { if (bon) ok++; else ko++; console.log((bon ? '  ✅ ' : '  ❌ ') + quoi); });
  console.log(`\naudit-memo-partage : ${ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exitCode = 1;
})();
