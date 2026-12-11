# 9 déc. 2026 · eBay : « Analyse » (lot `ebay-analyse`)

Julien : « fais des trucs de ouf pour eBay ». Trois blocs, rangés dans l'onglet eBay (lot `espace-ebay`) sous la
rubrique **Analyse** (`src/ebay/espace.js`, `sec: 'analyse'`, rendue par `rendreEbay` d'App.jsx). Tout est LU par
l'API officielle d'eBay, sur SON compte, par la route existante `api/ebay.js` (aucune nouvelle fonction : 12 au plus).

## Ce qui est livré

| bloc | lecture eBay | règle (pure) | ce que l'écran dit |
|---|---|---|---|
| **Pourquoi ça ne vend pas** | Sell Analytics `traffic_report` (dimension `LISTING`, 30 jours jusqu'à hier, marché du compte) : `LISTING_IMPRESSION_TOTAL`, `LISTING_IMPRESSION_SEARCH_RESULTS_PAGE`, `LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE`, `LISTING_VIEWS_TOTAL`, `TRANSACTION` | `src/ebay/analyse.js` `lireEntonnoir`, `gesteUtile`, `classerEntonnoir` | l'entonnoir (affichages → clics → vues → ventes, barres à l'échelle log) et UN geste par annonce |
| **Ton niveau vendeur** | `seller_standards_profile` (CURRENT + PROJECTED), `customer_service_metric/{ITEM_NOT_AS_DESCRIBED,ITEM_NOT_RECEIVED}/CURRENT` | `lireNiveauVendeur`, `pourMonter`, `lireServiceClient` | le niveau (Top Rated / Au-dessus / Sous le standard), le prévu, chaque critère avec SA valeur, le seuil et la période d'eBay ; « pour monter » : N incidents de trop, N ventes qui manquent |
| **Annonce plus visible** | Trading `GetItem` (10 annonces par lecture, `suite`), Taxonomy `get_default_category_tree_id` + `get_item_aspects_for_category` | `analyserAspects`, `remplissage`, `serieCertaine` | ce qui manque (obligatoire / conseillé), ce qui est faux ; « Compléter N annonces » envoie le CERTAIN seul, SUR SON TOUCHER |

Serveur : `api/_lib/ebay-analyse.js` (`creerAnalyseEbay`), actions `entonnoir`, `niveauvendeur`, `aspectsannonces`,
`completeraspects` (cette dernière dans `commerciales` : journalisée « Ce que VRM a fait »).
Écran : `src/ebay/AnalyseEbay.jsx` (styles dans `src/ebay/espace-ebay.css`, classes `.eban-*`), textes `eban.*`
(`src/i18n/langues/{fr,en,es,it,de}/ebayAnalyse.js`), rubrique `ebe.r.analyse`.

## Les règles qui comptent

- **Le geste utile**, dans l'ordre : vend · trop tôt (< 7 j) · pas su · peu vue (< 100 affichages) ⇒ caractéristiques
  (ou le titre si rien ne manque) · peu cliquée (≥ 200 affichages en recherche ET clic < 1 %) ⇒ photo de couverture ·
  vue sans achat (≥ 30 vues, 0 vente) ⇒ « revois ton prix » **sans aucun montant** (refus du 11 oct. : jamais un prix
  conseillé ; `gesteUtile` rend `{ cle: 'prix' }` et rien d'autre). Le taux de clic est calculé sur les NOMBRES d'eBay.
- Métrique lue par CLÉ d'en-tête (jamais par position) ; `applicable: false` ⇒ `null` (« — »), jamais 0 ; une annonce
  en ligne absente du rapport est dite (`absentes`), pas comptée à 0.
- **Remplir** : certain = valeur de la fiche du N° (UNE fiche porte ce N°, par SKU `VRM-{n°}` / lien, §5) acceptée
  telle quelle par eBay (texte libre, ou présente À L'IDENTIQUE dans la liste fermée ENTIÈRE). Proche (accents, casse,
  « 42.5 » / « 42,5 ») ou liste incomplète ⇒ proposé, un toucher chacun. Une pointure EU ne remplit jamais une taille
  US/UK. La fiche donne marque et taille (lues par Vinted, `vinted_inventory`) ; couleur et code de style : vides
  aujourd'hui (aucune source certaine), donc « à remplir sur eBay ».
- **Écrire** (`completeraspects`) : sans `confirme` ⇒ rien ; un champ de prix, quantité, livraison dans la demande
  (`CHAMPS_INTERDITS`) ⇒ refusé avant eBay ; le XML ne porte que `ItemID` + `ItemSpecifics` (l'ensemble, les autres
  caractéristiques recopiées) ; une caractéristique remplie n'est JAMAIS écrasée, sauf correction dont l'`avant` est
  encore la valeur d'eBay ; valeurs revalidées contre la catégorie relue juste avant ; annonce RELUE après (eBay
  accepte sans appliquer ⇒ « pas relu », jamais « fait »).
- **Droit** : le scope `sell.analytics.readonly` était déjà demandé à la connexion. Un jeton plus ancien ⇒ 401/403 ⇒
  `reason: 'scope'` ⇒ UNE ligne « Reconnecte eBay pour voir ceci » en tête, les blocs sans leur propre bouton.

## Preuves

- `node scripts/audit-ebay-analyse.cjs` : 48 contrôles, la vraie route EXÉCUTÉE contre un faux eBay (réponses à la
  forme de la documentation). `--prouve` : 20/20 mutations rougies (sans clic, prix accepté, écrasement, hors liste,
  hors catégorie, avant changé, specs perdues, sans relecture, prix dans le XML, pas de journal, lecture par position,
  non applicable = 0, droit vide, prix avec montant, photo sans seuil, pointure US, proposé posé, série avec proposé,
  « trop » sans plancher, écran sans confirmation). `--avant` (arbre `b0342d6b3`) : rouge.
- Banc `scripts/bancs/ebay-analyse.cjs` : la route réelle sert l'app (dist/), 390 tactile clair, droit manquant,
  1512 sombre ; Annuler ⇒ rien ; Compléter ⇒ Marque + Pointure seulement ; captures regardées.

## Geste de Julien

Si son jeton eBay date d'avant le droit Analytics : **Réglages → Comptes eBay → Reconnecter** une fois (l'écran le dit).
