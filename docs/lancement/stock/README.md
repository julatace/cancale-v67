# Le Stock — captures avant / après (4 déc. 2026, lot stock-simple)

Données INVENTÉES (aucune donnée de Julien). Build `origin/main` (« ancien ») contre la branche (« nouveau »), design
actuel (`vrm_design_v2` allumé, pas l'ancien DOM), à 390 px (iPhone) et 1512 px (ordinateur). Base : Garage · Étagère A
(une case divisée en 2, une grande case, une case hors service), Chambre · Portant (2 barres) et Pulls (6 par case) ;
N°3 vendu et rangé ; N°6 vendu sans case ; N°5 à ranger.

| fichier | ce qu'on voit |
|---|---|
| `*-01-ancien-vue-de-loin` | avant : la N°6 VENDUE proposée « à ranger », ambre sur la vendue |
| `*-02-nouveau-vue-de-loin` | après : seule la N°5 à ranger ; « 1 vendue à sortir · Aller chercher » ; pièces ; « à sortir » |
| `*-03-nouveau-piece-chambre-portant` | la pièce « Chambre » : le portant en barres et cintres, les pulls « 3/6 » |
| `*-04-ancien-meuble-ouvert` / `*-05-nouveau-meuble-ouvert` / `*-06-…-contenu` | le meuble ouvert, puis son contenu (N°, place) |
| `*-07-ancien-editeur` / `*-08-nouveau-editeur` | l'éditeur : forme, pièce, étages, cases, articles par place |
| `*-09-nouveau-editeur-case` | une case réglée seule : articles ici, diviser, grande case, hors service |
| `*-10-nouveau-vendue-aller-chercher` / `*-11-…-c-est-sorti` | la séance « Aller chercher » et « C'est sorti » (Annuler 5 s) |
| `*-12` à `*-15-installation-…` | l'installation guidée : formes, un meuble, fin, première paire |
| `*-16-bulle` / `*-17-aide-animee` | une bulle d'aide ; une démo animée du « ? » |
| `*-18-sortis-car-partis-{clair,sombre}` | (lot sortis-remettre, banc `stock-partis`) « Sortis car partis » dans la vue Étagère : N°53 et N°54 (vente annulée) avec « Remettre », en tête ; N°41, 45, 48, 49 vendus : « chez son acheteur », sans bouton |

Détail : `docs/passation/2026-12-04-stock-simple.md` et `docs/passation/2026-12-04-sortis-remettre.md`.
