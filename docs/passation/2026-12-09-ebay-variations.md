# 9 déc. 2026 — eBay : une annonce, plusieurs variantes · plusieurs exemplaires

Branche `claude/ebay-variations-quantite`. Demande : « le meilleur outil eBay » — (1) plusieurs tailles
(ou couleurs…) d'un même modèle en UNE annonce eBay, chaque variante reliée à SON N° ; (2) une annonce
à quantité N pour qui vend du neuf, sans jamais survendre.

## Ce qui existait (lu avant de coder)

- La publication passe par **Trading `AddFixedPriceItem`** (`itemXml` dans `api/ebay.js`), un seul
  corps partagé par la vérification à blanc et la publication. L'Inventory API n'est que lue (stock
  créé par API). ⇒ les variantes passent par **`AddFixedPriceItem` + `<Variations>`**, le même chemin.
- `extraireItem` retirait déjà `<Variations>` pour ne pas relier une annonce entière au SKU d'une de
  ses variantes ; mais **aucun SKU de variante n'était lu** : un N° vendu en variante sur eBay restait
  invisible à « déjà en vente sur eBay » (`dejaChezEbay`). Prouvé sur `origin/main` : publier seul le
  N°42, déjà variante d'une annonce en ligne, partait (HTTP 200, contrôle P6).
- La quantité : `parametres.quantite` (1–999) partait déjà ; « une quantité > 1 est son choix ». Le
  modèle de stock existant pour plusieurs exemplaires est le **stock auto** de l'extension :
  `vinted_bleam.comptes[uid].stockAuto.stock[n°] = compte` — **UN N° portant un compte**.

## Décisions

1. **Une variante = un N°.** Chaque variante porte le SKU `VRM-{n°}` de SON brouillon, posé par la
   route (`preparerVariations`, `skuDeNumero`) — jamais un `sku` envoyé par le navigateur. Quantité 1
   par variante. Deux variantes au même N°, deux valeurs pareilles, un N° absent ⇒ rien ne part.
2. **Plusieurs exemplaires = UN N° avec un compte** (la règle du stock auto). Donner un N° à chaque
   exemplaire ferait N emplacements pour une annonce à un seul SKU ; un N° désigne un emplacement réel
   et ne se réattribue jamais. Quand le compte tombe à 0, le N° est épuisé comme une vente — jamais redonné.
3. **Vendue sur eBay** : eBay baisse lui-même la quantité (variante à 0, ou lot − 1). La vente arrive
   par la commande (`lineItems[].sku` = le SKU de la variante, forme de la doc Fulfillment) et marque SON
   N° par les chemins existants (`numDeSkuEbay`).
4. **Vendue AILLEURS** (retrait serveur, `vrm_ebay_retrait_auto` allumé) :
   - variante ⇒ **cette variante à 0** (`ReviseInventoryStatus` ItemID + SKU), jamais l'annonce entière
     terminée ; le 0 est relu chez eBay avant d'être dit ;
   - lot ⇒ **− 1**, une fois par vente (la clé `vinted:{tx}` réservée au journal `ebay_retraits_auto`
     AVANT d'écrire, comparer-et-échanger) ; relu : plus que voulu ⇒ « incertain », jamais « fait » ;
     le dernier exemplaire ⇒ le retrait d'avant (annonce terminée) ; une vente sans identité ⇒ rien
     (raison `lot-pas-su`, dite avec son geste).
   - **une lecture ratée ne change rien** (variantes pas lues, `QuantitySold` absent ⇒ `sku-pas-su`).
5. Pas de règle d'offre sur une annonce à variantes (eBay n'en prend pas) ; pas d'enchère ; livraison
   gérée par eBay (§2.8) — aucun `<ShippingDetails>`, jamais « gratuite ».

## Ce qui a été fait

| où | quoi |
|---|---|
| `api/_lib/ebay-variations.js` | règles pures : `preparerVariations`, `variationsXml`, `lireVariations`, `lireQuantite`, `decisionVariante`, `decisionQuantite`, `quantitePublication` |
| `api/ebay.js` | `itemXml` émet `<Variations>` (ni SKU, ni prix, ni quantité d'annonce) ; `extraireItem` lit `variantes` ; `dejaChezEbay` voit les SKU de variantes ; routes `variantesverif`, `variantespublier` (confirmation, numérotation 013, chaque N° cherché sur tous ses comptes, UUID), `quantiteslire` (lecture seule, 503 « pas su ») |
| `api/_lib/double-vente.js` | `annoncesEbayParNumero` : chaque variante sous SON N° (`variante: sku`) |
| `api/_lib/ebay-retrait-serveur.js` | variante à 0, lot − 1 (une fois par vente), relus |
| `api/email-inbound.js` | `cleVente` (la transaction) passée au retrait serveur |
| `src/ebayVariations.js` | règles de l'écran : `proposerVariantes` (brouillons cochés, même catégorie, même compte, la caractéristique qui change), `lignesStock`, `ligneRelue` |
| `src/ebay/VariationsEbay.jsx` | `FeuilleVariantesEbay` (tout ce qui part, « Vérifier », confirmation, publication) et `FeuilleStockEbay` (relu à l'ouverture, « — » quand pas su) |
| `src/ecrans/Ebay.jsx` | bouton « Une annonce, N variantes » quand 2 brouillons ou plus sont cochés ; « Stock sur eBay · N » ; le planificateur voit les N° déjà en variante |
| `src/i18n/langues/*/ebayVariations.js` | les textes, 5 langues ; `ebpub.retrait.lot-pas-su` dans `ebayPublication.js` |

## Preuves

- `node scripts/audit-ebay-variations.cjs` : 43 contrôles verts, dont 8 mutations (toutes rouges) — règle pure,
  écran, la VRAIE route `api/ebay.js` (faux eBay), la VRAIE `retirerEbayServeur`. Rouge sur
  `origin/main` (modules absents, `action inconnue`, et P6 : un N° déjà variante republié seul).
- `scripts/bancs/ebay-variations.cjs` : 390 px tactile et 1512 px, clair et sombre ; captures regardées.

## Non mesuré (à vérifier au premier usage réel)

- Que `GetMyeBaySelling` rende `<Variations>` (avec SKU) dans `ActiveList` — forme de la doc. S'il ne
  le fait pas, `dejaChezEbay` ne voit pas les variantes et la garde de l'écran reste seule.
- La sémantique de `<Quantity>` dans `ReviseInventoryStatus` (disponible ou total). Les deux sens ne
  survendent pas : la relecture vérifie `disponible ≤ voulu`, sinon « incertain ».
- La forme exacte des `lineItems` eBay d'une variante vendue (`sku` de la variante, selon la doc).

## Geste de Julien

Aucun. Pour essayer : eBay → Annonces → Brouillons, cocher 2 brouillons ou plus du même modèle
(même catégorie), « Une annonce, N variantes ».
