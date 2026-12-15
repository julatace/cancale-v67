// ════════════════════════════════════════════════════════════════════════════
//  (15 déc., premier-jour — exigence de Julien) LE ROBOT DE VRM, conseiller et mascotte : le MÊME dessin que le petit robot
//  de l'extension (vinted-sync-extension/vrm-capte.js, `.bot` / `.tete`, viewBox 44) — crâne d'encre, antenne, deux yeux qui
//  clignent, sourire « content ». Le chantier « mentor » (claude/mentor-accompagnement-15dec) en fait le composant unique de
//  l'app : s'il arrive avec le sien, on garde UN seul fichier (même dessin, mêmes humeurs).
//  Humeurs (comme l'extension) : 'regarde' · 'content' · 'souci' · 'doute' ; sans humeur, il est posé.
//  Décoratif (aria-hidden) : ce qu'il « dit » est écrit à côté, en texte. Taille fixe (aucun saut de mise en page).
//  Mouvement réduit ⇒ il ne cligne pas (premiers-pas.css).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

export function RobotVRM({ taille = 44, humeur = null, className = '' }) {
  return (
    <span className={'vrm-robot ' + className} data-vrm-robot={humeur || ''} style={{ width: taille, height: taille }} aria-hidden="true">
      <svg className="vrm-robot-tete" viewBox="0 0 44 44" width={taille} height={taille} focusable="false">
        <line x1="22" y1="7" x2="22" y2="2.6" stroke="#0B0B0D" strokeWidth="2" strokeLinecap="round"/>
        <circle className="vrm-robot-antenne" cx="22" cy="2.4" r="2.2" fill="#0B0B0D" stroke="rgba(255,255,255,.28)" strokeWidth="1"/>
        <rect x="3" y="7" width="38" height="34" rx="14" fill="#0B0B0D" stroke="rgba(255,255,255,.16)" strokeWidth="1"/>
        <g className="vrm-robot-yeux">
          <rect className="vrm-robot-oeil" x="13.5" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/>
          <rect className="vrm-robot-oeil" x="25" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/>
        </g>
        <g className="vrm-robot-joie" fill="none" stroke="#F5F5F7" strokeWidth="2.4" strokeLinecap="round">
          <path d="M13 24.5q3-4.2 6 0"/><path d="M25 24.5q3-4.2 6 0"/><path d="M18.5 31q3.5 2.6 7 0"/>
        </g>
      </svg>
    </span>
  );
}
export default RobotVRM;
