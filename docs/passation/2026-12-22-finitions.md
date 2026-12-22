# 22 déc. — Finitions : glisser à une main, notifications utiles, question à une semaine

Branche `claude/finitions-22dec` (aucune fusion dans `main`). Les trois dernières idées de la passation géante du matin
(`2026-12-22-passation-geante.md` §2, « Idées proposées à Julien »), lancées par Julien (« lance tout »).

## Ce qui existait déjà (vérifié avant de coder)

- **Glisser** : TROIS implémentations. `src/LigneGlissable.jsx` (11 nov., anciens écrans : Ventes « Imprimer », À retirer
  « Retiré / Le code », Qui dorment « Baisser / Agir » ; bord gauche déjà réservé), `src/natif/Rangee.jsx` (les écrans
  natifs d'aujourd'hui : Ventes « Imprimer » franc, « Déposé », « Photo du colis », « Où est-elle ? », En route « Suivre »,
  Achats, réglages…) et `RangeeArticle` (`src/natif/ecrans/AnnoncesCartes.jsx` : « Baisser », « Republier », « Plus »).
  Les deux dernières n'avaient **ni le bord d'iOS, ni la reprise en plein vol** ; RangeeArticle n'avait ni `pan-y` ni le
  mouvement réduit.
- **Notifications** : l'écran « Tes notifications » (20 déc., `src/notifications/ChoixNotifs.jsx`) a déjà un interrupteur
  par type, un aperçu d'écran verrouillé et « Tester ». Le dédoublonnage existait par « objet + JOUR » (`cleDuJour`) :
  la même vente relue après minuit pouvait resonner.
- **« Marquer vu »** : déjà automatique (`src/vu/`, une rangée visible 1 s est vue). Aucun geste ajouté : il ferait doublon.

## Ce qui est livré

### 1. Glisser comme sur iPhone — `src/natif/balayage.js` (une règle, pure)
- Bord gauche 24 px au retour arrière d'iOS (la souris n'a pas de bord) ; sens décidé après 10 px, horizontal si
  |dx| > 1,4 |dy|, sinon défilement ; **reprise en plein vol** (la rangée part de sa position VISIBLE, matrice calculée) ;
  relâcher : 60 % ⇒ l'action franche, coup sec (0,35 px/ms) ⇒ ouvre/referme, sinon la moitié ; `pointercancel` ⇒ rien.
- Appliquée à `Rangee` (tous les écrans natifs) et à `RangeeArticle` (Annonces), qui gagne `touch-action: pan-y` et le
  mouvement réduit. Vibration courte quand l'action franche part (Android ; iOS l'ignore).
- Annonces : **« Sur Vinted »** au glisser quand l'article est en ligne sur UN seul site (lien bâti sur l'identifiant,
  `lienAnnonce`, jamais Vestiaire qui n'a pas de page par identifiant), au plus 3 actions.
- **Réversible ou confirmé** : `scripts/audit-balayage-ios.cjs` B6 classe chaque action franche de l'app (imprimer,
  récupérer le bordereau eBay, suivre : sans risque ; réintégrer, masquer, fait/pas encore : annulables). Une action
  franche nouvelle et non classée ⇒ rouge.

### 2. Notifications utiles seulement
**Inventaire — notifications push** (familles de `api/_lib/notif-textes.js`, chacune un interrupteur dans « Tes notifications ») :

| famille | catégories (émetteurs) | événement ou rappel |
|---|---|---|
| Ventes | `vente` (e-mails Vinted, extension, eBay), `argent` | événement |
| Double vente | `doublevente` (retirer ailleurs) | urgent, par jour |
| Offres | `offre`, `offremini` | événement |
| Messages | `message`, `action`, `favoris` | événement (nommé) / par jour |
| Colis à poster (date limite) | `expedier` (rappel du matin `ship-reminder`) | rappel |
| Codes de retrait | `colis` (retrait, retours) | événement / rappel du jour |
| Colis en danger | `colisdanger` | veille et jour J |
| Suivi de tes envois | `envoi` | événement par étape |
| Pannes et arrêts (extension à mettre à jour) | `capture` (vérification Vinted, compte déconnecté, extension trop ancienne, geste à distance) | par jour |
| Nouveau compte relié | `compte` | événement |
| Avis négatif | `avis` | événement |
| Rappels | `soir`, `urssaf`, `facture`, `seuil`, `relecture`, `lbcsuppression`, `essouffle` (éteint), `baisse`, `enligne`, `rappel`, `abonnement` | rappel |
| Bilan du dimanche | `bilan` | rappel |
| Alertes d'achat eBay | `alerteebay` | événement |
| Coucous | `coucou` | événement |
| Jamais envoyées | `suivi`, `achat`, `favori`, `agentebay` (retirées), `veille` (contrôle interne, silencieux), `moderation` (retirée le 17 déc.) | — |

