# 28 déc. — Vitesse des listes (lot vitesse-listes)

Julien (28 déc.) : « beaucoup, beaucoup trop lent ». Son compte : plus de 1 400 ventes en 2026, des centaines d'annonces et d'achats.
Ce lot ne touche que le RENDU des longues listes (ni le calcul des ventes, ni les lectures réseau, ni l'ouverture).

## Ce qui était déjà en place (vérifié, rien à refaire)
- Listes découpées : `ParPaquets` (12 puis 24 par paquet), `GrilleInventaire` virtualisée (Annonces au téléphone), tableaux de
  l'ordinateur à 100 lignes (`PAR_PAGE`, « Voir plus »), Annonces bureau 60, Messages 15 par compte, Achats par pages.
- Images : `loading="lazy"`, `decoding="async"`, la plus petite taille connue suffisante (`src/photoTaille.js`).

## Corrigé — `src/natif/TableauTravail.jsx` (le tableau de Ventes, Achats, Annonces, Notifications, Favoris)
1. **Le tri de toute la liste se refaisait à CHAQUE rendu de l'écran.** Les écrans (VentesBureau, AchatsTableau, AnnoncesTableau)
   refont leur tableau `colonnes` à chaque rendu (un volet qui s'ouvre, une case cochée) : la colonne de tri était un objet neuf,
   le `useMemo` du tri repartait sur 1 500 lignes. Il ne se refait plus que si la liste, la colonne, le sens ou le TEXTE de la
   règle de tri changent (une fonction se juge à son texte, comme `egalRendu` des écrans gardés).
2. **Un seul comparateur** (`Intl.Collator('fr', { numeric: true })`, créé une fois) au lieu de `localeCompare(…, 'fr', …)` à chaque
   comparaison (qui refait un comparateur à chaque appel) : même ordre, par définition (ECMA-402).
3. **L'horloge de 30 s** (« Mis à jour il y a N min ») vivait dans le tableau : toutes les 30 s, les 100 lignes se redessinaient.
   Elle vit maintenant dans un petit composant `DepuisMaj` : seul ce texte se redessine.
4. Recherche et filtre de statut mémorisés (`useMemo`), colonnes de ligne calculées une fois par rendu (plus une fois par ligne).

## Mesuré — `scripts/bancs/tableau-volume.cjs`
Monte le tableau seul (1 500 lignes inventées, tri par titre, 1512 px, CPU ×4), arbre d'avant (`git archive 37c728d07a src api/_lib`)
contre le dépôt, en alternance, médiane de 3 :

| | avant | après |
|---|---|---|
| premier rendu | 1 342 ms | 824 ms |
| re-rendu de l'écran (volet ouvert, case cochée) | 699 ms | 86 ms |
| tic de l'horloge de 30 s | 52 ms | 0,2 ms |

`CAPTURES=<dossier>` : le même tableau, avant et après, clair et sombre, 1512 et 390 px : **identiques octet pour octet**.

## Pas fait, et pourquoi
- **Messages et Stock en écrans gardés** (« pas fini » n° 3 de `2026-12-27-fluidite-v18.md`) : essayé (`ECRANS_GARDABLES` + messages,
  garage, `MAX_GARDES` 6), audits verts, mais PAS mesuré : la machine partagée (charge 40–80 sur 4 cœurs, la mémoire prise par
  d'autres sessions) tuait chaque page de l'app entière avant la fin (`Target crashed`, tueur de mémoire). Un écran gardé de plus,
  c'est un moteur Comptabilite de plus en mémoire (iPhone) ; un précédent (Annonces gardé, plus lent) dit qu'il faut mesurer
  avant. Le banc est prêt :
  `node scripts/bancs/vitesse-listes.cjs <dist>,<dist>@journee+achats+ventes+annonces+compta+messages+garage`
  (la même construction, avec et sans ; `LARGEURS=390,1512`, CPU ×4 à 390 px).
- `scripts/bancs/vitesse-listes.cjs` (l'app entière, 1 500 ventes, 600 annonces, 800 achats inventés, chaque écran et chaque retour
  d'onglet) : aucune mesure complète obtenue ici pour la même raison ; il rapporte et rejoue une page tuée.
