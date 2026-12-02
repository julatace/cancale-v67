# 1er déc. 2026 — « Republier à la main », même sans extension (branche `claude/republier-main`, ext. 5.483.0 `repubmain`)

⚠️ **Base : `claude/marque-cle-extension` (#1600, qui contient #1581 et #1572).** La marque d'identification utilisée ici est
la marque À CLÉ de #1581 (`src/enAttente/filigraneCle.js`) — aucune deuxième règle. **À fusionner APRÈS #1572, #1581, #1600.**

## La demande (Julien, en substance)

« Je veux pouvoir republier à la main depuis mes annonces, même quand l'extension n'est pas connectée. Je supprime l'annonce
moi-même, ou VRM le fait la prochaine fois que j'ouvre et que l'extension est connectée. Ensuite ça modifie mes photos avec les
réglages prédéfinis (ceux de Republier), et ça envoie les photos dans la galerie pour que je publie moi-même sur Vinted. Je veux
aussi pouvoir republier d'un compte à l'autre. Ça doit être absolument parfait et irréprochable. » Puis : « le filigrane est
OBLIGATOIRE sur les photos préparées » ; « une application belle et pratique : simple, mais belle à la fois ».

## Ce qui existait déjà (mesuré dans le code)

La feuille « Republier à la main » (`RepublierALaMain`, src/ecrans/Republier.jsx) marchait déjà SANS extension : photos lues
dans les données de VRM (coffre `coffre_{uid}_{id}`, fiche de la page `vinted_item_details`, dressing — projections scalaires),
réglage photo de l'atelier (`src/republierReglages.js`, UNE règle : rotation, lumière, contraste, saturation, zoom), partage
`navigator.share({ files })` / téléchargement, « Copier » champ par champ dans l'ordre du formulaire Vinted, N° dans le texte
(`vrm_num_vinted`), suivi `vrm_repub_main` et lien nouvelle → ancienne par SON clic (reprise du N° : `repriseNumerosRecreation`).
Il manquait : le compte de destination, la suppression par VRM (tout de suite ou différée), l'ORDRE imposé, la marque, et une
identité automatique de la nouvelle annonce.

## Ce qui change

1. **Compte de destination** : « Republier sur » (liste native, 1 toucher), le même compte par défaut. Les candidats de SON clic
   et la reconnaissance par la marque sont cherchés sur ce compte (`compteDestination`).
2. **La préparation en direct** (`PreparationPhotos`) : chaque miniature passe par « Réglage » (avant / après en fondu),
   « Filigrane », « Vérification », puis « Vérifiée » ; anneau, « 3/6 photos », durée réelle ; à la fin « 6 photos prêtes ·
   filigrane vérifié sur 6/6 · N°127 ». La vérification est une VRAIE relecture : la marque est relue sur le JPEG produit
   (décodé de nouveau). Ratée ⇒ refaite une fois (JPEG 96 %) ; ratée encore ⇒ la photo est signalée (« Pas vérifiée »,
   « Retirer » / « Refaire les photos ») et **l'enregistrement reste bloqué**. Le travail lourd (pose et relecture) part dans
   un Web Worker (`src/republierMainTravail.js`, LA règle importée) ; « Annuler » jette tout (rien n'est enregistré à
   moitié). Animations opacity/transform seulement, coupées en mouvement réduit ; vibration courte au succès (Android).
3. **La marque est OBLIGATOIRE** pour republier : posée APRÈS le réglage (jamais tournée ni recadrée par lui) avec SA clé
   (`vrm_cle_marque`) et un identifiant opaque par republication (`marqueId`, 20 bits au hasard, jamais le N°), tiré dans un
   espace COMMUN aux dossiers « En attente » et aux republications (jamais deux fois le même). Pas de clé ⇒ aucune photo.
   **Ce n'est pas une modification « anti-doublon »** : la marque est NOTRE identité de l'article (comme un SKU), invisible
   (PSNR ≥ 46 dB, SSIM ≥ 0,995 au réglage par défaut ; de très près, un grain léger se devine sur un aplat blanc pur — capture `docs/design/avant-apres/republier-main-marque-{avant,apres}.jpg`), elle ne cache rien à Vinted et ne change rien d'autre.
4. **L'ORDRE (§3)** : à l'étape « Supprimer », tant que les photos ne sont pas ENREGISTRÉES chez lui (`photosAt`) ou qu'il n'a
   pas confirmé « J'ai déjà mes photos » (`photosOuiAt`, confirmation), le seul geste est « Enregistrer les photos d'abord ».
   La garde est relue AVANT tout dépôt (`peutSupprimer`), puis SA confirmation « sans retour », puis la commande.
5. **La suppression, toujours sur SON clic** :
   - extension connectée à CE compte (la porte `peutAgir`, geste `supprimer`, capacité `repubmain`) ⇒ « Supprimer sur
     Vinted », tout de suite (la file `cmd_dist_*`, suivie jusqu'à l'issue réelle) ;
   - sinon ⇒ « Supprimer à la prochaine ouverture » : la MÊME commande, déposée quand même (`deposerSuppressionDifferee`,
     src/agir/porte.js — SEUL ce geste contourne la porte), exécutée quand CE compte est ouvert dans un Chrome avec
     l'extension. **Durée de vie gardée à 24 h** (`ADIST_MS`) : allonger n'est pas sûr (une annonce peut avoir changé
     d'état ; aucune mesure ne dit ce que Vinted fait d'une suppression d'annonce réservée). Expirée ⇒ « Demande expirée
     (24 h) : rien n'est parti » et « Redemander la suppression » (son geste) ;
   - ou « Je l'ai supprimée moi-même ».
   L'état est relu : en attente · faite (prouvée par l'issue de la commande ou par une lecture COMPLÈTE du compte) · refusée
   (avec la raison) · expirée · « pas sûr » (incertain : jamais « faite »).
6. **Extension 5.483.0** : `supprimer` Vinted ajouté à la file (src/aDistance.js recopié) ; exécuté par le CŒUR du panneau
   (`supprimerVintedCoeur`, refactor de `supprimerVintedCarte` : dressing relu, vendue / fermée / brouillon refusées,
   10 par heure, `gardeStricte`, captcha, pause 403/429) au nom du compte OUVERT dans ce Chrome seulement — un autre
   compte ⇒ rien ne part, la commande attend (`vinted-autre`). L'horizon de lecture des marques (`horizonMarques`) s'ouvre
   aussi pour une republication marquée (14 jours après l'enregistrement des photos).
7. **L'identité de la nouvelle annonce** (`liensParMarque`, `suivisAvecMarques`) : la marque lue par l'extension (« k »+id
   dans `photo_marque_{uid}`) sur le compte de destination, UNE annonce ⇒ la nouvelle est reliée seule (« Reconnue par sa
   marque invisible »), le N° est repris par la règle existante (`repriseNumerosRecreation`, quand l'ancienne n'est plus en
   ligne) et la fiche passe « Republiée ». Deux annonces au même code, un identifiant donné deux fois, une annonce d'un autre
   compte, une lecture absente ⇒ rien ; « Ce n'est pas elle » (SON clic) gagne. Sans marque lue : la liste des candidates
   reste, SON clic relie (jamais par titre ni par ressemblance).

## Ce que VRM fait et ne fait pas, d'un compte à l'autre (la phrase pour Julien)

**VRM prépare les photos (ton réglage + ta marque d'identification invisible) et les textes, tu publies toi-même sur le
compte que tu choisis, et VRM reconnaît ensuite la nouvelle annonce par sa marque pour lui redonner son N° ; VRM ne change
rien pour cacher à Vinted que c'est la même paire ou le même vendeur, ne crée aucune empreinte ni adresse par compte, et ne
supprime jamais l'ancienne annonce sans ton toucher.**

## Signalé (non étendu)

- L'option « une lettre au hasard tout en bas » de la description (réglages de Republier, existante) sert à faire varier le
  texte d'une republication à l'autre : elle reste telle quelle dans la feuille (pas ajoutée, pas étendue). À trancher par
  Julien si elle doit rester.
- Le réglage photo de l'atelier (rotation ±15°, lumière, contraste, saturation, zoom) est de la présentation ; aucun réglage
  neuf n'est ajouté (`audit-republier-main` C7f).

## La marque survit-elle à Vinted ? — MESURÉ, franchement

**Forme servie, mesurée en base (lecture seule, projections) :** les photos de la page d'une annonce (`vinted_item_details`)
sont des `…/t/…/f800/….webp` (grand côté 800, WebP) ; le dressing ne garde que des vignettes signées `…/tc/…`.

Banc `scripts/bancs/republier-main-marque.cjs` (vrai Chromium, 30 images inventées = 15 photos × 2 identifiants, réglage de
Republier puis marque puis JPEG 92 % ; recompression « EXIF retiré » par construction) — **réglage de la marque par défaut
(amplitude 2,5, celui des dossiers)** :

| chaîne | lecture exacte |
|---|---|
| f800 WebP 80 / 70 % (forme servie) | **40 % / 40 %** |
| grand côté 800, JPEG 70 / 85 % | 63 % / 70 % |
| grand côté 1024, JPEG 70 / 85 % | 90 % / 93 % |
| grand côté 1600, JPEG 70 / 85 % | 93 % / 93 % |
| recadrage 2 % (1024, 75 %) / 5 % (800, 75 %) | 30 % / 70 % |
| double passage 1600 → 800 | 63 % |
| **total** | **67,9 % (224/330)** |
| **fausses lectures** (autre identifiant, ou photo sans marque lue) | **0** sur 360 marquées et 60 sans marque |
| invisibilité | PSNR ≥ 46,3 dB, SSIM ≥ 0,995 |

(Voir `docs/passation/2026-12-01-republier-main-marque.resultat.json` et `…-amp5.resultat.json` — images inventées, aucune donnée réelle.)

**Conclusion honnête : la marque à clé NE SE LIT PAS BIEN sur la forme que Vinted sert (f800 WebP : ~40 % par photo).**
Elle ne se trompe JAMAIS (0 fausse lecture : la sûreté tient), mais elle ne relie pas toujours : quand elle n'est pas lue,
la feuille garde les candidates et SON clic relie, comme avant. Le registre `vrm_photos_vrm` (empreinte de chaque image
produite par VRM, `src/republieTelephone.js`) continue de reprendre le N° quand la photo VRM est reconnue à son seuil sûr.

**Renforts proposés (non faits ici, à décider — ils touchent la règle de #1581) :**
1. **Redondance par annonce** : l'extension lit déjà jusqu'à 3 photos par annonce (`MARQUES_PAR_ANNONCE`), toutes marquées du
   même identifiant ; une seule lue suffit. Estimation (photos supposées indépendantes) : ~78 % par annonce au réglage actuel.
2. **Amplitude plus forte pour les republications** (option `amplitude` de `poserMarqueCle`, même règle) — MESURÉ sur les mêmes
   30 images, amplitude 5 : f800 WebP **73 % / 70 %** par photo (≈ 98 % estimé par annonce sur 3 photos), JPEG 800–1600
   **97 %**, recadrage 2 % / 5 % **77 % / 87 %**, total **88,8 % (293/330)**, **0 fausse lecture** ; mais PSNR 40,4 dB, SSIM
   0,984 (un grain peut se voir de près sur un fond uni : à regarder sur un vrai écran avant de choisir).
3. **La vraie correction** : une case plus grosse (forme tirée de la clé, `formeDe`) pour survivre au WebP 800 — à faire dans
   `filigraneCle.js` AVANT que des photos à clé ne soient publiées (#1581 pas encore fusionné : aucune photo réelle ne la porte),
   avec le banc ci-dessus comme preuve.
4. Lire la plus grande image servie si Vinted en donne une (forme pas mesurée en base : à mesurer sur une vraie annonce).

## Preuves

- `node scripts/audit-republier-main.cjs` : **60 verts** (A, B existants + section C neuve : ordre, état, identité 50
  paires identiques, vraie marque — deux images identiques jamais confondues, marque abîmée ⇒ « pas su » —, commande
  différée unique liée au compte, VRAI `background.js` par `_fond-vm.cjs`, branchement) ; `--prouve` **40/40** mutations
  (dont 18 neuves ; deux ancres d'avant, `serie_oublie_prix` et `modifier_partage`, périmées sur `main`, portées).
- §6.1 : voir « Rouge sur le code d'avant » ci-dessous.
- `audit-republier-guide` porté (la durée affichée n'est pas un hasard ; D2 accepte `marque` et « annulée ») : 28 verts,
  `--prouve` 28/28. `audit-a-distance` 73/73, `audit-coherence`, `audit-marque-lue` 20/20, `audit-marque-cle-lue` 20/20,
  `audit-republier-kit` 17, `audit-traduction` 45/0, `audit-quoi-de-neuf`, `audit-icones`, `audit-extension-zip`,
  `audit-actions-app` 33, `audit-identite`, `audit-fonctions-api`, `audit-style-vintex` verts ; `npm run build` vert.
- Banc de la marque (ci-dessus) et `--mutation` (somme de contrôle ignorée ⇒ fausses lectures : le banc sait rougir).
- Banc de rendu `scripts/bancs/republier-main-parcours.cjs` : voir « Bancs ».
- §6.1, l'audit copié dans l'arbre de base (`git archive` de `claude/marque-cle-extension`) : **8 rouges / 47** (C0, C5, C6,
  C7, C7b, C7c, C7d, C7e).

## Bancs

`node scripts/bancs/republier-main-parcours.cjs` (vraie app construite, AUCUNE extension, photos 600 × 750 inventées servies
par la route du serveur `/api/compte?mode=photo` — c'est ainsi que la page lit les photos Vinted sans extension) :
**64 contrôles verts, 0 rouge** à 390 tactile et 1512, clair et sombre. Captures regardées une à une ; celles du parcours à
390 (clair) sont rangées dans `docs/design/avant-apres/republier-main-390-clair-{1..10}-*.png` (+ 1512 clair et 390 sombre
de l'étape « photos prêtes ») ; la vidéo de la préparation à 390 est produite par le banc (`SHOTS/video/*.webm`, pas
versionnée).
- **Vu sur les captures et corrigé** : le geste plein de l'étape Supprimer débordait (« Supprimer à la prochaine ouve… »,
  « Enregistrer les photos d'abo… ») ⇒ « Supprimer plus tard » / « Enregistrer les photos » (5 langues) ; « Retour » et
  « Passer » se touchaient ⇒ un écart de 6 px.
- **Vu au banc (fixture) et noté** : deux annonces au MÊME fichier photo reçoivent le même N° par la règle des jumelles
  (`jumellesParPhoto`, existante) ; une vraie republication a de NOUVEAUX fichiers — la fixture le fait désormais.
- §6.1 : le banc copié dans l'arbre de base, construit : **11 rouges** (P1 compte ×2, P2 ×2, P3, P4, P5 ×4, P6) — sur le code d'avant, l'étape Supprimer n'avait que « Ouvrir l'annonce ».
- 1512 : « Republier à la main » s'ouvre par la case de la ligne puis l'action (le « ⋯ » de la ligne ne la propose pas).

- Passe complète `node scripts/lancer-audits.cjs` (après le vrai merge de `main`) : rouges restants **hérités de la base #1600**
  (`audit-actions-gardees` : 16 fonctions de la règle enfermée `FILIGRANE_CLE` non vues ; `audit-stock-etiquetage` S1/A1 —
  rouges aussi sur l'arbre de `claude/marque-cle-extension`, verts sur `main`) ; `audit-contre-offre-page` et
  `audit-photos-vinted` instables en parallèle, verts seuls ; `audit-facturx` « ◐ » comme sur `main`. Portés par ce lot :
  `audit-agir-si-connecte` (capacité du geste `supprimer`), `audit-annonces-actions` F2 (`repubMainEff`), `audit-bancs`
  (mesures rangées dans docs/passation), `audit-photos-vinted` (l'aperçu `blob:` de la préparation, avec sa raison),
  `audit-variables` (`globalThis.createImageBitmap`).

## ÉTAT À LA REPRISE

- Branche `claude/republier-main` poussée, PR ouverte, **PAS fusionnée** (le coordinateur montre d'abord les captures 390 à
  Julien). À fusionner après #1572, #1581, #1600.
- Pas vérifiable ici : un vrai iPhone (partage « Enregistrer 6 images », vibration absente sur iOS, Worker dans Safari), une
  vraie suppression différée sur un vrai compte, la lecture de la marque sur une vraie annonce Vinted (f800 WebP mesuré
  ci-dessus sur images inventées : faible).
- Geste de Julien : installer 5.483.0 ; décider du renfort de la marque (point 3 recommandé) et de la « lettre au hasard ».

## Suite du 1er déc. (décisions de Julien après validation du parcours)

### 1. La marque RENFORCÉE avant la mise en ligne (une seule règle : `src/enAttente/filigraneCle.js`, recopiée telle quelle dans l'extension)

- **Une case plus grosse a été ESSAYÉE et MESURÉE : elle lit MOINS bien** (moins de répétitions de la tuile à replier). Sur
  le petit jeu (6 annonces) : case 6–8 ⇒ 47 % toutes chaînes ; 8–10 ⇒ 21 % ; case 6–7 sur grille 9–11 ⇒ 33 % ; 5–6 sur
  10–12 ⇒ 61 % (contre 59 % pour la forme actuelle 3–5). Un seuil de synchronisation plus bas ne change rien (les bits sont
  faux, la somme de contrôle rejette). **La forme tirée de la clé ne change donc pas** — c'est dit dans la règle.
- **Amplitude 2,5 → 3,2** (`AMPLITUDE_CLE`, le même réglage pour les dossiers et les republications) : la plus forte qui
  tient la garde de Julien — **SSIM 0,9925 (≥ 0,99), PSNR 44,2 dB (≥ 44), PSNR sur les aplats 44,7 dB (≥ 44)**. (3,5 donnait
  PSNR 43,5 / aplats 43,9 : refusé.)
- **La redondance de lecture** (`accordMarques`, dans la règle ; extension 5.484.0 `marqueaccord`) : l'extension lit
  jusqu'à 3 photos d'une annonce, toutes marquées du même identifiant, et l'annonce n'est reconnue seule que si **deux
  lectures concordent**, ou **une lecture intègre et aucune contradiction** (ou, aucune ne lisant seule, la lecture
  combinée intègre — jamais utilisée sur le banc). **Deux identifiants différents ⇒ rien.** Rien n'est rangé avant la
  dernière photo lue de l'annonce (`vrmMarquesAccord`, 7 jours au plus).

**Chiffres exacts, avant → après** (images inventées, mêmes chaînes) :

| mesure | avant (2,5, photo seule) | après (3,2 + accord de 3 photos) |
|---|---|---|
| annonces reconnues seules, f800 WebP 80 % | ~78 % (estimé) / 40 % par photo | **100 % (30/30)** |
| annonces, f800 WebP 70 % | 40 % par photo | **96,7 % (29/30)** |
| annonces, toutes chaînes | 67,9 % par photo | **98,9 % (267/270)** |
| photo seule, toutes chaînes (360 marquées) | 67,9 % (224/330) | **77,0 % (254/330)** |
| photo seule, f800 WebP 80 % | 40 % | **53,3 %** |
| fausses lectures | 0 sur 360 + 60 | **0** sur 360 marquées + 60 sans marque, **0** sur 60 annonces sans marque, **0** sur 50 annonces IDENTIQUES (50/50 reconnues, f800 WebP et JPEG 800) |
| invisibilité | PSNR 46,3 / SSIM 0,995 | **PSNR 44,2 (aplats 44,7) / SSIM 0,9925** |

Le point faible restant : le recadrage de 2 % (93,3 % d'annonces, 57,8 % par photo). **Objectif de Julien atteint** (≥ 90 %
en f800 WebP ET toutes chaînes, 0 fausse lecture). Bancs : `scripts/bancs/republier-main-marque.cjs` (photo par photo,
360 + 60) et `scripts/bancs/republier-main-marque-annonces.cjs` (30 annonces × 3 photos, 20 sans marque, 50 identiques ;
`--mutation` : somme de contrôle ignorée ⇒ fausses lectures, le banc sait rougir). Mesures rangées dans
`docs/passation/2026-12-01-republier-main-{marque,annonces}.resultat.json`. Audits : `audit-marque-cle-lue` K8 (le VRAI
background.js : deux concordantes ⇒ code, une intègre ⇒ code, contradiction ⇒ rien, rien avant la dernière photo ; mutation
`accord-ignore` rougit), `audit-republier-main` C4c.

Coordination avec #1581 / #1600 : la règle n'existe qu'à UN endroit (`filigraneCle.js`, recopié par
`audit-marque-cle-lue --recopie`) ; ma branche contient #1600 et la dernière version de #1581. **Si #1581 fusionne sans
cette PR, ses photos de dossiers partent à l'amplitude 2,5** : fusionner #1619 juste après.

### 2. « Une lettre au hasard en bas de la description » RETIRÉE (sa décision)

Le réglage (`lettre`), la case de la feuille et de l'atelier de l'app, la case de l'atelier du panneau, la lettre tirée par
l'extension (`msg.lettre`, `lettreFin`, `tirerLettre`, `lettreVRM` écrit), ses textes dans les 5 langues (`rg.lettre`,
`rg.lettreIci`, `g6_lettre`) et la capacité `lettre` sont retirés. **Une description enregistrée n'est jamais réécrite** :
plus aucune lettre ajoutée, et une lettre d'avant n'est plus retirée non plus (mot pour mot). Une valeur `lettre` encore
rangée dans `vrm_republier_reglages` est ignorée ; les anciens coffres gardent leur `lettreVRM` (lu, jamais écrit).
Garde : `audit-republier-main` A3/A3b/A3c (mutations `lettre_revient_regle`, `lettre_revient_texte`, `lettre_revient_ext`) ;
audits portés : `audit-recreer`, `audit-repub-programmee`, `audit-extension-porte-app` ; bancs `republier`, `republier-main`.

### 3. 1 à 20 photos (Julien : « il peut y avoir plus de 6 photos »)

20 = le maximum de Vinted (déjà dans l'extension : « un dépôt prend 20 photos »). Préparation dans le Worker pour chacune,
marque posée sur TOUTES ; grille des miniatures qui s'adapte (`auto-fill`, ≥ 80 px, aucun débordement à 390) ; compteur
« 14/14 photos » ; partage iOS par lots de 10 (« Enregistrer les photos 1 à 10 », puis « 11 à 14 »), « enregistrées »
seulement quand toutes sont passées ; à l'ordinateur, un zip au-delà de 4 photos (`VRM-{N°}-photos.zip`) ; l'ordre est
gardé (couverture en 1re). Banc de parcours, section Q : 1, 6, 14, 20 photos.

- Vu au banc et noté (pas de ce lot) : après une première republication dans la MÊME visite, l'écran affichait la copie
  gardée des annonces, et « Republier à la main » sur une annonce apparue entre-temps disait « Coche au moins une
  annonce ». Un contexte neuf : tout marche. Cause probable : la copie de l'écran (`copieLignes`) sert la sélection avant
  la lecture fraîche.

### Version

Extension **5.484.0** (`marqueaccord` ; la 5.483.0 n'a jamais été servie) : CODE_VERSION, manifeste, EXT_ATTENDUE,
EXT_CAPACITES, audit-coherence, paquets refaits.

### Vérification locale complète (file de CI saturée : les runs de la PR restaient « queued » ou étaient annulés par le push suivant)

`node scripts/lancer-audits.cjs` sur la branche (après le vrai merge de `main`) : **944 audits, 940 verts**. Rouges examinés un à un :
`audit-actions-gardees` (hérité de #1600 : la règle enfermée `FILIGRANE_CLE` n'est pas une globale — l'audit ignore
désormais ce bloc, 13/13) ; `audit-a-distance` et `audit-vc-accepter-offre` instables sous charge (verts seuls : 73/73 et
32/32 ×4 quand la machine respire) ; `audit-facturx` « ◐ » comme sur `main`. Bancs : `republier-main-parcours` 91 verts
(4 vues + 1/6/14/20 photos), puis 31 verts (390 clair, singulier corrigé) ; bancs de la marque ci-dessus.

### ÉTAT À LA REPRISE (fin de soirée du 1er déc.)

- **RIEN n'est fusionné** (consigne de Julien : attendre que l'autre session dise avoir fini). PR prêtes, dans l'ordre :
  #1572 (`claude/etagere-a-poster`), #1581 (`claude/marque-cle`), #1600 (`claude/marque-cle-extension`), puis **#1619**
  (cette branche, qui les CONTIENT toutes les trois et `main` fusionnés, conflits réglés). #1572 et #1581 sont en conflit
  avec `main` aujourd'hui (« dirty ») ; #1600 n'a jamais eu de CI. Fusionner #1619 seule les fermerait toutes (leurs têtes
  sont dans la branche) : à décider par Julien quand l'autre session (`session_012bX…`) aura fini.
- Extension à installer une fois fusionnée : **5.484.0**.
