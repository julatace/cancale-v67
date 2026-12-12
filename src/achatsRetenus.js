// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS QUI COMPTENT — UNE règle pour Achats et pour les registres (12 déc. 2026, lot chiffres-alignes)
// ════════════════════════════════════════════════════════════════════════════
// Avant : l'écran Achats (« Dépensé du mois ») écartait les TRANSFERTS entre ses propres comptes (la transaction est AUSSI
// une de ses ventes — une identité, §5) et les achats qu'il a masqués, et ajoutait les achats IMPORTÉS d'un autre outil
// (fichier, Kops, VTools : `fusionAchatsImportes`) ; le registre des achats et « Exporter pour mon comptable » lisaient
// les achats captés seuls — un transfert y était un achat, un achat Kops n'y était pas. Deux totaux pour une notion.
//
// LA POPULATION (par n° de transaction, jamais par titre) : les achats captés
//   − ceux dont la transaction est aussi une de SES ventes (transfert entre ses comptes),
//   − ceux qu'il a masqués (Réglages → Achats masqués),
//   + les achats importés qu'aucun capté ne porte déjà (un capté garde tout, l'import complète seulement).
// `ventesTx` pas su (null) ⇒ aucun transfert écarté — l'appelant le NOMME (jamais « aucun transfert »).
//
// LE MONTANT (`montantAchat`) : le REÇU juste de CET achat (e-mail de Vinted par SON n°, ou le total de la ligne importée),
// sinon les prix SAISIS par lui sur les fiches reliées à CET achat par SON clic (tous présents), sinon l'article seul ;
// rien de lu ⇒ null (« prix pas lu », jamais 0). Annulé / remboursé ⇒ 0 ; remboursement PARTIEL lu ⇒ le reste.
// C'est la règle du registre (src/registres.js), désormais aussi celle de « Dépensé ».
// Module PUR, exécuté par scripts/audit-chiffres-alignes.cjs.
import { fusionAchatsImportes } from './importAchatsCsv.js';
// Le COÛT d'un achat vit à côté de `montantPropose` (src/prixAchatPropose.js, sans import : les audits le chargent seul) ;
// il est ré-exporté ici pour qu'un écran lise la population ET le coût au même endroit.
export { montantAchat, coutAchatRetenu, estPrixGros } from './prixAchatPropose.js';

const str = (v) => String(v == null ? '' : v);

export function achatHorsComptes(tx, { ventesTx = null, masques = null } = {}) {
  const t = str(tx).trim();
  if (!t) return false;
  return !!((ventesTx && typeof ventesTx.has === 'function' && ventesTx.has(t)) || (masques && typeof masques.has === 'function' && masques.has(t)));
}

export function achatsRetenus(captes, { ventesTx = null, masques = null, importes = null } = {}) {
  const C = (Array.isArray(captes) ? captes : []).filter((o) => o && !achatHorsComptes(o.transaction_id, { ventesTx, masques }));
  if (!importes || typeof importes !== 'object') return C;
  return fusionAchatsImportes(C, importes, { exclus: new Set([...(ventesTx || []), ...(masques || [])].map(str)) });
}

// Les transactions de SES ventes (tableau de ventes, ou null = pas su ⇒ null).
export function txDesVentes(ventes) {
  if (!Array.isArray(ventes)) return null;
  const s = new Set();
  for (const o of ventes) { const t = o && o.transaction_id != null ? str(o.transaction_id).trim() : ''; if (t) s.add(t); }
  return s;
}

