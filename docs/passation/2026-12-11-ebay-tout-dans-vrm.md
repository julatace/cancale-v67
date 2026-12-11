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

1. **Messages des acheteurs** : déjà dans VRM (`EbayMessages`, `FilsTous`). Il reste une exception, le message sans
   annonce (voir plus bas).
2. **Expédition** : marquer expédié et poser le n° de suivi sont déjà là (`expedier`). L'étiquette prépayée par
   l'acheteur arrive par l'e-mail d'eBay ou par l'extension. **Acheter une étiquette reste gelé** (§2.8) : l'API
   Logistics n'existe que pour ACHETER.
3. **Retours et litiges** (nouveau, `api/_lib/ebay-tout.js`, `src/ebay/GestesApresVenteEbay.jsx`). Où le voir :
   eBay → À traiter, sous Retours et annulations.
   - **« Objet non reçu »** :
     - les réclamations ouvertes, avec le suivi de LEUR commande lu chez eBay (Fulfillment `shipping_fulfillment`) ;
     - « Envoyer le suivi » : le suivi enregistré sur CETTE commande part à eBay (Post-Order `provide_shipment_info`) :
       - on ne tape jamais de suivi ;
       - si la commande en porte plusieurs, VRM ne choisit pas et le dit ;
       - si elle n'en porte aucun, VRM dit d'enregistrer d'abord l'expédition ;
     - « Rembourser X € » : son clic, une confirmation irréversible ; le montant vu doit être celui qu'eBay annonce
       ENCORE (`issue_refund`, signé).
   - **« Article reçu »** sur un retour accepté (`mark_as_received`).
4. **Annulation par le vendeur** (nouveau), dans la fiche d'une vente eBay à envoyer (Ventes v4, `g.ebayGestes`,
   `src/ecrans/Comptabilite.jsx`) et dans « Gérer la commande » de l'écran eBay d'avant :
   - eBay vérifie d'abord (`check_eligibility`) ;
   - trois motifs : plus disponible, demande de l'acheteur, problème d'adresse (l'impayé garde son geste à lui) ;
   - le total remboursé est dit ; une confirmation irréversible ; le total vu doit être celui de la commande relue ;
   - « fait » seulement si la commande est relue `CANCELED`. Alors la commande rangée est marquée annulée par le
     chemin d'avant (`annulerCommandeRangee`), et le N° revient au stock.
5. **Évaluation** : déjà là (`evaluer`, sur son clic). Aucun rappel (refus du 11 oct.).
6. **Règles de retour** : déjà là (Réglages de vente). **Règles d'expédition** (ajout du 11 déc., Julien : « fais tout
   ce que tu as dit ») : Réglages → eBay → Réglages de vente → « Règles d'expédition »
   (`src/ebay/ReglesExpeditionEbay.jsx`, serveur `api/_lib/ebay-expedition.js`, actions `expeditionlire`,
   `expeditionmodifier`, `expeditioncreer`) :
   - LIRE : `GET /sell/account/v1/fulfillment_policy?marketplace_id=…`, par la lecture PARTAGÉE avec la publication
     (`lireExpeditions` de `src/ebay/livraisonEbay.js`, copié TEL QUEL de `claude/ebay-publier-11dec` : même blob ; à la
     fusion des deux branches, git ne voit aucun conflit) ;
   - MODIFIER le nom, le délai d'expédition (0–30 j), le prix de chaque service : SON toucher, confirmé ; la règle VUE
     doit être la règle relue chez eBay (sinon « la règle a changé », rien ne part) ; le PUT reprend la règle relue
     et ne change que SES champs ; « fait » seulement si la relecture les montre ;
   - CRÉER une copie (nom obligatoire) avec ses changements : `POST`, puis relue ;
   - §2.8 : un tarif calculé par eBay ne se modifie pas ici ; « offert » est REFUSÉ par le serveur sur le compte du
     propriétaire (`VRM_OWNER_UID`), même confirmé, et le bouton n'y est pas ; pour un autre vendeur, « Offrir le
     port » se choisit service par service et demande une SECONDE confirmation (`offertConfirme`) ; VRM ne le pose
     jamais seul.

**Règles tenues par chaque geste** :

- SON toucher et SA confirmation ; `confirme:true` est exigé AVANT le jeton ;
- journalisé (« Ce que VRM a fait », ensemble `commerciales`) ;
- « fait » seulement relu chez eBay, sinon « envoyé, pas encore vu chez eBay » ;
- pas de réponse ⇒ « incertain », jamais « fait » ni « refusé » ;
- chaque refus dit sa raison (code → `tr('etv.r.*')`).

**Preuves** :

- `node scripts/audit-ebay-tout-dans-vrm.cjs` exécute la VRAIE route `api/ebay.js` contre un faux eBay qui garde
  l'état : 44 contrôles (dont E1–E12 pour les règles d'expédition, U4–U5 pour le montage).
- `--prouve` : 15 mutations, toutes rouges :
  - un suivi choisi parmi plusieurs ;
  - pas de clic ;
  - « fait » sans relecture ;
  - un suivi tapé ;
  - un montant pas relu ;
  - pas de vérification d'éligibilité ;
  - « annulée » sans preuve ;
  - pas de journal ;
  - geste débranché (écran eBay, puis fiche de la vente) ;
  - règle vue pas comparée à la règle relue ;
  - « offert » permis sur le compte du propriétaire ;
  - « offert » sans seconde confirmation ;
  - règle « faite » sans relecture ;
  - une lecture des règles à part (pas la lecture partagée).
