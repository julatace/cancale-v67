// « Photos · Liste » au bout de la rangée des plateformes d'Achats (ordinateur, 8 déc., Achats v3). À part d'AchatsV3.jsx :
// la coque l'importe, et AchatsV3 (avec sa feuille de style) reste dans le morceau d'Achats, chargé à la demande (budget-vitesse).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Capsule } from '../v3.jsx';
import { poserVueAchats } from '../../achats/vitrineRetraits.js';
import './vue-achats-capsule.css';

export function VueAchatsCapsule() {
  return <Capsule libelle={tr('av.vue.libelle')} valeur="photos" onChange={(v) => { if (v === 'liste') poserVueAchats('tableau'); }} className="av3-vue"
    options={[{ cle: 'photos', libelle: tr('av.vue.photos'), attrs: { 'data-av-vue-choix': 'photos' } }, { cle: 'liste', libelle: tr('av.vue.liste'), attrs: { 'data-av-vue-choix': 'liste' } }]}
    attrs={{ 'data-av-vue': 'photos' }}/>;
}
