#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN SEUL INTERRUPTEUR (17 déc., finitions — Julien : « de beaux interrupteurs », « inspire-toi d'Apple »).
//
//  Chaque interrupteur de l'app est rendu par LE composant partagé `src/natif/Interrupteur.jsx` (le dessin d'iOS, 51 × 31,
//  classe `n-switch`, src/natif/natif.css). Il échoue si :
//    I1 un fichier de src/ écrit lui-même `role="switch"` (une case ou un bouton bricolé à côté) — sauf le composant et les
//       RANGÉES-boutons nommées ci-dessous, dont le dessin est celui du composant (`dessin`) ;
//    I2 le composant ne pose plus la classe `n-switch` ou son dessin a perdu sa taille (51 × 31, pouce 27, zone 44) ;
//    I3 le mouvement réduit ne coupe plus la glissade.
//  `--mutation` : réaffaiblit chaque règle sur une copie en mémoire ⇒ chaque garde doit tomber.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src');
const COMPOSANT = 'src/natif/Interrupteur.jsx';
// Une rangée ENTIÈRE qui se touche (pas un interrupteur dessiné à part) : elle garde son `role="switch"`.
const RANGEES = new Set(['src/Discretion.jsx', 'src/atelier/Publier.jsx', 'src/BordereauxAuto.jsx']);

function fichiers(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'i18n') fichiers(p, out); } else if (/\.(jsx?|tsx?)$/.test(e.name)) out.push(p);
  }
  return out;
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function juger(lire) {
  const defauts = [];
  for (const f of fichiers(SRC)) {
    const rel = path.relative(RACINE, f).split(path.sep).join('/');
    if (rel === COMPOSANT || RANGEES.has(rel)) continue;
    const s = sansCommentaires(lire(rel));
    const n = (s.match(/(?<!\[)role=\{?["']switch["']\}?/g) || []).length;
    if (n) defauts.push(`I1 ${rel} : ${n} role="switch" écrit à la main (prendre src/natif/Interrupteur.jsx)`);
  }
  const comp = sansCommentaires(lire(COMPOSANT));
  if (!/'n-switch'/.test(comp)) defauts.push('I2 le composant ne pose plus la classe n-switch');
  const css = lire('src/natif/natif.css');
  const bloc = css.slice(css.indexOf('L\'INTERRUPTEUR, UN SEUL DESSIN'));
  const exige = [[/::before \{[^}]*width: 51px[^}]*height: 31px/, 'piste 51 × 31'], [/::after \{[^}]*width: 27px[^}]*height: 27px/, 'pouce 27'],
    [/n-switch\.n-switch\.n-switch \{[^}]*height: 44px/, 'zone au doigt 44'], [/translate3d\(20px/, 'course de 20']];
  for (const [re, quoi] of exige) if (!re.test(bloc)) defauts.push(`I2 le dessin a perdu : ${quoi}`);
  if (!/prefers-reduced-motion: reduce\)\s*\{[^}]*n-switch[^}]*transition: none/.test(bloc)) defauts.push('I3 le mouvement réduit ne coupe plus la glissade');
  return defauts;
}

const lireVrai = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };   // absent (code d'avant) : rien
if (process.argv.includes('--mutation')) {
  const mutants = [
    ['un role="switch" à la main', (rel, s) => (rel === 'src/CompteRelie.jsx' ? s + '\nconst x = <input type="checkbox" role="switch"/>;' : s), 'I1'],
    ['classe retirée', (rel, s) => (rel === COMPOSANT ? s.replace(/'n-switch'/g, "'autre'") : s), 'I2'],
    ['piste rétrécie', (rel, s) => (rel === 'src/natif/natif.css' ? s.replace('width: 51px !important; height: 31px', 'width: 36px !important; height: 20px') : s), 'I2'],
    ['mouvement réduit oublié', (rel, s) => (rel === 'src/natif/natif.css' ? s.replace(/(prefers-reduced-motion: reduce\)\s*\{[^}]*n-switch[^}]*)transition: none/, '$1transition: all 1s') : s), 'I3'],
  ];
  let ok = true;
  for (const [nom, muter, code] of mutants) {
    const d = juger((rel) => muter(rel, lireVrai(rel)));
    const tue = d.some((x) => x.startsWith(code));
    console.log(`${tue ? '✅' : '❌'} mutation « ${nom} » ${tue ? 'tuée' : 'NON vue'}`);
    if (!tue) ok = false;
  }
  process.exit(ok ? 0 : 1);
}
const d = juger(lireVrai);
for (const x of d) console.log('❌ ' + x);
console.log(d.length ? `\n❌ audit-interrupteur-unique : ${d.length} défaut(s)` : '✅ audit-interrupteur-unique : un seul interrupteur, le dessin d\'iOS (51 × 31), mouvement réduit respecté');
process.exit(d.length ? 1 : 0);
