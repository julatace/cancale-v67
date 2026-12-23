// ── src/natif/Interrupteur.jsx — L'INTERRUPTEUR DE VRM, UN SEUL (17 déc., Julien : « de beaux interrupteurs ») ────────────
// Le dessin d'iOS : une piste de 51 × 31, un pouce de 27 qui glisse avec un léger ressort (et s'étire quand on appuie), la
// zone touchée de 44 de haut. Allumé = la piste à l'encre (`--n-v3-actif`), le pouce contrasté ; éteint = une piste grise.
// « Réduire les animations » : il change de côté sans glisser. Le dessin vit dans src/natif/natif.css (classe `n-switch`).
//
// Une forme, trois éléments (pour ne rien casser de ce que les écrans et les bancs lisent) :
//   element="case"   (défaut) une `<input type="checkbox" role="switch">` : `checked`, onChange(nouvelEtat) ;
//   element="bouton" un `<button role="switch" aria-checked>` : onChange(nouvelEtat) (ou onClick(e), comme avant) ;
//   dessin           le dessin seul (`<span aria-hidden>`) posé dans une rangée-bouton qui porte déjà `role="switch"`
//                    (son état vient de `actif`).
// Props : actif (ou on) · onChange · onClick · libelle (ou label) · indisponible (ou disabled) · attrs · className.
// `actif` non booléen (undefined/null, « pas su ») : le pouce au milieu, `aria-checked="mixed"` (bouton seulement).
import React from 'react';
import { cx } from './outils.js';

export function Interrupteur({ actif, on, onChange = null, onClick = null, libelle = '', label = '', indisponible = false, disabled = false,
  element = 'case', dessin = false, arreter = false, attrs = null, className = '', ...reste }) {
  const etat = actif !== undefined ? actif : on;
  const sur = etat === true;
  const pasSu = etat !== true && etat !== false;
  const nom = libelle || label || undefined;
  const ferme = !!(indisponible || disabled);
  const data = { 'data-n-switch': pasSu ? 'pas-su' : sur ? 'on' : 'off' };
  if (dessin) return <span className={cx('n-switch', 'n-switch-dessin', className)} aria-hidden="true" {...data} {...(attrs || {})}/>;
  if (element === 'bouton') {
    return (
      <button type="button" role="switch" aria-checked={pasSu ? 'mixed' : sur} aria-label={nom} disabled={ferme}
        className={cx('n-switch', className)} {...data}
        onClick={(e) => { if (arreter) e.stopPropagation(); if (ferme) return; if (onClick) onClick(e); if (onChange) onChange(!sur); }}
        {...reste} {...(attrs || {})}/>
    );
  }
  return (
    <input type="checkbox" role="switch" className={cx('n-switch', className)} checked={sur} aria-label={nom}
      aria-disabled={indisponible ? 'true' : undefined} disabled={disabled || undefined} {...data}
      onChange={(e) => { if (indisponible) return; if (onChange) onChange(e.target.checked, e); }}
      {...reste} {...(attrs || {})}/>
  );
}

export default Interrupteur;
