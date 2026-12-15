# 15 déc. 2026 — Préparer à l'avance, le robot demande, on publie (`publier-prepare-robot`, ext. 5.656.0)

Julien : « On doit pouvoir mettre en ligne un article qu'on a juste pris en photo et que VRM m'a attribué un numéro.
On doit pouvoir sélectionner la catégorie, le prix, absolument tout dans l'extension et dans VRM […] préparer ça à
l'avance. Dès qu'on allume l'extension, le robot demande pour publier et on publie. » + « tout doit être bien et
parfaitement accompagné ».

## Le chemin, de bout en bout
1. **Photo → N°** (inchangé : studio, `vrm_fiches_neuves`, N° jamais réattribué).
2. **La fiche**, dans VRM (Annonces → En attente → la fiche, l'atelier Publier) OU dans l'extension (panneau → « À publier »,
   `vrm-publier.js`, lien `?vrm=panneau&page=publier&ids=X&champ=Y`) : titre, catégorie (l'ARBRE servi par Vinted,
   `vinted_catalogue`, recherche), prix, prix mini, marque, taille, état, couleurs, matière, colis, description. **Une
   seule vérité** : le panneau écrit `vrm_fiches_modifs` (comparer-et-échanger sur `rev`, jamais `main`) ; la fiche VUE
   (`prFicheEffective`, `src/publier/pretRobot.js`) est la même dans l'app, le panneau et la tâche qui part.
3. **« Fiche prête à 100 % »** (`prEtat`, une règle pure, la même partout ; `manquesDepot` de `src/depot/regles.js`) :
   « Prête » ou « Il manque : le prix » — le PREMIER champ dans l'ordre où il remplit (photos, catégorie, prix, taille,
   état, marque, titre, description, couleurs, colis) ; les autres sous « Pourquoi ». Taille exigée seulement pour une
   catégorie qui en a (`tailleDemandee` : sacs, accessoires… non). Toucher « Il manque » ouvre la fiche SUR ce champ
   (VRM : `ouvrirSurChamp`, `data-atv-vise` ; panneau : `focusChamp`, l'arbre s'ouvre pour la catégorie). Gras + ardoise,
   ni orange ni rouge.
4. **Garder pour plus tard** (`attendre: true`) : la tâche attend le robot. Exception : « Publier » touché l'extension
   allumée part tout de suite (son geste vaut accord).
