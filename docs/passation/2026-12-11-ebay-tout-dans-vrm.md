# eBay : « qu'il n'y ait rien à faire sur la vraie app eBay » (11 déc. 2026)

Julien, 11 déc., mot pour mot : « qu'il [n'y ait] rien à faire sur la vraie app eBay ». Un vendeur doit pouvoir TOUT faire
depuis VRM, sans ouvrir eBay.

Branche `claude/ebay-tout-dans-vrm`. Elle part de la tête de #1970 (`08bae2e795`), qui n'était pas encore fusionnée.

## Phase 1 — inventaire

**Comment il a été fait.** Il est mesuré dans le code (`api/ebay.js`, table `ACTIONS` ; `api/_lib/ebay-*.js` ; `src/`).
⚠️ **developer.ebay.com n'est PAS joignable d'ici** : le proxy de la session refuse l'hôte (403). Pour chaque appel
eBay, on distingue donc deux cas :

- les appels que VRM fait DÉJÀ sont prouvés par le code et ses bancs (forme documentée, jamais un vrai compte) ;
- les appels NOUVEAUX sont marqués « doc non relue d'ici » : ils viennent de ma connaissance de l'API et doivent être
  revérifiés sur la doc officielle.

**Les droits (scopes) demandés au consentement** (`api/_lib/ebay.js`, `SCOPES`) :

- `api_scope`, `sell.inventory`, `sell.account`, `sell.fulfillment`, `sell.finances`, `sell.marketing`,
  `sell.analytics.readonly`, `sell.payment.dispute`.
