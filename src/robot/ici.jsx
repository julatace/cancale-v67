// ── LE REPÈRE DU ROBOT QUI CONSEILLE (11 déc., robot-conseiller ; 12 déc., notifs-iphone) ─────────────────────────────────
// Depuis le 12 déc. (Julien : « Le robot, ce n'est pas du tout ce que je veux ») le robot ne dessine plus de ligne : ce qu'il a
// à dire arrive comme une notification d'iPhone (src/natif/Ile.jsx). `PlaceRobot` ne garde que le repère où la coque rend son
// composant (portail, App.jsx `RobotIci`) : AUCUNE hauteur, rien n'est réservé sous le titre. Petit exprès : part au démarrage.
import React from 'react';

// Plus rien à réserver (le repère n'a pas de hauteur) : gardé pour le repli de chargement de la coque.
export const reserveRc = () => ({});

// `marge` : ignorée depuis le 12 déc. (le repère n'occupe aucune place).
export function PlaceRobot({ ecran }) {
  return <div className="vrm-rc-ici" data-robot-ici={ecran} aria-hidden="true" style={{ height: 0, overflow: 'hidden' }}/>;
}
