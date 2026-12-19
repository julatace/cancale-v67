# Le style « Mes chiffres », partout

**19 déc. 2026.** Julien, devant les captures de la page « Mes chiffres » (PR #2282) : « J'aime bien les nouvelles
planches, c'est ça que je veux pour le site. » Ce fichier dit ce qu'est ce style, en jetons et en composants, et comment
chaque écran le prend. Il **ne remplace pas** le v4 (9 déc.) ni le noir de l'ordinateur (10 déc.) : Mes chiffres est déjà
bâti sur eux. Il en fixe la grammaire, pour que tous les écrans parlent pareil.

Code : `src/natif/chiffres.jsx` + `src/natif/chiffres.css` (les pièces), `src/natif/style-mc.css` (les écrans existants
redessinés sans toucher leur DOM). Banc : `scripts/bancs/style-mes-chiffres.cjs`. Récit : `docs/passation/2026-12-19-style-mes-chiffres.md`.

## 1. Ce qui plaît, en une phrase par point

| point | ce qu'on voit sur Mes chiffres |
|---|---|
| fond | noir v4 (#0B0B0D), cartes gris foncé (#17171A) **sans contour ni ombre** |
| héros | UN chiffre énorme (« 870 € », le € plus petit et gris), une ligne grise dessous |
| tuiles | libellé gris en haut, valeur grasse, une ligne grise |
| filtres | un rail segmenté pour la période, une rangée de puces « Site ⌄ · Compte ⌄ · Marque ⌄ » |
| accents | la barre choisie à l'encre (blanche la nuit), le reste à 24 % ; vert = un écart positif SEUL |
| clarté | de l'air entre les blocs, très peu de texte dans les blocs |

## 2. Les jetons

Tous existent déjà (`src/natif/v3.css`, `--n-v3-*`, clair et sombre). **Aucun jeton nouveau**, aucune couleur en dur.

| rôle | jeton | sombre | clair |
|---|---|---|---|
| page | `--n-v3-fond` | #0B0B0D | #F2F2F4 |
| carte, tuile, rail | `--n-v3-surface` | #17171A | #FFFFFF |
| tuile dans une carte, pastille choisie | `color-mix(encre 4 % / 11 %, surface)` | | |
| filet | `--n-v3-trait` | #26262B | #E6E6EA |
| texte, chiffre, barre choisie | `--n-v3-encre` | #FFFFFF | #16181D |
| libellé, légende, unité | `--n-v3-gris` | #9A9AA1 | #6B6B73 |
| barre non choisie | `color-mix(encre 24 %, transparent)` (`--svd-gris`) | | |
| écart positif, bénéfice | `--n-v3-vert` | #5BD68F | #1E8A52 |

Interdits inchangés : ni orange, ni violet, ni bleu vif ; rouge = deux articles sous un N° seulement.
À l'ordinateur, `src/natif/v4-ordinateur.css` donne déjà les mêmes valeurs (`--n-fond: #0B0B0D`, `--n-carte: #17171A`) :
**rien n'y change**. `src/natif/jetons.css` ne change pas non plus (les `--n-*` restent l'alias des anciens écrans).

### Typographie (police système, `--n-police`, chiffres tabulaires)

| pièce | taille / graisse | gris ou encre |
|---|---|---|
| héros (`GrandChiffre`) | 64/700 au téléphone, « € » 28/600 gris | encre |
| ligne sous le héros | 15/400 | gris (l'écart en gras, vert s'il est bon) |
| libellé de section (`Lab`) | 13/400, hors de la carte | gris |
| libellé de tuile | 13/400 | gris |
| valeur de tuile | 24/700, « € » 16/600 gris | encre |
| légende de tuile | 12/400, 2 lignes au plus | gris |
| choix de rail | 14/500 ; choisi 14/600 | gris ; choisi encre |
| rang : nom · valeur · ligne | 15/500 · 14/400 · 12/400 | encre · gris · gris |
| rangée de liste | 17/400 titre, 15 sous-titre, 17 valeur grise (v4, inchangé) | |

### Formes et espaces

| pièce | mesure |
|---|---|
| carte | rayon 22, padding 16 |
| tuile | rayon 18, padding 13 · 14 · 12, hauteur fixe ≥ 96 (97 pour `DuoCases`) |
| grille de tuiles | 2 colonnes, 10 entre deux (téléphone) ; 5 colonnes ou `auto-fill 180` (ordinateur) |
| rail segmenté | 38 de haut, 3 de retrait, rayon 19 ; pastille 32, rayon 16 ; cible 44 par `::after` |
| puce de filtre | 44 de haut, rayon plein, surface ; choisie = encre pleine (`--n-v3-actif`) |
| barre de graphique | rayon 4 en haut, 2 entre deux ; la choisie à l'encre, les autres à 24 % |
| marges | 16 (Mes chiffres) / 22 (v4) au téléphone ; 26 au-dessus d'un titre de section |

## 3. Les composants

| composant | où | ce qu'il dessine | data-* |
|---|---|---|---|
| `GrandChiffre` (le **héros**) | `src/natif/v4.jsx` | libellé · chiffre · ligne | `data-mc-heros`, `data-mc-heros-val`, `data-v4-gros` |
| `Tuile` | `src/natif/chiffres.jsx` | la case de Mes chiffres, la case entière se touche | `data-mc-tuile`, `data-svd-case` |
| `Tuiles` | idem | la grille | |
| `DuoCases` | `src/natif/v4.jsx` | deux tuiles (même anatomie depuis le 19 déc.) | `data-mc-tuile`, `data-v4-case` |
| `SegmentPeriode` | `src/natif/chiffres.jsx` | le rail « Jour · Semaine · Mois · Année · Dates » | `data-mc-segment`, clé par choix |
| `Segmente forme="pilules"` (2 à 5 choix) | `src/natif/Segmente.jsx` | **le même rail** (`style-mc.css` §1) | `data-n-seg-nb` |
| `PuceFiltre` | `src/natif/chiffres.jsx` | « Marque ⌄ », sa feuille de choix | `data-svd-filtre` |
| `Rangs` | idem | nom · valeur · piste fine, le premier à l'encre | `data-svd-rang` |
| `Batons` | idem | les bâtons à toucher (valeur dans un emplacement fixe) | `data-svd-batons` |
| `Lab`, `ListeChiffres`, `BoutonBlanc` | `src/natif/v4.jsx` | inchangés | |
| `Page`, `Groupe`, `Rangee`, `Actions`, `Pourquoi` | `src/natif/` | inchangés : la structure des écrans ne bouge pas | |

Règle d'emploi : un écran qui montre un chiffre-clé prend `GrandChiffre` ; ses chiffres secondaires, `Tuile`/`DuoCases` ;
un choix exclusif de 2 à 5 cases, `SegmentPeriode` ou `Segmente forme="pilules"` (qui devient le rail) ; au-delà de 5, ou
pour un filtre, la rangée de puces. Le rail est au moins aussi large que ses mots : plus large que l'écran, il défile. Jamais une carte héros sombre sur un écran de liste (AJOUT 3 de `vrm-design`).

## 4. Ce que chaque écran prend (19 déc.)

| écran | changement | DOM |
|---|---|---|
| Aujourd'hui | En attente · Disponible : tuiles (libellé en haut, € petit) | `DuoCases` |
| Annonces | En ligne · Brouillons · Toutes : rail | aucun |
| Ventes | En cours · Terminées · … : déjà les puces `stc-puce` de Mes chiffres (#2274), inchangées ; À envoyer · En route (1512) : rail ; rangées inchangées | aucun |
| Colis (`cat_bord`, dans Ventes) | idem Ventes | aucun |
| Messages | Conversations · Favoris et Toutes · Offres · Non lues : rails | aucun |
| Argent | Mois · Année · Déclarer : rail (téléphone) ; « Vendu en … » ne sort plus de sa carte (390) | aucun |
| Mes chiffres | ses pièces sorties dans `chiffres.jsx` (même rendu) | aucun |
| Achats | **pas touché** (refonte sur `claude/achats-refonte-19dec`, qui reprend ces composants) | |

## 5. À l'ordinateur et en clair

- Sombre : le noir v4 du 10 déc. (#0B0B0D), déjà celui de Mes chiffres. Le rail prend la largeur de ses mots.
- Clair : mêmes règles, jetons clairs (page #F2F2F4, cartes blanches) ; la pastille choisie = encre à 11 % sur blanc.

## 6. Contrôles

`scripts/bancs/style-mes-chiffres.cjs` (S1 fond, S2 un plein au plus, S3 ni orange ni violet, S4 héros, S5 tuiles, S6 rien
ne déborde) sur Aujourd'hui, Annonces, Ventes, Colis, Messages, Argent, à 390 sombre, 1512 sombre et 390 clair.

## Puces et badges (19 déc., suite)
- **Une famille de puces** (statuts `StatutsChoix`, sites `BarreSitesComptes`) : la même boîte (44 au doigt, peinte sur 34),
  rayon plein, `0 12px`, 500 14px ; seuls le fond (puits → encre inversée) et l'encre changent. Jamais `background:` en
  raccourci sur un état choisi (il remet `background-clip`). Banc `puces-egales`.
- **Badge de site** : `MarqueSite forme="badge"`, un carré de l'échelle, rayon 30 %, marque centrée (`BADGE`) ; tuile (défaut)
  ou mono (`vrm_badges`). Dans une puce, pas de tuile.

