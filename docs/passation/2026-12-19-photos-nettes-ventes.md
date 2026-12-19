# 19 déc. 2026 — Photos des ventes nettes

Julien : « sur Ventes, TOUTES les photos sont floues ». Branche `claude/photos-nettes-ventes-19dec`, PR #2293.

## La mesure (vraie base, lecture seule, projections scalaires)

- `harvest_*_orders_sold` → `my_orders` : 3 828 ventes, **906 avec une photo, et les 906 sont la vignette `150x210`**
  (aucune 310x430, f800 ni pleine taille dans « Mes ventes »).
- 382 de ces 906 ventes ont une transaction rangée (`harvest_{uid}_txn_{tid}`) dont `order.items[0].photos[0]` porte le
  **même fichier** (même répertoire, même nom) en `f800` (`url`) et en pleine taille (`full_size_url`, `/tc/`).
- Chaque taille a SA signature `?s=` : réécrire « 150x210 » en « f800 » donne une adresse que Vinted n'a jamais donnée.
  On ne fabrique donc rien : on choisit parmi les adresses déjà lues (`src/photoTaille.js`, clé de fichier `clePhoto`).

## La cause

1. `demandesPhotosVentes` (src/photosArticles.js) sautait toute vente qui avait déjà une photo directe : pour ces 906
   ventes, ni la transaction ni le coffre n'étaient lus, le registre des tailles n'apprenait jamais la grande.
2. La lecture du coffre (Comptabilite.jsx) ne versait pas sa photo au registre.
3. `PhotoVinted` ne regardait le registre qu'au rendu et au chargement : une taille apprise APRÈS le montage (la
   transaction arrive une seconde plus tard) n'était jamais prise.
4. `VignetteV4` (toutes les listes v4 : Annonces, Stock, Achats, Aujourd'hui…) montrait l'adresse reçue telle quelle.
5. Le besoin se comptait à 2 px réels par point ; un iPhone récent en montre 3 : une rangée de 56 pt y veut 168 px,
   la 150x210 n'y suffit pas (et une carte de grille ou le volet de l'ordinateur bien moins).

## Le correctif

- `demandesPhotosVentes` : une photo Vinted de moins de 400 px ne fait plus sauter la lecture (mêmes lectures projetées,
  une fois par ligne, comme pour une vente sans photo).
- Lecture du coffre : `noterPhotos(row.photo)`.
- `src/photoTaille.js` : `ecouterTailles(f)` (le registre prévient, une fois par tour, jamais pendant un rendu) ;
  `facteurEcran()` = devicePixelRatio borné à [2, 3] ; `besoinAffiche(…, facteur)` (2 par défaut, l'audit garde T10).
- `PhotoVinted` : garde le besoin mesuré, écoute le registre, précharge la plus grande taille utile et ne la montre
  qu'une fois chargée.
- `src/photoNette.js` (`usePhotoNette`) dans `VignetteV4` : la même règle.

## La preuve

`scripts/bancs/photos-nettes.cjs`, ajouté à la CI (part 2). Données INVENTÉES, CDN simulé (chaque taille sa
signature, une adresse jamais donnée par la base répond 403) :
- N6 Ventes « En cours » (390 px ×3), N6b « Terminées » (la vente dont seul le COFFRE a la pleine taille ; celle qui
  n'a que sa 150x210 la garde, dit), N7 la fiche, N8 Ventes à 1512 ×2, N9 Achats, N3 Annonces : chaque photo d'article
  Vinted a `naturalWidth ≥ largeur affichée × devicePixelRatio`, ou c'est la plus grande taille connue du fichier.
- Le banc n'était plus en CI et tombait en entier : le service worker de l'app servait les photos hors des routes du
  banc (504). `serviceWorkers: 'block'`, comme les 119 autres bancs ; chemin Chromium du conteneur et du runner.
- Rouge sur le code d'avant et sous mutation : voir le compte rendu de la PR (arbres `git archive`).

## Ce qui reste

- Les achats n'ont une plus grande taille connue que si leur transaction a été lue (34 sur 727 au 23 nov.) : sinon la
  150x210 reste la seule adresse sûre, et le banc le dit plutôt que de l'agrandir.
- Geste de Julien : aucun.
