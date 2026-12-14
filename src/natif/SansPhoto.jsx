import React from 'react';
import { cx } from './outils.js';
import { vendReel } from '../profilVendeur.js';   // (12 déc., lot stock) la silhouette d'un article sans photo : selon ce qu'il vend

// (14 déc., audit visuel T7/#25) LA vignette « sans photo », UNE pour toute l'app : Annonces, Ventes, Achats, annulés/retours et la
// vignette v4 montraient trois dessins différents (silhouette dans un carré, icône image, silhouette sans fond). Désormais le même
// carré (surface 2, rayon 14, `.n-v4-vig` de v4.css) et la même silhouette. `taille` en px, 0 = remplit son parent. Les classes
// d'avant (`className`) restent posées pour les bancs qui les lisent ; `data-n-sans-photo` la désigne partout.
// Chez qui ne vend pas que des sneakers (`vendReel`), un carton neutre — jamais une chaussure pour un sac.
export function SilhouetteV4() {
  if (vendReel() !== 'sneakers') return <svg className="n-v4-silhouette" viewBox="0 0 40 20" aria-hidden="true" data-v4-forme="carton"><path d="M10 7l3-4h14l3 4v12H10z"/></svg>;
  return <svg className="n-v4-silhouette" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z"/></svg>;
}
export function SansPhoto({ taille = 0, rayon = null, className = '', attrs = null }) {
  const style = taille ? { width: taille, height: taille, ...(rayon != null ? { borderRadius: rayon } : {}) } : (rayon != null ? { borderRadius: rayon } : undefined);
  return (
    <span className={cx('n-v4-vig', !taille && 'n-v4-vig-plein', className)} style={style} data-v4-vig="vide" data-n-sans-photo="" aria-hidden={attrs && attrs['aria-label'] ? undefined : 'true'} {...(attrs || {})}>
      <SilhouetteV4/>
    </span>
  );
}
