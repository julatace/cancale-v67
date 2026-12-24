// ════════════════════════════════════════════════════════════════════════════
//  LE PRIX PAYÉ, DIT JUSTE AVANT LE BOUTON QUI MÈNE AU PAIEMENT (22–23 déc. 2026, audit-legal, piège n° 5)
// ════════════════════════════════════════════════════════════════════════════
// UN composant pour TOUS les écrans qui ouvrent le paiement (Réglages → Abonnement, la porte `AbonnementRequis`) :
// le prix de la carte, la remise que le serveur posera à CE compte (`x.remisePremierMois`, la règle
// `remisePremierPaiement` de mode=checkout) et l'offre « à vie » (`x.lancement`). Aucun écran ne calcule un prix
// à part : `audit-prix-avant-paiement` le vérifie. Offre inconnue ⇒ rien n'est dit.
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { tr } from '../i18n/index.js';
import { recapPaiement, remisesDe } from './recapPaiement.js';
import { montantCourt } from './PlansSoloPro.jsx';

export function RecapPaiement({ x, offre, annuel = false, style }) {
  const r = recapPaiement(offre, annuel, remisesDe(x, annuel));
  if (!r) return null;
  const prix = montantCourt(r.centimes);
  return <p className="vf-petit" style={style} data-paiement-recap={offre} data-paiement-recap-formule={annuel ? 'annuel' : 'mensuel'} data-paiement-recap-centimes={r.centimes}
    data-paiement-premier-centimes={r.premier && r.premier.centimes != null ? r.premier.centimes : undefined} data-paiement-vie-centimes={r.vie ? r.vie.centimes : undefined}>
    {r.premier ? tr(r.premier.cle, { prix1: r.premier.centimes != null ? montantCourt(r.premier.centimes) : '', p: r.premier.pourcent, prix }) : tr(r.cle, { prix })}
    {r.vie ? <> {tr(r.vie.cle, { n: r.vie.places, p: r.vie.pourcent, prix: montantCourt(r.vie.centimes) })}</> : null} {tr('paiement.recap.suite')}
    {/* (24 déc., prix garanti) Un abonnement souscrit MAINTENANT serait garanti (dit par le serveur : lancement en cours, jamais abonné). */}
    {x && x.prixGarantiNouveau === true ? <> <span data-paiement-prix-garanti="">{tr('prixGaranti.phrase')}</span></> : null} <MentionTva x={x}/></p>;
}
