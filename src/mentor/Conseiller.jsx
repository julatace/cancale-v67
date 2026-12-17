// ── LE CONSEILLER : UN accompagnement, la même règle partout (15 déc. 2026) ──────────────────────────────────────────────
// Julien : « Tu dois me remplacer en tant que mentor de l'application. Tout doit être beaucoup plus simple. » Puis : « Les
// pop-up qui aident doivent être de qualité, pas bâclées, pas de boutons qui bougent quand on swipe. Prends le petit robot… »
//
// Le robot de l'extension (src/mentor/Robot.jsx) tient une bulle SOBRE, posée DANS la page (jamais flottante sur la liste) :
//   · UNE phrase de 8 mots au plus (`phrase`) ;
//   · UNE touche qui mène au geste exact (`touche` : { libelle, onClick, attrs }) — 44 px, à une place FIXE dans la bulle ;
//   · « Pourquoi ? » replié pour le reste (`pourquoi`) ;
//   · rien d'autre : pas de croix « Compris », pas de minuterie, pas de clignotement.
// Il ne se rend QUE si l'appelant a quelque chose de SÛR à dire : la règle (src/mentor/regle.js) rend `null` quand la donnée est
// là ou quand on ne sait pas — l'appelant ne monte alors rien (il disparaît seul).
// Finition (Julien, 15 déc.) :
//   · AUCUN décalage de mise en page : la bulle a sa hauteur dès le premier rendu (aucune image à charger, police déjà là) ;
//     l'entrée est une opacité (+ 4 px de glissé du ROBOT seul) — jamais une hauteur animée ; l'appelant la pose là où rien ne
//     la suit (fin de page) ou dans une feuille déjà ouverte ;
//   · pendant un swipe ou un défilement, la touche ne bouge pas DANS la bulle : aucune transformation liée au défilement,
//     aucune position collante, `touch-action: pan-x pan-y` (le geste glisse la page, jamais la bulle) ;
//   · mouvement réduit ⇒ aucune animation.
// ⚠️ `scripts/audit-mentor.cjs` et le banc `scripts/bancs/mentor-conseiller.cjs` tiennent ces règles.
import React from 'react';
import Robot from './Robot.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import './conseiller.css';

export default function Conseiller({ cas, phrase, touche = null, pourquoi = null, humeur = 'regarde', attrs = null }) {
  if (!phrase) return null;
  return (
    <aside className="mentor" data-mentor={cas} aria-label={phrase} {...(attrs || {})}>
      <span className="mentor-tete"><Robot taille={32} humeur={humeur}/></span>
      <div className="mentor-bulle" data-mentor-bulle="">
        <p className="mentor-phrase" data-mentor-phrase="">{phrase}</p>
        {touche || pourquoi ? <div className="mentor-pied">
          {touche ? <Bouton variante="teinte" taille="normal" className="mentor-touche" onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); touche.onClick(); }}
            attrs={{ 'data-mentor-touche': touche.geste || '', ...(touche.attrs || {}) }}>{touche.libelle}</Bouton> : null}
          {pourquoi ? <Pourquoi attrs={{ 'data-mentor-pourquoi': '' }}>{pourquoi}</Pourquoi> : null}
        </div> : null}
      </div>
    </aside>
  );
}

// La mention discrète d'une LIGNE (« Pas de reçu ») : un texte court dans une ligne qui existe déjà (jamais une ligne de
// plus : la rangée garde sa hauteur), sans touche (la rangée entière se touche ; le geste est dans la fiche).
export function MentionLigne({ texte, etat = '', attrs = null }) {
  if (!texte) return null;
  return <span className="mentor-mention" data-mentor-mention={etat} {...(attrs || {})}>{texte}</span>;
}
