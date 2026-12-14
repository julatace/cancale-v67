// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ESPACE D'UN SITE (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes, c'est débile »).
// L'onglet Vinted, Leboncoin ou Vestiaire de la barre au choix (src/ongletsChoix.js) ouvrait la seule tâche Ventes filtrée
// sur le site. Il ouvre désormais SON espace, comme l'onglet eBay : le grand titre du site, puis une liste (icône + un mot + ›)
// de tout ce que VRM sait faire sur ce site. Chaque rangée ouvre l'écran QUI EXISTE déjà, filtré sur le site (la même
// navigation que les liens `?tab=plat_<site>&section=…`, src/navigationTache.js) : cet écran ne refait aucune règle.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Page } from '../natif/index.js';
import { IconeV3, ListeGroupee, LigneListe } from '../natif/v3.jsx';

// Les rubriques de chaque site : [clé, icône v3, où mener]. `section` : la tâche filtrée sur le site ; `vue` : un écran à part.
export const RUBRIQUES_SITE = Object.freeze({
  vinted: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['achats', 'colis', { section: 'achats' }],
    ['messages', 'message', { section: 'messages' }], ['favoris', 'etiquette', { vue: 'favoris' }], ['republier', 'repub', { vue: 'republier' }]],
  leboncoin: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
  vestiaire: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
});
export const SITES_ESPACE = Object.freeze(Object.keys(RUBRIQUES_SITE));

export default function EspaceSite({ site, onAller }) {
  const l = RUBRIQUES_SITE[site] || [];
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site }}>
      <ListeGroupee attrs={{ 'data-espace-site-rubriques': site }}>
        {l.map(([cle, icone, ou]) => (
          <LigneListe key={cle} icone={<IconeV3 nom={icone}/>} titre={tr('onglets.espace.' + cle)} fin="chevron"
            onClick={() => onAller && onAller(ou)} attrsCorps={{ 'data-espace-site-rubrique': cle }}/>
        ))}
      </ListeGroupee>
    </Page>
  );
}
