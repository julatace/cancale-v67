# 17 déc. — « Capte absolument tout » : inventaire, puis capture passive de ce qui manquait

Julien, 17 déc. : « je veux vraiment que l'extension capte absolument tout… du simple favori, de l'évaluation d'un
membre, absolument tout ». Et : pourquoi ce n'est pas le cas aujourd'hui ?

## Comment l'inventaire a été fait

- Le code : `vinted-sync-extension/inject.js` (`HARVEST`, `matchHarvest`, les mécanismes « appris » : boîte 5.676,
  recettes de relevés, configuration distante des commandes), `background.js` (`storeHarvest`, lectures actives).
- La vraie base, **en lecture seule, par projection** : les clés `harvest_{uid}_seen_urls` (le mouchard des chemins que
  la PAGE appelle, chemin + méthode + statut, jamais le contenu) et la liste des sortes de lignes `harvest_*` rangées.
  Rien n'a été écrit en base.

## Inventaire (vinted.fr) — avant ce lot

| donnée | adresse(s) que la page appelle (mesurée dans `seen_urls`) | captée ? | ligne Supabase | montrée ? | sinon, pourquoi |
|---|---|---|---|---|---|
| Ses annonces (dressing) | `/api/v2/wardrobe/{id}/items` | oui (passif + lecture active) | `harvest_{uid}_listings` | oui | iPhone/Orion « — annonces » : chantier de l'agent `extension-coherente` (pas dupliqué ici) |
| Détail d'un article | `/api/v2/items/{id}` | oui | `harvest_{uid}_item_{id}` | oui (fiche, republier) | — |
| Ventes / achats (commandes) | `/api/v2/my_orders` (404 depuis le 23 nov.), `/escrow-orders/api/v2/current-user/escrow-orders` | oui | `harvest_{uid}_orders_sold` / `_orders_purchased`, `forme_escrow_*` | oui | — |
| Transactions | `/api/v2/transactions/{id}` | oui | `harvest_{uid}_txn_{id}` | oui | — |
| Bordereaux | `/api/v2/shipments/{id}/label_url`, `…/label_options` | oui | `harvest_{uid}_label_{tx}` | oui | — |
| Suivi, code de retrait | `/api/v2/transactions/{id}/shipment/journey_summary`, `…/parcel_collection_code` | oui | `harvest_{uid}_suivi_{id}` | oui | — |
| Favoris reçus (qui, quand) | `/inbox-notifications/v1/notifications` (la cloche) | oui | `harvest_{uid}_notifications`, `harvest_{uid}_favoris_archive` | oui (Favoris) | Vinted ne le dit QUE par la cloche ; le nombre par article vient du dressing (`favourite_count`) |
| Notifications (cloche) | `/inbox-notifications/v1/notifications` | oui | `harvest_{uid}_notifications` | oui | — |
| Messages, boîte | `/api/v2/inbox` (404 depuis le 14 déc.), `/api/v2/conversations/{id}`, nouvelle messagerie | oui (boîte apprise 5.676) | `harvest_{uid}_inbox`, `harvest_{uid}_conv_{id}` | oui | panne du 14 déc. réglée par la boîte apprise (geste : ouvrir ses messages une fois) |
| Offres | dans les conversations ; `/api/v2/transactions/{id}/offers/seller_options` | oui (dans `conv_*`) | `harvest_{uid}_conv_{id}` | oui (Offres) | `seller_options` = des options d'écran, pas une offre |
| **Évaluations reçues** | `/api/v2/user_feedbacks`, `/api/v2/user_feedbacks/summary` | **en partie** : 1 page de 20, une lecture active par 24 h | `harvest_{uid}_feedbacks` | oui (Santé des comptes, Statistiques) | **jamais codé en passif** : ce que la page charge (pages 2, 3…, le résumé) était perdu |
| Évaluations laissées par lui | `POST …/user_feedbacks` (son geste) | oui (forme de l'écriture) | `harvest_{uid}_wreq_*` | non | Vinted ne charge pas de liste « laissées » : aucune adresse vue |
| **Abonnés** | profil (`followers_count`) ; liste `/api/v2/users/{id}/followers` (pas encore vue) | **nombre oui, liste non** | `harvest_{uid}_profile` | non | **jamais codé** |
| **Ses favoris à lui (articles qu'il aime)** | `/api/v2/users/{id}/items/favourites` | **non** | — | non | **jamais codé** |
| **Restrictions du compte (santé)** | `/restrictions/api/v1/user-restrictions` | **non** | — | non | **jamais codé** (hors `/api/v2`, pas dans `HARVEST`) |
| **Badges vendeur** | `/seller_insights/api/v1/seller_badges`, `…/achieved` | **non** | — | non | **jamais codé** |
| Porte-monnaie, factures, boosts | `/api/v2/wallet/invoices/current` | oui | `harvest_{uid}_billing` | oui (Argent) | — |
| Versements | `/api/v2/users/{id}/payouts` | oui (recette apprise de sa navigation) | `harvest_{uid}_releve_*`, `_versement_*` | oui | — |
| Profil, état du compte | `/api/v2/users/current` | oui | `harvest_{uid}_profile` | oui | — |
| Litiges | `/api/v2/complaints`, `/api/v2/complaints/{id}` | oui | `harvest_{uid}_complaints`, `_litige_{id}` | oui | — |
| Compteurs de messages | `/api/v2/conversations/stats` | non | — | non | sans intérêt (la boîte porte les non-lus) |

**Pourquoi tout n'était pas capté** (en une phrase chacun) :
1. Les sortes en gras n'ont **jamais été codées** : `HARVEST` ne connaissait pas leurs adresses (deux vivent hors
   `/api/v2`), la réponse passait sous les yeux de l'extension sans être gardée.
2. Les évaluations n'étaient lues **qu'activement**, une page par 24 h (budget de LECTURE, §3) — et cette lecture
   **réécrivait** la ligne avec ses 20 avis seulement.
3. Les messages : Vinted a changé d'adresse le 14 déc. (réglé en 5.676, boîte apprise).
4. L'arrêt « modération » (≤ 5.683) arrêtait VRM sur une fausse déduction ; retiré en 5.683 (décision du 17 déc.).
5. iPhone/Orion « — annonces » : chantier en cours de l'agent `claude/extension-coherente-17dec`, non dupliqué.

## Ce que ce lot ajoute (extension 5.692.0, `captetout`)

Capture **passive** — aucune requête de plus : la réponse que la page vinted.fr a reçue d'elle-même (GET, 2xx), lue par
l'interception existante, rangée au nom du compte de l'onglet.

| donnée | adresse reconnue | ligne | règles |
|---|---|---|---|
| Évaluations reçues, toutes les pages vues | `/api/v\d+/user_feedbacks?…user_id={son profil}` | `harvest_{uid}_feedbacks` (fusion par `id`) | seulement SON profil (jamais celui d'un autre membre) ; fusion qui ne rétrécit jamais ; lecture ratée ⇒ rien écrit ; la lecture active du jour fusionne aussi (elle n'efface plus les pages vues) |
| Résumé des évaluations | `/api/v\d+/user_feedbacks/summary?user_id={son profil}` | `harvest_{uid}_feedbacks` (`payload.summary`) | nombres et textes courts seulement |
| Abonnés | `/api/v\d+/users/{son profil}/followers` | `harvest_{uid}_abonnes` | id + pseudo ; fusion ; total de Vinted gardé |
| Ses favoris | `/api/v\d+/users/{son profil}/items/favourites` | `harvest_{uid}_mesfavoris` | id, titre, prix, lien ; liste complète ⇒ remplace, partielle ⇒ fusion |
| Restrictions du compte | `/restrictions/api/v\d+/user-restrictions` | `harvest_{uid}_restrictions` | réponse élaguée (profondeur, longueurs) ; nombre lu seulement si une liste est trouvée, sinon « — » |
| Badges vendeur | `/seller_insights/api/v\d+/seller_badges` (`/achieved`) | `harvest_{uid}_badges`, `harvest_{uid}_badges_obtenus` | élaguée, comme ci-dessus |

Dans l'app : Santé des comptes (Paramètres → Mes comptes, Statistiques) déplie « Vu sur Vinted » : évaluations
captées, abonnés, favoris, restrictions, badges — « — » quand rien n'a été lu.

## Décision de Julien (17 déc., « que l'extension capte absolument tout et que tout soit parfait »)

Les deux points ouverts sont tranchés « oui », dans ces bornes (construit) :

1. **La suite de SES données, lue activement dans le budget** (`capterSuiteCompte`, après `capterAvis` à chaque visite) :
   toutes les pages de ses évaluations reçues (l'adresse déjà utilisée par `capterAvis`) et la liste complète de ses
   abonnés (l'adresse **apprise** de sa page, `vrmRouteAbonnes` ; pas apprise ⇒ aucune requête). Une page par sorte et
   par visite, 15 min au moins entre deux pages, une requête à la fois (`requeteVinted`), chaque page comptée par
   `gardeLecture` (20/h, 40/h en veille rapide), arrêt à la vérification / 403 / 429, compte de l'onglet ; curseur
   `vrmCapteSuite` dans `chrome.storage.local` (reprise où elle s'était arrêtée ; liste finie ⇒ nouveau tour dans 24 h).
   L'app dit « 120 sur 340, la suite plus tard ».
2. **Les évaluations qu'il a LAISSÉES** (son écriture) : gardées en passif quand la page d'un membre les montre (auteur =
   son profil, par identifiant) dans `harvest_{uid}_avis_laisses`, avec `pour` = l'id du membre évalué. Aucune adresse
   « évaluations laissées » n'a été apprise : pas de lecture active.
3. **Les autres membres** : seulement en PASSIF, ce que la page charge quand IL ouvre le profil d'un membre (note, nombre
   d'évaluations, évaluations montrées), dans `harvest_{uid}_membres` sous l'**id** du membre (jamais son nom ni sa
   photo), 500 membres au plus. Aucun parcours, aucune requête pour eux.

App : « Vu sur Vinted » ajoute « Évaluations laissées » et « Membres vus ». La note d'un acheteur dans une vente ou une
conversation peut désormais se lire dans `membres` par son id (branchement dans ces écrans : prochain lot).

## Preuve

`scripts/audit-capte-tout.cjs` exécute le vrai `background.js` (`_fond-vm.cjs`) et lui sert des réponses de la FORME
de Vinted (données inventées) : chaque sorte est rangée, aucune requête ne part, le profil d'un autre membre est refusé,
une page partielle n'écrase pas, une lecture ratée n'écrit rien. Rouge sur le code d'avant (`--src`) et sous 10 mutations, dont « budget » (la suite lue sans passer par le budget).

## La note de l'acheteur dans Ventes et Messages (17 déc., demande du coordinateur)

- **Extension** : `rangerMembreVu` pose aussi `payload.notes[id] = { rep, n, at }` (la note seule, sans les évaluations) dans
  `harvest_{uid}_membres` — ce que l'app projette (`select=id,notes:data->payload->notes`), jamais `select=data` ni la carte `m`.
- **Règle** : `src/noteMembreVu.js` (sans dépendance) — identité = l'identifiant du membre (chiffres) ; la vente le trouve par
  SA conversation (`harvest_{uid}_conv_{conv}`, `opposite_user->>id`, scalaire) ; jamais vu ⇒ `null` ; pseudo ⇒ `null`.
- **Composant** : `src/NoteMembreVuApp.jsx` — `NoteMembreVu` (rien rendu si jamais vu) ; `NoteAcheteurOuVu` pour l'en-tête du fil
  (la note portée par la conversation, sinon celle du membre vu : le même chiffre jamais deux fois). Libellés existants `na.note*` (5 langues).
- **Câblage** : fiche v4 de Ventes, rangée « Acheteur » (téléphone : sous-titre ; ordinateur : légende du fait), par
  `r.conv` (nouveau champ du modèle, `src/ventes/modeleVentes.js`) ; l'ancienne `FicheVenteBloc` (volet des colis) aussi ;
  en-tête de conversation (téléphone et ordinateur). Une ligne vide se replie (`:empty`, `src/natif/v3.css`).
- **Preuves** : `audit-capte-tout` 61 verts (H5, N1–N12), rouge sur le code d'avant (2) et sous les mutations `notes`, `nom`
  (pseudo au lieu de l'identifiant), `jamaisvu`, `cablage`, `ventes`. Banc `scripts/bancs/note-acheteur-vu.cjs` : 12 verts
  (390/1512, clair/sombre : « ★ 4,9 · 120 évaluations » sous « Acheteur » ; membre dont seul le pseudo est une clé ⇒ rien, aucun creux),
  rouge (4/2) sur une construction sans le câblage. Captures regardées.
- `ventes-verre.cjs` était déjà rouge avant ce lot (14 rouges sur le code d'avant : l'écran v4 n'a plus ses anciens sélecteurs).
