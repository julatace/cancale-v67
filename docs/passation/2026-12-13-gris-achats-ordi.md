# 13 déc. — Sombre = gris de « Relier », Achats en liste à l'ordinateur

## Décision de Julien
« je veux que le thème de couleur soit gris comme sur les relier stp ne fait plus le noir modifie pour tout stp »
et « le site est parfait sur iphone mais sur ordi franchement c'est de la merde » / « oui je veux que tout soit minimaliste stp ».

## Gris ardoise (remplace le noir v4 du 10 déc.)
Mesuré sur la feuille « Relier » : fond #22262B, cartes #2E3339. Remplacement partout (src, public, index.html, manifeste) :
#0B0B0D → #22262B · #17171A → #2E3339 · #202024 → #383E45 · #26262B → #474E56 · #8E8E95 → #A8B1AC · #5C5C63 → #8C958F
(et les formes rgb()). Bancs mis à la nouvelle teinte : audit-ouverture, fluide, nouveau-vendeur-parcours, ordi-bugs-10dec.
**Pas encore** : le panneau de l'extension (vrm-ui.js, tiers.html) reste noir — demande une version d'extension (lot suivant).

## Achats à l'ordinateur
- `vrm_achats_rangees` (`rangeesAchats`, `poserRangeesAchats`) : « Liste » = un tableau (article, prix, transporteur + n° de suivi,
  point relais, date, état), une rangée de 64 px par achat ; une case vide reste vide.
- Un ancien choix `vrm_achats_vue='tableau'` (l'ancien tableau Compta, brouillon) est converti UNE fois en « Liste »
  (`convertirChoixOrdi`, marqueur `vrm_achats_vue_v2`), ordinateur seulement.
- Rien ne colle au défilement à l'ordinateur (`.n-fsc-colle`, `.n-tt-colle`, `.n-vn-colle` en `static`, v4-ordinateur.css).
- Les règles du tableau vivent dans `@layer vrm-v3` (achats-v3.css) : hors couche, elles perdent contre les `!important` de la couche.
