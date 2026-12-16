# 16 déc. 2026 — Annonces des sites : la suite de la revue (lot annonces-suite)

Suite de `2026-12-15-annonces-vc-parfait.md` : quatre défauts vus sur la capture `leboncoin-390-clair` (revue du coordinateur).

## Défauts → corrections
| | défaut | correction |
|---|---|---|
| S1 | « 131 annonces à relier » au-dessus de « En ligne 131 » : le même nombre écrit deux fois sur l'écran (§7). Pareil sur eBay (« 45 annonces à relier » et « À relier 45 ») et Vestiaire | `src/LiaisonEntree.jsx` : sur l'écran d'UN site, la ligne dit « Relier mes annonces » sans nombre (le nombre reste dans `data-n`) ; la vue « Tous les sites » garde « N annonces à relier » |
| S2 | Leboncoin au téléphone : la ligne d'état des rangées rognée au milieu (« Second_lbc · 0… », « 1 f… ») | `studio-paires.css` (couche `vrm-verre`) : à ≤ 767 px la ligne garde « État · compte » ; la date et les chiffres (favoris, vues) vivent dans la rangée touchée qui monte et la fiche. L'état ne se coupe jamais ; seul le nom du compte cède en « … » (`white-space: pre` : l'espace de tête des parties flex est gardé) |
| S3 | « • À faire · 3 › » flottait seul, en lien nu, entre la carte et la recherche | `plateformes.css` (couche `vrm-verre`) : la rangée « À faire » d'un site a la forme de la rangée « Relier mes annonces » (fond de carte, 44 px, rayon 12, point, chevron) ; sur Leboncoin elle se colle sous la carte « Relier » quand elle est là |
| S4 | eBay à 390 : le texte d'aide de la recherche coupé net (« N°, titre, référenc| ») | `ui.css` : `text-overflow: ellipsis` sur le champ de `BarreOutils` et son texte d'aide (« N°, titre, référe… ») |

⚠️ Une règle écrite HORS couche perd contre un `!important` en couche (ordre des couches : `vrm-v3 … vrm-verre … vrm-premium`, le premier gagne
pour `!important`) : la 1re version de S3, hors couche, restait un lien nu — c'est aussi la preuve par mutation de S3.

## Ventes → Vestiaire au téléphone (« — » et « Rien à envoyer ») : pas un défaut
Mesuré : les cases « En cours · Terminées » disent « — » parce que la liste des ventes n'avait PAS les ventes Vinted (le banc
`annonces-vc-parfait` ne sert aucune ligne `harvest_*_orders_sold`) : « pas su » ⇒ « — » (§5, `src/natif/ecrans/Ventes.jsx`, `nCoursV`, `NL`).
« Rien à envoyer » est juste au même moment : la liste « à envoyer » est lue (`E.lu`) et vide (les ventes Vestiaire du banc ont un état
inventé `IN_PROGRESS`, pas `ACTION_NEEDED`). Rien changé (écran Ventes, autre lot).

## Preuves (banc `scripts/bancs/annonces-vc-parfait.cjs`, partie S, 390 et 1512, clair et sombre)
- S1 la ligne « Relier » d'un site sans chiffre et `data-n` > 0 ; S2 aucune ligne d'état Leboncoin débordante (390) ; S3 « À faire » au
  fond de carte, ≥ 44 px, ≥ 90 % de la largeur ; S4 un texte d'aide trop long finit en « … ».
- **Rouge sur `main` 0cf2a3406b : 14/14** (build à part, `BANC_DIST`) ; vert après (28 contrôles, deux thèmes). Les autres parties
  (T, N, O, A, P, V) restent vertes.

Geste de Julien : aucun.
