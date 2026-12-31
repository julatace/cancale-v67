// Recopie la règle « la cotisation retenue par la plateforme, lue » (src/retenueLue.js, son SEUL propriétaire, §11) dans l'extension
// (`<retenue-regle>` de vinted-sync-extension/background.js), enfermée dans une fonction (aucun nom ne fuit dans le service worker).
// Jamais modifiée à la main : `node scripts/recopier-retenue-extension.cjs`. `--verifier` : rend 1 si la copie n'est plus la bonne.
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..'), SRC = path.join(RACINE, 'src', 'retenueLue.js'), BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const D = '// <retenue-regle>', F = '// </retenue-regle>';
function fabriquer(src) {
  const a = src.lastIndexOf(D), b = src.indexOf(F, a); if (a < 0 || b < a) throw new Error('src/retenueLue.js : bornes introuvables');
  return `${D} — COPIE FABRIQUÉE de src/retenueLue.js par scripts/recopier-retenue-extension.cjs (ne pas modifier à la main)\nconst RETENUE = (() => {\n${src.slice(a + D.length, b).trim()}\nreturn { RET_DEBUT, retenueDansJson, retenueDansTexte, cotisationsDansJson, cotisationsDansTexte, RET_PAGE };\n})();\n${F}`;
}
function bloc(bg) { const a = bg.indexOf(D + ' — COPIE'), b = bg.indexOf(F, a); return a < 0 || b < a ? null : { a, b: b + F.length, texte: bg.slice(a, b + F.length) }; }
module.exports = { fabriquer, bloc };
if (require.main === module) {
  const voulu = fabriquer(fs.readFileSync(SRC, 'utf8')), bg = fs.readFileSync(BG, 'utf8'), x = bloc(bg);
  if (process.argv.includes('--verifier')) { const ok = !!x && x.texte === voulu; console.log(ok ? '✅ <retenue-regle> : la copie de l’extension est celle de src/retenueLue.js' : '❌ <retenue-regle> : copie absente ou périmée — node scripts/recopier-retenue-extension.cjs'); process.exit(ok ? 0 : 1); }
  if (!x) throw new Error('background.js : bloc <retenue-regle> introuvable');
  fs.writeFileSync(BG, bg.slice(0, x.a) + voulu + bg.slice(x.b)); console.log('recopié');
}
