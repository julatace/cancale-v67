#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — l'aide « Un ordinateur toujours allumé » (20 déc. 2026, Paramètres → Aide)
// Julien a donné EXACTEMENT cinq étapes. Ce contrôle exige :
//   E1 le module (src/aide/ordinateurAllume.js) pose cinq clés, oaa.e1 … oaa.e5, dans cet ordre ;
//   E2 en français, les cinq phrases sont les SIENNES, mot pour mot (seule l'apostrophe typographique ’ est permise) ;
//   T1 les clés (titre, description, cinq étapes) existent et sont remplies en fr, en, es, it, de, et branchées dans
//      src/i18n/langues/{lg}.js ; « paire » jamais écrit ; la description ≤ 8 mots ;
//   B1 Paramètres rend la rangée (`id:'ordinateur-allume'`, panneau, `<OrdinateurAllume/>`) ; elle est dans le groupe Aide des
//      deux rangements (categories.js, categoriesV4.js) et son lien profond `?tab=settings&reglage=ordinateur-allume` existe ;
//   B2 le composant lit le module, rend une liste numérotée (<ol>) et ne pose aucun bouton (une aide à lire).
//  node scripts/audit-aide-ordinateur-allume.cjs [--prouve]   (--prouve : chaque mutation doit rendre l'audit ROUGE)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');

const ARGS = process.argv.slice(2);
const RACINE = path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const MODULE = 'src/aide/ordinateurAllume.js';
const COMPOSANT = 'src/aide/OrdinateurAllume.jsx';
// Les cinq étapes de Julien (20 déc.), mot pour mot.
const SES_ETAPES = [
  "Un mini-PC ou un vieux portable, branché sur ta box, jamais en veille.",
  "Chrome + l'extension VRM, lancé au démarrage.",
  "Un profil Chrome par compte Vinted, chacun avec son onglet vinted.fr ouvert.",
  "Un bureau à distance, seulement pour un captcha.",
  "Ton iPhone pilote le reste.",
];
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const importer = (src) => import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src));
const apos = (s) => String(s || '').replace(/’/g, "'");

