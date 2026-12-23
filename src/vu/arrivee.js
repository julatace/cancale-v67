// ══════════════════════════════════════════════════════════════════════════════
//  L'ARRIVÉE EN MOUVEMENT D'UNE LIGNE « NOUVEAU » (22 déc. 2026) — refaite SUR le registre partagé src/vu/nouveaute.js
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « on voit tout ça se répartir dans les différents onglets… en surbrillance… pour faire une distinction
// entre ce qui a été ajouté et ce qui était déjà là ». Les PR #2342/#2384 le faisaient avec un SECOND registre
// (`src/arrivees/`, `vrm_nonvus`) et une seconde étiquette par rangée : écartées (train 4). Ici, AUCUNE mémoire de plus :
// la ligne qui arrive est celle que `MarqueNouveau` (src/vu/Nouveaute.jsx) allume — même règle, même identité, même « vu ».
//
// Ce que fait le mouvement, et rien d'autre :
//   · la rangée hôte glisse de 6 px vers le haut en s'éclaircissant (opacité .55 → 1) ; la marque « Nouveau » apparaît en
//     fondu juste après (4 px) ;
//   · les rangées d'un même rendu arrivent l'une après l'autre (15 ms), au plus 8 décalées (120 ms en tout, src/CLAUDE.md) ; au-delà de 12 rangées d'un même
//     rendu, plus aucun mouvement (une liste de 1 000 ne s'anime jamais en entier) ;
//   · une rangée hors de l'écran n'est pas animée (personne ne la voit arriver) ;
//   · chaque ligne n'arrive qu'UNE fois par ouverture (une liste fenêtrée qui remonte une rangée ne la rejoue pas) ;
//   · `translate` et `opacity` seulement (aucune propriété de mise en page : aucun décalage, CLS nul) — `translate` se
//     compose avec le `transform` déjà posé par la feuille de style ;
//   · courbe douce sans rebond, 320 ms ;
//   · mouvement réduit (`prefers-reduced-motion`) : la rangée ne bouge pas, seule la marque apparaît en fondu (160 ms).
// Module PUR (aucun DOM) : `planArrivee` est EXÉCUTÉ par scripts/audit-arrivees-vu.cjs (avec ses mutations).

export const ARRIVEE_ID = 'vrm-arrivee';
export const ARRIVEE_PAS_MS = 15;   // src/CLAUDE.md : décalage ≤ 15 ms par élément, total ≤ 120 ms
export const ARRIVEE_MAX_DECALEES = 8;
export const ARRIVEE_MAX_ANIMEES = 12;
export const ARRIVEE_DUREE_MS = 320;
export const ARRIVEE_FONDU_REDUIT_MS = 160;
export const ARRIVEE_COURBE = 'cubic-bezier(.2, .8, .2, 1)';
// Les seules propriétés qu'une arrivée a le droit de toucher (ni hauteur, ni marge, ni top : rien qui pousse les voisines).
export const PROPRIETES_PERMISES = Object.freeze(['translate', 'opacity', 'offset']);

// La clé d'une ligne : le genre et SON identité (jamais un titre, CLAUDE.md §5).
export const cleArrivee = (genre, id) => (genre && id != null && id !== '' ? String(genre) + ':' + String(id) : null);

// Le plan d'une arrivée : [{ cible: 'hote' | 'marque', images, options }] — vide ⇒ aucun mouvement.
//   rang     : sa place dans le rendu en cours (0 = la première ligne allumée de ce rendu)
//   reduit   : `prefers-reduced-motion: reduce`
//   visible  : la rangée est (au moins en partie) dans la fenêtre
//   deja     : cette ligne est déjà arrivée depuis l'ouverture
export function planArrivee({ rang = 0, reduit = false, visible = true, deja = false } = {}) {
  if (deja || !visible) return [];
  const r = Math.max(0, Math.floor(Number(rang) || 0));
  if (r >= ARRIVEE_MAX_ANIMEES) return [];
  const delai = Math.min(r, ARRIVEE_MAX_DECALEES) * ARRIVEE_PAS_MS;
  if (reduit) {
    return [{ cible: 'marque', images: [{ opacity: 0 }, { opacity: 1 }],
      options: { id: ARRIVEE_ID, duration: ARRIVEE_FONDU_REDUIT_MS, delay: 0, easing: 'ease-out', fill: 'backwards' } }];
  }
  return [
    { cible: 'hote', images: [{ translate: '0 6px', opacity: 0.55 }, { translate: '0 0', opacity: 1 }],
      options: { id: ARRIVEE_ID, duration: ARRIVEE_DUREE_MS, delay: delai, easing: ARRIVEE_COURBE, fill: 'backwards' } },
    { cible: 'marque', images: [{ opacity: 0, translate: '0 4px' }, { opacity: 1, translate: '0 0' }],
      options: { id: ARRIVEE_ID, duration: ARRIVEE_DUREE_MS, delay: delai + 60, easing: ARRIVEE_COURBE, fill: 'backwards' } },
  ];
}
