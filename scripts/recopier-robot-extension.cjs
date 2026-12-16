// ════════════════════════════════════════════════════════════════════════════
//  LE PETIT ROBOT DE L'EXTENSION DANS L'APP (11 déc., robot-conseiller ; rétabli le 14 déc. pour « Reconnu par VRM », filigrane-dossiers) — une COPIE refabriquée.
//  Julien : « fais un robot qui conseille » — « Oui sur toute l'app » ; le robot DÉJÀ dessiné dans l'extension
//  (vinted-sync-extension/vrm-capte.js, 5.594 `captevol` : « il est pas mal, il donne plus d'informations »).
//  La SOURCE est le `<svg class="tete" …>` de vrm-capte.js : ce script en tire le dessin TEL QUEL (mêmes formes,
//  mêmes classes `antenne`, `crane`, `yeux`, `oeil`, `joie`) et l'écrit dans src/robot/dessin.js, que
//  src/robot/Robot.jsx dessine. `--verifie` : rouge si la copie n'est plus la source (audit-robot-conseiller).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'vinted-sync-extension', 'vrm-capte.js');
const CIBLE = path.join(RACINE, 'src', 'robot', 'dessin.js');

function extraire(src) {
  const m = /<svg class="tete" viewBox="([^"]+)" aria-hidden="true">([\s\S]*?)<\/svg>/.exec(src);
  if (!m) return null;
  // L'intérieur tel quel, lignes resserrées (les espaces de début de ligne de la source ne dessinent rien).
  const corps = m[2].split('\n').map((l) => l.trim()).filter(Boolean).join('');
  return { viewBox: m[1], corps };
}
function fabriquer(d) {
  return `// src/robot/dessin.js — COPIE refabriquée du robot de l'extension (vinted-sync-extension/vrm-capte.js, <svg class="tete">)\n`
    + `// par scripts/recopier-robot-extension.cjs. NE PAS MODIFIER À LA MAIN : changer le dessin dans l'extension, puis relancer.\n`
    + `export const ROBOT_VIEWBOX = ${JSON.stringify(d.viewBox)};\n`
    + `export const ROBOT_CORPS = ${JSON.stringify(d.corps)};\n`;
}
const d = extraire(fs.readFileSync(SOURCE, 'utf8'));
if (!d) { console.log('❌ recopier-robot-extension : le <svg class="tete"> de vrm-capte.js est introuvable'); process.exit(1); }
const attendu = fabriquer(d);
if (process.argv.includes('--verifie')) {
  const ok = fs.existsSync(CIBLE) && fs.readFileSync(CIBLE, 'utf8') === attendu;
  console.log(ok ? '✅ robot : src/robot/dessin.js est la copie du robot de l’extension' : '❌ robot : src/robot/dessin.js n’est plus la copie de vrm-capte.js — node scripts/recopier-robot-extension.cjs');
  process.exit(ok ? 0 : 1);
}
fs.mkdirSync(path.dirname(CIBLE), { recursive: true });
fs.writeFileSync(CIBLE, attendu);
console.log('robot recopié : src/robot/dessin.js');
