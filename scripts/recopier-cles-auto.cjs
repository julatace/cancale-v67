#!/usr/bin/env node
// scripts/recopier-cles-auto.cjs — recopie la liste fermée des automatismes (src/automatisations/cles.js, `CLES_AUTO`)
// dans l'extension, entre les balises `// <cles-auto>` et `// </cles-auto>` de vinted-sync-extension/background.js.
// Jamais à la main (13 déc., automatismes clairs). `--verifie` : rend 1 si la copie diffère (utilisé par l'audit).
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src/automatisations/cles.js');
const BG = path.join(RACINE, 'vinted-sync-extension/background.js');

async function clesDeLApp() {
  const m = await import('file://' + SRC);
  if (!Array.isArray(m.CLES_AUTO) || !m.CLES_AUTO.length) throw new Error('CLES_AUTO absent de ' + SRC);
  return m.CLES_AUTO.map((x) => ({ cle: String(x.cle), groupe: String(x.groupe || '') }));
}
function bloc(cles) {
  return '// <cles-auto> — COPIE refabriquée par scripts/recopier-cles-auto.cjs depuis src/automatisations/cles.js : ne pas modifier ici.\n'
    + 'const CLES_AUTO = Object.freeze(' + JSON.stringify(cles.map((x) => x.cle)) + ');\n'
    + 'const CLES_AUTO_GROUPES = Object.freeze(' + JSON.stringify(Object.fromEntries(cles.map((x) => [x.cle, x.groupe]))) + ');\n'
    + '// </cles-auto>';
}
const RE = /\/\/ <cles-auto>[\s\S]*?\/\/ <\/cles-auto>/;
async function main() {
  const verifie = process.argv.includes('--verifie');
  const cles = await clesDeLApp();
  const src = fs.readFileSync(BG, 'utf8');
  if (!RE.test(src)) { console.error('balises <cles-auto> absentes de background.js'); process.exit(2); }
  const neuf = src.replace(RE, bloc(cles));
  if (verifie) { if (neuf !== src) { console.error('copie <cles-auto> différente de src/automatisations/cles.js — lancer node scripts/recopier-cles-auto.cjs'); process.exit(1); } console.log('copie <cles-auto> identique (' + cles.length + ' clés)'); return; }
  if (neuf !== src) fs.writeFileSync(BG, neuf);
  console.log((neuf !== src ? 'recopiée' : 'déjà à jour') + ' : ' + cles.length + ' clés');
}
main().catch((e) => { console.error(e.message || e); process.exit(2); });
