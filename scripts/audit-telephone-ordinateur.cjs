#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-telephone-ordinateur — l'aide « Téléphone ou ordinateur ? » ne promet RIEN que le code ne tient (15 déc. 2026).
//          node scripts/audit-telephone-ordinateur.cjs [--racine=<arbre>] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Chaque ligne de src/aide/telephoneOrdinateur.js porte sa preuve ; on la vérifie dans le code de l'app et de l'extension :
//   P1  chaque `cap` est une capacité de `EXT_CAPACITES` (src/App.jsx) — la table de la porte `peutAgir` ;
//   P2  chaque `peux` est une ligne du panneau « Ici, je peux » (vinted-sync-extension/vrm-accueil.js, `PEUX`) ;
//       côté TÉLÉPHONE elle n'est JAMAIS une série « depuis l'ordinateur » ; côté ORDINATEUR elle l'EST (sinon on dirait
//       « ordinateur seulement » d'un geste que l'iPhone fait) ;
//   P3  chaque `dist` est un geste de la file à distance (src/aDistance.js `ADIST_GESTES`) ;
//   P4  chaque `fichier` existe ;
//   P5  chaque icône est dans `ICON_PATHS` (src/App.jsx) — un nom absent ne dessine rien ;
//   P6  chaque ligne porte au moins une preuve ; ids uniques ;
//   T1  chaque clé de texte existe dans les 5 langues ; T2 en français : ≤ 8 mots par ligne, jamais « paire », aucune
//       mention d'IA (décision : rien d'IA annoncé au téléphone) ; jamais « imprimer » dans une colonne ;
//   B1  la rangée est rendue : Reglages.jsx la déclare (type panneau, le composant) et les deux catalogues de catégories
//       (categories.js, categoriesV4.js) la rangent dans l'Aide ; le composant lit le module (aucune ligne écrite en dur).
// `--prouve` : chaque mutation (une promesse fausse ajoutée, un fil coupé) doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');

const ARGS = process.argv.slice(2);
const RACINE = path.resolve((ARGS.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..'));
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const MODULE = 'src/aide/telephoneOrdinateur.js';
const COMPOSANT = 'src/aide/TelephoneOuOrdinateur.jsx';

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const importer = (src) => import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src));

