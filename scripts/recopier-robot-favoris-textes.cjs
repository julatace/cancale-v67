#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  28 déc. (robot-limites) — LES PHRASES DE LA SÉRIE DES FAVORIS : UNE SEULE TABLE.
//  Julien : « regarde aussi la cohérence des messages ». La phrase que dit le robot de vinted.fr et le panneau de l'extension
//  (vrm-ui.js `rf_*`) était une COPIE À LA MAIN des textes de l'app (`robotfav.*`, src/i18n/langues/*/robotFavoris15dec.js) — et
//  elles avaient divergé (« rien » : « Allumé : j'attends un nouveau favori » dans l'app, « Rien en cours : aucun nouveau favori à
//  écrire » dans le panneau). Désormais le bloc <robot-favoris-textes> de vrm-ui.js est REFABRIQUÉ de ces fichiers :
//    node scripts/recopier-robot-favoris-textes.cjs            → réécrit le bloc (et retire les anciennes lignes `rf_*` recopiées)
//    node scripts/recopier-robot-favoris-textes.cjs --verifier → rouge si le bloc n'est pas exactement celui des fichiers de l'app
//  Ne jamais modifier le bloc à la main.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const UI = path.join(R, 'vinted-sync-extension', 'vrm-ui.js');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const DEBUT = '  // <robot-favoris-textes> — COPIE de src/i18n/langues/*/robotFavoris15dec.js (`robotfav.*`), refabriquée par `node scripts/recopier-robot-favoris-textes.cjs`. Ne pas modifier ici.';
const FIN = '  // </robot-favoris-textes>';
async function table() {
  const t = {};
  for (const l of LANGUES) {
    const d = (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', l, 'robotFavoris15dec.js')).href)).default;
    for (const k of Object.keys(d)) { const c = k.replace(/^robotfav\./, ''); (t[c] = t[c] || {})[l] = d[k]; }
  }
  return t;
}
function bloc(t) {
  return `${DEBUT}\n  const RF_MOTS = ${JSON.stringify(t)};\n  for (const k of Object.keys(RF_MOTS)) MOTS['rf_' + k] = RF_MOTS[k];\n${FIN}`;
}
(async () => {
  const t = await table();
  let s = fs.readFileSync(UI, 'utf8');
  const voulu = bloc(t);
  const i = s.indexOf(DEBUT), j = s.indexOf(FIN);
  if (process.argv.includes('--verifier')) {
    const lu = i >= 0 && j > i ? s.slice(i, j + FIN.length) : '';
    const restes = Object.keys(t).filter((c) => new RegExp('^    rf_' + c + ': \\{', 'm').test(s));
    if (lu !== voulu) { console.log('❌ le bloc <robot-favoris-textes> de vrm-ui.js n’est pas celui des fichiers de l’app : node scripts/recopier-robot-favoris-textes.cjs'); process.exit(1); }
    if (restes.length) { console.log('❌ des lignes `rf_*` écrites à la main redoublent la table : ' + restes.join(', ')); process.exit(1); }
    console.log(`✅ ${Object.keys(t).length} phrases de la série des favoris : la même table dans l’app et l’extension (5 langues)`);
    return;
  }
  // Les anciennes lignes `rf_<clé>` de MOTS (copies à la main) partent : la table seule fait foi.
  for (const c of Object.keys(t)) s = s.replace(new RegExp('^    rf_' + c + ': \\{.*\\},?\\n', 'm'), '');
  if (i >= 0 && j > i) s = s.slice(0, s.indexOf(DEBUT)) + voulu + s.slice(s.indexOf(FIN) + FIN.length);
  else { const a = s.indexOf('  const T = (cle, vars) => {'); if (a < 0) { console.log('❌ ancre `const T` introuvable'); process.exit(1); } s = s.slice(0, a) + voulu + '\n' + s.slice(a); }
  fs.writeFileSync(UI, s);
  console.log(`✅ bloc refabriqué : ${Object.keys(t).length} phrases`);
})();
