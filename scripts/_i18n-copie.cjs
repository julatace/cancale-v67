// (17 déc., traductions-17dec) Un audit qui COPIE des modules de src/ dans un dossier à part : depuis que les formats
// suivent la langue (`localeCourante()`), ces modules importent ./i18n/index.js. `copierI18n(dossierSrc)` y pose le vrai
// module de la langue (et la partie française de l'accueil qu'il importe) : la langue y est le français, comme dans l'app
// sans choix. Rien d'autre n'est copié.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
function copierI18n(dossierSrc) {
  fs.mkdirSync(path.join(dossierSrc, 'i18n', 'langues'), { recursive: true });
  fs.copyFileSync(path.join(R, 'src/i18n/index.js'), path.join(dossierSrc, 'i18n/index.js'));
  fs.copyFileSync(path.join(R, 'src/i18n/langues/fr-accueil.js'), path.join(dossierSrc, 'i18n/langues/fr-accueil.js'));
}
module.exports = { copierI18n };
