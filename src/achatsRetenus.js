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
import { montantPropose } from './prixAchatPropose.js';

const str = (v) => String(v == null ? '' : v);
const RE_SANS_COUT = /annul|rembours|refus|cancel|refund/i;   // la règle de « Dépensé » (src/registres.js `achatAnnule`)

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

// La lecture d'un prix SAISI (celle du registre, src/registres.js) : « 12,50 », « 12.5 € » ; illisible ⇒ null.
const centimesTexte = (v) => {
  if (v == null) return null;
  const t = String(v).replace(/\s|€/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(Number(t) * 100);
  return Number.isSafeInteger(c) ? c : null;
};

// Le montant d'UN achat (avant remboursement) : { montant (€ ou null), source: 'recu' | 'saisi' | 'article' | '', raison, saisi }.
//   ventilation : la ventilation du reçu de CET achat (ou null) ; liees : les fiches reliées par SON clic (`buyFromId`) ;
//   estGros(e) : vrai pour une fiche dont le prix appartient à un achat en gros (jamais un « saisi » de cet achat).
export const estPrixGros = (e) => !!(e && e.buyGros && typeof e.buyGros === 'object' && String(e.buyGros.id || '').trim());
export function montantAchat(o, { ventilation = null, liees = [], estGros = estPrixGros } = {}) {
  const L = Array.isArray(liees) ? liees : [];
  const saisisC = L.map((e) => (estGros(e) ? null : centimesTexte(e && e.buyPrice)));
  const saisi = L.length && saisisC.every((c) => c != null) ? saisisC.reduce((t, c) => t + c, 0) / 100 : null;
  // Une ventilation sans lignes détaillées (le total d'une ligne importée, `ventilationImport`) reste un reçu juste.
  const vent = ventilation && typeof ventilation === 'object' ? { ...ventilation, lignes: Array.isArray(ventilation.lignes) ? ventilation.lignes : [] } : null;
  const m = montantPropose(o, vent);
  if (m && m.source === 'recu') return { montant: m.centimes / 100, source: 'recu', raison: '', saisi };
  if (saisi != null) return { montant: saisi, source: 'saisi', raison: '', saisi };
  if (m) return { montant: m.centimes / 100, source: 'article', raison: '', saisi };
  return { montant: null, source: '', raison: str((o && o.price && o.price.currency_code) || 'EUR').toUpperCase() !== 'EUR' ? 'autre devise' : 'prix pas lu', saisi };
}

// Ce que CET achat coûte (€) : 0 annulé/remboursé ; le reste d'un remboursement PARTIEL (`_rembPartiel.montant`, lu par
// SON n°) ; null pas su. Le même calcul que la ligne du registre.
export function coutAchatRetenu(o, opts = {}) {
  if (!o) return null;
  if (RE_SANS_COUT.test(str(o.status))) return 0;
  const { montant } = montantAchat(o, opts);
  if (montant == null) return null;
  if (o._rembPartiel && Number.isFinite(Number(o._rembPartiel.montant))) {
    const r = Math.min(montant, Number(o._rembPartiel.montant));
    return Math.round((montant - r) * 100) / 100;
  }
  return montant;
}
