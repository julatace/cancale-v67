# 9 déc. 2026 — eBay : vendre en Europe, soldes au plancher, authenticité garantie

Demande de Julien : « fais des trucs de ouf pour eBay ». Branche `claude/ebay-europe`. Tout passe par l'API officielle
de SON compte, par la route existante `api/ebay.js` (aucune nouvelle fonction `api/`, toujours 12).

## Ce qui est livré

### 1. Vendre en Europe (eBay.de, .it, .es)
- Règles pures : `src/ebay/europe.js` (partagées app + serveur). Zone euro SEULEMENT (`siteEurope` : DE, IT, ES et
  devise EUR) ; eBay.co.uk / eBay.com refusés (`hors-euro`), rien n'est jamais converti.
- Route : `europeprep` · `europeverif` · `europepublier` (`api/_lib/ebay-europe.js`).
  - `europeprep` relit l'annonce d'origine chez eBay (GetItem) : en euros, active, avec un N° (SKU `VRM-{n°}`), sinon
    409 `sans-numero` (sans identité, une vente ailleurs ne saurait pas la retirer). Pour chaque site : copie déjà là,
    politiques (Account API `fulfillment_policy?marketplace_id=`) — `politiques-off` (20403 : politiques pro pas
    activées), `politique-absente`, `port-offert` (une politique « livraison gratuite » est REFUSÉE), `scope` — et les
    caractéristiques demandées par la catégorie sur CE site (Taxonomy API), pré-remplies depuis l'annonce française.
  - `europeverif` : VerifyAddFixedPriceItem ⇒ frais d'insertion.
  - `europepublier` : `confirme:true` exigé AVANT le jeton ; prix vu = prix relu chez eBay (sinon `prix-change`) ;
    copie déjà en ligne sur le site (registre + balayage des annonces du même N°) ⇒ 409 `deja`. AddFixedPriceItem sur le
    site (`X-EBAY-API-SITEID`), `SellerProfiles` du site, **aucun `<ShippingDetails>`** (livraison gérée par eBay,
    l'acheteur paie, §2.8), même SKU. Le registre `ebay_europe{suffixe}` (`{ familles: { [n°]: { source, copies, retires } } }`).
- Une vente sur un site retire les autres : `retirerFreresEurope`, appelé par `relireCommandesCompte`
  (`api/_lib/ebay-relecture.js` : ouverture de l'app, cron, veille horaire). Vente PROUVÉE (`venteProuveeEbay` : payée,
  pas annulée), sœurs relues chez eBay (même N° par le SKU, actives), EndFixedPriceItem `NotAvailable`, 6 par passe,
  journal `ebay_retraits_auto` (`par:'europe'`), échecs dans `ebay_retraits_echecs`.
  Le retrait serveur après une vente Vinted (`jugerRetraitServeur`) accepte désormais plusieurs annonces d'un même N°
  SEULEMENT si elles sont toutes de la famille enregistrée (sinon, comme avant, rien : doublon à vérifier).
- Écran : `src/ebay/VendreEurope.jsx`. Traduction du titre et de la description par le traducteur INTÉGRÉ du navigateur
  (API Translator de Chrome, `traduireSurAppareil`) — aucune clé, aucune IA serveur (§2.9, 28 nov.) ; sans lui, la
  phrase dit « traduis à la main ». Il relit tout. Confirmation : le prix, « le port est payé par l'acheteur », « une
  vente sur un site retire les autres ».

### 2. Soldes eBay (prix barré)
- Règle : `src/ebay/soldes.js` `ligneSolde` — plancher `plancherEbay` (prix mini, sinon achat + 10 %, la même que
  `src/reglesAuto.js`) ; ni l'un ni l'autre ⇒ EXCLUE et dite ; garde `src/gardePrix.js` (mode main) ; 5–80 %, 3/7/14/30 j.
- Route : `soldesapercu` (les lignes, relues chez eBay avec leur plancher, `planchersEnLigne` dans `api/ebay.js`) ; la
  pose passe par `poserremise` existante qui, **désormais pour toute remise** (aussi l'ancien écran « Remises »), relit
  annonces et planchers après le jeton : une seule ligne sous le plancher, sans plancher ou dont le prix a bougé
  (`vus`) ⇒ 409 `plancher`, RIEN n'est envoyé.
- Écran : `src/ebay/SoldesEbay.jsx`. Rien de coché d'office ; une exclue n'a pas de case ; la confirmation liste les
  chiffres ; « Arrêter » = UN toucher (`retirerremise`, sans confirmation : remonter un prix ne coûte rien).

### 3. Authenticité garantie
- `src/ebay/authenticite.js` : `SEUILS_AG` (commentaire daté des sources), `agDitParEbay` (Browse API
  `qualifiedPrograms` contient `AUTHENTICITY_GUARANTEE`), `etatAG`, `parcoursAG`.
- ⚠️ **Seuils NON vérifiés dans la doc officielle** : ebay.fr, ebay.de et developer.ebay.com sont injoignables depuis
  la session (DNS bloqué). Trouvé : US ≥ 150 $ (page officielle) ; DE 100 € (presse 2021 seulement) ; FR/IT/ES :
  rien ⇒ `null` = pas su. Le badge « Garantie » ne s'affiche QUE sur la réponse d'eBay (action `authenticite`, jeton
  d'application, 20 annonces au plus, les siennes seulement).
- Parcours d'une commande (Ventes · eBay, dans le détail de la commande) : `ParcoursAuthenticite` lit
  `lineItems[].program.authenticityVerification.status` (PENDING / PASSED / FAILED / PASSED_WITH_MINOR_DEFECT) et
  `lineItemFulfillmentStatus` ; « chez l'acheteur » après une vérification réussie = « pas su » (l'API ne le dit pas).
  ⚠️ Forme NON mesurée sur son compte (aucune commande avec authentification en base).

### Branchement
- Écran eBay → Promotion (`App.jsx`, `sec==='promo'`) : `EbayOuf` (`src/ecrans/Ebay.jsx`) sous les remises. À déplacer
  dans `src/ecrans/EspaceEbay.jsx` quand la PR `claude/espace-ebay` sera fusionnée (elle n'existait pas encore).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/ebayEurope.js`. Quoi de neuf : `ebay-europe`.
- Droits OAuth : inchangés (`sell.account`, `sell.marketing`, `sell.fulfillment` déjà demandés ;
  Browse par le jeton d'application). Pas de « Reconnecte eBay » général ; un 401/403 ⇒ l'état `scope` le dit au site.

## Preuves
- `node scripts/audit-ebay-europe.cjs` : exécute la VRAIE route, la relecture et le retrait serveur sur une fausse base
  et un faux eBay (réponses inventées de la vraie forme). 53 verts ; sur `origin/main` : 35 rouges. Mutations
  (`--mutation=nom`) : plancher, euro, port, toucher, sœurs, prix ⇒ toutes rouges.
- `scripts/bancs/ebay-europe-ecran.cjs` : 390 tactile et 1512, clair et sombre, avec et sans traducteur.
- `scripts/bancs/ebay-complet-route.cjs` adapté (la remise exige désormais des planchers) : mêmes rouges qu'`origin/main`.

## Pas fait / à savoir
- Une baisse de prix automatique (automatismes eBay) PENDANT des soldes pourrait se cumuler : la baisse garde son
  plancher, la remise aussi, mais le prix soldé d'une annonce baissée ensuite n'est pas relu par eBay contre le
  plancher. À traiter si les deux sont allumés en même temps.
- Annonces à variantes : refusées (« fais-le sur eBay »).

## Geste de Julien
- Pour publier en Europe : sur eBay, avoir les politiques professionnelles et une politique d'expédition (acheteur
  paie) sur eBay.de / .it / .es — l'écran dit lequel manque, site par site.
