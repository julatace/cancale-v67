// AUDIT — Solo : « choisis le compte qui vend » ne se demande qu'à partir de DEUX comptes sur la plateforme,
// Vinted compris (19 déc., clic-partout).   node scripts/audit-solo-bandeau-un-compte.cjs [--prouve]
// Trouvé par le banc clic-partout (MODE=profils) : un vendeur Solo Leboncoin seul (aucun compte Vinted) ou à UN compte
// Vinted voyait sur CHAQUE écran « Ton offre Solo : choisis le compte qui vend » — un seul compte vend forcément, et
// aucun compte n'a rien à choisir (§2.10 : pas de carte de reproche récurrente). La règle `plateformesAChoisir`
// (src/abonnement/PlansSoloPro.jsx) est EXÉCUTÉE ici (extraite du fichier, ses deux voisines avec elle) :
//   1. Solo, 0 compte Vinted ⇒ Vinted pas demandé ; 2. 1 compte ⇒ pas demandé ; 3. 2 comptes sans choix ⇒ demandé ;
//   4. 2 comptes, choix posé ⇒ pas demandé ; 5. nombre pas su ⇒ demandé (comme avant) ; 6. Pro ⇒ rien ;
//   7. Leboncoin à 2 comptes sans choix ⇒ demandé, à 1 compte ⇒ pas demandé ; 8. le bandeau passe le nombre de comptes.
'use strict';
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '..', 'src', 'abonnement', 'PlansSoloPro.jsx');
const bloc = (src, tete) => { const i = src.indexOf(tete); if (i < 0) return null; let p = src.indexOf('{', i), n = 0; for (let j = p; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(i, j + 1); } } return null; };
function juger(src) {
  const ko = []; const dit = (ok, m) => { if (!ok) ko.push(m); };
  const f = bloc(src, 'export function plateformesAChoisir'), c = bloc(src, 'export function choixDe');
  dit(!!f && !!c, '0 plateformesAChoisir et choixDe trouvées');
  if (!f || !c) return ko;
  let fn;
  try { fn = new Function('PLATEFORMES_SOLO', 'idCompteVendeur', (c + '\n' + f).replace(/export /g, '') + '\nreturn plateformesAChoisir;')(['leboncoin', 'ebay', 'vestiaire'], (p, id) => (id ? String(id) : '')); } catch (e) { dit(false, '0 la règle se compile : ' + e.message); return ko; }
  const solo = { plan: 'solo' }, l = (n) => ({ leboncoin: { comptes: Array.from({ length: n }, (_, i) => ({ id: 'l' + i })) } });
  dit(!fn(solo, l(1), 0).includes('vinted'), '1 Solo sans aucun compte Vinted ⇒ Vinted pas demandé');
  dit(!fn(solo, {}, 1).includes('vinted'), '2 Solo à UN compte Vinted ⇒ pas demandé');
  dit(fn(solo, {}, 2).includes('vinted'), '3 Solo à deux comptes Vinted sans choix ⇒ demandé');
  dit(!fn({ plan: 'solo', compteVendeur: { uid: '7' } }, {}, 2).includes('vinted'), '4 choix posé ⇒ pas demandé');
  dit(fn(solo, {}, undefined).includes('vinted'), '5 nombre pas su ⇒ demandé comme avant');
  dit(fn({ plan: 'pro' }, l(3), 3).length === 0, '6 Pro ⇒ rien');
  dit(fn(solo, l(2), 0).includes('leboncoin') && !fn(solo, l(1), 0).includes('leboncoin'), '7 Leboncoin : demandé à 2 comptes, pas à 1');
  const sans = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  dit(/plateformesAChoisir\(\s*x\s*,\s*autres\s*,\s*Array\.isArray\(comptes\)\s*\?\s*comptes\.length/.test(sans), '8 le bandeau passe le nombre de comptes Vinted');
  return ko;
}
const src = fs.readFileSync(F, 'utf8');
if (process.argv.includes('--prouve')) {
  const M = [
    ['Vinted toujours demandé', (s) => s.replace('if (nV >= 2 && !choixDe', 'if (!choixDe')],
    ['seuil à 1', (s) => s.replace('nV >= 2 &&', 'nV >= 1 &&')],
    ['pas su ⇒ muet', (s) => s.replace(': 2;\n', ': 0;\n')],
    ['bandeau sans le nombre', (s) => s.replace(/plateformesAChoisir\(x, autres, Array\.isArray\(comptes\) \? comptes\.length : null\)/, 'plateformesAChoisir(x, autres)')],
  ];
  let bon = juger(src).length === 0; console.log(bon ? 'vert sur le code' : 'ROUGE sur le code : ' + juger(src).join(' · '));
  for (const [n, m] of M) { const s2 = m(src); const r = s2 === src ? ['mutation inopérante'] : juger(s2); const rouge = r.length > 0 && !(r.length === 1 && r[0] === 'mutation inopérante'); console.log((rouge ? 'rouge ✓ ' : 'VERT ✗ ') + n + (rouge ? ' — ' + r[0] : '')); if (!rouge) bon = false; }
  process.exit(bon ? 0 : 1);
}
const ko = juger(src);
for (const m of ko) console.log('✗ ' + m);
console.log(ko.length ? `${ko.length} défaut(s)` : '✓ audit-solo-bandeau-un-compte : 8 contrôles verts');
process.exit(ko.length ? 1 : 0);
