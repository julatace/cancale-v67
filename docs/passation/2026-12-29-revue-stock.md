# 29 déc. 2026 — revue complète, zone « Stock » : corrections

Branche `claude/v18-rv-stock-29dec` (depuis `claude/v18-suite-28dec`). 31 constats de la revue (`stock.json`), relus un par un
dans le code avant d'y toucher. Aucune décision de Julien (CLAUDE.md §2, §3, §5) n'est contredite ; extension non touchée (5.818.0).

## Corrigés
- **Exports CSV** (`src/exportDonnees.js`, `src/copieAnnonces.js`) : un texte qui commence par `= + - @` (ou tabulation) sort
  avec une apostrophe devant — un titre d'un autre vendeur ne s'exécute plus comme formule dans Excel/Sheets. Un montant
  `-12,50` reste un nombre. Audit neuf `audit-csv-formules.cjs` (mutation : `inerte` affaiblie ⇒ 19 rouges).
- **N° en double lisible en sombre** (texte `--n-sur-doublon` sur le rouge), « Près de la porte » neutre (plus de vert),
  anneau de focus et teinte du Stock sans vert, focus du champ « Où est… » visible (`box-shadow` invalide corrigé).
- **Vendu parti, autre annonce sous le même N°** (`src/stockVenteEtat.js`) : plus jamais retirée en silence ⇒ « à vérifier »
  (`autre-annonce`). **Remis en vente sur eBay/Leboncoin après une vente Vinted** (`depuisAutre`) ⇒ « à vérifier ».
  `audit-stock-sans-vendus` S18, S19 + mutations `autre`, `ailleurs`.
- **Places libres** : une seule formule (`placesMeuble`, StockV4) au téléphone et à l'ordinateur (cases hors service et
  absorbées exclues).
- **Cases écrites sur la copie vivante** : sortie automatique (`slotsRef`, et `chargerPublie` dans Comptabilite), `poser`
  après la question, « Enlever du stock » après la confirmation, `ecrireSlots` (base vivante).
- **Recherche « N12 »** : le texte tapé est jugé tel quel d'abord ; « n/no/num » ne s'ôtent que devant un chiffre
  (Stock et `numeroVoisin`). Audit neuf `audit-recherche-numero-serie.cjs` (mutation ⇒ rouge).
- **Gestes par site** : « sans N° » (Vinted selon qui numérote, eBay SKU, Leboncoin relier ; bouton vers l'écran du site),
  « à confirmer » (Vinted 24 h, Vestiaire, Leboncoin), « pas lu » sans geste en double.
- **Plus de « compte retiré »** : « N articles d'autres comptes ne sont pas montrés ici » (tr, pluriel).
- Rangées filtrées gardées d'un rendu à l'autre (`memoV2f`), photo de la vue « De près » à la taille de la case,
  case choisie défaite quand le meuble change de taille, même nombre jamais deux fois (« En ligne » seul), mots au masculin
  (« vendus à sortir », « C'est ici », « Pose-le ici », « Sorti seul »…), N° neuf selon SON modèle (`numeroNeufPour`).
- **Traduit (5 langues)** : « Enlever du stock », « Tout sur le N° » (et « réessaie » remplacé par le geste), bloc « masqués
  par Vinted » (« Il est encore là »), raisons de « Remettre » (codes `stock.raison.*`), lectures manquantes de l'écran d'avant.

## Pas faits (restent)
- `sV2` recréé à chaque rendu (Stock.jsx) : un `useMemo` sur des dizaines de fermetures, sans banc de vitesse, risquait un
  écran figé sur de vieilles données. À reprendre avec `budget-vitesse`.
- `vrm_num_doublons` périmé (Stock.jsx) : le juger « pas su » quand il est vieux ferait aussi disparaître un vrai rouge ;
  la bonne voie est de recalculer les doublons dans le Stock (même règle que `conflitsDeNumeros`).
- Espace réservé des meubles pas encore dessinés, une ou deux colonnes à l'ordinateur : changements visuels, à faire avec
  leur banc.
- `src/prochainGesteAnnonces.js` : toujours en français (module pur jugé en Node par `audit-onglets-d`) ; il invite encore à
  « écrire » un N° (11 déc. : aucune invitation) — à refaire avec Julien.
- « Donne-lui un nouveau numéro » (Annonces) dit encore « Écris N° … sur SON étiquette » : même remarque (décision du 11 déc.).

## Audits
Verts : ceux qui lisent les fichiers touchés (Stock, StockV2/V4, stockVenteEtat, stockAnnonces, exports, Loupe, masquées,
stockSortie), `audit-tdz`, `audit-variables`, `audit-traduction`, `audit-article-pas-paire`, `audit-numeros-sans-suggestion`.
Rouges déjà rouges avant (pas touchés ici) : `audit-coque-tablette` (2), `audit-chiffres-vrais` (1).
Banc `stock-partis` : son texte attendu suit « Sorti seul » (la même règle) ; pas relancé (Playwright, machine partagée).
