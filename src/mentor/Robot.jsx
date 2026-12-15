// ── LE ROBOT DE VRM, DANS L'APP (15 déc. 2026) ───────────────────────────────────────────────────────────────────────────
// Julien : « Prends le petit robot en bas à gauche de l'extension : qu'il soit le conseiller, la mascotte. » LE MÊME dessin que
// celui de l'extension (vinted-sync-extension/vrm-capte.js, `.tete`, viewBox 44×44 : antenne, crâne arrondi rx 14, deux yeux
// pilules, le sourire de « content ») — même trait, mêmes proportions. Ici il ne cligne pas (Julien : « il ne crie pas, ne
// clignote pas ») ; seule une entrée douce est permise (src/mentor/conseiller.css, coupée par `prefers-reduced-motion`).
// `humeur` : 'regarde' (par défaut : les yeux vers la bulle) · 'content'.
// ⚠️ `scripts/audit-mentor.cjs` compare ses formes à celles de l'extension : ne pas le redessiner à la main.
import React from 'react';

export const ROBOT_FORMES = Object.freeze({
  antenneLigne: 'M22 7V2.6',
  crane: { x: 3, y: 7, width: 38, height: 34, rx: 14 },
  yeux: [{ x: 13.5, y: 18, width: 5.5, height: 9, rx: 2.75 }, { x: 25, y: 18, width: 5.5, height: 9, rx: 2.75 }],
});

export default function Robot({ taille = 32, humeur = 'regarde', className = '' }) {
  const c = ROBOT_FORMES.crane;
  return (
    <svg className={'mentor-robot' + (className ? ' ' + className : '')} data-mentor-robot={humeur} viewBox="0 0 44 44" width={taille} height={taille} aria-hidden="true" focusable="false">
      <line x1="22" y1="7" x2="22" y2="2.6" className="mentor-robot-trait" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="22" cy="2.4" r="2.2" className="mentor-robot-corps" strokeWidth="1"/>
      <rect x={c.x} y={c.y} width={c.width} height={c.height} rx={c.rx} className="mentor-robot-corps" strokeWidth="1"/>
      {humeur === 'content'
        ? <g className="mentor-robot-joie" fill="none" strokeWidth="2.4" strokeLinecap="round"><path d="M13 24.5q3-4.2 6 0"/><path d="M25 24.5q3-4.2 6 0"/><path d="M18.5 31q3.5 2.6 7 0"/></g>
        : <g className="mentor-robot-yeux" transform={humeur === 'regarde' ? 'translate(2.5 -1)' : undefined}>
          {ROBOT_FORMES.yeux.map((o, i) => <rect key={i} {...o} className="mentor-robot-oeil"/>)}
        </g>}
    </svg>
  );
}
