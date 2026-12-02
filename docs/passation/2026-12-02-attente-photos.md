# 2 déc. 2026 — Les photos d'un article en attente, modifiables dans sa fiche (lot attente-photos)

Julien (2 déc., production, iPhone, capture de la feuille « Article en attente » N° 287) :
« Ici je veux pouvoir modifier et ajouter des photos. »

## Ce qu'il voit
Sous la paire (photo, N°, titre) : un groupe « N photos » — la BANDE horizontale de toutes les photos du dossier, la
couverture en 1re (pastille « Couverture »), puis deux boutons : **Rafale** (l'appareil de VRM, `Appareil` de
`src/enAttente/Rafale.jsx`) et **Photothèque** (sélection multiple).
- appui long + glisser (au doigt), ← → (clavier) : ranger ; ☆ : couverture ; × : retirer, « Photo retirée · Annuler »
  pendant 5 s (RIEN n'est écrit avant la fin des 5 s, ni avant un autre geste, ni à la fermeture) ;
- un toucher ouvre la photo (feuille « Photo N ») : les trois réglages du studio (Lumière, Recadrage, Fond uniforme —
  `src/ameliorerPhoto.js`, le même réglage retenu `vrm_studio_un_geste` que le Studio photo), « Appliquer », « Original »,
  « Couverture », « Retirer » ;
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
- Retouche : `img` = le résultat (c'est `img` que publient l'extension et « Enregistrer les photos »), `original` = l'image
  d'avant ; « Original » la remet. (Le Studio photo, lui, range son amélioration à côté, `ameliore` : il ne publie rien.)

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