**Inventaire — e-mails** (aucun n'est un rappel refusé le 11 oct.) : cycle d'abonnement (`api/_lib/cycle-mails.js` : bienvenue,
essai J-3/J-1/fini, paiement échoué/en attente, accès en aperçu, carte qui expire, reçu, résiliation, « tes données sont là »),
relances d'essai (`relances-essai.js`, désinscription en un clic), rappel avant prélèvement (`rappel-prelevement.js`), « Ta
semaine » du lundi (`bilan-semaine-mail.js`, désinscription + réglage), nouvel appareil (`appareil-nouveau.js`, sécurité),
factures Pro à SES acheteurs (`factures-auto.js`, `facture-pro.js`), suppression différée du compte, clients partis (avis à
11 mois), e-mail d'essai (sur SON toucher), sondes /statut (propriétaire). Chacun a sa clé dans un registre (une fois).

**Changements** :
- **Un événement n'a pas de jour** (`api/_lib/notif-groupe.js`, `estEvenement`) : quand l'émetteur nomme l'objet (`cle`)
  hors des familles de rappel (`rappels`, `bilan`, `pannes`), ou qu'une vente / un compte / un avis / un coucou / une étape
  d'envoi porte l'étiquette de son objet, la clé d'idempotence perd le jour (`evt|…`) : relu le lendemain, il ne resonne
  pas. Un message sans identité garde « objet + jour ». Mémoire : la cloche (150 entrées, 30 jours).
- « Pannes et arrêts » dit maintenant « Vinted bloque, ou extension à mettre à jour » (5 langues) : c'est là que part
  « extension trop ancienne ».
- **Défauts inchangés** : chaque type allumé par défaut est une décision datée de Julien (comptes reliés le 8 nov., bilan
  le 15 déc.…) ; « Messages » de l'extension est éteint par défaut, l'essoufflement aussi. À lui de dire s'il veut plus sobre.

### 3. La question à une semaine
- Règle : `api/_lib/question-semaine.js` (pure + lecture/écriture, clé de service, owner de la SESSION). Route
  `/api/compte?mode=question` (pas de 13ᵉ fonction). Ligne `app_data` `question_semaine` du vendeur, **scellée** (HMAC) :
  une ligne posée à la main ne compte pas et ne bloque pas la question. Aucune table, aucune migration.
- Quand : compte créé il y a 7 jours ou plus (`created_at` du service de connexion ; illisible ⇒ rien), jamais au
  propriétaire. « Plus tard » une fois ⇒ redemandée 7 jours après sans « Plus tard » ; « Non merci » ⇒ jamais ; une réponse
  ⇒ jamais ; une 2e réponse est refusée (409) ; une réponse vide n'en est pas une.
- App : carte en bas d'Aujourd'hui (`src/questionSemaine/QuestionSemaine.jsx`), deux champs de 280 caractères, « Envoyer »,
  « Plus tard » (la croix) puis « Non merci ». Administration (`TableauProprietaire`) : compteur (réponses, « aide »,
  « gêne », non merci, plus tard en attente) et la liste (date + textes, jamais un identifiant ni un e-mail).

### 4. « Un article dort » (choix de Julien, transmis en cours de lot : « alerte sur les articles qui stagnent »)
- Déjà là : la baisse intelligente (`src/baisseConseillee.js`, 15 nov.), la vue « Qui dorment » d'Annonces, « Qui dorment »
  d'eBay (`dormantesDe`), et deux notifications voisines : « N annonces s'essoufflent » (éteinte) et « Personne n'a vu cette
  annonce depuis N jours » (allumée, `baisse-notif`).
- Ajouté : le type **« Un article dort »** (Paramètres → Notifications, à côté de « s'essouffle »), **éteint par défaut**.
  Règle `src/articleDort.js`, serveur `api/_lib/dort-notif.js` (route `/api/push`, action `dort`, pas de 13ᵉ fonction),
  catégorie `dort` (famille « Rappels »).
  - Le verdict est REPRIS, jamais recalculé : Vinted = `baisseConseillee` déjà rendue par l'écran (« Baisser à 36 €
    (plancher 30 €) », « Une offre aux favoris d'abord », « Le republier d'abord ») ; eBay = `dormantesDe` (0 vente LUE,
    en euros) ⇒ « Le remettre en vente d'abord ». Le reste (offre en cours, pas en retard, au plancher, achat pas saisi) : rien.
  - Une par article (mémo serveur `vrm_dort_dit`, écrit AVANT d'envoyer), redite seulement si l'article dort encore à
    un prix plus bas (après une baisse) ; au plus une par jour, qui regroupe (« 2 articles dorment ») ; un article déjà
    dit par « Personne n'a vu cette annonce » (30 j) ne resonne pas ici.
  - Le toucher : Annonces → « Qui dorment » (`vue=dorment`), ou « Qui dorment » d'eBay (`vue=ebaydormantes`).
  - Aucun titre envoyé (identité, prix lu, N°) ; aucun prix à la mise en ligne (les deux règles parlent après 30 j).
  - Quand : Vinted, à l'ouverture d'Annonces une fois les ventes comparables lues (un appel par jour et par appareil) ;
    eBay, à la lecture de « Qui dorment » d'eBay. Rien ne tourne la nuit sans l'app (limite assumée, dite).

## Preuves
- `node scripts/audit-balayage-ios.cjs` (32 verts) · `--prouve` 10/10 mutations rouges.
- `node scripts/audit-notif-doublon.cjs` (17 verts) · `--prouve` 6/6.
- `node scripts/audit-article-dort.cjs` (29 verts, jours qui passent sur une fausse base) · `--prouve` 8/8.
- `node scripts/audit-question-semaine.cjs` (31 verts, api/compte.js exécuté sur une fausse base) · `--prouve` 12/12.
- `audit-avis-clients` adapté (la carte de la semaine se pose avant celle de l'avis). Audits notifications, traduction,
  quoi-de-neuf : verts. Banc `scripts/bancs/finitions-22dec.cjs` (390 tactile et 1512, clair et sombre).

## Geste de Julien
Allumer « Un article dort » s'il le veut (Paramètres → Notifications). Décider s'il veut des défauts de notifications plus sobres (aujourd'hui : tout allumé sauf messages de l'extension
et essoufflement).
