#!/usr/bin/env node
// scripts/recopier-cles-auto.cjs — recopie le CONTRAT des automatismes (13 déc., automatismes clairs) de l'app dans
// l'extension, jamais à la main :
//   · src/automatisations/cles.js (`CLES_AUTO`, `RAISONS_AUTO`, `GROUPES_AUTO`) ⇒
//       - vinted-sync-extension/background.js, entre `// <cles-auto>` et `// </cles-auto>` : les clés et les raisons (le
//         journal n'écrit que celles-là) ;
//       - vinted-sync-extension/vrm-badge.js, même balise : l'ORDRE, le groupe et la rangée du panneau de chaque clé
//         (`regler.id` quand l'automatisme se règle dans le panneau) ;
//   · src/i18n/langues/{fr,en,es,it,de}/automatismesClairs.js (les NOMS de l'écran Automatismes de l'app) ⇒
//       vinted-sync-extension/vrm-ui.js, entre `// <cles-auto-noms>` et `// </cles-auto-noms>` : `auc_<clé>`, `aug_<groupe>`,
//       `aur_<raison>` en 5 langues — le panneau dit EXACTEMENT les mêmes mots que l'app.
// `--verifie` : rend 1 si une copie diffère (utilisé par audit-automatismes-ext).
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src/automatisations/cles.js');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

async function contrat() {
  const m = await import(pathToFileURL(SRC).href);
  if (!Array.isArray(m.CLES_AUTO) || !m.CLES_AUTO.length || !Array.isArray(m.RAISONS_AUTO) || !Array.isArray(m.GROUPES_AUTO)) throw new Error('CLES_AUTO / RAISONS_AUTO / GROUPES_AUTO absents de ' + SRC);
  const noms = {};
  for (const l of LANGUES) {
    const f = path.join(RACINE, 'src/i18n/langues', l, 'automatismesClairs.js');
    noms[l] = fs.existsSync(f) ? (await import(pathToFileURL(f).href)).default || {} : {};
  }
  return { cles: m.CLES_AUTO, raisons: m.RAISONS_AUTO, groupes: m.GROUPES_AUTO, noms };
}
const ENTETE = '// <cles-auto> — COPIE refabriquée par scripts/recopier-cles-auto.cjs depuis src/automatisations/cles.js : ne pas modifier ici.\n';
const FIN = '// </cles-auto>';
function blocFond(c) {
  return ENTETE
    + 'const CLES_AUTO = Object.freeze(' + JSON.stringify(c.cles.map((x) => x.cle)) + ');\n'
    + 'const RAISONS_AUTO = Object.freeze(' + JSON.stringify(c.raisons) + ');\n' + FIN;
}
function blocPanneau(c) {
  const l = c.cles.map((x) => ({ cle: x.cle, groupe: x.groupe, rangee: x.regler && x.regler.ou === 'extension' && x.regler.page === 'automatisations' ? x.regler.id : null }));
  return '  ' + ENTETE
    + '  const CLES_AUTO_PANNEAU = Object.freeze(' + JSON.stringify(l) + ');\n'
    + '  const GROUPES_AUTO = Object.freeze(' + JSON.stringify(c.groupes) + ');\n  ' + FIN;
}
function blocNoms(c) {
  const lignes = [];
  const une = (k, cleApp) => {
    const v = {}; for (const l of LANGUES) { const t = c.noms[l][cleApp]; if (typeof t === 'string' && t) v[l] = t; }
    if (v.fr) lignes.push(`    ${k}: { ${LANGUES.filter((l) => v[l]).map((l) => `${l}: ${JSON.stringify(v[l])}`).join(', ')} },`);
  };
  for (const x of c.cles) { une('auc_' + x.cle, 'autoCle.' + x.cle); une('auc_' + x.cle + '_p', 'autoCle.' + x.cle + '.p'); }
  for (const g of c.groupes) une('aug_' + g, 'autoGrp.' + g);
  for (const r of c.raisons) une('aur_' + r, 'autoRaison.' + r);
  return '    // <cles-auto-noms> — COPIE refabriquée par scripts/recopier-cles-auto.cjs depuis src/i18n/langues/*/automatismesClairs.js : ne pas modifier ici.\n'
    + lignes.join('\n') + '\n    // </cles-auto-noms>';
}
const CIBLES = [
  ['background.js', /\/\/ <cles-auto>[\s\S]*?\/\/ <\/cles-auto>/, blocFond, (b) => b],
  ['vrm-badge.js', / {2}\/\/ <cles-auto>[\s\S]*?\/\/ <\/cles-auto>/, blocPanneau, (b) => b],
  ['vrm-ui.js', / {4}\/\/ <cles-auto-noms>[\s\S]*?\/\/ <\/cles-auto-noms>/, blocNoms, (b) => b],
];
async function main() {
  const verifie = process.argv.includes('--verifie');
  const c = await contrat();
  let diff = 0;
  for (const [nom, re, bloc] of CIBLES) {
    const f = path.join(EXT, nom);
    const src = fs.readFileSync(f, 'utf8');
    if (!re.test(src)) { console.error(`balises absentes de ${nom}`); process.exit(2); }
    const neuf = src.replace(re, () => bloc(c));
    if (neuf !== src) { diff++; if (!verifie) fs.writeFileSync(f, neuf); }
    console.log(`${nom} : ${neuf === src ? 'identique' : verifie ? 'DIFFÉRENTE' : 'recopiée'}`);
  }
  if (verifie && diff) { console.error('copie du contrat différente — lancer node scripts/recopier-cles-auto.cjs'); process.exit(1); }
}
main().catch((e) => { console.error(e.message || e); process.exit(2); });
