// ════════════════════════════════════════════════════════════════════════════
//  UN CALCUL DE RENDU GARDÉ TANT QUE RIEN DE CE QU'IL LIT N'A CHANGÉ (22 déc., stock-rapide)
//
//  Le Stock refaisait TOUT à chaque rendu (une touche tapée dans la recherche, une feuille ouverte) : les annonces
//  actuelles réunies par identité, les fiches, « À ranger », les rangées… Mesuré (banc stock-volume, 3 000 articles,
//  390 px, processeur ×4) : 8,9 s entre une touche et la liste à jour.
//  `useMemoLu(f, deps)` rend le résultat de `f` gardé tant que :
//    · chaque entrée React de `deps` est la MÊME (Object.is) ;
//    · aucune clé du stockage de l'appareil LUE par `f` (`load`, `localStorage.getItem` — notées par `suivreStockage`,
//      src/versionDonnees.js) n'a été écrite depuis (ici, dans un autre onglet, la fusion du nuage).
//  Une entrée oubliée dans `deps` rendrait un résultat périmé : chaque appelant liste TOUTES les valeurs React que `f`
//  lit. Une version qui change « pour rien » ne coûte qu'un calcul refait (jamais un chiffre faux). Rien n'est écrit ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { suivreStockage, stockageInchange } from './versionDonnees.js';

export const memesDeps = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));

export function useMemoLu(f, deps) {
  const ref = React.useRef(null);
  const g = ref.current;
  if (g && memesDeps(g.deps, deps) && stockageInchange(g.lu)) return g.val;
  const { r, lu } = suivreStockage(f);
  ref.current = { deps, val: r, lu };
  return r;
}
