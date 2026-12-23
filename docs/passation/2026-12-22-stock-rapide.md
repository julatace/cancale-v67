# Stock rapide — 22 déc. 2026 (branche `claude/stock-rapide-22dec`, pas fusionnée)

Demande (conversation B du 22 déc., « Stock refait ») : **rapide même avec 1000 articles**. Ce lot traite la vitesse ;
la recherche par photo ou voix et le sort de la vue 3D ne sont pas touchés ici.

## Mesurer d'abord : le banc `scripts/bancs/stock-volume.cjs`

3 000 articles **inventés** (générateur déterministe dans le banc, rien de réel dans le dépôt), un compte Vinted, N° 1 à 3 000,
25 meubles de 10 × 10 (5 articles sur 6 rangés, 500 « À ranger »), une photo par annonce servie par le banc. Chromium, 390
tactile avec le processeur ralenti ×4, puis 1512. Mesures : V1 1er rendu (toucher l'onglet → écran prêt), V2 tâches longues
pendant le rendu, V2b la plus longue tâche au repos, V3 nœuds / images dans le DOM / photos demandées, V4 défilement (40 pas),
V5 la recherche « dunk » tapée touche par touche (attente jusqu'à la liste À JOUR : `data-stock-q` / `data-v4st-q` = la
recherche rendue), Q : « À ranger » = 500 (règle unique `src/stockARanger.js`), 3 000 fiches (aucun N° changé), aucune
lecture de ligne entière après l'ouverture du Stock, aucune erreur. `MESURE_SEULE=1` rend les chiffres sans juger.

| mesure (3 000 articles) | origin/main | branche (1er jet) |
|---|---|---|
| 390 ×4 · 1er rendu | 26 775 ms | 4 073 ms |
| 390 ×4 · une touche de recherche (pire) | 8 892 ms | 475 ms |
| 390 ×4 · défilement (tâches longues / pire) | 12 271 / 1 573 ms | 438 / 119 ms |
| 1512 · 1er rendu | 23 591 ms | 1 131 ms |
| 1512 · nœuds / images dans le DOM | 18 556 / 2 505 | 2 453 / 205 |
| 1512 · une touche de recherche (pire) | 8 417 ms | 169 ms |
| 1512 · défilement (tâches longues / pire) | 12 309 / 968 ms | 2 433 / 712 ms (avant le dessin au repos) |

Machine de mesure très chargée (≈ 30 processus pour 4 cœurs) : les temps absolus sont gonflés, l'écart ne l'est pas. Les
seuils (`SEUILS` du banc) sont rouges sur origin/main, verts sur la branche.

## La cause

Pas les règles (au banc Node, à 3 000 : `annoncesActuelles` 71 ms, `regleARanger` 33 ms, `casesProposees` 22 ms) : **chaque
rendu de `StockMeubles` (src/ecrans/Stock.jsx) recalculait tout le modèle du Stock et redessinait tout** — à l'ordinateur,
chaque case de chaque meuble (2 500 boutons, 2 500 images). Une trace d'une touche (1512, main) : ~7,8 s dans le rendu React.

## Ce qui a changé

- `src/memoLu.js` — `useMemoLu(f, deps)` : gardé tant que ses entrées React ET les clés du stockage lues pendant le calcul
  (`suivreStockage` / `stockageInchange`, src/versionDonnees.js) n'ont pas changé. Le modèle du Stock (fiches, cases,
  occupants, doublons, « À ranger », comptes, filtres sites/comptes, liste triée) y est calculé UNE fois — le calcul lui-même
  n'a pas changé d'une ligne. Placé après tout ce qu'il lit (§4.6 TDZ).
- Les rangées du nouveau design (`lignesV2`) gardées par une référence (pas un hook : l'écran d'avant rend plus haut).
- `caseInfo` mis en cache par état du stock ; « peut ranger ? » par un ensemble.
- Ordinateur (src/stockV2/StockV2.jsx `Etagere`) : les 2 premiers meubles d'emblée, les autres à leur hauteur (planches vides),
  dessinés à 600 px de l'écran et, au repos, un par moment libre (comme la vue d'ensemble du téléphone, 12 déc.) ; une case
  visée (« Voir sur le plan », recherche) dessine tout. Un meuble ne se dessine jamais « moins ».
- Photos : `photoAssez` (src/photoTaille.js) — parmi les adresses DÉJÀ LUES du même fichier, la plus petite qui suffit à la
  vignette (jamais fabriquée) ; `Vignette` / `VignetteV4` prennent `reduire` dans les listes du Stock.
- Aucune migration, aucune écriture en base, rien dans `vinted-sync-extension/`. Aucun texte visible nouveau hors « Quoi de
  neuf » (`stock-rapide`, traduit).

## Reste à faire / à savoir

- La lecture `harvest_*_billing&select=id,data` (4 Ko, coque de l'app, à chaque onglet) est hors de ce lot : le banc l'écarte
  et le dit.
- Recherche par photo / voix, vue 3D : pas dans ce lot.
