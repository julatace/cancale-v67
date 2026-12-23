# 23 déc. 2026 — Extension 5.783.0 « accueil, réponses, lots, vacances » (branche `claude/ext-accueil-23dec`)

Quatre idées validées par Julien le 23 déc. (« vas-y fais tout »). Base : `claude/ext-mesure-23dec` (5.779, train 17).
Numéros pris par d'autres : 5.780 (train 16), 5.781 (ext-mesure), 5.782 (ext-qualite). Rien touché de ce que fait
ext-qualite (annonces sans j'aime, photos, doublons, export).

| idée | ce qui est fait | où | contrôle |
|---|---|---|---|
| 8. Premiers pas guidés | À la PREMIÈRE installation (`onInstalled` raison `install` seulement ; une mise à jour ne rouvre rien), une carte en tête de l'Accueil du panneau : 4 étapes — connecté à VRM (la session), Vinted ouvert sur un compte connu de l'extension (l'onglet), une première republication (une VRAIE au journal de CE compte, ou un ESSAI : la vérification de l'atelier passée sur une annonce de ce compte), le rythme rangé (`vinted_cadence.comptes[uid]`). Chaque étape cochée par le FOND sur un état lu, jamais sur un clic « suivant ». « Garder le conseillé » range la cadence telle quelle (défauts inchangés), « Régler » ouvre Paramètres → Cadence, « Essayer » ouvre Annonces. « Passer » ferme pour de bon ; tout fait ⇒ « Tout est prêt » une fois, puis plus jamais (aucune carte récurrente) ; « Revoir les premiers pas » dans Paramètres. Aucune étape IA (l'offre à 9,99 € n'a pas d'IA). | background.js `premiersPasCarte`, `premiersPasEtapes`, `premiersPasInstalle` ; vrm-badge.js `premiersPasHtml` | audit-ext-accueil §P |
| 1. Réponses de chaque article | Ligne dédiée `vrm_reponses_article` ({ v, rev, articles: { n° d'annonce: [{ id, sujet, texte, at }] } }, jamais `main`), règle partagée `<reponses-article-regle>` (src/reponsesArticle.js = background.js, `--recopie`). Sujets fermés : taille, mesures, boîte, défauts, état, envoi, autre ; 12 par article, 600 caractères. Panneau : dans la conversation, « Tes réponses pour cet article » (l'article lu dans le FIL, jamais un id envoyé par le panneau), celle que la question demande en tête, « Envoyer » en un toucher (le chemin de sa réponse, `repondreCarte`), « Noter une réponse », « Retirer » ; le modèle générique de la même catégorie n'est plus proposé à côté. Réponse automatique (`raTick`) : la question demande un sujet noté ⇒ SA réponse, mot pour mot (ni IA ni modèle, source `note`) ; un sujet noté + un sujet sans réponse (ou prix, dispo…) ⇒ la conversation est à lui ; ligne pas lue ⇒ aucune réponse seule ce passage. App : la fiche d'un article (« Réponses de l'article », par n° d'annonce, comparer-et-échanger `modifierLigne`). | background.js `reponsesArticleCarte`, `rartPourPropositions`, `raTick` ; src/reponsesArticle/ReponsesArticle.jsx | audit-ext-accueil §R ; bancs panneau-accueil, ext-accueil-app |
| 2. Offre groupée | EXISTAIT (5.421 `lotfavoris`, 5.651 `favorislot`). Ajouté : un membre EXCLU n'entre dans aucun lot, liste d'exclusion pas lue ⇒ aucun lot ; envoyer à un exclu ⇒ rien ne part ; un lot sans plancher sûr n'est plus proposé sur son toucher (compté, avec le geste) ; la liste des lots proposables publiée pour l'app (`vrm_lots_{uid}`, nombres et identifiants, au plus toutes les 10 min, seulement si elle change) ; Favoris dans l'app : « Lots à proposer », « Envoyer » ⇒ SA confirmation ⇒ commande `lot` de la file (porte `peutAgir` geste `lot`, `capExigee`) ⇒ l'extension de CE compte (compte de l'onglet exigé) prend le chemin du panneau (`envoyerLotFavoriSuivi` : tout recalculé, liste et prix vus comparés, garde du prix, deux places réservées, rythme). Rien d'automatique de plus (l'invitation sans prix de l'agent, décision d'avant, inchangée). | background.js `lotsFavorisDe`, `publierLots`, `lotDepuisFile`, ADIST `lot` ; src/aDistance.js (bloc recopié) ; src/lotsGroupes/LotsGroupes.jsx | audit-ext-accueil §L ; audit-a-distance ; bancs |
| 3. Mode vacances en un clic | Ligne `vrm_vacances_vrm` (comptes : pause, état natif voulu, état, essais, avant LU, gestes mis de côté). « Partir — ce compte » / « Tous mes comptes » (confirmé) : la pause de VRM posée TOUT DE SUITE — `gardeStricte`, `garde` et `porteDiscretion` refusent tout geste du compte (code `vacances`, sauf le geste vacances lui-même ; chaque geste mis de côté compté, une fois par quart d'heure et par sorte) — et le mode vacances NATIF appliqué quand l'onglet de CE compte est ouvert (`vacancesFileTick` dans l'alarme `vrm-relais`, un compte par passage ; ailleurs « en file », dit ; 3 essais au plus). Le natif : état LU d'abord ; recette APPRISE de son geste (5.338) ⇒ les REQUÊTES DE LA PAGE vinted.fr (liste blanche `ECRITURES_VACANCES` : PUT/POST/PATCH sur SON profil seulement, re-vérifiée DANS la page, jeton de la page, le seul booléen) ; sinon l'interrupteur de ses réglages (5.420, qui fait apprendre la recette). « Fait » seulement RELU (profil). « Je suis rentré » : pause levée partout, le natif rouvert seulement là où VRM l'avait posé (avant LU « ouvert ») — déjà en vacances avant ⇒ intouché, pas su ⇒ « à vérifier » ; ce qui a été mis de côté est dit compte par compte. La commande de l'app `vacancesVinted` prend le même chemin (elle disait « interface-pas-encore »). | background.js `vacancesVrmCarte`, `pauseVacancesVrm`, `vacancesNatif`, `vintedPageVacances`, `vacancesFileTick`, `mettreVacancesVinted` ; vrm-badge.js `vacancesVrmHtml` | audit-ext-accueil §V ; audit-mode-vacances, audit-extension-5340 (mis à la décision) |

## Ajout de Julien (relayé par le coordinateur) : le tuto prêt pour le Chrome Web Store

« Vu que je vais mettre sur le Chrome Store, prépare le tuto quand même. » Le parcours « Bien démarrer » de l'app (src/parcoursNouveau/,
21 déc. : compte · offre · extension · comptes, position dans `main.vrm_parcours_nouveau`, reprise sur tout appareil, « Plus tard »
écarte pour de bon, comptes captés en direct, première lecture avec sa progression) existait ; ajouté :
- **Installation** : UNE constante, `EXTENSION_STORE_URL` (src/extensionLien.js, vide ; Julien la donnera, `ficheStoreValide`) : posée ⇒
  « Ajouter l'extension » mène à la fiche et aucun pas n'est montré ; vide ⇒ le zip ET son pas-à-pas en images (télécharger,
  dézipper, chrome://extensions + mode développeur, « Charger l'extension non empaquetée ») ; Orion iPhone : son pas-à-pas
  (fichier, autoriser, revenir), Safari iPhone : App Store, ouvrir vrm.center dans Orion, le fichier. Images SCHÉMATIQUES dessinées
  (jamais une capture d'un autre logiciel donnée pour vraie). Rien ne se coche au toucher : le pont voit l'extension ⇒ le pas-à-pas
  se tait. ⚠️ Remplace, pour cette page, la décision « pas de tutos » du 12 déc. (`regle.js` `PAS_INSTALLATION`).
- **Trois étapes visibles au plus** (`sommaireVisible`) : les faites en une ligne, la courante et les deux suivantes, « et N autres ».
- **Premiers gestes utiles** sur « Tout est prêt » (`premiersGestes`) : trois au plus selon SES sites ; ceux de l'extension seulement si
  elle répond ; un toucher FINIT le parcours (jamais réimposé) puis ouvre l'écran.
- **Panneau** : premiers pas « une seule fois » sur tout appareil — fermé ou fini aussi rangé dans SA ligne `vrm_premiers_pas_ext`
  (jamais `main`) ; une autre installation reliée au même compte ne le réimpose pas ; « Revoir » (son choix) le rouvre ; base muette ⇒
  rien n'est déduit. Trois étapes visibles au plus (« Déjà fait : 2 sur 4 »).
Contrôles : audit-premier-lancement §D (+8 mutations, 24/24), audit-ext-accueil P5 (21/21), banc premier-lancement partie D
(390 Safari iPhone ⇒ Orion, 1512 Chrome ⇒ zip ; clair/sombre), panneau-accueil.

⚠️ Mesure (lecture seule, projections) : aucune ligne `vinted_vacances_recette` ni requête « holiday » captée chez Julien — le
geste de la page n'a jamais été vu. D'où : requêtes SEULEMENT d'après la recette apprise de SON geste (ou de l'interrupteur
touché une fois par VRM), jamais une requête devinée ; sans recette, l'interrupteur.

⚠️ Décision qui en remplace une autre : 5.414 (`toutinterface`) disait « le mode vacances ne se rejoue plus par requête ».
Le 23 déc. (idée 3, « l'ajouter à la liste blanche d'écritures comme les autres gestes de la page ») : il repart par les
requêtes de LA PAGE comme la modification, la republication et les favoris (« comme Vintex »). audit-mode-vacances A1/A3/P1/L4/L5
et audit-extension-5340 V1/V4/V5 sont réécrits pour cette décision (le geste fait entre au journal une fois ; « déjà » rien).

Version : 5.783.0 (`CODE_VERSION`, manifeste, `EXT_ATTENDUE`, `EXT_CAPACITES` : `premierspas`, `reponsesarticle`, `lotgroupe`,
`vacancespage` ; `audit-coherence` FONCTIONS ; `extension-version.json`, capteur et relais Leboncoin ; zips refaits par
`node scripts/zip-extension.cjs`).

Contrôles :
- `scripts/audit-ext-accueil.cjs` — le VRAI background.js (`_fond-vm.cjs`) : 56 verts ; rouge sur l'ancien code (5.779 : 18 rouges) ;
  `--prouve` 19/19 mutations rouges (pauses retirées, relecture non exigée, liste blanche, autre profil, retour qui rouvre tout,
  file sur un autre compte, exclus, plancher, confirmation, autre compte, note ignorée, notes pas lues, modèle générique gardé,
  étape cochée sans état, mise à jour qui rouvre, « Passer » oublié).
- `scripts/bancs/panneau-accueil.cjs` — le vrai panneau : 72 verts, 1512/390 clair/sombre, captures regardées.
- `scripts/bancs/ext-accueil-app.cjs` — l'app rendue : lots (le lot forgé sous son plancher jamais montré, « Envoyer » éteint sans
  extension, aucune commande déposée), fiche (SES réponses par n° d'annonce, écriture gardée par `rev`, ligne pas lue ⇒ « — »).
- audit-mode-vacances, audit-extension-5340, audit-ext-5420, audit-exclusion-membre, audit-a-distance, audit-reponses-rapides,
  audit-coherence, audit-traduction, audit-quoi-de-neuf, audit-extension-zip : verts. audit-favoris-auto-lots : 2 rouges
  DÉJÀ sur la base 5.779 (texte `arret_captcha` app ≠ extension), pas touché ici.

Limites dites :
- Les premiers pas vivent dans CE navigateur (`chrome.storage.local`) : une autre installation les rouvre une fois.
- Le mode vacances natif d'un compte dont l'onglet ne s'ouvre jamais reste « en file » (dit) ; la pause de VRM, elle, est
  posée tout de suite partout où la ligne est lue (et gardée en local si la base ne répond pas).
- Les réponses notées ne servent que Vinted (l'identité est le n° d'annonce Vinted).

Gestes de Julien : installer l'extension 5.783.0 quand elle sera servie ; rien d'autre.

---

## Suite du 23 déc. (16 h 05) — compte, offres et paiement DANS l'extension ; aucun eBay chez un client

Julien : « tout doit pouvoir se faire directement depuis l'extension pour les abonnements à 9,99 … le paiement, absolument tout »,
« je sais pas pourquoi dans l'extension tu as marqué eBay, l'extension ne va pas dans eBay ».

**Compte et offres dans le panneau** (`<offres-feuille-dessin>` de vrm-badge.js, `<offres-extension-regle>` de background.js) :
- Tout bouton d'offre du panneau (« Passer à… », « Voir les offres », la carte « Ton offre ») ouvre UNE feuille : la grille ACTUELLE lue
  du serveur (`/api/compte?mode=abonnement`, jamais recopiée ; prix non posé ⇒ « Bientôt » ; 24,99 « Bientôt » tant que son prix
  n'est pas ouvert), mensuel / annuel, offre de lancement, code de parrainage, essai de 3 jours sans carte (2e toucher).
- Pas connecté : « Créer mon compte » ouvre la CRÉATION dans le panneau (le cadre popup.html reçoit `creer=1`).
- « Payer » ne part qu'avec SES deux cases (CGV, accès immédiat) ; le fond demande la session Stripe (`mode=checkout`) et n'ouvre
  l'onglet que sur `checkout.stripe.com`. Au retour (`abonnement=merci`), les droits sont RELUS (jusqu'à 6 fois, 3 s) jusqu'à
  voir l'offre payée ⇒ « C'est débloqué : … » ; webhook pas encore arrivé ⇒ « en cours » (jamais un « débloqué » inventé).
- Abonné : « Gérer mon abonnement » / « Changer » = le portail Stripe (`mode=portail`, `billing.stripe.com` seul) : monter,
  descendre, résilier, factures ; au retour l'offre est relue. Les portes des gestes restent celles du SERVEUR (`mode=permis`) :
  rien de 19,99 n'est utilisable à 9,99.
- Les prix du panneau ne sont plus écrits en dur (`PRIX_OFFRES6` retiré) : `offreDeReponse` porte les textes du serveur.

**eBay** : aucun texte visible de l'extension ne nomme eBay (vrm-ui, accueil, panneau, ligne de site) ; aucun script
d'interface sur eBay. Décision du coordinateur : les 4 gestes eBay lancés depuis l'APP restent (Préparer sur eBay, étiquette
déjà payée, empreinte et reprise des photos eBay), mais les hôtes `*.ebay.fr`, `*.ebay.com`, `i.ebayimg.com` passent en
`optional_host_permissions` et ebay.js est injecté à la demande (`injecterEbay`, seulement avec l'autorisation). Sans
autorisation chaque geste se tait et le dit (`code: 'autorisation-ebay'`) ; l'état de l'extension porte `autorisations.ebay`
(capacité `ebayoptionnel`, 5.783) ; l'app éteint « Préparer sur eBay » avec sa raison et montre « Autoriser eBay » (commande
`autoriserEbay` ⇒ la carte `autoriser.html` de l'extension, où SON toucher demande le droit — Chrome ne l'accepte que là).
Orion (pas d'API `permissions`) : le manifeste décide, comme avant. Le résumé (`description`) du manifeste et les fiches du
Web Store appartiennent à la branche Web Store du train 17.

Contrôles : `scripts/audit-ext-paiement.cjs` (le vrai background.js) 57 verts, `--prouve` : chaque mutation rouge (cases
ignorées, onglet hors Stripe, droits pas relus, « débloqué » inventé, eBay obligatoire au manifeste, portes eBay retirées,
app qui suppose « autorisé »…). `scripts/bancs/panneau-accueil.cjs` : 120 verts (offres : créer son compte, grille,
cases, payer, retour débloqué, gérer ; 1512/390, clair/sombre ; captures regardées). audit-offres-finales, audit-extension-ui,
audit-ext-offres-vtools, audit-publier-app, audit-coherence, audit-traduction, audit-quoi-de-neuf : verts.

Geste de Julien : aucun de plus (Stripe : les prix et clés déjà listés au §9).
