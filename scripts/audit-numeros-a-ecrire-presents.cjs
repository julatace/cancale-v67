// ════════════════════════════════════════════════════════════════════════════
//  « N° À ÉCRIRE » : SEULEMENT LES ARTICLES ENCORE CHEZ LUI (1er déc. 2026)
//  Julien (capture du Stock) : « il y a presque que des articles vendus ». La carte
//  « N° à écrire » (Stock et Aujourd'hui, `lignesNumerosAEcrire`) listait tout N° neuf ou
//  changé, même pour un article vendu et parti — plus de carton à numéroter.
//  Règle : une ligne n'est montrée que si son N° est dans les paires PRÉSENTES publiées par
//  Annonces (`numsPresents`, §11) ; liste jamais publiée (null) ⇒ « pas su » ⇒ rien caché.
//  Exécute la VRAIE fonction extraite de l'app (aucune copie), sur des données inventées.
//  Mutation : retirer le filtre ⇒ rouge (`--mutation`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { sourceApp } = require('./_source-app.cjs');
let app = sourceApp();
if (process.argv.includes('--mutation')) {
  app = app.replace("return presents instanceof Set ? L.filter((l) => presents.has(cleNum(l.numero))) : L;", 'return L;');
}

const extraire = (debut) => {
  const i = app.indexOf(debut);
  if (i < 0) throw new Error('introuvable : ' + debut);
  const fin = app.indexOf('\n};', i);
  return app.slice(i, fin + 3);
};
const cleNumSrc = extraire('const cleNum = (v) => {');
const reattSrc = app.slice(app.indexOf('const reattribueAEcrire = (f) =>'), app.indexOf('\n', app.indexOf('const reattribueAEcrire = (f) =>')));
const lignesSrc = extraire('const lignesNumerosAEcrire = (d, fiches');
// eslint-disable-next-line no-new-func
const fabrique = new Function(`${cleNumSrc}\n${reattSrc}\n${lignesSrc}\nreturn { lignesNumerosAEcrire, cleNum };`);
const { lignesNumerosAEcrire } = fabrique();

let ok = 0, ko = 0;
const verif = (nom, cond) => { if (cond) { ok++; console.log('  ✓ ' + nom); } else { ko++; console.log('  ✗ ' + nom); } };

// Données INVENTÉES : 3 N° neufs (10 présent, 11 vendu parti, 12 présent), 2 changés (20 présent, 21 vendu parti).
const d = { v: 1, items: [{ numero: '10', id: 'a' }, { numero: '11', id: 'b' }, { numero: '012', id: 'c' }] };
const fiches = {
  a: { title: 'Article A', numero: '10' }, b: { title: 'Article B', numero: '11' }, c: { title: 'Article C', numero: '12' },
  e: { title: 'Article E', numero: '20', reattribue: { de: '5', vers: '20' } },
  f: { title: 'Article F', numero: 'B21', reattribue: { de: '6', vers: 'b 21' } },
};
const presents = new Set(['10', '12', '20']);

const vus = lignesNumerosAEcrire(d, fiches, presents).map((l) => l.numero).sort();
verif('seuls les N° présents sont montrés (10, 012, 20)', JSON.stringify(vus) === JSON.stringify(['012', '10', '20']));
verif('un N° vendu et parti (neuf) n\'est pas montré', !vus.includes('11'));
verif('un N° vendu et parti (changé) n\'est pas montré', !vus.includes('B21'));
const tous = lignesNumerosAEcrire(d, fiches, null).map((l) => l.numero);
verif('liste des présents jamais publiée (null) ⇒ rien n\'est caché', tous.length === 5);
verif('identité par cleNum (« 012 » = « 12 »)', vus.includes('012'));
verif('la carte passe la liste des présents', /lignesNumerosAEcrire\(st\.d, st\.fiches, numsPresents\(\)\)/.test(app));

console.log(`\n${ok} ✓ · ${ko} ✗`);
process.exit(ko ? 1 : 0);
