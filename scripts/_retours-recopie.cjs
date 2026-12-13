// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  5.599 (`retourrassurant`, 11 déc.) — LA COPIE DE L'APP des mots et du robot d'un retour d'action.
//  UNE source : vinted-sync-extension/vrm-ui.js — les mots `rt_*` (cinq langues, vrm-ui.js EXÉCUTÉ), la composition
//  <retour-textes> (le bloc COPIÉ tel quel). Rien n'est réécrit
//  à la main dans src/retourAction/textes.gen.js (le robot, lui, est src/robot/Robot.jsx : copie de vrm-capte.js) : `node scripts/audit-retours-rassurants.cjs --recopie` le refabrique, et
//  l'audit est rouge s'il diffère.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const CIBLE = path.join(RACINE, 'src', 'retourAction', 'textes.gen.js');

function chargerUi(src) {
  const ctx = { console, navigator: { language: 'fr' }, chrome: { i18n: { getUILanguage: () => 'fr' }, runtime: {} }, location: { hostname: 'banc' } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.VRM_UI;
}
function bloc(src, nom) {
  const a = src.indexOf('// <' + nom + '>'), b = src.indexOf('// </' + nom + '>');
  if (a < 0 || b < 0) throw new Error('bloc <' + nom + '> absent de vrm-ui.js');
  return src.slice(src.indexOf('\n', a) + 1, b).replace(/^ {2}/gm, '').trimEnd();
}
function fabriquer(src) {
  const U = chargerUi(src);
  const mots = {};
  for (const k of Object.keys(U.MOTS).sort()) if (/^rt_/.test(k)) mots[k] = U.MOTS[k];
  const compo = bloc(src, 'retour-textes');
  return '// ⚠️ FICHIER FABRIQUÉ — ne pas modifier à la main.\n'
    + '// Source : vinted-sync-extension/vrm-ui.js (mots `rt_*`, <retour-textes>) — `node scripts/audit-retours-rassurants.cjs --recopie`.\n'
    + '// Les mots d\'un retour d\'action de l\'extension (5.599, `retourrassurant`) : les MÊMES dans le panneau, la page et l\'app.\n'
    + '/* eslint-disable */\n'
    + 'export const MOTS_RETOUR = ' + JSON.stringify(mots, null, 0).replace(/\},"/g, '},\n  "') + ';\n'
    + compo.replace(/^function retourTextes/m, 'export function retourTextes') + '\n';
}
function lireSource(chemin) { return fs.readFileSync(chemin || path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8'); }
module.exports = { fabriquer, lireSource, CIBLE, chargerUi, bloc };
if (require.main === module && process.argv.includes('--ecrire')) { fs.mkdirSync(path.dirname(CIBLE), { recursive: true }); fs.writeFileSync(CIBLE, fabriquer(lireSource())); console.log('écrit', CIBLE); }
