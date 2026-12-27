// REFONTE DE L'ORDINATEUR (26 déc.) — AUCUNE FONCTIONNALITÉ PERDUE : compare les boutons, menus, champs, onglets et colonnes relevés AVANT
// et APRÈS (un fichier .txt par écran, écrit par le relevé d'inventaire). Sortie 1 si un libellé d'avant n'est plus nulle part.
//   node scripts/bancs/outils/comparer-inventaire.cjs <avant> <après>
'use strict';
const fs = require('fs'), path = require('path');
const [, , A, B] = process.argv;
const norme = (s) => s.replace(/^(#|col|sw|champ)\s+/, '').replace(/[\d\u00a0\u202f.,€%]+/g, ' ').replace(/[↕↓↑›▾⌄⌃·—–-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const lire = (f) => fs.readFileSync(f, 'utf8').split('--- TEXTE')[0].split('\n').flatMap((l) => (l.startsWith('===') ? [] : /^\s*►/.test(l) ? l.replace(/^\s*►\s*/, '').split(/ → | \| /) : [l])).map((l) => [norme(l), l.trim()]).filter(([n]) => n.length > 1);
const tout = new Set(fs.readdirSync(B).filter((f) => f.endsWith('.txt')).flatMap((f) => lire(path.join(B, f)).map(([n]) => n)));
let perdus = 0;
for (const f of fs.readdirSync(A).filter((x) => x.endsWith('.txt'))) {
  const ap = path.join(B, f); const ici = fs.existsSync(ap) ? new Set(lire(ap).map(([n]) => n)) : null;
  if (!ici) { console.log('??', f, 'pas relevé après'); continue; }
  const vus = new Set();
  for (const [n, brut] of lire(path.join(A, f))) { if (vus.has(n) || ici.has(n)) continue; vus.add(n);
    if (/^(actions pour|cocher) /.test(n)) continue;   // un par article : le même menu
    const ailleurs = tout.has(n); if (!ailleurs) perdus++;
    console.log(ailleurs ? '→ ailleurs' : '❌ PERDU', f.replace('.txt', ''), '·', brut.slice(0, 110)); }
}
console.log(perdus ? `❌ ${perdus} libellé(s) à retrouver` : '✅ rien de perdu'); process.exit(perdus ? 1 : 0);
