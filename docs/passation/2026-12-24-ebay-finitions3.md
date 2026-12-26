# eBay — finitions 3 (24 déc. 2026, branche `claude/ebay-finitions3-24dec`)

Les trois points laissés par `ebay-finitions2` (passation `2026-12-24-ebay-finitions2.md`), plus la forme de `GetBestOffers`.
Branche partie de `origin/claude/ebay-finitions2-24dec` (002e066), avec deux VRAIS merges : `origin/claude/ebay-p0-24dec`
(conflits résolus à la main dans `Accompagnement.jsx`, `ConnexionEbayBelle.jsx`, `GererEbay.jsx`, `nouveautes.js` — les deux
côtés gardés) puis `origin/claude/ebay-port-24dec` (`GererEbay.jsx`, `gerer.css`, `nouveautesLangues.js`). Rien sur `main`, pas de PR,
aucune écriture en base.

## 28 · Prix mini du « Premier article »

- Étape **Prix** de l'assistant (`src/ebay/Accompagnement.jsx`) : champ **« Prix mini »** facultatif, en euros seulement (la ligne
  `vrm_prix_mini` est en euros ; un compte en livres/dollars ne le propose pas). Règle pure `miniLu` (`src/ebay/accompagnement.js`) :
  vide · illisible · au-dessus du prix · ok ; illisible ou au-dessus ⇒ l'étape le dit (`ebf3.manque.*`) et « Continuer » attend.
- À « Oui, publier », une fois le N° obtenu (relié ou créé par p0), le prix mini est posé **à côté du N°** AVANT le `publish` :
  `poserPrixMini` (câblé dans `src/App.jsx`) écrit la ligne `vrm_reglages_auto › vrm_prix_mini.parNum[N°]` (`poserPrixMiniLigne`,
  comparer-et-échanger) et, si l'article vient d'être créé, `min` + `minAt` sur sa fiche « en attente ». Raté ⇒ l'annonce part quand
  même (sans plancher, aucun geste automatique sur son prix) et l'écran « En ligne » le dit (`data-eba-mini-issue`).
- La confirmation montre la ligne « Prix mini · posé à côté du N° ».

## 44 · Remettre en vente à un autre prix — garde AU SERVEUR

- `api/ebay.js` `handleRelance` accepte `nouveauPrix` (et `gardeConfirmeC`). Après les contrôles d'avant (annonce relue, identité
  par SKU, prix vu = prix chez eBay, pas de livraison gratuite), le nouveau prix est jugé par `jugerPrixRelance`
  (`api/_lib/ebay-relance.js`) :
  - le **plancher relu au serveur** (`plancherRelance`) : le plus haut de la publication `vrm_planchers_ebay` (prix mini des fiches,
    sinon SA règle générale, + majoration eBay) et de SON prix mini à côté du N° (`vrm_reglages_auto`, lu par PROJECTION
    `pm:data->cles->vrm_prix_mini`, jamais `select=data`) ;
  - la garde du prix existante (`gardePrixRegle`, mode « main ») : sous le plancher, chute, faute de frappe ⇒ **confirmable au
    centime près** (`gardeConfirmeC`), la règle de `handleRevise` ;
  - plancher **pas su** (publication absente/périmée et rien à côté du N°) ⇒ confirmation explicite aussi (jamais « aucun plancher ») ;
  - lecture ratée (planchers ou ligne) ⇒ 503 `plancher-pas-su`, rien n'est envoyé ;
  - au niveau ou sous le seuil d'acceptation automatique d'eBay (`ListingDetails.BestOfferAutoAcceptPrice`, lu) ⇒ refusé, même confirmé.
- Seul champ ajouté chez eBay : `<StartPrice currencyID>` (`xmlRelance(itemId, prixC, devise)`) ; même prix ou pas de prix ⇒
  l'identifiant seul, comme avant. La relecture après coup compare au nouveau prix.
- Écran (`src/ecrans/Ebay.jsx`, `EbayInactives.remettre`) : « Au même prix · X » / « À un autre prix » ; le prix tapé part tel quel ;
  si le serveur demande SA confirmation (`garde-prix` + `aConfirmer`), la feuille dit pourquoi, puis tout repart au serveur avec
  `gardeConfirmeC`. Textes en `tr()` (`ebf3.rel.*`). « Remettre en vente » en série (`SeriesEbay`) reste au même prix.

## 35 · eBay.be, .nl, .at, .ie

- `api/_lib/ebay-marches-table.js` : BE (SiteID 23, `EBAY_BE`, `www.befr.ebay.be`, fr-BE), NL (146, `EBAY_NL`, nl-NL),
  AT (16, `EBAY_AT`, de-AT), IE (205, `EBAY_IE`, en-IE), tous en EUR. `User.Site` : Belgium_French, Netherlands, Austria, Ireland ;
  **Belgium_Dutch n'est pas deviné** (« ? », la route refuse de publier plutôt que de publier dans une autre langue).
- Fuseaux (`src/ebay/justesse.js`) : Bruxelles, Amsterdam, Vienne, Dublin. « Vendre en Europe » : `SITES_EUROPE`, `DEVISES_EUROPE`,
  `SITES_EURO` (SA règle de prix en euros) ; caractéristiques préremplies AT = noms de eBay.de, BE = noms de eBay.fr (NL/IE : même
  nom seulement, aucune table inventée). Langue du bloc de questions : BE fr, AT de, IE en, NL en (VRM ne parle pas néerlandais).
- **Frais : « pas su »** pour ces quatre sites (la grille estimée `TABLE_FRAIS_EBAY` n'a qu'eBay.fr ; aucun chiffre inventé) ; la
  vérification à blanc d'eBay dit les vrais frais au moment de publier. Programme d'envoi international : « pas su ».
