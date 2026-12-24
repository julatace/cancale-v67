# 23 déc. 2026 — Extension 5.791.0 : « Ta semaine avec VRM » (le lundi) et « Bravo pour ta vente »

Branche `claude/ext-bravo-bilan-23dec` (partie de `claude/ext-messages-photo-23dec`, puis `origin/claude/train-ext-17-23dec` fusionné).
Numéro donné par l'agent du train extension : **5.791.0**, livré dans le **train 18** (le train 17 est fermé, sorti en 5.790.0).
Pas de PR (consigne) : le train 18 fusionne.

## Les demandes, avec ses mots

- Julien (23 déc.) : chaque lundi, dans le panneau, « cette semaine VRM a republié N articles, envoyé N messages aux favoris,
  accepté N offres… et t'a fait gagner ~X h » ; pour Gratuit et 9,99 €, le bénéfice de la semaine FLOUTÉ, sans aucun chiffre,
  et « dès 19,99 € ».
- **Décision de Julien (23 déc.), exception voulue à « pas de somme sous 19,99 »** : « Peut-être justement dans la semaine, tu
  dis une fois par exemple le chiffre d'affaires de la semaine et tu dis bah, si tu veux en savoir plus, prends l'abonnement
  à 19, un truc comme ça, tu vois. » ⇒ dans le bilan du lundi, UNE fois par semaine, le **chiffre d'affaires de la semaine est
  EN CLAIR** pour Gratuit et 9,99 €, suivi de « Pour en savoir plus (bénéfice, détail, compta), passe à 19,99 € ». Calculé
  LOCALEMENT dans l'extension sur les ventes PROUVÉES (vendu = date de vente), jamais envoyé au serveur ; ce SEUL chiffre est en
  clair ; le bénéfice et tout le reste restent floutés sans valeur réelle.
- « Bravo pour ta vente » : à une vente PROUVÉE, une petite bulle façon Dynamic Island ; « et après proposer avec un pop-up
  Dynamic Island de passer à l'abonnement supérieur, tu vois, par exemple » — DE TEMPS EN TEMPS seulement ; « C'est ça, ouais,
  faut pas spammer, faut que ça soit bien fait. »

## Ce qui est fait

### La carte du lundi (`bilanplus`) — `background.js` <bilan-lundi-fond>, `vrm-badge.js` <bilan-lundi-dessin>
- La semaine **passée** (lundi 0 h → lundi 0 h) du compte de l'onglet, avec la même règle partagée `<bilan-semaine-regle>`
  (pas touchée) : republiés, messages aux favoris, **offres acceptées** (`offre_acceptee` du journal, tous navigateurs, une
  fois chacune), ventes prouvées.
- **Temps gagné** = N × 4 min (republication) + M × 1 min (message) + K × 1 min (offre) — `BS_MINUTES`, la formule écrite
  sous « Pourquoi ? ». Une part pas sue ⇒ « au moins » ; tout pas su ⇒ « — ».
- **CA** = somme des prix (objet `{amount, currency_code}`) des commandes prouvées de la semaine, euros seulement (une autre
  devise écartée et comptée, jamais convertie), prix illisible ou liste qui ne remonte pas au lundi ⇒ « au moins », rien de
  sûr ⇒ « — » (jamais « au moins 0 € »). Gardé dans `vrmBilanLundi` (ce Chrome). **Aucune écriture ne le porte** : la ligne
  serveur `vrm_semaine_{uid}` est inchangée, la ligne de tous les jours (`bilanSemaineGarde`) n'a plus aucune somme.
- Sous 19,99 € (Gratuit, Extension, Solo, offre pas lue) : « Bénéfice de la semaine » flouté avec des **points** (`•••,•• €`,
  aucun chiffre dans le DOM), et la phrase « Pour en savoir plus (bénéfice, détail, compta), passe à {prix} » vers /tarifs.
  Au 19,99 € et plus, propriétaire, offre non exigée : ni flou ni phrase. La phrase tient lieu de la rangée « Avec … » de
  l'Accueil (une proposition par écran).
