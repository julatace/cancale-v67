#!/usr/bin/env node
// recopier-page-impression-extension (2 janv. 2027) — LA PAGE D'IMPRESSION DE L'EXTENSION MONTRE LE DÉROULÉ DE L'APP.
// Julien : « on voit pas du tout l'animation comme dans l'application […] exactement le même processus ». Le dessin et les mots
// sont ceux de l'app, recopiés TELS QUELS, jamais réécrits à la main :
//   · les styles de l'attente, des bordereaux absents et de la feuille d'après (src/styles-tampons.css `.vrm-apx*`,
//     src/styles-impression.css) → vinted-sync-extension/imprimer-app.css ;
//   · ses mots, dans les 5 langues (src/i18n/langues/*) → vinted-sync-extension/imprimer-app.js.
// `--verifie` : ne change rien, échoue si une copie n'est plus celle de l'app (audit-imprimer-page).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
const postcss = require('postcss');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const choisir = (css, voulu) => {
  const racine = postcss.parse(css);
  racine.walkComments((c) => c.remove());
  racine.walkRules((r) => { if (r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name)) return; const s = r.selectors.filter((x) => voulu.test(x) && !/:has\(|papier/.test(x)); if (s.length) r.selectors = s; else r.remove(); });
  racine.walkAtRules((a) => { if (/keyframes$/.test(a.name) ? !voulu.test('.' + a.params) : a.nodes && !a.nodes.length) a.remove(); });
  return racine.toString().replace(/\n\s*\n+/g, '\n').trim();
};
const css = `/* RECOPIÉ de l'app par scripts/recopier-page-impression-extension.cjs (src/styles-tampons.css, src/styles-impression.css) — ne pas modifier ici. */
${choisir(lire('src/styles-tampons.css'), /^\.vrm-apx-(attente|pile|feuillet|tampon|compteur|barre|manque|phrase|note|corps|entree|arrive|impact|reessayer)/)}
${choisir(lire('src/styles-impression.css'), /\.vrm-impr-(vignette|phrase|sous|question|touche|lien|diode)/)}
`;
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const CLES = [/^tampons\.apx\.(titre|phrase|imprimer|attente\..*|manque|reessayer|numQ|marge|fiche|vignette|ruban)$/, /^impr\.(raison\..*|question|oui|manque|manque\.phrase|manque\.aria|annuler|reimprimer|sansNum|voie\.visionneuse)$/, /^popups\.vis\.(telecharger|fermer|bordereau)$/];
const mots = {};
for (const lg of LANGUES) {
  const d = {};
  for (const f of ['tampons', 'impression', 'popupsApp']) { const m = { exports: {} }; new Function('module', lire(`src/i18n/langues/${lg}/${f}.js`).replace(/^\s*export default\s*/m, 'module.exports = '))(m); Object.assign(d, m.exports); }
  mots[lg] = Object.fromEntries(Object.keys(d).filter((k) => CLES.some((c) => c.test(k))).sort().map((k) => [k, d[k]]));
}
const ref = Object.keys(mots.fr);
for (const lg of LANGUES) for (const k of ref) if (!mots[lg][k]) { console.log(`❌ texte de l’app absent : ${lg} ${k}`); process.exit(1); }
const js = `// RECOPIÉ de l'app par scripts/recopier-page-impression-extension.cjs (src/i18n/langues/*) — ne pas modifier ici.\nglobalThis.VRM_IMPRIMER_MOTS = ${JSON.stringify(mots)};\n`;
let ecarts = 0;
for (const [f, t] of [['imprimer-app.css', css], ['imprimer-app.js', js]]) {
  const p = path.join(EXT, f), a = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  if (a === t) continue; ecarts++;
  if (!process.argv.includes('--verifie')) fs.writeFileSync(p, t);
}
if (process.argv.includes('--verifie') && ecarts) { console.log('❌ la page d’impression n’est plus celle de l’app : node scripts/recopier-page-impression-extension.cjs'); process.exit(1); }
console.log(`✅ page d’impression : dessin et ${ref.length} textes de l’app${ecarts ? ' recopiés' : ' à l’identique'}`);
