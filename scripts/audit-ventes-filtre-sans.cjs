// ════════════════════════════════════════════════════════════════════════════
//  VENTES · « N sans bordereau » — LE FILTRE NE PEUT PAS VIDER LA LISTE (7 déc., lot jour-ventes)
//         node scripts/audit-ventes-filtre-sans.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Bug : la rangée « 2 sans bordereau · À faire » pose `seulSans`. Les bordereaux arrivent (ou le filtre Plateformes, ou
// la recherche, écarte ces colis) : la rangée disparaît (`nSansP > 0`) mais `seulSans` restait vrai ⇒ « À envoyer » vide,
// sans message ni bouton pour revenir (§5 « un colis caché est un colis perdu »).
// Règle contrôlée (src/natif/ecrans/Ventes.jsx, commentaires retirés) :
//   F1 la liste n'est filtrée que s'il RESTE des colis sans bordereau dans ce qu'elle montre ;
//   F2 la rangée-bascule dit l'état RÉEL du filtre (pas l'état posé) ;
//   F3 changer d'onglet remet le filtre à zéro.
// `--prouve` : chaque mutation (le code d'avant) doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const SRC = fs.readFileSync(path.join(R, 'src/natif/ecrans/Ventes.jsx'), 'utf8');

function verifier(src) {
  const s = sansCommentaires(src);
  let ko = 0;
  const dit = (c, m) => { if (!c) { ko++; if (!PROUVE) console.log('  ❌ ' + m); } else if (!PROUVE) console.log('  ✅ ' + m); };
  // Le filtre effectif : vrai seulement si `seulSans` ET qu'il reste des colis sans bordereau dans la liste montrée.
  const m = /const (\w+) = seulSans && (\w+)\.length > 0;/.exec(s);
  const filtre = m && m[1], vus = m && m[2];
  dit(!!m && new RegExp(`const ${vus} = rangs\\.filter\\(sansBordereau\\);`).test(s), 'F0 le filtre effectif est calculé sur les colis montrés (`rangs.filter(sansBordereau)`)');
  dit(!!filtre && new RegExp(`<ParPaquets items=\\{${filtre} \\? ${vus} : rangs\\}`).test(s) && !/items=\{seulSans \?/.test(s),
    'F1 la liste n’est filtrée que s’il reste des colis sans bordereau (jamais une liste vide par un filtre resté posé)');
  dit(!!filtre && new RegExp(`titre=\\{${filtre} \\? tr\\('vt\\.sansTout'\\)`).test(s) && new RegExp(`'data-vn-sans-filtre': ${filtre} \\?`).test(s),
    'F2 la rangée-bascule dit l’état RÉEL du filtre');
  dit(/setSeulSans\(false\);?\s*\}, \[m\.onglet\]\)/.test(s), 'F3 changer d’onglet remet le filtre « sans bordereau » à zéro');
  return ko;
}

const ko = verifier(SRC);
if (!PROUVE) { console.log(ko ? `❌ audit-ventes-filtre-sans : ${ko} rouge(s)` : '✅ audit-ventes-filtre-sans : vert'); process.exit(ko ? 1 : 0); }
if (ko) { console.log('❌ --prouve : le code actuel n’est pas vert'); process.exit(1); }
const MUT = [
  ['filtre resté posé', (t) => t.replace(/items=\{\w+ \? \w+ : rangs\}/, 'items={seulSans ? rangs.filter(sansBordereau) : rangs}')],
  ['onglet sans remise à zéro', (t) => t.replace(/ setSeulSans\(false\);(\s*\}, \[m\.onglet\]\))/, '$1')],
  ['bascule sur l’état posé', (t) => t.replace(/titre=\{\w+ \? tr\('vt\.sansTout'\)/, "titre={seulSans ? tr('vt.sansTout')")],
];
let rouges = 0;
for (const [nom, f] of MUT) {
  const t = f(SRC);
  if (t === SRC) { console.log('❌ mutation sans effet : ' + nom); process.exit(2); }
  const k = verifier(t); console.log((k ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (k) rouges++;
}
console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length}` : '❌ --prouve : des mutations restent vertes');
process.exit(rouges === MUT.length ? 0 : 1);