5. **Le robot** (`vrm-capte.js`, à l'ouverture d'une page Vinted/Leboncoin/Vestiaire, compte DE L'ONGLET seulement) :
   « 2 articles prêts à publier. Je les publie ? » [Publier] [Plus tard] [Voir]. Il ne propose QUE les fiches « Prête » ;
   les autres : « 1 autre attend un champ. » + [Compléter] (ouvre le panneau sur ce champ). « Plus tard » ⇒ pas reposée
   avant la prochaine ouverture du navigateur.
6. **La série** : un par un, 1 à 3 min au hasard, jamais deux fois le même délai, une pause de 8 à 15 min après 3 à 5
   articles (`prProchainDelai`) ; « 1/2 en ligne · prochain dans 2 min » + [Pause] [Arrêter]. Arrêter ⇒ ce qui n'est pas
   parti revient à SON accord (`prArreter`, rien d'annulé, l'article en cours finit). Bilan « Fini : 2 sur 2 en ligne. »
7. **« En ligne » se VOIT** : seulement sur l'identifiant rendu par le site (`faApres`).
8. **iPhone** : « N° 12 en ligne sur Vinted » (`api/_lib/enligne-notif.js`, action `enligne` de `api/push.js`, pas de
   13e fonction) — le serveur RELIT la tâche (faite, pas « déjà »), refait le lien depuis l'identifiant, une fois par
   article et par site (mémo `vrm_enligne_dit` écrit AVANT l'envoi ; mémo illisible ⇒ rien), réglage pour l'éteindre
   (Réglages → Notifications, `enligne`).

## Réglages → Mise en ligne (`vrm_publier_reglages`, synchronisé)
- **Brouillon d'abord** (éteint par défaut, Vinted seul) : la tâche finit « N° 12 en brouillon · Relis-le sur Vinted » +
  « Mettre en ligne » (un toucher, dans VRM ou le robot / le panneau). VRM pose `enLigne` ; l'extension (`faEnLigneTick`,
  compte de l'onglet, comparer-et-échanger `enLignePris`, `avecActionPlein` + `publierBrouillon`) le met en ligne, une
  fois. Sans ce toucher, un brouillon ne part JAMAIS.
- **Sites par défaut** (par compte) : pré-cochés dans « Où vendre » ; un compte restreint, suspendu ou absent n'est jamais
  coché d'office — il est DIT (`sitesParDefaut`, `atvp.ecarte`).
- **Description type** : `{marque} {modèle} {taille} {état} {N°}` remplis SANS IA, posée à la création d'une fiche vide,
  suivie tant qu'il n'y touche pas, jamais réécrite après ; un seul N° ; une case vide reste écrite (`{taille}`) et bloque
  « Prête » (« Il manque : la description »). Globale (pas par compte : la fiche n'a pas encore de compte à sa création).

## Refusé (décision du coordinateur pour Julien) — rien d'implémenté
Copier une fiche, aperçu, heure de publication, remplir à la voix, photos « soignées » seules, pointure en cm.

## Garde-fous jamais retirés
Compte de l'onglet (`garde`), 50 actions/h et SA cadence, une requête à la fois, pause 429/403, arrêt au captcha,
`peutAgir` côté app ; N° jamais réattribué ; identité jamais par titre ; prix d'achat jamais deviné ; aucune clé IA.

## Preuves
- `node scripts/audit-publier-pret.cjs` : 57 verts, 17/17 mutations (11 sur le vrai fond, 7 sur les règles pures copiées) ;
  rouge sur origin/main (les fichiers n'existent pas, mutations introuvables).
- `scripts/bancs/publier-pret.cjs` : 390 tactile et 1512, clair et sombre (robot : question, série, pause/arrêter, bilan,
  « Plus tard » ; panneau : liste « Prête / Il manque », fiche, arbre, enregistré, plus tard).
- `audit-file-aussi` (bloc `<file-aussi-regle>` identique app/extension, état `brouillon`).

## Doutes laissés
- La question du robot passe outre le « muet » du robot (elle demande SON accord ; sinon rien ne partirait jamais).
- Une extension plus ancienne traite une tâche `attendre` comme une tâche ordinaire.
- `prEtat` applique la règle Vinted (`manquesDepot`) à Leboncoin et Vestiaire aussi.
- ~~La liste des catégories sans taille est une heuristique de mots (`RE_SANS_TAILLE`).~~ Retirée le 15 déc. (suite) : la taille se juge sur la GRILLE servie par Vinted (section ci-dessous).
- Les cases de la description type s'écrivent aussi dans SA langue (en {brand} {model} {size} {condition} {No.}, es, it, de — `PR_CASES`) ; une case VIDE reste écrite en français (« {taille} ») pour que la règle du dépôt la voie : dit dans « Pourquoi ? ».
- La notification part dans la famille « rappels ». Les raisons d'arrêt du robot : traduites pour les raisons connues (`raisonDite`, vrm-capte.js), sinon une phrase courte traduite — jamais du français dans une autre langue.

## Revue du coordinateur (15 déc., avant fusion)
Photo absente ou 404 ⇒ emplacement neutre (fond + silhouette), jamais l'icône cassée (robot et panneau, banc avec une photo 404) ; « Choisir » au lieu de « Aucune » ; Réglages → Mise en ligne sans carte dans la carte, sous-titre court, un seul titre pour la description.

## La liste qui se déroule, et l'ordinateur seulement (15 déc., suite)
Julien : « imagine, je vais publier que 1. Je dois avoir la liste qui déroule, comme ça je dis lequel je veux publier ou
pas. Et ça doit être que sur ordi parce que l'extension sur iPhone ne permet pas de publier. »
- **La liste** (`vrm-capte.js`, `demanderPublier`) : « Voir » (ou la pile) déroule SUR PLACE chaque article prêt — vignette
  (demandée au fond quand il déroule, `publierVignette`), « Vinted · compte », titre, « N° · prix » — une case par article,
  TOUTES cochées ; il décoche ce qu'il ne veut pas. Le bouton dit « Publier 3 » / « Publier 1 » ; 0 coché ⇒ éteint et
  « Coche au moins un article. ». Liste dépliée ⇒ la question reste tant qu'il n'a pas répondu. Défilement au-delà de ~5.
- **Seuls les cochés partent** (`prRobotOui(…, cles, ecartes)`) ; les décochés restent « en attente » (rien d'annulé, aucun
  accord) et ne sont pas reproposés avant la prochaine ouverture du navigateur (`PR_ECARTES`, `chrome.storage.session`) ;
  « 2 autres restent en attente. » est dit.
- **Ordinateur seulement** (`<robot-ordinateur-regle>`) : paquet Orion (`__vrmOrionCompat`) ⇒ `publierPrets` ne rend rien
  (`telephone: true`), le robot ne pose jamais la question (double garde dans la page, `VRM_UI.telephone()`) ; un
  « Publier » / « Mettre en ligne » / panneau « Publier » envoyé quand même est refusé (`telephone`). Le petit panneau
  (5.655) inchangé. Dans VRM sur iPhone (`estIOS`), « le robot te demandera » devient « à publier depuis l'ordinateur »
  (`atvp.*Tel`, 5 langues).
- Preuves : `audit-publier-pret` 64 verts, 21/21 mutations (rouge sur le code d'avant : 3 rouges, 4 mutations
  introuvables) ; banc `publier-pret` L1-L5 (1 coché sur 3 ⇒ seul N° 41 part), T1-T2 (Orion, page + fond, et fond seul) —
  22 rouges avec l'extension d'avant (`BANC_EXT`). Le banc sert `chrome.storage.session` comme Chrome.

## Toutes les catégories, jamais deviné (15 déc., suite 2)
Julien : « C'est plutôt les photos qu'on a prises, que VRM attribue en numéro, que l'on transforme en annonce. On doit avoir
toutes les catégories, absolument tout. On peut préparer, absolument tout faire directement depuis l'extension. »
- **Les catégories** : les FEUILLES du catalogue servi par Vinted (`vinted_catalogue`, capté par l'extension : Femmes, Hommes,
  Enfants, Maison, Électronique, Livres, Loisirs, Sport…), chemin exact « A > B > C » (« › » vaut « > »). App :
  `src/publier/categoriesVinted.js` (lu seulement si `data->>at` a changé, gardé sur l'appareil ; illisible ⇒ « pas su »,
  jamais une liste inventée ; App.jsx importé à la demande). Atelier : ce qu'il tape cherche dans TOUT le catalogue (chaque mot
  dans le chemin) ; un chemin qui n'est pas une feuille ⇒ « Pas une catégorie de Vinted : choisis-en une ». Panneau : l'arbre
  (déjà là) + la grille.
- **La taille** : la GRILLE servie par Vinted pour CETTE catégorie (`vinted_tailles_{id}`, apprise sur la page « Vendre »,
  `rangerGrilleTailles`, qui publie désormais aussi une catégorie lue SANS taille : `sansTaille: true`). Règle unique
  `tailleOk` / `grilleEtat` (src/depot/regles.js, recopiée dans GARDES_APP) : « sans » ⇒ rien à demander ; « lue » ⇒ une de
  SES tailles (XXL hors d'une grille S/M/L manque) ; « pas lue » ⇒ la taille saisie est exigée (jamais devinée d'après un mot).
  `prEtat(f, n, grille)`, `manquesDepot(…, grille)` : En attente, l'atelier (Publier), Préparer, « À publier », le panneau et le
  robot (`prGrillePour` : feuille EXACTE du catalogue, puis `vrmTaillesVinted` local, puis la ligne publiée).
  Atelier : la grille en puces (S, M, L), « Pas de taille pour cette catégorie », ou saisie libre + « Grille lue par
  l'extension, sur l'ordinateur » ; plus de pointures proposées hors chaussures. Panneau : un menu de SA grille,
  « Pas de taille », ou « Lire les tailles » (`pretGrille` `lire:true` : la page « Vendre » de l'onglet Vinted, une
  LECTURE ; hors d'un onglet Vinted ⇒ refusé, dit) ; une catégorie choisie dans l'arbre lance cette lecture seule.
- **Les autres attributs** (marque, état, couleurs, matière, colis) restent ceux du dépôt, rapprochés EXACTEMENT des
  identifiants de Vinted ; un attribut obligatoire de la catégorie que VRM ne connaît pas est NOMMÉ « à finir sur Vinted »
  (`aFinir`, déjà en place), jamais rempli au hasard.
- **Reprise** : l'article en préparation dans l'atelier (écran « fiche ») est noté `atelier-article` par SON id
  (src/reprise/feuilles.js) et rouvert sur « Publier » après un rechargement (App.jsx `HoteAtelierVente`) ; ses photos et
  leur ordre vivent dans le studio.
- **Mots** : « article » au lieu de « fiche » dans les textes visibles du lot (Quoi de neuf, description type, raisons du robot).
- Preuves : `audit-publier-pret` 72 verts, 27/27 mutations (robe S/M/L, vase sans taille, grille pas lue, fond réel :
  `pretListe`, `pretGrille`, publication `sansTaille`, chemin trouvé par ressemblance ⇒ rouge) ; rouge sur 349dd292cf.
  Banc `atelier-categories` (nouveau, 64 verts, 390/1512, clair/sombre ; `--prouve` rougit ; rouge sur 349dd292cf) ;
  banc `publier-pret` C1-C4 (`--scenes=categories`). Captures regardées.

## Geste de Julien
Installer l'extension 5.656.0.