- Montrée du lundi jusqu'à SON « OK » ; « OK » est rangé au **serveur** (`vrm_bravo_{compte VRM}`.lundi[uid] = la semaine)
  puis noté dans ce Chrome (`vrmLundiVu`, plus aucune lecture). État illisible ⇒ pas de carte (jamais deux fois).
- La ligne « Cette semaine » de tous les jours (5.779) reste telle quelle (aucun second bilan).

### « Bravo pour ta vente » (`bravovente`) — <bravo-vente-fond>, <bravo-vente-dessin>
- Une vente neuve = un n° de transaction prouvé jamais vu par ce Chrome, < 48 h ; la 1re lecture d'un compte ne fait que noter.
  File `vrmBravoFile` (24 h) **sans aucun prix**. Calculée au réveil du bilan (30 min au plus).
- La bulle : pilule noire en haut au centre (fermée shadow root), s'étire (ressort `cubic-bezier(.32,.72,0,1)`), coche verte,
  s'ouvre au toucher (ou d'elle-même s'il y a une proposition), se referme seule (5 s sans proposition, 14 s avec ; survol ou
  focus la retient), Échap la ferme. `prefers-reduced-motion` : aucun étirement, fondu de 160 ms. Aucun montant pour personne.
- La proposition (`bravoDecider`, pur) : Gratuit ⇒ Extension (« Laisse VRM travailler pour toi ») ; 9,99 € ⇒ Tout VRM (« Vois ton
  bénéfice sur cette vente », bénéfice flouté sans chiffre). Jamais au 19,99 €+ (`planTout`), au propriétaire (le serveur le
  dit : `proprietaire` ajouté à `offreDeReponse`), offre non exigée ou pas lue, pendant un travail du robot (la bulle attend),
  après « Ne plus me proposer ». Au plus une par 7 jours (donc jamais deux jours de suite). 2 « Plus tard » ⇒ 30 jours de
  silence puis UNE question « Garder ces suggestions ? » (non ⇒ plus jamais ; oui ⇒ reprend, et deux « Plus tard » encore ⇒
  plus jamais). Réservée au serveur AVANT d'être dite (écriture ratée ⇒ aucune) ; décidée une fois par vente.
- Paramètres → Affichage → « Après une vente » : l'interrupteur « Suggestions d'offre après une vente » (rallumer = « reactiver »).
- La ligne serveur `vrm_bravo_{owner}` (sans montant : dernière date, refus, question, nePlus, lundi) a été validée comme
  « strict nécessaire » par l'agent ext-autonome (a4b2ffc3522fb0881).

## Coordination
- ext-autonome : sa fonction à venir s'appelle `captationComplete(uid)` ; dès qu'elle est poussée, l'écriture
  `vrm_semaine_` de `bilanSemaineTick` doit passer derrière `if (await captationComplete(uid))`. Pas encore fait ici (la
  fonction n'existe pas) — à faire par celui qui fusionne le second.
- Les prix montrés (« passe à … », « Passer à … · … ») sont le TEXTE du serveur (`etat.offre.prix`, lu chez Stripe, `prixUp6`
  du train 17) ; pas lu ⇒ le nom de l'offre seul (« passe à Tout VRM »). Aucun prix recopié (`audit-prix-extension` vert).

## Preuves
- `node scripts/audit-ext-bravo-bilan.cjs` (vrai background.js) : 54 verts ; **rouge sur l'avant** (`--src` de
  ext-messages-photo : fonctions absentes) ; `--prouve` 18/18 (7 jours, deux jours de suite, 19,99 proposé, propriétaire,
  robot ×2, pause 30 j, question reposée, « Ne plus », réservation ratée, prix dans la file, CA envoyé, CA dans la ligne de
  tous les jours, « OK » du serveur oublié, commande non prouvée, autre devise, offre comptée deux fois, 1re lecture fêtée).
