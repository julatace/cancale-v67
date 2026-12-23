// ── src/natif/V4Dialogue.jsx — LE DIALOGUE v4 (10 déc. 2026, lot « Pop-ups v4 ») ─────────────────────────────────────────
// Julien : « Fais des vrais pop-up. Par exemple “ton extension est en retard”, c'est pas très beau, fais un vrai pop-up beau. »
// UN seul dessin pour tout ce qui demande une réponse : au téléphone, une feuille qui monte du bas (poignée, voile, zone sûre) ;
// à l'ordinateur, une carte centrée de 440 px au plus sur un voile. Tout le comportement vient de <Feuille> (portail, piège de
// focus, Échap, toucher le voile, geste « retour » `FermeAuRetour`, le focus revient d'où il venait) : rien n'est refait ici.
// L'anatomie, fixe :
//   · une petite icône dans un rond (facultative) ;
//   · un titre court (6 mots au plus) ;
//   · UNE phrase en mots simples (`texte`) ;
//   · UNE action principale (le bouton blanc v4, `principal`) et une secondaire discrète (`secondaire`) ;
//   · `tertiaire` (rare) : un lien discret sous les deux (jamais trois boutons côte à côte).
// `children` : un contenu de plus (des étapes…), posé entre la phrase et les boutons.
// Props : ouverte, onFermer, icone (nœud), titre, texte, principal { libelle, onClick, attrs }, secondaire { libelle, onClick },
//         tertiaire { libelle, onClick }, attrs (posés sur la feuille), children.
import React from 'react';
import { Feuille } from './Feuille.jsx';
import { BoutonBlanc } from './v4.jsx';
import './v4-dialogue.css';

export function V4Dialogue({ ouverte = true, onFermer, icone = null, titre = '', texte = '', principal = null, secondaire = null, tertiaire = null, attrs = null, className = '', z = null, children = null }) {
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre="" className={'n-v4d' + (className ? ' ' + className : '')} z={z} attrs={{ 'data-v4-dialogue': '', 'aria-label': titre || undefined, ...(attrs || {}) }}>
      <div className="n-v4d-corps">
        {icone ? <span className="n-v4d-icone" aria-hidden="true">{icone}</span> : null}
        {titre ? <h2 className="n-v4d-titre" data-v4d-titre="">{titre}</h2> : null}
        {texte ? <p className="n-v4d-texte" data-v4d-texte="">{texte}</p> : null}
        {children ? <div className="n-v4d-plus">{children}</div> : null}
        <div className="n-v4d-actions">
          {principal ? <BoutonBlanc onClick={principal.onClick} attrs={{ 'data-v4d-principal': '', ...(principal.attrs || {}) }}>{principal.libelle}</BoutonBlanc> : null}
          {secondaire ? <button type="button" className="n-v4d-secondaire" data-v4d-secondaire="" onClick={secondaire.onClick}>{secondaire.libelle}</button> : null}
          {tertiaire ? <button type="button" className="n-v4d-tertiaire" data-v4d-tertiaire="" onClick={tertiaire.onClick}>{tertiaire.libelle}</button> : null}
        </div>
      </div>
    </Feuille>
  );
}
export default V4Dialogue;
