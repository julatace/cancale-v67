// ══════════════════════════════════════════════════════════════════════════
// LES FRAIS OFFICIELS DU CALCULATEUR PUBLIC « COMBIEN JE TOUCHE VRAIMENT ? » (24 déc., prop. 90)
// ══════════════════════════════════════════════════════════════════════════
// Décision de Julien du 24 déc. : « les frais OFFICIELS de chaque site, avec leur source citée et la date de vérification ;
// un chiffre non vérifiable s'écrit « — », jamais inventé ».
// AUCUN BARÈME NEUF : ce module ne reprend que ce que VRM a DÉJÀ vérifié et daté (src/ouVendre.js `SOURCES_FRAIS`,
// src/vintedPro.js), une seule source :
//   · Vinted, compte particulier : aucune commission vendeur (MESURÉ sur 1 287 transactions de comptes particuliers,
//     src/vintedPro.js, 11 nov. ; la Liste des prix de Vinted, relevée le 15 nov. 2026) ; la Protection acheteurs, 5 % du
//     prix + 0,70 €, est payée par l'ACHETEUR en plus du prix (constatée sur 77/77 ventes lues, src/vintedPro.js `constate`,
//     et décrite par l'aide Vinted « Protection acheteurs ») — elle n'entre pas dans ce que touche le vendeur ;
//   · Vinted, compte professionnel : la commission dépend du contrat ⇒ « — » (src/vintedPro.js : elle ne se lit qu'au relevé) ;
//   · eBay : les pages officielles n'ont PAS pu être ouvertes depuis les sessions (15 nov., 9 déc., 24 déc. : réseau) ⇒
//     « — » ; dans l'app, VRM lit les frais RÉELS de chaque vente eBay (`totalMarketplaceFee`).
// Le jour où quelqu'un VÉRIFIE la page officielle d'eBay : poser `ebay.verifie` (barème + date + adresse) ici — jamais
// avant. scripts/audit-vitrine.cjs refuse un barème eBay sans date ni adresse.
// ══════════════════════════════════════════════════════════════════════════
import { SOURCES_FRAIS } from '../ouVendre.js';

export const FRAIS_OFFICIELS = Object.freeze({
  vinted: Object.freeze({
    // Vendeur particulier : 0 % de commission. `null` = pas vérifiable ⇒ « — ».
    particulier: Object.freeze({ commissionPourcent: 0, fixeCentimes: 0 }),
    pro: null,
    // Payée par l'acheteur, EN PLUS du prix (affichée pour information, jamais retirée de ce que touche le vendeur).
    protectionAcheteur: Object.freeze({ pourcent: 5, fixeCentimes: 70 }),
    sources: SOURCES_FRAIS.vinted,
  }),
  ebay: Object.freeze({
    particulier: null,
    pro: null,
    protectionAcheteur: null,
    sources: SOURCES_FRAIS.ebay,
  }),
});

// Ce que touche le vendeur, en centimes, ou `null` (pas vérifiable). Pur : la page (public/vitrine/calcul.js) refait le
// même calcul avec les nombres que la page porte (data-*), écrits depuis CE module.
export function calculerNet({ site, compte, prixCentimes, achatCentimes = null }) {
  const S = FRAIS_OFFICIELS[site];
  const bareme = S ? S[compte === 'pro' ? 'pro' : 'particulier'] : null;
  if (!Number.isInteger(prixCentimes) || prixCentimes <= 0) return { recu: null, frais: null, benefice: null, acheteur: null };
  if (!bareme) return { recu: null, frais: null, benefice: null, acheteur: null };
  const frais = Math.ceil((prixCentimes * bareme.commissionPourcent) / 100) + bareme.fixeCentimes;   // vers le haut : jamais un centime promis de trop
  const recu = prixCentimes - frais;
  const pa = S.protectionAcheteur;
  return {
    recu, frais,
    benefice: Number.isInteger(achatCentimes) && achatCentimes >= 0 ? recu - achatCentimes : null,
    acheteur: pa ? Math.round((prixCentimes * pa.pourcent) / 100) + pa.fixeCentimes : null,
  };
}
