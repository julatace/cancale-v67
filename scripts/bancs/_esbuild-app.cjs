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
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const EXTERNES_APP = ['/brands/*', '/modeles/*'];
const avecExternes = (o) => (o && typeof o === 'object' ? { ...o, external: [...new Set([...(Array.isArray(o.external) ? o.external : []), ...EXTERNES_APP])] } : o);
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
module.exports.avecExternes = avecExternes;
