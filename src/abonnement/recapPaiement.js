// ════════════════════════════════════════════════════════════════════════════
//  LE RÉCAPITULATIF JUSTE AVANT LE BOUTON QUI MÈNE AU PAIEMENT (22 déc. 2026, audit-legal)
// ════════════════════════════════════════════════════════════════════════════
// Art. L221-14 et L221-5 C. conso : avant de commander, le prix, la durée et le renouvellement sont dits
// « de manière lisible et compréhensible », à côté du geste. Le bouton qui engage est celui de Stripe
// (sa phrase : `MESSAGE_PAIEMENT_STRIPE`, api/compte.js) ; celui de VRM ouvre cette page.
// Le prix vient de la MÊME source que la carte (`PRIX_OFFRES_CENTIMES`) ; à l'année, le total de l'année
// (`PRIX_ANNUEL_CENTIMES`, le prix de Stripe), jamais le « par mois » affiché en grand. Offre inconnue ⇒ null (rien n'est dit).
import { PRIX_ANNUEL_CENTIMES, prixRemise as prixRemiseStripe } from '../../api/_lib/plan-regle.js';
import { PRIX_OFFRES_CENTIMES } from './offresInclus.js';

// (23 déc., piège légal n° 5 : « avant de payer, le client voit le prix qu'il paiera vraiment ») Les remises, dites avec
// LEUR prix en euros, calculées comme Stripe (la remise arrondie au centime, retirée du prix) :
//   `x.remisePremierMois` — ce que le paiement posera à CE compte (serveur, la règle de `mode=checkout`) : code
//      partenaire, filleul ou bienvenue ; au mois seulement (jamais à l'année : le serveur ne la pose pas) ;
//      pourcent illisible ou remise de plus d'un mois (code partenaire « à vie ») ⇒ `premier.centimes: null` : le prix AVANT
//      la remise, « montant et durée sur la page suivante » — jamais « puis le prix plein » pour une remise qui dure ;
//   `x.lancement` — l'offre « à vie » des premiers payants (−30 % aux 20 premiers, puis −10 % jusqu'au 100e), posée au
//      premier paiement réussi, donc DÈS LE 2e PAIEMENT et seulement si une place reste ; pas su ⇒ rien n'est dit.
export const prixRemise = prixRemiseStripe;   // la règle de plan-offres.js (arrondie comme Stripe), jamais une copie
export function remisesDe(x, annuel) {
  const r = x && x.remisePremierMois;
  // (29 déc., revue abonnement) Le coupon de lancement « à vie » (`premiers` −30 %, `lancement-vie` −10 %) déjà retenu par le
  // serveur POUR CE paiement : il porte dès le PREMIER paiement et pour toujours — « {prix} par mois (−30 % à vie) », jamais
  // « avant ta remise » ni la phrase « dès le 2e paiement » (c'est ce même coupon).
  const vieDesPremier = !annuel && r && typeof r === 'object' && (r.source === 'premiers' || r.source === 'lancement-vie')
    && Number.isFinite(r.pourcent) && r.pourcent > 0 && r.pourcent < 100 && r.premierMoisSeul !== true;
  const premier = !annuel && r && typeof r === 'object'
    ? { pourcent: Number.isFinite(r.pourcent) && r.pourcent > 0 && r.pourcent < 100 && (r.premierMoisSeul === true || vieDesPremier) ? r.pourcent : null, source: r.source || null, aVie: vieDesPremier }
    : null;
  const l = x && x.lancement;
  const vie = vieDesPremier ? null : l && l.premiers && Number.isInteger(l.premiers.restantes) && l.premiers.restantes > 0 && Number.isFinite(l.premiers.pourcent)
    ? { pourcent: l.premiers.pourcent, places: l.premiers.places }
    : l && Number.isInteger(l.restantes) && l.restantes > 0 && Number.isFinite(l.pourcent) ? { pourcent: l.pourcent, places: l.places } : null;
  return { premier, vie };
}
export function recapPaiement(cle, annuel, remises = {}) {
  const c = PRIX_OFFRES_CENTIMES[cle];
  if (!Number.isInteger(c) || c <= 0) return null;
  // (23 déc.) À l'année : le prix ANNUEL de la source (199,99 €, celui de la carte et de Stripe), plus « 10 × le mois »
  // (199,90 €, 9 centimes de moins que le prix payé depuis la grille du 22 déc., 19 h 45).
  const an = PRIX_ANNUEL_CENTIMES[cle];
  if (annuel && !(Number.isInteger(an) && an > 0)) return null;
  const base = annuel ? { cle: 'paiement.recap.an', centimes: an } : { cle: 'paiement.recap.mois', centimes: c };
  const p = remises.premier;
  const premier = p ? (p.pourcent && p.aVie ? { cle: 'ab29.recap.vieDesPremier', pourcent: p.pourcent, centimes: prixRemise(base.centimes, p.pourcent) }
    : p.pourcent ? { cle: 'paiement.recap.premier', pourcent: p.pourcent, centimes: prixRemise(base.centimes, p.pourcent) } : { cle: 'paiement.recap.remiseAutre', pourcent: null, centimes: null }) : null;
  const v = remises.vie;
  const vie = v && Number.isInteger(v.places) ? { cle: annuel ? 'paiement.recap.vieAn' : 'paiement.recap.vieMois', pourcent: v.pourcent, places: v.places, centimes: prixRemise(base.centimes, v.pourcent) } : null;
  return { ...base, premier, vie };
}