async function verifier(racine, { muet = false, mutation = null } = {}) {
  const lire = (p) => {
    let s; try { s = fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) { s = ''; }
    return mutation && mutation[p] ? mutation[p](s) : s;
  };
  const echecs = [];
  const ko = (code, msg) => echecs.push(`${code} ${msg}`);

  // ── le module ──
  const srcMod = lire(MODULE);
  let TEL = [], ORD = [];
  if (!srcMod) ko('P0', `${MODULE} absent`);
  else {
    try { const m = await importer(srcMod); TEL = m.TELEPHONE || []; ORD = m.ORDINATEUR || []; } catch (e) { ko('P0', `${MODULE} illisible : ${e.message}`); }
    if (!TEL.length || !ORD.length) ko('P0', 'TELEPHONE et ORDINATEUR doivent avoir des lignes');
  }

  // ── les sources de vérité ──
  const app = lire('src/App.jsx');
  const capLigne = (app.match(/const EXT_CAPACITES = \{([^\n]*)\};/) || [])[1] || '';
  const CAPS = new Set([...capLigne.matchAll(/(\w+):\s*'\d+\.\d+\.\d+'/g)].map((m) => m[1]));
  if (!CAPS.size) ko('P1', 'EXT_CAPACITES introuvable dans src/App.jsx');
  const debutIcones = app.indexOf('const ICON_PATHS = {');
  const blocIcones = debutIcones >= 0 ? app.slice(debutIcones, app.indexOf('\n};', debutIcones)) : '';
  const ICONES = new Set([...blocIcones.matchAll(/^\s*'?([\w-]+)'?\s*:/gm)].map((m) => m[1]));
  if (!ICONES.size) ko('P5', 'ICON_PATHS introuvable');

  const acc = sansCommentaires(lire('vinted-sync-extension/vrm-accueil.js'));
  const blocPeux = (acc.match(/const PEUX = \{([\s\S]*?)\n\s*\};/) || [])[1] || '';
  const PEUX = {};
  for (const m of blocPeux.matchAll(/(\w+):\s*\[([^\n]*)\],?/g)) {
    for (const e of m[2].matchAll(/\['(\w+)'(?:,\s*(\d))?\]/g)) PEUX[`${m[1]}:${e[1]}`] = { long: e[2] === '1' };
  }
  if (!Object.keys(PEUX).length) ko('P2', 'PEUX introuvable dans vrm-accueil.js');
  // la règle du panneau : une ligne « long » n'est pas « ici » au téléphone — si elle change, ce contrôle doit être relu.
  if (!/ici:\s*!\(long && telephone\)/.test(acc)) ko('P2', 'la règle « long ⇒ depuis l’ordinateur au téléphone » du panneau a changé : relire l’aide');

  const dist = sansCommentaires(lire('src/aDistance.js'));
  const blocDist = (dist.match(/const ADIST_GESTES = \{([\s\S]*?)\n\};/) || [])[1] || '';
  const GESTES = new Set([...blocDist.matchAll(/(\w+):\s*\[/g)].map((m) => m[1]));
  if (!GESTES.size) ko('P3', 'ADIST_GESTES introuvable');

  const ids = new Set();
  for (const [cote, lignes] of [['telephone', TEL], ['ordinateur', ORD]]) {
    for (const l of lignes) {
      const nom = `${cote}.${l.id}`;
      if (ids.has(nom)) ko('P6', `${nom} en double`); ids.add(nom);
      if (!l.cap && !l.peux && !l.dist && !l.fichier) ko('P6', `${nom} sans aucune preuve`);
      if (l.cap && !CAPS.has(l.cap)) ko('P1', `${nom} : capacité « ${l.cap} » absente d’EXT_CAPACITES`);
      for (const p of l.peux || []) {
        const e = PEUX[p];
        if (!e) ko('P2', `${nom} : « ${p} » absent du panneau « Ici, je peux »`);
        else if (cote === 'telephone' && e.long) ko('P2', `${nom} : « ${p} » est une série faite depuis l’ordinateur, pas sur l’iPhone`);
        else if (cote === 'ordinateur' && !e.long) ko('P2', `${nom} : « ${p} » se fait aussi sur l’iPhone, pas « ordinateur » seulement`);
      }
      if (cote === 'ordinateur' && l.dist) ko('P3', `${nom} : un geste « à distance » se lance de l’iPhone`);
      for (const g of l.dist || []) if (!GESTES.has(g)) ko('P3', `${nom} : geste « ${g} » absent d’ADIST_GESTES`);
      if (l.fichier && !lire(l.fichier)) ko('P4', `${nom} : ${l.fichier} absent`);
      if (!ICONES.has(l.ic)) ko('P5', `${nom} : icône « ${l.ic} » absente d’ICON_PATHS`);
    }
  }

  // ── les textes ──
  const textes = {};
  for (const lg of LANGUES) {
    const s = lire(`src/i18n/langues/${lg}/telephoneOrdinateur.js`);
    try { textes[lg] = s ? (await importer(s)).default : null; } catch (_) { textes[lg] = null; }
    if (!textes[lg]) { ko('T1', `textes ${lg} absents`); continue; }
    const idx = lire(`src/i18n/langues/${lg}.js`);
    if (!new RegExp(`from './${lg}/telephoneOrdinateur\\.js'`).test(idx) || !/\.\.\.ecran_telephone_ordinateur,/.test(idx)) ko('T1', `textes ${lg} non branchés dans langues/${lg}.js`);
  }
  const cles = ['reglages.telephone-ordinateur.lib', 'reglages.telephone-ordinateur.desc', 'tlo.telephone', 'tlo.ordinateur', 'tlo.pourquoi'];
  for (const [cote, lignes] of [['telephone', TEL], ['ordinateur', ORD]]) for (const l of lignes) { cles.push(`tlo.${cote}.${l.id}`); if (l.sous) cles.push(`tlo.${cote}.${l.id}.sous`); }
  for (const lg of LANGUES) if (textes[lg]) for (const k of cles) if (!String(textes[lg][k] || '').trim()) ko('T1', `${lg} : « ${k} » manquant`);
  const fr = textes.fr || {};
  for (const k of cles) {
    const v = String(fr[k] || '');
    if (/\bpaires?\b/i.test(v)) ko('T2', `« ${k} » dit « paire » (on dit « article »)`);
    if (/\b(IA|I\.A\.|intelligence artificielle|AI)\b/.test(v)) ko('T2', `« ${k} » mentionne l’IA`);
    if (k !== 'tlo.pourquoi' && v.split(/\s+/).filter(Boolean).length > 8) ko('T2', `« ${k} » dépasse 8 mots`);
    if (/^tlo\.(telephone|ordinateur)\./.test(k) && /imprim/i.test(v)) ko('T2', `« ${k} » promet l’impression (non vérifiée selon l’appareil)`);
  }
  for (const lg of LANGUES) if (textes[lg]) for (const k of cles) if (/\b(IA|AI|KI)\b/.test(String(textes[lg][k] || ''))) ko('T2', `${lg} : « ${k} » mentionne l’IA`);

  // ── le branchement ──
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  if (!/\{\s*id:'telephone-ordinateur', type:'panneau'[^\n]*el:<TelephoneOuOrdinateur\/>/.test(reg)) ko('B1', 'Reglages.jsx ne rend pas la rangée « telephone-ordinateur »');
  if (!/import TelephoneOuOrdinateur from '\.\.\/aide\/TelephoneOuOrdinateur\.jsx'/.test(reg)) ko('B1', 'Reglages.jsx n’importe pas le composant');
  for (const f of ['src/parametres/categories.js', 'src/parametres/categoriesV4.js']) {
    const s = lire(f);
    const aide = (s.match(/\[[^\]]*'centre-aide'[^\]]*\]/) || [''])[0];
    if (!aide.includes("'telephone-ordinateur'")) ko('B1', `${f} : « telephone-ordinateur » hors du groupe Aide`);
  }
  const comp = sansCommentaires(lire(COMPOSANT));
  if (!/from '\.\/telephoneOrdinateur\.js'/.test(comp) || !/TELEPHONE/.test(comp) || !/ORDINATEUR/.test(comp)) ko('B1', 'le composant ne lit pas le module des lignes');
  if (/<button|onClick/.test(comp)) ko('B1', 'le composant pose un bouton : c’est une aide à lire');

  if (!muet) {
    for (const e of echecs) console.log('  ✗ ' + e);
    console.log(echecs.length ? `audit-telephone-ordinateur : ${echecs.length} échec(s)` : `audit-telephone-ordinateur : OK (${TEL.length} lignes iPhone, ${ORD.length} ordinateur, preuves tenues, 5 langues)`);
  }
  return echecs;
}

