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

## Suite du 22 déc. — l'annonce AUTONOME (revue, autonomie, prix, défauts, dictée, guide photo, langue)

**Une porte IA** — `src/publier/moteurIA.js`, bâtie sur l'interface stable de `claude/pack-ia-22dec` (`etatMoteurs`,
`choisirMoteur`, `apiAvecRepli`, `apiEnLigne`, `identiteArticle`). Chrome seulement PRÊT ; sinon l'IA en ligne si l'abonné a du
crédit (téléphone compris : plus aucune exclusion avant la porte) ; Chrome téléchargeable sans abonnement ⇒ `telecharger`
(proposé, SON geste) ; sinon les règles. Chrome qui casse ⇒ l'IA en ligne reprend. `iaToutRemplir`, `proposerCategorie`,
`ecrireDescriptionIA`, `remplirFiche` y passent tous ; `chargerIaPack` et les doublons (`choisirUn`, `libellesUniques`,
`lireJson`, `resumeArticle` local) sont retirés ; une question = un `clone()` (`choisirDansListe`, `measureInputUsage`) ; la
catégorie et la marque/attributs dans deux sessions (8 demandes au plus par génération en ligne). `AbortController` dans
`PropositionCategorie` (et un par site dans `FicheSites`). `fusionnerIA` garde `sur` quand la marque choisie = la marque lue.
App.jsx pose l'en-tête de session (`poserEntetesIA(enTeteSession)`). La phrase « L'IA marche sur Chrome pour ordinateur » :
jamais pour un abonné ; dite UNE fois aux autres (`phraseSansIA`, mémoire `vrm_suggestion_chrome.phraseDite`).

