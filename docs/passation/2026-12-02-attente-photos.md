# 2 déc. 2026 — Les photos d'un article en attente, modifiables dans sa fiche (lot attente-photos)

Julien (2 déc., production, iPhone, capture de la feuille « Article en attente » N° 287) :
« Ici je veux pouvoir modifier et ajouter des photos. »

## Ce qu'il voit
Sous la paire (photo, N°, titre) : un groupe « N photos » — la BANDE horizontale de toutes les photos du dossier, la
couverture en 1re (pastille « Couverture »), puis deux boutons : **Rafale** (l'appareil de VRM, `Appareil` de
`src/enAttente/Rafale.jsx`) et **Photothèque** (sélection multiple).
- appui long + glisser (au doigt), ← → (clavier) : ranger ; ☆ : couverture ; × : retirer, « Photo retirée · Annuler »
  pendant 5 s (RIEN n'est écrit avant la fin des 5 s, ni avant un autre geste, ni à la fermeture) ;
- un toucher ouvre la photo (feuille « Photo N ») : « Préparée / Original » pour comparer, « Garder l'original »,
  « Couverture », « Retirer ». AUCUN réglage à la main (2e passe, voir plus bas) ;
- la photo du haut de la fiche et la vignette de la rangée du dossier suivent la couverture.
Une reprise d'un compte bloqué (`photosOrigine`, photos par adresses) n'a pas la bande : ses photos ne sont pas au studio.

## Les règles (src/enAttente/dossierPhotos.js, src/studioPhoto.js)
- Un geste = UNE opération (ajouter, deplacer, couverture, retirer, retoucher, original) désignée par l'IDENTIFIANT de la
  photo, appliquée à la liste RELUE du dossier (`reecrireDossier(base, cle, numero, changerPar(op))`), jamais à la liste
  de l'écran : une photo ajoutée ailleurs entre-temps reste.
- `gardeOp` refuse toute liste où une AUTRE photo disparaît, change d'image, ou est en double ⇒ rien écrit.
- `reecrireDossier` : lecture ratée ⇒ rien écrit ; chaque page écrite par comparer-et-échanger ET seulement si elle contient
  encore ce qui a été lu (sinon `conflit`, relu) ; les photos qui CHANGENT de page sont d'abord copiées dans des pages de
  secours au-delà de la dernière (aucune photo perdue si l'écriture s'arrête au milieu) ; `lireStudioTout` ne rend qu'une fois
  une photo lue deux fois ; à la fin, secours et pages en trop vidés. Un dossier d'une page (≤ 20) = UNE écriture.
- La fiche suit après chaque écriture réussie (`ficheApres`) : `depot.photos` = l'ordre du dossier, `depot.couverture` = la
  1re (l'extension publie par `photosDepot`), empreintes complétées (6 au plus). Le N° n'est jamais écrit.
- La MARQUE : dossier `marquees` ⇒ chaque photo ajoutée reçoit la marque à clé du vendeur avec `marqueId` du dossier
  (`marquerPhotosCle`), ou l'ancienne marque N° pour un dossier marqué avant la clé ; clé pas lisible ou marque ratée ⇒ la
  photo n'entre pas (dit). Une retouche est remarquée puis RELUE (`lireMarqueCleImage`) avant d'écrire ; illisible ⇒
  l'original reste.
- Photo préparée : `img` = la préparée (c'est `img` que publient l'extension et « Enregistrer les photos »), `original` = la photo
  mise au format sans retouche, MARQUÉE elle aussi ; « Garder l'original » la remet (op `original`). `auto` garde la mesure.

## Preuves
- `node scripts/audit-attente-photos.cjs` : R1–R9 (une page, deux pages, lecture ratée, écriture coupée à chaque écriture,
  conflit d'un autre appareil, garde, marque à clé RÉELLE lue sur des pixels inventés, fiche, chargement à la demande) ;
  rouge sur main ; `--mutation=` secours · lecture · garde · marque · doublons · conflit ⇒ rouge chacune.
- `node scripts/bancs/attente-photos.cjs` (390 tactile ×2, 1512 ×2, clair et sombre ; base simulée au CAS de PostgREST,
  images PNG fabriquées) ; `--prouve` : sans-marque, retrait-direct, pas-remise, fiche-oubliee ⇒ rouge. Rouge sur main.
- Démarrage : Ma journée et Ventes inchangés (App +32 o gzip : la ligne « Quoi de neuf ») ; tout le reste arrive avec la fiche.

## Limites
- La retouche reprend les réglages du studio (lumière, recadrage, fond uniforme) ; pas de recadrage à la main ni de détourage
  (le détourage reste Vestiaire seul, §3).
- Le geste se juge sur la base relue ; deux appareils qui rangent en même temps : le second dit « modifié ailleurs », relit.

## 2e passe (2 déc., retours de Julien sur #1662)
« On ne doit pas retoucher nous, c'est l'app qui doit faire, et ça ne doit pas gâcher la photo » ; « il doit VOIR le processus ».
- Les réglages à la main (Lumière / Recadrage / Fond, « Appliquer ») sont RETIRÉS de la visionneuse.
- Chaque photo ajoutée (Rafale, Photothèque) passe par `src/enAttente/autoPhoto.js` `preparerAuto`, appelée par
  `preparerPhoto(f, { auto: true })` : l'analyse du studio (`analyser`, `niveaux` de src/ameliorerPhoto.js), la LUMIÈRE seulement,
  appliquée à la luminance (même décalage sur R, V, B : saturation et teinte inchangées), étirement partiel à pente ≤ ×1,25 ;
  jamais de recadrage, de fond blanchi, de netteté. GARDE mesurée sur l'image : ≤ 0,4 % de pixels nouvellement écrasés, SSIM des
  formes ≥ 0,985, luminosité moyenne déplacée ≤ 18/255, saturation ×0,9–1,1, teinte < 4° ; sinon la photo reste telle quelle.
  Mesuré (audit R10, images inventées 300 × 400) : terne PSNR 26,6 dB / SSIM 0,999 ; blanche 34 dB ; rouge 26 dB ; « bonne » et
  « nuit » (reflets) NON touchées (elles auraient écrasé 6 % / 4,5 % de pixels). Recadrages à 100 % : `CROPS=<dossier> node
  scripts/audit-attente-photos.cjs` écrit `auto-100pc.png` (avant | après) — regardés.
  ⚠️ Une 1re version étirait les trois canaux (saturation ×1,25, le rouge « poussé ») et recentrait les tons d'une photo claire
  (une chaussure blanche assombrie de 23 niveaux) : remplacée. Ne pas remettre `niveaux` tel quel ni l'étirement par canal.
- L'ajout est montré par LA préparation pas à pas de « Préparer mes photos » : le composant `Preparation` (src/enAttente/Rafale.jsx,
  extrait de `Creer`, le même pour les deux) — dossier N°, « Préparation automatique k / n », « Marque invisible k / n »,
  « Enregistrer » ; chaque photo révélée préparée puis cochée ; erreurs par photo avec « Réessayer », « Laisser ces photos ».
  Les étapes se lisent sur l'état RÉEL des photos et la réponse de l'écriture ; la feuille se range 0,9 s après que TOUT est fait.
- Banc : la mise au format et l'écriture TENUES, l'avancement suit exactement 0, 1, 2, 3 / 3 ; mutations `faux-progres`
  (l'avancement compte toutes les photos) et `faux-auto` (préparation retirée) rouges.
