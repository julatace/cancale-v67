# 23 déc. 2026 — Intégration des 4 branches IA (`claude/ia-integration-23dec`)

Partie de `origin/claude/train-app-6-23dec`. Fusions réelles, une à la fois, poussées à chaque étape :

1. `claude/pack-ia-22dec` (la base commune : IA en ligne, `droitsIa`, route `api/ai.js?mode=en-ligne`, 067 proposée) ;
2. `claude/annonce-complete-22dec` ;
3. `claude/ia-reponses-22dec` (sans conflit) ;
4. `claude/robot-ia-22dec` ;
5. `claude/ia-banc-prod-22dec` (après ia-reponses).

## Conflits : ce qui a été gardé

- **Offres, prix, CGV, vitrines, Stripe** : ceux du train 6 (grille du 22 déc. : 9,99 / 19,99 / 24,99 €, CGV v4 du 23 déc.).
  pack-ia ajoutait un « Illimité » à 25,00 € en double (prix, `offreIllimite`, CGV) : retiré, le 24,99 € du train 6 reste.
  De pack-ia ne restent que l'IA en ligne (règle des crédits, route, compteur `IaEnLigneCompteur`, textes `iaEnLigne.*`).
- **CGV** : celles du train 6, sans le paragraphe « L'IA en ligne » de pack-ia. ⚠️ À ajouter (texte relu par Julien) le jour
  où l'IA en ligne s'ouvre aux clients. La politique de confidentialité, elle, déclare déjà l'IA en ligne (ligne Google).
- Conflits additifs (nouveautés, langues, route `emails-ia` de l'Administration) : les deux côtés.
- Réparé après fusion : `PRIX_ILLIMITE_MOIS` déclaré deux fois (src/accueil-reglages.js), une accolade perdue
  (src/robot/robot.css), import `ecran_captes_nouveaux` en double (5 langues), `planToutVrm` (retiré) encore importé.

## Règle d'offre UNIQUE de l'IA

`iaPermise` (api/_lib/plan-regle.js, lue dans `OFFRE_MINIMALE.ia`) est LA porte ; tout en dérive :

| qui | comment |
|---|---|
| app (IA de Chrome) | `src/abonnement/porteIa.js` tient le plan publié par le serveur ; `iaOuverte` = `iaPermiseParOffre` = `apiModele` |
| plan publié | `publierAbonnement` → `poserPlanIA(planIaDe(réponse))` |
| serveur | `droitsDuPlan(plan).ia = iaPermise(plan)` ; `droitsIa` (IA en ligne) : porte `iaPermise`, quantités `IA_EN_LIGNE` |
| Publier tout seul | `publierSeulDansOffre` = `iaPermise(planIaDe(abo))` (avant : `planToutVrm`, retiré) |

Grille : FERMÉE au Gratuit, à 9,99 € (`extension`) et à « pas su » (plan `null`, inconnu) ; OUVERTE à 19,99 € (`pro`),
24,99 € (`illimite`), à l'ancien `solo` et au propriétaire (`PLAN_PROPRIETAIRE`). `planIaDe` : propriétaire ⇒ ouverte ;
abonnement d'avant laissé sans plan pour n'être jamais bridé (`planRaison` « cgv-anterieures ») ⇒ `solo` ; sinon le plan lu.
⚠️ Changement : « pas su » était OUVERT (train 6) ; il est FERMÉ. Tant que la réponse du serveur n'est pas lue, l'app
n'ouvre aucune session d'IA (les règles prennent le relais).
IA en ligne : le propriétaire a les quantités de 19,99 € (25 annonces, 500 réponses). ⚠️ (23 déc., coordinateur) l'ancien
`solo` garde l'IA du NAVIGATEUR (jamais bridé) mais n'a AUCUN crédit d'IA en ligne (`droitsIa` : quantités seulement pour
un plan présent dans `IA_EN_LIGNE`) : on ne lui ajoute pas un service qui coûte (`audit-ia-en-ligne` R2, mutation dans
`audit-ia-offre-unique`).

