# 17 déc. 2026 — Boutons propres (aucun contour au toucher)

Julien, sur son iPhone, sombre : « surtout les boutons moches de merde qui ont des contours moches quand on clique dessus ».

## Ce qui dessinait ces contours

Mesuré sur origin/main (banc `scripts/bancs/boutons-sans-anneau.cjs`, base inventée, 390 tactile et 1512, sombre) :

1. **Des anneaux de focus après un doigt.** Une feuille qui se ferme rend le focus au bouton qui l'a ouverte
   (`src/natif/modaleAccessible.js`, `Feuille`) ; Safari le dit alors `:focus-visible` et chaque règle d'anneau se dessine :
   le gros anneau blanc de « Filtrer » sur Annonces (2 px d'encre + liseré de 5 px, `src/design/accessibilite.css`), les
   pilules « Vinted · 36 », « Comptes : Tous », les segments « Jour · Semaine · Mois », « Toutes · Offres · Non lues »…
   Chromium ne le reproduit pas (il ne dit pas `:focus-visible` après un toucher) : le banc FORCE donc `:focus` +
   `:focus-visible` sur l'élément actif (DevTools `CSS.forcePseudoState`), ce que Safari dessine.
2. **Un trait blanc de 2 px pour dire « choisi »** : les cases « En cours · Terminées · Annulées · Retours » de Ventes et
   Achats au téléphone (`src/natif/v3.css`, audit #18 du 14 déc.). Et la bascule « En liste / En grille » d'Annonces à
   l'ordinateur avait le même fond choisie ou non.

## Ce qui a changé

- `src/natif/saisie.js` (importé en tête de `src/main.jsx`) pose `html[data-vrm-clavier]` après une touche de navigation
  (Tab, flèches, Entrée, Espace, Échap…) ou quand un champ de texte prend le focus / reçoit une frappe ; le retire au premier
  doigt / clic ailleurs. Il ne change qu'à la bascule (aucun recalcul à chaque toucher).
- `scripts/_anneaux-clavier.cjs` (greffon PostCSS, `vite.config.js`) attache `:where([data-vrm-clavier] *)` derrière chaque
  `:focus` / `:focus-visible` des ~245 feuilles (~960 règles), et derrière `:focus-within` quand la règle ne fait que dessiner.
  Spécificité inchangée (`:where`), +1 Ko compressé sur toutes les feuilles. `VRM_ANNEAUX_PARTOUT=1` le coupe (mesure).
- `src/design/accessibilite.css` : l'anneau clavier devient un filet de 2 px à l'encre du thème, à 2 px du bord, qui épouse
  l'arrondi (plus de liseré de 5 px).
- `src/natif/boutons-parfaits.css` : B20 (filet de sécurité : sans le drapeau, aucun `outline` sur un élément focalisé ;
  plus de surbrillance WebKit), B21 (appui iOS : 0,97 pendant 100 ms, sans contour), B22 (le choisi est plein, jamais cerné).
- `src/natif/v3.css` : les cases de Ventes / Achats choisies redeviennent pleines (fond clair, texte sombre la nuit).

## Preuve

- `node scripts/bancs/boutons-sans-anneau.cjs` : 100 verts sur la branche (10 écrans × 390/1512 : A0 touché, A1 aucun anneau,
  A2 choisi par le fond, A3 anneau au clavier, A4 pas de surbrillance). Sur origin/main : A1 rouge sur Aujourd'hui, Annonces,
  Ventes, Achats, Argent, Messages ; A2 rouge sur Ventes et Achats. Mutations : `BANC_MUTATION=anneau` ⇒ A1 rouge ;
  `BANC_MUTATION=clavier` ⇒ A3 rouge.
