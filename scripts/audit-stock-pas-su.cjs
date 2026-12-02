#!/usr/bin/env node
// ── audit-stock-pas-su — « pas su » n'est jamais 0 pour les paires du garage (1er déc. 2026) ──
// Mesuré sur sa vraie base (lecture seule) : `widget_stats.pairesStock` publié à 0 alors que la
// ligne `vrm_room` du nuage porte 76 N° rangés ; Statistiques affichait « 0 article en stock ».
// Cause : App.jsx ne comptait que la copie LOCALE du plan (`vrm_room_plan`), absente sur un appareil
// où l'écran Stock n'a pas été ouvert, et rendait 0 sur un plan illisible.
// Exécute le VRAI bloc de l'app (extrait d'App.jsx, joué dans une fonction async avec des données
// INVENTÉES) et la vraie règle (src/pairesGarage.js). Exige :
//   A · nuage lu (3 N°), pas de copie locale ⇒ 3 ;
//   B · nuage muet (undefined), pas de copie ⇒ null (jamais 0) ;
//   C · nuage muet, copie locale (2 N°) ⇒ 2 ;
//   D · nuage lu (3) ET copie locale vide ⇒ 3 (le nuage fait foi) ;
//   E · aucune ligne au nuage (null), rien sur l'appareil ⇒ 0 (aucun garage : un fait) ;
//   F · plan illisible (normalizePlan lève) ⇒ null ;
//   G · un N° en double (boîte + case, casse différente) compte une fois ;
//   H · Statistiques : une valeur pas sue ne s'affiche pas 0 (`stockCount` vide ⇒ « — »).
//   node scripts/audit-stock-pas-su.cjs
//   node scripts/audit-stock-pas-su.cjs --mutation=NOM   (règle réaffaiblie : doit rougir)
//   node scripts/audit-stock-pas-su.cjs --prouve         (toutes les mutations)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : null; };
const MUT = arg('mutation');

const MUTATIONS = {
  // la copie locale seule (le code d'avant le 1er déc.)
  'local-seul': ['if (objet(nuage)) source = nuage;\n  else if', 'if (false) source = nuage;\n  else if'],
  // « pas su » ⇒ 0
  'zero': ['  else return null;\n  try', '  else return 0;\n  try'],
  // plan illisible ⇒ 0
  'illisible': ['catch (_) { return null; }', 'catch (_) { return 0; }'],
  // un N° compté à chaque endroit où il apparaît
  'doublon': ["if (t) vus.add(t.toLowerCase());", "if (t) vus.add(t + Math.random());"],
};

if (process.argv.includes('--prouve')) {
  let ok = true;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', env: process.env }); } catch (_) { rouge = true; }
    console.log((rouge ? '✓' : '✗') + ' mutation ' + m + (rouge ? ' : rouge' : ' : RESTE VERT'));
    if (!rouge) ok = false;
  }
  process.exit(ok ? 0 : 1);
}

const echecs = [];
const verif = (cond, msg) => { if (!cond) echecs.push(msg); };

// ── la règle (module ESM) chargée telle quelle, ou mutée ─────────────────────────
function chargerRegle() {
  const f = path.join(RACINE, 'src/pairesGarage.js');
  if (!fs.existsSync(f)) return null;
  let src = fs.readFileSync(f, 'utf8');
  if (MUT) {
    const [a, b] = MUTATIONS[MUT] || [];
    if (!a || !src.includes(a)) { console.error('mutation introuvable : ' + MUT); process.exit(2); }
    src = src.replace(a, b);
  }
  return import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
}

// ── le bloc de l'app, extrait d'App.jsx ──────────────────────────────────────────
function blocApp() {
  const app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  const m = /\n(\s*let pairesStock\s*=[\s\S]*?)\n\s*\/\/ \(Ancien recalcul du CA du mois/.exec(app);
  return m ? m[1] : null;
}

const NORMALISER = (p) => {
  if (p && p.illisible) throw new Error('plan illisible');
  if (p && Array.isArray(p.rooms)) return p;
  return { rooms: [] };
};
const plan = (...nums) => ({ rooms: [{ id: 'r1', items: [{ id: 'm1', slots: { a1: nums.slice(0, 2) }, nums: nums.slice(2) }] }] });

async function jouer(bloc, regle, { nuage, local }) {
  const ctx = vm.createContext({
    loadRoomPlan: async () => nuage,
    load: (k, d) => (k === 'vrm_room_plan' ? (local === undefined ? d : local) : d),
    normalizePlan: NORMALISER,
    pairesAuGarage: regle ? regle.pairesAuGarage : undefined,
    Set,
  });
  return vm.runInContext(`(async () => { ${bloc}\n return pairesStock; })()`, ctx);
}

(async () => {
  const mod = await chargerRegle();
  const bloc = blocApp();
  verif(!!bloc, 'bloc « let pairesStock » introuvable dans App.jsx');
  if (bloc) {
    const cas = [
      ['A', { nuage: plan('12', '13', '14'), local: undefined }, 3],
      ['B', { nuage: undefined, local: undefined }, null],
      ['C', { nuage: undefined, local: plan('7', '8') }, 2],
      ['D', { nuage: plan('12', '13', '14'), local: plan() }, 3],
      ['E', { nuage: null, local: undefined }, 0],
      ['F', { nuage: { illisible: true }, local: undefined }, null],
      ['G', { nuage: { rooms: [{ items: [{ num: 'B12', slots: { a: ['b12 ', '13'] } }] }] }, local: undefined }, 2],
    ];
    for (const [k, entree, attendu] of cas) {
      let r;
      try { r = await jouer(bloc, mod, entree); } catch (e) { r = 'erreur : ' + e.message; }
      verif(r === attendu, `${k} : attendu ${JSON.stringify(attendu)}, obtenu ${JSON.stringify(r)}`);
    }
  }
  // H · Statistiques
  const stats = fs.readFileSync(path.join(RACINE, 'src/ecrans/Stats.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const mH = /label=\{tr\('stats\.articlesStock'\)\}\s*value=\{([^\n]*?)\}\s*color=/.exec(stats);
  verif(!!mH, 'H : carte « articlesStock » introuvable dans Stats.jsx');
  if (mH) {
    const valeur = (liveStats, stockCount) => vm.runInNewContext(mH[1], { liveStats, stockCount });
    verif(valeur({ pairesStock: null }, 0) !== 0, 'H : pas su (null) et aucune case ⇒ affiche 0');
    verif(valeur(undefined, 0) !== 0, 'H : stats pas encore lues ⇒ affiche 0');
    verif(valeur({ pairesStock: 5 }, 0) === 5, 'H : 5 paires lues ⇒ 5');
    verif(valeur({ pairesStock: 0 }, 0) === 0, 'H : 0 LU (aucun garage) ⇒ 0');
  }
  if (echecs.length) {
    console.error('✗ audit-stock-pas-su' + (MUT ? ' [mutation ' + MUT + ']' : '') + ' :\n  · ' + echecs.join('\n  · '));
    process.exit(1);
  }
  console.log('✓ audit-stock-pas-su : paires du garage lues au nuage d\'abord, « pas su » = null jamais 0, Statistiques dit « — »');
})();
