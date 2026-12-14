# 14 déc. 2026 — Filigrane « 0/4 » sur iPhone, et « Mes articles » (lot filigrane-dossiers)

Branche `claude/filigrane-dossiers-14dec` (base `claude/integration-14dec`).

## 1. « Filigrane 0/4 » alors que les photos étaient marquées
Photo de Julien : « Dossier N° 316 · 4 photos », « Filigrane 0/4 photos », « Sans marque : VRM ne les reconnaîtra pas seul ».

**Cause (mesurée)** : `save` d'App.jsx n'écrit le stockage qu'au bout de 500 ms (`_saveTimers[k] = setTimeout(executer, 500)`).
`creerArticleEnAttente` posait la fiche par `save`, marquait les photos, puis relisait la fiche par `load` (le stockage d'AVANT)
pour y écrire `marquees: true` — `if (t2[id])`. Quatre photos marquées en moins de 500 ms (un iPhone récent, Chromium et WebKit
du banc) ⇒ fiche « introuvable » ⇒ jamais `marquees` ⇒ la frise disait 0/4 et « Sans marque ». Les photos, elles, portaient
la marque (relue sur chaque image du dossier). Le registre (SHA-256, empreintes) était perdu de la même façon quand la création
allait vite. Ni Safari, ni HEIC, ni canvas : la chaîne de marquage a été exécutée telle quelle dans WebKit et se relit.
Les bancs d'avant remplaçaient `creerArticleEnAttente` par une copie : ils ne pouvaient pas le voir.

**Correction** : toutes les relectures de `creerArticleEnAttente` (et `modifierArticleEnAttente`) passent par `chargerPublie`
(la valeur en attente de `save`). La frise dit « Éteint dans Réglages » quand SON réglage « Marquer mes photos » est éteint
(avant : « 0/4 », un faux échec), « Pas posé sur ces photos » si le marquage a vraiment raté.

**Preuve** : `scripts/bancs/atelier-filigrane-reel.cjs` — le VRAI atelier, le VRAI `creerArticleEnAttente` tiré d'App.jsx, la
vraie marque à clé, un magasin qui écrit comme `save` (modèle vérifié sur App.jsx, contrôles M). Chromium ET WebKit. Sur l'arbre
d'avant (git archive) : 6 rouges, l'écran exact de Julien (0/4 + « Sans marque », images relues = l'identifiant de la fiche) ;
après : 17 verts.

**Les dossiers déjà touchés (dont le N° 316)** : « Mes articles » relit, une fois, les photos des dossiers qui ont un
`marqueId` sans `marquees` avec SA clé ; toutes relues avec SON identifiant ⇒ la fiche dit « marquées » (et redevient
reconnaissable), sinon rien n'est écrit (`marqueProuvee`).

## 2. « Mes articles » (le « + »)
Julien : « Je veux aussi un dossier où on peut voir les articles qu'on a publiés, parce qu'il y a juste photo. »
Le « + » → « Mes articles » : une rangée par dossier du studio (couverture, N°, titre, prix), une pastille par site (logo + état),
filtres Publiés / À publier / Tous ; toucher ⇒ SA publication. Règle pure `src/atelier/articles.js` ; écran
`src/atelier/Articles.jsx`. Identité seulement : N° des annonces (`vinted_annonce_numeros`) et ventes (`vinted_sale_overrides`),
`lienLbc.adId`, `lienVc.productId`, SKU / marque eBay (`etatsSitesFiche`). « Vendu » = une vente porte le N° ET il n'est plus
parmi les présents (`vinted_nums_physiques`) ; liste pas connue ⇒ « Vente reliée ». Lecture en cours / ratée ⇒ « Lecture… » /
« Pas su ». Aucune source nouvelle. `audit-articles-dossiers` (--prouve : 5 mutations rougissent), banc `atelier-articles`.

Geste de Julien : aucun (ouvrir « + » → « Mes articles » une fois répare le N° 316 s'il est prouvé).

## 3. « Reconnu par VRM » : la marque suit l'article d'un compte à l'autre (14 déc., suite)
Julien : « Il va pouvoir reconnaître, même si on publie sur un autre compte, qu'on a supprimé une annonce mais qu'on l'a
republiée sur un autre. Grâce au filigrane, ça va attribuer un numéro et tout reconnaître » ; « si on ne prévient pas
l'application […] elle doit dire "j'ai reconnu que tu as publié l'annonce sur un autre compte, voici le numéro" » ; « sous la
forme de pop-up, un peu comme la Dynamic Island ».

### La chaîne, maillon par maillon (vérifiée en l'EXÉCUTANT)
| maillon | où | état | preuve |
|---|---|---|---|
| 1. studio → marque posée, `marqueId` + `marquees` sur la fiche (synchronisée : `vrm_fiches_neuves`, `vrm_cle_marque` dans la liste SYNC d'App.jsx) | `src/App.jsx` `creerArticleEnAttente`, `src/enAttente/photos.js` | **corrigé** le 14 déc. (0/4 : la fiche relue avant son écriture différée) | banc `atelier-filigrane-reel` (Chromium + WebKit, rouge avant) |
| 2. extension lit la marque des photos du dressing (compte de l'onglet, budget de lecture, toutes les photos, accord) ⇒ `photo_marque_{uid}.payload.marques[id] = 'k…'` / `.sans` | `vinted-sync-extension/background.js` `marquesUnTour` (~11824), `cleMarqueVendeurLue` (~11590) | **OK** | `audit-marque-cle-lue` (23 verts), `audit-marque-lue` (20 verts) — le vrai background.js par `_fond-vm.cjs` |
| 3. l'app lit ces lignes et relie l'annonce au dossier par l'identifiant (jamais le titre) | `src/enAttente/marquesLues.js`, `src/enAttente.js` `identiteEnAttente` | **OK** (identité) mais **cassé** sur trois cas, corrigés : | `audit-reconnu-filigrane` (13 rouges sur l'arbre d'avant) |
| 3a. republiée sur B AVANT que la marque soit lue ⇒ N° NEUF donné tout de suite (la fiche « prise » par l'annonce de A n'était plus attendue, et le compte choisi à la création écartait B) | `attendLecture({ republiables })`, `src/reconnu/regle.js` `republiables` | corrigé : B attend (72 h au plus) | R3 |
| 3b. N° neuf déjà donné, marque lue ensuite ⇒ jamais repris | `<reprise-par-marque>` (Comptabilite.jsx), `reprenableParMarque` | corrigé : repris si automatique, pas écrit, sans vente, jamais à la main ; le neuf reste brûlé | R4 |
| 3c. deux annonces ACTIVES de la même marque ⇒ la seconde recevait un N° NEUF (le même article sous deux N°) | `decisionEnAttente` (`porte`), bloc des N° | corrigé : rien posé, conflit DIT | R5, R8 |
| 4. « republier à la main » | `src/republierMain.js` (`vrm_repub_main`, marque obligatoire, `liensParMarque`), Annonces → « Republier à la main » ; ext. `repubmain` 5.489 (`supprimerVintedCoeur`) | **OK** pour le parcours ACCOMPAGNÉ (il le lance depuis l'annonce : photos marquées, suppression sur SON clic, nouvelle reliée par la marque sur le compte de destination) | `audit-republier-main` (62 verts) |
| 4b. republiée SANS rien dire à l'app (sur un autre compte) | la numérotation + `src/reconnu/` | **construit** le 14 déc. : la marque suffit, l'île le dit | `audit-reconnu-filigrane`, banc `reconnu-ile` |

### Ce que VRM propose aujourd'hui
- **Republier à la main, accompagné** : Annonces → une annonce → « Republier à la main » (même compte ou un autre de SES comptes) :
  photos préparées avec les réglages de Republier et la marque OBLIGATOIRE, enregistrées chez lui, PUIS la suppression de
  l'ancienne sur SON clic (extension tout de suite, ou différée) ; la nouvelle annonce est reliée par la marque et garde le N°.
- **Sans rien dire** (nouveau) : il supprime et republie lui-même, sur n'importe quel compte ; l'extension lit les photos ;
  l'annonce reçoit le N° du dossier et l'île le dit.

### L'accompagnement
- L'île de l'app (`src/natif/Ile.jsx`, la seule — gagne `robot`) : repliée = le petit robot qui LIT puis sourit, « N° 231 reconnu »,
  « +2 » s'il y en a plusieurs (une île) ; un toucher la déplie : « Republiée sur Marc · N° 231 gardé · Lucie → Marc » (ou « Publiée
  sur… », « Publiée aussi sur… », « Même article en ligne deux fois »), gestes Compris / Pas le même article / Voir le dossier. Une fois
  par événement (`vrm_reconnu_historique`, synchronisé) ; app en arrière-plan ⇒ notification de l'appareil.
- « Pas le même article » (`vrm_reconnu_refus`, synchronisé) : au passage suivant l'annonce reçoit un N° NEUF à écrire ; le N° du
  dossier n'est donné à personne (§5).
- La première fois : trois étapes animées avec le robot (« Je marque tes photos » → « Je les reconnais partout » → « Ton N° te
  suit »), un toucher, jamais revue (`vrm_filigrane_explique`) ; revoir : Mes articles → « Pourquoi ? » → « Comment ça marche ? ».
- Mes articles : « Reconnu par VRM » (historique) et le parcours Vinted d'un dossier (« Marc · en ligne », « Lucie · remplacée »).
- Studio : la ligne « Filigrane » faite montre le robot qui tamponne.
- Le robot (dessin de l'extension, `scripts/recopier-robot-extension.cjs` rétabli) ne vit QUE là : `audit-robot-conseiller` le refuse
  toujours ailleurs (les conseils restent des notifications, décision du 12 déc.). Les textes disent « article », jamais « paire »
  (décision du 11 déc.).

### Ce qui manque dans l'extension
Rien pour ce lot : la lecture des marques Vinted (compte de l'onglet) est en place depuis 5.469 (`marquelue`) et 5.489 (`marquecle`, `marqueaccord`). Limite connue : une
annonce de B n'est lue que quand B est ouvert dans un onglet vinted.fr (« compte de l'onglet », §3) — d'ici là elle attend (72 h au
plus), puis reçoit un N° neuf que le filet reprend dès que la marque est lue (s'il n'est pas encore écrit sur le carton).

Preuves : `audit-reconnu-filigrane` (29 verts, 13 rouges sur l'arbre d'avant, 7/7 mutations), banc `reconnu-ile` (390 sombre/clair,
1512, mouvement réduit ; captures `/tmp/banc-reconnu-ile`), banc `atelier-articles` (R4).
Geste de Julien : aucun.

### Finitions de l'île (14 déc., retouche avant de la montrer)
Les gestes de l'île dépliée étaient des liens soulignés, « Voir le dossier » seul sur une ligne, un vide sous le dernier.
- `montrerIle` : une action peut porter `forme: 'plein' | 'touche'` ⇒ un vrai bouton (rayon plein, 44 px, aucun soulignement),
  grille de 2 colonnes alignée sur la colonne de gauche ; une touche seule et le plein prennent toute la largeur. UN plein par
  île (« Compris », sous la dernière ligne). Classes de l'île (`.n-ile-geste`), pas `.sb-touche`/`.sb-btn-plein` : leurs règles
  globales en !important (studio.css, ui.css) imposent rayon et couleurs du studio et cassent l'île claire/sombre.
- `data-n-ile-boutons` : marge 16 tout autour, l'en-tête et les lignes sur la même colonne (rond 40, texte à 56).
- Dépliée, la hauteur suit le contenu (ResizeObserver) ; l'île du robot épouse son texte (minimum 120 au lieu de 232 : un texte
  court laissait 51 px à droite contre 18 à gauche).
- Mouvement réduit : la règle du groupe déplié (plus précise) gardait le ressort ⇒ la hauteur dépassait ; corrigé (fondu).
Banc `reconnu-ile` I7 : aucun soulignement, ≥ 44 px, un plein, marge du bas = marge du haut ± 2, même colonne, pilule centrée
(glyphes du titre) ; 16 rouges sur le code d'avant, mutation « minimum 232 » ⇒ 4 rouges ; 84 verts après.
