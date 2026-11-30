# 30 nov. 2026 — « Les blocs apparaissent bizarrement » (iPhone) : l'apparition fluide

Julien, sur son iPhone : « ça bug encore, c'est pas fluide, les blocs apparaissent bizarrement », puis deux vidéos (23 s et
15 s, PWA, sombre ; jamais copiées dans le dépôt). Le CLS était déjà bas (`ecran-immobile` : ≤ 9 blocs qui bougent, CLS
≤ 0,01) : restait l'APPARITION — ce qui surgit, se rejoue, change de forme. Branche `claude/apparition-fluide`.

## 0. L'outil : banc `scripts/bancs/apparition-fluide.cjs`

On FILME (vidéo de Playwright, extraite par ffmpeg à 20 images/s ; sans ffmpeg, la diffusion d'écran de Chromium
rééchantillonnée à 50 ms) et on compare les images successives (niveaux de gris, cases de 5 × 5 px). Aucun regard au DOM :
le juge est ce que l'œil voit. Base inventée (`_base-volume`) + photos inventées (dessins SVG servis comme un CDN, 250 à
700 ms la première fois, tout de suite ensuite — une route Playwright court-circuite le cache du navigateur) + une
extension ANCIENNE vue il y a une minute (la ligne « Extension ancienne » d'Aujourd'hui). 390 × 844 @3, tactile, sombre,
processeur ×4, réseau lent. Scénarios : à froid (premier passage, ni service worker ni copie), au chaud (copies d'écran),
changements d'onglet par la barre (1er passage, puis RETOURS sur des écrans déjà vus, dont Achats quitté défilé de
900 px), ouverture d'une fiche (Annonces, Ventes).

- A1 « apparitions » : après la première peinture utile, chaque suite d'images qui changent (> 0,6 % de l'image) séparée
  par une image immobile = une apparition (un fondu de 150 ms = une ; des blocs l'un après l'autre = autant) ;
- A2 « flashs » : le fond qui saute (luminance médiane ±10) ou un grand changement (> 20 %) qui revient en 200 ms ;
- planches (`PLANCHES=<dossier> PREFIXE=avant|apres`) : les images sans les répétitions, apparitions en jaune, flashs en rouge.

⚠️ WebKit ne s'installe pas dans ce conteneur (téléchargement refusé par le proxy) : mesures Chromium (`NAV=webkit`
prévu pour la CI qui l'a).

## 1. Ce qui apparaissait bizarrement (planches avant, vidéos de Julien)

1. **Photos qui surgissent, et SE REJOUENT à chaque retour** (Annonces, Ventes, carte d'Aujourd'hui) : chaque retour
   remontait des `<img>` neuves sans `data-vu` (src/fonduPhotos.js) — cachées le temps du redécodage d'une photo déjà
   chargée, puis refondues en 220 ms. Planche `onglet-retour-annonces` / `onglet-retour-ventes` : cases vides ~200 ms puis
   photos. La vignette repartait aussi de la petite taille avant de reprendre la grande (`PhotoVinted`).
2. **Copie → écran vrai** : la copie montrait les photos, l'écran vrai prenait la place avec des cases vides (images
   « paresseuses » jamais demandées dans l'hôte caché), puis elles resurgissaient.
3. **QR des codes de retrait** (Achats) : carré BLANC plein (fond du bouton) puis le QR se dessinait.
4. **Achats s'ouvrait défilé** (2 vidéos) : (a) la position rangée sur l'APPAREIL (des heures plus tôt) servait à tout
   retour par la barre ; (b) la restauration était tenue 2,5 à 8 s et s'appliquait quand le contenu arrivait — l'écran
   naissait en haut (« Je lis tes colis… ») puis SAUTAIT ; (c) le navigateur raccourcit la position de l'écran d'avant
   quand l'écran qui arrive est plus court : la remise à 0 ne se faisait pas (position d'un autre onglet).
5. **Aujourd'hui, la ligne « Extension ancienne … : installe la … »** se décidait après l'écran (sa lecture `ext_appareil_*`
   arrive tard, hors de l'attente de l'écran) et poussait tout de ~70 px. `ecran-immobile` ne l'attrapait pas : sa base
   n'a aucune extension.
6. **Aujourd'hui sans copie** (première ouverture du jour) : l'écran s'ouvrait au plafond (2,5 s) avec « Pas encore lu »,
   puis 7 apparitions en 2,5 s (À envoyer qui grandit, la pile de photos qui se dessine, le grand chiffre, la cloche « 63
   colis pressés » insérée en tête).
