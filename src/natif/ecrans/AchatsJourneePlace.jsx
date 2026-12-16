// (15 déc. soir, lot stats-achats) LA PLACE de la section « Achats » de Ma journée, tenue AVANT son arrivée (chargée à part : rien de
// plus au démarrage) : le titre et la forme vue la dernière fois sur cet appareil — une ligne (le parcours) ou trois rangées de tuiles
// (le coefficient calculé) — en squelette. Les mêmes composants que la section : son arrivée ne pousse rien (aucun saut).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { DuoCases, Lab, ListeChiffres } from '../v4.jsx';
import './achats-journee.css';

export const CLE_PERIODE_JOURNEE = 'vrm_v4_ind_periode';   // la période des indicateurs de Ma journée (IndicateursJournee.jsx)
const CLE_FORME = 'vrm_sa_journee_forme';                   // une commodité de CET appareil : rien de compté n'y vit
export const lireForme = () => { try { return localStorage.getItem(CLE_FORME) === 'tuiles' ? 'tuiles' : 'ligne'; } catch (_) { return 'ligne'; } };
export const poserForme = (f) => { try { localStorage.setItem(CLE_FORME, f === 'tuiles' ? 'tuiles' : 'ligne'); } catch (_) { /* rien */ } };

export function PlaceAchats() {
  const forme = lireForme();
  const os = <span className="n-v4-os n-v4-os-sous" aria-hidden="true"/>;
  return (
    <section className="n-sa-journee" data-sa-journee="lecture" data-sa-journee-place={forme} aria-busy="true">
      <Lab>{tr('sa.journee.titre')}</Lab>
      {forme === 'tuiles' ? <>
        <DuoCases cases={[{ cle: 'a', valeur: undefined, libelle: ' ' }, { cle: 'b', valeur: undefined, libelle: ' ' }]}/>
        <DuoCases cases={[{ cle: 'a', valeur: undefined, libelle: ' ' }, { cle: 'b', valeur: undefined, libelle: ' ' }]}/>
        <DuoCases cases={[{ cle: 'a', valeur: undefined, libelle: ' ' }, { cle: 'b', valeur: undefined, libelle: ' ' }]}/>
      </> : <ListeChiffres lignes={[{ cle: 'a', libelle: os, valeur: ' ' }]}/>}
    </section>
  );
}
