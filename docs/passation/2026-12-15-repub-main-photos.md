# 15 déc. 2026 — Republier à la main : plus de coins blancs, plusieurs articles guidés, les retouches montrées

Branche `claude/repub-main-photos-15dec`. Extension **5.664.0** (au-dessus de 5.656 = #2107 et 5.657 = #2100). Geste de Julien : installer la 5.664.0.

## La demande (mot pour mot)

1. Capture iPhone d'une photo enregistrée : « Regarde, c'est atroce quand ça modifie les photos, ça fait un gros blanc comme ça. »
   La photo était tournée de 1,5° dans son propre cadre : quatre triangles blancs dans les coins.
2. « Et pareil, j'ai sélectionné plusieurs annonces à republier, ça me propose que les photos pour celle-là, donc c'est un problème. »
3. Puis : « On doit vraiment avoir un super accompagnement quand on sélectionne plusieurs annonces pour republier […]. Et surtout,
   pour tout ce qui est recadrage et tout ça, je ne m'a même pas laissé le choix […]. Donc laisse-moi modifier avec mes filtres que
   je veux. Donc des rendus qui sont montrés, sans que ça soit abusé. »

## 1. Plus jamais de bord vide

Avant (`dessinerPhotoReglee`, src/republierReglages.js, et `photoReglee`, background.js) : fond blanc, rotation, zoom choisi (1 par
défaut). Une photo tournée ne couvrait plus son cadre.

Maintenant : `couvrirRotation(a, w, h)` = cos|a| + sin|a| × max(w/h, h/w), le facteur exact qui fait couvrir tout le cadre à
l'image tournée (le plus grand rectangle de rapport w/h inscrit), plus 1 px de marge contre le lissage du bord. Le zoom réel est
`max(zoom choisi, ce facteur)` (`zoomCouvrant`) : à 1,5° sur une photo 3:4, 1,035 (3,5 %). Le même facteur dans l'aperçu CSS
(`cssApercuPhoto`, cadre 4:5), la toile (« à la main », l'atelier) et l'extension (copie `couvrirRotation`, comparée par le banc).
Avec le cadre blanc de l'extension (SON choix, Vintex), l'intérieur du cadre est couvert de même (découpé au cadre).
Studio « Éditer la photo » (`PhotoEditor`) : le glisser est borné, la photo couvre toujours le cadre.

La marque à clé (filigrane du N°) est posée APRÈS le réglage, sur la photo finale : relue sur le JPEG 0,95 pour chaque format,
1,5° et 5° (banc ci-dessous).

## 2. Plusieurs articles : la file ne se perd plus, et se voit

Mesuré : la file (`repubMainFile`) existait, mais en mémoire seulement. iOS recharge l'onglet pendant l'enregistrement dans
Photos ou le passage sur Vinted ; la reprise (14 déc., src/reprise/) ne rouvrait que l'article en cours (`setRepubMainFile(null)`).
D'où « que les photos pour celle-là ».

- La file est notée avec l'article ouvert, par IDENTITÉS seules (`compte:id`, 2 à 50, champ `file` de `repub-main`, liste blanche) ;
  à la reprise, `fileDepuisIdentites` la rebâtit dans SON ordre (un article introuvable est sauté, jamais remplacé) et la remet.
  La file ACCOMPAGNE l'identité : l'étape notée de l'article revient avec ou sans elle.
- La feuille dit « Article 2/3 · N° 13 » et montre la file : un pas par article, par SON N°, l'état venu de SON suivi (republié ✓,
  photos enregistrées, à faire). Un toucher sur un pas ramène à cet article (retour possible). Au bout : « Article suivant · 3/3 »,
  et sur le dernier « 3 sur 3 republiés. ».
- Chaque article garde SA feuille (clé `compte:id`), SES photos, SA marque (identifiant tiré pour CET article) : aucune photo d'un
  article ne se mêle à un autre (banc : filigrane relu = identifiant de SON suivi, trois distincts).

## 3. Les retouches, montrées et choisies

`RETOUCHES_PHOTO` (src/republierReglages.js) : Aucune · Légère (1,5°, +2 % lumière, +3 % contraste) · Lumineuse (+5 %) · Nette
(+6 % contraste et couleurs) · Douce (−1°, couleurs −8 %). Bornes : rotation ≤ 1,5°, lumière ±5 %, contraste 1 à 1,08 (un contraste
sous 1 éclaircirait le noir), saturation 0,9–1,1, zoom 1. Rien que l'extension ne sache refaire (`reglagesPhotoSurs`).
`ChoixRetouche` (src/ecrans/Republier.jsx) : une rangée de 5 vignettes rendues sur SA photo par le VRAI dessin (canvas), la choisie
cochée ; les curseurs restent dessous, repliés (« Réglages fins »). Le choix est gardé (`vrm_republier_reglages`, synchronisé) : il
vaut pour les articles suivants de la série, modifiable sur chacun.

## 4. Suite du même jour (demandes de Julien relayées)

- **« Les N d'un coup » (le kit) pose le filigrane, sans exception** : chaque article reçoit SA marque (son suivi, sinon celle de
  l'annonce de départ, sinon une neuve, jamais une déjà donnée) ; ses photos sont marquées et RELUES ; le suivi porte la marque
  (`onMarque`). Pas de clé ⇒ rien n'est préparé, c'est dit. La même marque que le parcours article par article.
- **L'en-tête de l'article** : « Les 3 d'un coup » sort de la ligne du titre (il le coupait à 390 px) ; petite touche sous la file.
- **Visuel au langage v4** (« que ça ressemble à l'application ») : jetons `--n-v3-*` (fond, surface, bord, encre, gris, actif) ;
  les jetons `--n-*` d'avant sont ramenés à ceux-là DANS la feuille (en sombre : le noir du v4, plus d'ardoise #2E3339) ;
  l'article en rangée-carte (vignette 48, plaque du N°), cartes à contour fin rayon 14, UN plein d'encre rond 54 px, pied sur le
  fond (plus de bande blanche).
- **Moins d'étapes visibles** (`EtapesGuide`) : quatre traits fins, « Étape 2 sur 4 · Supprimer », les faites repliées en UNE
  ligne cochée, les suivantes discrètes ; chaque mot reste touchable.
- **Avant / après** (`ChoixRetouche`) : SA photo d'origine et la retouchée en grand, curseur à glisser ; toucher une vignette la
  choisit et la montre ici. Le même dessin que les photos préparées.
- **Tout préparer d'avance** (`PrepFond`, `PREP_FOND`) : les marques de la file sont tirées d'avance (`repubMarquesFile`) ; pendant
  l'article en cours, les DEUX suivants lisent leurs photos (coffre, fiche de la page — par SON id) et les préparent avec SA marque,
  relue ; le résultat attend dans le navigateur (12 au plus), rien n'est écrit (le registre des photos part quand l'article s'ouvre),
  aucune action Vinted. Ouvert, l'article reprend ses photos prêtes (`data-rgm-fond`).
- **Le compteur** (`src/republierCompteur.js`) : « 1 sur 3 republiés · environ 4 min » sous « Article 2/3 · N° 13 » ; republiés =
  PROUVÉS (état du suivi) ; le temps est MESURÉ de l'ouverture d'un article à « Article suivant » (une fois), moyenne × articles
  restants ; avant le premier passé, aucun temps. Gardé dans ce navigateur (`vrm_rgm_temps`), par la file d'identités.
- **Rouvrir exactement là où il était** : feuille, article, étape et file (déjà, `src/reprise/`) ; la retouche (réglage synchronisé) ;
  l'ordre et les photos retirées de CHAQUE article (`vrm_rgm_photos`, ce navigateur) ; le compteur (`vrm_rgm_temps`). Les photos
  se refont seules après un rechargement ; rien n'est rejoué côté Vinted, l'état se relit.

## Preuves

- `node scripts/bancs/repub-photos-bords.cjs` (Chromium) : B bords (7 angles × 4 formats, app ET extension, 0 pixel vide sur
  l'anneau de 2 px, coins pleins), B5 cadre, L pas éclaircie, Z « juste assez », M marque relue, A trois articles, P chaque
  retouche (modérée, bord plein, noir ≤ 2, filigrane relu). Rouge sur origin/main (`--src`), `--mutation=couvrir` rouge (68).
  Captures avant/après : `SHOTS/repub-photos-avant-apres-<format>.png`.
- `node scripts/audit-repub-main-file.cjs` : F1–F3 (la règle de la file exécutée), C1–C3 (câblage). Rouge sur origin/main
  (11 rouges) ; mutations `perdue`, `coeur`, `ordre`, `titre` rougissent.
- Banc `scripts/bancs/republier-main-file.cjs` (dist/, 390 tactile et 1512, clair et sombre) : 3 articles cochés ensemble ⇒
  « À la main » ; « Article i/3 · N° x », les retouches rendues, « Légère » gardée pour la série, SES 3 photos par article
  (filigrane relu par le vrai décodeur = SON identifiant), rechargement au milieu ⇒ « Article 2/3 » et la file reviennent.
- `audit-reprise-rechargement` : l'ancre de sa mutation `titre` suit la nouvelle liste blanche.
- Suite : `audit-repub-main-file` F4 (compteur : aucun temps avant le premier, mesuré une fois ; mutation `temps`), C4 (kit marqué ;
  mutation `kitsans`), C5 (touche sous la file ; mutation `entete`). Banc `republier-main-file` : F7 titre entier, F8 kit (3 marques
  distinctes, photos relues = SA marque, suivi, MÊME marque que le parcours), P1 étapes repliées, P2 avant/après + curseur, P3 article 2
  prêt d'avance (`data-rgm-fond`), P4 compteur (rien avant, mesuré après), R rechargé à CHAQUE étape de l'article 3 (article, étape,
  retouche, file, compteur, photo retirée), G ni orange, ni violet, ni ardoise.
- Rechargement à l'étape près (15 déc., fin) : deux trous trouvés par le banc R et bouchés dans `src/reprise/feuilles.js`.
  (1) « Créer » n'était qu'une SUPPOSITION (photos faites) et servait de plancher : « Photos »/« Supprimer » notées retombaient
  sur « Créer ». La feuille donne maintenant le plancher PROUVÉ à part (`etapeAReprendre(notee, initiale, valides, plancher)`,
  « Fini » seulement si la nouvelle annonce est lue). (2) L'article suivant de la file notait son étape AVANT que l'écran note
  l'article (effet de l'enfant avant celui du parent) : l'étape était jetée ; elle attend maintenant l'article
  (`etapesEnAttente`), et une feuille remontée dans le même chargement relit SON étape (la dernière notée, jamais celle d'une autre
  identité). `audit-reprise-rechargement` : F3/F4 nouveaux, mutations `plancher`, `remonte`, `attente` rouges.
- La file des N° tombait à 0 px de haut au téléphone (liste qui défile dans la colonne flexible du corps) : invisible, et
  « Les 3 d'un coup » passait dessus. `flex-shrink: 0` sur les blocs du corps ; F7 vérifie que chaque N° se voit et se touche.

- Revue « zéro défaut » (15 déc., soir) : un nombre une fois — la tête ne dit que « X sur N republiés » (plus « Article i/n · N° x »),
  le N° de l'article seulement sur sa plaque (sa pastille dans la file est un point d'encre, le récapitulatif des photos ne le
  réécrit plus), « Article suivant » sans rang ; l'étape une fois — la barre en segments touchables, « Étape i sur 4 » en petit,
  le NOM en grand (la consigne de la section passe à 17 px), plus de ligne des étapes restantes ; rythme 16–20 px entre carte,
  file et étapes, « Tous d'un coup » à droite de la file ; un filet et une ombre douce sous la tête dès qu'on défile (fond
  `local` du corps) ; le bouton du bas dit « Préparation… » sans recompter (l'avancement est dans le bloc) ; le compteur ne
  compte que les articles REPUBLIÉS — un article passé est dit à part (« 1 passé ») et ne donne aucun temps. Banc : F1 (N° une
  fois, aucun « Article i/3 »), F5, F9 (rythme), F10 (bouton neutre), F11 (filet), P1 (étape dite une fois), P4 (« 1 passé »,
  aucun temps) ; audit F4 (mutation `passe`), C2.

- Dernier tour : aucun vert sur l'étape Photos (anneau fini à l'encre, « Vérifiée » neutre) ; le nombre de photos dit une fois
  (« 3/3 photos » dans le bloc ; la ligne du bas dit « Filigrane vérifié » quand toutes le sont, le bouton « Enregistrer les
  photos ») ; Supprimer sans redite (« L'ancienne annonce, sur Vinted. », la phrase de section en texte, pas en titre). Banc V
  (rouge sur l'avant : anneau vert, 3 « Vérifiée » verts, « 3 photos prêtes · … 3/3 », « Enregistrer les 3 photos »).

## Fichiers

src/republierReglages.js · src/ecrans/Republier.jsx · src/ecrans/Comptabilite.jsx · src/reprise/feuilles.js ·
src/ecrans/PhotoEditor.jsx · src/republierCompteur.js · src/republier-feuille.css · src/i18n/langues/*/republierGuide.js · vinted-sync-extension/background.js
(5.664.0) · src/nouveautes.js · src/nouveautesLangues.js.

## Reste

- Les photos préparées en fond vivent en mémoire : un rechargement les perd (elles se refont seules à l'ouverture de l'article).

## 16 déc. — revue visuelle (deux défauts)

- La pastille de l'article EN COURS dit son « N° 12 » (pleine, encre) : la pastille vide se lisait « rien ». Le N° reste écrit une
  seule fois HORS de la file (la plaque) ; banc F1 : « SA pastille dit N° x » (rouge sur le code d'avant : `ici: ""`).
- « Tous d'un coup » sur la ligne des pastilles, à 390 px aussi (la file défile si elle ne tient pas) ; plus de ligne à part et
  ses ~80 px de vide. Pastille qui porte un bouton natif : pas de marge en plus (le bouton tient déjà 12 px, couche v3).
  Le segment d'étape (bouton natif, 44 px imposés par la v3 même à la souris) est recentré partout.
  Rythme mesuré sur ce qui se voit : carte → pastilles 18, pastilles → trait 18, trait → « Étape i sur n » 18 (390 et 1512).
  Banc F9 : même ligne + 12–24 px (rouge sur le code d'avant : 18 / 40 / 14, `memeLigne: false`).

## 16 déc. — « la photo est beaucoup plus claire à cause du filigrane », « gros bords blancs » (capture iPhone de Julien)

- **Bords blancs** : c'est le dessin de `main` (photo tournée dans son cadre, fond blanc). Ce lot le corrige dans les trois
  chemins qui tournent une photo : « à la main » (`dessinerPhotoReglee`, toile ET chemin Safari `appliquerCouleursPixels`),
  l'éditeur (`PhotoEditor`, glisser borné) et l'extension (`photoReglee`, envoi automatique). Rejoué sur sa photo, 3,5° :
  main 5 355 pixels blancs sur 10 428 au bord, ce lot 0 de plus que la photo elle-même (son mur clair).
- **Le filigrane n'éclaircit pas** : mesuré sur sa photo avec la vraie marque (`poserMarqueCle`) : écart de luminance
  moyenne −0,01 à +0,02 niveau, PSNR 42,4–42,7 dB, invisible à 100 % ; écart ×10 = un grain de moyenne nulle. Ce qui
  éclaircit une photo republiée, c'est le réglage « Luminosité » enregistré (`vrm_republier_reglages`, synchronisé : sa
  photo était aussi tournée de 3,5°, donc son réglage n'est pas neutre) — à vérifier chez lui (Republier → Retouches →
  « Aucune »).
- **PSNR ≥ 45 dB demandé** : incompatible aujourd'hui avec la lecture. Mesuré sur sa photo, 4 clés : amplitude 3,2 (42,5 dB)
  ⇒ WebP 800 lu 4/4 ; amplitude 2,4 (≈ 45 dB) ⇒ WebP 800 lu 2/4. Pas baissé (sa priorité : la reconnaissance) — à lui de
  trancher.
- Banc `repub-photos-bords.cjs`, contrôle **I** ajouté (la marque seule : écart < 0,5 niveau, PSNR ≥ 42 dB, dit) ;
  le banc est ROUGE sur origin/main (97 rouges : bords, zoom) et vert sur la branche.
- **« Retouches à Aucune » (sa décision du 16 déc.)** : sans choix posé, c'est déjà « Aucune » partout (app :
  `PHOTO_NEUTRE` via `reglagesAOuverture` ; extension : `RECREER_DEF`) — aucun code changé, un choix rangé n'est jamais
  réécrit. « Aucune » est la première vignette de la rangée « Retouche » (Annonces → ⋯ de l'article → Republier → « À la
  main » → étape Photos). Banc des bords, contrôle **N** : défaut neutre (app : sortie = original à 0 niveau ; extension :
  même lumière), « Aucune » en tête.

## 16 déc. — la rotation et le zoom sans flou (photo Adidas de Julien : « ça ne doit pas dégrader la qualité »)

Mesuré sur SA photo (1932×2576, lettrage « SPEZIAL » à 100 %, énergie du laplacien rapportée à l'original) : la toile du
navigateur tourne et agrandit en BILINÉAIRE (`imageSmoothingQuality` ne vaut que pour une réduction) — zoom 2 % : 0,45 ;
rotation 1° : 0,44 ; 3,5° : 0,39. Désormais, tournée ou zoomée, la photo est dessinée SANS géométrie (couleurs seulement), puis
la rotation et le zoom sont refaits en pixels par un filtre de Lanczos (a = 3) : `reechantillonnerNet` /
`geometriePhoto` (src/republierReglages.js), dans le Worker (`op: 'net'`, repli sur la page), et dans l'extension
(`photoReglee`, sans cadre ni miroir, par GARDES_APP ; JPEG 0,92 → 0,95 comme l'app). Résultat : 0,86 / 0,84 / 0,73 — le niveau
du Lanczos de PIL (0,86 pour 2 %), le plafond d'un rééchantillonnage sans accentuation ; sans géométrie (Aucune, lumière,
couleur) : 0,98 à 1,04. Un point lu hors de l'image prend le pixel du bord (aucun fond) : prouvé par un fond magenta, 0 pixel
touché. Les « pixels blancs du bord » mesurés sur B/C/D/F sont la manche crème de SA photo (l'original en a 18 ≥ 245 dans les
20 px du bord gauche), pas du fond.
Audits : `audit-republier-main` A4 (gestes app = extension, `net(...)`), A4d (netteté ≥ 1,4 × bilinéaire, aucun fond à 15°,
0,5°, −1°, zoom 1 %), mutations `regle_geometrie_floue`, `regle_coin_blanc`, `app_geometrie_toile` ; banc
`repub-photos-bords` sur le vrai chemin (mutation `couvrir` = la règle du zoom couvrant). Rendus : `scratchpad/julien/adidas/`.