7. **Animations d'entrée** écrites écran par écran (tuiles qui montent 0,5 s, rangées en cascade de 45–60 ms, chiffres qui
   rebondissent, pile de photos) : blocs l'un après l'autre, et rejoués à chaque retour.
8. **Annonces, rangée de puces** : toucher « À confirmer » faisait naître « Sans N° 0 » devant elle (la puce touchée
   sautait sous le doigt).
9. **Ventes, case en pointillés puis pleine** : pendant la lecture des bordereaux, une vente sans ligne de lot était
   dessinée « sans bordereau » (pointillés, `.n-case:disabled`).
10. **« Ce matin » : « Retirer les colis 3 »** gagnait sa ligne « Ferme à 18:00 » après coup (la rangée grandissait).
11. **La date de la copie** (« Mis à jour il y a 8 h », roue) surgissait après coup, en fondu, sur l'en-tête.
12. **« Ouverture… »** : la pastille d'un morceau de feuille apparaissait sur la barre d'onglets sans aucun geste (Ventes au
    chaud, 0,65 s).
13. **Argent : petit titre dans la barre en plus du grand titre** pendant le changement d'onglet (l'état « réduit » de
    l'écran d'avant, relu seulement à la seconde et demie).

## 2. Les règles posées (générales, aucune règle métier ni chiffre changé)

- **Une photo déjà montrée dans la page ne se cache plus et ne se refond plus** (src/fonduPhotos.js) : adresses retenues
  en mémoire de page ; une `<img>` ajoutée dont l'adresse est connue reçoit `data-vu`, `decoding="sync"`, `loading="eager"`
  AVANT la peinture (observateur de mutations) ; les 240 dernières restent décodées (référence tenue). Une photo qui
  arrive vraiment pour la 1re fois : fondu de 150 ms (opacité seule, mouvement réduit respecté), et les photos chargées
  dans la même fenêtre de 220 ms se montrent ENSEMBLE. `PhotoVinted` retient la plus grande taille chargée (`MIEUX_CHARGEE`).
  QR : le fond blanc n'apparaît qu'avec le QR (case neutre avant), même mémoire.
- **Copie → écran vrai** (src/AttenteEcran.jsx `photosEnRoute`) : derrière une copie, les photos du premier écran de
  l'écran vrai sont demandées tout de suite et l'écran vrai attend qu'elles soient là (borné par `PLAFOND_PEINT_COPIE_MS`).
- **Sans copie, une lecture retient aussi l'écran** (`useLectureEcran`), bornée par `PLAFOND_LECTURE_MS` (2,5 s) ; pendant
  ce temps c'est le SQUELETTE de l'écran qui tient la place (le logo s'efface) — l'écran arrive d'un bloc, complet.
  (Remplace « sans copie : sans effet » du 29 nov. ; `audit-attente-copie` C' réécrit en conséquence.)
- **Les entrées calmes** (src/entreesCalmes.js) : toute animation d'ENTRÉE (CSS, finie) qui part toute seule dans
  `.vrm-main` devient un fondu de 150 ms, opacité seule, sans délai de cascade ; sur un écran déjà vu dans la page (retour
  par la barre, 1,5 s) elle est finie d'emblée ; mouvement réduit : finie. Intactes : infinies (roues, squelettes), sorties,
  réponses à un geste (700 ms), feuilles.
- **Un retour par la barre ne saute jamais** (`MemoireDefilement`, src/App.jsx) : la position rangée sur l'appareil ne vaut
  que pour la reprise ; un retour remet SA position de cette page seulement si l'écran peut la montrer dans les 3 premières
  images, sinon il reste en haut ; une position raccourcie par le navigateur est celle de l'écran d'avant ⇒ 0.
- **La place tenue** (src/placeTenue.jsx) : un bloc de tête décidé après l'écran garde sa hauteur de la dernière fois
  (pixels, cet appareil, cette largeur, `vrm_places_h`) pendant sa lecture. Appliqué à la ligne « Connexions » d'Aujourd'hui.
- Puces d'Annonces : une puce vide ne paraît que si c'est elle qui est choisie. Ventes : case « en attente » (pleine,
  sans pointillés) tant que les bordereaux se lisent (`caseDeRangee(…, enLecture)`). « Ce matin » : la rangée des retraits a
  toujours sa seconde ligne. La date de la copie est posée AVANT la 1re image (sans fondu). « Ouverture… » seulement après
  un geste (3 s). Le petit titre de la barre est relu avant la peinture quand `.vrm-main[data-ecran]` change.

## 2 bis. Décision de Julien (30 nov., « ok fais tout ») : les alertes d'Aujourd'hui en UNE ligne

Les cartes d'alerte de tête (annonces disparues, forme de Vinted, extension ancienne, vérification demandée, gestes automatiques
arrêtés, ordinateur éteint, site pas lu depuis N jours) sont REGROUPÉES : une ligne fixe en tête d'Aujourd'hui, toujours à la
même place et de la même hauteur, « N choses à régler › » (rien : « Tout va bien »), qui ouvre la feuille « À régler » avec
chaque alerte, son texte et son geste INCHANGÉS (src/aujourdhui/AlertesGroupees.jsx). Chaque composant est rendu dans un
conteneur commun hors de l'écran (portail) et compte quand il dessine quelque chose (« Ordinateur allumé » est une information
seule, `data-info-seule` : il est dans la feuille, il ne compte pas). La feuille (`FeuilleAlertes`) est montée par la coque HORS
des écrans gardés : Ma journée gardée est GELÉE quand on change d'onglet (src/ecransGardes.jsx) — une feuille montée dedans
restait ouverte, vide, par-dessus l'écran d'arrivée (« Voir » → « Tout va bien ? », banc tout-va-bien-sondes, CI). Elle se
referme quand Aujourd'hui n'est plus l'écran montré ; un geste qui mène ailleurs n'est pas défait par l'historique. Textes `alertesG.*` en 5 langues. Les bancs qui jugeaient ces cartes sur Aujourd'hui les
ouvrent d'abord (scripts/bancs/_alertes-journee.cjs) : alerte-moderation, moderation-carte, connexions-extension, a-distance,
discretion, tout-va-bien, revue-ux, aujourdhui-moins-texte, aujourdhui-portes-27nov (CI, 44 verts), tout-va-bien-sondes (CI ;
ses 12 rouges « Pourquoi ? / favoris » sont les mêmes sur origin/main). La ligne « Connexions » n'a donc plus besoin d'une place
réservée (le module `placeTenue` du début du lot est retiré).

