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
2. **Voyant rouge.** Un flux caméra tenu par une app web posée sur l'écran
   d'accueil fait afficher par iOS la pastille « enregistrement ». **Une page web
   ne choisit pas l'indicateur du système** : `audio:false` était déjà posé.
   Le seul vrai remède est de ne tenir AUCUN flux : l'appareil photo de l'iPhone
   (`<input capture="environment">`), qui rend une vraie photo (HDR, Deep Fusion,
   orientation, couleurs du téléphone).
3. **L'aperçu ≠ la photo.** L'aperçu était une vidéo plein écran en
   `object-fit: cover` (sur un écran haut, seulement le centre), la photo gardée
   était le capteur entier. Mesuré sur `main` : rapport aperçu 0,75 contre
   photo 1,333 ; écart moyen aperçu/photo 72/255.

## Ce qui change

- `src/atelier/camera.js` (nouveau) : une seule façon d'ouvrir et de fermer la
  caméra pour les trois studios — `audio:false`, idéal 4032×3024 puis
  `applyConstraints` au maximum du capteur ; `arreterFlux` arrête chaque piste ;
  `capturerZone` : `ImageCapture.grabFrame` si possible, recadrage EXACT de la
  zone affichée en pleine résolution, canvas sRGB sans alpha, JPEG 0,95.
- **Viseur de l'atelier (Menu → Photos)** : deux modes, « Appareil | Direct »,
  retenus par appareil (`vrm_studio_mode`). Par défaut au doigt : **Appareil**
  (l'appareil photo de l'iPhone, aucun flux, aucun voyant rouge). Par défaut à
  l'ordinateur : **Direct**, dans un cadre 3:4 qui EST la photo. Commandes sous
  le cadre : vignette de la galerie, déclencheur au centre, « Terminer » éteint
  tant qu'il n'y a pas de photo. Plus de vues, de guide, de compteur.
- ⚠️ **Compromis à connaître** : le 1er déc. Julien trouvait pénible le
  « Utiliser » de l'appareil de l'iPhone après chaque photo (c'est pour ça que
  la rafale existe). D'où la bascule « Direct », un toucher, retenue.
- **Rafale** (`src/enAttente/Rafale.jsx`) : même module, vidéo dans une boîte
  3:4, la photo = la boîte. **PhotosArticle** ouvre l'appareil de l'iPhone au
  doigt. **StudioPhoto** (ancien) : silhouette de chaussure retirée.
- **Rien sur les chaussures** : les guides de vues (`photosGuidees`) ne sont plus
  importés par le studio, l'atelier ni « En attente » (`guide={null}`).
- **« Pas encore en ligne »** sous le studio vide : les articles en attente
  (à confirmer, à poster, pas vus en ligne — par IDENTITÉ, jamais par titre),
  du plus récent au plus ancien, avec leur 1re photo et le nombre. Un toucher
  ouvre la fiche (reprendre, ajouter, supprimer), Partager, Publier. Aucun N°
  inventé : seuls les N° des dossiers existants.
- Qualité gardée : `recadrer` 1200 px / 0,9 (était 900 / 0,82), `photos.js`
  `QUALITE` 0,9 (était 0,84). Le filigrane reste.
- Textes : `stu.mode*`, `stu.pasEnLigne`, `stu.partager`, `stu.publier`,
  `stu.pel.*` en cinq langues ; « Quoi de neuf » `studio-qualite`.

## Preuves

- Banc `scripts/bancs/studio-qualite.cjs` (fausse caméra = mire ColorChecker
  1600×1200 en y4m ; photo d'appareil = JPEG 1536×2048) : 390 tactile et 1512,
  mode Appareil, mode Direct, « Pas en ligne ». **52 verts** sur ce code ;
  **20 rouges** sur `main` (getUserMedia appelé au doigt, mots de chaussure,
  1920×1440, photo 1,333 contre aperçu 0,75, pas de liste). `--prouve` :
  5 mutations (micro demandé, capteur entier, piste vivante, guide remis,
  article en ligne listé), chacune rouge.
- Mesures (`mesures.json` dans les captures) : Direct — aperçu 0,75 / photo
  0,75, écart 3,5/255 (390) et 5,7/255 (1512), ΔE76 aperçu → photo 0,36
  (RGB 0,26/255), mire → photo 0,55. Appareil — ΔE76 mire → dossier 0,42.
- `scripts/bancs/studio-photo.cjs` : le « deux touchers » attend l'appareil du
  téléphone à 390 et le flux à 1512. `atelier-studio.cjs` force `Direct`.
- Audits mis à jour : `audit-photos-guidees` (inversé : AUCUN guide),
  `audit-atelier-paquets` P8, `audit-rafale-plus` R2.
- WebKit (Playwright) : **pas installé** dans le conteneur, non lancé. La pleine
  plage de WebKit et le voyant restent à voir sur SON iPhone.

## Captures

`scratchpad/captures-12dec/studio2/{avant,apres}/` de la session (sombre,
390 et 1512, photos d'exemple `photo-direct-*.jpg`, `photo-dossier-natif.jpg`).

## Geste de Julien

Aucun. Sur l'iPhone : Menu → Photos ⇒ « Appareil » ouvre l'appareil photo
(point vert du système, pas de rouge) ; « Direct » si la rafale lui manque.
