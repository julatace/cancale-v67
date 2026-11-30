# 30 nov. — Structure, suite de S2b : régression à froid bissectée, échelle du texte lue une fois (branche `claude/structure-s2c`)

Suite de `2026-11-30-structure-s2b.md`. Geste de Julien : aucun.

## 1. La régression à froid (écran utile ~7 s → ~10 s) : #1529

Mesuré au banc `iphone-rapide` `ETAPES=demarrage` (390 ×4, 4G, base inventée `_base-volume`), 4 builds minifiés de main,
6 passes alternées chacun, médianes (ms) :

| | a867bd6 (avant #1529) | 0588eaf (#1529 apparition-fluide) | f6f88e2 (+#1522) | fdec24d (+#1536 #1541 #1540 #1542) |
|---|---|---|---|---|
| froid · écran utile | **6 955** | **10 069** | 9 770 | 9 959 |
| froid · chiffres | 10 205 | 10 694 | 11 084 | 10 045 |
| froid · tâches longues jusqu'à l'écran complet | 4 232 | 4 796 | 5 209 | 4 838 |
| chaud · écran utile | 7 689 | 8 817 | 8 530 | 9 026 |
| chaud · chiffres | 6 151 | 6 500 | 6 385 | 6 985 |
| chaud · tâches longues jusqu'à l'écran complet | 4 940 | 6 076 | 5 855 | 5 672 |

Froid, les 6 passes : avant 6,3 à 7,4 s ; après 9,5 à 11,1 s. C'est #1529 : l'écran vrai attend la fin de sa lecture
(`retenuParLecture`, plafond + `PLAFOND_LECTURE_MS` = 2,5 s) et, derrière une copie, que ses photos soient arrivées
(`photosEnRoute`). Au banc les photos Vinted sont coupées. Le total des tâches longues jusqu'à l'écran complet grandit dès que
l'écran utile arrive plus tard : ce chiffre seul ne prouve pas qu'il y ait plus de travail. Transmis au coordinateur pour
`claude/copie-fraiche` (AttenteEcran / VueCopie / attente des photos : pas touchés ici). Les lots suivants ne bougent rien de net.

## 2. L'échelle du texte lue une fois (`src/grandTexte.js`)

`applyZoom` (montage de la coque, `AppCoeur`) appelait `echelleTexte()`, qui retire la taille de racine posée par l'app puis
lit `getComputedStyle(<html>)` (et, sur iPhone, une sonde `-apple-system-body` ajoutée au corps) : un recalcul de style de
TOUTE la page, déjà grande à ce moment-là.

- Fait : la valeur est mesurée au chargement du module (page encore légère) puis gardée ; elle est oubliée à `resize`,
  `orientationchange`, `pageshow` et au retour au premier plan (`visibilitychange`), et l'appel suivant mesure de nouveau.
  Un `doc` passé (autre document) est toujours mesuré, sans toucher la valeur gardée. Rien d'autre ne change : `applyZoom`
  garde le même calcul, le même chemin.
- Mesuré (profil du banc `iphone-rapide`, build lisible, `chaud 1`, 3 passes) : `echelleTexte` 100–243 ms → 0 ;
  `applyZoom` 102–246 ms → 0.
- Preuves : `scripts/audit-echelle-texte.cjs --prouve` exécute le VRAI module sur un faux document (E1 mesure juste, E2 lue
  au chargement puis gardée, E3 relue après chaque évènement, E4 autre document, E5 branchement d'`applyZoom`). Il est rouge sur
  main (3 rouges) et sous chacune de ses 5 mutations. `finition` en grand texte 120 % et 150 % (Ma journée, Ventes) donne les
  mêmes tailles et les mêmes contrôles que main. `audit-atelier-arrivee`, `audit-tdz`, `audit-variables` sont verts.

## 3. Ce qui n'est PAS fait, et pourquoi

- **Le moteur caché qui ne se re-rend plus à chaque vague (S2c).** Les publications (`vrm_colis_aposter`,
  `vinted_urssaf_mois`, `vrm_benefice_jours`, `vinted_nums_physiques`, `vrm_paires_dorment`, `vrm_num_doublons`,
  `vrm_stats_ventes`…) sont des effets de `Comptabilite`. Ces effets lisent des dizaines de calculs mémorisés du même
  composant (achats, ventes, bordereaux, suivis, numéros). Les sortir du rendu, c'est déplacer ces calculs dans un magasin hors
  React (extension de `src/magasin/`), publication par publication, en gardant le même résultat et le même moment : un chantier
  de plusieurs sessions. Sans cela, ne plus rendre le moteur caché retarderait ces publications, ce qui est interdit. Ordre
  proposé : `vrm_colis_aposter` puis `vrm_colis_retirer` (lues par la coque), puis le reste ; un banc par publication qui compare
  le texte publié et l'heure de publication à main.
- **Les stats transporteurs coupées par site.** Essayé sur le papier, pas livré. L'effet lit hors de ses dépendances
  `colisRelais` (par `relaisDe`) et `pdfEtiquettesParTx()` (par `transporteurVente`). Aujourd'hui, toute dépendance qui change
  relit aussi ces valeurs. Coupé par site, un site sans changement ne les relirait plus : sa publication pourrait différer de
  main. Gain attendu ~0,1 s (~40 ms ×6 au ×4). À reprendre avec ces lectures déclarées en dépendances, et un banc qui compare
  chaque `clePubTransp(sens, site)` à main.
