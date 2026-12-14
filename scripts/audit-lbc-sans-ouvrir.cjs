// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « PAS DE LIEN OUVRIR À CÔTÉ D'UN COMPTE LEBONCOIN » (10 déc.) — Julien : « enlève à côté de compte lbc le lien ouvrir
//  car si c'est pas le même navigateur ça sert à rien ».
//  La carte d'un compte Leboncoin (src/ecrans/Reglages.jsx, ComptesAutresSites, montrée dans Paramètres → Comptes et dans la
//  page d'un compte de « Mes comptes », téléphone et ordinateur) ne porte plus d'`action` : aucun lien vers leboncoin.fr à côté
//  du compte. Les autres liens restent (Vestiaire, groupe vide, gestes de réparation d'un compte à relire).
//    node scripts/audit-lbc-sans-ouvrir.cjs        (RACINE=<arbre> pour juger un autre arbre)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
const src = fs.readFileSync(path.join(RACINE, 'src/ecrans/Reglages.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const defauts = [];
const i = src.indexOf("groupe('leboncoin'");
if (i < 0) defauts.push('le groupe Leboncoin de ComptesAutresSites est introuvable');
else {
  const j = src.indexOf("groupe('ebay'", i);
  const bloc = src.slice(i, j > i ? j : i + 1500);
  if (!/<CarteCompteLie[^>]*plateforme="leboncoin"/.test(bloc)) defauts.push('la carte du compte Leboncoin est introuvable');
  if (/\baction=\{/.test(bloc)) defauts.push('la carte d’un compte Leboncoin porte encore une action (le lien « Ouvrir »)');
  if (/leboncoin\.fr|URL_SITE_COMPTE|ouvrir\(/.test(bloc)) defauts.push('un lien vers leboncoin.fr reste à côté du compte Leboncoin');
}
// Le lien de Vestiaire reste (seul Leboncoin est retiré).
if (!/plateforme="vestiaire"[\s\S]{0,300}action=\{ouvrir\('vestiaire'\)\}/.test(src)) defauts.push('le lien « Ouvrir » de Vestiaire a disparu (seul Leboncoin devait partir)');
for (const d of defauts) console.log('❌ ' + d);
console.log(defauts.length ? `\n❌ ${defauts.length} défaut(s)` : '✅ aucun lien « Ouvrir » à côté d’un compte Leboncoin (Vestiaire garde le sien)');
process.exit(defauts.length ? 1 : 0);
