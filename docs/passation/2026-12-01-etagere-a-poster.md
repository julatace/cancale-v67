# 1er déc. 2026 — L'étagère « À poster » (branche `claude/etagere-a-poster`)

## La demande (Julien, condensée)
« Quand je prépare mes annonces de la semaine, je crée un dossier avec un numéro de paire […] Je peux les ranger dans
l'étagère même si je ne les ai pas encore publiées, donc il leur faut un statut qui les distingue, pour voir ce qui reste à
poster quand je regarde l'étagère. L'étagère doit être plus visuelle et plus belle. L'idée : pouvoir parfaitement ranger
absolument tout son stock. » Le dépôt de photos et les dossiers existaient déjà (29–30 nov., `2026-11-29-en-attente.md`) :
rien n'y est refait.

## PR 1 — l'étagère et le statut « À poster »
- **La règle** (`src/etagereStatut.js`, pure) : quatre statuts — « Vendu, à expédier » (vente PROUVÉE, l'emporte) ·
  « En ligne » (une annonce actuelle porte le N° PAR IDENTITÉ) · « À poster » (fiche préparée OUVERTE, origine `en-attente`
  ou `arrivee`, dont aucun N° n'est encore actuel) · rien. Tant que les annonces ne sont pas lues, rien n'est dit « à poster ».
- **Le passage seul** : la publication est reconnue par les identités existantes (référence « Réf. VRM-N » lue dans la
  description, SKU eBay `VRM-N`, lien collé, marque lue, ou SON « Oui » à une proposition — `src/enAttente.js`, numérotation
  de `src/ecrans/Comptabilite.jsx`). Le N° devient actuel ⇒ « En ligne ». La case est rangée sous le N° (`vrm_slots`) : même
  place, même N°, rien écrit (§5). Une photo seule n'est qu'une proposition ; jamais le titre.
- **Le Stock** (`src/ecrans/Stock.jsx`) : `classerRangees` reçoit `aPoster` (une fiche rangée n'est ni « plus en ligne » ni
  « pas su ») ; une fiche « À poster » sans case attend dans « À ranger » ; sa photo = la 1re de sa ligne studio
  (`src/enAttente/vignettes.js`, projection, partagée avec le dossier). Deux dossiers à la même photo restent DEUX articles
  (une dataURL n'est jamais une identité de fichier : `photoKeyStock`).
- **L'écran** (`src/stockV2/StockV2.jsx`, `stock-v2.css`) : en tête, quatre tuiles « Tout · En ligne · À poster · Vendu, à
  expédier » avec leur nombre (un toucher filtre l'étagère et la liste) ; la vue **Étagère** (par défaut, avant « Meubles » et
  « Paires ») : chaque meuble, étage par étage sur sa planche, chaque place = la photo et sa plaque N° métal ; « À poster » =
  pointillé + son mot ; « Vendu » = le mot à l'encre ; une place libre = un creux pâle ; le filtre ESTOMPE le reste (les places
  ne bougent pas). Toucher une place = les gestes d'hier (fiche, sortir une vendue, poser). Aucune couleur ajoutée.

## Preuves (PR 1)
- `node scripts/audit-etagere-a-poster.cjs` : 8 verts (rangé avant publication, Vinted par la référence ⇒ relié seul / en
  ligne / même case / même N°, Leboncoin photo seule ⇒ proposition puis « Oui », eBay SKU, vendue, 50 dossiers identiques ⇒ 0
  relié seul, nombres et filtre, pas de réunion par photo). `--mutation=ordre|attente|photo` : chacune rougit.
- `BANC_PORT=8971 node scripts/bancs/etagere-a-poster.cjs` : 40 verts (390 tactile / 1512, clair / sombre ; `SHOT=` pour
  les captures). Sur `main` d'avant, ses sélecteurs (`data-et-*`) n'existent pas : il rougit par construction (pas relancé
  sur un second build : machine partagée).
- `audit-identite` (§23 ajouté par la PR 2), `audit-traduction`, `audit-quoi-de-neuf`, `audit-icones`, `audit-marque-lue` ;
  `npm run build`.

### Dossier : toutes les photos (ajout du 1er déc., même PR)
Julien : « aucune limite de 12 photos ». La ligne `studio_photos_{N°}` garde ses 12 premières (ses lecteurs d'hier
inchangés, ligne bornée §4.4) ; la suite va dans `studio_photos_{N°}_s2`, `_s3`… (`ajouterPhotosDossier`, `lireStudioTout`,
src/studioPhoto.js). Plus de plafond dans `creerArticleEnAttente` ni dans « Préparer » ; « Enregistrer les photos » sort
TOUTES les photos. Preuve : `node scripts/audit-dossier-photos.cjs` (25 photos ⇒ 3 pages relues dans l'ordre, une autre paire
jamais mêlée, lecture ratée ⇒ rien écrit, aucun « 12 » dans le chemin ; `--mutation` ⇒ rouge).
Reste : le studio d'une paire (`StudioPhoto.jsx`) et le panneau de l'extension ne lisent que la 1re ligne (12) — pour publier
jusqu'au maximum d'un site (Vinted 20), l'extension doit lire les pages `_s2…` et laisser choisir lesquelles et leur ordre.
Déjà en place (vérifié, rien refait) : « Relier à un achat » sur le dossier (`RelierAchatFeuille`, par n° de transaction,
prix du reçu sur SON N° si aucun saisi — src/publier/avantPublier.js) ; préparer et ranger SANS prix ni site (aucun des deux
exigé : `creerArticleEnAttente`, `fichesAPoster` — audit-etagere-a-poster A1). Catégorie par site : demandée au dépôt par
l'agent de publication (Vestiaire), « à compléter » sur le brouillon eBay — pas de correspondance automatique ajoutée ici.
---

## PR 2 — la marque d'identification par vendeur (branche `claude/marque-cle`)

### Pourquoi (ce qui manquait à la marque du 29 nov.)
Julien (1er déc.) : aucun motif commun à tous les utilisateurs de VRM, aucun contenu qui se suit. La marque du 29 nov.
(`src/enAttente/filigrane.js`) avait une graine FIXE pour tout le monde (« VRM1 »), une tuile de même taille pour tout le
monde, et portait le N° lui-même (suivi, deviné d'un dossier à l'autre). Elle n'est plus POSÉE ; elle reste LUE (photos déjà
marquées, extension 5.469.0). `filigrane.js` n'est pas modifié (son bloc recopié dans l'extension reste identique, C1 vert).

