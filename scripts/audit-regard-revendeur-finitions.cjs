#!/usr/bin/env node
// (22 déc., finitions — frictions du « regard revendeur » confiées à cette branche) Juge la RÈGLE, pas l'orthographe :
//  R6  aucun collage (sticky) du bouton blanc : essayé, il recouvrait la courbe (mesuré par le banc) ;
//  R8  « N colis à vérifier · Date limite inconnue » : sans date LUE, la ligne dit ce qui est su (vendus il y a plus de 7 j) et son
//      geste, plus « Date limite inconnue » ;
//  R11 « Prix à baisser » se tait à 0 (lu), reste dite « pas su » ;
//  R13 à l'ordinateur large, la ligne d'alerte d'Aujourd'hui a une largeur bornée.
//  R2b au téléphone, le rond grille porte le nombre de notifications non lues (même source que la cloche, rien à 0 ni pas su) et le
//      Menu ouvre le centre d'un toucher (rangée en tête).
// `--prouve` : chaque règle réaffaiblie doit rendre l'audit rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier, chaque morceau recollé à sa place (tel qu'écrit).
const lire = (f) => (f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(R) : fs.readFileSync(path.join(R, f), 'utf8'));
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

function juger(src) {
  const out = [];
  const dit = (c, m) => out.push([!!c, m]);
  // R6 (collage du bouton) ESSAYÉ puis RETIRÉ : mesuré par le banc, un ancêtre (`.vrm-attente`, overflow clip) le faisait remonter
  // SUR la courbe (naturel 378 px, montré 312 px). Le banc garde le contrôle « s'il tient à sa place, il n'en bouge pas ».
  dit(!/\.n-v4-plein[^{]*\{[^}]*position:\s*sticky/.test(sansCommentaires(src.v4css)), 'R6 · aucun collage du bouton blanc (il recouvrait la courbe)');
  const c = sansCommentaires(src.compta);
  const m8 = /const sansDateLue = !!\(verif && !luSansDepot && !fraisV\);\s*const courtL = ([^\n]+);\s*const quandC = ([^\n]+);/.exec(c);
  dit(m8 && /sansDateLue \? tr\('fin22\.colis\.anciens'/.test(m8[1]) && !/fin17\.colis\.verifier/.test(m8[1]), 'R8 · sans date lue : « N colis vendus il y a plus de 7 j » (plus « à vérifier »)');
  dit(m8 && /verif \? tr\('fin22\.colis\.anciensGeste'\)/.test(m8[2]) && !/limiteInconnueCourt/.test(m8[2]), 'R8 · le détail dit le geste (« voir les colis »), plus « Date limite inconnue »');
  dit(/jobs\.push\(\{ id:'colis-limite'[^\n]*tab:'cat_bord'|id:'colis-limite'[\s\S]{0,600}tab:'cat_bord'/.test(c), 'R8 · la ligne ouvre Colis (le geste)');
  dit(/if \(xP && visT\('prix'\)\.montree && !sansAchatsVinted && \(xP\.pasSu \|\| nDe\(xP\) > 0\)\)/.test(c), 'R11 · « Prix à baisser » : 0 lu ⇒ pas de tuile ; « pas su » reste dit');
  const os = sansCommentaires(src.ordi);
  dit(/@media \(min-width: 1280px\)\s*\{[^}]*\.n-v4-journee > \[data-tb="alertes"\]\s*\{[^}]*max-width:\s*\d{3}px/.test(os), 'R13 · la ligne d’alerte bornée à l’ordinateur large');
  const a = sansCommentaires(src.app);
  const hook = /function useNbNotifsNonLues\(\) \{[^}]*notifsNonLues\(\)[\s\S]{0,200}?return Number\.isFinite\(n\) && n > 0 \? n : 0;/.test(a);
  dit(hook, 'R2b · une seule source du nombre (notifsCompte), 0 si rien ou pas su');
  const g = /const rondGrille = [\s\S]{0,900}?\/>;/.exec(a);
  dit(g && /pastille=\{nbNotifsV4 \? <span className="n-tb-rond-n"/.test(g[0]) && /'data-tete-cloche': String\(nbNotifsV4\)/.test(g[0]) && /const nbNotifsV4 = useNbNotifsNonLues\(\)/.test(a), 'R2b · le rond grille porte la pastille, rien à 0');
  dit(/data-n-menu-notifs(?:(?!<\/Natif\.Groupe>)[\s\S])*?onClick=\{ouvrirCentreNotifs\}/.test(a) && /const nbNotifsMenu = useNbNotifsNonLues\(\)/.test(a) && /function RondsBarreHaut[\s\S]{0,200}useNbNotifsNonLues\(\)/.test(a), 'R2b · le Menu ouvre le centre ; la cloche de l’ordinateur lit la même source');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = src.i18n[l];
    dit(/"fin22\.colis\.anciens":\s*\{"one":\s*"[^"]+",\s*"other":\s*"[^"]+"\}/.test(t) && /"fin22\.colis\.anciensGeste":\s*"[^"]+"/.test(t), `R8 · textes en ${l}`);
  }
  return out;
}

const SRC = {
  app: lire('src/App.jsx'), v4css: lire('src/natif/v4.css'), compta: lire('src/ecrans/Comptabilite.jsx'), ordi: lire('src/natif/ordi-sobre.css'),
  i18n: Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map((l) => [l, lire(`src/i18n/langues/${l}/finitions22.js`)])),
};
let ko = 0;
for (const [c, m] of juger(SRC)) { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m); }
if (process.argv.includes('--prouve')) {
  const MUT = [
    ['sticky sur tous les boutons blancs', (s) => ({ ...s, v4css: s.v4css + '\n:root body .n-v4-plein { position: sticky !important; }' })],
    ['« à vérifier » remis', (s) => ({ ...s, compta: s.compta.replace("sansDateLue ? tr('fin22.colis.anciens', { n: presses.length })", "sansDateLue ? tr('fin17.colis.verifier', { n: presses.length })") })],
    ['« Date limite inconnue » remis', (s) => ({ ...s, compta: s.compta.replace("verif ? tr('fin22.colis.anciensGeste')", "verif ? tr('journee.limiteInconnueCourt')") })],
    ['tuile à 0 remise', (s) => ({ ...s, compta: s.compta.replace(' && (xP.pasSu || nDe(xP) > 0)', '') })],
    ['« pas su » tu aussi', (s) => ({ ...s, compta: s.compta.replace('(xP.pasSu || nDe(xP) > 0)', '(nDe(xP) > 0)') })],
    ['alerte non bornée', (s) => ({ ...s, ordi: s.ordi.replace('[data-tb="alertes"] { max-width: 760px', '[data-tb="alertes"] { min-width: 760px') })],
    ['pastille du rond grille retirée', (s) => ({ ...s, app: s.app.replace('pastille={nbNotifsV4 ? <span className="n-tb-rond-n"', 'pastille={null && <span className="n-tb-rond-n"') })],
    ['pastille montrée à 0', (s) => ({ ...s, app: s.app.replace('return Number.isFinite(n) && n > 0 ? n : 0;', 'return Number.isFinite(n) ? n : 0;') })],
    ['rangée du Menu qui n’ouvre plus le centre', (s) => ({ ...s, app: s.app.replace("onClick={ouvrirCentreNotifs} attrs={{ 'data-n-plus-entree': 'notifications'", "onClick={() => {}} attrs={{ 'data-n-plus-entree': 'notifications'") })],
    ['texte allemand manquant', (s) => ({ ...s, i18n: { ...s.i18n, de: s.i18n.de.replace('"fin22.colis.anciensGeste"', '"x"') } })],
  ];
  let rouges = 0;
  for (const [nom, f] of MUT) { const r = juger(f(SRC)); const rouge = r.some(([c]) => !c); if (rouge) rouges++; console.log((rouge ? '  ✅ mutation rouge · ' : '  ❌ mutation VERTE · ') + nom); }
  console.log(`mutations : ${rouges}/${MUT.length} rouges`);
  if (rouges !== MUT.length) ko++;
}
console.log(ko ? `❌ audit-regard-revendeur-finitions : ${ko} rouge(s)` : '✅ audit-regard-revendeur-finitions : vert');
process.exit(ko ? 1 : 0);
