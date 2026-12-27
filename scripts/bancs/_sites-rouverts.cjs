// (27 déc. 2026, Julien, compte propriétaire : Leboncoin et Vestiaire Collective ne doivent plus être PROPOSÉS) Le code qui publie vers
// ces deux sites RESTE, pour leur réouverture : un banc qui l'exécute joue donc la réouverture — la constante PLATEFORMES_POUR_TOUS avec
// les quatre sites, exactement le geste qui les rouvrira — et rien d'autre. La règle du JOUR (Vinted et eBay seuls) se juge à part,
// sans ce module (audit-sites-proposes, et la passe « du jour » de chaque banc).
// Un greffon esbuild, pour les bancs qui assemblent leur page. La constante introuvable ⇒ erreur (jamais un banc qui ne rouvre rien).
'use strict';
const fs = require('fs'), path = require('path');
const AVANT = "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);";
const APRES = "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);";
const sitesRouverts = () => ({ name: 'sites-rouverts', setup(b) {
  b.onLoad({ filter: /[\\/]_lib[\\/]plateformes-ouvertes\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8');
    if (!s.includes(AVANT)) throw new Error('sites-rouverts : la constante PLATEFORMES_POUR_TOUS a changé');
    return { contents: s.replace(AVANT, APRES), loader: 'js', resolveDir: path.dirname(a.path) }; });
} });
module.exports = { sitesRouverts };
