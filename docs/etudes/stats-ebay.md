# Étude — les statistiques eBay des meilleurs outils, et comment VRM fait mieux

22 déc. 2026 · branche `claude/ebay-stats-22dec` · demande de Julien : « des statistiques de ouf sur eBay ; regarde
ce que font les concurrents américains, français, de toutes les langues, et on fait pareil » puis « pareil, mais en mieux ».

⚠️ Les noms d'outils ci-dessous servent à l'ÉTUDE seulement : **aucun n'est jamais affiché dans l'app**.
⚠️ Méthode : recherches web du 22 déc. 2026 (les pages des éditeurs n'ont pas pu être ouvertes depuis la session :
leurs hôtes sont hors du réseau autorisé ; chaque point vient du résumé de recherche et de l'adresse citée). Ce que
disent les éditeurs de leurs propres outils est **déclaratif**, pas vérifié.
⚠️ Refus qui ne bougent pas (CLAUDE.md §3) : prix conseillé, recherche de produits chez les autres vendeurs,
segments d'acheteurs, offres aux anciens acheteurs. VRM ne montre **que les chiffres du vendeur lui-même**.

## 1. Ce que propose chacun (source, date de lecture)

| outil (pays) | statistiques relevées | source (lue le 22 déc. 2026) |
|---|---|---|
| **eBay Seller Hub — Performance › Trafic** (eBay, tous pays) | impressions, pages vues, quantités vendues, taux de clic moyen (clics ÷ impressions), conversion moyenne (commandes ÷ clics) ; comparaison de périodes jusqu'à 90 jours ; téléchargement | export.ebay.com « monitoring your business in seller hub » ; sellbrite.com « metrics you need to be tracking » |
| **eBay Seller Hub — Performance › Ventes / Sales Reports Plus** (eBay UK/US) | ventes par catégorie, par format, nombre d'acheteurs, frais eBay détaillés, coûts de vente (frais + étiquettes) en montant et en %, téléchargement | pages.ebay.co.uk/salesreports ; pages.ebay.co.uk/cbt-handbook |
| **eBay Seller Hub — Publicité** (eBay) | impressions, clics, taux de clic, frais de pub, ventes, conversion, **ROAS = ventes ÷ frais de pub** ; ventes attribuées 30 j après un clic (stratégie générale) | export.ebay.com « eBay Advertising dashboards » ; ebay.com/help promoted-listings ; developer.ebay.com « pl-report-metrics » |
| **eBay — normes vendeur** (eBay) | taux de transactions défectueuses (≤ 2 %), cas clos sans résolution (2 ou 0,3 %), taux d'envois en retard, suivi téléchargé à temps, niveau évalué le 20 du mois | ebay.com/help « seller performance standards » (id 4347) ; « monitor service metrics » (id 4785) |
| **eBay Analytics API** (développeurs) | rapport de trafic par JOUR ou par ANNONCE (90 j max, 2 ans d'historique) : impressions totales / recherche / boutique, vues par source (recherche, boutique, direct, hors eBay, autres pages eBay), taux de clic, taux de conversion, transactions | developer.ebay.com getTrafficReport ; analytics-and-reporting-guide |
| **Vendoo** (US) | profit, chiffre d'affaires, prix de vente moyen, catégories et marques qui vendent le plus, volume **par plateforme**, étiquettes perso pour grouper ; sell-through = vendus ÷ mis en ligne | vendoo.co/reselling-analytics ; blog.vendoo.co « marketplace analytics 101 » |
| **Flippd** (US) | rapport du jour ventes + profit ; profit = vente − achat − frais − port − ajustements − taxes ; « pile morte » = articles non publiés depuis 90 j ; synchro eBay en lecture | intercom.help/flippd (glossaire, « how does Flippd calculate my profit », démarrage) |
| **Flipwise** (US) | compte de résultat sur toutes les plateformes, n'importe quelle période ; **vieillissement du stock** 90 / 180 / 365 j | flipwise.app ; closo.co (avis) |
| **My Reseller Genie** (US) | comptabilité de revendeur : compte de résultat, estimation d'impôt, déductions | community.ebay.com (podcast ép. 215) ; analyticsinsight.net |
| **AccelerList / Crosslist** (US) | tableau des ventes avec comparaison de plateformes, tendances dans le temps, profit et pertes | intercom.help/myaccelerlist ; docs.crosslist.com « sales analytics » |
| **Terapeak / ZIK Analytics** (US, FR traduit) | recherche de produits et de vendeurs concurrents, sell-through des autres | usinenouvelle.com (Terapeak) ; zikanalytics.com/fr — ⛔ **refusé chez VRM** (recherche chez les autres) |
| **Base** (FR, multicanal) | tableau de bord consolidé eBay / Amazon / Cdiscount / Etsy | base.com/fr-FR/blog « piloter ses ventes marketplaces » |
| **Billbee + sevdesk, JTL, Verkäufer-Cockpit Pro** (DE) | Billbee : commandes et factures vers sevdesk, gain/perte ; Cockpit Pro : rapport de transactions CSV, frais mensuels | sevdesk.de/ebay-buchhaltung ; ebay.de/verkaeuferportal (Verkäufer-Cockpit Pro) ; ebay.de/help (id 4869) |
| **Repères génériques** (blogs, 2026) | sell-through : deux formules (vendus ÷ en ligne, ou vendus ÷ (vendus + en ligne)) ; délai moyen avant vente ; profit par plateforme et par catégorie ; frais, fournitures | flowlister.com « sell-through rate calculator » ; tabletemplates.com ; resellaio.app |

**La plainte n° 1** (forum eBay « How do you track your real profit per sale? », cité dans la recherche) : *beaucoup
de suivis gratuits oublient des frais, et les chiffres paraissent plus beaux que la réalité*. Les autres limites
relevées : un profit « aussi juste que les coûts saisis », une sponsorisation lue à part de la vente, des rapports
eBay qui restent **cloisonnés** à eBay (un autre site = un autre outil).

## 2. Ce que VRM construit, et ce qui le rend MEILLEUR

Écran : **eBay › Statistiques** (`src/ebay/stats/StatsEbay.jsx`, règles pures `src/ebay/stats/regles.js`, route
`stats` de `/api/ebay` → `api/_lib/ebay-stats.js`). Les « plus » communs à toutes les vues :

- **Une phrase qui explique le chiffre et dit quoi faire**, et son toucher mène AU geste (annonces qui dorment →
  Annonces, retours → Retours, niveau vendeur → Analyse, frais de pub → Promotion). La phrase vient de la même
  règle que le chiffre (§5).
- **La couverture honnête** : « sur 42 commandes », « au moins » quand une partie manque, la partie manquante NOMMÉE.
- **Aucun chiffre inventé** : « — » et sa raison (pas lu, droit eBay manquant, autre devise, prix d'achat manquant),
  jamais un 0 qui veut dire « je ne sais pas ».
- **Le bénéfice VRAI** : reçu (`montantRecuEbay`, frais eBay déduits, port retiré §2.8) − prix d'achat (par
  IDENTITÉ, SKU `VRM-{n°}`) − **frais de pub de CETTE commande** − remboursements ; une commande remboursée sort
  du bénéfice et se compte à part. C'est précisément ce que les autres oublient.
- **Vinted et eBay sur la même vue** (mêmes indicateurs, mêmes règles : vendu = date de vente, reçu = date de versement).
- **Lisible sur téléphone** : une colonne à 390 px, gros chiffres, graphiques fins, table lisible au lecteur d'écran.
- **Export CSV** de chaque tableau (comme les rapports téléchargeables d'eBay).

| statistique | chez les autres | chez VRM (le « mieux ») |
|---|---|---|
| CA vendu, reçu, bénéfice, commandes, panier moyen, période précédente | Seller Hub (ventes), Vendoo, Flippd | vendu ≠ reçu séparés ; bénéfice net de pub et de remboursements ; « sur N commandes » ; variation dite seulement si les deux périodes sont lues |
| Impressions, clics, taux de clic, vues, conversion, source du trafic | Seller Hub Trafic, Analytics API | par annonce ET au total ; la source (recherche, boutique, direct, hors eBay) ; l'annonce vue mais jamais cliquée mène à sa photo/titre |
| Ventes par jour / semaine / mois, catégorie, marque, pays, heure × jour | Sales Reports Plus, Vendoo | marque LUE (fiche reliée), jamais devinée d'un titre ; heure de Paris ; carte de chaleur heure × jour |
| Délai avant vente, sell-through, annonces sans vente | blogs, Vendoo, Flipwise | délai depuis la mise en ligne LUE chez eBay ; sell-through écrit avec SA formule (vendus ÷ (vendus + en ligne)) ; annonces sans vente → geste |
| Frais eBay détaillés, pub (coût, ventes, ROAS), remboursements, versements, bénéfice par article | Seller Hub Paiements / Publicité, Flippd | frais lus dans les VERSEMENTS (ce qu'eBay a vraiment pris) ; ROAS = ventes ÷ frais de pub, la définition d'eBay ; bénéfice par article avec la pub de SA commande |
| Rotation, jours de stock, ruptures, articles qui dorment | Flipwise (vieillissement), Flippd (pile morte) | tranches 30 / 90 / 180 j sur la date de mise en ligne lue ; « jours de stock » = stock ÷ ventes par jour de la période, dit « pas su » sous 5 ventes |
| Acheteurs nouveaux / revenus, pays | Sales Reports Plus (nombre d'acheteurs) | par IDENTIFIANT eBay seulement, aucun segment, aucune offre (§3) |
| Délais d'envoi, retards, retours (taux, motifs), litiges, évaluations, niveau vendeur | normes vendeur eBay | délai de MISE EN ROUTE lu (création → expédition) ; retours par motif lus chez eBay ; niveau et critères d'eBay tels quels |
| Offres : taux d'acceptation, remise moyenne | (rare) | lu sur les commandes nées d'une offre (prix payé vs prix affiché), sinon « — » |
| Vinted vs eBay | Vendoo (volume par plateforme), AccelerList | mêmes indicateurs côte à côte, mêmes règles que Statistiques |

## 3. Ce qui n'est PAS fait, et pourquoi

- Sell-through ou prix des AUTRES vendeurs (Terapeak, ZIK) : refusé (§3).
- Prix conseillé : refusé (§3).
- Segments d'acheteurs, offres aux anciens : refusé (§3, CRM eBay).
- Rapports asynchrones de la Marketing API (`ad_report_task`) : la sponsorisation est lue dans les frais réels des
  versements (`pubrapport`, `api/_lib/ebay-pub.js`), comme déjà décidé le 9 déc.
- Conversion d'une autre devise : jamais (une commande en GBP/USD est écartée et comptée à part).

## 4. Les API officielles d'eBay utilisées (liens de la doc)

Vérification demandée le 22 déc. (developer.ebay.com ouvert au réseau de la session) : la page de doc a répondu par une
redirection vers `developer.ebay.com/develop/api/sell/analytics_api` puis **403** au client de la session ; elle n'a donc
**pas pu être relue en entier**. Les noms ci-dessous sont ceux déjà utilisés en production par `api/_lib/ebay-analyse.js`
et `api/_lib/ebay-tableau.js` (routes `trafic`, `entonnoir`, `sante`), que VRM appelle sans erreur ; le code les lit
**par clé** (`header.metrics[i].key`), jamais par position, et une métrique absente vaut « — ».

| besoin | appel | doc |
|---|---|---|
| impressions, vues, sources, ventes (jour, annonce) | Analytics `GET /sell/analytics/v1/traffic_report` (`dimension=DAY` ou `LISTING`, `filter=marketplace_ids:{…},date_range:[AAAAMMJJ..AAAAMMJJ]`, 90 j au plus) | https://developer.ebay.com/api-docs/sell/analytics/resources/traffic_report/methods/getTrafficReport |
| niveau vendeur et critères | Analytics `GET /sell/analytics/v1/seller_standards_profile` | https://developer.ebay.com/api-docs/sell/analytics/resources/seller_standards_profile/methods/findSellerStandardsProfiles |
| réclamations (pas reçu, pas conforme) | Analytics `GET /sell/analytics/v1/customer_service_metric/…` | https://developer.ebay.com/api-docs/sell/analytics/resources/customer_service_metric/methods/getCustomerServiceMetric |
| frais, versements, frais hors vente, pub débitée | Finances `GET /sell/finances/v1/transaction`, `/payout` (lus par la route `argent`, rangés dans `ebay_versements`) | https://developer.ebay.com/api-docs/sell/finances/resources/transaction/methods/getTransactions |
| commandes, pays, acheteur, offre, « vendu par la pub » | Fulfillment `GET /sell/fulfillment/v1/order` (déjà rangées) | https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrders |
| sponsorisation par annonce | frais `AD_FEE` réels des versements (`pubrapport`) ; Marketing `ad_report_task` NON utilisé (§3) | https://developer.ebay.com/api-docs/sell/marketing/resources/ad_report_task/methods/createReportTask |
| offres reçues | Trading `GetBestOffers` (`BestOfferStatus=All`, 2 pages de 100) | https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetBestOffers.html |
| retours | Post-Order `GET /post-order/v2/return/search` (route `retours`) | https://developer.ebay.com/devzone/post-order/post-order_v2_return_search__get.html |

Taux recalculés par VRM (jamais lus tout faits) : taux de clic = vues venues de la recherche ÷ impressions dans la
recherche ; conversion = ventes ÷ vues ; ROAS = ventes générées ÷ coût de la pub (définition d'eBay).
À refaire par une session dont le client lit la doc : comparer cette table aux pages citées.