**Double lecture** — `src/publier/autonomie.js` (`planAnnonce`) : catégorie, marque, taille lues par l'IA ET par les règles
(`src/publier/lecturesRegles.js` : texte de l'étiquette lu SUR l'appareil par `TextDetector` quand il existe, ses habitudes, le
catalogue). Concordantes ⇒ sûr sans toucher ; divergentes ou une vide ⇒ UNE question (« Prends l'étiquette en photo », ou un choix
de 2–3 catégories), jamais une valeur. Nouvel article : la 1re fois, le pas à pas complet (`vrm_accompagnement`) ; ensuite l'étape
« Où » s'ouvre sur « Prêt à publier » (résumé + « Modifier ») ou sur LA question. Série : un doute n'est pas posé, la tuile porte
la question, UNE notification (`bilanSerie` ; notification système seulement si déjà permise et l'onglet caché).

**Prix de départ** (décision de Julien du 22 déc., remplace le refus du 11 oct.) — `src/publier/prixDepart.js`, RÈGLE pure sur SES
ventes (`ventesPourPrix` : `vrm_stats_ventes` joint à `vrm_fiches_neuves` PAR LE N°) : même marque, même type, taille ±1, état ±1,
modèle s'il en reste ≥ 3 ; médiane, vitesse (≤ 1 j : +5 %, > 30 j : −10 %), état ; arrondi Vinted (1/5/10 €) ; jamais sous l'achat
+ 10 % ; moins de 3 ⇒ « Pas assez de ventes comparables pour proposer un prix ». « proposé », « Pourquoi ? » = les ventes (photo,
prix). Un prix tapé n'est jamais réécrit ; en mode autonome il est posé et visible. Aucune recherche web (annulée par Julien).
Le prix d'un modèle n'entre jamais (`proposerAnnonce` ignore `prix`).

**Défauts** — `src/publier/defauts.js` : seulement un défaut NET (tache, trou, déchirure, semelle très usée, décoloration, accroc),
confiance ≥ 0,8, VU sur une photo précise (schéma `defautsVus` de `iaFiche`, le champ texte `defauts` n'est plus jamais posé) ;
carte « Défaut repéré : le garder ? » (vignette, zone entourée, Garder/Retirer) à l'étape Description et dans « Prêt à publier » ;
gardé + « Neuf » ⇒ dit. FILTRE DE SORTIE sur toute description d'IA (Chrome et en ligne) : chaque phrase qui parle de défaut,
usure, tache, « voir photos »… est retirée sauf gardée (mots en 5 langues).

**Dictée** — `src/publier/dictee.js` + `BoutonDictee` (`src/publier/AnnonceAutonome.jsx`) sur la reconnaissance du navigateur
(`src/dicteeNavigateur.js`) : ce qu'il dit = champ sûr ; marque dite contre une étiquette lue nettement ⇒ question ; défaut dit
gardé d'office ; pas de reconnaissance ⇒ pas de bouton, une ligne « Pourquoi ? ».

**Guide photo** — `src/publier/guidePhoto.js` : après chaque photo, au plus une phrase (floue, sombre, coupée, étiquette
manquante seulement si lue « non », dos/semelle quand la vue est connue), mesures locales sur 128 px, jamais bloquant.

**Langue** — `src/publier/langueAnnonce.js` : tout ce qu'il voit par `tr()` ; l'annonce dans SA langue VRM par défaut ; réglage
éteint `vrm_annonce_langue_site` (étape « Où ») ⇒ la langue du site Vinted du compte (lu dans `vrm_vinted_domaine`, que rien
n'écrit encore : sans site connu, sa langue).

**Contrôles** — `scripts/audit-annonce-autonome.cjs` : 50 verts, 20 mutations rouges (`--prouve`), ne se construit pas sur
`origin/main`. Audits existants mis à jour : `audit-categorie-proposee` (D2 = la porte unique).

**Reste ouvert** : la description PAR RÈGLES reste en français (l'IA écrit dans la langue demandée) ; le domaine Vinted du compte
n'est pas encore relevé ; aucun Chrome image AI pour le guide photo (mesures locales seules) ; vues dos/semelle non détectées
(le guide ne les réclame donc pas) ; banc de rendu de la carte défauts à faire tourner en CI.

## Suite du 22 déc. (soir) — UNE requête IA en ligne par annonce (coût, demande de Julien)

Reprise d'un agent arrêté : ses 11 fichiers non commités ont été relus et repris tels quels, puis complétés.

- **Une requête** — `src/publier/annonceEnLigne.js` (`annonceEnLigneIci`) appelle `genererAnnonce` (`src/iaEnLigne.js`) : TOUTE
  l'annonce en JSON strict (titre, description, mots-clés, catégorie, marque, taille, état, couleurs, matière, `defautsVus` avec
  leur photo). Au plus `PHOTOS_EN_LIGNE` = 4 photos de 768 px (couverture, suivantes, et la DERNIÈRE, souvent l'étiquette). Consigne
  du serveur raccourcie (`IA_CONSIGNES.annonce`). Plus de hashtags en double ni de retouches demandées au modèle. Nouvel article
  (`EnAttente.jsx`) et la série (`src/serie/analyse.js`) passent par là quand le moteur est `en-ligne` ; l'IA de Chrome garde son
  fonctionnement (gratuit, plusieurs questions). Les règles vérifient ensuite tout (catalogue, défaut inventé, double lecture,
  prix depuis SES ventes — jamais du modèle).
- **La 2e requête, et elle seule** — `completer()` rendu par `genererAnnonce` : seulement si un champ obligatoire (catégorie,
  marque, taille, état) est resté vide, seulement sur SON toucher (« Compléter avec l'IA », `CompleterIA` dans
  `src/publier/AnnonceAutonome.jsx`, montré dans « Prêt à publier » et à l'étape des détails), une fois, sur la MÊME génération
  (aucun crédit de plus), seulement les champs encore vides ; une valeur n'est posée que dans un champ VIDE, marquée « à vérifier ».
- **Serveur** — `IA_DEMANDES_PAR_GENERATION` = `{ annonce: 2, categorie: 6, reponse: 4 }` (`api/_lib/plan-regle.js`) ; le plafond
  se lit par consigne (`api/_lib/ia-en-ligne.js`) : la descente de catégorie d'un AUTRE site (`PropositionCategorie`, cran par
  cran) garde 6 crans, sinon elle s'arrêtait au 2e.
- **Mesure** — `node scripts/mesure-ia-annonce.cjs` (vrais modules, faux modèle qui invente des défauts, 20 articles INVENTÉS,
  jetons estimés texte/4 + 258 par image 768 px, prix officiels Gemini 2.5) :

  | | requêtes/annonce | jetons entrée | jetons sortie | Gemini 2.5 Flash | Flash-Lite | champs justes | défauts inventés qui passent | vrais défauts proposés |
  |---|---|---|---|---|---|---|---|---|
  | avant | 8,0 | 3 929 | 167 | 0,160 c$ | 0,046 c$ | 100/100 | 0/20 | 1/5 |
  | après | 1,0 | 1 640 | 112 | 0,077 c$ | 0,021 c$ | 100/100 | 0/20 | 5/5 |

  Coût divisé par ~2, requêtes par 8. Ce n'est PAS la qualité du vrai Gemini : la preuve que la requête unique ne perd rien
  côté VRM (les vrais défauts passent mieux : le défaut voit ses 4 photos au lieu de la seule couverture).
- **Contrôles** — `audit-annonce-autonome` 57 verts, `--prouve` : chaque mutation rougit (dont `en-ligne-photos`,
  `en-ligne-plafond`, `en-ligne-completer-seul`) ; `audit-ia-en-ligne` 76 verts, 32/32 mutations rouges (dont « la catégorie
  bridée à 2 crans ») ; audit-ia-sans-cle, audit-categorie-proposee, audit-ia-publier, audit-annonce-complete, audit-traduction,
  audit-quoi-de-neuf, audit-icones, audit-boutons verts.
- **Rappel des offres** : l'offre Extension à 10 € n'a aucune IA en ligne (0 crédit, `plan-regle.js`) ; l'IA de Chrome passe
  d'abord à l'ordinateur.
- **Reste** : le banc de rendu de `CompleterIA` n'est pas écrit (la carte n'apparaît qu'après une vraie réponse en ligne).

## Suite du 22 déc. (18 h) — prix proposé et « Publier tout seul » (décision écrite de Julien)

Julien, écrit : « je veux que l'IA donne un prix cohérent pour poster un article… toute la publication peut être 100 % autonome ».
Remplace le refus du 11 oct. « prix conseillé à la mise en ligne » (CLAUDE.md §3, ligne « Prix proposé, publier seul »).

- **Le prix** (`src/publier/prixDepart.js`, pur), dans cet ordre : 1) SES ventes comparables — même modèle sûr (`modeleSur`), sinon
  même marque lue, au moins 5 ventes DATÉES (la règle de `baisseConseillee` / `statsVentes`) ⇒ médiane, arrondi Vinted ; 2) sinon
  achat relié × SA marge cible (nouveau réglage, 1,5 par défaut, 1,1 à 4 — Réglages → Mise en ligne) ; 3) sinon l'estimation de l'IA
  (`prixEstime` du schéma en ligne, 0 = pas sûr) marquée « à vérifier », `autonome: false`. Toujours ≥ plancher (prix mini, sinon
  achat + 10 %). Aucune recherche web ni chez les autres vendeurs. `ventesPourPrix` porte maintenant la date (`ts`).
- **« Publier tout seul »** (`src/publier/publierSeul.js`, pur) : réglage PAR COMPTE (`vrm_publier_reglages.seul`), éteint, porte de
  plan unique `publierSeulDansOffre` (Tout VRM 20 € et Illimité 25 € ; 10 €, gratuit, ancien 15 €, pas su ⇒ jamais). Décision après
  l'analyse de « Nouvel article » : tout rempli (`manquesDepot`), aucun doute, prix de la règle 1 ou 2 ⇒ VRM lance « Créer » (au
  rendu suivant, état frais) puis met la tâche dans la file EXISTANTE `vrm_aussi_file` (FinPublication `auto`, jamais deux) ; sinon
  brouillon avec UN champ dit (« Brouillon gardé · il reste : la taille »). L'extension publie dans ses plafonds (rien de neuf chez
  elle). « Annuler » retire la tâche tant qu'elle n'est pas partie ; « Modifier » rouvre la fiche. Journal `vrm_publier_seul_journal`
  (60 entrées) : d'où vient chaque champ (lu, saisi, règles, ventes, marge) — jamais le moteur d'IA.
- **Contrôles** : `audit-publier-seul` (11 contrôles, `--prouve` 10/10 : allumé par défaut ×2, publier à 10 €, champ manquant,
  estimation seule, sous le plancher, plancher sans prix mini, doute tranché, moteur dans le journal, « Créer » sans décision) ;
  `audit-annonce-autonome` section C refaite (66 verts, mutations prix rouges, dont l'ordre et les ventes non datées) ;
  `audit-conseil-mesure` H6 et `audit-calculette-emballages` K11 vérifient la nouvelle règle au lieu du refus. Banc
  `scripts/bancs/publier-seul.cjs` (390 et 1512 px, clair et sombre, page `outils/en-attente/publier-seul.jsx`).
- **Pas fait** : l'IA de Chrome ne donne pas encore d'estimation (seule l'IA en ligne en rend une) ; la règle 2 sert peu dans
  « Nouvel article » (l'achat se relie après la création).
