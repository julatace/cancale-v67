# 12 déc. 2026 · Studio : la vraie qualité, le cadre = la photo, rien sur les chaussures

Branche `claude/studio-qualite-12dec`. Demande de Julien, testée sur son iPhone :
photos « grisâtres », un voyant ROUGE en haut à gauche pendant la prise (« je veux
le point jaune comme toutes les apps »), l'aperçu ne montre pas ce qui est gardé,
des guides « semelle / face avant / étiquette » alors qu'il vend de tout, et pas
moyen de retrouver les photos déjà prises.

## Les causes (mesurées ou établies)

1. **Grisâtre.** La photo était une image VIDÉO de `getUserMedia` (demande idéale
   1920×1440) : sur iPhone, la chaîne vidéo n'a ni HDR ni Deep Fusion ni le
   traitement de l'appareil photo. Le dessin vidéo → canvas de WebKit peut en
   plus perdre la pleine plage (noirs relevés = gris) : cause probable, **non
   vérifiable ici** (pas de WebKit dans le conteneur). Puis l'image passait par
   2000 px, puis 1200 px en JPEG 0,84, puis était réencodée au marquage
   (deux fois 0,84).
2. **Voyant rouge.** Une page web **ne choisit pas l'indicateur du système**. Sur
   iPhone, caméra seule = le point VERT (celui de son modèle) ; orange = micro ;
   une pastille rouge = un enregistrement (écran, son). Le code de VRM demandait
   déjà `audio:false` et n'enregistre rien ; la dictée et « mains libres » (micro)
   ne démarrent que sur un toucher, dans d'autres écrans. Ce qui est garanti et
   prouvé maintenant : aucun micro demandé, **aucun MediaRecorder** construit,
   chaque piste arrêtée à la sortie et quand l'app passe derrière. Le voyant réel
   reste à voir sur SON iPhone (pas de WebKit ici). Si le rouge persiste, ce
   n'est pas une demande de VRM.
3. **L'aperçu ≠ la photo.** L'aperçu était une vidéo plein écran en
   `object-fit: cover` (sur un écran haut, seulement le centre), la photo gardée
   était le capteur entier. Mesuré sur `main` : rapport aperçu 0,75 contre
   photo 1,333 ; écart moyen aperçu/photo 72/255.

## Ce qui change