- `scripts/bancs/ext-bravo-bilan.cjs` (vrai vrm-badge.js, 1512/390, clair/sombre, Gratuit/Extension/Tout VRM, réduire les
  animations) : un seul montant en clair dans la carte (le CA), bulle sans montant, étirement mesuré, `--prouve` (2e montant en
  clair, chiffre sous le flou, somme dans la bulle, flou au 19,99, pas d'étirement, étirement malgré reduced-motion, « OK » qui
  ne range rien, bulle qui ne se referme pas).
- `audit-bilan-semaine-ext`, `audit-extension-feuille`, `audit-prix-extension`, `audit-quoi-de-neuf`, `audit-coherence` (avec le
  manifeste 5.791.0).

## Ajout : la notification de fin d'un lot (23 déc., demandé par Julien au coordinateur)
Julien : « quand je fais des envois de messages aux favoris, des choses comme ça, ouais, je voudrais bien une petite notif ».
- Il y en avait déjà une (28 oct. / 19 déc.) : elle est refaite sur les règles demandées. **UNE par lot terminé** (clé
  `favoris-fin-{lot}`, appelée une fois à la transition active → finie de `terminerFile`), **aucune si rien n'est parti ni n'a
  échoué** (tout sauté, rien lu), les nombres du **bilan serveur** (`fin.bilan` = `bilanFavoris` du lot) ; sans bilan, les
  compteurs lus de la fin, jamais un « total − envoyés » deviné.
- Texte : titre « Favoris : 12 messages envoyés » (40 caractères au plus, la règle des notifications : « · 2 non envoyés » ne
  tenait pas dans le titre), corps « 2 non envoyés : texte refusé par Vinted · 1 à vérifier sur Vinted ». ✅ quand tout est parti.
- Cinq langues : `api/_lib/fin-lot-textes.js` (règles pures), sortes `finFavoris` et `finLot` de `notif-redaction.js` ; une
  série de republications commandée de l'app (`distance-notif.js` `notifierLot`) passe aussi par `finLot`.
- Porte et regroupement : `sendPushToAll` (catégorie `favoris` de `push_prefs`, allumée par défaut ; « Fin de série » de
  Réglages → Notifications range sans sonner quand tout est parti). Toucher ⇒ Messages → Favoris (le bilan).
- Pas fait ici : la fin d'une série de republications lancée DEPUIS LE PANNEAU de l'extension (atelier local, sans commande
  serveur) — le serveur ne voit pas ces lots ; il faudrait que l'extension pose un lot serveur (lot suivant).
- Preuve : `scripts/audit-fin-series.cjs` F6 (exécute la vraie `notifierFinFavoris` et `rediger`) 18 verts, `--mutations` 10/10.

## Ajout : « Ce que VRM a fait seul » (`gestesauto`, 5.791)

Julien : « quand VRM du coup fait, enfin répond à une offre ou quelque chose comme ça, bah, la personne doit être également être notifiée ».

