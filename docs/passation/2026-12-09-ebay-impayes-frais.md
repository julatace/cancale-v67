# 9 déc. 2026 — eBay : l'acheteur qui ne paie pas · les frais détaillés par vente

Branche `claude/ebay-impayes-frais`. Demande : « le meilleur outil eBay » — deux fonctions.

## 1. L'acheteur qui ne paie pas

**Où** : l'écran Ventes (`?tab=ventes`, `src/ecrans/Comptabilite.jsx`), juste sous « commandes eBay à vérifier
avant de poster », bloc « Acheteurs qui n'ont pas payé », chargé à la demande. Il n'apparaît que s'il y a une
commande eBay non payée. ⚠️ Pas dans eBay → Ventes : `?tab=plat_ebay&section=ventes` ouvre l'écran Ventes natif,
l'ancien `EbayVentes` (`src/ecrans/Ebay.jsx`) n'est plus joignable (mesuré au banc le 9 déc.).

**La règle** (`api/_lib/ebay-impayes-frais.js`, importée telle quelle par l'app et par la route) :
- impayée = `orderPaymentStatus` ni `PAID` ni remboursée, et aucune annulation en cours
  (`cancelStatus.cancelState` vide, `NONE_REQUESTED` ou `CANCEL_REJECTED`) ;
- délai d'eBay : **4 jours calendaires** après `creationDate` (`DELAI_IMPAYE_JOURS`) ⇒ « prête » ;
  avant ⇒ « Délai d'eBay jusqu'au … », sans bouton ; date illisible ⇒ « Date d'achat pas lue », sans bouton.

**Le geste** (`annulerimpaye`, une action par paramètre dans `api/ebay.js`, journalisée avec les autres gestes) :
1. « Annuler » ⇒ la feuille de confirmation (marquée irréversible). Rien ne part avant SON « Annuler la commande ».
2. Le serveur exige `confirme:true` AVANT même de demander le jeton.
3. Il RELIT la commande (`GET /sell/fulfillment/v1/order/{id}`) : encore impayée, délai passé, pas déjà en annulation —
   sinon 409, rien envoyé.
4. `POST /post-order/v2/cancellation` (IAF, signé pour l'UE) avec `{ legacyOrderId, cancelReason: 'BUYER_NOT_PAID', buyerPaid: false }`.
5. Il RELIT la commande : `CANCELED` ⇒ « fait » ; sinon « Demande partie, eBay n'a pas encore confirmé » (jamais « fait »).
   Coupure ou 5xx ⇒ 504 « incertain ». Refus (4xx) ⇒ « annule sur ebay.fr, motif "l'acheteur n'a pas payé" ».
6. **Seulement** quand c'est relu `CANCELED`, la commande rangée est marquée annulée par le chemin d'avant
   (`annulerCommandeRangee`, le même que pour une annulation acceptée). `commandeEbayEngagee` ne la compte plus
   ⇒ le N° revient au stock par les règles existantes. Aucune autre écriture.

⚠️ **NON MESURÉ** : le motif `BUYER_NOT_PAID` et les formes viennent de la documentation d'eBay telle que je la
connais ; developer.ebay.com n'était pas joignable depuis la session (réseau bloqué) et aucune commande impayée
n'existe en base. Si eBay refuse ce motif, l'écran le dit et donne le geste à faire sur ebay.fr — jamais « fait ».
À la première vraie annulation, vérifier la réponse et corriger la constante `RAISON_IMPAYE` si besoin.

## 2. Les frais eBay détaillés par vente

**Où** : eBay → Argent (`?tab=plat_ebay&section=argent`, `ArgentEbay` de `src/ebay/EspaceEbay.jsx`), en bas, bloc « Frais eBay par vente » du compte affiché, le mois au choix (12 derniers).

**Lecture** (`fraisventes`) : Finances API `getTransactions` (`apiz.ebay.com`, signé), le mois demandé avec un jour
de marge de chaque côté (fuseau de Paris), 10 pages de 200 au plus (au-delà : « Lecture partielle », dit).
Groupé par commande (`fraisParCommande`) :
- payé par l'acheteur = `totalFeeBasisAmount` de la vente ;
- frais de vente = `FINAL_VALUE_FEE`, frais fixe par commande = `FINAL_VALUE_FEE_FIXED_PER_ORDER`
  (dans `orderLineItems[].marketplaceFees[]`), autres frais = tout autre type ;
- publicité = transaction `NON_SALE_CHARGE` `AD_FEE` liée à la commande (`orderId` ou référence `ORDER_ID`) ;
- ce qu'il reçoit = le net de la vente − les frais hors vente liés.

**Mises à part, nommées, jamais comptées ni converties** : autre devise (`devise:USD`), frais pas détaillés (le détail
ne fait pas `totalFeeAmount`, ou ce total manque, ou un montant est illisible), remboursement ou litige sur la commande,
montant pas lu, frais sans vente lue dans le mois.

**Totaux** : « Reçu ce mois, au moins » + « N ventes sur M comptées ». Lecture ratée ⇒ « Frais pas lus » + Réessayer
(jamais un 0, pas d'export). Jamais « encaissé ».

**CSV** : « Exporter CSV » fabrique le fichier dans le navigateur (`csvFrais`, Blob, aucun envoi), avec le MÊME bilan
que l'écran : une ligne par vente comptée, les mises à part avec leur raison et des cases vides, la ligne « Total (au
moins) » avec la couverture. Séparateur « ; », virgule décimale, BOM UTF-8 (Excel français).

VRM n'achète aucune étiquette ici (vérifié par l'audit) ; aucune donnée d'acheteur n'est rangée.

## Preuves

- `scripts/audit-ebay-impayes-frais.cjs` : 66 contrôles (liste, route avec faux eBay, chemin du N°, frais, CSV, route
  des frais, câblage, textes en 5 langues ≤ 8 mots, ni « paire » ni « encaissé »). **Rouge sur origin/main** (le module
  n'existe pas : 2/12) ; **rouge sous 7 mutations** (sans confirmation, « fait » sans relecture, délai pas relu, autre
  devise comptée, frais inconnus comptés, couverture fausse, CSV différent) ; une copie témoin non mutée reste verte.
- `scripts/bancs/ebay-impayes-frais.cjs` : vrai `dist/`, données inventées, 390 tactile et 1512, clair et sombre —
  prête / en attente / payée absente, confirmation avant tout envoi, « Garder » n'envoie rien, une requête confirmée,
  « envoyée » jamais « fait », « fait » relu ; vente comptée aux nombres d'eBay, vente en USD mise à part et nommée,
  « au moins » + 1 sur 2, CSV téléchargé aux mêmes nombres ; frais en panne ⇒ Réessayer ; ≥ 44 px, aucun débordement.
  Hors CI (lancé à la main ; la liste des bancs de CI n'a pas été touchée).

## Geste de Julien

Aucun. À la première commande impayée réelle : toucher « Annuler », puis regarder sur ebay.fr que la vente est bien
annulée (motif non mesuré, voir plus haut).
