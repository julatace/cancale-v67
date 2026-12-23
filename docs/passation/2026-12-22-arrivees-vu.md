# 22 déc. 2026 — Les nouvelles lignes arrivent en mouvement, sur `src/vu/`

## D'où ça vient
Julien (20 déc.) : « on voit tout ça se répartir dans les différents onglets… en surbrillance… pour faire une
distinction entre ce qui a été ajouté et ce qui était déjà là ». Les PR #2342 (`arrivees-extension-20dec`) et
#2384 (`arrivees-mouvement-21dec`) le faisaient, mais avec un **second système** : `src/arrivees/`, la mémoire
synchronisée `vrm_nonvus`, des mémoires d'appareil `vrm_arrivees_vu|onglets|kops|listes`, un voile et une
étiquette « Nouveau » à elles sur chaque rangée. Le train 4 les a écartées : elles doublaient la marque
« Nouveau » déjà en place (`src/vu/Nouveaute.jsx`, `src/vu/nouveaute.js`, clé `vrm_captes_vus`).

Ce qu'elles voulaient MONTRER, et qui manquait : **l'arrivée en mouvement des lignes nouvelles** dans Achats,
Annonces et Ventes (rangées qui glissent à leur place, l'une après l'autre, « Nouveau » qui apparaît puis se pose).

## Ce qui est fait (sans second registre, sans seconde marque)
- `src/vu/arrivee.js` : la règle PURE (`planArrivee`). La rangée hôte glisse de 6 px en s'éclaircissant
  (opacité .55 → 1, 320 ms, `cubic-bezier(.2,.8,.2,1)`, aucun rebond) ; la marque apparaît en fondu 60 ms après.
  Décalage 15 ms par rangée, 8 décalées au plus (120 ms en tout, `src/CLAUDE.md`) ; au-delà de 12 rangées d'un
  même rendu, aucun mouvement ; une rangée hors de l'écran n'est pas animée.
- `src/vu/Nouveaute.jsx` : `MarqueNouveau` pose l'arrivée sur SA rangée hôte, quand elle s'allume (à
  l'ouverture, ou en direct quand une capture arrive pendant que l'écran est ouvert). Une ligne n'arrive
  qu'**une fois par ouverture** (`arrivees`, en mémoire vive, jamais écrite : une liste fenêtrée qui remonte une
  rangée ne la rejoue pas). Aucune nouvelle clé de stockage. Une ligne portée par la scène du bordereau qui vole
  (`retenirVu`, `src/colis/ArriveeBordereau.jsx`) ne glisse pas en plus : la scène EST son arrivée.
- Annonces à l'ordinateur (le tableau, `AnnoncesTableau.jsx`) n'avait PAS la marque « Nouveau » (le banc l'a vu à 1512 :
  0 marque) : elle y est posée par `avantTitre`, comme Ventes à l'ordinateur (`VentesBureau.jsx`) — la même marque, donc la
  même arrivée.
- `translate` et `opacity` seulement : aucune propriété de mise en page, CLS nul mesuré.
- Mouvement réduit : la rangée ne bouge pas ; la marque apparaît en fondu (160 ms).
- Les deux animations d'arrivée à part sont remplacées par celle-ci : `vrm-nouveau-arrive` (variante forte,
  `src/vu/nouveaute.css`) et `av3-arrive` (`src/natif/ecrans/achats-v3.css`).

## Ce qui n'est PAS repris des PR écartées (exprès)
- La couche « Pendant ton absence… » et le vol des cartes vers les onglets, les nombres qui défilent sur les
  onglets (le compteur reste `DiodeNouveaux`).
- Les mémoires `vrm_nonvus` et `vrm_arrivees_*`, le voile et l'étiquette propres, la lecture Kops (`diffKops`).
  « Nouveau », « vu », l'identité et la synchronisation restent ceux de `src/vu/nouveaute.js`.

## Preuves
- `node scripts/audit-arrivees-vu.cjs --mutation` : A (la règle exécutée : propriétés, réduit, décalage,
  plafond, une fois, courbe), B (un seul système : ni `src/arrivees/`, ni `vrm_nonvus`, arrivée posée par
  `MarqueNouveau` seul, aucune animation CSS d'arrivée à part, SYNC_KEYS), C (une seule marque par ligne dans
  Achats, Annonces, Ventes). 15 mutations, toutes rouges. Rouge sur `origin/main` (module absent).
- Banc `scripts/bancs/arrivees-vu.cjs` (390 tactile et 1512, sombre et clair ; en direct ; mouvement réduit) : vert sur
  les trois écrans aux deux largeurs (lancé par morceaux, `SEULS=` / `THEMES=`, la machine étant très chargée). Il
  avait trouvé l'absence de « Nouveau » dans le tableau d'Annonces à 1512 (0 marque), corrigée. Le CLS mesuré pendant
  l'arrivée est le même en mouvement réduit (où rien ne bouge) : il vient de l'écran (la ligne « N nouveaux achats »,
  la marque insérée dans un titre), pas du mouvement. Captures regardées (390 et 1512, sombre et clair).

## Limites
- Achats garde sa teinte propre `data-av-nouveau` (posée à partir du MÊME registre, `useNouveautes('achats')`)
  à côté de `data-vrm-nouveau` : même source, même élément, une seule marque visible — pas un second système,
  mais un doublon de style qu'une prochaine passe peut fondre.
- Dans les tableaux de l'ordinateur (Annonces, Ventes), la teinte « Nouveau » s'arrête avant la colonne « ⋯ » collée
  à droite (fond propre de la cellule) — déjà vrai avant, à reprendre avec le tableau.
- Le banc n'est pas ajouté à la CI (aucun workflow touché) ; l'audit, lui, tourne par `lancer-audits.cjs`.
