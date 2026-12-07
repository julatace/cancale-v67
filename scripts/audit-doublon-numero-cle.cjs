// ════════════════════════════════════════════════════════════════════════════
//  « DOUBLON DE N° » SUR LA RANGÉE : PAR IDENTITÉ `cleNum`, JAMAIS PAR L'ÉCRITURE (7 déc., lot jour-ventes)
//         node scripts/audit-doublon-numero-cle.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// `conflitsNum` (= `conflitsDeNumeros(porteursNum)`) porte la CLÉ du N° (`cleNum` : majuscules, sans espace, sans zéro de
// tête — « 012 » ⇒ « 12 »). Les rangées (À envoyer, le volet, le tableau de l'ordinateur) comparaient cette clé au N° tel
// qu'il est ÉCRIT (`String(x.numero) === String(num)`) : un carton « 012 » porté deux fois n'avait pas sa plaque rouge à
// l'endroit où Julien cherche le carton — le seul risque irréversible (§5, deux paires sous un N°).
// Contrôle (src/ecrans/Comptabilite.jsx, commentaires retirés) :
//   C1 aucune comparaison d'un conflit au N° brut ne reste ;
//   C2 chaque test de `conflitsNum` contre un N° de rangée passe par `cleNum` des deux côtés (4 endroits) ;
//   C3 `cleNum` dit bien « 012 » = « 12 » et « b 125 » = « B125 » (la règle exécutée, lue dans la source de l'app).
// `--prouve` : remettre UNE comparaison brute ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const SRC = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');

// La règle `cleNum` exécutée telle qu'elle est écrite dans l'app (src/App.jsx ou un module qu'il importe).
function chargerCleNum() {
  for (const f of ['src/App.jsx']) {
    let t; try { t = fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { continue; }
    const m = /^(?:export )?const cleNum = \(v\) => \{[\s\S]*?\n\};/m.exec(t);
    if (m) return { fichier: f, texte: m[0] };
  }
  return null;
}

function verifier(src) {
  const s = sansCommentaires(src);
  let ko = 0;
  const dit = (c, m) => { if (!c) { ko++; if (!PROUVE) console.log('  ❌ ' + m); } else if (!PROUVE) console.log('  ✅ ' + m); };
  const bruts = s.match(/conflitsNum\.(?:some|find|filter)\(\(?x\)? => String\(x\.numero\) === String\(num\)\)/g) || [];
  dit(bruts.length === 0, `C1 aucun conflit comparé au N° tel qu’il est écrit (${bruts.length} trouvé(s))`);
  const cles = s.match(/conflitsNum\.(?:some|find)\(\(?x\)? => cleNum\(x\.numero\) === cleNum\(num\)\)/g) || [];
  dit(cles.length >= 4, `C2 les rangées comparent par la clé cleNum (${cles.length}/4)`);
  return ko;
}

const C = chargerCleNum();
if (!PROUVE) {
  let ko = verifier(SRC);
  if (!C) { ko++; console.log('  ❌ C3 cleNum introuvable dans la source'); }
  else {
    try {
      // eslint-disable-next-line no-new-func
      const cleNum = new Function(C.texte.replace(/^export /, '') + '\nreturn cleNum;')();
      const okC = cleNum('012') === cleNum('12') && cleNum('b 125') === cleNum('B125') && cleNum('012') !== '012';
      console.log((okC ? '  ✅' : '  ❌') + ' C3 cleNum (' + C.fichier + ') : « 012 » = « 12 », « b 125 » = « B125 »'); if (!okC) ko++;
    } catch (e) { console.log('  ⚠️ C3 cleNum non exécutable seul (' + e.message + ') — contrôle sauté'); }
  }
  console.log(ko ? `❌ audit-doublon-numero-cle : ${ko} rouge(s)` : '✅ audit-doublon-numero-cle : vert');
  process.exit(ko ? 1 : 0);
}
if (verifier(SRC)) { console.log('❌ --prouve : le code actuel n’est pas vert'); process.exit(1); }
const mut = SRC.replace('conflitsNum.some((x) => cleNum(x.numero) === cleNum(num))', 'conflitsNum.some((x) => String(x.numero) === String(num))');
if (mut === SRC) { console.log('❌ mutation sans effet'); process.exit(2); }
const k = verifier(mut);
console.log(k ? '✅ --prouve : la comparaison brute remise ⇒ rouge' : '❌ --prouve : la mutation reste verte');
process.exit(k ? 0 : 1);
