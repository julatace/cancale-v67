# 9 déc. 2026 — « Rien ne bouge » au chargement

Demande de Julien : « que le chargement des infos ne fasse pas bouger les boutons, que tout soit fluide » ;
« tout fixe pour tous les utilisateurs, la taille ne bouge pas, comme une application classique ».

Branche `claude/rien-ne-bouge` (partie de `claude/design-v4`, qui y est fusionnée par un vrai `git merge`). Rien n'est fusionné dans `main`.

## Le banc

`scripts/bancs/rien-ne-bouge.cjs` (ligne dans `scripts/bancs/README.md`). Vrai `dist/`, 390 px tactile et 1512 px, bases
INVENTÉES vide / normal / mille, design v4 (`vrm_design_v2=1`). Réponses `/rest/v1` et `/api` TENUES puis relâchées d'un
geste ; de la première image au calme, chaque bouton, pilule, tuile, en-tête, barre, rangée visible remesuré à chaque image
(> 0,5 px ⇒ rouge) et `layout-shift` après la première image (> 0 ⇒ rouge). Ouverture `neuf` (premier lancement) et `2e`
(derrière la copie d'écran). `TEMOIN=1` : une bande de 24 px glissée après la première image, le banc doit être rouge.

⚠️ La machine des bancs était à une charge de 40 à 64 : un écran met 20 à 60 s ; lancer par morceaux (`ECRANS=`,
`BASES=normal`, `OUVERTURES=2e`), et sous `flock /tmp/vrm-lourd.lock`.

## Mesuré sur design-v4 (base normale, 390)

| écran | décalage | cause |
|---|---|---|
| Paramètres (racine) | CLS 0,053 ; tout poussé de 64 px | la rangée « 1 chose à régler » (`AlerteParametresVue`) arrive après l'écran |
| Paramètres → une catégorie | +41 px | le titre de la catégorie (deux lignes) posé par un `useEffect`, une image après la page |
| Aujourd'hui, premier lancement | CLS 0,11 ; affiche +88 px, tuiles 132→52→69 px, barres de la semaine 4→40 px | les cartes se remplissent une à une après le plafond de 2,5 s d'`AttenteEcran` |
| Ventes, premier lancement | 8 px | héros et liste remontent |
| Annonces, premier lancement | CLS 0,005 | « Aucune annonce » montré avant la lecture ; comptes des pilules arrivés après |
| Paramètres → catégories (390) | 0,0006 sur `ux-pm-barre`, 1 px de toute la coque | pas trouvé |

## Corrigé (à la racine)

- `src/ecrans/Reglages.jsx` : le titre de la page ouverte est publié dans la MÊME image (`useLayoutEffect`).
- `src/parametres/AlerteParametres.jsx` + `ESSENTIELS_ECRAN.settings` (`src/App.jsx`) : Paramètres attend l'état des
  captures (`useEssentiel('alerte')`, borné par le plafond habituel) ; la rangée d'alerte est là dès la première image.

## Reste (non fait, pour la suite)

- Aujourd'hui au premier lancement : écran en cours de refonte par le design v4 — ne pas recomposer ; piste : réserver
  la place de chaque carte (hauteur fixe des tuiles, barres de la semaine à leur hauteur finale en gris).
- `Segmente` : le compte n'est rendu que s'il est vrai ⇒ une pilule s'élargit quand il arrive. Réserver la place change
  la composition des pilules sans compte : décision de design.
- Annonces : « Aucune annonce » pendant la lecture (le modèle passe vide avant d'être lu).
