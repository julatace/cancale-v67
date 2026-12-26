// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES DE vrm.center/tarifs (refaites le 26 déc., Julien : « c'est ça que je veux… en noir avec le bleu »)
// ════════════════════════════════════════════════════════════════════════════
//  Les cartes communes (CartesOffres.jsx), puis « Ce que VRM fait pour toi » (CeQueVrmFait.jsx). Les montants viennent de la règle du serveur ;
//  aucun n'est écrit ici. `lien(offre)` : chaque geste est un vrai lien (`data-offre-cta`).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import CartesOffres from './CartesOffres.jsx';
import CeQueVrmFait from './CeQueVrmFait.jsx';
import { tr } from '../i18n/index.js';

export default function OffresV3({ lien, bientot = null, niveau = 1, avant = null, parrain = null }) {
  return (<>
    <CartesOffres lien={lien} bientot={bientot} niveau={niveau} avant={avant} parrain={parrain}/>
    <h2 className="vt-h2 vt-h2-centre">{tr('accueil.benef.titre')}</h2>
    <CeQueVrmFait/>
  </>);
}
