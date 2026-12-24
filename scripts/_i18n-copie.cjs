// (17 déc., traductions-17dec) Un audit qui COPIE des modules de src/ dans un dossier à part : depuis que les formats
// suivent la langue (`localeCourante()`), ces modules importent ./i18n/index.js. `copierI18n(dossierSrc)` y pose le vrai
// module de la langue (et la partie française de l'accueil qu'il importe) : la langue y est le français, comme dans l'app
// sans choix. Rien d'autre n'est copié.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
function copierI18n(dossierSrc) {
  fs.mkdirSync(path.join(dossierSrc, 'i18n', 'langues'), { recursive: true });
  // (24 déc., ebay-lancement) index.js lit « eBay ouvert à tous ? » chez le serveur (../../api/_lib/plateformes-ouvertes.js) : dans
  // la copie, cet import pointe sur le VRAI module (chemin absolu) — rien n'est simulé, la liste ouverte est celle du dépôt.
  const { pathToFileURL } = require('url');
  const idx = fs.readFileSync(path.join(R, 'src/i18n/index.js'), 'utf8')
    .replace(/(['"])\.\.\/\.\.\/api\/_lib\/([\w-]+\.js)\1/g, (m, q, nom) => q + pathToFileURL(path.join(R, 'api', '_lib', nom)).href + q);
  fs.writeFileSync(path.join(dossierSrc, 'i18n/index.js'), idx);
  fs.copyFileSync(path.join(R, 'src/i18n/langues/fr-accueil.js'), path.join(dossierSrc, 'i18n/langues/fr-accueil.js'));
}
// (24 déc.) Pour les audits qui copient i18n eux-mêmes : réécrit, dans la COPIE de index.js, l'import du serveur
// (../../api/_lib/…) vers le vrai module du dépôt. `fichier` : le chemin de la copie de index.js.
function pointerServeurI18n(fichier) {
  const { pathToFileURL } = require('url');
  const t = fs.readFileSync(fichier, 'utf8');
  fs.writeFileSync(fichier, t.replace(/(['"])\.\.\/\.\.\/api\/_lib\/([\w-]+\.js)\1/g, (m, q, nom) => q + pathToFileURL(path.join(R, 'api', '_lib', nom)).href + q));
}
module.exports = { copierI18n, pointerServeurI18n };
