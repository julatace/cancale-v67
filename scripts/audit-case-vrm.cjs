#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA CASE « N° VRM » DE CHAQUE ARTICLE (26 déc. 2026)
//  Julien : « sur les articles, il faut attribuer une case avec un numéro VRM ; si les gens cliquent dessus et sont à 9,99, ça leur
//  propose d'upgrader » ; puis « tu fais une case vide juste, et comme ça, quand ils appuient dessus, ils voient ce qu'ils peuvent
//  débloquer » ; dernier mot : « sur les numéros VRM, tu peux mettre un cadenas ». « C'est l'attribution automatique des numéros par VRM ».
//  A. RENDU (le vrai composant NumeroEnPlace.jsx, compilé et rendu) : offre sans numéros VRM et article sans N° ⇒ la case au CADENAS
//     (aucun chiffre), nommée « Numéro VRM : avec … » ; un N° posé reste écrit ; SON N° (écrit dans son annonce) aussi.
//  B. Offre avec numéros VRM : la case d'avant (le N°, ou « N° — »), jamais le cadenas.
//  C. BRANCHEMENT : le toucher ouvre la feuille de l'offre (raison « numeros »), dont le titre dit l'attribution automatique, 5 langues.
//  M. Mutations : la case retirée, le N° du vendeur caché ⇒ rouge.
//  Usage : node scripts/audit-case-vrm.cjs [racine]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const ICI = path.join(__dirname, '..'), RACINE = process.argv[2] ? path.resolve(process.argv[2]) : ICI;
const esbuild = require(path.join(ICI, 'node_modules', 'esbuild'));
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };

async function rendre(mut = (s) => s) {
  const r = await esbuild.build({ stdin: { resolveDir: path.join(RACINE, 'src'), loader: 'jsx', contents: `
      import React from 'react'; import { renderToStaticMarkup as html } from 'react-dom/server';
      import NumeroEnPlace from './etiquetage/NumeroEnPlace.jsx';
      import { ajouterSourceApp } from './i18n/index.js'; import * as fr from './i18n/langues/fr.js'; ajouterSourceApp(fr.default || fr);
      const repos = (n) => <span>{n ? n : 'N° —'}</span>;
      const h = (a, action) => html(<NumeroEnPlace a={a} action={action} repos={repos(a.numero)}/>);
      const ferme = { permis: false, offre() {}, sien: (a) => a.ecrit || '' }, ouvert = { ...ferme, permis: true };
      module.exports = { vide: h({ titre: 'A' }, ferme), pose: h({ titre: 'A', numero: '42' }, ferme), sien: h({ titre: 'A', ecrit: 'K17' }, ferme),
        proVide: h({ titre: 'A' }, ouvert), proN: h({ titre: 'A', numero: '42' }, ouvert) };` },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'transform', logLevel: 'silent', nodePaths: [path.join(ICI, 'node_modules')], define: { 'import.meta.env': '{}' }, loader: { '.css': 'empty' },
    plugins: [{ name: 'mut', setup(b) { b.onLoad({ filter: /etiquetage[\\/]NumeroEnPlace\.jsx$/ }, (x) => ({ loader: 'jsx', contents: mut(fs.readFileSync(x.path, 'utf8')) })); } }] });
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}
const texte = (h) => h.replace(/<[^>]*>/g, '');
const nom = (h) => (h.match(/aria-label="([^"]*)"/) || [])[1] || '';
const juger = (r) => [
  [texte(r.vide) === '' && /data-num-vrm="cadenas"/.test(r.vide) && (r.vide.match(/class="vrm-cadenas"/g) || []).length === 1, 'A1 · sans numéros VRM : un cadenas, aucun chiffre (ni vrai, ni flouté, ni inventé)', r.vide],
  [/^Numéro VRM : avec \S/.test(nom(r.vide)) && /role="button"/.test(r.vide), 'A2 · elle se touche, et se nomme « Numéro VRM : avec … »', nom(r.vide)],
  [texte(r.pose) === '42', 'A3 · un N° déjà posé reste écrit', r.pose],
  [texte(r.sien) === 'K17' && nom(r.sien).includes('K17'), 'A4 · SON numéro, écrit dans son annonce, reste écrit', r.sien],
  [texte(r.proVide) === 'N° —' && texte(r.proN) === '42' && !/data-num-vrm/.test(r.proVide + r.proN), 'B1 · avec les numéros VRM : la case d’avant', [r.proVide, r.proN]],
];
(async () => {
  let r = null; try { r = await rendre(); } catch (e) { dit(false, 'A0 · le composant se rend', e.message.slice(0, 200)); }
  if (r) for (const x of juger(r)) dit(...x);
  const eg = lire('src/ecrans/AnnoncesEgalite.jsx'), an = lire('src/natif/ecrans/AnnoncesCartes.jsx');
  dit(/<FeuilleOffreNumeros raison="numeros" cible="pro"/.test(eg) && /offre: \(\) => \{ if \(montrerOffreNumeros\)/.test(eg), 'C1 · le toucher ouvre la feuille de l’offre, sur les numéros');
  dit(/numeroVendeurDe\(x\.site, x\.id\)/.test(eg) && /lectureNumeroDe\(x\.id\)/.test(eg), 'C2 · SON numéro est lu par l’identifiant de l’annonce');
  dit((an.match(/<EmplacementN /g) || []).length >= 2, 'C3 · la case est sur chaque rangée d’Annonces');
  const AUTO = { fr: /automatiquement/, en: /automatically/, es: /automáticamente/, it: /automaticamente/, de: /automatisch/ };
  dit(Object.entries(AUTO).every(([l, re]) => re.test((lire(`src/i18n/langues/${l}/offres2025.js`).match(/"po\.titre\.numeros": "([^"]*)"/) || [])[1] || '')), 'C4 · la feuille dit « attribués automatiquement par VRM », dans les 5 langues');
  if (r) for (const [m, f] of [['la case de l’offre retirée', (s) => s.replace('if (ferme && vide) {', 'if (false) {')], ['SON numéro caché', (s) => s.replace("String(action.sien(a) || '')", "''")]]) {
    let rouge = false; try { rouge = juger(await rendre(f)).some((x) => !x[0]); } catch (_) { rouge = true; }
    dit(rouge, 'M · ' + m + ' ⇒ rouge');
  }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert'); process.exit(ko ? 1 : 0);
})();
