# 24 déc. 2026 — « Les pop-ups ne sont plus en Dynamic Island, ce sont des blocs en haut »

Julien, en production (main 2e2e544bbe) : « c'est bizarre, les pop-ups ne sont plus en Dynamic Island. Ce sont des blocs en
haut. Corrige ça. »

## Reproduit (prod servie telle quelle + train 7, banc `scripts/bancs/ile-en-haut.cjs`)
- **Téléphone (390 et 360×780, clair et sombre)** : TOUTES les pop-ups de l'île (vente, message, offre, toast, « Nouveau »,
  ce que l'extension capte…) s'ouvraient à **y = 66–70 px**, sous le grand titre, posées sur les cartes, de la couleur des
  cartes : un bloc, plus une île. **Ordinateur (1512)** : intact (y = 12, au centre de la zone de contenu).
- **Le retour d'une action** (réussie / ratée, `src/retourAction/RetoursAction.jsx`) n'était jamais passé à l'île : une carte
  pleine largeur « notification d'iPhone » (12 déc.), restée hors de l'île quand Julien a demandé l'île « pour toutes les
  notifications » (13 déc.).

## Cause
`libre()` de `src/natif/Ile.jsx` (14 déc., ordi-sobre : « l'île ne couvre jamais le titre ») : un grand titre `.vrm-main h1`
dans la bande de l'île la fait descendre sous lui (`bas`). Pensée pour l'ordinateur (le titre est à gauche, l'île au centre de
la zone) ; au téléphone, le titre v3 (`n-v3-titre`, dans la barre du haut) est TOUJOURS dans cette bande ⇒ l'île descendait
à chaque fois.

## Correctif
- `libre()` ne regarde le titre que dans la **coque d'ordinateur** (`MQ_ORDINATEUR` de `src/coque.js`, la même règle que la
  coque). Au téléphone l'île reste EN HAUT (encoche + 10 px), par-dessus le titre le temps de se lire, comme celle de l'iPhone.
- `RetoursAction` passe par l'île (`ileDesRetours`) : réussi ⇒ part seule (4 s) ; échec ⇒ `garder` (reste jusqu'à son geste,
  un toucher, un balayage vers le haut) ; le geste passe par la porte (`usePeutAgir`, éteint ⇒ raison courte) ; plusieurs ⇒
  une île-groupe « N retours » qui se déplie. Plus de `.n-retour-bulle` ni de `--n-retour-h`.

## Gardes
- `scripts/audit-ile-en-haut.cjs` (dans `lancer-audits`) : la VRAIE `libre()` jouée (téléphone 390/360 : jamais sous le titre ;
  ordinateur : la règle du 14 déc. gardée), zone en haut, pilule, chaque source par `montrerIle`, RetoursAction sans carte ;
  rouge sur le train 7 (10 KO), `--prouve` : 9 mutations rouges.
- `scripts/bancs/ile-en-haut.cjs` (app entière) : 24 OK / 26 KO sur le build d'avant, **72 OK / 0 KO** après
  (tel-sombre, tel, samsung 360×780, ordi-sombre). Captures : `docs/design/avant-apres/ile-{vente,retour}-390-{avant,apres}.png`.
- `ile-dynamique` (42) et `ile-jamais-vide` (6) restent verts.

## Reste
- `scripts/bancs/retours-app.cjs` (hors CI) lit encore `[data-retour-bulle] .n-retour-*` : ses contrôles de forme sont à
  refaire sur l'île (les mots, l'issue, la porte n'ont pas changé). `retours-rassurants` (page vinted.fr) n'est pas touché.
- « Compte ajouté » (`src/compteAjoute/`, 19 déc.) reste sa carte animée voulue (photo 88 px) : ce n'est pas une notification.
