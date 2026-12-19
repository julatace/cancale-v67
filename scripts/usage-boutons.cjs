// ════════════════════════════════════════════════════════════════════════════
//  LA LISTE FERMÉE DES BOUTONS MESURÉS (18 déc. 2026, lot pilotage-admin)
// ════════════════════════════════════════════════════════════════════════════
// Le Pilotage du propriétaire dit quels boutons sont touchés — et lesquels ne le sont JAMAIS. Pour
// que « jamais » ait un sens, il faut la liste de TOUS les boutons repérables ; pour que rien d'autre
// ne sorte de l'appareil, il faut une liste FERMÉE. Les deux viennent du CODE, jamais d'un texte :
//   · `data-geste="x"`                 ⇒ « geste:x »
//   · `'data-n-plus-entree': 'x'`      ⇒ « plus:x »      (le disque « + »)
//   · `data-reglage-x`                 ⇒ « reglage:x »   (une rangée de Paramètres)
//   · `cle: 'x'` dans un fichier qui rend `<Actions` ou `<Rangee … actions` ⇒ « action:x »
// `node scripts/usage-boutons.cjs` vérifie que src/usage/boutons.js est À JOUR (rouge sinon) ;
// `--ecrire` le refabrique. Une clé hors de cette liste est jetée par l'appareil ET par le serveur.
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src');
const CIBLE = path.join(SRC, 'usage', 'boutons.js');
const fichiers = [];
(function marche(d) { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) { if (n.name !== 'i18n' && n.name !== 'usage') marche(p); } else if (/\.(jsx?|mjs)$/.test(n.name)) fichiers.push(p); } })(SRC);
const cles = new Set();
const ok = (s) => s.length >= 3 && s.length <= 40 && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(s);
for (const f of fichiers.sort()) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/data-geste="([a-z0-9-]+)"/g)) if (ok(m[1])) cles.add('geste:' + m[1]);
  for (const m of t.matchAll(/'data-n-plus-entree':\s*'([a-z0-9-]+)'/g)) if (ok(m[1])) cles.add('plus:' + m[1]);
  for (const m of t.matchAll(/['"]?data-reglage-([a-z0-9-]+)['"]?\s*[:=]/g)) if (ok(m[1])) cles.add('reglage:' + m[1]);
  if (/<Actions\b/.test(t)) for (const m of t.matchAll(/\{\s*cle:\s*'([a-z0-9-]+)'/g)) if (ok(m[1])) cles.add('action:' + m[1]);
}
const liste = [...cles].sort();
const texte = `// FABRIQUÉ par scripts/usage-boutons.cjs --ecrire — NE PAS MODIFIER À LA MAIN.\n// La liste FERMÉE des boutons que la mesure d'usage peut compter (src/usage/regle.js).\nexport const BOUTONS_USAGE = Object.freeze(${JSON.stringify(liste, null, 0).replace(/","/g, '", "')});\n`;
if (process.argv.includes('--ecrire')) { fs.writeFileSync(CIBLE, texte); console.log(`OK  src/usage/boutons.js écrit : ${liste.length} boutons`); process.exit(0); }
const actuel = fs.existsSync(CIBLE) ? fs.readFileSync(CIBLE, 'utf8') : '';
if (actuel !== texte) { console.log(`KO  src/usage/boutons.js n'est pas à jour (${liste.length} boutons dans le code) — lance : node scripts/usage-boutons.cjs --ecrire`); process.exit(1); }
console.log(`OK  src/usage/boutons.js à jour : ${liste.length} boutons`);
