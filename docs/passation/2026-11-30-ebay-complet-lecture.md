# 30 nov. 2026 — eBay sans aller sur eBay : la LECTURE (`claude/ebay-complet-lecture`)

Julien, 30 nov. : « pour eBay, un vendeur professionnel puisse faire absolument tout ce qu'il désire sur VRM et
qu'il n'ait même pas besoin d'aller sur eBay… je sais même pas si j'ai fait des ventes ou quoi sur eBay. Je veux
également mes messages, je veux mes notifications, mes favoris… sur l'application j'avais des favoris et ils se
retrouvent pas du tout dans VRM… parfait, simple, efficace et nickel. »

Ce lot = tout ce qu'il faut VOIR et à quoi RÉPONDRE sans aller sur eBay (un autre lot fait la publication, les
catégories et les étiquettes). Aucune modification de l'extension. 12 fonctions `api/` (inchangé). §2.8 tenu : aucun
achat d'étiquette, aucune livraison gratuite ; §3 : aucune acceptation d'offre (la veille ne fait que lire).

## 1. Pourquoi il ne voyait pas ses ventes eBay

On n'a **pas** accès à sa base ni à son compte eBay depuis la session (le projet Supabase joignable ici n'est pas
celui de VRM ; aucune clé eBay). Trois causes trouvées DANS LE CODE, toutes corrigées ; laquelle l'a touché se lira
sur son compte (§5).

1. **La lecture ne prenait que les 50 commandes les PLUS ANCIENNES.** `getOrders` (Fulfillment API), documentation
   d'eBay : sans filtre, les commandes des 90 derniers jours, 50 par page par défaut (200 au plus), « by default,
   orders are returned according to creation date (oldest to newest) ». La relecture automatique (app ouverte, cron
   du matin et du soir) et la synchro ne lisaient QUE la page 0 (`?limit=50`). Au-delà de 50 commandes en 90 jours,
   une vente du jour n'était **jamais** lue : ni Ventes, ni Aujourd'hui, ni Colis, ni « Vendu ! ». Prouvé sur le code
   d'avant (`git archive origin/main`) : 260 commandes servies ⇒ 50 lues, la vente du jour absente (A1 rouge).
   ⇒ `api/_lib/ebay-relecture.js` : 200 par page, pages SUIVIES jusqu'au bout (au plus 5 = 1 000 commandes),
   fusionnées dans l'ordre par la même règle (`fusionPageCommandesEbay`) ; une page suivante ratée ⇒ ce qui est lu
   est rangé, la lecture se dit partielle (« au moins »). `handleSync` passe par la MÊME lecture.
