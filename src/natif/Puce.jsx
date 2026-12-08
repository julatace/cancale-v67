// ── src/natif/Puce.jsx — LA PILULE de VRM (24 nov., visuel-annonces ; dessin « Contour actif » le 8 déc.) ─────────────
// Un filtre qu'on allume et éteint (`presse` : vrai / faux ⇒ aria-pressed), un choix actif (`actif`), ou un menu (`menu` :
// le chevron de 12 px à 55 % ; l'écran pose aria-haspopup). Les écrans propres passent par elle, jamais par un <button> brut
// (audit-boutons-natifs).
// ⚠️ (8 déc., Julien : « le moins de phrases possible », « que des boutons », style choisi : « Contour actif ») LE DESSIN est
// celui de `n-contour` (src/natif/contour.css), le même pour toutes les pilules et les actions secondaires (`Actions`) :
// rond 999 px, 34 px dessinés dans une zone de 44, filet neutre de 1 px, fond transparent, texte 13 px normal, icône au trait
// de 16 px facultative ; la pilule choisie est PLEINE à l'encre (--n-pilule-actif / --n-sur-pilule-actif, 600). Jetons --n-*
// seulement, aucun orange. La classe de l'écran (ex. `n-ad-puce`) ne règle plus que la mise en page.
//   <Puce presse={on} icone={<Icon name="filter" size={16}/>} onClick={…}>Récents</Puce>
// (8 déc.) Le dessin est celui de la v3 validée (`n-v3-pilule`, src/natif/v3.css : 32 dessinés, 44 au doigt).
// `tuile` : un compteur qu'on touche (nombre + mot, ex. les statuts du Stock) garde le dessin de son écran, pas la pilule.
//   <Puce menu attrs={{ 'aria-haspopup': 'dialog' }} onClick={…}>Comptes</Puce>
import React from 'react';
import { cx } from './outils.js';
import { Glyphe } from './icones.jsx';
import './contour.css';

export function Puce({ presse, actif = false, tuile = false, icone = null, menu = false, onClick, className = '', attrs = null, children }) {
  return (
    <button type="button" className={cx(!tuile && 'n-contour n-v3-pilule', actif && 'is-actif', className)} aria-pressed={presse === undefined ? undefined : (presse ? 'true' : 'false')}
      data-n-puce="" onClick={onClick} {...(attrs || {})}>
      {icone ? <span className="n-contour-icone" aria-hidden="true">{icone}</span> : null}
      {children}
      {menu ? <span className="n-contour-menu" aria-hidden="true"><Glyphe nom="chevron" taille={12}/></span> : null}
    </button>
  );
}
export default Puce;
