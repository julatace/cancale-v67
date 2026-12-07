// ═══════════════════════════════════════════════════════════════════════════
// LA MINIATURE DE L'ARTICLE D'UN FIL (3 déc. 2026, messages-beaux 2)
// ═══════════════════════════════════════════════════════════════════════════
// La photo de l'annonce (déjà captée, reliée au fil PAR IDENTITÉ par l'écran) ; sans photo, ou photo perdue, le glyphe
// « image » du jeu commun (un cadre photo, gris sur le ton de la carte) — jamais un carré vide, jamais un dessin d'objet :
// les vendeurs vendent de tout (vêtements compris), aucune chaussure dessinée. Taille fixe : rien ne bouge quand l'image
// arrive. Affichage seul.
import React from 'react';
import { Glyphe } from '../natif/icones.jsx';

function Repli() {
  return <Glyphe nom="image" taille={20} className="vrm-mb-repli"/>;
}

export function MiniatureArticle({ photo = null, Photo = null, className = '' }) {
  const [perdue, setPerdue] = React.useState(false);
  React.useEffect(() => { setPerdue(false); }, [photo]);
  const avecPhoto = !!(photo && Photo && !perdue);
  return (
    <span className={'vrm-mb-miniature' + (className ? ' ' + className : '')} data-miniature={avecPhoto ? 'photo' : 'repli'} aria-hidden="true">
      {avecPhoto
        ? <Photo src={photo} alt="" loading="lazy" repli={<Repli/>} onError={() => setPerdue(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
        : <Repli/>}
    </span>
  );
}
export default MiniatureArticle;
