// ── LA PLACE DU ROBOT QUI CONSEILLE (11 déc., robot-conseiller) ──────────────────────────────────────────────────────
// La ligne du robot (src/conseils/LigneConseil.jsx) se pose SOUS le titre de l'écran, jamais au-dessus (le « À faire » de la
// coque n'est jamais au-dessus du titre). Au téléphone le titre est dans la barre de la coque : la ligne suit la coque.
// À l'ordinateur, un écran qui écrit SON titre dans la page pose `PlaceRobot` juste sous lui ; la coque y rend la ligne
// (portail, App.jsx `RobotIci`). La place est RÉSERVÉE ici (même hauteur que la ligne) : rien ne saute à son arrivée.
// Petit exprès : ce fichier part avec le démarrage.
import React from 'react';
import { MQ_TELEPHONE } from '../coque.js';

export const estTelRc = () => { try { return window.matchMedia(MQ_TELEPHONE).matches; } catch (_) { return false; } };
// Les valeurs de src/conseils/conseils.css (`.vrm-rc-place`, `.is-tel`, `.vrm-rc-ici`).
export const reserveRc = (dansPlace) => (estTelRc() ? { minHeight: 60, margin: '4px 22px 8px' } : dansPlace ? { minHeight: 52 } : { minHeight: 52, margin: '0 16px 12px' });

// `marge` : l'alignement sur la colonne de l'écran (Ma journée : ses cartes sont à 16 px du bord de la page).
export function PlaceRobot({ ecran, marge }) {
  if (estTelRc()) return null;
  return <div className="vrm-rc-ici" data-robot-ici={ecran} style={{ minHeight: 52, marginBottom: 12, ...(marge || {}) }}/>;
}
