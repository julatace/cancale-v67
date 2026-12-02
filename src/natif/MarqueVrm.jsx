// ═══════════════════════════════════════════════════════════════════════════
// LA MARQUE VRM — un mot-symbole dessiné (1er déc., Julien : « en haut à gauche, le logo VRM est en carré, j'aime pas du tout »)
// ═══════════════════════════════════════════════════════════════════════════
// Plus d'image carrée (l'icône d'application, /vrm-logo-v5-*.png, reste l'icône de l'écran d'accueil et du navigateur) :
// en tête de la barre latérale, les trois lettres tracées au trait, à l'encre de la page (`currentColor`), sans tuile,
// sans fond, sans bord. Dessin vectoriel (aucune police) : le même rendu sur chaque appareil, net à toute échelle.
// Récit et options écartées : docs/passation/2026-12-01-coque-logo-nom.md. Banc : scripts/bancs/coque-logo-nom.cjs (L1).
import React from 'react';

// Trois dessins ont été montrés (1er déc.) : A « trait » (monoligne fine), B « gras » (retenu), C « diode » (monoligne + le trait
// d'accent sous le V) — captures dans le récit. Seul B reste : les lettres épaisses à angles vifs et la PERLE (couleur du bouton
// plein), qui tient à 17 px et se lit comme une marque, pas comme un titre.
const DESSIN = { l: 66, chemins: ['M2 2 8 18 14 2', 'M21.6 18V2h6.3a4.75 4.75 0 0 1 0 9.5h-6.3M27.4 11.5 33 18', 'M40.4 18V2l7.3 10.3L55 2v16'], epaisseur: 3.6 };

export default function MarqueVrm({ hauteur = 18, titre = 'VRM', className = '', attrs = null }) {
  const v = DESSIN;
  const largeur = Math.round((v.l / 20) * hauteur);
  // La boîte du dessin a 3 unités d'air en haut et en bas (26 pour 20 de lettres) : rien ne touche le bord, et la marque
  // tient une cible de lecture de 24 px de haut (banc iphone-reprise O : « le mot VRM entier »).
  const haut = Math.round((26 / 20) * hauteur);
  return (
    <span className={'n-marque-vrm' + (className ? ' ' + className : '')} data-marque-vrm="" role="img" aria-label={titre} {...(attrs || {})}>
      <svg viewBox={`0 -3 ${v.l} 26`} width={largeur} height={haut} aria-hidden="true" focusable="false"
        fill="none" stroke="currentColor" strokeWidth={v.epaisseur} strokeLinecap="butt" strokeLinejoin="miter">
        {v.chemins.map((d) => <path key={d} d={d}/>)}
        <circle className="n-marque-perle" cx="62.6" cy="16.2" r="2.3" stroke="none"/>
      </svg>
    </span>
  );
}
