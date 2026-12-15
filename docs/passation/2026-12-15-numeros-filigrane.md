# 15 déc. 2026 — Le N° suit l'article, et le filigrane n'éclaircit plus (lot numeros-filigrane)

Julien : « tu dois être sûr à 100 % que l'application et l'extension vont reconnaître parfaitement les numéros associés
à chaque article que je vais republier ou que je vais publier à l'aide du filigrane. C'est vraiment la chose la plus
importante. » Puis : « le filigrane ne doit pas rendre la photo plus claire, ça doit vraiment être invisible et
seulement détectable par VRM. »

Preuve : `scripts/audit-numeros-filigrane.cjs`. Il EXÉCUTE la vraie marque (`src/enAttente/filigraneCle.js`), une vraie
recompression JPEG (jpeg-js), le vrai `background.js` (`_fond-vm`), les vraies règles qui relient et la vraie numérotation
(Comptabilite.jsx, `<numerotation-passage>`). Toutes les photos sont inventées. `--src <arbre>` juge une autre copie ;
`--mutation=toutes` réaffaiblit chaque garde ⇒ rouge. `SEULEMENT=B` saute la partie longue (I, L).

## Chemin par chemin

| chemin | verdict |
|---|---|
| Republier avec l'extension (requêtes de la page) | **Reconnu sûrement.** Par l'identifiant : brouillon `ancienId` / coffre `recreeDe` ⇒ `tableRecrees` ⇒ reprise. Deux à la fois : chacun le sien. Deux nouvelles pour une ancienne : aucune (rien deviné). |
| Republier à la main (photos filigranées enregistrées, puis il publie) | **Reconnu sûrement, après ce lot.** La marque est lue par l'extension ⇒ lien ⇒ l'ancien N° (lettres comprises, `cleNum`) dès que l'ancienne est partie. 50 identiques : chacun le sien. Filigrane illisible ⇒ « N° X republiée ? » à SON toucher, jamais deviné. |
| Publier un article jamais publié (extension) | **Reconnu sûrement.** `lierNumeroFiche` relie le N° réservé à l'identifiant du brouillon ; un N° déjà relié n'est jamais relié deux fois. |
| Publier à la main avec les photos du studio | **Reconnu sûrement.** La marque de SA fiche ⇒ le N° de la fiche. |
| Leboncoin, Vestiaire | **Reconnu sûrement** pour un article du studio (marque ⇒ SA fiche, `liaisonsParMarque`). Deux fiches au même identifiant ⇒ aucune. |
| eBay | Par le SKU `VRM-{n°}` (identité), plus la marque pour les fiches. |

## Ce qui manquait (mesuré sur origin/main), et ce qui a changé

1. **Le suivi n'ouvrait la lecture qu'au plein enregistrement (`photosAt`).** S'il publiait la nouvelle avant d'avoir
   tout enregistré, l'extension ne la lisait pas, et elle recevait un N° neuf. Désormais :
   - l'écran range `marqueId`, `marquees` et `marqueesAt` dès que les photos sont marquées ET relues (`onMarquees`) ;
   - l'extension ouvre sa lecture sur `marqueesAt` (`horizonMarques`).
2. **Aucune attente pour la nouvelle d'un suivi.** Les fiches avaient la leur (14 déc.), pas les suivis : photos pas
   encore lues, ou ancienne encore en ligne ⇒ un N° neuf tout de suite. `attenteRepubMain` (src/republierMain.js) fait
   attendre ces cas, 24 h au plus comme toute question (`echuQ`).
   - Lue en entier SANS marque ⇒ « N° X republiée ? » à SON toucher (`republiePropositions`, la même feuille que les
     republiées du téléphone) ; son « Non » est gardé.
3. **Une annonce déjà marquée, republiée à la main, recevait une 2e marque par-dessus.** Deux marques ⇒ « pas su » :
   jamais reconnue. L'identifiant lu sur l'annonce de départ est REPRIS (`marqueDeLaSource`), et le suivi d'avant est
   clos (`cloreSuiviPrecedent`). `liensParMarque` ne compte plus un suivi clos comme un doublon.
4. **Le filigrane éclaircissait le noir.**
   - **Avant :** la moitié négative était écrêtée à 0. Fond noir pur : +0,42 niveau en moyenne (+6,9 %), un grain gris
     visible sur le noir.
   - **Maintenant :**
     - Près du noir, la marque est bornée des deux côtés par le canal le plus sombre : aucun point noir ne s'éclaircit,
       et la luminance moyenne bouge de moins de 0,25 %, jamais vers le clair.
     - Ce que le noir pur (et, à moitié, le blanc pur) ne porte plus, l'article le porte : `renfortV2` = 1/√(part
       porteuse), au plus ×3.
   - La lecture ne change pas : les photos déjà publiées (amplitude 3,2, et la version 1) se lisent comme avant (audit L).

## Ce qui n'a PAS été baissé, et pourquoi

L'amplitude d'ensemble reste 3,2. Mesuré (WebP par Pillow, et le banc Chromium `studio-marque-100` sur la base et sur
l'essai) : à 1,8, la vignette de 300 px (e-mails de Vinted) et une partie du WebP 800 px ne se lisent plus. Le banc
passait au ROUGE : 88/99 photos, identiques 0/12. À 2,6, la vignette de 300 px tombe aussi. Sur un gris parfaitement uni,
le grain reste perceptible à l'œil collé à une capture 1:1 (PSNR ≈ 43 dB, grain ≤ 1 niveau). Le baisser coûterait la
reconnaissance, et c'est la priorité de Julien. Un choix à lui soumettre si le grain le gêne sur un fond uni.

## Limite mesurée (dite, pas cachée)

Une photo inventée au fond noir PUR (0) sur 85 % de sa surface, recadrée de 6 % : pour une clé sur deux, la marque n'est
plus lue. L'article seul la porte. origin/main ratait déjà ce fond, dès 800 px JPEG 70, et en l'éclaircissant.
- Elle ne dit alors RIEN : jamais un autre N°.
- La question « N° X republiée ? » va à SON toucher.

Résultat de `audit-numeros-filigrane` :
- sur origin/main : 15 rouges (I noir éclairci, B1 à B6) ;
- sur la branche : tout vert ;
- 10 mutations sur 10 rougissent.

## Fichiers

- `src/enAttente/filigraneCle.js` : `renfortV2`, borne du noir. Recopié dans `background.js` par `audit-marque-cle-lue --recopie`.
- `src/republierMain.js` : `attenteRepubMain`, `marqueDeLaSource`, `cloreSuiviPrecedent`.
- `src/enAttente/marquesLues.js` : `marquesVintedDe`, pure.
- `src/ecrans/Comptabilite.jsx` : `<repub-main-attente>` et le câblage de « Republier à la main ».
- `src/ecrans/Republier.jsx` : `onMarquees`.
- `vinted-sync-extension/background.js` : `horizonMarques` sur `marqueesAt`, plus la recopie.