- `--avant` (origin/main) : rouge.
- Le banc `scripts/bancs/ebay-tout-dans-vrm.cjs` rend l'écran à 390 et 1512 px, en clair et en sombre.

### Les liens « sur eBay » qui restent : les exceptions nommées

| où | lien | raison |
|---|---|---|
| `src/ebayGestion.jsx` (`PiedSansEnvoi`) | « Ouvrir eBay » pour un message sans annonce identifiée | Une réponse Trading exige un `ItemID` ; sans lui, aucune API ne répond |
| `src/ecrans/Ebay.jsx` (`SELLER_HUB_PROGRAMMEES`) | Seller Hub, annonces programmées | Repli seulement quand eBay refuse la lecture ; la gestion des programmées est dans VRM |
| `src/ecrans/Ebay.jsx` (Argent, « Versements ») | `ebay.fr/sh/fin` | Les versements sont lus dans VRM. Déclencher ou changer un virement : aucune API (eBay verse seul) |
| `src/litiges.js` `gesteDe`, `src/retoursParCompte.js` `lienCas`, `Comptabilite.jsx` | « Répondre sur eBay » (retour, litige) | **Pas fait dans ce lot.** Les gestes existent dans eBay → À traiter ; il reste à faire pointer ce lien vers l'écran de VRM, ce qui touche des règles partagées avec Vinted (à faire avec l'agent `ebay-incroyable`) |
| `src/ebay/parametres.js` `GUIDES.politique` | `ebay.fr/bp/manage` | Guide d'aide d'avant. Les règles d'expédition se modifient maintenant dans VRM (Réglages de vente). Restent chez eBay : ajouter un SERVICE à une règle, les zones exclues, l'international détaillé (le formulaire de VRM ne les propose pas) |
| `src/natif/ecrans/Ventes.jsx` (`G.commandeEbay`) | « Commande sur eBay » dans la fiche d'une vente | Voir la page de la commande. Les gestes (suivi, annulation, message) sont dans VRM |
| `src/ebay/parametres.js` `GUIDES.vente` / `retour` | `sh/ord` | Guides d'aide d'avant ; les gestes sont dans VRM |
| `src/aRetirerAilleurs.js`, `src/RetirerAilleurs.jsx` | `sh/lst/active` | Seulement sans identifiant d'annonce : aucune identité ne désigne l'annonce (§5), et une ressemblance n'est jamais suivie |
| `ebay.fr/itm/…` (plusieurs) | la page publique de l'annonce | Voulu : c'est voir l'annonce, pas un geste |
| `src/ebayRecherche.jsx` | acheter une annonce | Côté ACHETEUR ; l'API d'achat est réservée aux partenaires |
| `AjoutCompte.jsx`, `Reglages.jsx`, `modeVacances.js` | `ebay.fr/` | Le consentement OAuth se fait chez eBay |
| Litige de paiement : contester | — | Il faut des pièces jointes (fichiers) ; pas dans ce lot |
| Étiquette retour | — | Payée par le vendeur (`initiate_shipping_label`) : gelée (§2.8) |

## Phase 3 — lisibilité et feuille « Tes livraisons » refaite (11 déc., retours de Julien)

- **Rien de brut à l'écran** : l'état d'un retour se dit en mots (`etatRetourMots`, jamais `ITEM_SHIPPED`), en tête de son
  sous-titre ; plus de « Comment faire ? », plus de phrase de pied, plus de « ? » seul au-dessus des onglets, un seul titre.
- **Un retour = un geste principal** : « Article reçu » (touche), « Contrôler à l'arrivée » en lien ; un libellé ne se coupe
  jamais en deux lignes (`site-soigne.css`, la rangée passe à la ligne).
- **« Tes livraisons »** (`src/ebay/ReglesExpeditionEbay.jsx`) : la liste dit « Livraison · Colissimo », ses modes et leurs
  prix ; la feuille d'une livraison : une rangée par mode (« Colissimo point relais 5,50 € »), le prix se touche et se pose
  sur un trait (aucun cadre), « Expédié sous » 1/2/3 j, « L'acheteur paie le port. », UN plein « Enregistrer » éteint tant que
  rien ne change (et qui SE LIT éteint : contour, règle en couche `vrm-v3` comme « Publier »). « + Nouvelle » est un geste à
  part : le nom au-dessus de son champ, la livraison de départ choisie, « Créer ».
- **Une seule fonction de noms** : `nomServiceLisible(code, mots)` de `src/ebay/livraisonEbay.js`, écrite par
  `claude/ebay-publier-11dec` ; le fichier est repris ici **à l'identique** (aucun conflit à la fusion). La
  `serviceLisible` d'un premier jet de ce lot est retirée.
- Banc `ebay-tout-dans-vrm` : 132 contrôles verts à 390/1512, clair/sombre (dont : aucun code brut, prix sans cadre mesuré,
  « Enregistrer » éteint mesuré, champ du nom en pleine largeur, captures prises après l'animation).
