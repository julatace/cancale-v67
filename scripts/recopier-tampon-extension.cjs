#!/usr/bin/env node
// recopier-tampon-extension (28 déc. 2026, lot tampon) — LE TAMPON DE L'EXTENSION EST CELUI DE L'APP, recopié, jamais réécrit.
// Julien : « l'extension, il n'y a pas de tamponnage de bordereau, je crois. Et même pour les retours […] Dans l'application,
// il y a ». Les RÈGLES (texte du tampon, offre, N° douteux, N° d'un retour) sont empaquetées par recopier-gardes-extension.cjs ;
// ce script recopie ce qui ne peut pas l'être :
//   · le bloc `<fiche-a-verifier>` d'App.jsx (PANNE_NUMEROS, ficheAVerifier) → background.js ;
//   · les MOTS de l'app, tels quels, dans les 5 langues :
//       - ce que le tampon écrit (« {titre} · N° ? », « N° ? », « RETOUR », « Achat renvoyé · pas une vente ») → background.js
//         (`MOTS_TAMPON`) ;
//       - la question avant un N° douteux (popups.impr.*) → vrm-ui.js (clés `tp_*` du panneau).
// `--verifie` : rouge si une copie n'est plus celle de l'app.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const lireDico = (lg, f) => {
  const s = fs.readFileSync(path.join(R, 'src/i18n/langues', lg, f + '.js'), 'utf8').replace(/^\s*export default\s*/m, 'module.exports = ');
  const m = { exports: {} }; new Function('module', s)(m); return m.exports;
};
const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
const A0 = '// <fiche-a-verifier>', A1 = '// </fiche-a-verifier>';
const a = app.indexOf(A0), b = app.indexOf(A1);
if (a < 0 || b < 0) { console.log('❌ bloc <fiche-a-verifier> absent d’App.jsx'); process.exit(1); }
const fiche = app.slice(a, b + A1.length);
// Les mots du tampon (background.js), par langue.
const mots = {};
for (const lg of LANGUES) {
  const t = lireDico(lg, 'tampons'), i = lireDico(lg, 'impression');
  mots[lg] = { titreNumQ: t['tampons.apx.titreNumQ'], numQ: t['tampons.apx.numQ'], retourHaut: i['impr.retour.pdfHaut'], retourBas: i['impr.retour.pdfBas'] };
  for (const [k, v] of Object.entries(mots[lg])) if (typeof v !== 'string' || !v) { console.log(`❌ mot de l’app absent : ${lg} ${k}`); process.exit(1); }
}
const blocMots = `// <tampon-mots> — RECOPIÉS par scripts/recopier-tampon-extension.cjs depuis l'app (src/i18n/langues/*/tampons.js, impression.js).\nconst MOTS_TAMPON = ${JSON.stringify(mots)};\n// </tampon-mots>`;
// La question du panneau (vrm-ui.js), par clé ; « article » (variante .art) quand l'app en a une (on dit « article », §7).
const CLES = { tp_annulee: 'popups.impr.annulee', tp_unArticle: 'popups.impr.unArticle', tp_annuler: 'popups.impr.annuler', tp_doublesN: 'popups.impr.doublesN', tp_doubleUn: 'popups.impr.doubleUn', tp_doubleDesc: 'popups.impr.doubleDesc', tp_doubleOk: 'popups.impr.doubleOk', tp_douteN: 'popups.impr.douteN', tp_douteUn: 'popups.impr.douteUn', tp_douteDesc: 'popups.impr.douteDesc', tp_douteEtiquette: 'popups.impr.douteEtiquette', tp_douteOk: 'popups.impr.douteOk' };
const dicos = Object.fromEntries(LANGUES.map((lg) => [lg, lireDico(lg, 'popupsApp')]));
const lignes = Object.entries(CLES).map(([k, c]) => {
  const v = Object.fromEntries(LANGUES.map((lg) => [lg, dicos[lg][c + '.art'] || dicos[lg][c]]));
  for (const lg of LANGUES) if (typeof v[lg] !== 'string' || !v[lg]) { console.log(`❌ texte de l’app absent : ${lg} ${c}`); process.exit(1); }
  return `    ${k}: ${JSON.stringify(v)},`;
});
const blocUi = `    // <tampon-question> — RECOPIÉE par scripts/recopier-tampon-extension.cjs depuis l'app (popups.impr.*, src/i18n/langues/*/popupsApp.js).\n${lignes.join('\n')}\n    // </tampon-question>`;
const remplacer = (f, d0, d1, bloc, ancre) => {
  const p = path.join(EXT, f), s = fs.readFileSync(p, 'utf8'), x = s.indexOf(d0), y = s.indexOf(d1);
  if (x >= 0 && y >= 0) return { p, s, n: s.slice(0, x) + bloc + s.slice(y + d1.length) };
  const i = s.indexOf(ancre); if (i < 0) { console.log(`❌ ancre absente de ${f} : ${ancre}`); process.exit(1); }
  return { p, s, n: s.slice(0, i) + bloc + '\n' + s.slice(i) };
};
const bg1 = remplacer('background.js', '// <fiche-a-verifier>', '// </fiche-a-verifier>', fiche, 'async function etiquetteContexte()');
fs.writeFileSync(bg1.p, bg1.n);   // (provisoire : la vérification compare au contenu d'origine)
const bg2 = remplacer('background.js', '// <tampon-mots>', '// </tampon-mots>', blocMots, 'async function etiquetteContexte()');
const ui = remplacer('vrm-ui.js', '    // <tampon-question>', '    // </tampon-question>', blocUi, '    et_replis: {');
if (process.argv.includes('--verifie')) {
  fs.writeFileSync(bg1.p, bg1.s);
  const bgFinal = bg2.n;
  const ok = bg1.s === bg1.n && bg2.s === bgFinal && ui.s === ui.n;
  if (!ok) { console.log('❌ le tampon de l’extension n’est plus celui de l’app : node scripts/recopier-tampon-extension.cjs'); process.exit(1); }
  console.log('✅ tampon de l’app recopié à l’identique (fiche à vérifier, mots, question)'); process.exit(0);
}
fs.writeFileSync(bg2.p, bg2.n); fs.writeFileSync(ui.p, ui.n);
console.log('✅ tampon recopié (fiche à vérifier, mots du tampon, question du panneau)');
