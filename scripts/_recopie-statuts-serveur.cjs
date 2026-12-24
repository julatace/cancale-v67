// ═══════════════════════════════════════════════════════════════════════════
// LES RÈGLES « PAS UNE VENTE », « À EXPÉDIER » ET « À RETIRER », RECOPIÉES POUR LE SERVEUR
// (17 déc., lot fiabilite-donnees, constats D3 et D4)
//   node scripts/_recopie-statuts-serveur.cjs            → vérifie (code 1 si différent)
//   node scripts/_recopie-statuts-serveur.cjs --recopie  → refabrique api/_lib/statuts-regle.js
// La notification « vendu » (api/_lib/push-capte.js) avait sa propre `PAS_UNE_VENTE`, plus faible
// (ni « refus », ni « échec du paiement », ni `failed`) ; le widget (api/widget.js), en repli, avait
// un « à expédier » et un « au relais » plus vieux que ceux de l'app (ni statut en toute langue, ni
// détail de transaction plus frais, ni casier / consigne / Vinted Go). Ces règles ont UN propriétaire,
// src/App.jsx : ce script en tire le texte EXACT de chaque déclaration (analyseur Babel), jamais
// modifié à la main — le principe de api/_lib/ventes-regle.js et api/_lib/masquees-regle.js.
// ⚠️ La table des états de transaction (`TXN_ETATS`) et l'heure des listes (`_harvestSeen`) sont des
//    variables de module dans l'app. Côté serveur, une fonction chaude sert plusieurs vendeurs : les
//    règles qui les lisent sont donc fabriquées PAR APPEL (`reglesColis({ etats, listesLues })`),
//    jamais partagées entre deux requêtes.
// ═══════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path');
const RACINE = process.env.RECOPIE_RACINE || path.join(__dirname, '..');
const APP = path.join(RACINE, 'src', 'App.jsx');
const LIB = path.join(RACINE, 'api', '_lib', 'statuts-regle.js');

// Pures : copiées au niveau du module.
const PURES = ['PAS_UNE_VENTE', 'venteVivante', 'isAtRelayStatus', 'isAwaitingShipStatus', 'needsBordereau', 'PAS_UN_ENVOI', 'tusDe', 'COLIS_DEJA_BOUGE', 'SS_EXPEDIE'];
// Lisent la table des transactions ou l'heure des listes : copiées DANS `reglesColis`.
const ETAT = ['noterEtatsTxn', 'etatTxn', 'txnBloqueEnvoi', 'txnPartiPlusFrais', 'aExpedier'];

function declarations(noms) {
  const parser = require(path.join(RACINE, 'node_modules', '@babel', 'parser'));
  const src = fs.readFileSync(APP, 'utf8');
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const trouve = {};
  for (const n of ast.program.body) {
    if (n.type === 'VariableDeclaration') {
      for (const d of n.declarations) { const nom = d.id && d.id.name; if (nom && noms.includes(nom) && !trouve[nom]) trouve[nom] = n.kind + ' ' + src.slice(d.start, d.end) + ';'; }
    } else if (n.type === 'FunctionDeclaration' && n.id && noms.includes(n.id.name) && !trouve[n.id.name]) trouve[n.id.name] = src.slice(n.start, n.end);
  }
  const manque = noms.filter((x) => !trouve[x]);
  if (manque.length) throw new Error('introuvable(s) au niveau module de src/App.jsx : ' + manque.join(', '));
  return noms.map((x) => trouve[x]);
}

const TETE = `// api/_lib/statuts-regle.js — ⚠️ NE PAS MODIFIER À LA MAIN.
// Copie EXACTE, déclaration par déclaration, des règles de src/App.jsx : « pas une vente »
// (\`PAS_UNE_VENTE\`, \`venteVivante\`, bloc <preuve-vente-regle>), « à expédier » (\`aExpedier\` et le
// détail de transaction plus frais) et « au point relais » (\`isAtRelayStatus\`). Refabriquée par
// \`node scripts/_recopie-statuts-serveur.cjs --recopie\` ; ce script, sans argument, exige qu'elle
// soit identique (lancé par scripts/audit-statuts-serveur.cjs, qui l'EXÉCUTE aussi).
/* eslint-disable */
import { statutFr } from '../../src/statutVinted.js';   // la règle des statuts en toute langue, importée telle quelle
// <copie>
`;
const MILIEU = `// </copie>
// Les règles qui lisent l'état des transactions : fabriquées PAR APPEL (jamais partagées entre vendeurs).
// \`etats\` : lignes { tx, s, ss, su, cap } (projection \`meta->>\` des \`harvest_*_txn_*\`) ; absent ou \`null\`
// (« pas su ») ⇒ table vide : rien n'est caché de plus qu'avant. \`listesLues\` : { '<uid>_orders_sold': ms }.
export function reglesColis({ etats = null, listesLues = null } = {}) {
  const TXN_ETATS = new Map();
  const _harvestSeen = listesLues && typeof listesLues === 'object' ? listesLues : {};
  const toucherMemoire = () => {};
// <copie-etat>
`;
const PIED = `// </copie-etat>
  if (Array.isArray(etats)) noterEtatsTxn(etats);
  return { aExpedier, txnBloqueEnvoi, txnPartiPlusFrais, etatTxn };
}
export { PAS_UNE_VENTE, venteVivante, isAtRelayStatus, isAwaitingShipStatus, needsBordereau, PAS_UN_ENVOI, COLIS_DEJA_BOUGE };
`;
const fabrique = () => TETE + declarations(PURES).join('\n') + '\n' + MILIEU + declarations(ETAT).join('\n') + '\n' + PIED;
module.exports = { fabrique, LIB, PURES, ETAT };
if (require.main === module) {
  if (process.argv.includes('--recopie')) { fs.writeFileSync(LIB, fabrique()); console.log('✅ ' + path.relative(RACINE, LIB) + ' refabriqué'); }
  else {
    const ok = fs.existsSync(LIB) && fs.readFileSync(LIB, 'utf8') === fabrique();
    console.log(ok ? '✅ api/_lib/statuts-regle.js = src/App.jsx (copie identique)' : '❌ api/_lib/statuts-regle.js absent ou différent de src/App.jsx — node scripts/_recopie-statuts-serveur.cjs --recopie');
    process.exit(ok ? 0 : 1);
  }
}
