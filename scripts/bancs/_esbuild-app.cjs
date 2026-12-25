// ════════════════════════════════════════════════════════════════════════════
//  ESBUILD POUR LES BANCS QUI EMPAQUETTENT UN MORCEAU DE L'APP (1er déc.)
//
//  Le CSS de l'app nomme des fichiers de `public/` par leur ADRESSE (`url("/brands/vinted.svg")` dans
//  src/natif/logo-site.css depuis le 20 nov., `/modeles/…`) : Vite les laisse tels quels, esbuild cherche à les résoudre
//  sur le disque et ÉCHOUE (« Could not resolve "/brands/vinted.svg" »). Chaque banc posait (ou oubliait) son propre
//  `external: ['/brands/*']` : 5 bancs ne se construisaient plus sur main (actions-extension, annonces-egalite,
//  app-tableaux, aujourdhui-natif, publier-agent). Ici, UNE règle : `require('./_esbuild-app.cjs')(cheminEsbuild)` rend
//  esbuild dont `build` / `buildSync` / `context` ajoutent ces adresses aux externes du banc (jamais ne retirent rien).
//  Une adresse externe reste une adresse : le banc qui veut le vrai dessin sert `public/brands/*` (voir en-attente.cjs).
//
//  (24 déc., paires-dorment) LA MÊME RÈGLE pour deux choses que Vite/Rollup savent faire et pas esbuild, découvertes quand
//  un écran (src/natif/ecrans/AnnoncesCartes.jsx) a importé src/etiquetage/numeroManuelApp.js → src/App.jsx, tirant TOUT App
//  dans les bancs qui montent Annonces (paires-dorment, annonces-egalite…) :
//   · `import … from "…/001-multi-utilisateurs.sql?raw"` (src/ecrans/Reglages.jsx) : Vite traite `?raw` nativement, esbuild
//     n'a « pas de loader pour .sql » → on ajoute `.sql` en `text` (le `?raw` est ignoré, le fichier devient une chaîne) ;
//   · `import crypto from "crypto"` (api/_lib/ebay-signature.js, atteint par un chunk PARESSEUX d'ImpayesFraisEbay) : le vrai
//     build NE le garde PAS (Rollup élague les fonctions de signature, jamais appelées côté client, donc l'import de crypto).
//     esbuild échoue dès la RÉSOLUTION, AVANT d'élaguer → on marque les modules natifs de Node en externes (comme Rollup les
//     laisse hors du paquet). Sûr à l'exécution : le module n'est évalué que si on ouvre ce chunk paresseux, ce qu'aucun banc
//     ne fait en montant Annonces. UNE règle, additive (un loader déjà posé par le banc gagne, rien n'est retiré).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const EXTERNES_APP = ['/brands/*', '/modeles/*'];
// (24 déc.) Modules natifs de Node que des fichiers serveur (api/_lib/*) importent et que le vrai build laisse hors du paquet.
const NATIFS_NODE = ['crypto', 'node:crypto'];
// (24 déc.) Les loaders que le vrai build sait déduire et pas esbuild — ajoutés seulement si le banc ne les a pas déjà posés.
const LOADERS_APP = { '.sql': 'text' };
const avecExternes = (o) => {
  if (!o || typeof o !== 'object') return o;
  const external = [...new Set([...(Array.isArray(o.external) ? o.external : []), ...EXTERNES_APP, ...NATIFS_NODE])];
  // le loader du banc gagne : on n'ajoute que les clés absentes (ex. `.sql`), jamais on n'écrase `.svg`/`.woff2`…
  const loader = { ...LOADERS_APP, ...(o.loader && typeof o.loader === 'object' ? o.loader : {}) };
  return { ...o, external, loader };
};
function esbuildApp(chemin) {
  const e = require(chemin || 'esbuild');
  // Les exports d'esbuild sont des accesseurs en lecture seule : une copie, dont trois fonctions sont enveloppées.
  return { ...e,
    build: (o, ...r) => e.build(avecExternes(o), ...r),
    buildSync: (o, ...r) => e.buildSync(avecExternes(o), ...r),
    context: (o, ...r) => e.context(avecExternes(o), ...r) };
}
module.exports = esbuildApp;
module.exports.EXTERNES_APP = EXTERNES_APP;
module.exports.NATIFS_NODE = NATIFS_NODE;
module.exports.LOADERS_APP = LOADERS_APP;
module.exports.avecExternes = avecExternes;