## 3. Mesures (même banc, même machine, passes l'une après l'autre, `origin/main` 92125c7b0 construit par `git archive`)

| | avant (origin/main) | après |
|---|---|---|
| apparitions, 23 ouvertures (froid, chaud, onglets, fiches) | 52 | 33 |
| flashs (fond qui saute) | 2 (Aujourd'hui : la ligne « Extension ancienne » insérée ; Argent) | 0 |
| au chaud, somme des 6 ouvertures (seuil 18) | 24 | 10 |
| retours sur un onglet déjà vu, somme (seuil 3) | 6 (Annonces : 3, photos rejouées) | 3 |
| Aujourd'hui au chaud | 5 apparitions + 1 flash | 0 |
| mutation (mémoire des photos coupée + entrées calmes coupées) | | rouge : retours 7, retour Aujourd'hui 3 |

`ecran-immobile` (SEUIL_BOUGES=9, SEUIL_CLS=0,01) : 3 bouges sur 8 écrans (main : 9 sur 4 écrans), CLS max 0,005 ; ses
« squelettes revenus » (I3) sur journee, paires, colis, stock sont les mêmes sur origin/main (rouges avant ce lot).
Planches (390 px, sombre, données inventées) : `/tmp/claude-0/…/scratchpad/apparition/avant-*.png` et `apres-*.png`.
Les ouvertures à froid varient d'une passe à l'autre (la première peinture de l'avant arrive plus tard, sa fenêtre de 10 s en
compte moins) : le juge porte sur les sommes au chaud et aux retours, pas sur une ouverture seule.

## 4. Reste (lots suivants)

- La copie garde des valeurs d'une autre version de l'app ou d'une autre heure (« installe la 5.465.0 » puis « 5.467.0 »,
  « À envoyer 2 » puis 5, « Ordinateur éteint · 20:40 » puis 15:37) : c'est une copie datée ; ne plus montrer une copie
  prise par une AUTRE version de l'app serait la règle (touche `copieEcran.js` / l'index synchrone : à faire avec la
  branche structure).
- La copie d'avant le JavaScript (#vrm-apercu) n'a pas exactement la mise en page de la coque montée (titres de rangées
  sur 2 lignes) ; la pastille de Messages disparaît de la copie à la coque puis revient quand le compte est relu.
- Annonces à froid : la puce « Sans N° 84 » et les plaques N° arrivent avec les numéros (lus après la liste) — « pas su »
  dit comme « sans N° » le temps de la lecture ; la liste se rend en deux tranches (1 rangée puis 5).
- Ma journée au chaud attend encore ~5 s derrière le logo avant sa première vue (vitesse : branche vitesse-5b).
