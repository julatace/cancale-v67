#!/usr/bin/env node
// Refabrique src/ebay/arbreVinted.js depuis scripts/fixtures/arbre-vinted.txt (arbre public de Vinted, aucune donnée personnelle).
//   node scripts/arbre-vinted-module.cjs            écrit le module
//   node scripts/arbre-vinted-module.cjs --verifie  échoue si le module n'est pas celui de la fixture
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..'); const CIBLE = path.join(R, 'src/ebay/arbreVinted.js');
const lignes = fs.readFileSync(path.join(R, 'scripts/fixtures/arbre-vinted.txt'), 'utf8').split('\n').filter((l) => /^\d+\|\d+\|./.test(l));
const sortie = `// FABRIQUÉ par scripts/arbre-vinted-module.cjs — ne pas modifier à la main.
// L'arbre PUBLIC des catégories de Vinted (${lignes.length} catégories, lu le 2 déc. 2026) : « identifiant|parent|titre ». Il dit le chemin d'une
// catégorie (« Femmes > Vêtements > Robes ») sans relire la base (§4.4 : \`vinted_catalogue\` pèse ~550 Ko). Une catégorie plus récente
// que lui n'y est pas ⇒ '' : l'appelant lit alors \`vinted_catalogue\`, ou le chemin écrit sur la fiche.
const LIGNES = ${JSON.stringify(lignes.join('\n')).replace(/`/g, '\\`')};
let noeuds = null;
const lire = () => { if (!noeuds) { noeuds = new Map(); for (const l of LIGNES.split('\\n')) { const a = l.indexOf('|'), b = l.indexOf('|', a + 1); noeuds.set(l.slice(0, a), [l.slice(a + 1, b), l.slice(b + 1)]); } } return noeuds; };
export function cheminArbreVinted(id) {
  const m = lire(), out = []; let k = String(id == null ? '' : id), garde = 0;
  while (m.has(k) && garde++ < 12) { const [p, t] = m.get(k); out.unshift(t.trim()); k = p; }
  return out.join(' > ');
}
// Toutes les FEUILLES : [{ id, chemin }] (l'audit passe chacune).
export function feuillesArbreVinted() {
  const m = lire(), parents = new Set([...m.values()].map(([p]) => p));
  return [...m.keys()].filter((id) => !parents.has(id)).map((id) => ({ id, chemin: cheminArbreVinted(id) }));
}
`;
if (process.argv.includes('--verifie')) { const ok = fs.existsSync(CIBLE) && fs.readFileSync(CIBLE, 'utf8') === sortie; console.log(ok ? '✅ arbre Vinted à jour' : '❌ arbre Vinted : relance scripts/arbre-vinted-module.cjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(CIBLE, sortie); console.log(`✅ ${lignes.length} catégories · ${sortie.length} octets`);
