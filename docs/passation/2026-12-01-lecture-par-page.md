# 1er déc. 2026 — « Aucune requête directe à Vinted » : ce qui passe déjà par la page, ce qui reste

Branche `claude/favoris-par-page` (extension **5.476.0**, capacité `favorispage`), bâtie sur `claude/favoris-pause-claire`
(PR #1561, 5.475.0).

## La demande

Julien, le 1er déc., après qu'on lui a dit que la file des favoris envoyait encore des `fetch` depuis la page vinted.fr
(« comme Vintex », 5.455) et que chaque 403 met tout en pause : **VRM ne fait plus AUCUNE requête directe à Vinted.**
Les messages aux favoris passent par la PAGE (clics et frappe). Les LECTURES aussi : ce que la page ouverte montre (DOM)
et ce que la page a reçu elle-même (capture passive). Quand l'information n'est pas à l'écran, l'extension ouvre la page
de Vinted dans son onglet de travail, comme une personne, et la lit.

## Phase 1 (cette PR) — les favoris, de bout en bout, par la page

Ce qui a été retiré du code (background.js) :

| requête faite par VRM (avant) | remplacée par |
|---|---|
| `GET api.vinted.fr/inbox-notifications/v1/notifications` (+ pages suivantes, `listeClocheJusqua`) | la cloche lue À L'ÉCRAN (`favoriOuvrir`) ; si la ligne n'est pas montrée, la page complète des notifications ouverte et défilée (`favoriListe`) ; la liste que la PAGE a reçue en défilant (inject.js, `__vrmLuPage.notifs`) dit si le favori y est (son adresse est alors ouverte) ou si la liste a été lue jusqu'à sa dernière page sans lui (« trop ancien ») — `clocheDesPagesLues` |
| `POST …/messaging/main/inquiries` (la conversation) | la ligne du favori TOUCHÉE (ou son adresse native ouverte) : c'est la page qui ouvre la conversation |
| `GET …/messaging/main/conversations/{uuid}`, `GET /api/v2/conversations/{n°}`, `GET …/escrow-orders/{n°}` | `lireConversation` : la conversation MONTRÉE dans l'onglet de travail, et ce que la page a reçu pour elle (capture passive) ; rien de reçu ⇒ la conversation est rouverte une fois |
| `GET /api/v2/transactions/{tx}` (le prix, l'article) | la transaction que la page a reçue (capture passive), sinon SON dressing frais, sinon `lireArticle` : la page de l'annonce ouverte et le prix MONTRÉ lu |
| `GET /api/v2/items/{id}`, page publique de l'annonce tirée par `fetch` | `lireArticle` (prix montré) |
| `POST /api/v2/transactions/{tx}/offers` | « Faire une offre » de la conversation, le prix tapé, « Proposer » ; l'offre doit être VUE |
| `POST …/conversations/{uuid}/replies` | le message tapé, « Envoyer » ; « envoyé » seulement VU dans la conversation (la réponse de Vinted qui porte le texte n'est plus une preuve) |
| `GET /api/v2/authorization/check/phone_verification` | retiré (servait à nommer un 400 d'écriture par requête) |

Et :
- **« À vérifier » relu par la page** (`verifierFavorisAVerifier`, au réveil de 30 s) : la pause de Vinted finie, la
  conversation de CE favori (gardée au geste) est ROUVERTE dans l'onglet de travail et lue. Le texte montré ⇒ « C'est
  parti » ; la conversation reçue en entier sans aucun message de lui ⇒ « Pas parti » (registre effacé : envoyable à
  nouveau par SON choix) ; sinon rien n'est conclu. Une conversation par passage, 10 min entre deux relectures d'un même
  favori, budget de LECTURE, jamais pendant une pause, une vérification, « Tout arrêter » ou un envoi.
- **Ordre** : une offre demandée part TOUJOURS avant le message (sa décision du 27–28 nov.) ; le texte entier est jugé
  AVANT l'offre. La séquence « message seul » (Bleam) reste pour un favori sans offre.
- **Registre** (« jamais deux fois », 5.455.4) gardé : lu avant d'ouvrir quoi que ce soit, écrit au geste.
- **Conversation rouverte sur un autre article** de la même personne (sa décision du 27 nov.) : le message part ; jamais
  une offre ni un prix pris sur la transaction de l'autre article.
- **Pause** : un refus reçu PAR LA PAGE pendant un favori pose la même pause (règle inchangée : tout 403/429) et se dit
  « La page de Vinted a reçu un refus (…) pendant l'envoi d'un message aux favoris » ; « Pourquoi ? » dit toujours
  « VRM envoie par la page de Vinted (clics et frappe), jamais par ses propres requêtes ».
- Garde-fous inchangés : compte de l'onglet relu juste avant chaque geste, plafonds réservés d'avance (15/h, 50/h,
  jour, SA cadence), rythme au hasard 20–60 s, captcha ⇒ arrêt, une chose à la fois (file des gestes puis file Vinted),
  bail de la tentative revérifié AU MOMENT où le geste part.

Preuves : `scripts/audit-favoris-par-page.cjs` (33 vérifs ; vrai background.js + vrais inject.js et vrm-formulaire.js
dans Chromium ; 21 rouges sur le code d'avant `--racine` ; 11 mutations rouges `--prouve`), audits des favoris mis à la
page (la fausse page `scripts/_fausse-page-vinted.cjs` marque `parPage` chaque requête qu'elle envoie et sait la nouvelle
messagerie), bancs `favoris-envoi-direct` (le panneau : aucune requête de VRM pendant l'envoi) et `favoris-pause-claire`
(W5 : « Pourquoi ? » dit « par la page »).

## Phase 2 — l'inventaire de ce qui reste (rien n'est changé ici)

Toutes passent par la file Vinted (`requeteVinted`, une à la fois, pause sur tout 403/429). « Coût » = ce que la version
par la page coûterait en plus (temps, onglet de travail, fragilité) — mesuré ou estimé, dit comme tel.

| # | où (background.js) | ce que VRM demande aujourd'hui | quand | remplacement par la page | coût |
|---|---|---|---|---|---|
| 1 | `pageActiveFetch` / `runActiveUnPassage`, `activeFetchActiveAccount`, `fetchAllOrders(Cookie)` | profil `users/current`, dressing `wardrobe/{id}/items`, ventes/achats `my_orders`, boîte `inbox` | la moisson de fond (à chaque visite, réveils) | la capture passive existe déjà (inject.js range ce que la page reçoit quand IL navigue) ; pour la fraîcheur : l'onglet de travail ouvre `/member/{id}`, `/my_orders/sold`, `/inbox` et défile — la page lit, inject range | le plus gros : une page entière (2–6 s) au lieu d'un JSON ; défilement nécessaire pour les pages suivantes (onglet en arrière-plan : le navigateur peut ne pas charger la suite) ; moins de pages par heure |
| 2 | `serveurTickUn` | `inbox?page=1` toutes les 1 min 30–3 min (« mode ordinateur allumé ») | veille | garder `/inbox` ouvert dans l'onglet de travail et le RECHARGER à la même cadence ; capture passive | une page rechargée par tour (plus lourd, même cadence possible) |
| 3 | `capterSuivisAchats`, `capterSuivisRetours`, `capterDatesVersementUn`, `capterPreuvesVente` | `transactions/{tx}` (suivi, date de versement, preuve de vente) | lectures de fond bornées | ouvrir la conversation de la transaction (`lireConversation`, déjà écrit en 5.476) : la page lit sa transaction ; à MESURER : la page relit-elle `transactions/{tx}` d'elle-même ? sinon la page de la commande | une conversation par transaction (≈ 3 s), le n° de conversation doit être connu (souvent déjà rangé) |
| 4 | `capterConfirmations`, `capterRetraits`, `relireOffre`, `convDeTransaction`, `repondreOffreInterface`, `contreOffreVintedMain`, `offreVintedMain` | `conversations/{id}` (relue avant d'accepter / contre-offrir, codes de retrait) | sur SON toucher (offres) ou en fond | `lireConversation` (5.476), déjà prêt : la conversation est de toute façon ouverte pour le geste qui suit | faible : la page est ouverte pour le geste ; +1 s pour attendre ce qu'elle reçoit |
| 5 | republication et prix : `lireAnnonceRepub`, `reprendreRepub`, `apprendreRecetteVinted`, `recreerVinted`, `publierBrouillon`, `relireBrouillonRepris`, `finRepubBrouillon`, `lireVerifAnnonce`, `baisserPrixVinted`, `couleursConnues` | `item_upload/items/{id}`, `item_upload/colors` | republier, baisser un prix, vérifier | ouvrir `/items/{id}/edit` dans l'onglet de travail : la page du formulaire lit d'elle-même `item_upload/items/{id}` (capture passive) ; la plupart de ces lectures précèdent un geste qui ouvre déjà ce formulaire | moyen : une page de formulaire (3–5 s) par lecture isolée ; nul quand le geste suit |
| 6 | `noteAcheteurLue`, `capterAvis` | `users/{id}` (note de l'acheteur), `user_feedbacks` | avant une offre auto, relance | ouvrir `/member/{id}` (la note est affichée) ou lire la note montrée dans la conversation | une page de profil par acheteur (mémo 7 j déjà en place) |
| 7 | `lecteurPublic` → `relireAnnoncesAutresComptes` | dressings PUBLICS de ses autres comptes | relecture des autres comptes | ouvrir leur page `/member/{id}` (publique) dans l'onglet de travail et défiler | comme 1 (pages entières, défilement) |
| 8 | `capterReleves` | relevés / porte-monnaie | lecture de l'argent | ouvrir `/wallet/…` ; capture passive | une page par relevé |
| 9 | `lireLabelVinted` | le bordereau (PDF) | après « générer » | le bouton « Télécharger » de la conversation (la page charge le PDF, `maybeCaptureLabel` le capte déjà) | un clic, une page |
| 10 | `adresseVendeur` (`vintedSend` GET) | `user_addresses` | avant un bordereau | la page des réglages d'adresse, ou le formulaire d'envoi qui la montre | une page |
| 11 | `importerHistoriqueUn`, `importerAnnonces` | `my_orders`, `wardrobe` (import du passé) | sur SON clic | comme 1, page après page en défilant | long (plusieurs minutes) ; acceptable sur son clic |
| 12 | `executerPourAppCoeur` (`vintedGet(msg.endpoint)`) | une lecture demandée par l'app | sur SON toucher dans l'app | au cas par cas selon l'adresse (les gestes de l'app passent déjà par `peutAgir` / la page) | selon le cas |
| 13 | `lirePageFavoris` | pages des notifications (« compléter la liste des favoris » dans l'app) | sur SON toucher | la page des notifications ouverte et défilée dans l'onglet de travail ; inject.js range ce qu'elle reçoit (`storeHarvest` « notifications » existe déjà) | la suite peut ne pas se charger dans un onglet en arrière-plan ; à essayer chez lui |
| 14 | `empreintesUnTour`, `marquesUnTour`, `verifFineUnTour` (famille `image`) | les PHOTOS sur le CDN `images*.vinted.net` | lectures de photos | ce ne sont pas des appels à l'API ; lire les pixels d'une image AFFICHÉE dans la page est impossible (image d'une autre origine : le canvas est « souillé ») — à garder tel quel, ou à arrêter | le seul cas sans remplacement par la page |
| 15 | inject.js `CANCALE_VINTED_REQ` (Orion iPhone) | le relais des lectures ci-dessus pour un navigateur sans `scripting` | Orion | disparaît avec 1–13 | — |

Ordre conseillé : 4 (déjà prêt) → 5 (le formulaire est déjà ouvert pour le geste) → 3 → 9 → 6 → 2 → 1, 7, 11 (les plus lourds,
à mesurer chez lui d'abord : vitesse et chargement des listes dans un onglet en arrière-plan) ; 14 : sa décision.

## Ce qui est SUPPOSÉ (jamais vu chez lui)

- Que la page de Vinted relise d'elle-même la conversation qu'elle montre (`GET …/conversations/{uuid}`) : mesuré le 23 nov.
  (relevé passif) ; si elle ne la relit pas, la conversation est rouverte une fois, puis rien ne part (« conversation pas
  vérifiée »).
- Que la page de la conversation lise la transaction : pas mesuré. Sinon le prix vient du dressing frais, puis de la page
  de l'annonce (`[data-testid="item-price"]`, sinon les méta `itemprop`) — sélecteurs à confirmer chez lui.
- Que la page des notifications reçoive sa liste par `…/inbox-notifications/v1/notifications?page=N` en défilant.

## Geste de Julien

Installer 5.476.0 (remplacer le dossier, ⟳ dans chaque Chrome). Lancer un petit envoi (2–3 favoris) en regardant l'onglet
de travail : la cloche, la conversation, l'offre tapée, le message tapé.
