// LA MARQUE VRM — un mot-symbole dessiné (1er déc., Julien : « en haut à gauche, le logo VRM est en carré, j'aime pas du tout »).
// Plus d'image carrée (l'icône d'application, /vrm-logo-v5-*.png, reste l'icône de l'écran d'accueil et du navigateur) : les trois
// lettres tracées, à l'encre de la page (`currentColor`), et la perle (couleur du bouton plein) ; aucune tuile, aucun fond, aucun bord.
// Trois dessins montrés (trait · gras, retenu · diode) : docs/design/avant-apres/coque-marque-options.png. Boîte de 61 × 24 (3 unités
// d'air en haut et en bas : banc iphone-reprise O, « le mot VRM entier »). Récit : docs/passation/2026-12-01-coque-logo-nom.md.
import React from 'react';

export default function MarqueVrm() {
  return (
    <span className="n-marque-vrm" data-marque-vrm="" role="img" aria-label="VRM">
      <svg viewBox="0 -3 66 26" width="61" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="miter">
        <path d="M2 2 8 18 14 2M21.6 18V2h6.3a4.75 4.75 0 0 1 0 9.5h-6.3M27.4 11.5 33 18M40.4 18V2l7.3 10.3L55 2v16"/>
        <circle className="n-marque-perle" cx="62.6" cy="16.2" r="2.3" stroke="none"/>
      </svg>
    </span>
  );
}