- ⚠️ NON MESURÉ : aucun compte de ces sites relié ; SiteID/Marketplace/SiteCodeType viennent de la documentation d'eBay.

### Extension : NE couvre PAS ces domaines pour les étiquettes — morceau pour le train extension

Aujourd'hui l'extension (5.799.0) ne lit les étiquettes que sur **ebay.fr et ebay.com** (ni .de/.it/.es/.co.uk, ni les nouveaux).
Une commande d'un compte BE/NL/AT/IE ouvrirait `https://{domaine}/ship/single/{orderId}` (`lienEtiquette`), que l'extension refuse
(domaine hors liste) : rien n'est lu, rien d'acheté — sûr, mais l'étiquette se récupère à la main. Le morceau à livrer (nouvelle
version, zip régénéré, `EXT_CAPACITES` + une capacité, ex. `etiquettesitesue`) :
1. `manifest.json` : `optional_host_permissions` et les `matches` du content script eBay : ajouter `https://*.ebay.de/*`,
   `*.ebay.it`, `*.ebay.es`, `*.ebay.co.uk`, `*.ebay.be`, `*.ebay.nl`, `*.ebay.at`, `*.ebay.ie` ;
2. `autoriser.js` `ORIGINES` et `background.js` `ORIGINES_EBAY` (demande de permission) : les mêmes ;
3. `background.js` `ETIQ_EBAY_DOMAINES` (liste blanche des domaines d'étiquette), `etiqEbayUrlPermise` (regex d'hôte
   `ebay\.(?:fr|com)`), `HOTE_CARTE.ebay`, la détection de site (`/ebay\.(fr|com)/`), `ouvrirFormulaireTiers` ;
4. `ebay-etiquette.js` `HOTE_EBAY` ; `popup.js` (détection de page, `HOTES_CADRE`) ;
5. garder la garde d'achat (`ETIQ_EBAY_URL_ACHAT`) inchangée : §2.8, VRM n'achète jamais d'étiquette.

## Forme de `GetBestOffers` (offresEbay)

La documentation de la Trading API (GetBestOffers, Output) nomme le conteneur des offres **`BestOfferArray`** (dans
`ItemBestOffersArray › ItemBestOffers`, et à la racine avec `Item` quand la requête porte un ItemID). VRM ne lisait que
`ItemBestOffers › BestOffers › BestOffer` : sur la forme documentée, **aucune offre n'était lue** (liste vide, statistiques à 0).
Nouveau module pur `api/_lib/ebay-offres-forme.js` (`groupesOffres`) utilisé par `offresEbay` (`ebay-gestion.js`) et `lireOffres`
(`ebay-stats.js`) : les deux noms acceptés, une offre (même BestOfferID) comptée une fois. ⚠️ NON MESURÉ sur son compte.

## Preuves

- `scripts/audit-ebay-finitions3.cjs` : exécute la VRAIE route `api/ebay.js` contre un faux eBay à la forme XML de la Trading API
  (GetItem d'annonce terminée, Verify/RelistFixedPriceItem, GetBestOffers documenté) et une fausse base qui sert les vraies
  projections. 42 contrôles verts ; **rouge sur l'arbre d'avant** (merge `HEAD~1` de ce lot : 32 rouges — l'ancienne route
  remettait en vente à 80 € en ignorant le prix demandé, 0 offre lue, comptes BE/NL/AT/IE envoyés sur le SiteID 71) ;
  **11 mutations, toutes rouges** (garde ignorée, ligne pas relue, « pas su » = aucun, le plus bas gagne, prix pas envoyé, seuil
  d'offre oublié, confirmation de n'importe quel montant, lecture ratée qui passe, forme ancienne seule, Autriche oubliée, prix mini
  jamais posé).
- `scripts/audit-ebay-europe.cjs` mis à jour : `europeprep` (route exécutée) propose 8 sites.
- Bancs (dist/ bâti sous le verrou) :
  - `scripts/bancs/ebay-premier-mini.cjs` (nouveau, 390 clair et 1512 sombre) : **17/17** — champ « Prix mini », 40 > 34,50
    refusé, confirmation « Prix mini 28,00 € · posé à côté du N° », écriture `vrm_reglages_auto › vrm_prix_mini.parNum["1"]`
    AVANT le `publish` (ordre des requêtes), écran « En ligne » : « Prix mini 28,00 € posé sur le N°1 ».
  - `scripts/bancs/ebay-inactives.cjs` : il était déjà ROUGE avant ce lot (il visait l'ancien chemin Annonces › « ⋯ » › Écran eBay,
    sans compte relié ni réponse « propriétaire » — eBay fermé aux clients). Remis sur l'onglet eBay (Annonces › Terminées par la
    session, `_ebay-ouvert.cjs`, registre `ebay_comptes`, statut avec comptes) ; scénario C mis à jour (choix « Au même prix ») ;
    nouveau scénario **Z** « À un autre prix » (70 tapé ⇒ le serveur demande la confirmation sous le prix mini 80 ⇒ « Oui, ce prix »
    ⇒ `gardeConfirmeC: 7000` ⇒ feuille finale à 70,00 € ⇒ UN `relancer` avec prix et confirmation). `BANC_SEUL=C,Z` : 42/42.
  - Captures regardées : `ebay-premier-mini-{390-clair,1512-sombre}-{mini-haut,mini,confirmation,publiee}.png`,
    `inactives-prix-{choix,saisie,garde,confirmer,fait}-{390,1512}.png` (dossier temporaire du banc).
