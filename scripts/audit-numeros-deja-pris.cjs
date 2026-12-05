// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « DÉJÀ PRIS » SE LIT SUR CE QUI EST RANGÉ (5 déc., numeros-ordre-lectures)
//  Les deux passes de numérotation de Comptabilite (ventes, annonces) partaient chacune de l'état React de leur rendu :
//  arrivées ensemble (réseau lent), le même N° allait à une vente et à une annonce (banc ouverture.cjs scénario 12, §5).
//  La règle commune `ajouterNumerosHorsEcran` (src/App.jsx) ajoute aux N° pris ce qui est RANGÉ sur l'appareil.
//    D1 EXÉCUTÉE (vm) : le pool, les N° des fiches d'annonce rangées et ceux des ventes rangées sont pris (entiers et clés) —
//       EN ATTENTE COMPRIS (`chargerPublie` : `save` attend 500 ms ; mesuré, la passe ventes ne voyait pas les N° des annonces
//       donnés 0,8 s plus tôt) ; un N° à lettres (B12) reste une clé ; rien d'autre n'est ajouté.
//    D2 les deux passes et la numérotation Vestiaire l'appellent (ventes : `dejaPris`, annonces : `taken`).
//    D3 la passe ventes ajoute ses N° NEUFS au pool (ajout seul : le pool relu, complété, rangé — jamais retiré).
//  `--prouve` : chaque morceau retiré ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), vm = require('vm');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lireApp = () => fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
const lireCompta = () => fs.readFileSync(path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');

function bloc(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return null;
  const j = src.indexOf('\n};', i); return j < 0 ? null : src.slice(i, j + 3);
}

function juger(APP, COMPTA) {
  const res = [];
  const dit = (ok, quoi, det) => res.push({ ok: !!ok, quoi, det: det || '' });
  // D1 — exécutée.
  const code = bloc(APP, 'const ajouterNumerosHorsEcran = (taken, takenK) => {');
  if (!code) { dit(false, 'D1 la règle commune existe dans App.jsx'); return res; }
  const store = {
    vinted_used_numeros: [1, 2, 'B7'],
    vinted_annonce_numeros: { a1: { numero: '40' }, a2: { numero: 'B12' }, a3: { numero: '' }, a4: null },
    vinted_sale_overrides: { t1: { numero: '41' }, t2: { note: 'x' }, t3: { numero: '007' } },
  };
  const cleNum = (v) => { const s = String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, ''); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; };
  // Des valeurs EN ATTENTE (sauvegarde pas encore faite) : une fiche (N°50) et une vente (N°51) que le navigateur n'a pas encore.
  const attente = { vinted_annonce_numeros: { ...store.vinted_annonce_numeros, a5: { numero: '50' } }, vinted_sale_overrides: { ...store.vinted_sale_overrides, t4: { numero: '51' } } };
  const load = (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d);
  const ctx = { load, chargerPublie: (k, d) => (k in attente ? JSON.parse(JSON.stringify(attente[k])) : load(k, d)), cleNum, carteNumerosVc: () => ({}), vcCarte: () => null, lireStockImporte: () => [], Object, Array, Number, String, JSON };
  vm.createContext(ctx);
  try { vm.runInContext(code + '\nthis.f = ajouterNumerosHorsEcran;', ctx); } catch (e) { dit(false, 'D1 la règle se charge', String(e && e.message)); return res; }
  const t = new Set(), k = new Set();
  ctx.f(t, k);
  const ints = [...t].sort((a, b) => a - b), cles = [...k].sort();
  dit(ints.join(',') === '1,2,7,40,41,50,51' && cles.join(',') === '1,2,40,41,50,51,7,B12,B7', 'D1 pool + fiches + ventes rangées (en attente comprises) sont pris (exécutée)', `entiers ${ints.join(',')} · clés ${cles.join(',')}`);
  // D2 — appelée par les deux passes (et Vestiaire).
  const sans = (s) => s.replace(/\/\/[^\n]*/g, '');
  const C = sans(COMPTA);
  dit(/const dejaPris = new Set\(\[\.\.\.takenNums[\s\S]{0,200}ajouterNumerosHorsEcran\(dejaPris, dejaPrisK\)/.test(C), 'D2 la passe ventes compte ce qui est rangé (dejaPris)');
  dit(/const taken = new Set\(takenNums\)[\s\S]{0,3000}ajouterNumerosHorsEcran\(taken, takenK\)/.test(C), 'D2 la passe annonces compte ce qui est rangé (taken)');
  // D3 — la passe ventes ajoute ses N° neufs au pool, sans rien retirer.
  const d3 = /nouveauxVente\.push\(String\(cand\)\)/.test(C)
    && /if \(nouveauxVente\.length\) \{\s*const pool = \(chargerPublie\('vinted_used_numeros', \[\]\) \|\| \[\]\)\.slice\(\);[^\n]*\s*for \(const x of nouveauxVente\)[^\n]*pool\.push\(ep\)[^\n]*\n\s*save\('vinted_used_numeros', pool\.sort\(triPool\)\)/.test(C);
  dit(d3, 'D3 la passe ventes ajoute ses N° neufs au pool (relu, complété, jamais retiré)');
  return res;
}

const MUTANTS = {
  'sans-attente': (A, C) => { const i = A.indexOf('const ajouterNumerosHorsEcran'); const j = A.indexOf('\n};', i); return [A.slice(0, i) + A.slice(i, j).replace(/chargerPublie\(/g, 'load(') + A.slice(j), C]; },
  'sans-fiches': (A, C) => [A.replace("  try { Object.values(chargerPublie('vinted_annonce_numeros', {}) || {}).forEach((e) => add(e && e.numero)); } catch (_) {}\n", ''), C],
  'sans-ventes': (A, C) => [A.replace("  try { Object.values(chargerPublie('vinted_sale_overrides', {}) || {}).forEach((e) => add(e && e.numero)); } catch (_) {}\n", ''), C],
  'sans-pool-ventes': (A, C) => [A, C.replace("        save('vinted_used_numeros', pool.sort(triPool)); emettreClesRelues(['vinted_used_numeros']);\n      }\n    }\n  // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [sales.items, numeros, autoNum", "      }\n    }\n  // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [sales.items, numeros, autoNum")],
  'ventes-sans-regle': (A, C) => [A, C.replace('    ajouterNumerosHorsEcran(dejaPris, dejaPrisK);\n', '\n')],
};

const APP = lireApp(), COMPTA = lireCompta();
const r = juger(APP, COMPTA);
for (const x of r) console.log(`${x.ok ? '✅' : '❌'} ${x.quoi}${x.det ? ' — ' + x.det : ''}`);
let ko = r.filter((x) => !x.ok).length;
if (process.argv.includes('--prouve')) {
  for (const [nom, m] of Object.entries(MUTANTS)) {
    const [A, C] = m(APP, COMPTA);
    if (A === APP && C === COMPTA) { console.log(`❌ mutation « ${nom} » ne s'applique pas (le texte a changé)`); ko++; continue; }
    const rouges = juger(A, C).filter((x) => !x.ok).length;
    console.log(`${rouges ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} rouge(s)`);
    if (!rouges) ko++;
  }
}
console.log(ko ? `\n❌ audit-numeros-deja-pris : ${ko} rouge(s)` : '\n✅ audit-numeros-deja-pris : « déjà pris » se lit sur ce qui est rangé');
process.exit(ko ? 1 : 0);