const MUTATIONS = [
  ['capacité inventée', { [MODULE]: (s) => s.replace("cap: 'modifannonce'", "cap: 'modifannonceX'") }],
  ['série promise sur l’iPhone', { [MODULE]: (s) => s.replace("peux: ['vinted:p_lire',", "peux: ['vinted:p_favoris',") }],
  ['geste du téléphone dit « ordinateur seulement »', { [MODULE]: (s) => s.replace("peux: ['vinted:p_republier']", "peux: ['vinted:p_lire']") }],
  ['geste à distance inventé', { [MODULE]: (s) => s.replace("'contreOffre', 'prix'", "'contreOffre', 'acheter'") }],
  ['fichier inexistant', { [MODULE]: (s) => s.replace("src/StudioPhoto.jsx", "src/StudioPhotoX.jsx") }],
  ['icône absente', { [MODULE]: (s) => s.replace("ic: 'heart'", "ic: 'coeur'") }],
  ['ligne sans preuve', { [MODULE]: (s) => s.replace("Object.freeze({ id: 'baisse', ic: 'euro', cap: 'baisseregle' })", "Object.freeze({ id: 'baisse', ic: 'euro' })") }],
  ['le panneau ne marque plus la série', { 'vinted-sync-extension/vrm-accueil.js': (s) => s.replace("['p_favoris', 1]", "['p_favoris']") }],
  ['« paire » dans un texte', { 'src/i18n/langues/fr/telephoneOrdinateur.js': (s) => s.replace('Publier un article sur chaque site', 'Publier une paire sur chaque site') }],
  ['IA annoncée', { 'src/i18n/langues/fr/telephoneOrdinateur.js': (s) => s.replace('Répondre aux messages', 'Répondre aux messages avec l’IA') }],
  ['texte trop long', { 'src/i18n/langues/fr/telephoneOrdinateur.js': (s) => s.replace('Republier en série', 'Republier en série toutes les annonces de chacun de tes comptes') }],
  ['traduction manquante', { 'src/i18n/langues/de/telephoneOrdinateur.js': (s) => s.replace(/\s*"tlo\.ordinateur\.offres": "[^"]*",/, '') }],
  ['rangée hors de l’Aide', { 'src/parametres/categoriesV4.js': (s) => s.replace("'telephone-ordinateur', ", '') }],
  ['rangée non rendue', { 'src/ecrans/Reglages.jsx': (s) => s.replace("el:<TelephoneOuOrdinateur/>", 'el:null') }],
];

(async () => {
  const echecs = await verifier(RACINE);
  if (ARGS.includes('--prouve')) {
    if (echecs.length) { console.log('--prouve : l’audit doit d’abord être vert'); process.exit(1); }
    let rouges = 0;
    for (const [nom, mut] of MUTATIONS) {
      const e = await verifier(RACINE, { muet: true, mutation: mut });
      if (e.length) rouges++; else console.log(`  ✗ la mutation « ${nom} » laisse l’audit VERT`);
    }
    console.log(`--prouve : ${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  process.exit(echecs.length ? 1 : 0);
})();
