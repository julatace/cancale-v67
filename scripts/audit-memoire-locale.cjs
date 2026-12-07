// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE STOCKAGE DE L'APPAREIL LU UNE FOIS, EN MÉMOIRE (30 nov., lot S5 ; src/memoireLocale.js).
//
//    node scripts/audit-memoire-locale.cjs            · --prouve : chaque mutation de la règle DOIT rendre l'audit rouge
//
//  Le VRAI module est EXÉCUTÉ (vm) sur un faux `Storage` qui compte ses lectures :
//    M1  une clé lue deux fois ne va qu'une fois au stockage, le texte parsé une fois ;
//    M2  `setItem` / `removeItem` / `clear` sur CE stockage ⇒ la lecture suivante rend la nouvelle valeur ;
//    M3  l'évènement `storage` d'un autre onglet ⇒ oubliée (clé `null` ⇒ tout oublié) ; un autre stockage
//        (sessionStorage) n'oublie rien ;
//    M4  une copie de surface : modifier ce qu'on a lu ne change pas la lecture suivante ;
//    M5  une lecture qui ÉCHOUE n'est pas gardée (la suivante retente) ; un JSON abîmé lève à chaque appel ;
//    M6  un stockage qui n'est pas un `Storage` (mode exemple) n'est jamais gardé en mémoire ; un stockage remplacé
//        vide la mémoire ;
//    M7  `load()` et `readSession()` d'App.jsx lisent par la mémoire ; le module est le PREMIER import d'App.jsx ;
//    M9  le suivi des clés lues (src/versionDonnees.js, `suivreStockage`) voit chaque lecture, même servie par la mémoire ;
//    M8  aucun appelant de `load()` ne modifie un niveau PROFOND de ce qu'il a lu (`x[a].b = …`, `delete x[a].b`,
//        `x[a].push(…)`) : la copie de surface ne le couvrirait pas (le banc `lectures-locales` GELER=1 le vérifie
//        aussi à l'exécution).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(RACINE, 'src', 'memoireLocale.js'), 'utf8');
const VERSION = fs.readFileSync(path.join(RACINE, 'src', 'versionDonnees.js'), 'utf8');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

function monter(source, avecVersion) {
  class Storage {
    constructor() { this._m = new Map(); this.lectures = 0; this.panne = false; }
    getItem(k) { this.lectures++; if (this.panne) throw new Error('refusé'); return this._m.has(k) ? this._m.get(k) : null; }
    setItem(k, v) { this._m.set(String(k), String(v)); }
    removeItem(k) { this._m.delete(String(k)); }
    clear() { this._m.clear(); }
  }
  const ls = new Storage(), ss = new Storage();
  const ecouteurs = [];
  const win = { _ls: ls, sessionStorage: ss, Storage, addEventListener: (t, f) => { if (t === 'storage') ecouteurs.push(f); } };
  Object.defineProperty(win, 'localStorage', { get: () => win._ls, configurable: true });
  const ctx = { window: win, Storage, globalThis: null, JSON, Map, Object, Array, String, Error, console };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const code = '{' + source.replace(/^export const (\w+)/gm, 'const $1') + '\n;this.M = { lireBrut, lireValeur, statsMemoireLocale };}';
  // `avecVersion` : le suivi des clés lues (src/versionDonnees.js) posé APRÈS (« apres », l'ordre de src/main.jsx) ou AVANT.
  const vcode = avecVersion ? '{' + VERSION.replace(/^export (const|function|let) /gm, '$1 ') + '\n;this.V = { suivreStockage, stockageInchange };}' : '';
  if (avecVersion === 'avant') vm.runInContext(vcode, ctx);
  vm.runInContext(code, ctx);
  if (avecVersion === 'apres') vm.runInContext(vcode, ctx);
  return { M: ctx.M, V: ctx.V, ls, ss, win, Storage, storage: (e) => ecouteurs.forEach((f) => f(e)) };
}

