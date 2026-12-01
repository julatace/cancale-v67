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
