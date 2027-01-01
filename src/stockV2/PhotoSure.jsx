// UNE PHOTO D'ARTICLE, OU SON REPLI (1er janv. 2027, v20-stock). Une photo retirée par son site ou injoignable laissait l'icône d'image
// cassée du navigateur dans la case : à l'erreur, le repli (silhouette ou carton) prend sa place, comme `VignetteV4` (src/natif/v4.jsx).
import React from 'react';
export function PhotoSure({ src, repli = null, paresseuse = false }) {
  const [ko, setKo] = React.useState('');
  if (!src || ko === src) return repli;
  return <img src={src} alt="" loading={paresseuse ? 'lazy' : undefined} decoding="async" draggable="false" onError={() => setKo(src)}/>;
}