### Ce qui change (`src/enAttente/filigraneCle.js`, JS pur sans import)
- **Clé du vendeur** (`vrm_cle_marque`, 32 octets du générateur cryptographique du navigateur, tirée une fois après la relecture
  du nuage, rangée dans SA ligne, synchronisée, jamais changée) : elle décide de la taille de case (3–5), de la tuile (14–19),
  des 41 motifs, du motif de synchronisation et de la somme de contrôle. Rien de commun à VRM dans le signal.
  ⚠️ Écart à la consigne « générée côté serveur » : tirée dans SON navigateur (aléa cryptographique), pas par une route
  serveur — même secret, même cloisonnement (sa ligne, RLS). Une route serveur demanderait une fonction `api/` (plafond 12).
- **Contenu** = identifiant opaque de 20 bits tiré au hasard par dossier (`marqueId` sur la fiche, jamais celui d'un autre de
  ses dossiers) ; somme de contrôle de 20 bits tirée de la clé. Code rangé par la lecture : « k<id> ».
- **Lecture** : deux orientations × cinq échelles (recadrage 0 à 10 %).
- **Reconnaissance** (`src/enAttente.js`) : `identiteEnAttente` et `liaisonsParMarque` relient « k<id> » au SEUL dossier de cet
  identifiant (marqué) ; deux annonces au même code ⇒ aucune ; un code inconnu ⇒ rien. Le dossier passe « reconnu » (retiré de
  « à publier ») et l'étagère le dit « En ligne » (PR 1). `src/enAttente/marquesLues.js` accepte le code « k… ».
