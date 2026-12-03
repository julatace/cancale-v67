// ═══════════════════════════════════════════════════════════════════════════
// LA MINIATURE DE L'ARTICLE D'UN FIL (3 déc. 2026, messages-beaux 2)
// ═══════════════════════════════════════════════════════════════════════════
// La photo de l'annonce (déjà captée, reliée au fil PAR IDENTITÉ par l'écran) ; sans photo, ou photo perdue, une silhouette
// de basket au trait (dessin local, pas une icône du jeu commun) — jamais un carré gris vide. Taille fixe : rien ne bouge
// quand l'image arrive. Affichage seul.
import React from 'react';

function Silhouette() {
  return (
    <svg className="vrm-mb-silhouette" data-paire-silhouette="" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 16.5V9.2a1 1 0 0 1 1.3-.95l2.9.95 1.6 2.3 2.4-1.1 7.2 3.4A3 3 0 0 1 21 16.5v.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>
      <path d="M3 15.5h18"/>
      <path d="m10.2 12.2.9 1.3"/>
      <path d="m12.6 11.3.9 1.3"/>
    </svg>
  );
}

export function MiniaturePaire({ photo = null, Photo = null, className = '' }) {
  const [perdue, setPerdue] = React.useState(false);
  React.useEffect(() => { setPerdue(false); }, [photo]);
  const avecPhoto = !!(photo && Photo && !perdue);
  return (
    <span className={'vrm-mb-miniature' + (className ? ' ' + className : '')} data-miniature={avecPhoto ? 'photo' : 'silhouette'} aria-hidden="true">
      {avecPhoto
        ? <Photo src={photo} alt="" loading="lazy" repli={<Silhouette/>} onError={() => setPerdue(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
        : <Silhouette/>}
    </span>
  );
}
export default MiniaturePaire;
