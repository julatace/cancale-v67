// (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») LA PLACE de la rangée « En attente de publication » pendant que
// son module arrive (import à la demande, puis `app()`) : la même rangée, au même gabarit (titre + une ligne dessous), sans
// nombre ni geste — avant, elle naissait au-dessus de la liste déjà peinte et la poussait de 76 px.
import React from 'react';
import { Groupe, Rangee, LigneAlerte, IconeV3, useOrdinateur } from '../natif/index.js';
import { tr } from '../i18n/index.js';

export default function PlaceDossier() {
  // (8 déc., maquette v3) au téléphone, la place de la LIGNE d'alerte (même gabarit que celle qui arrive)
  const ordi = useOrdinateur();
  if (!ordi) return <LigneAlerte icone={<IconeV3 nom="horloge"/>} texte={tr('ea.titre')} attrs={{ 'data-ea-dossier-place': '', 'aria-busy': 'true' }}/>;
  return (
    <Groupe attrs={{ 'data-ea-dossier-place': '', 'aria-busy': 'true' }}>
      <Rangee titre={tr('ea.titre')} sousTitre={' '} fin="chevron"/>
    </Groupe>
  );
}
