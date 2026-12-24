// (23 déc. 2026, sans-achat-10) Les audits qui COPIENT un module de src/ dans un dossier temporaire avant de l'importer :
// le module importe maintenant `./plancherPrix.js` (le plancher sans prix minimum, src/plancherPrix.js). Cette réécriture
// pointe l'import vers le VRAI fichier du dépôt jugé (jamais une copie modifiée) — `racine` = la racine de l'arbre jugé.
const path = require('path');
const { pathToFileURL } = require('url');
function avecPlancherAbsolu(texte, racine = path.join(__dirname, '..')) {
  const url = pathToFileURL(path.join(racine, 'src', 'plancherPrix.js')).href;
  return String(texte).replace(/from\s+(['"])(?:\.\.?\/)+plancherPrix\.js\1/g, `from '${url}'`);
}
module.exports = { avecPlancherAbsolu };
