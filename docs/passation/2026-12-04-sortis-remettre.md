# 4 déc. 2026 — Stock 2D : « Sortis car partis · Remettre » (lot sortis-remettre)

Suite de #1719 (Stock simple), PR à part. Données des bancs INVENTÉES ; aucune écriture en base.

## Ce qui manquait (mesuré)

- Le journal des cases libérées toutes seules (`vrm_stock_sortis`, colis parti) n'était rendu dans le Stock 2D que
  dans la vue **Articles** (`s.blocs.aFaire`) ; le Stock s'ouvre sur **Étagère** ou **Meubles** : invisible.
- « Remettre » ne vérifiait rien : un article **vendu et pas annulé** (chez son acheteur) pouvait être remis
  « chez toi » d'un toucher (faux stock).
- « Sa case est libre » se jugeait sur « personne d'autre » : faux depuis les cases à plusieurs places (1 à 20),
  et une case **hors service** était « libre ».
- **Défaut trouvé par le banc** : `sortirPartisDuStock` jetait les candidats arrivés PENDANT une sortie
  (`enCours`) — les ventes Leboncoin lues après celles de Vinted. La case du N° parti restait prise jusqu'au
  changement suivant (banc rouge 1 fois sur 3).

## Ce qui est fait

| quoi | où |
|---|---|
| `peutRemettre(sorti, { vendus })` : jamais un N° de `vrm_stock_vendus` (preuve de vente ; une vente annulée en sort) | `src/stockSortie.js` |
| `remettreCase` : vendu ⇒ `{ remise: false, vendu: true }`, rien ne change ; libre = `placesCase` (0 si hors service ou absorbée) | `src/stockSortie.js` |
| Écran : la garde AVANT toute écriture (`garder`, journal) ; case prise ⇒ il attend dans « À ranger » (dit) | `src/ecrans/Stock.jsx` `remettre` |
| `SortisCarPartis` : groupe « Sortis car partis · N » sous la bande « à sortir », dans TOUTES les vues ; à remettre d'abord, 3 montrés puis « Voir les autres » ; un vendu dit « Vendu : chez son acheteur. », sans bouton | `src/stockV2/StockV2.jsx` |
| Le bloc d'hier n'est plus rendu dans « À faire » en design actuel (pas de doublon) ; l'ancien design le garde | `src/ecrans/Stock.jsx` |
| Une sortie en cours garde la dernière liste arrivée (`attente`) et la passe juste après | `src/ecrans/Comptabilite.jsx` `sortirPartisDuStock` |
| Textes `stp.sortis.*` en fr/en/es/it/de ; ligne « Quoi de neuf » `sortis-remettre` | `src/i18n/langues/*/etageres.js`, `src/nouveautes.js` |

## Preuves

- `scripts/audit-stock-2d.cjs` : 56/56 ; `--prouve` 18/18 mutations (dont `remettre-vendu`, `peut-remettre-vendu`,
  `remettre-une-place`, `sortie-jette`, `ecran-remet-vendu`).
- Banc `scripts/bancs/stock-partis.cjs` **porté** de la pièce 3D (`vrm_room`) sur `vrm_meubles` / `vrm_slots` (ligne
  `main`) ; même règle, nouveau DOM, + la décision du 4 déc. Forme servie corrigée : base cloisonnée (`select=owner`
  rendu), `main` réécrite par PATCH sur `rev`, lectures groupées `id=in.(…)` (Leboncoin n'était jamais lu), détail des
  transactions (`harvest_111_txn_*`, identité de l'annonce). **Rouge sur `origin/main` (18), vert après, 4 fois de
  suite** ; mutation « Remettre proposé pour un vendu » ⇒ 4 rouges.
- Captures regardées : `docs/lancement/stock/*-18-sortis-car-partis-{clair,sombre}.png` (390 et 1512).
- Sans régression : bancs `stock-simple`, `vendue-jamais-a-ranger`, `stock-rangement`, `etagere-plusieurs` verts.
- `stock-2d` : rouge à l'identique sur `origin/main` et sur la tête de #1719 (clic qui attend 30 s ; « sans meuble,
  l'explication est là d'emblée ») — banc périmé, pas touché ici, à porter avec les autres.

## Reste (même PR, point 2)

Portage des bancs périmés : `pas-ranger-achat`, `retours-stock`, `stock-juste`, `stock-annonces`
(`etagere-plusieurs` fait dans #1719). Même règle, nouveau DOM, rien d'affaibli.