- **Viseur de l'atelier (Menu → Photos), refait sur le modèle envoyé par Julien**
  (« comme ça en gros », `captures-12dec/studio2/reference/modele-julien.png`) :
  barre noire « Annuler » · flash (s'il y en a un : flash d'ImageCapture auto /
  allumé / éteint, sinon la lampe) · changer de caméra (s'il y en a deux) ·
  « Terminé » (éteint à 0 photo) ; le viseur EN DIRECT de bord à bord (3:4), rien
  posé dessus ; la bande des prises (≥ 7 cases, un toucher ⇒ revoir / supprimer) ;
  la galerie à gauche, le gros déclencheur blanc au centre. « Annuler » ne jette
  rien (les prises sont gardées, reprise.js). Caméra refusée ou absente ⇒ la raison
  est dite et le déclencheur ouvre l'appareil photo du téléphone (`<input capture>`).
  « Terminé » est blanc, pas doré : l'orange/ambre est refusé (src/CLAUDE.md).
- `src/atelier/camera.js` (nouveau) : une seule façon d'ouvrir et de fermer la
  caméra pour les trois studios — `audio:false`, idéal 4032×3024 puis
  `applyConstraints` au maximum du capteur ; `arreterFlux` arrête chaque piste ;
  `capturerZone` : `ImageCapture.takePhoto` (flash compris) GARDÉE seulement si
  son format est celui de l'aperçu, sinon `grabFrame`, sinon la vidéo (Safari) ;
  recadrage EXACT de la zone affichée en pleine définition, canvas sRGB sans
  alpha, JPEG 0,95.
- **Rafale** (`src/enAttente/Rafale.jsx`) : même module, vidéo dans une boîte
  3:4, la photo = la boîte. **StudioPhoto** (ancien) : silhouette de chaussure
  retirée.
- **Rien sur les chaussures** : les guides de vues (`photosGuidees`) ne sont plus
  importés par le studio, l'atelier ni « En attente » (`guide={null}`).
- **« Pas encore en ligne »** sous le studio vide : les articles en attente
  (à confirmer, à poster, pas vus en ligne — par IDENTITÉ, jamais par titre),
  du plus récent au plus ancien, avec leur 1re photo et le nombre. Un toucher
  ouvre la fiche (reprendre, ajouter, supprimer), Partager, Publier. Aucun N°
  inventé : seuls les N° des dossiers existants.
- **Écran vide du studio (revue)** : UNE entrée vers l'appareil photo, UNE vers la
  galerie. Au téléphone, la grande case « Prendre les photos » ouvre l'appareil et
  le pied ne garde que « Galerie » ; à l'ordinateur, le dépôt est la galerie et le
  pied ne garde que « Appareil ». La pastille « Nouvel article » n'est qu'une
  étiquette (aucune action). Banc : « une seule entrée » + mutation `deux-entrees`.
- Qualité gardée : `recadrer` 1200 px / 0,9 (était 900 / 0,82), `photos.js`
  `QUALITE` 0,9 (était 0,84). Le filigrane reste.
- Textes : `stu.annuler`, `stu.termine`, `stu.flash*`, `stu.changerCamera`,
  `stu.supprimerPhoto`, `stu.bande`, `stu.retourViseur`, `stu.pasEnLigne`,
  `stu.partager`, `stu.publier`, `stu.pel.*` en cinq langues ; « Quoi de neuf »
  `studio-qualite`.

## Preuves

- Banc `scripts/bancs/studio-qualite.cjs` (fausse caméra = mire ColorChecker
  1600×1200 en y4m ; photo d'appareil = JPEG 1536×2048) : 390 tactile et 1512 —
  disposition du modèle (Annuler à gauche, Terminé à droite éteint à 0, viseur de
  bord à bord à 390, bande ≥ 7 cases sous lui, galerie à gauche du déclencheur
  centré), aucun micro, aucun MediaRecorder, définition demandée ≥ 4032×3024,
  photo = viseur, revoir + supprimer, caméra arrêtée en arrière-plan puis revenue,
  arrêtée à la sortie ; caméra refusée ⇒ appareil du téléphone ; « Pas en ligne ».
  **73 verts.** Sur `main` : **20 rouges** (première version du banc). `--prouve` :
  7 mutations (micro demandé, capteur entier, piste vivante, guide remis, article
  en ligne listé, enregistreur construit, deux entrées vers l'appareil), chacune rouge.
- Mesures (`mesures.json`) : la prise vient de `takePhoto` (même format que
  l'aperçu) ; aperçu 0,75 / photo 0,75, écart 3,5/255, ΔE76 aperçu → photo 0,36
  (RVB 0,26/255), mire → photo 0,55. Appareil du téléphone : ΔE76 mire → dossier
  0,42.
- `scripts/bancs/studio-photo.cjs` inchangé (le viseur reçoit la caméra en deux
  touchers). `atelier-studio.cjs` : plus de guide ni de cases de vues.
- Audits mis à jour : `audit-photos-guidees` (inversé : AUCUN guide),
  `audit-atelier-paquets` P8, `audit-rafale-plus` R2.
- WebKit (Playwright) : **pas installé** dans le conteneur, non lancé. La pleine
  plage de WebKit et le voyant restent à voir sur SON iPhone.

## Chaque photo qui sort porte la marque, relue (12 déc., suite — session republier-main)

Julien : « quand on fait le studio photo […] je veux que l'application attribue un filigrane […] pour pouvoir reconnaître
[…] l'article ». Avant : « Télécharger » du studio de l'app donnait la photo brute ; « Partager » (Pas encore en ligne),
« Enregistrer dans la galerie » (atelier) et « Enregistrer » (En attente) sortaient les photos du dossier telles quelles
(non marquées si la marque avait raté à la création, ou pour une photo ajoutée ensuite) ; `marquerPhotosCle` ne relisait pas.

- `src/enAttente/photos.js` `marquerPhotosCle` : fond blanc, marque, JPEG `QUALITE` (0,9), **relue** ; ratée ⇒ `null`.
- `src/StudioPhoto.jsx` : « Télécharger » passe par `marquerSortie` (App `marquerPhotoStudio` → `src/studioMarque.js`,
  même code que la PR #2045). Sans N°, sans clé, marque non relue ⇒ aucun fichier, dit.
- `src/sortieMarquee.js` `marquerSortiesDossier` + `sortirPhotosMarquees` (photos.js) : la SEULE sortie des photos d'un
  dossier. Déjà marquée pour SA fiche (relue) ⇒ telle quelle ; sinon marquée maintenant et relue ; une seule ratée ⇒ rien
  ne sort (« Filigrane non posé : aucune photo n'est sortie. ») ; SON réglage éteint ⇒ telles quelles, dit. L'identifiant
  est celui de la fiche du N° ; une fiche sans identifiant le reçoit (jamais une 2e fiche) ; sans fiche ⇒ fiche « studio ».
  L'app la fournit (`M.marquerSortiesDossier`, App.jsx) ; sans elle, rien ne sort.
- Taille : la prise 4032×3024 JPEG 0,95 garde la marque (audit S1), la copie du dossier ≤ 1200 px JPEG 0,9 aussi.
  Disposition visible inchangée (une phrase de plus seulement en cas d'échec).
- « Marquer mes photos » est allumé par défaut partout (Atelier, En attente, `creerArticleEnAttente`).
- Preuves : `scripts/audit-marque-sorties.cjs` (S1–S4, `--prouve` 11/11 mutations rouges) ; bancs `studio-qualite`
  (73 verts : « Partager » ⇒ 3 fichiers, marque de SA fiche relue sur chacun), `atelier-studio` (184), `studio-photo`,
  `studio-marque-100` verts. `atelier-vente` était déjà rouge sur cette branche avant (A. « Photo » natif, tap qui expire).

## Captures

`scratchpad/captures-12dec/studio2/{avant,apres}/` de la session (sombre,
390 et 1512, photos d'exemple `photo-direct-*.jpg`, `photo-dossier-natif.jpg`).

## Geste de Julien

Aucun. Sur l'iPhone : Menu → Photos ⇒ l'appareil photo de VRM (point vert du
système attendu). Dire si le rouge revient, et ce qu'il y a d'autre d'ouvert.


## 16 déc. — fusion (tri des PR ouvertes)

« Pas encore en ligne » sous le studio est **retiré** (décision du 16 déc. : « Mes articles » de l'atelier, arrivé le 14 déc. sur main, reste la SEULE liste des articles pas encore publiés). L'appareil photo est gardé tel quel. Le banc `studio-qualite` vérifie maintenant que la liste n'apparaît plus sous le studio.
