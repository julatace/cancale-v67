#!/usr/bin/env node
// audit-parametres-demande (1er janv. 2027) — Paramètres ne monte que le panneau ouvert (l'ouverture prenait 2,3 à 3,3 s sur iPhone).
// La règle est exécutée ; `--prouve` la réaffaiblit.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(R, 'src/parametres/monterPanneau.js'), 'utf8'), E = fs.readFileSync(path.join(R, 'src/ecrans/Reglages.jsx'), 'utf8');
function juger(code, ecran) {
  const f = new Function(code.replace(/export /g, '') + '; return panneauMonte;')(), ko = []; const dit = (c, m) => { if (!c) ko.push(m); };
  const L = ['toutvabien', 'sante', 'push', 'ebay', 'numeros'].map((id) => ({ id })).concat({ id: 'securite', paresseux: true }), m = (o) => L.filter((it) => f(it, o)).map((x) => x.id).join();
  dit(m({}) === '', 'A à l’arrivée : aucun panneau monté → ' + m({}));
  dit(m({ veille: true }) === 'toutvabien', 'B écran posé : « Tout va bien ? » seul (il publie le nombre « à régler ») → ' + m({ veille: true }));
  dit(m({ ouvert: 'ebay' }) === 'ebay' && m({ ouvert: 'securite' }) === 'securite', 'C le panneau ouvert, lui seul');
  dit(m({ vus: new Set(['ebay', 'securite']) }) === 'ebay', 'D fermé : il garde sa saisie ; un panneau `paresseux` se démonte');
  dit(m({ pushDansPage: true }) === 'push', 'E « Me prévenir » est montré dans la page Notifications');
  dit(/const panneauxRendus = panneaux\.map\(it=>!panneauMonte\(it,/.test(ecran) && /if \(ouvert\) panneauxVus\.current\.add\(ouvert\.id\)/.test(ecran), 'F l’écran passe par cette règle');
  return ko;
}
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const [n, a, b] of [['tout monté', "if (!it || !it.id) return false;", 'return true;'], ['veille muette', "it.id === 'toutvabien' && veille", 'false'], ['saisie perdue', 'return !!(vus && vus.has(it.id));', 'return false;'], ['paresseux gardé', 'if (it.paresseux) return false;', ''], ['push oublié', "it.id === 'push' && pushDansPage", 'false']]) {
    const rouge = src.includes(a) && juger(src.replace(a, b), E).length > 0; if (!rouge) rate++; console.log(`${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
  }
  process.exit(rate ? 1 : 0);
}
const ko = juger(src, E); ko.forEach((x) => console.log('❌ ' + x)); console.log(ko.length ? `\n❌ audit-parametres-demande : ${ko.length} rouge(s)` : '✅ audit-parametres-demande : 6 règles vertes'); process.exit(ko.length ? 1 : 0);
