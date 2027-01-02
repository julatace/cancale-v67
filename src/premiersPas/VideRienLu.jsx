// (1er janv. 2027, v25 nouveau client) UN PREMIER COMPTE RELIÉ, RIEN ENCORE LU : Ventes disait « n'ont pas pu être lues » et Achats « Impossible de charger
// ces données » : un ÉCHEC, alors que l'extension n'a simplement encore rien rangé. La même phrase et LE même geste qu'Annonces et Messages
// (src/rienLu.js). Une vraie lecture ratée (`useRienLu` ≠ true) garde son message et « Réessayer » : c'est `raté` qui la porte.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Icon } from '../App.jsx';
import { Vide, Bouton } from '../natif/index.js';
import { useRienLu, useGesteRienLu, useDireRienLu } from '../rienLu.js';

export function VideRienLu({ ecran = 'ventes', rate = null }) {
  const rien = useRienLu();
  const g = useGesteRienLu();
  useDireRienLu(ecran, rien === true);
  if (rien !== true) return rate;
  return <div data-rien-lu={ecran}><Vide icone={<Icon name="eye" size={40}/>} phrase={tr('rienlu.' + ecran)} detail={tr('rienlu.' + ecran + '.detail')}
    action={<Bouton variante="plein" onClick={g.faire} attrs={{ 'data-rien-lu-geste': g.cle }}>{tr(g.cle === 'ebay' ? 'v4.vide.rienLu.ebay' : g.cle === 'ouvrir' ? 'v4.vide.rienLu.ouvrir' : 'v4.vide.rienLu.brancher')}</Bouton>}/></div>;
}
export default VideRienLu;
