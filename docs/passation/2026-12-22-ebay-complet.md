# 22 déc. 2026 — eBay complet (branche `claude/ebay-complet-22dec`)

Julien a validé toute la liste. Règle : l'API OFFICIELLE d'eBay seulement ; une fonction réservée à un pays ou
soumise à autorisation est coupée et le dit ; le pays est le marché du compte (`marcheCourant()`).
Branche partie de `claude/ebay-plus-22dec` (et `claude/ebay-poli-22dec` fusionnée) : rien de leur liste n'est refait.

Aucun appel réel à eBay. Écrit d'abord sans accès à developer.ebay.com, puis **VÉRIFIÉ dans la doc officielle** le même
jour quand le réseau l'a permis (voir « Vérification » plus bas) ; deux écarts corrigés.

## Le tableau : fonction → route officielle → pays → déjà dans VRM ?

| fonction | route officielle | pays / accès | dans VRM |
|---|---|---|---|
| quantités, stock décompté à chaque vente | Trading Add/ReviseFixedPriceItem `Quantity`, ReviseInventoryStatus | tous | **existait** (`quantiteslire`, retrait auto) ; **plafond 999 de VRM retiré** (22 déc., Julien : « 50 000 c'était un exemple ») — seule la limite d'eBay compte (`limites` = Account `privilege.sellingLimit`, et le refus d'eBay rendu tel quel) |
| variantes (pointures, couleurs) | Trading `Variations` | tous | **existait** (`variantesverif`/`variantespublier`) ; plafond VRM 60 ⇒ 250 (celui d'eBay) |
| prix de réserve, Achat immédiat | Trading `ReservePrice`, `BuyItNowPrice` | tous | **existait** (`encherefrais`/`encherelancer`, jamais sous le plancher) |
| publication programmée | Trading `ScheduleTime` | tous | **existait** (`programmer`…) |
| fiche du catalogue eBay | Catalog `product_summary/search` (accès restreint) ; Compliance `PRODUCT_ADOPTION` | accès restreint | lien proposé par eBay : **existait** (`lierproduit`) ; recherche : **nouveau** `cataloguechercher` (refus ⇒ « restreint », dit) |
| vidéo | Media API `video` | tous | **existait** (`videocreer`…) |
| modification en masse | Trading ReviseInventoryStatus (4 par appel) | tous | « Modifier plusieurs » 25 à la fois existait ; **nouveau** `masseapercu`/`masseappliquer` : lots de 80 par requête, 20 appels de 4, pause 4 s, arrêt au 429/518, plancher |
| import et export | — (CSV de VRM sur les annonces rangées) | tous | **nouveau** `exporter` (paginé, 200/page, aucun appel eBay) + import CSV dans l'écran |
| alertes de conformité | Compliance `listing_violation(_summary)` | tous | **existait** (`tableau`, `diagnostic`) |
| seconde chance | Trading GetAllBidders, AddSecondChanceItem | tous (enchères) | **nouveau** `secondechancelire`/`secondechanceoffrir` |
| soldes (markdown) | Marketing `item_price_markdown` | tous | **existait** (`soldesapercu`, `poserremise`) |
| codes promo | Marketing `item_promotion` CODED_COUPON | tous | **existait** (`codecreer`…, public seulement) |
| port combiné | Trading Get/SetUserPreferences `CombinedPaymentPreferences`, GetShippingDiscountProfiles | tous | **nouveau** `portcombinelire`/`portcombineregler` (aucun montant de port, §2.8) |
| annonces sponsorisées | Marketing `ad_campaign` (Standard, au %) | tous | **existait** (garde éteinte + plafond de TAUX) ; **nouveau** : plafond de DÉPENSE par mois (`pubbudgetlire`/`pubbudgetregler`, `refusBudget` avant `promouvoir`/`changertaux`) ; résultat : `pubrapport` (existait) |
| conseils d'eBay | Recommendation `find` (AD) | selon eBay ; 400/409 ⇒ « pas sur ce site » | **nouveau** `conseilslire` |
| envoi en plusieurs colis | Fulfillment `shipping_fulfillment` (un par colis) | tous | **nouveau** `colismultiples` |
| annulations demandées par l'acheteur | Post-Order `cancellation` | tous | **existait** (`annulations`, `decannulation`) |
| facture à l'acheteur pro | factures Pro + Trading AddMemberMessageAAQToPartner | tous | **existait** (`facturemessage`) |
| réglages d'envoi, retour, paiement | Account `fulfillment_policy`, `return_policy`, `payment_policy` | tous | envoi et retour **existaient** (`expeditionlire`, `ventelire`) ; paiement : **nouveau** `paiementlire` |
| évaluation laissée / réponse | Trading LeaveFeedback, RespondToFeedback | tous | **existait** (`evaluer`, `crmrepondreavis`) |
| versements | Finances `payout` | UE : signature numérique | **existait** (`paiements`, `argent`) |
| détail des frais par mois | Finances `transaction` | idem | lignes par vente **existaient** (`fraisventes`) ; totaux par sorte et par mois : **nouveau** (écran, `fraisParSorte`) |
| vues et clics | Analytics `traffic_report` | tous | **existait** (`trafic`, `entonnoir`) |
| niveau vendeur + alerte avant de le perdre | Analytics `seller_standards_profile` | tous | lecture **existait** (`niveauvendeur`) ; **nouveau** `niveaualerte` (niveau PROJETÉ plus bas, ou mesure à < 20 % de son seuil) |
| évolution des ventes d'un article en quantité | ses commandes rangées (Fulfillment) | tous | **nouveau** `vitesse` : vendus/jour, stock restant, rupture ESTIMÉE (marquée) |
| boutique eBay | Stores API `store`, `store/categories` | boutique abonnée | absence (Trading GetStore) **existait** ; **nouveau** `boutiquelire` |
| vacances | Trading (délai d'envoi), Store VacationPreferences | tous / boutique | **existait** (`vacances*`, `absence*`) ; `claude/bilan-vacances-22dec` n'a pas de version eBay à reprendre |

## Ce qui est construit
- `api/_lib/ebay-complet.js` (nouveau) — 16 actions, branchées par UNE ligne `...ebayComplet.actions(b)` dans
  `api/ebay.js` ; les 5 gestes sont dans `commerciales` (journal) et exigent `confirme:true`.
- `api/_lib/ebay-marketing.js` : un crochet `refusBudget` après SA garde de taux (aucune autre ligne changée).
- `api/_lib/ebay-variations.js`, `src/ebay/dormantesGroupe.js` : plus de plafond de quantité VRM.
- Écran `src/ebay/EbayComplet.jsx` (règles pures `src/ebay/complet.js`) : eBay → « Stock et outils » (rubrique `outils`
  de `src/ebay/espace.js`, montée dans `App.jsx` comme les autres rubriques). Listes paginées par 50.
- Textes : `src/i18n/langues/{fr,en,es,it,de}/ebayComplet.js`. Quoi de neuf : `ebay-stock-outils`.
- Porte de plan : aucune action nouvelle n'est dans `ACTIONS_EBAY_EXTENSION` (`claude/gratuits-legers-22dec`) ⇒ elles
  sont réservées aux offres 20 € / 25 € par la règle unique `decisionEbayPlan`, sans ligne de plus.

## Gros volumes (Julien : « tu t'adaptes », pas de plafond)
- Aucune limite de quantité chez VRM ; seule celle d'eBay (ses limites de vente) ; un refus d'eBay est montré par annonce.
- Masse : 80 annonces par requête (20 appels Trading de 4), pause 4 s entre requêtes, arrêt net au 429/518 (le reste
  « pas envoyé », jamais « fait ») ; le plafond par vendeur de `ebay-appels.js` (150 / passage, 900 / h, 6 000 / j) tient.
- ⚠️ Un PRIX en masse relit tous ses planchers (GetMyeBaySelling, 200 annonces par appel) à chaque requête : pour
  10 000 annonces, ~50 appels par lot — les QUANTITÉS seules (dropshipping) n'en font aucun. À optimiser si besoin
  (mettre les planchers en cache le temps d'une série).

## Vérification dans la doc officielle (22 déc., soir)
Contrats OpenAPI officiels (`https://developer.ebay.com/api-docs/master/<api>/openapi/3/<fichier>.json`) et référence Trading :
- Recommendation `POST /sell/recommendation/v1/find`, filtre `recommendationTypes:{AD}` seul, `listingIds` 500 au plus, en-tête
  `X-EBAY-C-MARKETPLACE-ID` OBLIGATOIRE, réponse `listingRecommendations[].marketing.ad.{promoteWithAd, bidPercentages[{basis,value}]}` : ✅ conforme
  (`sell/recommendation/openapi/3/sell_recommendation_v1_oas3.json`).
- Stores `GET /sell/stores/v1/store` rend `name`, `url`, `urlPath`, `description`, `logo` — **corrigé** (VRM lisait `storeName`/`storeUrl`,
  et un « niveau d'abonnement » qui n'existe pas). Droit `sell.stores` exigé et **absent des droits de VRM** (`api/_lib/ebay.js`) :
  refus ⇒ « eBay n'a pas encore donné à VRM le droit », jamais « pas de boutique ». Geste : activer `sell.stores` sur la clé
  d'application puis l'ajouter aux SCOPES (pas avant : un droit non activé casse la connexion de tous).
- Catalog `GET /commerce/catalog/v1_beta/product_summary/search` (`q`, `limit` ≤ 200), droit `sell.inventory` OU
  `commerce.catalog.readonly`, réponse `productSummaries[]` : ✅.
- Analytics `GET /sell/analytics/v1/seller_standards_profile` → `standardsProfiles[].{program, standardsLevel, cycle.cycleType CURRENT|PROJECTED, metrics}` : ✅ ;
  le contrat publie les mesures sous un schéma `Metric` fusionné qui ne nomme pas `thresholdUpperBound` : sans seuil lu, aucune
  « mesure proche » n'est dite (seul le niveau PROJETÉ alerte).
- Fulfillment `createShippingFulfillment` : `lineItems[{lineItemId, quantity}]`, `shippedDate`, `shippingCarrierCode`, `trackingNumber`, 201 : ✅.
- Account `GET /sell/account/v1/payment_policy?marketplace_id=` (obligatoire) → `paymentPolicies[]` : ✅.
- Trading `ReviseInventoryStatus` : 4 annonces par appel ✅. `Quantity` : `int`, **aucun maximum écrit** ; seules les limites
  de vente du vendeur comptent ⇒ VRM borne seulement au type `int` (2 147 483 647). **Une annonce se révise au plus 250 fois par
  jour** (ReviseFixedPriceItem/ReviseItem ; même note dans l'Inventory API) : dit au vendeur dans « Modifier en masse ».
- Trading `AddSecondChanceItem` : `Duration` Days_1/3/5/7 ✅ ; `GetAllBidders` `CallMode` ✅.
- Paiement groupé : `SetUserPreferences.CombinedPaymentPreferences` ne porte QUE `CombinedPaymentOption`
  (DiscountSpecified · SpecifyDiscountLater · NoCombinedPayment) — **corrigé** (VRM envoyait aussi une durée) ; la durée est
  `CombinedDuration` des profils de port (`GetShippingDiscountProfiles`), LUE seulement (l'écrire toucherait aux montants de port, §2.8).
- ⚠️ **Fin annoncée du Trading API** : AddFixedPriceItem, ReviseFixedPriceItem, AddSecondChanceItem, SetUserPreferences… sont
  « deprecated » et seront **arrêtés le 30 juin 2027** (remplacés par la « Listing API » et Account API **v2**, qui a déjà
  `/combined_shipping_rules/update_combined_payments` et `/user_preferences`). Tout VRM eBay en dépend : chantier à prévoir au S1 2027.
- Non trouvé dans la doc lue : la limite de **250 variantes** par annonce (gardée car c'est la règle connue d'eBay ; un refus d'eBay est rendu tel quel).

## Preuves
- `node scripts/audit-ebay-complet.cjs` : 52 verts, 15/15 mutations rouges (faux eBay à la forme documentée).
- `node scripts/audit-ebay-marketing.cjs` : 41 verts (C6–C8 : plafond de dépense par la VRAIE route).
- `audit-ebay-variations` 43/43, `audit-ebay-dormantes-groupe` 46/46, `audit-traduction`, `audit-quoi-de-neuf`, `audit-fonctions-api` verts.
- Banc `scripts/bancs/ebay-stock-outils.cjs` (390 et 1512, clair et sombre, 1 200 annonces, vraie route).

## Reste à faire / gestes de Julien
- Demander chez eBay l'accès au Catalog API (sinon « restreint », dit).
- La seconde chance et la Recommendation API dépendent du site : un refus d'eBay est dit, rien n'est inventé.
- Le plafond de dépense pub est OBLIGATOIRE avant toute sponsorisation : un vendeur qui sponsorisait avant doit le poser
  une fois (eBay → Stock et outils → Pub).
