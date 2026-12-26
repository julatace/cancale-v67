# 1er déc. 2026 — Panne des commandes : Vinted répond 404 sur `/api/v2/my_orders` (ext. 5.485.0)

## ÉTAT À LA REPRISE

- **Cause trouvée et prouvée** : ce n'est ni la route `/api/compte?mode=commandes`, ni la base, ni l'app.
  **Vinted a retiré `GET /api/v2/my_orders`** (réponse 404) le 23 nov. au matin. La moisson de l'extension
  ne lit donc plus aucune vente ni aucun achat ; elle jetait ce 404 **en silence**.
- **Livré (5.485.0)** : le 404 est vu, noté par jour, la lecture morte est mise en pause 24 h (un essai par
  jour), et la **forme** de la nouvelle liste de commandes est apprise quand la page Vinted la charge.
- **PAS livré, et pourquoi** : la lecture des commandes par une nouvelle adresse. Personne ne connaît encore
  l'adresse ni la forme de la nouvelle liste de Vinted (jamais captée). Règle §2.3 et §6 : on ne devine pas.
- **Geste de Julien** : installer 5.485.0, puis sur vinted.fr ouvrir **Mes commandes** (menu du profil →
  « Mes commandes »), onglet Ventes puis Achats, sur UN compte. La forme sera alors rangée dans
  `panel_formes_suivi.listecmd` (ou `listecmd2`) et l'adresse dans `harvest_{uid}_seen_urls`.
- **Lot suivant** : lire `panel_formes_suivi.listecmd*` et `seen_urls`, écrire la lecture par la page de la
  nouvelle liste (par n° de transaction, §5), réécrire `harvest_{uid}_orders_*` de la même forme qu'avant
  (aucun lecteur ne change : app, widget, rappels, `api/_lib/commandes-leger.js`).

## Ce qui a été mesuré (base de production, lecture seule, projections scalaires)

1. Lignes `harvest_{uid}_orders_sold|purchased` : `data->>capturedAt` le plus récent = **2026-11-23T07:13:53Z**
   (compte 3900000011) ; toutes les autres sont plus anciennes. Gros compte `390000009` (envoi léger,
   `rev` 31 / 11) : dernière écriture le 22 nov. Rien depuis, sur aucun compte.
2. Même moisson, mêmes comptes : `harvest_{uid}_profile`, `_listings`, `_inbox`, `_billing` réécrits le
   1er déc. à la même seconde (moisson dans la page, `pageActiveFetch`). La moisson tourne donc bien.
3. `harvest_{uid}_seen_urls.reponses["GET /api/v2/my_orders"]` (statut de la dernière réponse vue par la
   page, chemin seul) : **404 sur les 9 comptes lus depuis le 23 nov.** (dernier vu le 1er déc. 19:54) ;
   200 sur les comptes dont la dernière lecture est d'avant (17 et 19 nov.). Le 404 apparaît pour la
   première fois le 23 nov. (compte 39000007, 19:52).
4. `panel_diag_capture` : aucun compteur de refus de la route `commandes` (`ecriture_ratee_harvest_orders_*`
   n'a pas bougé de façon notable), et `ext_appareil_*.diag` du jour ne porte rien sur les commandes : rien
   n'était envoyé, rien ne le disait.
5. Journaux Vercel (`/api/compte`, mode commandes) : aucun appel dans la dernière heure — cohérent : la route
   n'est appelée que quand il y a des commandes lues à ranger.
6. Candidate pour la nouvelle liste : `GET /escrow-orders/api/v2/current-user/escrow-orders` (200, vue
   10 fois entre le 7 oct. et le 5 nov., chemin seul — déjà noté le 15 nov., `2026-11-15-versements-auto.md`).
   Sa forme n'a jamais été captée. Ce n'est qu'une candidate.

## Pourquoi c'était silencieux (le code d'avant)

`pageActiveFetch` lit `my_orders` DANS la page : `get()` rendait `null` sur tout statut non 2xx ;
`toutesCommandes` sortait sans rien ; `plein(out.sold, 'my_orders')` était faux ⇒ **aucune écriture, aucun
compteur**, et la même requête morte repartait à chaque visite (2 par moisson, plus la vente rapide de
90 s par `fetchAllOrders`, qui comptait un « ventes_lecture_ratee_404 » sans le distinguer d'un hoquet).

## Ce que fait 5.485.0

- `pageActiveFetch` : le statut de la 1re page de `my_orders` est gardé ; 404 ⇒ `fin[type] = 'absente'` ⇒
  `noterCommandesAbsentes(type, 404)` : `chrome.storage.local.vrmCmdAbsente[type] = { at, st }` (§4.9) et
  le compteur `lecture_commandes_absentes_{sold|purchased}`. Le préfixe `lecture_` le fait publier, DATÉ
  PAR JOUR, dans `ext_appareil_{id}.diag` (5.409) : visible en base sans rien ajouter.
- Pendant 24 h, ce type n'est plus demandé (`incPage.saute`, `fetchAllOrders`, `fetchAllOrdersCookie`) ;
  `rafraichirVentes` rend `raison: 'vinted-absente'`, garde gardée. Après 24 h : un essai ; une page lue
  ⇒ la pause tombe (`lecture_commandes_revenues_*`) et tout repart comme avant, sans geste.
- Rien n'est écrit dans les lignes de commandes : « rien lu » ne vaut pas « rien » (§5).
- `inject.js:noteFormeCommandes` : pour une réponse 2xx d'une page Vinted dont le chemin est une LISTE de
  commandes (`RE_LISTE_CMD` : la liste « séquestre » de l'utilisateur, `…/orders`, `…/escrow_orders`,
  `users/{id}/orders|sales|purchases|transactions`), la forme (`formeSuivi` : noms de clés et types, jamais
  une valeur) part au fond ; `noterFormeCommandes` (domaine Vinted, compte du cookie) la range par
  `rangerFormeSuivi('listecmd' | 'listecmd2', …, 'forme')`. Aucune requête de plus (§3).

## Preuves

- `scripts/audit-commandes-absentes.cjs` EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), Vinted à 404
  (lecture KO) et base qui accepte tout (écriture OK) : 16 contrôles verts. Sur le code d'avant
  (`git archive origin/main`) : **7 rouges** (404 pas noté, pas posé, requêtes mortes répétées, raison
  muette, pause, forme, motif). Mutations (`--mutation saute|noter|eternel|domaine`) : chacune rougit
  1 à 4 contrôles.
- Les lignes de commandes rangées restent entières sous le 404 (contrôle 1), ce qui était déjà vrai avant :
  la panne n'a rien effacé. Les données d'avant le 23 nov. sont intactes.

## Réparation de données

Aucune nécessaire : rien n'a été effacé ni corrompu, les lignes sont simplement figées au 22-23 nov. Elles
se remettront à jour seules dès que la lecture de la nouvelle liste sera livrée.

## Conséquences à l'écran tant que la nouvelle lecture n'est pas livrée

« Mis à jour il y a N jours » dans Achats et Ventes ; les ventes faites depuis le 23 nov. ne sont pas dans
VRM par la liste (les e-mails de vente et les transactions captées en passant restent) ; « dates de
versement en lecture » dans Argent peut durer. Une phrase dans l'app qui DIT « Vinted a changé sa liste des
commandes » est à faire avec le lot suivant (lire `ext_appareil_*.diag.auj.n.lecture_commandes_absentes_*`).
