#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LA LECTURE DES ACHATS KOPS, RECOPIÉE (8 déc., « copieur » VRM Kops)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (8 déc.) : « C'est juste pour copier, un peu comme avec Vintex, tout copier et pouvoir l'insérer dans la grande
// après. » Une seule règle, un seul propriétaire (CLAUDE.md §5) : la lecture d'un achat (identité Vinted exigée, liste
// blanche de noms, jamais une ressemblance) vit dans vinted-sync-extension/tiers-forme.js. Ce script en RECOPIE les
// morceaux, tels quels, dans :
//   · src/kopsLecture.js            (module de l'app : « Importer une copie Kops ») ;
//   · vrm-kops-copieur/lecture.js   (la petite : le compteur « Achats reconnus »).
// Jamais modifiés à la main.
//   node scripts/recopie-lecture-kops.cjs            ⇒ réécrit les deux copies
//   node scripts/recopie-lecture-kops.cjs --verifier ⇒ code 1 si une copie n'est plus celle de la source
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'vinted-sync-extension', 'tiers-forme.js');
const SORTIE_APP = path.join(RACINE, 'src', 'kopsLecture.js');
const SORTIE_PETITE = path.join(RACINE, 'vrm-kops-copieur', 'lecture.js');

// Les morceaux : [début inclus, fin exclue], des lignes EXACTES de la source.
const MORCEAUX = [
  ['  const APRES_NOM = ', '  function chemin(url) {'],
  ['  function cheminCtx(url) {', '  function relever(url, methode, statut, texteOuObjet, op) {'],
  ["  const ETIQ_A = '__vrmTiersAchats1';", '  const connus = new Map();'],
];

function corps(src) {
  return MORCEAUX.map(([a, b]) => {
    const i = src.indexOf('\n' + a); const j = src.indexOf('\n' + b, i + 1);
    if (i < 0 || j < 0) throw new Error('recopie-lecture-kops : repère introuvable dans tiers-forme.js — ' + (i < 0 ? a : b));
    return src.slice(i + 1, j + 1);
  }).join('');
}
const ENTETE = '// FABRIQUÉ par scripts/recopie-lecture-kops.cjs depuis vinted-sync-extension/tiers-forme.js — ne pas modifier ici.\n'
  + '// La lecture d\'un achat d\'un outil de comptes d\'achat (identité Vinted exigée, jamais une ressemblance), pour une copie\n'
  + '// de ce que la page a reçu. `pageUrl` = l\'adresse de la page qui a reçu la réponse (son contexte : « achats », « comptes »…).\n';
const OUVRE = '(pageUrl) {\n'
  + "  const location = (() => { try { const u = new URL(String(pageUrl || 'https://kops.gg/')); return { href: u.href, pathname: u.pathname }; } catch (_) { return { href: 'https://kops.gg/', pathname: '/' }; } })();\n";
const FERME = '  return { capterDe, cheminCtx };\n}\n';

function fabriquer(src = fs.readFileSync(SOURCE, 'utf8')) {
  const c = corps(src);
  return {
    app: ENTETE + 'export function lectureKops' + OUVRE + c + FERME,
    petite: ENTETE + "'use strict';\nglobalThis.VRM_LECTURE_KOPS = function lectureKops" + OUVRE + c + FERME.replace(/\n$/, ';\n'),
  };
}
module.exports = { fabriquer, SORTIE_APP, SORTIE_PETITE };

if (require.main === module) {
  const f = fabriquer();
  if (process.argv.includes('--verifier')) {
    const ko = [[SORTIE_APP, f.app], [SORTIE_PETITE, f.petite]].filter(([p, t]) => !fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t);
    if (ko.length) { console.log('✗ copie de la lecture Kops périmée : ' + ko.map(([p]) => path.relative(RACINE, p)).join(', ') + ' (node scripts/recopie-lecture-kops.cjs)'); process.exit(1); }
    console.log('✓ les copies de la lecture Kops sont celles de tiers-forme.js'); return;
  }
  fs.writeFileSync(SORTIE_APP, f.app); fs.writeFileSync(SORTIE_PETITE, f.petite);
  console.log('✓ ' + path.relative(RACINE, SORTIE_APP) + ' · ' + path.relative(RACINE, SORTIE_PETITE));
}