- **Pose** : `creerArticleEnAttente` (src/App.jsx) tire `marqueId`, puis `marquerPhotosCle` (src/enAttente/photos.js) — même
  encodeur et même qualité que les photos non marquées. L'écran de capture n'est pas touché.

### Mesures (`node scripts/bancs/marque-cle.cjs`, Chromium réel, 8 photos INVENTÉES, 2 vendeurs inventés)
- Lecture **88/88 = 100 %** : JPEG 60/70/80/85 % × grand côté 800 et 1280, recadrage 5 % de chaque bord (seul, et suivi de
  1280 px JPEG 75 %), double passage 1280 → 800 (`marque-cle.resultat.json`).
- Faux positifs : **0** (photos sans marque ; photos du vendeur A lues avec la clé de B).
- Qualité : PSNR ≥ **46,3 dB**, SSIM ≥ **0,993** ; capture `docs/design/avant-apres/marque-cle-cote-a-cote.jpg` — sur un fond
  studio UNI et synthétique, un grain léger se devine de près (comme la marque du 29 nov., même amplitude) : à regarder sur
  une de SES photos.
- Deux vendeurs : corrélation des signaux **|r| ≤ 0,023** ; la moyenne des signaux de 16 vendeurs garde **0,061** de l'énergie
  d'un signal (indépendants : 0,0625) ⇒ aucune composante commune.
- Identifiants : 2 000 tirés, **0** suivant, corrélation rang ↔ valeur **0,007**.
- Fichiers : marqué et non marqué passés par le même encodeur ⇒ mêmes segments, mêmes tables de quantification, aucun octet
  « VRM », aucun EXIF ajouté.
- `--mutation=cle` (le signal ne dépend plus de la clé) et `--mutation=somme` (somme retirée) ⇒ rouges.
- `node scripts/audit-identite.cjs` §23 : 50 dossiers identiques × 50 annonces Vinted + 50 Leboncoin ⇒ chacune SON dossier ;
  code inconnu, nombre nu, code en double ⇒ rien ; sans identité ⇒ 50 « à poster », aucun N° touché.
- Pas mesuré : la vraie recompression des sites et le HEIC de l'iPhone (comme le 29 nov.).

### Ce que l'extension doit ajouter (`vinted-sync-extension/` pas touché)
1. Recopier `src/enAttente/filigraneCle.js` tel quel (sans `export`) dans un bloc `<filigrane-cle-regle>` du fond, avec un
   audit de recopie comme C1 d'`audit-marque-lue`.
2. Lire la clé : `lireMain` projeté `data->vrm_cle_marque->>cle` (64 hex), en plus de `vrm_fiches_neuves` (le déclencheur
   « une fiche marquée existe » reste).
3. Dans `marqueDeBlob` : d'abord `lireMarqueCle(rgba, w, h, cle)` ; lu ⇒ ranger `'k' + id` ; sinon l'ancienne
   `lireFiligraneImage` (photos marquées avant le 1er déc.) ⇒ le N°. Même budget de LECTURE, mêmes lignes `photo_marque_*`.
   La lecture à clé coûte jusqu'à 10 essais par image (≈ 0,5 s chacun) : une image par tour comme aujourd'hui.
4. Monter la version (CODE_VERSION, manifeste, `EXT_ATTENDUE`), capacité `marquecle` dans `EXT_CAPACITES`, zip régénéré.
Tant que ce n'est pas fait : les dossiers marqués à clé sont reconnus par la référence, le SKU, le lien, ou proposés par
l'empreinte (SON « Oui ») — pas encore par la marque.
