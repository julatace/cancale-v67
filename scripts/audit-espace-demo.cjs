// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ESPACE DÉMO EST INVISIBLE POUR UN COMPTE QUI N'EST PAS PROPRIÉTAIRE (5 déc., audit-site-3)
//  La règle de propriétaire est celle de l'app (`useEstProprietaire`, lue par Réglages en `proprioInst`), jamais devinée.
//  A1 la ligne « Espace démo » de Réglages n'existe que sous `proprioInst &&`, et `proprioInst` vient de `useEstProprietaire()` ;
//  A2 la page n'est montée que par cette ligne (aucun autre fichier n'importe src/natif/EspaceDemo.jsx) ;
//  A3 la page elle-même ne rend rien sans `autorise`, et Réglages ne l'autorise qu'avec `proprioInst === true` ;
//  A4 elle est rangée dans le groupe « Propriétaire » des catégories (src/parametres/categories.js), seule là ;
//  A5 elle n'écrit rien : ni localStorage, ni base, ni réseau, ni extension, ni la vraie feuille « Quoi de neuf »
//     (aucun appel à save/load/fetch/postMessage/localStorage/sendBeacon dans sa source, commentaires retirés).
//  Le rendu (vendeur ordinaire : ni ligne, ni page) est joué par le banc scripts/bancs/espace-demo.cjs (D5).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };   // absent ⇒ rouge, jamais un plantage
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + det : ''}`); };

const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
const lignes = reg.split('\n').filter((l) => /id\s*:\s*'demo'/.test(l));
dit(lignes.length === 1, 'A1 une seule ligne « demo » dans Réglages', String(lignes.length));
dit(lignes.length === 1 && /^\s*proprioInst\s*&&\s*\{\s*id\s*:\s*'demo'/.test(lignes[0]), 'A1 la ligne « demo » est gardée par `proprioInst &&`', (lignes[0] || '').trim().slice(0, 120));
dit(/const\s+proprioInst\s*=\s*useEstProprietaire\(\)\s*;/.test(reg), 'A1 `proprioInst` est la règle de l\'app (`useEstProprietaire()`), pas une déduction locale');
dit(lignes.length === 1 && /autorise=\{\s*proprioInst\s*===\s*true\s*\}/.test(lignes[0]), 'A3 Réglages n\'autorise la page qu\'avec `proprioInst === true`');

// A2 : qui importe EspaceDemo ?
const fichiers = [];
const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(e.name)) fichiers.push(p); } };
parcourir('src');
const importeurs = fichiers.filter((f) => !/EspaceDemo\.jsx$/.test(f) && /EspaceDemo(\.jsx)?['"]/.test(sansCommentaires(lire(f))));
dit(importeurs.length === 1 && /ecrans[\\/]Reglages\.jsx$/.test(importeurs[0]), 'A2 seule Réglages monte la page Démo', importeurs.join(', '));

const page = sansCommentaires(lire('src/natif/EspaceDemo.jsx'));
const corps = /export function EspaceDemo\(\{[^)]*\}\)\s*\{([\s\S]*)$/.exec(page);
const avantRendu = corps ? corps[1].split(/\n\s*return \(/)[0] : '';
dit(/if\s*\(\s*!autorise\s*\)\s*return null\s*;/.test(avantRendu) && /autorise\s*=\s*false/.test(page), 'A3 sans `autorise` (faux par défaut), la page ne rend rien');

const cat = sansCommentaires(lire('src/parametres/categories.js'));
const groupes = [...cat.matchAll(/\{\s*id:\s*'([a-z-]+)'[^{}]*items:\s*\[([^\]]*)\]/g)].filter((m) => /'demo'/.test(m[2])).map((m) => m[1]);
dit(groupes.length === 1 && groupes[0] === 'proprietaire', 'A4 « demo » est rangée dans le seul groupe « Propriétaire »', JSON.stringify(groupes));

const interdits = [/localStorage/, /sessionStorage/, /\bsave\(/, /\bload\(/, /\bfetch\(/, /postMessage/, /sendBeacon/, /chrome\.runtime/, /indexedDB/, /from '\.\.\/App\.jsx'/, /feuilleMontree|CLE_NOUVEAU_FEUILLE/, /modifierDonnee|withOwner|rest\/v1/];
const trouves = interdits.filter((r) => r.test(page)).map(String);
dit(!trouves.length, 'A5 la page n\'écrit rien (ni stockage, ni réseau, ni extension, ni la vraie feuille « Quoi de neuf »)', trouves.join(' '));

console.log(ko ? `\n❌ audit-espace-demo : ${ko} rouge(s)` : '\n✅ audit-espace-demo : la page Démo reste au propriétaire et n\'écrit rien');
process.exit(ko ? 1 : 0);
