// ── src/graphes/Porte.jsx — la porte des graphiques (26 déc. 2026) : le mur (src/graphes/Graphes.jsx) et ses calculs se chargent À LA
// DEMANDE ; sa place est tenue en attendant (une boîte de la hauteur du premier graphique), rien ne pèse au démarrage.
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { chargerMur } from './chargerMur.js';
const Mur = lazySur(() => chargerMur(), { raison: 'fond' });
// (2 janv., chargement stable) `attente` : les cases de l'écran pendant ce temps (jamais un vide).
export function PorteGraphes({ place = 420, attente = null, ...props }) {
  return <React.Suspense fallback={<div style={{ minHeight: place }} data-gx-attente="" aria-busy="true">{attente}</div>}><Mur {...props}/></React.Suspense>;
}
