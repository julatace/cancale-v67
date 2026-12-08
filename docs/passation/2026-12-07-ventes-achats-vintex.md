# 7 déc. — Ventes et achats relus par la boîte, comme Vintex (extension 5.570.0)

Julien : « pareil comment fait vintex pour lire les ventes achat etc fait pareil », « vasy fait tout et tout doit etre
parfait », puis « je veux vraiment que achat annuler en cour etc soit capter que tout soit parfait stp ».

## Le problème

Depuis le 23 nov., `GET /api/v2/my_orders` répond 404. Les lignes `harvest_*_orders_sold` et `harvest_*_orders_purchased`
sont figées : la plus récente `capturedAt` date du 23 nov. à 07:13 (mesuré). Les appareils 5.549–5.565 notent
`lecture_commandes_absentes_*` et `lecture_commandes_modele_absent_*`, parce que « Mes commandes » n'a jamais été ouverte.
La liste de la page (`/escrow-orders/api/v2/current-user/escrow-orders`, 5.510) n'est lue que si Julien ouvre la page.

Vintex n'emploie aucune liste de commandes. Il lit `users/current`, le dressing, la boîte `inbox` v2 et `wallet/invoices`,
toutes les 4 à 5 min, depuis la page. Il lit ensuite le détail de chaque commande.

## Ce que fait VRM (5.570.0, `commandesBoiteTick`, alarme `vrm-relais`)

1. **Boîte** : `GET /api/v2/inbox?page=&per_page=20`. Elle est relue en arrière jusqu'à 2 jours avant la plus ancienne
   des deux listes rangées (45 jours au plus), puis seulement sa 1re page. Les conversations modifiées depuis vont en file.
2. **Conversation** : `GET /api/v2/conversations/{id}`, seulement quand le n° de transaction est inconnu.
   - Le statut 1 est une conversation sans commande : elle est mémorisée et aucun détail n'est lu.
   - Une commande finie (450, 5xx) déjà lue après son dernier message est sautée.
3. **Détail** : `GET /api/v2/transactions/{tx}`.
   - Il est rangé tel quel (`harvest_{uid}_txn_{tx}`). L'app en lit l'état machine (`etatTxn`) et la date de versement.
   - Il est ensuite traduit en une ligne `my_orders` (`commandeDeLaTransaction`).
4. **Écriture** : `storeHarvestRow` dans `orders_sold` / `orders_purchased`, fusion par n° de transaction.
   - Une commande déjà rangée garde son prix, sa date, son titre et sa photo ; seul le texte du statut change, et le
     `transaction_user_status` périmé tombe.
   - Une liste rangée illisible ⇒ rien n'est écrit ; la commande attend le passage suivant sans rien relire chez Vinted.

Garde-fous :
- par la page (`lireParPage`, aucun `Authorization`), une requête à la fois, compte de l'onglet ;
- pause 429/403, captcha, prudence ;
- budget de LECTURE (20/h ; la réserve des lecteurs de colis est gardée, environ 11/h au moins pour la boîte) ;
- 4 lectures par passage, un passage toutes les 4 à 5 min au hasard ;
- seulement quand `my_orders` est absente.

## La correspondance, mesurée (lecture seule, 610 commandes présentes dans la liste ET en détail)

| ligne `my_orders` | détail | mesure |
|---|---|---|
| conversation | `order.user_msg_thread_id` = `offer.user_msg_thread_id` = id de la conversation | 819/819 ; celui du haut est parfois un uuid (304), comparé seulement quand c'est un nombre |
| `title` | `item_title` | 610/610 |
| côté | `user_side` | 610/610 |
| `date` | `debit_processed_at` | même instant à moins de 60 s ; null pour 220 et 500 ⇒ une commande neuve sans date n'est pas rangée |
| `price` (vente) | `offer.price` | 484/555 exacts ; sinon la liste disait jusqu'à +1,50 € |
| `price` (achat) | — | la liste disait le TOTAL payé, absent du détail ⇒ « — », jamais deviné |
| `transaction_user_status` | — | absent ⇒ jamais fabriqué ; les règles lisent alors le texte (comme pour une vieille capture) |

## L'état de chaque commande — table état Vinted → état VRM (mesurée sur 1 482 détails)

Le code machine est lu dans `transaction.status`, puis dans `shipment.status` pour une commande payée en cours (230).
Le texte écrit est celui que Vinted donne pour CET état, jamais composé.

| Vinted (`status` · `shipment.status`) | texte de Vinted | état VRM | ce que l'app en fait (vraies règles) |
|---|---|---|---|
| 220 | « Le paiement a échoué » | paiement échoué | pas une vente, rien à expédier |
| 230 · aucun / 1 | « Le paiement a été validé » / « Paiement validé » | payée | vente : À expédier ; achat : en cours |
| 230 · 230 | « Bordereau envoyé au vendeur » | à expédier | À expédier |
| 230 · 300 | « Commande expédiée et en cours d'acheminement ! » | envoyée | En transit |
| 230 · 310 | « La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais » | au point relais | vente : Au relais ; achat : à retirer |
| 230 · 400 | « Commande livrée ! » | livrée | Livrée ; achat : sorti de « à retirer » |
| 230 · 600 | « Commande non réclamée - Retournée à l'expéditeur.rice » | non réclamée | Retournée (hors ventes, `PAS_UNE_VENTE`) |
| 430 | « Transaction suspendue - en attente de vérification. » | litige | Suspendue, hors ventes |
| 440 | « Retour initié » | retour | Retour en cours, hors ventes |
| 450 | « Commande finalisée - … » / « Transaction finalisée - … » | terminée | Vendue |
| 500 | « Commande annulée - article indisponible » | annulée (jamais payée) | Annulée, hors totaux, hors « à expédier » et « à retirer » |
| 510 / 520 · envoi pas parti (500, aucun) | « Commande annulée - … » / « Annulée » | annulée | Annulée |
| 510 / 520 · envoi parti (300, 310, 400, 600) | « Annulée » | remboursée | Remboursée (lue sur le code par `etapeVente`, nouveau) |
| tout le reste (mesuré : 230 · 350, 3 fois, sans texte) | — | **inconnu** | RIEN écrit dans la liste ; noté `cmd_boite_etat_inconnu_{s}_{ss}` ; le détail reste rangé |

