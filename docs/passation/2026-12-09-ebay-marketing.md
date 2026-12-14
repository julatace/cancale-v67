# 9 déc. 2026 — eBay Marketing : promotion rentable ?, soldes, remise sur plusieurs articles

Branche `claude/ebay-marketing`. Demande de Julien : trois fonctions eBay par l'API officielle Marketing
(`sell/marketing`), toutes sur SON toucher ou éteintes par défaut.

## Ce qui existait déjà (et qu'on a gardé)
- `api/_lib/ebay-apres-vente.js` (17 oct.) : Promoted Listings **Standard** (campagne `COST_PER_SALE`, taux 2–100 %),
  promouvoir / changer le taux / arrêter, sur son clic confirmé ; aucune campagne au coût par clic n'est lue ni créée.
- `api/_lib/ebay-remises.js` (11 nov.) : remise sur une période (`item_price_markdown`) et par quantité
  (`item_promotion`, `VOLUME_DISCOUNT`), `applyFreeShipping:false` toujours, date de fin dite.
- Droit `sell.marketing` déjà dans les SCOPES (`api/_lib/ebay.js`) : il n'arrive qu'au prochain consentement ; un 401/403
  rend la raison `scope` et l'écran dit « Reconnecter eBay ».

## Ce qui est ajouté
1. **Règles pures** `src/ebay/marketing.js` (app + serveur) : `MARKETING_DEFAUT` (promotion **éteinte**, aucun plafond),
   `reglerMarketing` (allumer exige un plafond), `jugerTaux` (éteinte ⇒ refus ; au-dessus du plafond ⇒ refus),
   `trierRemise` (le plancher par `gardePrixRegle` de `src/gardePrix.js` : prix après remise arrondi au centime INFÉRIEUR,
   comparé au plancher prix mini, sinon achat + 10 %, remonté de la majoration eBay), `rentabilitePromo`.
2. **Serveur** `api/_lib/ebay-marketing.js`, branché dans `api/ebay.js` (aucune 13e fonction) :
   - `marketinglire` / `marketingregler` : SES réglages par compte sous `ebay_tokens_marketing` (préfixe gardé par la
     migration 014 : un navigateur ne peut pas l'écrire) ; allumer exige `confirme:true` ET un plafond ;
   - `promotion`, `promouvoir`, `changertaux` passent par la **garde** (éteinte ⇒ 409 `eteint`, au-dessus ⇒ 409 `plafond`,
     réglage pas lu ⇒ 503) AVANT tout appel à eBay ; `arreterpromo` reste toujours possible ;
   - `promorentable` (lecture seule) : Finances `getTransactions` (90 j, 5 pages de 200 au plus, signé comme le reste) ;
     une vente promue = une commande qui porte des frais `AD_FEE` (transaction `NON_SALE_CHARGE` à part, reliée par
     `orderId` ou `references[ORDER_ID]`, OU frais dans `orderLineItems[].marketplaceFees[]`, déjà déduit de `amount` ;
     un crédit d'AD_FEE se soustrait ; un remboursement ⇒ reçu « pas su »). Bénéfice après frais = reçu − promotion −
     prix d'achat du N° (SKU de la commande rangée `ebay_orders`, UNE ligne seulement — un lot ne se divise jamais —,
     achat tiré du plancher publié `vrm_planchers_ebay`). Couverture : coût « au moins » si la lecture n'est pas
     complète, bénéfice « sur k/N », autre devise écartée et comptée, jamais convertie.
3. **Remises** (`ebay-remises.js`) : `remiseapercu` (rien n'est envoyé) puis `poserremise` trient contre le plancher ;
   chaque article écarté est rendu avec sa raison (`plancher`, `sans-plancher`, `sans-numero`, `plancher-pas-su`,
   `prix-pas-su`, `devise`) ; tous écartés ⇒ 409, rien envoyé. La remise multi-articles est jugée sur le palier le plus fort.
4. **Plancher publié** : `src/ebay/publierPlanchers.js` publie aussi quand `vrm_ebay_marketing_actif` (posé à
   l'ouverture d'eBay → Promotion, clé synchronisée ajoutée à la liste d'App.jsx).
5. **Écran** eBay → Promotion : `src/ebay/MarketingEbay.jsx` en tête (interrupteur éteint, plafond, « Rentable ? » :
   ventes promues · coût · bénéfice après frais « sur k/N », « — » si pas su, « Reconnecter eBay » si droit manquant,
   « Pourquoi ? » replié) ; `EbayPromotion` éteint « Promouvoir » / « Changer le taux » tant que la promotion est éteinte
   ou au-dessus du plafond ; `EbayRemises` demande l'aperçu, la confirmation NOMME les écartés, et les types s'appellent
   « Soldes de boutique » / « Remise sur plusieurs articles ». Textes `emk.*` dans les 5 langues ; « Quoi de neuf »
   `ebay-marketing`.

## Preuves
- `node scripts/audit-ebay-marketing.cjs` : la VRAIE route `api/ebay.js` devant un faux eBay à la forme documentée
  (Marketing v1 : `ad_campaign`, `bulk_create_ads_by_listing_id` en 207, `item_price_markdown` / `item_promotion` en 201 +
  `Location` ; Finances v1 : SALE, NON_SALE_CHARGE `AD_FEE`, `references`, `orderLineItems`, 2 pages) et une fausse base
  PostgREST. 34 contrôles + 4 mutations rouges (`plancher`, `defaut`, `plafond`, `garde`). Sur l'arbre d'`origin/main`
  (git archive) : 25 rouges, dont la promotion qui part alors qu'elle devrait être éteinte et la remise qui envoie un
  article sous son plancher.
- `scripts/bancs/ebay-marketing.cjs` : rendu réel, 390 tactile et 1512, SOMBRE ; captures
  `scripts/bancs/captures/ebay-marketing-*.png` regardées.
- `scripts/bancs/ebay-complet-route.cjs` (remises : annonces à SKU et plancher publié ; la projection `->>` d'un objet rend
  son JSON comme PostgREST) et `scripts/bancs/ebay-complet.cjs` (faux `remiseapercu`) mis à jour.

## ⚠️ Non mesuré
Aucun appel réel à eBay : la forme des frais `AD_FEE` vient de la documentation d'eBay (Finances v1 `Transaction`,
`FeeTypeEnum`). Une forme inattendue rend « — », jamais 0. Le droit `sell.marketing` n'arrive qu'après une reconnexion.

## Geste de Julien
Si l'écran dit « Reconnecter eBay » : eBay → Compte → Connecter (nouveau consentement, droit `sell.marketing`). Pour
promouvoir : poser son plafond de taux, puis allumer (confirmé).
