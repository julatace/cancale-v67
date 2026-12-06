// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UNE ÉCOUTE DE `vrm:save`, DISTRIBUÉE PAR CLÉ (30 nov., lot S2a ; src/ecouteCles.js).
//    node scripts/audit-ecoute-cles.cjs            · --prouve : chaque mutation DOIT rendre l'audit rouge
//
//  Le VRAI module est exécuté (vm) sur une fausse fenêtre :
//    E1  une sauvegarde n'appelle que les abonnés de SA clé, avec l'évènement tel quel ;
//    E2  un abonné à plusieurs clés est appelé pour chacune ; se désabonner arrête tout ;
//    E3  un abonné qui lève n'empêche pas les suivants ; un abonné retiré PENDANT l'appel n'empêche pas les autres ;
//    E4  une seule écoute posée sur la fenêtre, quel que soit le nombre d'abonnés ;
//    E5  les lecteurs convertis d'App.jsx passent par `ecouterSauvegarde` (plus de `addEventListener('vrm:save'` à eux).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(RACINE, 'src', 'ecouteCles.js'), 'utf8');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

function controles(source, taire) {
  const out = []; const v_ = (c, m, d) => out.push({ c, m, d });
  try {
    const ecoutes = [];
    const win = { addEventListener: (t, f) => { if (t === 'vrm:save') ecoutes.push(f); } };
    const ctx = { window: win, Map, Set, Array, String, Object, console }; ctx.globalThis = ctx; vm.createContext(ctx);
    vm.runInContext('{' + source.replace(/^export (function|const) /gm, '$1 ') + '\n;this.E = { ecouterSauvegarde, statsEcouteCles };}', ctx);
    const { ecouterSauvegarde } = ctx.E;
    const sauver = (k) => { const e = { detail: { k, inchange: false } }; ecoutes.forEach((f) => f(e)); return e; };
    const vus = [];
    const offA = ecouterSauvegarde('a', (e) => vus.push('a:' + e.detail.k));
    const offAB = ecouterSauvegarde(['a', 'b'], (e) => vus.push('ab:' + e.detail.k));
    ecouterSauvegarde('c', () => { throw new Error('boum'); });
    ecouterSauvegarde('c', () => vus.push('c2'));
    sauver('a'); sauver('b'); sauver('z');
    v_(vus.join(',') === 'a:a,ab:a,ab:b', 'E1/E2 : une sauvegarde n\'appelle que les abonnés de SA clé (un abonné à deux clés, pour chacune)', vus.join(','));
    vus.length = 0; sauver('c');
    v_(vus.join(',') === 'c2', 'E3 : un abonné qui lève n\'empêche pas les suivants', vus.join(','));
    vus.length = 0; offA(); offAB(); sauver('a'); sauver('b');
    v_(vus.length === 0, 'E2 : se désabonner arrête tout', vus.join(','));
    let n2 = 0; let off1 = null;
    off1 = ecouterSauvegarde('d', () => { off1(); }); ecouterSauvegarde('d', () => { n2++; });
    sauver('d');
    v_(n2 === 1, 'E3 : un abonné retiré pendant l\'appel n\'empêche pas les autres', String(n2));
    v_(ecoutes.length === 1, 'E4 : une seule écoute posée sur la fenêtre', String(ecoutes.length));
  } catch (e) { v_(false, 'le module s\'exécute', String(e && e.stack || e).slice(0, 300)); }
  if (!taire) for (const x of out) dit(x.c, x.m, x.d);
  return out.filter((x) => !x.c).length;
}
console.log('audit-ecoute-cles — une écoute de vrm:save, distribuée par clé (src/ecouteCles.js)');
controles(SRC);
// E5
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const corps = (nom) => { const i = APP.indexOf('function ' + nom + '('); return i < 0 ? '' : APP.slice(i, APP.indexOf('\n}\n', i)); };
for (const h of ['useLigneSynchro', 'useLigneUrssaf', 'useReglageCarte', 'useObjectifMois', 'useATrancher', 'useRegimeFiscal']) {
  const c = corps(h);
  dit(/ecouterSauvegarde\(/.test(c) && !/addEventListener\('vrm:save'/.test(c), `E5 : ${h} écoute par clé`, c ? '' : 'introuvable');
}
if (process.argv.includes('--prouve')) {
  console.log('\n— preuve par mutation —');
  const M = [
    ['tous les abonnés appelés', (s) => s.replace("const s = k != null ? _par.get(String(k)) : null;", "const s = new Set([..._par.values()].flatMap((x) => [...x]));")],
    ['une erreur arrête la suite', (s) => s.replace("for (const fn of [...s]) { stats.appels++; try { fn(e); } catch (_) {} }", "for (const fn of [...s]) { stats.appels++; fn(e); }")],
    ['le désabonnement ne retire rien', (s) => s.replace("if (s) { s.delete(fn); if (!s.size) _par.delete(k); }", "")],
    ['une écoute par abonné', (s) => s.replace("if (_pose || typeof window === 'undefined') return;", "if (typeof window === 'undefined') return;")],
  ];
  for (const [nom, f] of M) { const m = f(SRC); if (m === SRC) { dit(false, `mutation « ${nom} » appliquée`, 'texte visé changé'); continue; } const r = controles(m, true); dit(r > 0, `mutation « ${nom} » ⇒ rouge`, `${r} rouge(s)`); }
}
console.log(`\n${ko ? '❌' : '✅'} audit-ecoute-cles : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
