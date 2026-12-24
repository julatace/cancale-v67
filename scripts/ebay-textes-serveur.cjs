// ════════════════════════════════════════════════════════════════════════════
// LES MESSAGES DE LA ROUTE eBAY, AVEC LEUR CODE (24 déc., lot ebay-traduction)
// eBay ouvre à des vendeurs de toute l'Europe : un message d'échec de la route (`api/ebay.js`, `api/_lib/ebay*.js`) doit
// se lire dans SA langue. La route écrit ses phrases en français (elles restent la source) ; ce script les relève dans le
// code — valeur d'un champ `error`, phrase passée à `echec(...)` — et refabrique :
//   · api/_lib/ebay-textes.js : { phrase → code } ; la route pose `codeTexte` sur toute réponse d'échec dont la phrase y
//     est (`avecCodeTexte`, api/ebay.js `resAvecQuota`) ;
//   · src/i18n/langues/fr/ebayServeur.js : la clé `ebs.<code>` = la phrase, mot pour mot (l'app la traduit par tr()).
// Un code déjà donné ne change jamais (relu dans l'ancienne table) ; une phrase disparue du code sort de la table.
// Les traductions (en, es, it, de) s'écrivent à la main dans src/i18n/langues/<l>/ebayServeur.js.
//   node scripts/ebay-textes-serveur.cjs            réécrit les deux fichiers
//   node scripts/ebay-textes-serveur.cjs --verifier  rend 1 si un fichier n'est pas à jour (scripts/audit-ebay-textes-serveur.cjs)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
let parser; try { parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
const R = process.env.TEXTES_RACINE || path.join(__dirname, '..');
const TABLE = path.join(R, 'api', '_lib', 'ebay-textes.js');
const FR = path.join(R, 'src', 'i18n', 'langues', 'fr', 'ebayServeur.js');

function sources() {
  const d = path.join(R, 'api', '_lib');
  return ['api/ebay.js', ...fs.readdirSync(d).filter((f) => /^ebay.*\.js$/.test(f) && f !== 'ebay-textes.js').sort().map((f) => 'api/_lib/' + f)];
}
const estPhrase = (s) => typeof s === 'string' && /\s/.test(s) && /[a-zà-ÿ]{3}/i.test(s) && s.trim().length >= 8;
function releve() {
  const vus = [];
  const vis = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((x) => vis(x, f)); return; } if (typeof n.type === 'string') f(n); for (const k of Object.keys(n)) if (!['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments', 'extra'].includes(k) && n[k] && typeof n[k] === 'object') vis(n[k], f); };
  const feuilles = (x, out) => { if (!x) return out; if (x.type === 'StringLiteral') out.push(x.value); else if (x.type === 'ConditionalExpression') { feuilles(x.consequent, out); feuilles(x.alternate, out); } else if (x.type === 'LogicalExpression') { feuilles(x.left, out); feuilles(x.right, out); } return out; };
  for (const rel of sources()) {
    const ast = parser.parse(fs.readFileSync(path.join(R, rel), 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
    vis(ast.program, (n) => {
      if (n.type === 'ObjectProperty' && n.key && (n.key.name === 'error' || n.key.value === 'error')) for (const s of feuilles(n.value, [])) if (estPhrase(s)) vus.push(s);
      if (n.type === 'CallExpression' && n.callee && n.callee.type === 'Identifier' && n.callee.name === 'echec') for (const a of n.arguments) for (const s of feuilles(a, [])) if (estPhrase(s)) vus.push(s);
    });
  }
  return [...new Set(vus)];
}
function lireTable() { try { const s = fs.readFileSync(TABLE, 'utf8'); const m = s.match(/export const CODES_TEXTE_EBAY = Object\.freeze\((\{[\s\S]*?\})\);/); return m ? JSON.parse(m[1]) : {}; } catch (_) { return {}; } }
const slug = (t) => { const m = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter((x) => x.length > 2 && !/^(les|des|une|pour|avec|sur|dans|que|qui|est|pas|ton|tes|the|and|par|son|ses|aux|mais|elle|rien|ete|ebay|vrm)$/i.test(x)).slice(0, 4); return m.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase())).join('') || 'msg'; };
function fabriquer() {
  const avant = lireTable(); const phrases = releve(); const table = {}; const pris = new Set();
  for (const p of phrases) if (avant[p]) { table[p] = avant[p]; pris.add(avant[p]); }
  for (const p of phrases) if (!table[p]) { const b = slug(p); let k = b, i = 2; while (pris.has(k)) k = b + (i++); pris.add(k); table[p] = k; }
  const tri = Object.fromEntries(Object.entries(table).sort((a, b) => (a[1] < b[1] ? -1 : 1)));
  const tTable = `// FABRIQUÉ par scripts/ebay-textes-serveur.cjs — ne pas modifier à la main (le relancer après avoir changé une phrase).\n// La phrase française d'un échec de la route eBay → son code. La route pose \`codeTexte\` ; l'app affiche \`tr('ebs.' + code)\`\n// dans la langue du vendeur (src/ebay/erreurServeur.js). Pur : aucun import.\nexport const CODES_TEXTE_EBAY = Object.freeze(${JSON.stringify(tri, null, 1)});\n// La réponse d'échec, son code posé (une phrase inconnue de la table : rien ne change).\nexport function avecCodeTexte(corps) {\n  if (!corps || typeof corps !== 'object' || corps.ok !== false || typeof corps.error !== 'string' || corps.codeTexte) return corps;\n  const c = Object.prototype.hasOwnProperty.call(CODES_TEXTE_EBAY, corps.error) ? CODES_TEXTE_EBAY[corps.error] : null;\n  return c ? { ...corps, codeTexte: c } : corps;\n}\n`;
  const fr = Object.fromEntries(Object.entries(tri).map(([p, c]) => ['ebs.' + c, p]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  const tFr = `// fr · FABRIQUÉ par scripts/ebay-textes-serveur.cjs — les phrases d'échec de la route eBay, mot pour mot (la source est le\n// code du serveur). Les autres langues : src/i18n/langues/<l>/ebayServeur.js, écrites à la main.\nexport default ${JSON.stringify(fr, null, 2)};\n`;
  return { tTable, tFr, n: phrases.length };
}
if (require.main === module) {
  const { tTable, tFr, n } = fabriquer();
  if (process.argv.includes('--verifier')) {
    const ok = (() => { try { return fs.readFileSync(TABLE, 'utf8') === tTable && fs.readFileSync(FR, 'utf8') === tFr; } catch (_) { return false; } })();
    console.log(ok ? `✅ ${n} phrases, table et français à jour` : '❌ api/_lib/ebay-textes.js ou fr/ebayServeur.js pas à jour : node scripts/ebay-textes-serveur.cjs');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(TABLE, tTable); fs.writeFileSync(FR, tFr); console.log(`${n} phrases écrites`);
}
module.exports = { fabriquer, releve };
