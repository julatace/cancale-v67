# 1er déc. 2026 — « Tout compter » 2 : les achats eBay rangés, le halo « vendue » sur chaque site

Julien (1er déc.) : « je veux que tu comptabilises toutes les ventes, les achats etc ».
Branche `claude/tout-compter-2`, partie de `claude/tout-compter` (PR #1627, elle-même sur #1620) — **à fusionner APRÈS #1620 puis #1627**.
Comble les deux limites dites par `2026-12-01-tout-compter.md` §4.
Audit : `scripts/audit-tout-compter-2.cjs` (`--prouve` : 16 mutations). Bancs : `registres` (achats eBay), `stock-vendus-sites` (nouveau).

## 1. Les achats eBay étaient comptés nulle part

**Avant** : lus seulement à la demande (Achats → eBay, route `achats` : Trading `GetMyeBayBuying` → WonList, 60 jours chez eBay,
page 1), rangés nulle part ⇒ ni registre des achats, ni export comptable, ni livre de police, ni « Achetés, pas en ligne », ni
achats du jour (`vrm_achats_jours`). Base mesurée (lecture seule, scalaires) : aucune ligne `ebay_achats*` ; `ebay_orders`
`capturedAt` en millisecondes (la convention gardée ici).

**Après** :
- `api/_lib/ebay-achats.js` (pas une fonction de plus : plafond des 12 tenu) range `ebay_achats{suffixe}` =
  `{ v, achats, capturedAt (ms), lusA (ms), complet }`, comparer-échanger (`modifierDonnee`).
  - **Identité = la ligne achetée** (`OrderLineItemID`, « ItemID-TransactionID »), jamais le titre. Le n° de commande est gardé
    à côté (`orderId`) mais n'est pas l'identité : eBay le change quand il regroupe des achats d'un même vendeur.
  - **Fusion** : rien n'est jamais retiré (WonList ne rend que 60 jours) ; une ligne relue remplace ce qu'on en savait.
  - **Prix** : `TransactionPrice × QuantityPurchased` en centimes, avec SA devise (l'article seul, sans port ni frais — comme
    le « article seul » de Vinted). Quantité illisible ⇒ aucun prix.
  - **Aucune donnée du vendeur** (ni pseudo, ni adresse) : un pseudo rangé devrait être effacé à sa notification de suppression
    de compte eBay (`ebay-suppression.js`, migration 026 qui n'indexe que `ebay_orders*`) — on ne range rien à effacer.
  - « Pas su » (eBay muet, 401/403, XML illisible, base injoignable) ⇒ rien n'est écrit.
- Qui écrit : la relecture des commandes (`relireCommandesCompte` : app à l'ouverture, veille, cron du matin), **au plus toutes
  les 3 h par compte**, sur le même jeton ; et la route `achats` range ce qu'elle vient de lire (`rangerAchats`).
- Qui lit (projeté `achats:data->achats`, chaque compte actif, `lireEbayTous`) :
  - `src/achatsAutresRelier.js` : forme de la feuille « Relier un achat », identité `ebay:{ligne}` ; prix en **euros seulement**
    (une autre devise n'a aucun prix et porte `_autreDevise`) ; annulé (`CancelComplete`, `CancelClosedWithRefund`) retiré ;
  - registre des achats / export comptable / livre de police (`Compta.jsx` `lireAchatsRegistre`, `registres.js`) : SA ligne,
    « article seul », pièce « Commande eBay n° » (sinon « Achat eBay {ligne} »), « autre devise (USD) » sans montant (« au
    moins »), eBay illisible ⇒ « achats eBay » NOMMÉ ; compte eBay écarté ⇒ pas compté ;
  - « Achetés, pas en ligne » et la feuille « Relier un achat » (SON clic relie) ;
  - achats du jour publiés (`vrm_achats_jours`, `vrm_achats_releve`) : eBay pas su ⇒ rien publié (la dernière reste).
- Au passage : le livre de police disait « Hors plateforme · Leboncoin » pour un achat Leboncoin / Vestiaire (#1627) ⇒ son site.

## 2. Le halo « vendue » du Stock était Vinted seul

**Avant** : `vrm_stock_vendus` = les N° des annonces Vinted prouvées vendues (60 j).
**Après** : ∪ les ventes Leboncoin, eBay, Vestiaire des 60 derniers jours, **par l'identité de la vente vers SON N°**, avec les
règles de l'app (aucune copie, `src/stockVendus.js` les reçoit) :
- eBay : `numLigneEbay` (lien posé, SKU `VRM-{n°}` porté par UNE fiche ; `numeroExterne` : une commande / annonce d'avant la
  coupure du 11 oct. désigne la « B », jamais la nouvelle) ; commande annulée / remboursée ⇒ rien (`commandeEbayEngagee`) ;
- Leboncoin : `numeroLbcIdentite` (lien posé à la main, référence VRM, annonce créée par VRM, `lbcAnnonces`) ; annulée ⇒ rien ;
- Vestiaire : `v.num` de `ventesVcDe` (lien du produit, référence, N° donné) ; annulée ⇒ rien.
Sans identité ⇒ aucun halo. Un site pas lu n'allume rien et n'éteint rien d'un autre ; Vinted pas lu ⇒ rien publié.
La publication a déménagé après les lectures Leboncoin / eBay / Vestiaire (un seul propriétaire, `audit-tout-compter-2` C7).

## 3. Preuves

- `node scripts/audit-tout-compter-2.cjs` : 40 verts (vraie XML → vrai `achatsEbay` → rangement → registre ; vraies règles
  d'identité d'App.jsx dans un vm). `--prouve` : 16/16 mutations rouges (identité par titre, fusion qui perd, vendeur rangé,
  lecture ratée qui écrit, jamais freinée, devise convertie, annulé gardé, registre sans eBay, devise tue, halo Vinted seul,
  halo sur vente annulée Leboncoin / Vestiaire, halo par titre, fenêtre oubliée, Vinted pas su publié, coupure oubliée).
  Sur l'arbre de #1627 : 8 rouges (modules absents, branchement absent).
- §5 : 50 achats eBay au même titre ⇒ 50 lignes ; 50 Vinted + 50 eBay ⇒ 100 lignes, le N° saisi sur SON seul achat ;
  150 ventes au même titre « … n12 » sur trois sites sans identité ⇒ aucun halo ; SKU `VRM-230` d'avant la coupure ⇒ B230.
- Banc `registres` (390 tactile, 1512, clair et sombre) : eBay 62,50 € sur SA ligne (« Commande eBay »), USD sans montant et
  dit, annulé absent, totaux écran = PDF = tableur — 120 verts ; sur #1627 : 12 rouges.
- Banc `stock-vendus-sites` (nouveau, mêmes 4 modes) : publication puis plaques du Stock (`data-vendue`) — 40, B230, 45, 58
  allumées ; nouvelle 230 et 12 éteintes.

## 4. Limites (dites)

- Le prix d'un achat eBay est l'article seul (port et frais non lus : `TotalPrice`/`AmountPaid` jamais mesurés sur son compte) ⇒
  « au moins » au registre, comme un achat Vinted « article seul ».
- WonList ne rend que 60 jours : un achat eBay plus ancien que la première relecture n'entrera jamais (aucun historique chez eBay
  par cette voie). Forme NON MESURÉE sur son compte (aucun achat eBay en base) : vient de la documentation d'eBay.
- Le PDF du registre ne dit pas « USD » sur la ligne (le tableur le dit, et « 1 achat sans prix » est nommé en tête).
- Halo Leboncoin : l'annonce Leboncoin n'est lue (226 Ko) que si une vente FINALISÉE n'a pas de lien posé ; une vente en cours
  sans lien posé n'allume donc rien tant qu'elle n'est pas finalisée (sens sûr : un blanc, jamais un faux).
- Aucune version d'extension touchée.

## 5. Geste de Julien

Aucun. Ses achats eBay se rangent à la prochaine ouverture de l'app (ou au cron du matin).
