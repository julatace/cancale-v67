# 22 déc. 2026 — L'annonce Vinted complète (branche `claude/annonce-complete-22dec`)

Julien : « description, titre, absolument tout […] doit correspondre parfaitement à une annonce Vinted » ; puis, dans la
même journée : l'accompagnement à la publication, publier à la main, les mots-clés (« pas pull : pull à col rond »), le pack
IA, « préparer sur le téléphone, elle attend, elle se publie dès que l'extension est connectée », « on dit clairement que
l'IA marche sur Chrome pour ordinateur », et « passe sur Chrome » proposé une fois à qui publie beaucoup.

Branche partie de `origin/main`, puis fusionnées dans l'ordre : `claude/publier-refonte-21dec`,
`claude/ia-categories-22dec`, `claude/publication-programmee-22dec` (version d'extension laissée à **5.760.0**, le train
la renumérote). **Aucune PR, rien fusionné sur main.** Aucune migration, aucune écriture en base.

## Ce qui est livré

| quoi | où |
|---|---|
| Titre au format Vinted (marque + modèle + type + taille + couleur, < 60, ni criard ni emoji ; trop long ⇒ « T42 », puis sans couleur, puis sans type) | `src/publier/annonceVinted.js` `titreVinted`, `problemesTitre` |
| Description courte et fidèle (état réel, défauts visibles, mesures, matière, envoi, aucune promesse) ; l'IA du navigateur la réécrit, gardée SEULEMENT si `problemesDescription` est vide | `descriptionVinted`, `problemesDescription`, `ecrireDescriptionIA` |
| Chaque valeur DANS le catalogue de Vinted (capté par l'extension, sinon les listes du dépôt) ; hors liste ⇒ retirée, jamais forcée ; SA saisie jamais réécrite | `catalogue`, `dansCatalogue`, `proposerAnnonce` ; colle : `src/publier/annonceLecture.js` |
| Marque : lue sur logo/étiquette/typographie (consigne de l'IA, `src/atelier/iaFiche.js`) ; peu sûre ⇒ « Marque à confirmer : X ? » + un toucher, jamais posée | `proposerAnnonce` (`marqueAConfirmer`), `FicheGuidee.jsx` `ChampsDetails` |
| Mots-clés : 5 à 10, en minuscules, SANS « # », séparés par des virgules, dernière ligne de la description ; faits seulement des champs, des détails VUS (liste fermée `DETAILS_VUS`, l'IA ne peut rien dire d'autre) et de synonymes du type ; jamais une autre marque, jamais la marque non validée | `motsCles`, `problemesMotsCles`, `texteAPublier` |
| « Ce qui marche » : `motsQuiMarchent(ventes, categorie)` — les mots des ventes les plus RAPIDES à catégorie égale (≥ 3 ventes avec, ≥ 3 sans) ; il ne fait que RANGER des mots vrais | `motsQuiMarchent`, `annonceLecture.js` `ventesPourMots` |
| Le prix reste le sien : au plus « Vu sur VRM : 60 à 80 € » (ses ventes du même modèle, 2 au moins), aucun bouton qui le pose ; le prix médian posé seul par la série est retiré | `fourchetteVue`, `FicheGuidee.jsx` `ChampsPrix`, `src/serie/analyse.js` |
| Photos : redressée (lignes fortes), recadrée sur l'article, format 4:5 (défaut) ou carré, lumière ; fond propre local au choix (existant) ; couverture choisie d'un toucher (série) ; original gardé ; avant/après (série) ; aussi SANS fond propre dans Nouvel article | `src/serie/cadrage.js`, `src/serie/traitement.js` `cadrer`, `FondPropre.jsx` (Format), `Serie.jsx`, `EnAttente.jsx` |
| Une seule descente de catégories : celle de `categoriePropose.js` (`descendreArbre`, 4 sites) ; `iaPublier.js` délègue | `src/publier/categoriePropose.js`, `src/publier/iaPublier.js` |
| « IA de Chrome » seulement sous « Pourquoi ? » ; sans l'API (détectée par `etatIA`, jamais par le nom du navigateur) : « L’IA marche sur Chrome pour ordinateur. » sous « Pourquoi ? » | `av.pourquoi` / `av.pourquoiSans`, `na.ia.absente` |
| « Tu publies beaucoup : passe sur Chrome » : sans IA ici, ≥ 5 articles créés en 7 jours, au plus 2 fois, 30 j entre deux, croix = jamais, jamais à qui a utilisé l'IA ailleurs ; mémoire `vrm_suggestion_chrome` (SYNC_KEYS) | `src/publier/suggestionChrome.js`, `SuggestionChrome.jsx` |
| « Publier à la main » + accompagnement pas à pas, dans l'ordre du formulaire de Vinted (photos → titre → description → catégorie → marque → taille → état → couleur → matière → prix → envoi), une phrase par étape, « Copier » (titre, description, mots-clés), « Copier tout », photos sorties dans l'ordre et MARQUÉES (`sortirPhotosMarquees`) ; visite guidée la 1re fois (`vrm_accompagnement`, SYNC_KEYS), ensuite la liste | `src/publier/publierMain.js`, `PublierMain.jsx` |
| Préparée sur le téléphone : « Dès que mon ordinateur est connecté » (défaut sans extension), « Programmer », « Publier à la main » — sur la file EXISTANTE `vrm_aussi_file` (jamais deux, compte choisi, refus passager « autre-compte ») ; état « En attente de l'extension / Programmée / En cours / Publiée, à confirmer / En ligne ✓ (après relecture du dressing) / Refusée : raison » ; notification « en ligne » existante (une par article) | `src/publier/finPublication.js`, `FinPublication.jsx` |

## Le lien d'une annonce publiée À LA MAIN
Par la MARQUE des photos (le filigrane = une identité, `src/enAttente/marquesLues.js`, lue par l'extension sur le dressing),
jamais par ressemblance. Photos sorties sans marque (réglage éteint) ⇒ rien n'est relié, et la feuille le dit (« Pourquoi ? »).

## Le pack IA (branche `claude/pack-ia-22dec`) — point d'entrée
`src/publier/annonceLecture.js` `chargerIaPack()` / `sourceIA()` : ordre **Chrome → pack actif → règles**. Le pack vit dans
`src/iaPack.js` (pas encore là : `import.meta.glob` rend `{}`, le build ne casse pas). Interface attendue :
`packActif(): Promise<boolean>` et `annonceParPack({ images, fiche, catalogue, consignes }) → { champs?, description?, motsCles?, photos? } | null`.
Tout ce qu'il rend passe par les MÊMES filtres (catalogue, description fidèle, mots-clés vrais, marque peu sûre jamais posée).

## Preuves
- `node scripts/audit-annonce-complete.cjs` (10 articles fictifs, sorties attendues) et `--prouve` (17 mutations, chacune rougit).
- `node scripts/audit-fin-publication.cjs` et `--prouve` (5 mutations).
- `node scripts/bancs/annonce-complete-photos.cjs` : 10 photos fictives dessinées dans Chromium, le vrai `traiterPhoto` ;
  `--mutation=sans-redresser|sans-recadrer|format-fixe` ; écrit la planche avant/après (`PLANCHE=`).
- Sur le code d'avant (`origin/main`) : les modules n'existent pas (`annonceVinted.js`, `publierMain.js`, `suggestionChrome.js`,
  `finPublication.js`), `traiterPhoto` ne rend ni angle ni format ⇒ rouges.
- Verts : audit-ia-publier (32), audit-categorie-proposee (38), audit-traduction, audit-quoi-de-neuf, audit-icones, audit-boutons.

## Reste à faire (dit franchement)
- `ventesPourMots` lit `publieAt|creeAt` et `venduAt` des fiches : la date de VENTE n'est pas encore posée sur la fiche ⇒
  aujourd'hui « ce qui marche » ne range rien (« pas su » = rien). Le propriétaire de la date de vente (écran Ventes) doit la
  publier sur la fiche, ou une lecture des ventes être branchée ici. Les statistiques agrégées de tous les vendeurs : pas faites.
- Notification UNIQUE en cas de blocage (captcha, extension trop ancienne) pour une tâche de la file : pas ajoutée ;
  l'état « Refusée : raison » est dit dans l'app.
- « Publier à la main » : seulement depuis la fin de « Nouvel article » (il faut un N° réservé pour marquer les photos) ;
  pas encore depuis « Publier en série » ni depuis la fiche d'un article de l'atelier.
- Nouvel article n'a pas de vue avant/après par glissement (la série l'a).
- Les anciens bancs qui touchaient `data-na-prix-prendre` (bouton « Prendre ce prix » retiré) sont à mettre à jour.
- Le style des descriptions de l'IA (exemples de SES annonces) n'est pas encore passé à `ecrireDescriptionIA`.