function controles(source, taire) {
  const out = [];
  const v_ = (c, m, d) => out.push({ c, m, d });
  try {
    // M1
    let t = monter(source);
    t.ls.setItem('a', JSON.stringify({ x: 1, l: [1, 2] }));
    const l0 = t.ls.lectures;
    t.M.lireValeur('a'); t.M.lireValeur('a'); t.M.lireBrut('a');
    v_(t.ls.lectures - l0 === 1 && t.M.statsMemoireLocale().parse === 1, 'M1 : une clé relue va UNE fois au stockage, parsée une fois', `${t.ls.lectures - l0} lecture(s), ${t.M.statsMemoireLocale().parse} parse(s)`);
    t.M.lireBrut('absente'); const l1 = t.ls.lectures; t.M.lireBrut('absente');
    v_(t.ls.lectures === l1, 'M1 : une clé ABSENTE est gardée aussi (null)', '');
    // Les lectures DIRECTES (`localStorage.getItem`) servies par la même mémoire ; sessionStorage, jamais.
    t.ls.setItem('d', '"direct"'); t.ls.getItem('d'); const l2 = t.ls.lectures; const dd = t.ls.getItem('d');
    t.ss.setItem('d', 's'); const s0 = t.ss.lectures; t.ss.getItem('d'); t.ss.getItem('d');
    v_(dd === '"direct"' && t.ls.lectures === l2 && t.ss.lectures === s0 + 2, 'M1 : localStorage.getItem direct servi par la mémoire (sessionStorage va au stockage)', `${t.ls.lectures - l2} / ${t.ss.lectures - s0}`);
    // M2
    t.ls.setItem('a', JSON.stringify({ x: 2 }));
    v_(JSON.stringify(t.M.lireValeur('a')) === '{"x":2}', 'M2 : setItem puis lecture ⇒ la nouvelle valeur', JSON.stringify(t.M.lireValeur('a')));
    t.M.lireValeur('a'); const p0 = t.M.statsMemoireLocale().parse; t.ls.setItem('a', JSON.stringify({ x: 2 }));
    v_(JSON.stringify(t.M.lireValeur('a')) === '{"x":2}' && t.M.statsMemoireLocale().parse === p0, 'M2 : le MÊME texte réécrit garde la valeur parsée (rien à relire)', `${t.M.statsMemoireLocale().parse - p0} parse(s)`);
    t.ls.removeItem('a');
    v_(t.M.lireValeur('a') === undefined && t.M.lireBrut('a') === null, 'M2 : removeItem puis lecture ⇒ absente', String(t.M.lireBrut('a')));
    t.ls.setItem('b', '"un"'); t.M.lireValeur('b'); t.ls.clear();
    v_(t.M.lireBrut('b') === null, 'M2 : clear puis lecture ⇒ absente', String(t.M.lireBrut('b')));
    // M3
    t.ls.setItem('c', '"un"'); t.M.lireValeur('c');
    t.ls._m.set('c', '"deux"');   // l'autre onglet écrit (sans l'enveloppe de CETTE page)
    v_(t.M.lireValeur('c') === 'un', 'M3 (témoin) : écrite ailleurs sans évènement, la mémoire garde l\'ancienne', '');
    t.storage({ key: 'c', storageArea: t.ls });
    v_(t.M.lireValeur('c') === 'deux', 'M3 : évènement storage de l\'autre onglet ⇒ la nouvelle valeur', JSON.stringify(t.M.lireValeur('c')));
    t.ls._m.set('c', '"trois"'); t.storage({ key: 'c', storageArea: t.ss });
    v_(t.M.lireValeur('c') === 'deux', 'M3 : un évènement d\'un AUTRE stockage (sessionStorage) n\'oublie rien', '');
    t.storage({ key: null, storageArea: t.ls });
    v_(t.M.lireValeur('c') === 'trois', 'M3 : évènement storage clé null (tout vidé) ⇒ tout oublié', JSON.stringify(t.M.lireValeur('c')));
    t.ss.setItem('c', 'x');
    t.ls._m.set('c', '"quatre"');
    v_(t.M.lireValeur('c') === 'trois', 'M3 : écrire sessionStorage n\'oublie pas une clé de localStorage', '');
    // M4
    t = monter(source);
    t.ls.setItem('o', JSON.stringify({ x: 1, l: [1] })); t.ls.setItem('t', JSON.stringify([1, 2, 3]));
    const o = t.M.lireValeur('o'); o.x = 9; o.y = 1; delete o.l;
    const a = t.M.lireValeur('t'); a.push(4); a.sort((p, q) => q - p);
    v_(JSON.stringify(t.M.lireValeur('o')) === '{"x":1,"l":[1]}' && JSON.stringify(t.M.lireValeur('t')) === '[1,2,3]', 'M4 : modifier ce qu\'on a lu (premier niveau) ne change pas la lecture suivante', JSON.stringify(t.M.lireValeur('o')) + ' ' + JSON.stringify(t.M.lireValeur('t')));
    // M5
    t = monter(source);
    t.ls.setItem('p', '"ok"'); t.ls.panne = true;
    let leve = false; try { t.M.lireBrut('p'); } catch (_) { leve = true; }
    t.ls.panne = false;
    v_(leve && t.M.lireValeur('p') === 'ok', 'M5 : une lecture qui échoue lève et n\'est pas gardée (la suivante relit)', '');
    t.ls.setItem('j', '{abîmé');
    let n = 0; for (let i = 0; i < 2; i++) { try { t.M.lireValeur('j'); } catch (_) { n++; } }
    v_(n === 2, 'M5 : un JSON abîmé lève à chaque appel', `${n}/2`);
    // M6
    t = monter(source);
    const faux = { _m: new Map([['k', '"x"']]), lectures: 0, getItem(k) { this.lectures++; return this._m.has(k) ? this._m.get(k) : null; }, setItem(k, v) { this._m.set(k, v); } };
    t.ls.setItem('k', '"vrai"'); t.M.lireValeur('k');
    t.win._ls = faux;
    v_(t.M.lireValeur('k') === 'x', 'M6 : un stockage remplacé (mode exemple) vide la mémoire', '');
    faux._m.set('k', '"y"');   // écrit sans enveloppe (ce n'est pas un Storage)
    v_(t.M.lireValeur('k') === 'y', 'M6 : un stockage qui n\'est pas un Storage n\'est jamais gardé (son écriture se voit)', `${faux.lectures} lectures`);
    // M9 — le suivi des clés lues (src/versionDonnees.js) voit CHAQUE lecture, même servie par la mémoire, dans les deux ordres.
    for (const ordre of ['apres', 'avant']) {
      t = monter(source, ordre);
      t.ls.setItem('s', '"un"');
      const a1 = t.V.suivreStockage(() => t.ls.getItem('s')).lu, a2 = t.V.suivreStockage(() => t.ls.getItem('s')).lu;
      const vu = (lu) => lu.cles.some(([k]) => k === 's');
      const inch = t.V.stockageInchange(a2);
      t.ls.setItem('s', '"deux"');
      v_(vu(a1) && vu(a2) && inch && !t.V.stockageInchange(a2) && t.ls.getItem('s') === '"deux"', `M9 : suivi des clés lues posé ${ordre === 'apres' ? 'APRÈS (src/main.jsx)' : 'AVANT'} la mémoire : une lecture servie par la mémoire est notée, une écriture la périme`, `${vu(a1)}/${vu(a2)}/${inch}`);
    }
  } catch (e) { v_(false, 'le module s\'exécute', String(e && e.stack || e).slice(0, 300)); }
  if (!taire) for (const x of out) dit(x.c, x.m, x.d);
  return out.filter((x) => !x.c).length;
}