- **Extension** (`background.js`, `<gestes-auto-push>`) : une entrée de journal `auto: true` de sorte `offre_acceptee`, `offre_refusee`, `contre_offre` ou `reponse` (hors essai) note le compte dans `vrmGestesAutoPush` (heure du DERNIER geste) ; une minute de calme ⇒ `POST /api/push { action: 'auto', uid }` (le compte seul) ; réveil manqué rattrapé au tour du bilan (30 min) ; la note reste tant que le serveur n'a pas répondu 200. L'entrée de journal porte maintenant la conversation (`c`) pour l'acceptation, le refus et la contre-offre auto.
- **Serveur** (`api/_lib/gestes-auto-notif.js`, règles pures `api/_lib/gestes-auto-textes.js`, action `auto` de `api/push.js`, aucune fonction de plus) : relit `journal_vrm_{uid}_*` du vendeur de la session (jamais ce que le corps raconte), garde les gestes `auto` de moins de 24 h pas encore dits, RÉSERVE leurs clés dans `vrm_auto_dit` (comparer-et-échanger) AVANT d'envoyer, puis UNE notification : « Offre de 35 € acceptée » · titre relu dans SA conversation ; « Contre-offre à 42 € envoyée » · « offre reçue : 30 € » ; « Offre de 20 € refusée » · « sous ton seuil de refus » ; plusieurs ⇒ « 3 offres traitées » · « 2 acceptées, 1 refusée ». Prix absent ⇒ aucun chiffre. Journal ou mémo illisible ⇒ 503, rien. Toucher ⇒ la conversation (un geste), sinon les offres.
- **Réglage** : nouvelle famille « Ce que VRM fait seul » (`automatismes`, allumée par défaut, catégorie `gesteauto`), groupe « Échanges » de Paramètres → Notifications ; aperçu et essai en 5 langues.
- **Pas couvert** (aucune trace « fait seul » prouvée à relire aujourd'hui) : la baisse de prix par règle (`regleBaisseTick` n'écrit pas d'entrée `auto` au journal), les offres aux favoris (déjà dites par la fin de lot « Favoris ») et l'offre aux observateurs eBay (serveur). À brancher en ajoutant une entrée de journal `auto` à ces gestes, puis la sorte dans `SORTES_AUTO`.
- **Preuves** : `node scripts/audit-gestes-auto-notif.cjs` (18 verts, exécute la vraie route et le vrai `background.js`), `--mutations` 12/12 rouges.

### Trous fermés dans le même lot (coordination, 23 déc. soir)

- **Séries de l'atelier « Republier » du panneau** (Julien : « pareil pour les séries de republication ») : `atelierDireFin` (`<atelier-fin-notif>`, background.js) écrit UNE entrée `repub_serie` (n = paires relues en ligne, m = le reste, `code:` + `num:` de la paire arrêtée) quand la série est finie ou arrêtée ET qu'aucune paire n'est en cours ni en mise en ligne programmée (la dernière mise en ligne dit la fin) ; une fois par issue (`finDite`). Le serveur (`notifierSeries`) en fait la notification de fin de lot (sorte `finLot`, même interrupteur `finSeries.repetitions`). « Arrêter » touché par lui ne notifie pas (son geste du moment).
- **Baisse de prix par RÈGLE** : `journalCommande` marque `auto: true` (+ `num:`) l'entrée `baisse_prix` d'une baisse de la règle (`msg.auto`, posé par `prixAttExecuter` pour la source « regle » seule) ; `baisse_prix` entre dans `SORTES_AUTO` : « Prix baissé à 42 € » · « N° 12 · avant : 45 € » ; plusieurs : « 2 prix baissés » · « N° 12, N° 14 ». Le prix est celui RELU (`r.prixVu`). Pas de titre : aucune ligne serveur ne porte le titre d'une annonce sans lire un dressing entier.
- **Moteur eBay (serveur)** : `passageAutomatismesEbay({ notifierGestes })` remet le journal du moteur de chaque vendeur à `notifierGestesEbay` (api/ship-reminders.js, `contexteVendeur`) : offre aux observateurs (« Offre à 38 € envoyée » · « à 3 observateurs eBay · N° 12 »), contre-offre par palier, baisse ; état « fait » seulement, même registre `vrm_auto_dit` (clés `ebay:…`) ; montant seulement en euros (le moteur note maintenant `devise`).
- **audit-arret-push** était rouge après 22 h (la route ne sonne pas la nuit et prenait l'heure réelle) : le temps du banc part de midi (Paris) et avance au rythme réel ; les essais du vrai `background.js` gardent l'heure réelle ; la nuit reste jugée par S11 (mutation « nuit » rouge, 12/12) ; posé à 23 h 30, le banc redevient rouge (preuve que l'heure décide).
- **Preuves** : `audit-gestes-auto-notif` 30 verts, `--mutations` 23/23 ; `audit-arret-push` 23 verts, 12/12 ; `audit-regles-auto` vert.
