# 9 déc. 2026 — eBay instantané : vente vue en secondes, pub mesurée (branche `claude/ebay-instantane`)

Julien veut « le meilleur outil pour eBay ». Deux parties.

## 1. Une vente eBay vue en secondes ⇒ la paire part des autres sites

### Le choix : Trading Platform Notifications, pas ORDER_CONFIRMATION
- La Notification API d'eBay a bien un sujet `ORDER_CONFIRMATION`, depuis la version 1.6.6 du 1er déc. 2025, d'après une recherche web.
  developer.ebay.com n'était pas joignable depuis la session (réseau) : la page n'a pas été relue.
- S'abonner à ce sujet pour UN vendeur demande le droit OAuth `commerce.notification.subscription`, accordé par le vendeur lui-même. Ce droit n'est pas dans `SCOPES` (`api/_lib/ebay.js`). Le prendre forcerait chaque vendeur à RECONNECTER eBay.
- Le lot `ebay-temps-reel` (4 déc.) reçoit déjà les notifications Trading (`SetNotificationPreferences` : FixedPriceTransaction, AuctionCheckoutComplete, BestOffer, AskSellerQuestion).
  - Elles arrivent par une fonction existante : `api/ebay.js?mode=direct`, dont l'URL publique est `/api/ebay-direct`. Aucune 13e fonction n'est créée.
  - Leur signature est vérifiée : `Base64(MD5(Timestamp+DevID+AppID+CertID))`, horodatage à moins de 10 min. Une signature fausse donne 412.
  - Le « challenge » SHA-256 n'existe que pour la Notification API : il est déjà servi par `?mode=deletion` (suppression de compte).
- Décision : garder Trading. Si un jour on passe à ORDER_CONFIRMATION, il faudra ajouter le droit à `SCOPES` et faire reconnecter tout le monde.

### Ce qui se passe à la réception (`api/_lib/ebay-temps-reel.js` + `api/_lib/ebay-vente-direct.js`)
1. Signature vérifiée, puis la mémoire `ebay_direct` est écrite.
   - Une notification rejouée (même compte, même objet) répond « doublon » et ne fait rien d'autre.
   - Une vente nouvelle est notée à relire : `aRelire[ref|vente:id]`.
2. « Vendu ! » sonne UNE fois, et la veille de l'heure se tait.
3. La commande est **RELUE chez eBay**, jamais crue sur le corps de la notification (Fulfillment `getOrder`, avec le n° de commande de la notification).
   - Vendue = payée, ni annulée ni remboursée (`etatCommandeEbay` : pending, partial, shipped), ET la même annonce que la notification.
   - Sinon rien n'est retiré, et la ligne le dit (« vente pas prouvée »).
