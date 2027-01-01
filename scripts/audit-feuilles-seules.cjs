#!/usr/bin/env node
// (22 déc., finitions — train 5) Une feuille qui s'ouvre SEULE (carte Pro « Bravo ! … compte professionnel », bilan d'accueil) ne
// s'ouvre jamais PAR-DESSUS une autre feuille ouverte (la Déclaration d'Argent…).
//  S1 la règle pure (src/feuillesSeules.js) : une autre feuille ouverte ⇒ elle attend ; déjà montrée ⇒ elle reste ; la coque retient ⇒ elle attend ;
//  S2 la coque publie le nombre de feuilles ouvertes (pile de FermeAuRetour) et le passe à la carte Pro et au bilan d'accueil ;
//  S3 la carte Pro n'est ouverte que montrée ET non retenue, montrée seulement quand elle n'attend pas.
// Simulation « deux feuilles » : la Déclaration ouverte, la carte Pro prête ⇒ jamais deux feuilles ouvertes en même temps.
// `--prouve` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

function regle(src) {   // la fonction pure, chargée depuis son texte
  const corps = sansCom(src).replace(/export function/g, 'function');
  return new Function(corps + '\nreturn doitAttendre;')();
}
// Simule la coque : la Déclaration ouverte (une feuille), la carte Pro prête ; on rejoue des rendus jusqu'à l'état stable.
function simuler(doitAttendre, { declarationOuverte = true, ensuiteFermee = false } = {}) {
  let montree = false, maxOuvertes = 0, proOuverte = false, decl = declarationOuverte;
  for (let tour = 0; tour < 8; tour++) {
    if (ensuiteFermee && tour === 4) decl = false;
    const autres = (decl ? 1 : 0) + (proOuverte ? 1 : 0);
    const attend = doitAttendre({ retenu: false, autres, montree });
    if (!attend && !montree) montree = true;
    proOuverte = montree && !doitAttendre({ retenu: false, autres: (decl ? 1 : 0) + (montree ? 1 : 0), montree });
    maxOuvertes = Math.max(maxOuvertes, (decl ? 1 : 0) + (proOuverte ? 1 : 0));
  }
  return { maxOuvertes, proOuverte };
}
function juger(S) {
  const out = []; const dit = (c, m) => out.push([!!c, m]);
  let f = null; try { f = regle(S.regle); } catch (e) { dit(false, 'S1 · la règle se charge — ' + e.message); return out; }
  dit(f({ autres: 1 }) === true, 'S1 · une autre feuille ouverte ⇒ elle attend');
  dit(f({ autres: 0 }) === false, 'S1 · aucune feuille ⇒ elle s’ouvre');
  dit(f({ autres: 1, montree: true }) === false, 'S1 · déjà montrée ⇒ sa propre feuille ne la ferme pas');
  dit(f({ retenu: true, montree: true }) === true, 'S1 · la coque retient ⇒ elle attend');
  const a = simuler(f); dit(a.maxOuvertes <= 1 && !a.proOuverte, 'Simulation · Déclaration ouverte ⇒ jamais deux feuilles (la carte Pro attend)');
  const b = simuler(f, { ensuiteFermee: true }); dit(b.maxOuvertes <= 1 && b.proOuverte, 'Simulation · Déclaration fermée ⇒ la carte Pro s’ouvre ensuite');
  const app = sansCom(S.app);
  dit(/function AvecNbFeuilles\(\{ children \}\) \{ const n = React\.useSyncExternalStore\(abonnerFeuilles, nbFeuillesOuvertes/.test(app) && /const nbFeuillesOuvertes = \(\) => _feuillesOuvertes\.length \+ _placesFeuille;/.test(app), 'S2 · la coque publie le nombre de feuilles ouvertes, celles qui arrivent comprises (1er janv. 2027)');
  dit(/<AvecNbFeuilles>\{\(nF\) => <CompteProSiretHote [\s\S]{0,300}?autresFeuilles=\{nF\}/.test(app), 'S2 · … à la carte Pro');
  dit(/<AvecNbFeuilles>\{\(nF\) => <AccueilNouveauxCoque tab=\{tab\} retenu=\{!!\([^}]*\|\|nF>0\)\}/.test(app), 'S2 · … au bilan d’accueil');
  const cp = sansCom(S.pro);
  dit(/const attend = doitAttendre\(\{ retenu, autres: autresFeuilles, montree \}\);/.test(cp) && /if \(compte && !ferme && !attend && !montree\) setMontree\(true\)/.test(cp), 'S3 · la carte Pro n’est montrée que quand elle n’attend pas');
  dit(/ouverte=\{!retenu && montree\}/.test(cp), 'S3 · ouverte = montrée et non retenue');
  return out;
}
const S = { regle: lire('src/feuillesSeules.js'), app: lire('src/App.jsx'), pro: lire('src/CompteProSiret.jsx') };
let ko = 0;
for (const [c, m] of juger(S)) { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m); }
if (process.argv.includes('--prouve')) {
  const MUT = [
    ['deux feuilles ouvertes (la règle ignore les autres feuilles)', (s) => ({ ...s, regle: s.regle.replace('return Number(autres) > 0;', 'return false;') })],
    ['montrée se referme sur sa propre feuille', (s) => ({ ...s, regle: s.regle.replace('if (montree) return false;', '') })],
    ['retenu ignoré', (s) => ({ ...s, regle: s.regle.replace('if (retenu) return true;', '') })],
    ['nombre pas passé à la carte Pro', (s) => ({ ...s, app: s.app.replace(' autresFeuilles={nF}', '') })],
    ['bilan sans le nombre', (s) => ({ ...s, app: s.app.replace('||visite||nF>0)', '||visite)') })],
    ['carte ouverte sans attendre', (s) => ({ ...s, pro: s.pro.replace('ouverte={!retenu && montree}', 'ouverte={!retenu}') })],
  ];
  let r = 0;
  for (const [n, f] of MUT) { const rouge = juger(f(S)).some(([c]) => !c); if (rouge) r++; console.log((rouge ? '  ✅ mutation rouge · ' : '  ❌ mutation VERTE · ') + n); }
  console.log(`mutations : ${r}/${MUT.length} rouges`); if (r !== MUT.length) ko++;
}
console.log(ko ? `❌ audit-feuilles-seules : ${ko} rouge(s)` : '✅ audit-feuilles-seules : vert');
process.exit(ko ? 1 : 0);
