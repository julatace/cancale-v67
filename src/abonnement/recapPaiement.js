// ════════════════════════════════════════════════════════════════════════════
//  LE RÉCAPITULATIF JUSTE AVANT LE BOUTON QUI MÈNE AU PAIEMENT (22 déc. 2026, audit-legal)
// ════════════════════════════════════════════════════════════════════════════
// Art. L221-14 et L221-5 C. conso : avant de commander, le prix, la durée et le renouvellement sont dits
// « de manière lisible et compréhensible », à côté du geste. Le bouton qui engage est celui de Stripe
// (sa phrase : `MESSAGE_PAIEMENT_STRIPE`, api/compte.js) ; celui de VRM ouvre cette page.
// Le prix vient de la MÊME source que la carte (`PRIX_OFFRES_CENTIMES`) ; à l'année, le total de l'année
// (`MOIS_PAYES_ANNUEL` mois payés), jamais le « par mois » affiché en grand. Offre inconnue ⇒ null (rien n'est dit).
import { MOIS_PAYES_ANNUEL } from '../../api/_lib/plan-regle.js';
import { PRIX_OFFRES_CENTIMES } from './offresInclus.js';

export function recapPaiement(cle, annuel) {
  const c = PRIX_OFFRES_CENTIMES[cle];
  if (!Number.isInteger(c) || c <= 0) return null;
  return annuel ? { cle: 'paiement.recap.an', centimes: c * MOIS_PAYES_ANNUEL } : { cle: 'paiement.recap.mois', centimes: c };
}