2. **Une connexion refusée par eBay était invisible.** Mot de passe eBay changé, accès retiré, droit manquant :
   eBay répond `invalid_grant` (ou 401/403 sur les commandes). Le registre disait toujours « relié » (le jeton de
   renouvellement existe encore), l'app reculait en silence (10 → 60 min) et rien ne remontait.
   ⇒ chaque lecture des commandes range `ebay_connexion{suffixe}` (`okA`, `essaiA`, `raison`, `statut`, `echecs`,
   `depuis`, `lues`, `total`, `complet` — jamais un jeton ni un acheteur) ; `status` le rend par compte (`lecture`) ;
   **une carte** (Aujourd'hui, Ventes, Messages) : « eBay ne se lit plus · Touche pour reconnecter » ou « eBay ne
   répond plus · Touche pour réessayer », « Pourquoi ? » dit le geste en clair (Réglages → Comptes eBay →
   « Connecter », même compte). Règle unique `src/ebay/santeConnexion.js` : `invalid_grant` dès la 1re fois ;
   401/403 ou renouvellement raté deux fois de suite ; muet > 24 h avec 3 essais ⇒ « Réessayer » ; « pas su » ⇒ rien.
   La même règle passe la connexion en « expirée » pour `peutAgir` (aucun geste eBay ne part sur un jeton refusé).
   Une base en panne n'est pas une panne d'eBay (rien rangé) ; « aucun compte relié » ne crée aucune ligne.
3. **App fermée, eBay n'était relu que deux fois par jour.** Une vente de 10 h sonnait au mieux le soir ; un
   message, une offre, un retour eBay ne sonnaient jamais (aucune notification n'existait pour eux).
   ⇒ la veille de chaque heure (§2).

## 2. La veille eBay de chaque heure (`api/_lib/ebay-veille.js`)

Le workflow GitHub existant (`ebay-automatismes.yml`, minute 23) appelle `ship-reminders?moment=ebayauto` ; après les
automatismes, `passageVeilleEbay` visite chaque vendeur qui a une ligne de JETON eBay (`ebay_tokens`,
`ebay_tokens_{16 hex}` — jamais `ebay_tokens_acces*`/`_automatismes`, jamais le neutre), abonnement coupé ⇒ rien,
40 s par vendeur. Pour chaque compte actif, avec SON jeton, en LECTURE seule :
- les commandes (la lecture complète ci-dessus, état de la connexion rangé) — la notification « Vendu ! » EXISTANTE
  (`ventes-sites-notif.js`, passage de 15 min) les lit ensuite : **aucune seconde notification de vente** ;
- les messages des 7 derniers jours (`GetMemberMessages`) + le résumé « sans réponse » de Ma journée
  (`ebay_messages`, la même règle `resumeMessagesEbay`) ;
- les offres en attente (`GetBestOffers` Active) ;
- les retours (Post-Order `return/search`, vendeur).
Une notification par message sans réponse, offre en attente non expirée, retour ouvert NOUVEAUX : la 1re lecture
d'une sorte range tout « vu » sans sonner ; > 72 h ou sans date ⇒ silencieux ; 6 au plus par compte et par passage ;
mémo `ebay_veille{suffixe}` écrit en comparer-et-échanger AVANT l'envoi (pas écrit ⇒ rien ne part). Familles
existantes : Messages (`message`), Offres (`offre`, échéance = expiration), Ventes (`vente`, « Retour demandé sur
eBay », échéance = date de réponse). Jamais le pseudo d'un acheteur. Liens : Messages · eBay, Ventes · eBay ›
Offres, Ventes · eBay › À traiter. La réponse du cron ne porte que des nombres (`veille` dans le journal du workflow).

## 3. Messages, observateurs, favoris : ce qui existait, ce qui est ajouté

- **Messages eBay** : existaient (Messages · Tous et · eBay : lire, répondre à une question par
  `AddMemberMessageRTQ`, « Écrire à… » par `AddMemberMessageAAQToPartner`, modèles, fiche acheteur — lots du 4, 11
  et 28 nov.). Ajouté : ils sonnent (veille) et le compteur de Ma journée se met à jour app fermée.
- **Observateurs de SES annonces** : existaient (nombre par annonce, « Offre aux observateurs » sur son clic par la
  Negotiation API avec la garde de prix et le plancher, automatisme éteint par défaut — lots du 15 et 28 nov.).
  Rien changé.
- **SES favoris eBay** (« sur l'application j'avais des favoris ») : ce sont ses **objets suivis côté acheteur**.
  Ajouté : action `favoris` (Trading `GetMyeBayBuying` → `WatchList`, lecture seule) et « Mes favoris eBay » sous ses
  achats eBay (Achats · eBay) : photo, titre, prix et devise tels quels (jamais convertis), fin, enchère, lien
  eBay. Rien n'est acheté ni enchéri d'ici.
- **Offres reçues, retours, annulations, litiges** : existaient (Ventes · eBay › Offres, À traiter, Clients ›
  Suivi). Ajouté : ils sonnent.

## 4. Preuves

- `node scripts/audit-ebay-lecture.cjs` : **45/45** — les VRAIS modules contre un faux eBay et la fausse base
  PostgREST : A (260 commandes, la plus ancienne d'abord ⇒ la vente du jour lue, 2 appels de 200, page suivante en
  panne ⇒ partielle), B (`invalid_grant` ⇒ « reconnecter » rangé, sans jeton ; succès ⇒ effacé ; 403 ⇒
  « refuse-ebay », date de la dernière lecture réussie gardée ; pas relié ⇒ aucune ligne ; base en panne ⇒ rien),
  C (la carte : reconnecter / 2 fois / muet 24 h / rien / pas su / pas relié / priorité), D (veille pure :
  historique muet, nouveau seulement, une fois, eBay muet, plafond, offre expirée, GBP sans euros), E (veille câblée :
  trois notifications, aucun pseudo, liens, une fois, mémo pas écrit ⇒ rien, jeton refusé ⇒ rien lu, aucune
  écriture chez eBay), F (vendeurs visités), G (favoris), H (câblage : cron, carte montée trois fois, `status`,
  synchro). **Mutations** (`page0`, `connexion`, `historique`, `carte`, `memo`) : 5/5 rouges. **Code d'avant**
  (`git archive origin/main`) : 13 rouges sur 14, dont A1 « 50 lues, vente du jour absente ».
- `scripts/bancs/ebay-lecture.cjs` : **44/44** (390 tactile et 1512, clair et sombre ; captures regardées : la carte dans Ventes, Messages et la feuille « À régler » d'Aujourd'hui, la carte « muet », « Mes favoris eBay »). Premier passage : 4 rouges — « Réessayer » ne relisait pas un compte dont la capture était récente ⇒ il relit maintenant chaque compte sur SON toucher.
- Audits : voir la PR (route eBay 548, relecture cron, offres-auto, identité, cohérence, fonctions-api 12,
  traduction 45, quoi-de-neuf, tests).

## 5. À mesurer sur SON compte (rien de réel n'a été vu)

- **Laquelle des trois causes l'a touché** : ouvrir VRM ; si la carte « eBay ne se lit plus » apparaît, c'était la
  connexion (la reconnecter) ; sinon ouvrir eBay › Commandes › « Synchronisation par compte » : « N sur T commandes
  pour cette lecture eBay » — T > 50 confirme la cause 1.
- Le **tri** de `getOrders` (« oldest to newest ») vient de la documentation : la lecture complète est juste quel que
  soit l'ordre (toutes les pages), seule la COÛT change.
- Formes Trading/Post-Order (GetMemberMessages, GetBestOffers, return/search, WatchList) : celles de la
  documentation, déjà utilisées par les écrans existants ; une forme inconnue rend « pas su », jamais une liste vide.
- Le journal du workflow « Automatismes eBay (chaque heure) » imprime maintenant `veille` (vendeurs, comptes, lus,
  aReconnecter, poussees) : la première exécution après le déploiement dira si son compte se lit.

## 6. Gestes de Julien

1. Rien d'obligatoire. Si la carte « eBay ne se lit plus » apparaît : la toucher (Réglages → Comptes eBay →
   « Connecter », avec le même compte eBay).
2. Les notifications eBay suivent ses familles (Ventes, Offres, Messages) dans Paramètres → Notifications.
