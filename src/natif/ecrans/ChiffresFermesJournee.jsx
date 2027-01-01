// ── LES SOMMES HORS OFFRE, SUR AUJOURD'HUI (31 déc. 2026) ──────────────────────────────────────────────────────────
// Au Gratuit, la place de la courbe et des indicateurs dit ce qu'il y aurait, sans aucun chiffre (ni vrai, ni flouté, ni inventé).
// Même hauteur que la courbe : l'écran garde sa mise en page. Le toucher ouvre l'écran des offres, jamais un paiement.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Bouton, Groupe, Rangee } from '../index.js';
import { Cadenas } from '../../abonnement/Cadenas.jsx';
import { cleNomOffre } from '../../abonnement/offresInclus.js';
import { OFFRE_CIBLE_CALCULS } from '../../abonnement/calculsOffre.js';
import './chiffresFermes.css';

export function ChiffresFermesJournee({ onVoir }) {
  return (
    <div className="n-cfj" data-journee-fermee="">
      <p>{tr('calculs.jour.phrase')}</p>
      <Bouton variante="teinte" onClick={onVoir} attrs={{ 'data-journee-offre': OFFRE_CIBLE_CALCULS }}>{tr('calculs.ecran.bouton', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) })}</Bouton>
    </div>
  );
}
export function AvecOffreJournee({ nom, onVoir }) {
  return (
    <div className="n-cfj-liste">
      <Groupe titre={nom} attrs={{ 'data-journee-avec-offre': '' }}>
        {['periodes', 'achats', 'objectif'].map((k) => <Rangee key={k} titre={tr('calculs.jour.' + k)} fin={<Cadenas taille={16}/>} onClick={onVoir} attrs={{ 'data-journee-verrou': k }}/>)}
      </Groupe>
    </div>
  );
}
