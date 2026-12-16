# 13 déc. — Achats en liste à l'ordinateur (le gris essayé puis retiré)

## Décision de Julien
« je veux que le thème de couleur soit gris comme sur les relier stp ne fait plus le noir modifie pour tout stp »
et « le site est parfait sur iphone mais sur ordi franchement c'est de la merde » / « oui je veux que tout soit minimaliste stp ».

## Gris ardoise : essayé puis RETIRÉ
Le gris de « Relier » a été posé partout, puis Julien : « Non laisse en noir mais fais ça bien sur l'ordi » (13 déc.).
Les trois commits sont annulés (revert) : le sombre reste le noir v4. Ne pas le reproposer.

## Achats à l'ordinateur
- `vrm_achats_rangees` (`rangeesAchats`, `poserRangeesAchats`) : « Liste » = un tableau (article, prix, transporteur + n° de suivi,
  point relais, date, état), une rangée de 64 px par achat ; une case vide reste vide.
- Un ancien choix `vrm_achats_vue='tableau'` (l'ancien tableau Compta, brouillon) est converti UNE fois en « Liste »
  (`convertirChoixOrdi`, marqueur `vrm_achats_vue_v2`), ordinateur seulement.
- Rien ne colle au défilement à l'ordinateur (`.n-fsc-colle`, `.n-tt-colle`, `.n-vn-colle` en `static`, v4-ordinateur.css).
- Les règles du tableau vivent dans `@layer vrm-v3` (achats-v3.css) : hors couche, elles perdent contre les `!important` de la couche.
