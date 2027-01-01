// Un pseudo se replie à ses séparateurs (« lea_ | sneakers », « adam. | martin92 »), jamais au milieu d'un mot : une occasion de
// coupure (<wbr>) après chaque « _ », « . », « - ». Le texte lu (et copié) reste le même. (20 nov. ; fichier à part le 1er janv. 2027.)
import React from 'react';

export function nomSecable(nom) {
  const t = String(nom == null ? '' : nom);
  if (!/[_.\-]/.test(t)) return t;
  // Sans lookbehind `(?<=…)` : Safari < 16.4 refuse de lire TOUT le fichier qui en contient un (audit-safari).
  const morceaux = (t.match(/[^_.\-]*[_.\-]|[^_.\-]+$/g) || [t]).flatMap((x, k) => (k ? [<wbr/>, x] : [x]));
  return React.createElement(React.Fragment, null, ...morceaux);   // enfants fixes, pas une liste : aucune clé d'index
}