- Un droit ajouté n'arrive qu'au PROCHAIN consentement : un ancien jeton ne l'a pas, et l'écran dit alors « reconnecte ».
- Absents : `sell.logistics` (achat d'étiquettes, gelé §2.8), `sell.negotiation` (la Negotiation API se contente de
  `sell.inventory` d'après la doc que j'ai en mémoire ; non relu d'ici), `sell.reputation`, `commerce.identity`.
- Trading et Post-Order passent par le même jeton OAuth : en-tête `X-EBAY-API-IAF-TOKEN`, ou `IAF` pour Post-Order.

Colonne « État » : (a) déjà faisable dans VRM · (b) VRM renvoie chez eBay · (c) absent.

| geste de la semaine | État | où dans VRM / ce qui manque | API eBay officielle (droit) |
|---|---|---|---|
| Publier | a | eBay → Annonces, `publish` (confirmé), `programmer`, enchère `encherelancer`, variantes `variantespublier`, Vinted → eBay | Inventory + Trading AddFixedPriceItem (`sell.inventory`) |
| Modifier prix, titre, quantité | a | `revise` (prix confirmé), `modifierannonce`, `groupe` (plusieurs), `quantiteslire` | Trading ReviseFixedPriceItem |
| Modifier les photos | a | `photosannonce`, `ajouterphotos`, `photo` (hébergement d'images d'eBay) | Trading UploadSiteHostedPictures + Revise |
| Mettre fin / remettre en vente | a | `terminerannonce`, `retirer`, `relancer` (frais vérifiés d'abord), `recreer`, `remettreretrait` | Trading EndFixedPriceItem / RelistFixedPriceItem |
| Annonces programmées | a, et b en repli | `programmees`, `deprogrammer`, `reprogrammer` ; si eBay refuse la lecture, lien « Seller Hub » (`SELLER_HUB_PROGRAMMEES`, `src/ecrans/Ebay.jsx`) | Trading GetMyeBaySelling ScheduledList |
| Répondre à une offre (accepter, contre-offre, refuser) | a | `offresrecues` + `repondreoffre` (`EbayOffres`, confirmé) ; seuil natif `regleoffre` | Trading RespondToBestOffer |
| Offre aux observateurs | a | `offre`, automatismes (`send_offer_to_interested_buyers`) | Negotiation API (`sell.inventory`, non relu d'ici) |
| Lire et répondre aux MESSAGES des acheteurs | a | `messages`, `message`, `repondre` (`EbayMessages`, `FilsTous`) ; `messageacheteur` depuis une commande | Trading GetMemberMessages / AddMemberMessageRTQ / AddMemberMessageAAQToPartner |
| ↳ message sans annonce identifiée | b | « Ouvrir eBay ↗ » (`src/ebayGestion.jsx`, `PiedSansEnvoi`) | Une réponse Trading exige un `ItemID`. Sans lui, eBay n'offre aucune réponse par API (exception) |
| Voir une commande | a | `commande` (`EbayCommande`), commandes synchronisées (`ebay_orders`) | Fulfillment getOrder (`sell.fulfillment`) |
| ÉTIQUETTE d'expédition | a, par l'e-mail ou l'extension | l'étiquette prépayée par l'acheteur arrive par e-mail (`email_bordebay_…`, `api/_lib/ebay-livraison.js`) ou est captée par l'extension (`ebay_label_…`), puis s'imprime dans Colis | ⚠️ Je ne connais AUCUNE API publique qui télécharge l'étiquette de la livraison gérée par eBay (non relu d'ici). La seule API d'étiquettes, Logistics (`sell.logistics`), ACHÈTE l'étiquette avec l'argent du vendeur : **gelée** (§2.8, refus du 11 oct.) |
| Marquer expédié / n° de suivi | a | `expedier` (confirmé, relu), `transporteurs` | Fulfillment createShippingFulfillment |
| Annuler une commande : impayée | a | `annulerimpaye` (`ImpayesFraisEbay`) | Post-Order POST /cancellation |
| Annuler une commande : demande de l'acheteur | a | `annulations` + `decannulation` (accepter / refuser) | Post-Order /cancellation/{id}/approve · reject |
| Annuler une commande : par le vendeur (rupture, adresse, à la demande) | **c** | absent | Post-Order POST /cancellation/check_eligibility puis POST /cancellation (`cancelReason`) — doc non relue d'ici |
| RETOUR : accepter, refuser | a | `retours`, `deciderretour` (`EbayRetours`, confirmé) | Post-Order /return/{id}/decide |
| RETOUR : rembourser (total ou partiel) | a | `rembourserretour`, `rembourserpartiel` (SON clic, confirmé, `retourcontrole`) | Post-Order /return/{id}/issue_refund |
| RETOUR : marquer l'article reçu | **c** | absent | Post-Order POST /return/{id}/mark_as_received — doc non relue d'ici |
| RETOUR : étiquette retour | b/c | lien « Répondre sur eBay » (`src/litiges.js`, `src/retoursParCompte.js`, `Comptabilite.jsx`) | L'étiquette retour d'eBay se paie sur le compte du vendeur (`initiate_shipping_label`). Une étiquette achetée avec son argent ⇒ **gelée** (§2.8). Fournir sa propre étiquette exige un fichier : exception |
| LITIGE « objet non reçu » : voir | a | `crmlitiges`, `litiges` (tableau) | Post-Order /inquiry/search |
| LITIGE « objet non reçu » : passer au service client | a | `crmcontester` (escalate, confirmé) | Post-Order /inquiry/{id}/escalate |
| LITIGE « objet non reçu » : donner le suivi | **c** | absent | Post-Order POST /inquiry/{id}/provide_shipment_info — doc non relue d'ici |
| LITIGE « objet non reçu » : rembourser | **c** | absent | Post-Order POST /inquiry/{id}/issue_refund — doc non relue d'ici |
| Litige de PAIEMENT (rétrofacturation) | a en lecture, c pour répondre | lu seulement (`payment_dispute_summary`) | Fulfillment accept / contest_payment_dispute (`sell.payment.dispute`). Contester exige des pièces (fichiers) : exception |
| Laisser une évaluation | a | `evaluations` + `evaluer` (positive, SON clic, confirmé ; aucun rappel, refus du 11 oct.) | Trading LeaveFeedback |
| Répondre à une évaluation reçue | a | `crmrepondreavis` | Trading RespondToFeedback |
| Versements et frais | a | `argent`, `paiements`, `finances`, `fraisventes`, Chiffres → Par commande | Finances API (`sell.finances`) |
| ↳ « Versements » de l'onglet Argent | b | rangée vers `ebay.fr/sh/fin` (`src/ecrans/Ebay.jsx`) | Lire les versements est déjà dans VRM. Déclencher un virement est impossible : eBay paie seul, et aucune API ne déclenche ni ne change un virement (exception) |
| Règles de RETOUR | a | `ventelire`, `venteretour`, `venteappliquer` (Réglages → eBay → Réglages de vente) | Account API return_policy (`sell.account`) |
| Règles d'EXPÉDITION | a en lecture, c pour modifier | lues (`parametres`) ; guide « politique » vers `ebay.fr/bp/manage` (`src/ebay/parametres.js`) | Account API fulfillment_policy PUT — doc non relue d'ici. ⚠️ VRM ne pose jamais « livraison gratuite » (§2.8) |
| Règles de PAIEMENT | a en lecture | lues (`parametres`) | Paiements gérés par eBay : il n'y a rien à régler côté vendeur |
| Limites de vente | a | `limites` | Trading GetMyeBaySelling Summary / Sell Account `privilege` |
| Santé du compte (niveau vendeur, défauts) | a | `sante`, `niveauvendeur`, `trafic` | Analytics (`sell.analytics.readonly`) |
| Impayés | a | `annulerimpaye`, `ImpayesFraisEbay` | Post-Order cancellation |
| Promotions, codes promo, absence, vacances | a | `promouvoir`, `codecreer`, `absenceregler`, `vacancespartir` | Marketing, Account |
| Voir l'annonce publique | lien voulu | `ebay.fr/itm/…` | Montrer la page publique est voulu : ce n'est pas un geste à faire sur eBay |
| Acheter sur eBay (recherche d'achat) | b | `ebayRecherche.jsx` : « pour acheter, ouvre l'annonce sur eBay » | Côté ACHETEUR, hors du périmètre vendeur : l'API d'achat (Order API) est réservée aux partenaires (exception) |
| « Retirer partout » quand l'identifiant manque | b | `sh/lst/active` (`aRetirerAilleurs.js`, `RetirerAilleurs.jsx`) | Sans identifiant d'annonce, aucune identité ne désigne l'annonce (§5). Une ressemblance n'est jamais suivie (exception voulue) |
| Ajouter un compte, mode vacances sur les autres sites | lien voulu | `ebay.fr/` (`AjoutCompte.jsx`, `Reglages.jsx`, `modeVacances.js`) | La connexion se fait par le consentement OAuth sur eBay, et c'est obligatoire (exception) |

### Impossible par API (avec la raison)

- **Télécharger l'étiquette de la livraison gérée par eBay** : aucune API publique ne la rend, à ma connaissance (non relu
  d'ici). VRM la prend dans l'e-mail d'eBay ou par l'extension.
- **Acheter une étiquette, aller ou retour** : c'est possible par API (Logistics, `initiate_shipping_label`), mais c'est
  **refusé** : l'argent du vendeur (§2.8).
- **Déclencher un virement** : eBay verse seul.
- **Répondre à un message sans annonce** : Trading exige un `ItemID`.
- **Contester un litige de paiement ou fournir sa propre étiquette retour** : il faut joindre des fichiers. C'est possible
  en principe, mais pas dans ce lot.
- **Le consentement OAuth** : il se fait chez eBay, par définition.

## Phase 2 — ce qui est construit (par ordre d'usage quotidien)

1. Messages acheteurs : déjà là (`EbayMessages`, `FilsTous`). Il reste l'exception du message sans annonce.
2. Expédition : marquer expédié et le n° de suivi sont déjà là. L'étiquette vient de l'e-mail ou de l'extension ; l'achat
   reste gelé.
3. Retours et litiges : voir plus bas (`litigeinr`, `retourrecu`).
4. Annulation par le vendeur : voir plus bas (`annulervendeur`).
5. Évaluation : déjà là.
6. Règles de retour : déjà là. Modifier les règles d'expédition reste une exception de ce lot (voir plus bas).
