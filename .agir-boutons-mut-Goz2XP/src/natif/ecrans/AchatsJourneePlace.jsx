// (15 déc. soir, lot stats-achats ; 16 déc., lot achats-journee) LA PLACE de la section « Achats » de Ma journée, tenue AVANT son
// arrivée (chargée à part : rien de plus au démarrage) : le titre, le bloc des cases et le graphique, en squelette, aux hauteurs
// FIXES des indicateurs (src/natif/v4.css) — la section arrivée a exactement la même géométrie : rien ne saute.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Lab, ListeChiffres } from '../v4.jsx';
import './achats-journee.css';

export const CLE_PERIODE_JOURNEE = 'vrm_v4_ind_periode';   // la période des indicateurs de Ma journée (IndicateursJournee.jsx)

function BlocPlace() {
  const os = <span className="n-v4-os n-v4-os-case" aria-hidden="true"/>;
  const c = (k, grand) => <div key={k} className={'n-v4-ind-c' + (grand ? ' is-grand' : '')}><span className="n-v4-ind-l">{' '}</span><span className="n-v4-ind-v">{os}</span><span className="n-v4-ind-s">{' '}</span></div>;
  return (
    <section className="n-v4-ind-bloc">
      <div className="n-v4-ind">{c('a', true)}{c('b')}{c('c')}</div>
      <div className="n-v4-ind n-v4-ind-deux n-aj-compare">{c('d')}{c('e')}</div>
      <div className="n-v4-ind-graphe n-aj-graphe"><div className="n-v4-ind-tete"/><div className="n-v4-ind-batons"/><p className="n-v4-ind-legende">{' '}</p></div>
    </section>
  );
}

export function PlaceAchats({ cote = false }) {
  return (
    <section className="n-sa-journee n-aj" data-sa-journee="lecture" aria-busy="true">
      <Lab>{tr('aj.titre')}</Lab>
      {cote ? <div className="n-v4-ind-tout n-v4-ind-cote">{[0, 1, 2].map((k) => <div key={k} className="n-v4-ind-col-periode"><Lab>{' '}</Lab><BlocPlace/></div>)}</div>
        : <div className="n-v4-ind-tout"><BlocPlace/></div>}
      <ListeChiffres lignes={[{ cle: 'a', libelle: <span className="n-v4-os n-v4-os-sous" aria-hidden="true"/>, valeur: ' ' }]}/>
    </section>
  );
}
