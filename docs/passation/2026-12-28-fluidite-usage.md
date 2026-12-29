# Fluidité à l'usage — les onglets (28-29 déc., branche `claude/v18-fluide2-28dec`)

Julien : « Toujours pas assez fluide et assez rapide entre les onglets ». But : au toucher, l'onglet allumé et le cadre
du nouvel écran à l'image suivante (< 100 ms) ; le contenu d'un onglet déjà vu en < 300 ms ; puis défilement, touchers
(< 200 ms), feuilles, recherches. Aucun changement visible, seulement la vitesse.

## Le banc : `scripts/bancs/fluidite-usage.cjs`
`node scripts/bancs/fluidite-usage.cjs <dist> [port]` — build réel, base inventée (`_base-volume`), 390 px tactile CPU ×4
(défaut) ou `LARGEUR=1512` (souris). Par onglet de la barre (`ONGLETS=annonces,ventes,achats,messages,favoris`), première
visite puis `TOURS` retours : **toucher** (Event Timing), **allumé** (l'onglet `aria-current`), **cadre** (le nouvel écran
dans la page, heure réelle de l'image : `performance.now()` dans le `requestAnimationFrame`, pas l'horodatage du rAF qui
est l'heure du DÉBUT de l'image et rendait des cadres de 5 ms sur des tâches de 900 ms), **contenu**.
Sondes de diagnostic (aucune ne juge) : `SONDE_FORCE=1` (mises en page forcées > 3 ms, avec la pile), `SONDE_RACINE=1`
(attributs et variables posés sur html/body/coque/main), `GARDE_DEBUG=1` (écarts du rendu gardé, écrans périmés),
`TRACE_INVAL=<onglets>` (chaque recalcul de style > 20 ms : nombre d'éléments et ce qui l'a demandé),
`SELECTEURS=1` (avec `TRACE_INVAL` : le coût par sélecteur, statistiques de Blink).

## Ce que la mesure a montré (390 ×4, machine partagée chargée : charge 6 à 19 sur 4 cœurs)
- Les écrans gardés reviennent bien **tels quels** (aucun écart, aucun périmé après le premier tour).
- Le retour coûte une tâche de 0,7 à 0,9 s au toucher, puis un ou deux recalculs de style complets :
  1. le **rattachement** du DOM de l'écran gardé (portail détaché) : tout son sous-arbre est restylé et remis en page
     (2 000 à 3 000 éléments, 300 à 1 500 ms selon la charge) ;
  2. une mise en page forcée dans l'effet qui resserre la tête (`data-v3-serre`, boucle sur `scrollWidth`) et dans le
     fondu du défilement des sections (`--n-fsc-fondu`) : elles paient le recalcul de (1) ;
  3. sur Messages ↔ un autre onglet, la variable `--vrm-etat-flotte-h` posée puis RETIRÉE de `<html>` : recalcul de
     tout le document (190 à 290 ms).
- `SELECTEURS=1` : aucun sélecteur ne domine (le premier pèse ~3 % du total) : c'est le NOMBRE de règles essayées sur
  chaque élément restylé. Le levier n'est pas une règle, c'est de ne pas restyler l'écran qui revient.

## Fait
- `src/EtatLecture.jsx` : la hauteur de la ligne flottante n'est plus retirée de `<html>` (seul l'attribut
  `data-etat-flotte` l'est ; ses deux lecteurs, v3.css et v4.css, sont sous `html[data-etat-flotte]`) et n'est réécrite
  que si elle change ; un écran caché ne relève plus rien toutes les 250 ms (sa ligne est mise à 0 une fois).
- `src/ecransGardes.jsx` : l'écran quitté est retiré de la page dans l'effet de mise en page (inchangé) mais **gelé dans
  l'effet suivant** (`flushSync`, `permis` le temps de ce rendu seulement) : posée dans l'effet de mise en page, sa mise
  à jour synchrone faisait exécuter TOUS les effets en attente (coque + écran qui revient) avant la première image.
- Essayé puis **refusé** : poser la section de l'écran visé pendant le rendu de la coque (état dérivé). Le banc
  `garde-ecrans` est tombé (P1/P3/P4 : écran planté vide, plantage noté « page ») — React reprend un rendu en erreur
  sans la mise à jour faite pendant le rendu. Retour à l'effet de mise en page (`App.jsx`, commentaire sur place).
- Lot précédent (même branche) : `content-visibility: auto` sur les rangées hors fenêtre (`src/natif/fluidite-listes.css`),
  `--vg-groupe-h` (FilsTous), ré-évaluation différée de `fondInerte.js`.

## Mesures avant / après (390 ×4, médiane des 3 retours, même machine, lancés EN MÊME TEMPS)
| onglet | toucher avant → après | cadre avant → après | contenu avant → après |
|---|---|---|---|
| Annonces | 520 → 952 | 1 291 → 1 713 | 1 291 → 1 713 |
| Ventes | 632 → 400 | 1 187 → 1 330 | 1 188 → 1 330 |
| Achats | 984 → 712 | 2 112 → 2 225 | 2 121 → 2 227 |
| Messages | 1 016 → 1 368 | 1 561 → 2 591 | 1 564 → 2 592 |
| Favoris | 1 016 → 952 | 199 → 161 | 351 → 348 |

Lecture honnête : **dans le bruit** de la machine (une même mesure varie d'un facteur 2 à 5 d'une passe à l'autre). Les
corrections retirent un recalcul complet (Messages) et des effets avant l'image, mais **l'objectif (< 100 ms, < 300 ms)
n'est pas atteint** : le coût dominant est le restylage de l'écran rattaché.

## Ce qui reste (le vrai levier)
Garder l'écran caché DANS la page (`content-visibility: hidden` : Blink garde son style et sa mise en page, le retour ne
restyle rien) au lieu de le détacher. Refusé le 8 nov. (en-tête de `src/ecransGardes.jsx`) parce que des règles
`.vrm-main:has(…)` s'appliquaient aux autres écrans ; depuis, la racine ne s'écrit plus en `:has()` (drapeaux
`data-vrm-dN`, `src/drapeauxRacine.js`). À refaire en lot à part : compter les `:has()` qui restent au-dessus de
l'écran, les `document.querySelector` de l'app et des drapeaux qui trouveraient l'écran caché, puis mesurer.
