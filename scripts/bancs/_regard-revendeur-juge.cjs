// ════════════════════════════════════════════════════════════════════════════
//  LE JUGE DU BANC « REGARD DE REVENDEUR » (22 déc., Julien : « réfléchis comme un reseller : un outil
//  pratique, compréhensible et simple d'utilisation » ; CLAUDE.md §2.10 « 1 à 2 touchers par geste courant »).
//  Module PUR, lu par le banc (`regard-revendeur.cjs`) ET par l'audit (`scripts/audit-touchers-gestes.cjs`) :
//   · `REFERENCE` (regard-revendeur-reference.json) : pour chaque revendeur × largeur × geste, le nombre de
//     touchers mesuré le 22 déc. (après les corrections) ; `null` = le geste n'existe pas pour ce revendeur
//     (Sophie, eBay seul, n'a ni favoris Vinted ni URSSAF à part : mesuré quand même s'il aboutit) ;
//   · `juger(mesures, reference)` : ROUGE si un geste prend PLUS de touchers que sa référence, ou s'il
//     n'aboutit plus (impasse) alors que la référence avait un chemin. Moins = vert (on baisse la référence).
//   · `COURANTS` : les cinq gestes les plus fréquents d'une journée de revendeur — l'audit exige qu'ils
//     tiennent en `PLAFOND_COURANT` touchers au plus, et que leur référence ne MONTE jamais par rapport à main.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const FICHIER_REFERENCE = path.join(__dirname, 'references', 'regard-revendeur-reference.json');
const COURANTS = ['vendu', 'imprimer', 'poster', 'trouvernum', 'offre'];
const PLAFOND_COURANT = 3;   // §2.10 vise 1 à 2 ; « trouver N° » compte la loupe + le résultat (la frappe n'est pas un toucher)

function lireReference(fichier = FICHIER_REFERENCE) {
  try { return JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch (_) { return null; }
}

// mesures : { [persona]: { [largeur]: { [geste]: { touchers, ecrans } | { impasse } } } }
function juger(mesures, reference) {
  const rouges = [];
  if (!reference || typeof reference !== 'object') return { rouges: ['référence illisible'] };
  for (const [persona, parLargeur] of Object.entries(mesures || {})) {
    for (const [largeur, parGeste] of Object.entries(parLargeur || {})) {
      for (const [geste, m] of Object.entries(parGeste || {})) {
        const ref = ((reference[persona] || {})[largeur] || {})[geste];
        if (ref == null) continue;                       // pas de référence : relevé, jamais jugé
        if (!m || m.impasse) { rouges.push(`${persona} ${largeur} ${geste} : n'aboutit plus (${(m && m.impasse) || 'pas mesuré'})`); continue; }
        if (m.touchers > ref) rouges.push(`${persona} ${largeur} ${geste} : ${m.touchers} touchers (référence ${ref})`);
      }
    }
  }
  return { rouges };
}

module.exports = { FICHIER_REFERENCE, COURANTS, PLAFOND_COURANT, lireReference, juger };