async function verifier({ muet = false, mutation = null } = {}) {
  const lire = (p) => { let s; try { s = fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { s = ''; } return mutation && mutation[p] ? mutation[p](s) : s; };
  const echecs = [];
  const ko = (code, msg) => echecs.push(`${code} ${msg}`);

  let ETAPES = [];
  try { ETAPES = (await importer(lire(MODULE))).ETAPES_ORDI_ALLUME || []; } catch (e) { ko('E1', `${MODULE} illisible : ${e.message}`); }
  if (ETAPES.join() !== 'oaa.e1,oaa.e2,oaa.e3,oaa.e4,oaa.e5') ko('E1', `cinq étapes oaa.e1 … oaa.e5 attendues, lu : ${ETAPES.join()}`);

  const textes = {};
  for (const lg of LANGUES) {
    try { textes[lg] = (await importer(lire(`src/i18n/langues/${lg}/ordinateurAllume.js`))).default; } catch (_) { textes[lg] = null; }
    if (!textes[lg]) { ko('T1', `textes ${lg} absents`); continue; }
    const idx = lire(`src/i18n/langues/${lg}.js`);
    if (!new RegExp(`from './${lg}/ordinateurAllume\\.js'`).test(idx) || !/\.\.\.ecran_ordinateur_allume,/.test(idx)) ko('T1', `textes ${lg} non branchés dans langues/${lg}.js`);
  }
  const cles = ['reglages.ordinateur-allume.lib', 'reglages.ordinateur-allume.desc', ...ETAPES];
  for (const lg of LANGUES) if (textes[lg]) for (const k of cles) if (!String(textes[lg][k] || '').trim()) ko('T1', `${lg} : « ${k} » manquant`);
  const fr = textes.fr || {};
  SES_ETAPES.forEach((t, i) => { if (apos(fr[`oaa.e${i + 1}`]) !== t) ko('E2', `étape ${i + 1} : « ${fr[`oaa.e${i + 1}`] || ''} » au lieu de « ${t} »`); });
  for (const k of cles) if (/\bpaires?\b/i.test(String(fr[k] || ''))) ko('T1', `« ${k} » dit « paire »`);
  if (String(fr['reglages.ordinateur-allume.desc'] || '').split(/\s+/).filter(Boolean).length > 8) ko('T1', 'la description dépasse 8 mots');

  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  if (!/\{\s*id:'ordinateur-allume', type:'panneau'[^\n]*el:<OrdinateurAllume\/>/.test(reg)) ko('B1', 'Reglages.jsx ne rend pas la rangée « ordinateur-allume »');
  if (!/import OrdinateurAllume from '\.\.\/aide\/OrdinateurAllume\.jsx'/.test(reg)) ko('B1', 'Reglages.jsx n’importe pas le composant');
  for (const f of ['src/parametres/categories.js', 'src/parametres/categoriesV4.js']) {
    const aide = (lire(f).match(/\[[^\]]*'centre-aide'[^\]]*\]/) || [''])[0];
    if (!aide.includes("'ordinateur-allume'")) ko('B1', `${f} : « ordinateur-allume » hors du groupe Aide`);
  }
  const liens = (lire('src/parametres/categories.js').match(/export const LIENS_PROFONDS = \[([\s\S]*?)\];/) || [])[1] || '';
  if (!/'ordinateur-allume'/.test(sansCommentaires(liens))) ko('B1', 'le lien profond « reglage=ordinateur-allume » n’existe pas');

  const comp = sansCommentaires(lire(COMPOSANT));
  if (!/from '\.\/ordinateurAllume\.js'/.test(comp) || !/ETAPES_ORDI_ALLUME/.test(comp)) ko('B2', 'le composant ne lit pas le module des étapes');
  if (!/<ol\b/.test(comp)) ko('B2', 'le composant ne rend pas une liste numérotée');
  if (/<button|onClick/.test(comp)) ko('B2', 'le composant pose un bouton : c’est une aide à lire');

  if (!muet) {
    for (const e of echecs) console.log('  ✗ ' + e);
    console.log(echecs.length ? `audit-aide-ordinateur-allume : ${echecs.length} échec(s)` : 'audit-aide-ordinateur-allume : OK (5 étapes, mot pour mot, 5 langues, branchée dans Paramètres → Aide)');
  }
  return echecs;
}

const MUTATIONS = [
  ['une étape en moins', { [MODULE]: (s) => s.replace(", 'oaa.e5'", '') }],
  ['deux étapes inversées', { [MODULE]: (s) => s.replace("'oaa.e3', 'oaa.e4'", "'oaa.e4', 'oaa.e3'") }],
  ['phrase réécrite', { 'src/i18n/langues/fr/ordinateurAllume.js': (s) => s.replace('Ton iPhone pilote le reste.', 'Ton téléphone fait le reste.') }],
  ['traduction manquante', { 'src/i18n/langues/de/ordinateurAllume.js': (s) => s.replace(/\s*"oaa\.e4": "[^"]*",/, '') }],
  ['textes non branchés', { 'src/i18n/langues/it.js': (s) => s.replace('  ...ecran_ordinateur_allume,\n', '') }],
  ['rangée non rendue', { 'src/ecrans/Reglages.jsx': (s) => s.replace('el:<OrdinateurAllume/>', 'el:null') }],
  ['rangée hors de l’Aide', { 'src/parametres/categoriesV4.js': (s) => s.replace("'ordinateur-allume', ", '') }],
  ['lien profond perdu', { 'src/parametres/categories.js': (s) => s.replace("'telephone-ordinateur', 'ordinateur-allume',\n", "'telephone-ordinateur',\n") }],
  ['bouton posé', { [COMPOSANT]: (s) => s.replace('<ol className', '<button onClick={() => {}}/><ol className') }],
];

(async () => {
  const echecs = await verifier();
  if (ARGS.includes('--prouve')) {
    if (echecs.length) { console.log('--prouve : l’audit doit d’abord être vert'); process.exit(1); }
    let rouges = 0;
    for (const [nom, mut] of MUTATIONS) {
      const e = await verifier({ muet: true, mutation: mut });
      if (e.length) rouges++; else console.log(`  ✗ la mutation « ${nom} » laisse l’audit VERT`);
    }
    console.log(`--prouve : ${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  process.exit(echecs.length ? 1 : 0);
})();
