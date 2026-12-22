// ── LE PETIT ROBOT VRM — « RECONNU PAR VRM », LE CONSEILLER ET LA FÊTE DES VENTES (14 déc. → 21 déc.) ──────────────────────────────────────
// Le 12 déc. (« Le robot, ce n'est pas du tout ce que je veux ») le robot a quitté les conseils. Le 14 déc., Julien le redemande
// pour UN usage : la marque invisible (« avec de vraies animations, avec le robot, toujours dans le style de l'application »).
// Il vit dans l'île de reconnaissance (src/reconnu/), la courte explication du filigrane, la ligne « Filigrane » du studio, le
// conseiller (src/mentor/) et les Premiers pas — et depuis le 21 déc. (Julien : « Oui on garde la fête du robot, fait une belle
// animation, je le vois bien tourner en rond comme ça autour de l'écran. Et après exploser tu vois en confetti. ») dans la FÊTE
// d'une vente prouvée (src/ecrans/FeteVente.jsx, src/robot/fete.css). scripts/audit-robot-conseiller.cjs refuse toujours sa tête
// ailleurs (les conseils restent des notifications).
// Le dessin est CELUI de l'extension (vinted-sync-extension/vrm-capte.js), recopié TEL QUEL par
// scripts/recopier-robot-extension.cjs dans ./dessin.js — une seule source, jamais redessiné ici.
// Attitudes (les formes du dessin, rien d'autre ; 200 à 400 ms, courbes douces) :
//   · 'pose'  : il pose la marque (un petit hochement, le tampon) ;
//   · 'lit'   : il LIT la marque (les yeux balaient de gauche à droite, une fois) ;
//   · 'bien'  : il sourit — reconnu ;
//   · 'relie' : le sourire, l'antenne s'allume (A → B, le N° se garde) ;
//   · 'souci' : les yeux plissés — un conflit (deux annonces actives de la même paire).
// Décoratif : `aria-hidden` (le texte à côté dit tout). `prefers-reduced-motion` ⇒ aucune animation, l'attitude finale seule.
import React from 'react';
import { ROBOT_VIEWBOX, ROBOT_CORPS } from './dessin.js';
import './robot.css';

export const ATTITUDES = ['pose', 'lit', 'bien', 'relie', 'souci'];

export default function Robot({ attitude = 'bien', taille = 28, className = '' }) {
  const a = ATTITUDES.includes(attitude) ? attitude : 'bien';
  return (
    <span className={'vrm-robot' + (className ? ' ' + className : '')} data-robot-attitude={a} style={{ width: taille, height: taille }} aria-hidden="true">
      <svg className="vrm-robot__tete" viewBox={ROBOT_VIEWBOX} focusable="false" dangerouslySetInnerHTML={{ __html: ROBOT_CORPS }} />
    </span>
  );
}
