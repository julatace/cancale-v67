// ════════════════════════════════════════════════════════════════════════════
//  UN « −0 » NE S'ÉCRIT JAMAIS (2 déc., chasse aux bugs n°2) — §4.12.
//  `monnaie()` et `nombre()` de src/i18n/index.js (58 écrans : eBay, vue du
//  comptable, Argent, retours…) passaient la valeur telle quelle à Intl, qui
//  écrit « -0,00 € » pour −0 ET pour un reste de calcul flottant
//  (45,3 − 40,1 − 5,2 = −4,4·10⁻¹⁵, une somme qui contient un remboursement).
//  `montant()` (src/format.js) le gardait déjà ; ces deux-là non.
//   Z1. monnaie(−0), monnaie(reste flottant), monnaie(−0,004), monnaie(−0,4 sans
//       décimales) ⇒ jamais un signe moins ; nombre(−0) ⇒ « 0 ».
//   Z2. Un vrai négatif garde son signe (−3 €, −0,01 €, −1 € arrondi) ; null ⇒ « — ».
//  EXÉCUTÉ (la vraie fonction importée). `--prouve` : chaque mutation rougit.
//  Lancer : node scripts/audit-monnaie-zero.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'zéro négatif écrit tel quel': [['src/i18n/index.js', "return (n < 0 || Object.is(n, -0)) && !/[1-9]/.test(s) ? f.format(0) : s;", 'return s;']],
  'tout négatif ramené à zéro': [['src/i18n/index.js', "return (n < 0 || Object.is(n, -0)) && !/[1-9]/.test(s) ? f.format(0) : s;", 'return n < 0 ? f.format(0) : s;']],
};
if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS);
else (async () => {
  let ko = 0, ok = 0;
  const vrai = (c, m) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m); } };
  const { monnaie, nombre } = await import('file://' + path.join(R, 'src', 'i18n', 'index.js'));
  const moins = (s) => /^[-−‑]|[-−‑]\s*\d/.test(String(s));
  const cas = [
    ['−0', monnaie(-0)],
    ['45,3 − 40,1 − 5,2', monnaie(45.3 - 40.1 - 5.2)],
    ['10,1 + (−10,1) − 1e−15', monnaie(10.1 - 10.1 - 1e-15)],
    ['−0,004', monnaie(-0.004)],
    ['−0,4 sans décimales', monnaie(-0.4, 'EUR', { maximumFractionDigits: 0 })],
    ['−0 en GBP', monnaie(-0, 'GBP')],
  ];
  for (const [nom, s] of cas) vrai(!moins(s), `Z1 ${nom} ⇒ « ${s} » (aucun signe moins)`);
  vrai(nombre(-0) === nombre(0), `Z1 nombre(−0) ⇒ « ${nombre(-0)} »`);
  const neg = [['−3', monnaie(-3)], ['−0,01', monnaie(-0.01)], ['−0,6 sans décimales', monnaie(-0.6, 'EUR', { maximumFractionDigits: 0 })]];
  for (const [nom, s] of neg) vrai(moins(s) && /[1-9]/.test(s), `Z2 un vrai négatif garde son signe : ${nom} ⇒ « ${s} »`);
  vrai(monnaie(null) === '—' && monnaie(undefined) === '—', 'Z2 pas su ⇒ « — », jamais 0');
  console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc en panne : ' + (e && e.stack || e)); process.exit(1); });
