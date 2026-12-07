# 3 déc. 2026 — vitesse : main contre le 1er déc. (`ef5a2de8a`)

Banc `scripts/bancs/iphone-rapide.cjs` (390 px), étapes `demarrage,onglets`, deux arbres séparés (l'ancien lancé depuis
son arbre). Machine très chargée (charge 20 à 53 sur 4 cœurs, une dizaine d'autres sessions) : les temps « mur » ont
varié de ±50 %, plusieurs passes ont planté (« la page a planté (chaud 2) »). On a donc jugé sur des mesures qui ne
dépendent pas de la charge : temps CPU du fil principal par changement d'onglet (CPU=1, médianes de 2 à 5 passes) et
nombre d'éléments restylés (`style … él.`).

## Mesures (médianes, CPU=1 ; ms de CPU du fil principal · éléments restylés)

| écran | 1er déc. (b34 #1656 / b42 #1637) | main (3 déc.) | après ce lot |
|---|---|---|---|
| Aujourd'hui 1er / 2e | 588 / 553 | 486 / 453 | 506 / 436 |
| Ventes 1er / 2e | 980 / 590 | 964 / 588 | 971 / 495 |
| Achats 1er / 2e | 1 703 / 1 024 (2e : 1,9 k él.) | 1 232 / 908 (2e : 7,8 k él.) | 1 106 / 906 |
| Annonces 1er / 2e | 1 109 / 800 | 1 074 / 856 | 927 / 909 |
| Argent 1er / 2e | 499 / 498 (2,5 k / 1,5 k él.) | 1 000 / 1 523 (17 k / 12 k él.) | 1 131 / 1 830 (22 k / 21 k él.) |
| froid, écran utile (mur) | 8 081 | 13 959 | 10 521 |

Une passe CPU×4 (`ef5a2de8a` contre main) : Argent 1 974 → 6 002 ms CPU (1er), 1 954 → 7 237 (2e), restyle 1,3 k → 20 k
éléments ; Achats 2e 2 769 → 6 415. Messages et Colis : non mesurés (l'étape `onglets` ne les parcourt pas ;
`ecran-immobile` pas lancé, machine saturée).

## Régression d'Argent (NON corrigée)

Bissection sur le nombre d'éléments restylés en arrivant sur Argent : #1656 bon (2,5 k), #1637 bon, #1664 (achats-kops)
1er bon (1,3 k, le 2e perdu dans un plantage), #1594 mauvais (21 k / 20 k), #1605 mauvais. Plage fautive : de
**#1664 (achats-kops)** à **#1594**. Retirer `EtatLecture` (#1636) n'enlève pas le restyle.

Profils CPU (build lisible, `PROFIL_ONGLETS` + `PROFIL_BRUT`) de la fenêtre « arrivée sur Argent » :
- le rendu d'Achats qu'on quitte (`SectionAchats`, 360–380 ms à CPU1) — le tableau d'Achats d'achats-kops est plus gros ;
- `traiter` de `src/entreesCalmes.js` → `document.getAnimations()` à chaque image de mutation : 450–1 200 ms (style forcé
  sur tout le document) ;
- `evaluerDrapeaux` (`src/drapeauxRacine.js`) ~650 ms ; `MemoireDefilement` (`lire`/`atteignable`) 290–680 ms ;
  `affecterPropositions` ~390 ms.
Pistes pour la suite : `getAnimations()` limité au sous-arbre muté (`el.getAnimations({subtree:true})`), et vérifier
pourquoi la sortie d'Achats restyle tout l'arbre depuis achats-kops.

## Ce qui est corrigé (un gain sur Achats, quitté ou ouvert)

Dans le tableau d'Achats (`src/ecrans/Comptabilite.jsx`), chaque rendu (~800 lignes) :
- relisait l'étiquette du compte dans le stockage de l'appareil (`accNameOf` → `load` → `localStorage.getItem`, suivi par
  `versionDonnees`) 3 fois par ligne : ~100 ms par rendu dans le profil ⇒ maintenant `nomCpt`, une lecture par compte et
  par rendu (2 400 → 7 lectures) ;
- recompilait ~80 expressions régulières par titre (`extractColors`) : 56–118 ms par rendu ⇒ `couleursDuTitre` =
  `memoParTexte(extractColors)` (`src/memoParTexte.js`), la règle appelée une fois par titre (800 titres : 51,9 → 5,3 ms
  par rendu en micro-mesure). `extractColors` lui-même n'est PAS modifié : son texte est recopié dans l'extension
  (`scripts/regles-achat-extension.cjs`).
Profil après : `SectionAchats` 380 → 310 ms (2e Achats), 359 → 186 ms (2e Argent) ; `extractColors`/`accNameOf`/`load`
disparaissent du rendu.

Contrôle : `scripts/audit-achats-rendu-leger.cjs` (exécute la mémoire contre la règle de l'app ; rouge sur main ;
`--prouve` : 4 mutations rouges). Verts : `audit-sections-differees`, `audit-poids-demarrage` (1 479 Ko, budget inchangé),
`audit-identite`, `audit-liaison-achat`, `audit-plateformes-logo`, `audit-suggestions-achat`, `audit-relier-fiable`,
`audit-achats-a-relier`. Geste de Julien : aucun.