4. Le N° est trouvé par IDENTITÉ seulement (`numeroAnnonceEbay` : SKU `VRM-{n°}`, lien posé, n° d'annonce). Puis :
   - les annonces Vinted EN LIGNE de CE N° (`annoncesVintedParNumero`), avec leur compte ;
   - les annonces Leboncoin de CE N° (`annoncesLbcParNumero`, lectures complètes de moins de 24 h).
   - Un N° ambigu (deux fiches) ne retire rien.
5. Le résultat est rangé dans `ebay_tokens_vendu_direct`.
   - C'est une ligne SERVEUR seulement : le préfixe `ebay_tokens_` est protégé en écriture par le déclencheur de la 014, mais le navigateur peut la lire.
   - Le serveur n'écrit jamais `main`.
   - Les entrées sont idempotentes, par `site:id|commande`, et gardées 48 h.
6. Toute relecture ou écriture ratée répond **503**, et eBay rejoue la notification.
   - Un compte déconnecté (`not-connected`, `reconnecter`) est définitif : on répond 200, rien n'est retiré, et l'app rattrape le retrait.
7. L'extension **5.588.0** (`venduebaydirect`, `listeAvecDirect`) ajoute cette ligne aux chemins EXISTANTS : « vendue ailleurs ⇒ masquée sur Vinted » (`masquerAilleursTick`) et « retirer partout » (`retirerPartoutTick`).
   - Elle agit sur le compte de l'onglet, dans les plafonds, et la suppression reste à son toucher.
   - Une entrée du serveur n'est jamais effacée par la liste de l'app, et ne démasque jamais rien.
   - Elle agit même si l'app n'est pas ouverte.
8. La veille de l'heure reste le filet de sécurité.

**Écran** : Réglages → eBay → « eBay en direct ». La ligne d'une vente dit ce qui est parti : « masquée sur Vinted (1) · retirée de Leboncoin (1) », « aucune autre annonce à retirer » ou « vente pas prouvée chez eBay : rien retiré ».

**Limites, dites** :
- Une vente « à relire » n'est retentée que quand eBay rejoue sa notification. Les crons de 15 min et d'une heure ne la reprennent pas encore : c'est la suite possible.
- Un n° de commande à l'ancienne forme (`{ItemID}-{TxID}`) peut répondre 404 à `getOrder`. Dans ce cas rien n'est retiré, et l'app ou la veille rattrapent.

**Preuve** : `node scripts/audit-ebay-instantane.cjs`.
- 39 contrôles verts : la vraie route, une fausse base à état, un faux eBay, et le vrai `background.js`.
- 13 rouges sur `origin/main`.
- Les 8 mutations sont toutes prises : signature non exigée, corps cru, annulée prise pour vendue, ajout en double, relecture ratée acquittée, masquage par titre, extension qui ignore la ligne, oubli des 48 h.
- `audit-ebay-temps-reel` reste vert (47).

## 2. « La pub eBay rapporte-t-elle ? »

`api/_lib/ebay-pub.js` (actions `pubrapport` et `pubarreter` d'`api/ebay.js`) et `src/ebay/PubEbay.jsx`. L'écran est monté dans eBay → Promotion, au-dessus des réglages de promotion, pour chaque compte.

- **L'attribution est PROUVÉE** :
  - eBay ne facture une vente « coût par vente » que si la pub l'a amenée.
  - Un frais `NON_SALE_CHARGE` de type `AD_FEE` (Finances `getTransactions`, 90 jours) qui nomme l'annonce (`references` ITEM_ID) et la commande est la preuve, commande par commande.
  - Les rapports asynchrones de la Marketing API (`ad_report_task`) ne sont pas utilisés : ils n'en disent pas plus sur l'argent.
- **L'argent reçu** :
  - C'est la transaction SALE de la commande, moins le frais de pub posé à part.
  - Un frais posé DANS la vente (`marketplaceFees` AD_FEE) est déjà déduit : on le montre sans le retirer deux fois.
  - Commande remboursée ou contestée, ou panier de plusieurs annonces ⇒ « à vérifier », hors bénéfice.
- **Bénéfice après pub** :
  - Il vaut l'argent reçu moins le prix d'achat de CETTE paire. Le N° vient de `numEbayLu` (par identité) et le prix de `achatDuNumeroLu`.
  - Un prix pas saisi donne « — » avec le manque nommé. Plusieurs ventes d'une annonce à quantité : rien n'est deviné.
- **Total** :
  - On somme ce qu'on connaît, avec la couverture « k sur n ventes » et les manques comptés.
  - Plus de 600 opérations sur 90 jours ⇒ « au moins ».
  - Les frais sans annonce et les autres devises sont dits à part, jamais additionnés.
- **Campagnes** : seules les campagnes « coût par vente » de CE site, en cours ou en pause.
- **Arrêter une campagne** : SON toucher, puis la confirmation « Toutes ses annonces restent en ligne, sans pub ».
  - La campagne est relue avant : coût par vente, en cours.
  - Puis `pauseCampaign` (réversible sur eBay), puis une nouvelle relecture : « arrêtée » seulement si eBay dit PAUSED, sinon « envoyé, pas encore vu ».
  - L'arrêt est inscrit au journal (`commerciales`).

**Preuve** : `node scripts/audit-ebay-pub.cjs`.
- 20 contrôles verts : la vraie route, le faux Marketing et le faux Finances aux formes documentées, et les règles de l'écran compilées par esbuild.
- 10 mutations.
- La forme réelle d'un frais AD_FEE chez Julien n'a **pas été mesurée** (pas d'accès à sa base dans cette session). Si les `references` ne portent pas ITEM_ID, tout tombe dans « frais de pub sans annonce » : c'est dit à l'écran, jamais attribué au hasard.

## Gestes de Julien (sans terminal)
1. **Vercel → le projet vrm → Settings → Environment Variables** : vérifier que `EBAY_DEV_ID` existe en Production.
   - Sa valeur est le « Dev ID » de developer.ebay.com → Application Keys, jeu Production.
   - Ne la colle jamais dans le chat. Sans elle, « eBay en direct » dit « pas encore prêt » et la veille du quart d'heure reste seule.
2. VRM → Réglages → eBay → « eBay en direct » → allumer, pour chaque compte eBay.
3. Installer l'extension **5.588.0** dans chaque Chrome : remplacer le dossier, puis ⟳.
4. eBay → Promotion → « La pub rapporte-t-elle ? ». S'il dit « eBay n'a pas donné le droit », reconnecte eBay (Réglages → eBay) : un jeton ancien n'a pas `sell.marketing` ou `sell.finances`.
5. Rien à poser dans le portail développeur eBay : l'adresse de notification est envoyée par VRM (`SetNotificationPreferences`) quand tu allumes.
