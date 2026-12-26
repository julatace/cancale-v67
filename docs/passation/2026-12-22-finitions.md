# 22 déc. — Finitions : glisser à une main, notifications utiles, question à une semaine

> **24 déc. — fusion dans le train 7 (`claude/oublis-22dec-b-24dec`)** : tout le lot est repris (glisser, notifications, « Un article
> dort », flux de Vinted, e-mail en secours, feuilles qui s'ouvrent seules, regard revendeur, centre-notifs) **sauf §3 « La question
> à une semaine »** : le train porte déjà la même question, livrée par le lot admin-stats (`src/admin/QuestionSemaine.jsx`,
> `src/admin/retourSemaine.js`, ligne `vrm_retour_semaine`, onglet Retours de l'Administration, banc `admin-stats`). Garder les deux
> aurait posé deux fois la même question au même vendeur. Retirés : `api/_lib/question-semaine.js`, `src/questionSemaine/`,
> la route `mode=question`, `audit-question-semaine.cjs`, le banc `finitions-22dec.cjs` (il ne jugeait que cette question), les clés `qs.*`.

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

### 5. L'extension source, l'e-mail en secours, « les mêmes notifs que Vinted » (décision de Julien, 19 h)

Julien : « tout ce qui arrive dans Vinted et qui est capté par l'extension doit être notifié ; on se base sur les mails si
l'extension est éteinte » ; « pas besoin d'être identique, mais sobres, claires ».

**L'e-mail n'est que le secours** (`api/_lib/extension-allumee.js`, règle existante du 19 déc. ÉTENDUE aux ventes) :
présence de l'extension fraîche (< 4 min) qui porte CE compte et SON réglage « ventes » allumé ⇒ l'e-mail de vente se tait
(il est rangé quand même) ; éteinte ou « pas su » ⇒ il sonne. Les deux voies réservent la MÊME clé (`sale-tx{tx}`) dans
`push_dedup` avant d'envoyer : e-mail puis extension, ou l'inverse ⇒ une seule notification. **Sans n° de transaction**
(identité inconnue — mesuré : 25 e-mails de vente sur 108 en 60 jours) : l'e-mail ne sonne que si l'extension est
PROUVÉE éteinte (rien d'autre ne pourrait sonner) ; allumée ou pas su ⇒ rien. Offres et messages : déjà ainsi depuis le
19 déc. Le résumé du soir compte les colis par identité (`aDireCeSoir`, `colisVintedDuSoir` par tx) : une vente n'y
apparaît pas deux fois (vérifié dans le code, inchangé).

**Le flux de notifications de Vinted** (`harvest_{uid}_notifications`, déjà capté par l'extension, aucune version
d'extension à monter) : mesuré sur la vraie base (lecture seule, formes et comptes seulement) — `entry_type` 20, 30, 40, 50,
200, 290, 295, 300. Ventes, offres, messages, colis et argent ne passent PAS par ce flux : ils ont leurs voies (table).
`api/_lib/vinted-flux.js` (règle pure) + `api/_lib/vinted-flux-notif.js` (lecture, réservation, envoi) au passage de 15 min
du cron (`moment=groupe`, `passageFluxVinted` : seuls les vendeurs qui ont allumé un type, filtrés par la base). Un interrupteur par type (Réglages → Notifications, « Les notifications de Vinted »),
**tous éteints par défaut**. Une notification par identité (son `id` ; un favori : article + membre) ; la 1re lecture d'un
compte ne sonne jamais ; favoris : un résumé par heure au plus ; « laisser une évaluation » (290/295) **jamais** (refusé le
11 oct.).

**Écriture sobre** : titre = le nom du type (jamais « Vinted »), corps = la phrase de l'événement (le texte de Vinted,
nettoyé, sans son « ! » final), suffixe « · compte X » seulement s'il a plusieurs comptes, « · N°12 » si le N° de SON
article est connu (par l'identifiant d'annonce) ; ≤ 90 caractères (coupé à un mot, jamais le suffixe) ; aucun emoji ni
« ! » ajouté (ceux de l'acheteur restent). Un message qui porte un lien hors des domaines connus (Vinted, transporteurs)
commence par « ⚠️ Lien suspect, n'ouvre pas » (veille et e-mail ; ce n'est pas la détection d'arnaques du lot
`ia-trois-idees-22dec`, qui n'est pas recalculée ici). `lireMontant` lit le NOMBRE (« 28.00 € », « 65,00 € », « € 30,00 »).

| format Vinted | type VRM | champ machine déclencheur | état |
|---|---|---|---|
| 1 Message | message | conversation : dernier message | existait (push-capte) + lien suspect |
| 2 Offre reçue | offre | offer_request_id + montant | existait (push-capte) |
| 3 Article vendu | vente | transaction (status_title, tx) | existait ; e-mail = secours |
| 4 Bordereau prêt | poster | bordereau / e-mail du bordereau | existait |
| 5 Colis en route | envoi | frise prouvée (départ lu) | existait (suivi-envoi) |
| 6 Au point relais (acheteur doit retirer) | envoi | ligne transporteur « disponible » | existait |
| 7 Reçu par l'acheteur | envoi | « retiré » / « Commande livrée » | existait |
| 8 Argent dans le porte-monnaie | argent | transaction finalisée (450) | existait |
| 9 Suivi dès l'expédition | achat ou vente | côté + statut de la transaction | à faire |
| 10 Merci de ton achat | — | commande achetée | refusé (aucune action) |
| 11 Commande en route (achat) | achat | suivi transporteur de l'achat | à faire |
| 12 Achat au point relais | arrivés | preuve d'arrivée + code (identité) | existait |
| 13 Confirmer / signaler avant {date} | achat | date limite de la transaction | à faire |
| 14 Commande retournée | retour | suivi du retour | existait |
| 15 Remboursement | achat | transaction remboursée | à faire |
| 16 Ton offre déclinée | offre | offre envoyée : refusée | à faire |
| 17 Favori vendu | favoriVendu | flux entry_type 300 | **ajouté** |
| 18 Favori a baissé | baisseFavori | flux entry_type 50 | **ajouté** |
| — Ajouté à ses favoris | favoriRecu | flux entry_type 20 | **ajouté** (résumé horaire) |
| — Évaluation reçue | evaluation | flux entry_type 200 | **ajouté** |
| — Nouvel abonné | abonne | flux entry_type 30 | **ajouté** |
| — Membre suivi met en ligne | suiviEnLigne | flux entry_type 40 | **ajouté** |
| — Laisser une évaluation | — | flux entry_type 290/295 | refusé (11 oct.) |

Restent à faire (le catalogue `CATALOGUE` les tient) : 9, 11, 13, 15, 16. Les textes d'e-mail d'avant
(`api/_lib/notif-apercus.js` : « Prépare le colis… », « Accepte, refuse ou contre-propose ») portent encore un conseil :
à sobrer dans un lot à part (141 contrôles de `audit-notifs-redaction` les tiennent). Kops envoie aussi des alertes de
recherche (« 🔎 {recherche} from Kops ») : noté, pas construit.

Audit : `scripts/audit-vinted-flux.cjs` (65 verts, `--prouve` 15/15), données inventées pour chaque format, les trois
formats de montant, un message en néerlandais, la longueur, ni « ! » ni emoji ajouté.

### 6. Trouvé par le banc : la carte d'Aujourd'hui n'était jamais rendue

La maquette v4 d'Aujourd'hui (téléphone, et ordinateur dès qu'un compte existe) ne rend PAS la colonne `bas`
(`src/natif/ecrans/Aujourdhui.jsx`, commentaire du 14 déc.). La question à une semaine y était posée : elle n'apparaissait
donc jamais. Elle passe maintenant par sa prop `question`, tout en bas, posée avec les cartes (`audit-question-semaine` Q7c).
⚠️ **Même défaut, d'avant ce lot, non corrigé ici** : « Tu recommanderais VRM ? » (`QuestionAvisApp`) et la carte
« Invite un vendeur » (`CarteParrainageApp`) sont encore dans `bas` : ils ne se montrent qu'à l'ordinateur SANS compte.
À trancher (le commentaire du 14 déc. dit « reste absent (maquette v4) » : peut-être voulu pour le parrainage).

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

## 7. Frictions du « regard revendeur » confiées à cette branche (22 déc. soir)

Source : `docs/passation/2026-12-22-regard-revendeur.md` (branche `claude/regard-revendeur-22dec`). Audit
`scripts/audit-regard-revendeur-finitions.cjs` (`--prouve` : 8/8 mutations rouges), banc `scripts/bancs/regard-revendeur-finitions.cjs`
(390 tactile clair et sombre, 1512 clair et sombre, 2560).

| n° | friction | fait |
|---|---|---|
| 6 | à 390, « Imprimer les 6 bordereaux » sous la barre du bas | PAS RÉGLÉ : un collage (sticky) essayé puis retiré — le banc a mesuré qu'il remontait SUR la courbe (un ancêtre `.vrm-attente` en overflow clip : naturel 378 px, montré 312 px). Le banc garde « visible sans défiler » et « ne bouge pas s'il tient » ; reste à le remonter avec les vraies données de Karim |
| 8 | « 27 colis à vérifier · Date limite inconnue » vague, sans geste | sans date LUE : « 27 colis vendus il y a plus de 7 j » · « Pas encore partis · voir les colis » ; la ligne ouvre Colis |
| 11 | « Prix à baisser · 0 » sans geste, ovale vide à 2560 | la tuile se tait à 0 (lu) ; « pas su » reste dit (—) |
| 13 | à 2560, la ligne d'alerte s'étire | bornée à 760 px dès 1280 px (`src/natif/ordi-sobre.css`) |
| 7 | Aujourd'hui ~2 500 px, douze blocs | PAS FAIT : retirer des blocs est un choix de Julien (« Cartes d'Aujourd'hui » permet déjà d'en masquer) |
| 2 | publier depuis l'iPhone sans « + » | PAS FAIT ici |
| 15/18 | squelettes longs (À faire à 1512, Ventes à 600 articles) | PAS FAIT : à mesurer avec une base de volume |
| texte agrandi, « Reçu · mois » | — | PAS FAIT (le n° 3 « Reçu » est chez `claude/ebay-fini-22dec`) |

### Feuilles qui s'ouvrent seules (train 5)
À 390, sur Argent, « Bravo ! … compte professionnel » s'ouvrait PAR-DESSUS la Déclaration. La coque publie le nombre de feuilles
ouvertes (pile de `FermeAuRetour`, `AvecNbFeuilles` dans `src/App.jsx`) ; la carte Pro (`src/CompteProSiret.jsx`) et le bilan d'accueil
attendent qu'il soit à 0 (règle `src/feuillesSeules.js`, verrou « déjà montrée » pour ne pas se fermer sur sa propre feuille). La visite
et le parcours étaient déjà retenus par la coque ; `FeuilleArrivee` ne pose aucune feuille. Audit `audit-feuilles-seules` (6/6 mutations,
dont « deux feuilles ouvertes »), banc `compte-pro-siret` scénario `empile` (390 et 1512).

### Vérifié sur l'écran SERVI (natif), 23 déc.
Les bancs `_bt-commun` (dont `regard-revendeur-finitions`) servent l'écran natif (ils retirent `vrm_banc_dom_ancien`) ; le banc
`regard-revendeur` de l'autre branche visait `[data-sj-imprimer]`, le bouton de l'ANCIEN écran (`src/ecrans/Comptabilite.jsx`).
- **n° 6** : n'existe pas sur l'écran servi. Base de Karim (3 comptes, 600 ventes, 600 annonces, 6 bordereaux) à 390 : « Imprimer
  6 bordereaux » à 378→432 px, barre du bas à 790, à sa place (aucun collage, `.vrm-attente` n'a rien à corriger). Rien changé.
- **n° 11** (« Prix à baisser · 0 ») : la tuile existe à l'ordinateur sur l'écran servi (pas au téléphone) ; la correction y vaut, R11 vert à 1512.
- **n° 2** (« + » sur l'iPhone) : le « + » du haut a été RETIRÉ exprès par la maquette v4 23 validée par Julien (9 déc., « deux ronds au
  plus en haut ») ; publier passe par Menu → Photos ou Annonces → « + » (2 touchers). Pas de « + » ajouté : ce serait défaire sa décision.
- **Squelettes** : 600 articles, Aujourd'hui sans squelette 2 ms après le premier geste, Ventes 667 ms (390) et 1 155 ms (1512).
  (« À faire » et « Prix à baisser » existent bien à 1512 sur l'écran servi ; le banc a mesuré toute la page.) Rien à corriger.
- **Texte agrandi** (« Très grand ») : réel — le titre affichait « Aujour… » et le bouton « Imprimer 14 bordere… ». Corrigé : 3e palier
  du grand titre (`src/natif/Page.jsx`, `v4.css`), le bouton blanc passe à la ligne (`src/styles-lisible.css`). Banc R14.
- **Feuilles empilées** : scénario `empile` sur l'écran servi 8/8 ; sur le code d'avant (`git archive 7a8b685bc2`) 0/8 (deux feuilles
  ouvertes, `pile n=2`).
- **Banc centre-notifs** : remis au Paramètres actuel (tuile « Notifications », puis la rangée) et à la cloche de la barre du haut.
  Les contrôles de la cloche suivent le CHEMIN RÉEL (`ouvrirCentre`) : à l'ordinateur la cloche de la barre du haut (écrans autres
  qu'Aujourd'hui ; le banc part d'Annonces), au téléphone Menu (rond grille) → Paramètres → Notifications → « Notifications envoyées ».
  F11 était une fiction du banc (la ligne `push_prefs` servie ne gardait pas ce qui avait été écrit ; l'app pose chaque réglage sur la
  ligne RELUE) ; les réglages à 390 tombaient sur une copie cachée (clic tenu 30 s) : le banc touche ce qui se voit.
  **23 déc., décision du coordinateur (réversible, Julien prévenu)** : au téléphone le rond grille porte le nombre de non-lues (pastille
  sobre, rien à 0 ni pas su, `useNbNotifsNonLues`, même source que la cloche) et « Notifications · N » est en tête du Menu (2 touchers).
  A1 vert à 390 sans toucher au contrôle ; audit R2b + 3 mutations. Banc : 164 ✅ sur un tour complet ; à 1512 sombre, la sous-page
  de réglages s'est rechargée (« Chargement… ») en FIN de deux tours complets, vert rejoué seul deux fois (`CN_LARGEURS`, `CN_THEMES`).
  Contre-épreuve (même jour) : 3 tours complets sur le code d'avant la pastille (`git archive df499fe362` + le banc actuel) et 3 après,
  machine moins chargée : avant 164/2 ×3 (les deux A1 à 390, la pastille n'existant pas), après 166/0 ×3 ; le rechargement de 1512 sombre
  n'est revenu dans AUCUN des six. Il n'est apparu que pendant que d'autres bancs tournaient en même temps sur la machine : pas imputable
  à la pastille ; cause exacte non prouvée (à surveiller si le rouge revient).
