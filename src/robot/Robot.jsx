// ── LE PETIT ROBOT VRM DANS L'APP (11 déc., robot-conseiller) ──────────────────────────────────────────────────────────
// Le dessin est CELUI de l'extension (vinted-sync-extension/vrm-capte.js), recopié TEL QUEL par
// scripts/recopier-robot-extension.cjs dans ./dessin.js — une seule source, jamais redessiné ici.
// Quatre attitudes sobres (aucune nouvelle forme : les yeux et le sourire du dessin) :
//   · 'afaire' : il regarde de côté (l'humeur « regarde » de l'extension) — un geste attend ;
//   · 'bien'   : il sourit (l'humeur « content ») — tout est à jour ;
//   · 'souci'  : les yeux plissés — quelque chose ne va pas (deux articles sous un N°, un échec) ;
//   · 'passu'  : les yeux éteints — VRM n'a pas pu lire (« pas su » ne vaut pas « oui »).
// Décoratif : `aria-hidden` (la phrase à côté dit tout). `prefers-reduced-motion` ⇒ ni clignement ni transition.
// Partagé : la ligne de conseil (src/conseils/LigneConseil.jsx) et les retours d'action de l'app l'utilisent.
import React from 'react';
import { ROBOT_VIEWBOX, ROBOT_CORPS } from './dessin.js';
import './robot.css';

export const ATTITUDES = ['afaire', 'bien', 'souci', 'passu'];

export default function Robot({ attitude = 'afaire', taille = 28, className = '' }) {
  const a = ATTITUDES.includes(attitude) ? attitude : 'afaire';
  return (
    <span className={'vrm-robot' + (className ? ' ' + className : '')} data-robot-attitude={a} style={{ width: taille, height: taille }} aria-hidden="true">
      <svg className="vrm-robot__tete" viewBox={ROBOT_VIEWBOX} focusable="false" dangerouslySetInnerHTML={{ __html: ROBOT_CORPS }} />
    </span>
  );
}
