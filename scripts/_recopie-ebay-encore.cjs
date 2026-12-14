// ═══════════════════════════════════════════════════════════════════════════
// « VENDUE AILLEURS, ENCORE EN VENTE SUR eBAY » : LA RÈGLE DE L'APP, RECOPIÉE POUR LE SERVEUR (11 déc., lot ebay-vendue-ailleurs-serveur)
//   node scripts/_recopie-ebay-encore.cjs            → vérifie (code 1 si différent)
//   node scripts/_recopie-ebay-encore.cjs --recopie  → refabrique api/_lib/ebay-encore-regle.js
// La règle a UN propriétaire, src/ebay/apresVente.js (bloc `<ebay-encore-regle>`) : le contrôle horaire, app fermée
// (api/_lib/ebay-encore-serveur.js), en exécute une copie EXACTE, refaite ici, jamais modifiée à la main (§5, le
// même principe que api/_lib/masquees-regle.js). `scripts/audit-ebay-vendue-ailleurs-serveur.cjs` exige l'identité.
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const RACINE = process.env.RECOPIE_RACINE || path.join(__dirname, '..');
const APP = path.join(RACINE, 'src', 'ebay', 'apresVente.js');
const LIB = path.join(RACINE, 'api', '_lib', 'ebay-encore-regle.js');
const DEBUT = '// <ebay-encore-regle>', FIN = '// </ebay-encore-regle>';

function blocApp() {
  const s = fs.readFileSync(APP, 'utf8');
  const i = s.indexOf(DEBUT), j = s.indexOf(FIN, i);
  if (i < 0 || j < 0) throw new Error('bloc <ebay-encore-regle> introuvable dans src/ebay/apresVente.js');
  const k = s.indexOf('\n', s.indexOf('\n', i) + 1);   // les deux lignes d'en-tête du bloc restent dans l'app
  return s.slice(k + 1, j).trimEnd() + '\n';
}
const TETE = `// api/_lib/ebay-encore-regle.js — ⚠️ NE PAS MODIFIER À LA MAIN.
// Copie EXACTE du bloc \`<ebay-encore-regle>\` de src/ebay/apresVente.js (une annonce eBay vendue ailleurs, encore
// achetable : identité seule, lecture COMPLÈTE et fraîche, « pas su » n'est jamais « retirée »), refabriquée par
// \`node scripts/_recopie-ebay-encore.cjs --recopie\` ; \`scripts/audit-ebay-vendue-ailleurs-serveur.cjs\` exige
// qu'elle soit identique et l'exécute à côté de l'originale.
// <copie>
`;
const PIED = `// </copie>
`;
const fabrique = () => TETE + blocApp() + PIED;
function copieLib() {
  if (!fs.existsSync(LIB)) return null;
  const s = fs.readFileSync(LIB, 'utf8');
  const i = s.indexOf('// <copie>\n'), j = s.indexOf('// </copie>');
  return i < 0 || j < 0 ? null : s.slice(i + 11, j);
}
module.exports = { blocApp, copieLib, fabrique, LIB };
if (require.main === module) {
  if (process.argv.includes('--recopie')) { fs.writeFileSync(LIB, fabrique()); console.log('✅ ' + path.relative(RACINE, LIB) + ' refabriqué'); }
  else { const ok = copieLib() === blocApp(); console.log(ok ? '✅ copie identique' : '❌ copie différente de src/ebay/apresVente.js — node scripts/_recopie-ebay-encore.cjs --recopie'); process.exit(ok ? 0 : 1); }
}