Porte de l'app (celle du train 6, gardée) : `src/abonnement/porteIa.js` calcule `iaOuverte()` sur `reglePlanCourante()`
(planVentes) et la pose par `poserPorteIA` dans `src/iaNavigateur.js` (`_porteIA = () => false` tant que rien n'est posé).
Les bancs qui jouent une IA posent `poserPorteIA(() => true)` ou publient un plan `pro`.

## Lecture de secours des e-mails : ÉTEINTE par défaut

`lireParIa` (api/_lib/email-ia-secours.js) ne fait rien sans `deps.allumee === true` ; `api/email-inbound.js` ne
l'allume que si `EMAIL_IA_SECOURS=allumee` sur Vercel (non posé). Même la clé présente, rien n'appelle
(`audit-emails-ia` §A2, mutations « allumee-par-defaut » et « interrupteur-ignore »). « Tes données » le dit (`td.st.ia.*`).

## Consignes du modèle hors du contrôle des textes

Les consignes envoyées au MODÈLE, le vocabulaire comparé au texte des acheteurs, les messages écrits dans la langue
de l'ACHETEUR et les sources citées vivent dans `src/ia/consignes*.js` (Modele, Vocabulaire, Messages, Sources),
exclus par `HORS_MODULES` d'`audit-traduction-restes` ; aucun plafond relevé. Ce que le vendeur voit reste en `tr()`.
⚠️ Restent au-dessus de leur plafond (rouge connu, à régler par le train extension) : `src/iaContexte.js`,
`src/iaMemoire.js`, `src/reponseAcheteur.js` — blocs RECOPIÉS dans background.js (`<ia-contexte-regle>`,
`<ia-memoire-regle>`, `<reponse-acheteur-regle>`) : les sortir demande de recopier l'extension (branche extension) ;
et `src/rechercheReglages.js` (24 > 23), venu de train 6 tel quel.

Preuves : `node scripts/audit-ia-offre-unique.cjs --mutations` (17/17 mutations tuées ; rouge sur l'arbre d'avant) ;
`audit-ia-offre-app` (ex-`audit-ia-offre-extension` côté app, renommé le 23 déc. : le train ext 14 a un audit du même nom pour background.js) mis à la grille (11/11) ; `audit-gratuits-legers` (G6), `audit-publier-seul` (S2) mis à jour.

## IA en ligne fermée aux clients jusqu'au verdict « PRÊT »

Gardé tel quel (ia-banc-prod) : `api/_lib/ia-en-ligne.js` refuse toute demande d'un client (`PAS_PRETE`) tant que le banc
(Administration → « Tester l'IA », `src/admin/BlocBancIa.jsx`, `?mode=banc`) n'a pas posé un verdict PRÊT réel et complet
pour le modèle en service (`iaOuverteDe`) ; l'état dit `actif: false`. Le propriétaire passe (pour tester).
`audit-ia-offre-unique` tue la mutation qui retire cette porte.

## Extension : à part, pour le prochain train

Les 6 fichiers (`background.js`, `ia-hors-ecran.html`, `ia-hors-ecran.js`, `manifest.json` (+ `offscreen`), `vrm-badge.js`,
`vrm-ui.js`) sont retirés de l'intégration et portés par `claude/ia-extension-23dec` (un commit au-dessus de
l'intégration). Version NON montée. Le train extension doit :

- monter la version (5.762 à 5.770, la sienne), régénérer les zips ;
- ajouter à `EXT_CAPACITES` (src/App.jsx) : `reponsesia: '<sa version>'` — fonction `raTick` (à remettre dans
  `audit-coherence.cjs` `FONCTIONS` ; retirés tous deux de l'intégration, portés par la branche extension) : répondre aux acheteurs (éteint par défaut, en essai par défaut), historique
  d'offres partagé, acheteurs à éviter, document hors écran de l'IA de Chrome (`offscreen`) ;
- ⚠️ brancher la porte d'offre dans l'extension : l'IA de Chrome de l'extension (`raEtatIA`/`raTourChrome`) ne lit pas
  encore `iaPermise` ; elle doit se taire hors offre (Gratuit, 9,99 €, « pas su »), comme l'app (droit `ia` du serveur,
  `mode=permis`). L'IA en ligne de l'extension passe déjà par la route, qui applique `droitsIa` et « PRÊT ».

## Ce qui reste

- Migration 067 : proposée, pas appliquée. Clé `IA_EN_LIGNE_CLE` : rien n'appelle tant que le banc n'a pas dit PRÊT.
- CGV : paragraphe IA en ligne à écrire avec Julien avant l'ouverture.

## Bancs (23 déc., BANC_DESIGN_V2=defaut, 390 et 1512, clair et sombre)

Verts : annonce-autonome (44), ia-banc-admin, ia-cinq-idees (72), ia-trois-idees, ia-reponses, annonces-nouvel-article, robot-ia.
- annonce-autonome : clés brutes `atvp.champ.*` et valeurs en serif presque noires sur le sombre = défaut du HARNAIS
  (outils/en-attente/autonome.jsx ne chargeait pas `atelierVente` et ne posait ni la police du `body` ni la couleur de la
  coque, que l'app pose : index.html, `color: C.text` de CoqueRacine). Le banc juge maintenant TOUTE clé brute, la police et
  le contraste (≥ 4,5) : rouge sur le harnais d'avant (1befb71093), vert après. Défaut d'APP vu sur la même capture et
  corrigé : la carte « Compléter avec l'IA » n'avait pas de marge (`.na-completer`, fiche-guidee.css).
- robot-ia : le banc ne se construisait plus (imports de categoriesLecture.js et verdict.js absents des bouchons) et
  lançait un Chromium absent ; corrigé.
- nouvel-article : l'intégration disait « L'IA marche sur Chrome pour ordinateur » sur iPhone (règle du 21 déc. : jamais
  « IA » sur téléphone) ⇒ `phraseSansIA({ mobile })` se tait ; et un doute n'était plus posé au pas à pas (catégorie vide,
  tailles absentes) ⇒ posé « À vérifier » quand aucune question n'est montrée. Restent 11 rouges (train 6 : 9) : les
  contrôles « prix » du banc se contredisent (annonce-complete : aucun prix proposé ; publier-refonte : prix proposé
  d'après SES articles) et le mode IA simulé à 1512 — à trancher par le propriétaire du banc.
- ia.cjs : « ⋯ Outils » ne montre aucun outil (2 contrôles) ; pas comparé au train 6 (il faut un `dist` de train 6).


## Suite du 23 déc. (3e passe)

- **Fusion du train ext 14b** (01eebc52d9, vrai merge) : extension = 5.764 du train ext + écarts du train 6 (5.772.0) ;
  `reponsesia` garde le seuil du train ext, `'5.762.0'` (c'est la valeur de la #2410 ; une seule clé dans `EXT_CAPACITES`),
  `raTick` dans `FONCTIONS` ; audit-coherence vert. L'audit d'offre côté app devient `scripts/audit-ia-offre-app.cjs`
  (celui du train ext, `audit-ia-offre-extension.cjs`, garde son nom).
- **Renommage `a_julien` → `au_vendeur`** (train ext 14 : VRM sert d'autres vendeurs) : le banc qualité
  (`scripts/ia-qualite/cas-messages.json`, `audit-ia-qualite` m03) attendait l'ancien nom ⇒ réponses à 83,3 %, verdict
  « PAS PRÊT », audit-ia-banc-prod rouge. Mis d'accord ; `src/statsAutomatismes.js` compte les deux (ancien journal).
- **nouvel-article** : les contrôles « prix » mis d'accord sur `src/publier/prixDepart.js` (décision du 22 déc.) et sur le
  prix d'achat jamais deviné (21 déc.) : parcours « ia » = 5 ventes inventées du même modèle (`?ventes=1`, médiane 65 €) ⇒
  prix PROPOSÉ, jamais posé seul, posé par « Prendre ce prix » ; sans ventes ⇒ rien proposé. Mode IA simulé à 1512 :
  le harnais ne chargeait pas `src/abonnement/porteIa.js` (posée par src/main.jsx) ⇒ porte « pas su » ⇒ fermée.
  La marque suit la double lecture du 22 déc. (IA seule ⇒ « à vérifier »).
- **ia.cjs « ⋯ Outils » vide** : le menu est identique au train 6 ; défaut du BANC (train 6 compris). « Annonces » est
  l'écran commun : l'ancien écran Vinted et son ⋯ Outils y sont montés CACHÉS (`CacheSiV2`, taille nulle), le banc
  cliquait ce bouton invisible. Il ouvre maintenant le menu d'outils MONTRÉ : « Choisir une action » à l'ordinateur
  (`data-tt-ouvre="action"`), le « ⋯ » de l'en-tête au téléphone (`data-v4-rond="menu"` ⇒ `data-ad-v4-plus-feuille`),
  écarte les éléments de taille nulle et attend les cartes au lieu d'un délai fixe. Vert au design natif.
- **Décision de Julien (23 déc., « le 2 oui on garde pour 19 et 24 on fait les deux »)** : IA en ligne gardée pour 19,99 €
  et 24,99 €, en plus de l'IA de Chrome. CLAUDE.md §2.9 porte la nuance ; `audit-ia-sans-cle` §F la juge (droits par
  offre, porte PRÊT, crédits des CGV, confidentialité, palier) avec 9 mutations de plus (24/24 rouges).
- **CGV version 5** (`CGV_VERSION = '2026-12-23.5'`) : paragraphe « IA en ligne » (crédits d'`IA_EN_LIGNE` : 25 annonces /
  500 réponses ; 24,99 € sans limite affichée, 2 000 / 20 000 au plus), fonctions, ce qui part chez Google, palier payant,
  chapitre V du RGPD. Pages légales en HTML statique : hors `tr()` comme les autres pages légales.
- **Confidentialité** : paragraphe « L'IA en ligne et son sous-traitant, Google » (fonctions, contrôle du vendeur, palier
  payant, DPF/CCT).
- **Palier payant** : l'absence d'entraînement n'est vraie qu'au palier PAYANT de l'API Gemini. Nouvelle condition, en plus
  du verdict PRÊT : `IA_EN_LIGNE_PALIER=payant` (Vercel), posé par Julien après vérification de la facturation. Sans lui :
  route 503 « pas-prete », état `ouverte: false`, lecture de secours des e-mails non appelée (`raison: 'palier'`).
  Le propriétaire garde son essai. audit-ia-banc-prod P7 (5 mutations), audit-emails-ia A3.
- **Migration 067** (`067-ia-en-ligne.sql`) : PAS appliquée ; c'est Julien qui donnera son accord.
- Gestes de Julien : vérifier la facturation du projet Google de la clé, puis poser `IA_EN_LIGNE_PALIER=payant` ; lancer
  le test de l'Administration (verdict PRÊT) ; accord pour la 067.
- **Correction légale (23 déc.)** : 24,99 € est PLAFONNÉ (2 000 annonces / 20 000 réponses par mois), donc jamais
  « illimité » / « sans limite » pour l'IA en ligne : `illimiteAffiche: false` (le compteur et la route disent le vrai
  plafond, « quota » au bout comme à 19,99 €), CGV « jusqu’à 2 000 annonces et 20 000 réponses par mois », confidentialité
  « offres à 19,99 € et à 24,99 € », `iaEnLigne.illimite` (5 langues) et « Quoi de neuf » refaits. `audit-ia-sans-cle` §F
  le juge (28/28 mutations rouges), `audit-ia-en-ligne` R4 suit la nouvelle règle (31/31). Restent « illimité » pour
  l'IA de CHROME (locale, sans plafond VRM : vrai) et pour les COMPTES (« comptes illimités », hors IA — à revoir par le
  train 6 avec la limite de 5 comptes décidée par Julien).
- **Six audits rouges dans le train 6 après fusion (signalés par le train app)**, corrigés ici sans affaiblir :
  agir-boutons (« Envoyer avec l'offre » de ReponseProposee éteint d'avance par `agirMaintenant` + `PasConnectee`,
  inventorié, 2 mutations) ; numeros-clenum (`cleNum` des deux côtés dans publierSeul.js) ; vendeur-generaliste
  (« semelle très usée » ⇒ « usure marquée » dans les 5 langues ; PERMIS nommés : `na.guide.semelle` montré pour une
  chaussure seulement, `DETAILS_VUS`, mot-clé « pointure » d'une catégorie chaussure) ; cloisonnement (chez O seulement,
  la lecture du verdict `vrm_ia_banc`, projection `verdicts`) ; visuels-reseaux R8 (cherché dans tout le tableau
  SYNC_KEYS, plus dans ses 400 premiers caractères) ; revue-fin B113 (le bloc `mode=banc` du propriétaire retiré avant la
  recherche, comme `depsIaEnLigne`). Reste rouge sous `--prouve` de vendeur-generaliste : la mutation « sur leurs cartons »
  introuvable (texte retiré le 11 déc., déjà ainsi dans le train 6).
