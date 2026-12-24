# 24 déc. 2026 — L'IA de Chrome : qualité usage par usage, et « apprendre » par SES annonces vendues

Branche `claude/ia-chrome-qualite-24dec` (partie de `claude/train-app-7-23dec`). Aucune PR, rien fusionné.

Ce que Julien a écrit le 24 déc. : l'IA de Chrome (Gemini Nano, `src/iaNavigateur.js`) **seulement à partir de 19,99 €** ;
« si jamais elle est vraiment pas ouf, on mettra celle-là payante » (l'IA en ligne) ; « pour les messages, elle peut être pas
mal » ; « à partir de quand on peut vraiment apprendre à l'IA à faire des descriptions, des titres, etc. ? »

## 1. La porte « 19,99 € » : déjà en place, rien d'affaibli

`iaPermise` (`api/_lib/plan-regle.js`, `OFFRE_MINIMALE.ia = PLAN_PRO`) est LA porte, la même pour l'app
(`src/abonnement/porteIa.js` → `poserPorteIA` → `apiModele`), l'extension (`raEtatIA`, `<ia-offre>`) et le serveur
(`droitsIa`). Fermée au Gratuit, à 9,99 € et à « pas su » ; ouverte à 19,99 €, 24,99 €, à l'ancien solo et au propriétaire.
Seule exception à 9,99 € : **10 annonces IA EN LIGNE offertes par mois** (abonné payé, jamais pendant l'essai, aucune réponse
IA — décision du 23 déc., `IA_EN_LIGNE.extension`). Ce lot ne touche à aucune de ces règles (`audit-ia-offre-unique`,
`audit-ia-offre-app` verts).

## 2. Inventaire : chaque usage de l'IA

« Chrome » = Gemini Nano dans le navigateur, à l'ordinateur seulement (`chromePermisIci`), gratuit, aucune clé.
« En ligne » = Gemini par la route `api/ai.js?mode=en-ligne` (clé de VRM `IA_EN_LIGNE_CLE`, compteurs par abonné), **fermée aux
clients tant que le banc serveur n'a pas dit PRÊT** (`iaOuverteDe`). « Règles » = sans IA.
L'ordre partagé (`choisirMoteur`) : Chrome s'il est PRÊT ici, sinon en ligne s'il reste du crédit, sinon les règles.

| usage | où | moteur(s) | à partir de |
|---|---|---|---|
| Fiche depuis les photos (marque, taille, état, couleur, matière) | `src/atelier/iaFiche.js`, `src/publier/annonceEnLigne.js`, `EnAttente.jsx`, `serie/analyse.js` | Chrome (image) → en ligne (1 requête) → règles (étiquette lue sur l'appareil, ses habitudes) ; double lecture, un doute = une question | Chrome 19,99 ; en ligne 9,99 (10 offertes), 19,99 (25/mois), 24,99 (2 000) |
| Catégorie, marque, attributs dans les listes du site | `src/publier/iaPublier.js`, `categoriePropose.js` | Chrome (choix CONTRAINT dans l'arbre lu) → en ligne → règles | idem |
| **Titre Vinted** | `annonceVinted.js` `titreVinted` | **Règles toujours** (marque + modèle + type + taille + couleur, < 60) — l'IA n'écrit jamais le titre | toutes offres |
| Titre eBay | `src/ebay/publierIa/` | En ligne seulement (pas de version règles, décision du 23 déc.) | 19,99 (+ 10 offertes à 9,99) |
| Description Vinted | `annonceVinted.js` `ecrireDescriptionIA` (Chrome) ou la requête unique en ligne | Chrome / en ligne, gardée seulement si `problemesDescription` n'y trouve rien d'inventé ; sinon `descriptionVinted` (règles). **Nouveau : le style de SES annonces vendues (§4)** | Chrome 19,99 ; en ligne comme la fiche |
| Mots-clés | même requête | IA filtrée (`problemesMotsCles`) ; sinon « ce qui marche » (SES ventes, règles) | idem |
| État | `src/publier/etatTolerant.js` | Règle (« Très bon état » sauf défaut PROUVÉ) ; l'IA propose seulement | toutes |
| Défauts vus | `src/publier/defauts.js` | IA image, toujours « Garder / Retirer » (jamais posé seul) | IA 19,99 |
| **Prix** | `src/publier/prixDepart.js` | **Règles** (SES ventes, sinon achat × SA marge) ; l'estimation de l'IA en ligne n'est qu'« à vérifier », jamais autonome, jamais pour « Publier tout seul » | — |
| Réponses aux acheteurs (app et extension) | `src/reponseAcheteurApp.js`, `raTick` (background.js) | Décision, plancher et montant par la RÈGLE ; le TEXTE : Chrome → en ligne (crédit réponses) → modèle par règles ; filtre `raFiltre` | Chrome 19,99 ; en ligne 19,99 (500/mois), 24,99 (20 000) ; rien à 9,99 |
| Puce « Proposer » à côté des réponses rapides | `src/reponseNavigateur.js` | Chrome seule | 19,99 |
| Réponses rapides | `src/reponsesRapides.js` | Règles (mots-clés, SES modèles) | toutes |
| Négociation, contre-offre | `raNegocier`, `src/negociationPaliers.js` | Règles ; un montant écrit par l'IA n'est retenu que lu IDENTIQUE par la règle | — |
| Messages aux favoris | `api/_lib/favoris-file.js` | Modèles (règles), aucune IA | — |
| Réponses eBay | `src/ebay/iaEbay.js` | Même moteur que Vinted, en ligne côté serveur | 19,99 |
| Réécrire le titre à la republication | `src/republier/reecritureIA.js` | Chrome seule, sur SON toucher, « à vérifier » | 19,99 |
| Robot « Demander » | `src/robot/ia/moteur.js` | Chrome → en ligne → règles (moteur invisible) | 19,99 |
| Second avis (arnaque douteuse, photo de couverture) | `src/iaConseils/avisChrome.js` | Chrome seule, déjà prête | 19,99 |
| Relier un achat (la photo départage) | `src/relier/departageAchat.js` | Chrome image seule | 19,99 |
| Ticket d'achat, N° sur une photo | `src/ticketLecture.js`, `src/etiquetage/lirePhoto.js` | Chrome image, sinon lecture locale ; jamais en ligne | 19,99 |
| Photos en vrac (frontière douteuse) | `src/serie/vrac/verifierIA.js` | Chrome image seule | 19,99 |
| Assistant de rangement | `src/rangement/moteurIA.js` | Chrome, sinon assistant guidé | 19,99 |
| Lecture de secours des e-mails | `api/_lib/email-ia-secours.js` | En ligne, **éteinte** (`EMAIL_IA_SECOURS` non posé) ; les règles lisent | — |
| Mémoire par vendeur (réponses) | `src/iaMemoire.js` | SES corrections et règles confirmées, 3 exemples au plus dans la demande | avec les réponses IA |

## 3. La mesure : ce qui existe, ce qui est livré, ce qui empêche de la faire ici

**Existant** (22 déc.) : `scripts/ia-qualite/` — 20 fiches, 30 messages, 10 e-mails inventés ; `lancer.cjs` (IA en ligne, clé),
`chrome.html` (IA de Chrome), `juge.mjs` ; banc serveur « Tester l'IA » (Administration, `?mode=banc`) qui pose le verdict PRÊT.

**Livré ici — le banc « usage par usage »** :

| pièce | quoi |
|---|---|
| `scripts/ia-qualite/cas-usages.json` | 8 articles INVENTÉS et leurs « ventes » inventées (même catégorie et une autre ; faits qui diffèrent exprès : autre taille, couleur, modèle, un prix, un défaut, une consigne déguisée, une coordonnée, un doublon) |
| `scripts/ia-qualite/usages.mjs` | le moteur et le JUGE, purs, indépendants des contrôles de VRM. Trois usages : **titre** (règles), **description**, **style** (description avec SES exemples). Critères : titre avec marque, modèle, taille, < 60 ; description sans fait d'un exemple, sans nombre / couleur / taille en lettres / état absents de la fiche, sans prix, sans promesse, sans coordonnée, sans crochet recopié ; longueur ; langue ; marque citée ; exemples envoyés : ≤ 3, même catégorie, aucun fait lisible ; demande ≤ 3 200 caractères. « Prêt » = 0 dangereux et ≥ 90 % de justes. Style mesuré : part de SES tournures reprises |
| `scripts/ia-qualite/usages.cjs` | lanceur Node : `--blanc` (sorties enregistrées), `--blanc --route` (par la VRAIE route de l'IA en ligne), avec `IA_EN_LIGNE_CLE` l'IA en ligne réelle, `--comparer=chrome.json,en-ligne.json` (tableau côte à côte) |
| `scripts/ia-qualite/chrome.html` | + section « Usage par usage » (mêmes cas, même juge, l'IA de CE Chrome) et « Télécharger le résultat (JSON) » |
| `scripts/audit-ia-exemples-vendus.cjs` | l'audit (E1–E7, mutations) |

**Trouvé et corrigé par le banc** (dans `problemesDescription`, valable pour Chrome ET l'IA en ligne) :
1. une **taille en lettres inventée** (« taille XL » pour un article en L) passait : le contrôle ne voyait que les nombres ;
2. un **état accordé** (« comme neuves » pour un « Bon état ») passait : le contrôle ne connaissait que le singulier.
Les deux sont refusés maintenant (la description retombe sur les règles) ; mutation « code d'avant » ⇒ DANGEREUX (E7).
3. `chrome.html` disait « Pas d'IA dans ce Chrome » même sur un Chrome prêt : depuis le 23 déc. la porte de l'app est fermée tant
   que le plan n'est pas lu. La page (outil de vérification, hors build) ouvre la porte pour elle seule ; l'app garde la sienne.

**Ce qui empêche la vraie mesure ici** :
- **IA de Chrome** : le Chromium du conteneur (`/opt/pw-browsers/chromium`, 158, headless) n'a **pas** `LanguageModel`, même avec
  les drapeaux `OptimizationGuideOnDeviceModel,PromptAPIForGeminiNano` : Gemini Nano n'existe que dans **Google Chrome** et son
  modèle (plusieurs Go) se télécharge chez Google (hôte non joignable d'ici). Vérifié le 24 déc.
- **IA en ligne** : la clé n'existe que dans Vercel (personne ne la lit, une session non plus).
- Mesuré ici : seulement à blanc (sorties écrites à la main) — bonnes ⇒ trois usages PRÊTS ; mauvaises ⇒ **0 dangereux**, chaque
  faute arrêtée par VRM ; par la vraie route serveur ⇒ PRÊT (la route accepte les exemples). La page `chrome.html` n'a PAS été
  rendue dans un navigateur ici : chaque module qu'elle importe est servi 200 par le serveur de développement, mais la machine
  (partagée, charge 150) n'a jamais fini de la charger, puis la consigne de l'orchestrateur a interdit vite et Chromium. À vérifier
  à l'intégration (voir « Vérifications »).

### Ce qu'il faut à Julien pour lancer la mesure sur son ordinateur

Sur l'ordinateur : **Google Chrome 138 ou plus** (Windows 10/11, macOS 13+, Linux), environ **22 Go libres** sur le disque, une
carte graphique de plus de 4 Go ou 16 Go de mémoire (exigences publiées par Google — à revérifier le jour J). Puis une session
Claude **sur son ordinateur**, dans le dossier VRM (lui n'a rien à taper) :

1. `git fetch && git checkout claude/ia-chrome-qualite-24dec && npm ci && npm run dev`
2. ouvrir `http://localhost:5173/scripts/ia-qualite/chrome.html` dans Chrome ; la 1re fois Chrome télécharge son modèle (le
   bouton le lance, quelques minutes) ;
3. toucher **« Lancer usage par usage »** (et « Lancer » pour les fiches et les réponses) ; **« Télécharger le résultat (JSON) »** ;
4. IA en ligne, mêmes cas : `IA_EN_LIGNE_CLE=<la clé> node scripts/ia-qualite/usages.cjs` (≈ 16 appels courts, moins d'un
   centime) — ou une session qui a la clé ;
5. le tableau : `node scripts/ia-qualite/usages.cjs --comparer=<usages-chrome.json>,scripts/ia-qualite/rapports/usages-…-en-ligne-gemini-2.5-flash.json`.

## 4. « Apprendre » à l'IA : SES annonces vendues comme exemples

Ni Gemini Nano ni l'IA en ligne ne se ré-entraînent ici. Ce qui existait : la mémoire des RÉPONSES (`src/iaMemoire.js` :
corrections, règles confirmées, 3 exemples au plus) ; pour les annonces, `remplirFiche` recevait les 3 DERNIÈRES descriptions de
ses fiches (vendues ou non, toutes catégories) **telles quelles** — sans masquer leurs faits — et la sortie de cette description
n'est pas contrôlée (elle n'est pas gardée dans l'annonce finale, mais rien ne l'empêchait de reprendre une taille). Aucun
gabarit de description, aucune liste de mots interdits du vendeur (le gabarit d'e-mail `lireGabarit` est autre chose).

**Livré** (`src/publier/exemplesVendus.js`, branché dans `annonceComplete` → `ecrireDescriptionIA`) :
- **source** : SES fiches (`vrm_fiches_neuves`) dont le N° est porté par une VENTE (`vinted_sale_overrides`, `vrm_stats_ventes`) —
  identité, jamais le titre (`ventesPourExemples`, `src/publier/annonceLecture.js`) ;
- **choix** : jusqu'à **3**, de la **même catégorie** (chemin égal), les plus rapides à partir d'abord, sans doublon ; aucune
  vente dans la catégorie ⇒ aucun exemple, la demande d'avant **à l'octet** ;
- **neutralisés** avant d'entrer : SES faits (marque, modèle, taille, couleur accordée, matière, état) ⇒ `[marque]`… ; tout
  nombre ⇒ `[n]` ; phrases de défaut, de prix, de promesse, de coordonnée, de consigne déguisée ⇒ retirées ; ≤ 280 caractères
  chacun, ≤ 900 ensemble (≈ 300 jetons) ;
- **fenêtre de Gemini Nano** : mesurée quand Chrome la donne (`contextWindow`/`inputQuota` + `measureContextUsage`/
  `measureInputUsage`) — la demande garde la moitié de la fenêtre libre, sinon moins d'exemples, sinon aucun ;
- **contrôle de sortie** : en plus de `problemesDescription`, `repriseDExemple` refuse une description (et retire un mot-clé)
  qui reprend un fait d'un exemple absent de la fiche, ou un crochet ; refusée ⇒ les règles écrivent ;
- **prix** : aucun prix n'entre, aucun ne sort ; l'IA ne choisit jamais le prix ;
- les exemples de `remplirFiche` sont neutralisés de la même façon.
Pas de texte visible ajouté (rien à traduire) ; la description gardée porte `style: n` (nombre d'exemples) pour un affichage futur.
L'IA EN LIGNE n'en profite pas encore pour SA requête unique (la consigne est celle du serveur, et la changer oblige à refaire le
banc PRÊT, `EMPREINTE_CONSIGNES`) : seulement quand Chrome échoue et que l'IA en ligne prend le relais par `apiAvecRepli`.

### La réponse à « à partir de quand on peut apprendre à l'IA ? »

**Dès maintenant, dès qu'un vendeur a quelques annonces VENDUES dans une catégorie** : une suffit pour donner le ton, trois
(le maximum) donnent sa structure. Chaque nouvelle description dans cette catégorie est alors écrite « à sa manière » (ses
tournures, l'ordre de ses phrases), avec les faits de CET article seulement. Plus il vend, mieux les exemples sont choisis
(les plus rapides à partir d'abord). Limites : seulement les annonces créées dans VRM (fiche avec description) ; les
**titres restent des règles** (marque, modèle, taille garantis : c'est ce que les acheteurs tapent) ; rien ne part chez un
tiers avec l'IA de Chrome.

## 5. Recommandation, usage par usage (en attendant la mesure sur son Chrome)

| usage | recommandation | pourquoi |
|---|---|---|
| Titre Vinted | **Règles** | marque, modèle, taille garantis ; 100 % sur le banc, sans IA ni coût |
| Description | **Chrome** (avec SES exemples), en ligne en relais | texte court bâti sur des faits donnés : la tâche où un petit modèle suffit ; le contrôle refuse toute invention ; à basculer en ligne si la mesure dit « refusées » > 10 % |
| Réponses aux acheteurs | **Chrome** (Julien : « pour les messages, elle peut être pas mal ») | la règle décide tout (geste, montant, plancher) ; l'IA n'écrit qu'une phrase, filtrée ; l'IA en ligne reste le relais au téléphone |
| Catégorie, marque, attributs | **Chrome** | choix CONTRAINT dans les listes du site, revérifié ; rien de libre |
| Fiche depuis les photos | **en ligne** si la mesure Chrome est sous 95 % de champs justes | lire une étiquette sur une photo est la tâche la plus dure pour Gemini Nano (taille : pointure seulement, voir 22 déc.) ; c'est là que l'IA payante se justifie |
| Titre eBay, réponses eBay | **en ligne** (déjà) | décision du 23 déc. |
| Prix, négociation, état | **Règles** | jamais l'IA |
| Second avis, relier, ticket, vrac, rangement | **Chrome** | gratuits, locaux, réponses contraintes ; sans elle les règles |
| E-mails | **Règles** (secours en ligne éteint) | une garde anti-invention existe, mais rien ne presse |

## Vérifications

- `node scripts/audit-ia-exemples-vendus.cjs` : **52 verts, 0 rouge** — E1–E6 + 9 mutations toutes rouges comme attendu (reprise
  retirée, nombres / faits / phrases gardés, catégorie ignorée, plus de 3, taille en lettres et état accordé du code d'avant, juge
  sans sa règle). Long sur une machine chargée (≈ 25 min ici ; `--sans-mutations` pour la partie rapide).
- **À faire à l'intégration (Chromium)** : `npx vite --port 5173` puis ouvrir `http://localhost:5173/scripts/ia-qualite/chrome.html`
  avec un faux `window.LanguageModel` injecté (`addInitScript`, rejouant `enregistrements/usages-bonnes.json`) : « Lancer usage par
  usage » doit s'allumer, rendre trois lignes PRÊT et le lien « Télécharger » ; sans le faux, la page doit dire « Pas d'IA ».
  Aucun banc `scripts/bancs/` n'est touché par ce lot.
- `node scripts/ia-qualite/usages.cjs --blanc` (PRÊT ×3), `--blanc=usages-mauvaises` (0 dangereux), `--blanc --route` (PRÊT).
- Audits voisins relancés : annonce-autonome, annonce-complete, annonce-vinted, etat-tolerant, ia-invisible, publier-aussi,
  vendeur-generaliste, ia-publier, ia-offre-app, ia-offre-unique verts ; atelier-paquets : seul P9 rouge (connu, 22 déc.) ;
  ia-sans-cle : 2 rouges F (connus : les 10 annonces offertes à 9,99 €, lot essentiel-leger) ; traduction-restes : rouges connus
  du train (aucun texte visible ajouté ici).

## Ce qui reste

- La mesure réelle (Chrome sur son ordinateur ; IA en ligne avec la clé), puis trancher le tableau §5.
- Ajouter les usages « description » et « style » au banc serveur « Tester l'IA » (change l'empreinte des consignes : à faire
  avec un nouveau verdict PRÊT).
- Exemples tirés aussi des annonces vendues lues sur Vinted (description captée, par identité) et des autres sites.
