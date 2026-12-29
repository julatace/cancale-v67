#!/usr/bin/env node
// recopier-vrac-extension (26 déc.) — LES RÈGLES DE L'APP DANS L'EXTENSION, pour « Photos en vrac » et le formulaire d'une annonce.
// Deux fichiers EMPAQUETÉS (esbuild), jamais écrits à la main :
//   · vrm-vrac-regles.js (la page vinted.fr, à côté du panneau) : le regroupement (src/serie/vrac/regrouper.js), l'heure (exif.js),
//     l'empreinte (empreinte.js), le formulaire qui suit la catégorie (src/publier/champsCategorie.js) ⇒ `VRM_VRAC_REGLES` ;
//   · vrm-vrac-ia.js (le document hors écran, où vit l'IA de Chrome) : src/serie/vrac/iaExtension.js ⇒ `VRM_VRAC_IA`.
// `--verifie` : rouge si une copie n'est plus celle de l'app.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const R = path.join(__dirname, '..'), E = path.join(R, 'vinted-sync-extension');
// Les textes : seulement les clés que ces règles lisent, dans les 5 langues (le dictionnaire entier pèserait 1 Mo).
const i18n = { name: 'i18n-reduit', setup(b) {
  b.onResolve({ filter: /i18n\/index\.js$/ }, () => ({ path: 'i18n-reduit', namespace: 'r' }));
  b.onLoad({ filter: /.*/, namespace: 'r' }, () => { const langue = (l) => { const d = path.join(R, 'src/i18n/langues', l), o = {}; for (const f of fs.readdirSync(d)) { if (!f.endsWith('.js')) continue; const t = fs.readFileSync(path.join(d, f), 'utf8'); for (const m of t.matchAll(/^\s*["']((?:av|ap)\.[\w.]+)["']\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/gm)) { try { o[m[1]] = new Function('return ' + m[2])(); } catch (_) {} } } return o; };
    return { contents: `const D=${JSON.stringify(langue('fr'))};export const tr=(k,v)=>{let t=D[k]||'';for(const [a,b] of Object.entries(v||{}))t=t.split('{'+a+'}').join(String(b));return t;};export const trOu=(k,r,v)=>{let t=String(r||'');for(const [a,b] of Object.entries(v||{}))t=t.split('{'+a+'}').join(String(b));return t;};export const langueCourante=()=>'fr';export const localeCourante=()=>'fr-FR';export const monnaie=(n)=>String(n);export const date=(d)=>String(d);`, loader: 'js' }; });
} };
const CIBLES = [
  ['vrm-vrac-regles.js', 'VRM_VRAC_REGLES', `export { proposerGroupes, deplacerPhoto, placerPhoto, fusionnerAvecPrecedent, couperA, choisirPrincipale, retirerPhoto, confirmerGroupe, peutValider, douteux, MAX_PHOTOS_ARTICLE } from './src/serie/vrac/regrouper.js';
export { heureExif, OCTETS_EXIF } from './src/serie/vrac/exif.js';
export { empreinte, COTE_EMPREINTE } from './src/serie/vrac/empreinte.js';
export { lireEtatIA, memeEtatIA, etatIAPour, etatApresChoix, photosARegarder, MODES_ETAT, ETATS_CHOISIS } from './src/publier/etatChoisi.js';
export { formulaireCategorie, valeursQuiPartent, manqueCategorie, mesureLue } from './src/publier/champsCategorie.js';`],
  ['vrm-vrac-ia.js', 'VRM_VRAC_IA', `export { remplirVrac } from './src/serie/vrac/iaExtension.js';`],
];
(async () => {
  let faux = 0;
  for (const [f, nom, contents] of CIBLES) {
    const o = await esbuild.build({ stdin: { contents, resolveDir: R, loader: 'js' }, bundle: true, format: 'iife', globalName: '__' + nom, write: false, platform: 'neutral', target: 'es2020', legalComments: 'none', charset: 'utf8', plugins: [i18n], external: ['*/App.jsx'], logLevel: 'error' });
    const code = `// ${f} — RECOPIÉ par scripts/recopier-vrac-extension.cjs depuis l'app (src/) : jamais à la main.\n(() => {\n${o.outputFiles[0].text.trim()}\nif (!globalThis.${nom}) globalThis.${nom} = Object.freeze(__${nom});\n})();\n`;
    const p = path.join(E, f), actuel = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    if (process.argv.includes('--verifie')) { if (actuel !== code) { faux++; console.log(`❌ ${f} n'est plus la copie de l'app : node scripts/recopier-vrac-extension.cjs`); } else console.log(`✅ ${f} : la copie exacte de l'app`); continue; }
    fs.writeFileSync(p, code); console.log(`✅ ${f} (${Math.round(code.length / 1024)} Ko)`);
  }
  process.exit(faux ? 1 : 0);
})();
