// ══════════════════════════════════════════════════════════════════════════════
//  LA PLACE D'UN ARTICLE, DITE EN MOTS (4 déc. 2026, lot stock-simple)
//  « Garage · Étagère A · 2e rangée, 4e case » ; « Chambre · Portant · barre du haut, 3e cintre » ; « Commode · 2e tiroir ».
//  Les morceaux viennent de `placeDe` (src/stockPlaces.js, la règle) ; ici seulement les mots, par `tr` (5 langues).
// ══════════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';

const ord = (base, n) => (n === 1 ? tr(base + '.1') : tr(base + '.n', { n }));
// La place seule (sans la pièce ni le meuble).
export function placeSeule(p) {
  if (!p) return '';
  let txt;
  if (p.ligne === 'vrac') txt = tr('stp.vrac');
  else if (p.ligne === 'barre') {
    const barre = p.rangs <= 1 ? tr('stp.barre.seule') : p.r === 1 ? tr('stp.barre.haut') : p.r === p.rangs ? tr('stp.barre.bas') : tr('stp.barre.milieu');
    txt = barre + ', ' + ord('stp.cintre', p.c);
  } else if (p.ligne === 'tiroir') txt = ord('stp.tiroir', p.r) + (p.c > 1 ? ', ' + ord('stp.case', p.c) : '');
  else txt = ord('stp.rangee', p.r) + ', ' + ord('stp.case', p.c);
  return p.compartiment ? txt + ' · ' + tr('stp.compart', { n: p.compartiment }) : txt;
}
// La place entière : la pièce (si elle a un nom, ou si `avecPiece`), le meuble, la place.
export function placeEnMotsLongue(p, { avecPiece = true } = {}) {
  if (!p) return '';
  return [avecPiece && p.piece ? p.piece : '', p.meuble, placeSeule(p)].filter(Boolean).join(' · ');
}
