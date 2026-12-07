// ════════════════════════════════════════════════════════════════════════════
// AUDIT DU LOT « reglages-donnees » (7 déc.) — récit : docs/passation/2026-12-07-reglages-donnees.md
//
//  A. « Bloquer définitivement » ne promet plus que le CA du compte reste : la
//     confirmation passe par tr() et sa phrase française dit que ses ventes SORTENT
//     du CA déclaré ; l'écriture morte de `vinted_ca_keep_removed` est retirée.
//  Les sections suivantes s'ajoutent bug par bug.
//
//  Racine lue : AUDIT_RACINE (défaut : le dépôt) — pour rejouer sur le code d'avant.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
let ko = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) ko++; };
// Le corps d'une fonction `const nom = async (…) => { … }` ou `function nom(…) { … }`.
const corps = (src, debut) => {
  const i = src.indexOf(debut); if (i < 0) return '';
  const a = src.indexOf('{', src.indexOf('=>', i) > 0 && src.indexOf('=>', i) < src.indexOf('{', i) + 200 ? src.indexOf('=>', i) : i);
  let n = 0;
  for (let j = a; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(a, j + 1); } }
  return '';
};

// ── A ───────────────────────────────────────────────────────────────────────
console.log('A. Bloquer définitivement : la confirmation dit la vérité sur le CA');
{
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const c = corps(reg, 'const disconnectAccount = async');
  ok(!!c, 'disconnectAccount trouvée');
  ok(!/reste dans tes statistiques/.test(c), 'plus de promesse « reste dans tes statistiques »');
  ok(!/vinted_ca_keep_removed/.test(c), 'plus d’écriture morte de vinted_ca_keep_removed');
  const m = /desc:\s*tr\(\s*'([^']+)'/.exec(c);
  ok(!!m, 'la confirmation passe par tr()');
  if (m) {
    let fr = '';
    try { fr = lire('src/i18n/langues/fr/reglagesDonnees.js'); } catch (_) {}
    const v = new RegExp('"' + m[1].replace(/\./g, '\\.') + '":\\s*"([^"]+)"').exec(fr);
    ok(!!v && /sortent/.test(v[1]) && /déclaré/.test(v[1]), 'la phrase dit que ses ventes sortent du CA déclaré');
  }
}

console.log(ko ? `\n✗ ${ko} contrôle(s) rouge(s)` : '\n✓ audit-reglages-donnees vert');
process.exit(ko ? 1 : 0);