console.log('audit-memoire-locale — le stockage de l\'appareil lu une fois (src/memoireLocale.js)');
controles(SRC);

// M7 — branché dans l'app.
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const imports = [...APP.matchAll(/^import [^;]*?from '([^']+)'|^import '([^']+)'/gm)].map((m) => m[1] || m[2]);
dit(imports[0] === './memoireLocale.js', 'M7 : src/memoireLocale.js est le premier import d\'App.jsx (l\'enveloppe des écritures posée avant tout module)', imports[0]);
const corpsLoad = (/const load = \(k,d\) => \{[\s\S]*?\n\};/.exec(APP) || [''])[0];
dit(/const v = localStorage\.getItem\(k\)/.test(corpsLoad) && /lireValeur\(k\)/.test(corpsLoad) && !/lireBrut\(/.test(corpsLoad), 'M7 : load() lit le texte par getItem (servi par la mémoire ET vu par le suivi des clés lues), la valeur par lireValeur', '');
dit(/const readSession = \(\) => \{ try \{ return JSON\.parse\(localStorage\.getItem\(SESSION_KEY\)/.test(APP), 'M7 : readSession() lit par getItem (servi par la mémoire), un objet neuf à chaque appel', '');
const MAIN = fs.readFileSync(path.join(RACINE, 'src', 'main.jsx'), 'utf8');
const importsMain = [...MAIN.matchAll(/^import [^;]*?from '([^']+)'|^import '([^']+)'/gm)].map((m) => m[1] || m[2]);
dit(importsMain[0] === './memoireLocale.js', 'M7 : src/memoireLocale.js est le PREMIER import de src/main.jsx (son getItem le plus intérieur, sous le suivi des clés lues)', importsMain[0]);

// M8 — aucun appelant ne modifie un niveau profond de ce que load() a rendu.
{
  const fichiers = require('child_process').execSync("grep -rlE '\\b(load|chargerCle)\\(' src", { cwd: RACINE }).toString().trim().split('\n');
  const hits = [];
  for (const f of fichiers) {
    const L = fs.readFileSync(path.join(RACINE, f), 'utf8').split('\n');
    L.forEach((l, i) => {
      const re = /(?:const|let|var)\s+(\w+)\s*=\s*[^;]*?\b(?:load|chargerCle)\(/g; let m;
      while ((m = re.exec(l))) {
        const v = m[1].replace(/\$/g, '\\$');
        const fen = L.slice(i, i + 60).join('\n');
        const prof = new RegExp(`\\b${v}(\\[[^\\]]+\\]|\\.\\w+)(\\[[^\\]]+\\]|\\.\\w+)+\\s*(=[^=>]|\\+=|-=|\\+\\+|--)|delete\\s+${v}(\\[[^\\]]+\\]|\\.\\w+)(\\[|\\.)|\\b${v}(\\[[^\\]]+\\]|\\.\\w+)+\\.(push|splice|sort|reverse|pop|shift|unshift)\\(|Object\\.assign\\(\\s*${v}(\\[|\\.)`);
        const mm = prof.exec(fen);
        // Une copie de la fiche avant de la toucher (`t[id] = { ...f }` puis `delete t[id].x`) : t[id] est neuf.
        if (mm && !new RegExp(`${v}\\[[^\\]]+\\]\\s*=\\s*\\{\\s*\\.\\.\\.`).test(fen)) hits.push(`${f}:${i + 1} ${mm[0].slice(0, 60)}`);
      }
    });
  }
  dit(!hits.length, 'M8 : aucun appelant de load() ne modifie un niveau profond de ce qu\'il a lu', hits.join(' ¦ '));
}

if (process.argv.includes('--prouve')) {
  console.log('\n— preuve par mutation (chaque mutation DOIT rendre la règle rouge) —');
  const mutations = [
    ['setItem n\'oublie plus', (s) => s.replace("if (this === _ls) { const m = _memo.get(String(k)); if (!(m && m.brut === String(v))) oublier(k); } }", "}")],
    ['setItem garde la mémoire même si le texte change', (s) => s.replace("if (!(m && m.brut === String(v))) oublier(k);", "if (!m) oublier(k);")],
    ['removeItem n\'oublie plus', (s) => s.replace("P.removeItem = function (k) { try { return rem.call(this, k); } finally { if (this === _ls) oublier(k); } };", "P.removeItem = function (k) { return rem.call(this, k); };")],
    ['clear n\'oublie plus', (s) => s.replace("finally { if (this === _ls) oublier(null); }", "finally {}")],
    ['storage ignoré', (s) => s.replace("oublier(e.key); } catch (_) {} }, true);", "} catch (_) {} }, true);")],
    ['la valeur gardée rendue telle quelle', (s) => s.replace("const copieSurface = (v) => (Array.isArray(v) ? v.slice() : (v && typeof v === 'object' ? { ...v } : v));", "const copieSurface = (v) => v;")],
    ['un échec gardé', (s) => s.replace("const b = _garde && _get ? _get.call(ls, k) : ls.getItem(k), brut = b == null ? null : b;", "let b = null; try { b = _garde && _get ? _get.call(ls, k) : ls.getItem(k); } catch (_) {} const brut = b == null ? null : b;")],
    ['getItem de sessionStorage servi par la mémoire', (s) => s.replace("if (this === stockage() && _garde) return lireBrut(k);", "if (_garde) return lireBrut(k);")],
    ['getItem enveloppé même si le suivi est déjà posé', (s) => s.replace("if (!P.__vrmVersion) P.getItem =", "P.getItem =")],
    ['tout stockage gardé', (s) => s.replace("_garde = !!ls && typeof Stockage() === 'function' && ls instanceof Stockage();", "_garde = !!ls;")],
  ];
  for (const [nom, f] of mutations) {
    const m = f(SRC);
    if (m === SRC) { dit(false, `mutation « ${nom} » appliquée`, 'le texte visé a changé : mettre la mutation à jour'); continue; }
    const rouges = controles(m, true);
    dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} contrôle(s) rouge(s)`);
  }
}

console.log(`\n${ko ? '❌' : '✅'} audit-memoire-locale : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