Règles d'état :
- L'état le plus frais gagne.
- Une exception : une commande dite « Remboursement … » relue « Annulée » reste remboursée. Le remboursement vient après
  l'annulation, et le détail ne porte aucun champ de remboursement.
- Une annulée reste visible comme annulée.
- `PAS_UNE_VENTE` reste la règle des ventes.

## Ce qui reste inconnu

- La forme de `/escrow-orders/api/vN/escrow-orders/{id}` et celle de `/messaging/main/conversations/{uuid}` (ce que la
  page Vinted charge aujourd'hui) n'ont jamais été captées. `inject.js` note maintenant leur FORME (noms et types,
  `cmddetail`, `convmain`) quand la page les charge. Rien n'est conclu.
- Le prix d'un achat (total payé, port compris) : absent du détail, donc « — ».
- `shipment.status` 350 : sans texte et sans sens mesuré, donc « état inconnu ».

## Preuves

`scripts/audit-commandes-boite.cjs` exécute le vrai `background.js` sur un faux Vinted à la forme mesurée (valeurs
factices). Résultat : 81 verts.
- §14 : chaque état, jugé par les VRAIES règles de l'app (`aExpedier`, `PAS_UNE_VENTE`, `isAtRelayStatus`, `phaseAchat`,
  `etapeVente`, extraites de `src/App.jsx`).
- §15 : les transitions par le vrai fond :
  - en cours → annulée ;
  - au point relais → non réclamée → remboursée ;
  - achat au point relais → livré → terminé ;
  - achat en cours → annulé.

Rouge sur le code d'origin/main : 31 rouges. Les 16 mutations sont toutes rouges : machine, identite, prixachat, rangee,
sansdate, rythme, budget, pasLue, statut1, etatinconnu, texteenvoi, remboursee, rembgarde, annulee, appremboursee.

Capture : copie du banc `commandes-nouvelle-liste` servie par la boîte. Ventes à 390 et 1512 px montre la vente lue par
la boîte et l'ancienne ; rien ne déborde.

## Finitions (même jour)

**Le banc `commandes-nouvelle-liste.cjs`** était rouge sur main (3 rouges). La cause est le banc, pas l'extension :
- depuis la 5.533, la moisson ne rejoue que la requête que SA page « Mes commandes » a envoyée (« modèle » appris par
  `apprendreParametresNouvelleListe`) ;
- le banc, écrit pour la 5.510, n'en donnait aucune, donc rien ne partait.

Le banc fait maintenant envoyer la requête par la page, puis le fond l'apprend : 12 verts. Sans le modèle
(`BANC_SANS_MODELE=1`), il redevient rouge, comme sur main. La règle « aucune requête devinée » n'est pas touchée.

**Prix payé d'un achat** :
- un achat relu par la boîte n'a pas de prix, et Achats l'affichait « 0,00 € » ;
- il dit maintenant « — » par `montantCommandeLu` : la carte, le tableau, « copier le prix payé », les deux exports,
  la grille, « Dépensé — » ;
- l'audit en garde la trace (§16, mutation `appzero`).

Le relevé du porte-monnaie, mesuré en lecture seule, ne le porte pas :
- une seule ligne `invoice_lines` a jamais été captée chez lui : un virement vers la banque (`entity_type: payout`,
  `entity_id` en texte) ;
- aucune ligne d'achat n'a jamais été vue ⇒ aucune identité « n° de transaction » prouvée ⇒ le prix reste « — ».

**Captures** (vrai fond ⇒ lignes écrites ⇒ vrai `dist/`, Ventes ET Achats, 390 et 1512 px, après le changement
d'`etapeVente`). Une commande de chaque état ; les deux « inconnu » (230 · 350) ne sont pas rangés.

Ventes à 1512 px :

| Vente | Étiquette |
|---|---|
| payée | À envoyer |
| à expédier | À envoyer |
| envoyée | En route |
| au point relais | Au relais |
| livrée | Livrée |
| non réclamée | Retournée |
| litige | Suspendue |
| retour | Retour en cours |
| terminée | Vendue |
| annulée | Annulée |
| remboursée | Remboursée |

Segments : À envoyer 2, En route 5, Annulées 3.

Achats :
- au point relais ⇒ « À retirer » ;
- annulé et remboursé dans « Annulées 2 » ;
- aucun prix inventé ;
- rien ne déborde, aucune erreur de page.

## Geste de Julien

Installer l'extension 5.570.0 (remplacer le dossier, ⟳ dans CHAQUE Chrome) et garder un onglet vinted.fr ouvert sur
chaque compte. Plus besoin d'ouvrir « Mes commandes ».
