# 28 nov. 2026 — Cote et entonnoir sur tous les sites, prix eBay ajusté ailleurs (`claude/cote-entonnoir-prix`)

Julien (28 nov.) : « fais le reste ». La suite de `2026-11-28-sneakers-cote.md` (§ « Ce qui reste ») et de
`2026-11-28-ebay-automatismes.md` (§5). **L'extension n'est PAS modifiée.** Aucune nouvelle fonction `api/`.

## Les décisions de Julien du jour (écrites dans CLAUDE.md §3, une ligne)
**Refusés — rien d'implémenté** : d'autres sites (Depop, Grailed, Wallapop, Wethenew) ; une hausse de prix automatique
quand une annonce attire des favoris ; la vente sur StockX. `audit-cote-entonnoir-prix` R1 (la ligne existe) et R2 (aucune
adresse de ces sites, aucune fonction « hausse sur favoris » dans `src/` ni `api/`).

## 1. La cote VRM prend Leboncoin et Vestiaire (`src/sneakers/ventesSites.js`)
- Module PUR, règles de l'app injectées (§11) :
  - **Leboncoin** (`ventesLbcCote`) : `lbc_ventes.data.ventes` ; seule une vente PROUVÉE (`isSeller === true`) ; annulée
    (`lbcAnnulee`) écartée ; prix = `price` (centimes, le prix final du détail) ; date = `dateVente`, sinon la date posée à
    la main (`vrm_lbc_dates`) ; **N° = `numeroLbcIdentite`** (lien posé, référence VRM, N° écrit, annonce créée par VRM) —
    jamais le « nXXX » d'un titre.
  - **Vestiaire** (`ventesVcCote`) : `ventesVcDe(avecNumerosVc(…))` (N° du produit, `numVcVente`) ; annulée
    (`vcVenteAnnulee`) écartée ; prix = **le prix de vente** `prixVente` sous la clé `sellerPrice`, en euros (pas le versé :
    la commission n'est pas la cote) ; date = `dateVenteVc`.
  - Prix pas lu, pas datée, autre devise ⇒ écartée ET comptée (jamais 0 €, jamais convertie).
- `assemblerVentes` : `{ ventes, sites: { vinted, ebay, leboncoin, vestiaire: { etat: 'lu'|'passu'|'lecture', n, ecartees } } }`.
  Un site pas lu ⇒ `n: null` (« pas lu » à l'écran), les autres cotent quand même ; aucun site lu ⇒ `ventes: null`.
- La source de l'app (`App.jsx`, `poserSourcesSneakers.ventes`) lit en plus `lbc_ventes` (projeté), `lbcListingsSession()`
  et `lireVentesVestiaire()` ; les ventes eBay portent leur `legacyItemId` (l'entonnoir). `stockage.js` accepte
  `{ ventes, sites }` et garde la couverture (`sitesVentesCote`).
- `coteVRM` rend `parSite` (combien de ventes de chaque site font CETTE cote).
- Écran : « Ventes lues : Vinted 12 · eBay 3 · Leboncoin pas lu · Vestiaire 0 (2 écartées…) » dans la calculette et la
  feuille Sneakers · Valeur (`src/sneakers/Couverture.jsx`), et « dont Vinted 2, Leboncoin 1 » à côté de chaque cote.
- §5 : la référence fabricant vient ENSUITE de la fiche de CE N° (`avecFiches`), sinon de l'unique du titre (comme Vinted) ;
  aucune vente ne reçoit un N° par sa référence. 50 articles de la même référence ⇒ aucune des 100 ventes reliée (C13).

## 2. L'entonnoir vues → favoris → ventes sur les quatre sites (`src/sneakers/entonnoir.js` `entonnoirSites`)
- `FOURNIT` = ce que chaque site donne (la même vérité que `PARITE` de `src/articles/modele.js`, vérifiée par E8) :
  Vinted, Leboncoin, eBay : vues et favoris (eBay : les **observateurs**) ; **Vestiaire : pas les vues**.
- Une donnée que le site ne fournit pas est `null` (« — »), même si une valeur traîne ; elle n'entre pas dans la somme et la
  couverture le dit (« vues lues sur 3 ») ; taux « — » dès que la couverture n'est pas complète.
- Une vente compte par IDENTITÉ `site:id` (Vinted `item_id`, eBay `legacyItemId`, Leboncoin `itemId`, Vestiaire
  `productId`) ; les ventes d'un site pas lues ⇒ « — » pour ce site.
- Feuille Sneakers · Entonnoir : un filtre par site (Tous · Vinted · Leboncoin · eBay · Vestiaire), une rangée par
  référence avec le détail par site, le pied dit ce qui manque (« Vestiaire ne donne pas les vues », « Sur eBay, les favoris
  sont les observateurs », « Ventes pas lues sur … »). Les annonces : celles de l'écran Annonces (tous sites) quand il les a
  construites, sinon la source de l'app (Vinted + eBay, dont maintenant les vues et observateurs eBay).

## 3. Le prix eBay ajusté proposé dans « Prix partout » et « Publier sur… »
- Une règle : `prixEbayAjuste(base, pct)` (`src/ebay/automatismes.js`) — +x % (SON réglage `vrm_ebay_majoration`, par
  compte, eBay › Automatismes), à l'euro supérieur, **jamais sous la base** ; réglage hors des choix ⇒ 0 %. La règle du
  plancher (`plancherBaisse` : prix mini, sinon achat + 10 %) n'est pas touchée : un plancher que la base respecte reste
  respecté.
- **« Changer le prix »** (`src/PrixPartout.jsx`, `src/ecrans/Feuilles.jsx`) : une rangée « +8 % sur eBay » (interrupteur,
  allumée d'office quand le réglage existe, « 100 € → 108 €, sur eBay seulement ») ; la rangée eBay, la garde du prix et
  l'envoi lisent le MÊME prix (`cibleDe`, `ajusteEbay` passé à `appliquerPrix`, appliqué à la SEULE rangée eBay).
- **« Publier sur… »** (`src/ecrans/PublierAgent.jsx`) : la même rangée (compte principal, celui des brouillons) quand eBay
  est parmi les sites ; le brouillon eBay part au prix ajusté ; la fiche d'un article dit le prix eBay ; Vinted, Leboncoin et
  Vestiaire gardent le prix de la fiche.

## 4. Preuves
- `node scripts/audit-cote-entonnoir-prix.cjs` (34 contrôles C/E/P/R) · `--mutation` (20 mutations, toutes rouges : vente
  pas prouvée comptée, N° lu dans le titre, versé au lieu du prix de vente, site pas lu dit 0, annulée comptée, rien lu ⇒ [],
  couverture perdue, vues Vestiaire inventées, ventes pas lues comptées 0, vente d'un autre site, vues dites 0, prix eBay sous
  la base, réglage hors choix, ajustement sur tous les sites, rangée/envoi/brouillon sans le prix ajusté, prix ajusté envoyé à
  un autre site, refus effacé de CLAUDE.md, site refusé implémenté).
- Sur le code d'avant (`git archive origin/main`), l'audit ROUGIT (les fonctions et la ligne CLAUDE.md n'existent pas).
- Verts : audit-sneakers, audit-ebay-automatismes, audit-traduction (5 langues), audit-tdz, audit-variables,
  audit-coherence, audit-quoi-de-neuf, audit-identite, audit-urssaf, audit-actions-app, audit-publier-agent,
  audit-publier-partout (G16 accepte `ajusteEbay`), audit-offres-auto, audit-fonctions-api ; build.
- Banc `scripts/bancs/cote-entonnoir-prix.cjs` (BANC_PORT 4961 et 4962) : 390 tactile et 1512, clair et sombre — V (Ventes
  lues par site), K (cote Vinted + Leboncoin, « dont Vinted 2, Leboncoin 1 »), E (quatre sites, Vestiaire « — »), P (+8 %
  ⇒ 108 € sur eBay seul, coupé ⇒ 100 €, « Appliquer » envoie 108 €), A (Publier sur… : rangée +8 %, prix eBay de la fiche) ;
  captures regardées. Données inventées dans le banc ; `outils/publier-agent/banc.jsx` accepte `?maj=8`.

## 5. Ce qui reste / pas mesuré
- Aucune lecture réelle : formes reprises des règles existantes (`ventesDeclarables`, `ventesFaites`, `fraisVc`).
- Une vente Vestiaire sans `prixVente` (`sellerPrice`) lu (extension avant 5.340) est écartée et comptée — pas estimée
  depuis le versé.
- « Publier partout » (l'autre feuille, `vrm_partout_prix`) garde son propre réglage ± par site ; le +x % eBay n'y est pas
  ajouté (ce n'était pas demandé).

## 6. Geste de Julien
Aucun.
