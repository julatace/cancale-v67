#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  pdf.js 3.11.174 POUR L'EXTENSION, SANS AUCUN CHEMIN DE CODE DISTANT (30 déc., v18-tampon)
//
//  Le tampon de l'extension est celui de l'app, par son code (vrm-tampon-app.js) : il REND la page 1 du bordereau avec
//  pdf.js pour trouver la zone libre (l'encre, les boîtes de texte) — sans ce rendu, la place du tampon ne serait plus
//  celle de l'app. La boutique Chrome refuse tout code distant : `eval`, `new Function`, une balise <script> d'une adresse.
//  pdf.js 3.11 n'en EXÉCUTE aucun quand `isEvalSupported` est faux (l'app et l'extension le passent faux) et que le
//  « faux worker » est déjà chargé (l'extension injecte pdf.worker.min.js) — mais le TEXTE de ces chemins reste dans le
//  fichier. Ce script part de la copie OFFICIELLE (scripts/vendor/pdfjs-3.11.174/, empreintes vérifiées) et retire ces
//  chemins morts, un par un, chacun nommé ; chaque remplacement doit trouver son texte EXACTEMENT une fois (sinon rien
//  n'est écrit). Ce qui reste fait la même chose avec `isEvalSupported: false` : le rendu est pixel pour pixel celui de
//  l'app (scripts/bancs/tampon-extension-pareil.cjs, qui rend avec l'app pdf.js d'origine et avec l'extension celui-ci).
//
//    node scripts/recopier-pdfjs-extension.cjs             écrit vinted-sync-extension/pdf.min.js et pdf.worker.min.js
//    node scripts/recopier-pdfjs-extension.cjs --verifie   rouge si les fichiers du paquet ne sont plus ceux-là
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..'), SRC = path.join(__dirname, 'vendor', 'pdfjs-3.11.174'), EXT = path.join(R, 'vinted-sync-extension');
const ORIGINE = { 'pdf.min.js': '5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946', 'pdf.worker.min.js': 'feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b' };
const echec = (m) => { console.error('❌ ' + m); process.exit(1); };
// [fichier, texte d'origine, remplacement, pourquoi]
const RETOUCHES = [
  // L'enveloppe UMD : l'extension charge le fichier comme un script classique (globalThis.pdfjsLib) — ni AMD ni CommonJS.
  ['pdf.min.js', '"object"==typeof exports&&"object"==typeof module?module.exports=t.pdfjsLib=e():"function"==typeof define&&define.amd?define("pdfjs-dist/build/pdf",[],(()=>t.pdfjsLib=e())):"object"==typeof exports?exports["pdfjs-dist/build/pdf"]=t.pdfjsLib=e():', '', 'enveloppe UMD (define/module) : script classique seulement'],
  ['pdf.worker.min.js', '"object"==typeof exports&&"object"==typeof module?module.exports=e.pdfjsWorker=t():"function"==typeof define&&define.amd?define("pdfjs-dist/build/pdf.worker",[],(()=>e.pdfjsWorker=t())):"object"==typeof exports?exports["pdfjs-dist/build/pdf.worker"]=e.pdfjsWorker=t():', '', 'enveloppe UMD (define/module) : script classique seulement'],
  // La sonde « eval permis ? » : toujours NON (la boutique l'interdit) — les deux compilateurs qui en dépendent sont morts.
  ['pdf.min.js', 'function isEvalSupported(){try{new Function("");return!0}catch{return!1}}()', '!1', 'sonde eval : toujours non'],
  ['pdf.worker.min.js', 'function isEvalSupported(){try{new Function("");return!0}catch{return!1}}()', '!1', 'sonde eval : toujours non'],
  // Le compilateur de glyphes (chemin `isEvalSupported`, mort) : le chemin interprété, juste après, sert toujours.
  ['pdf.min.js', 'return this.compiledGlyphs[e]=new Function("c","size",t.join(""))', 'throw new Error("eval")', 'compilateur de glyphes par Function (mort)'],
  // Le compilateur PostScript (chemin `isEvalSupported`, mort) : l'interpréteur PostScript sert toujours.
  ['pdf.worker.min.js', 'if(e)return new Function("src","srcOffset","dest","destOffset",e)', 'if(e)throw new Error("eval")', 'compilateur PostScript par Function (mort)'],
  // Node seulement (`isNodeJS`) : `eval("require")`.
  ['pdf.min.js', 'const worker=eval("require")(this.workerSrc);return worker.WorkerMessageHandler', 'throw new Error("node")', 'chargement Node du worker (jamais dans un navigateur)'],
  // `loadScript` (balise <script> vers `workerSrc`) : le faux worker est déjà dans la page (pdf.worker.min.js injecté).
  ['pdf.min.js', 'const n=document.createElement("script");n.src=t;n.onload=function(t){e&&n.remove();i(t)};n.onerror=function(){s(new Error(`Cannot load script at: ${n.src}`))};(document.head||document.documentElement).append(n)', 's(new Error(`Cannot load script at: ${t}`))', 'balise <script> d’une adresse (le worker est déjà chargé)'],
];
const sortie = {};
for (const [f, h] of Object.entries(ORIGINE)) {
  const p = path.join(SRC, f); if (!fs.existsSync(p)) echec('copie officielle absente : ' + p);
  const b = fs.readFileSync(p); if (crypto.createHash('sha256').update(b).digest('hex') !== h) echec('copie officielle modifiée : ' + p);
  sortie[f] = b.toString('utf8');
}
for (const [f, a, b, pourquoi] of RETOUCHES) {
  const n = sortie[f].split(a).length - 1;
  if (n !== 1) echec(`${f} : « ${pourquoi} » — texte trouvé ${n} fois (attendu 1)`);
  sortie[f] = sortie[f].replace(a, () => b);
}
const ent = (f) => `/* pdf.js 3.11.174 (Apache-2.0, pdfjs-LICENSE.txt) — copie officielle RETOUCHÉE par scripts/recopier-pdfjs-extension.cjs (chemins eval/Function/<script> morts retirés). NE PAS MODIFIER À LA MAIN. */\n`;
const final = Object.fromEntries(Object.entries(sortie).map(([f, t]) => [f, ent(f) + t]));
if (process.argv.includes('--verifie')) {
  for (const [f, t] of Object.entries(final)) { const p = path.join(EXT, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) echec(`${f} n’est plus la copie retouchée : node scripts/recopier-pdfjs-extension.cjs`); }
  const lic = path.join(EXT, 'pdfjs-LICENSE.txt'); if (!fs.existsSync(lic) || !fs.readFileSync(lic).equals(fs.readFileSync(path.join(SRC, 'LICENSE.txt')))) echec('pdfjs-LICENSE.txt absent ou différent de la licence officielle');
  console.log(`✅ pdf.js 3.11.174 de l’extension = copie officielle, ${RETOUCHES.length} chemins morts retirés`); process.exit(0);
}
for (const [f, t] of Object.entries(final)) fs.writeFileSync(path.join(EXT, f), t);
fs.copyFileSync(path.join(SRC, 'LICENSE.txt'), path.join(EXT, 'pdfjs-LICENSE.txt'));
console.log('✅ écrit : ' + Object.keys(final).map((f) => `${f} (${crypto.createHash('sha256').update(final[f]).digest('hex')})`).join(' · '));
