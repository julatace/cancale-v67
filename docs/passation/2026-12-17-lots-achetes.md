# 17 déc. 2026 — Suivi des lots achetés (lot `lots-achetes`)

Branche `claude/lots-achetes-17dec`. Demande de Julien (17 déc.) : « Suivi des lots achetés ». Exemple : il achète un lot
300 €. VRM additionne ce que ses articles ont rapporté (« 210 € récupérés sur 300 € ») et dit combien d'articles sont
vendus, en stock ou pas encore en ligne. **Le prix du lot n'est jamais divisé par article.**

## Ce que Julien voit

- **Achats** (la liste par défaut, la « vitrine »), case Finalisés ou En cours : sous un achat en lot, une ligne
  « 25,00 € sur 300,00 € » (ou « Remboursé ✓ »). **Toucher la ligne de l'achat ouvre « Suivi du lot »** (avant, elle
  ouvrait la fiche de l'achat ; la fiche reste à un toucher, bouton « Détails » de la feuille).
- L'ancienne liste (vue « Liste » / tableau) : la même phrase dans la sous-ligne ; « ⋯ » → « Suivi du lot ». La rangée
  classique (`vrm-buy-row`) porte une pastille qui ouvre la feuille.
- **La feuille « Suivi du lot »** (chargée à la demande, `src/natif/ecrans/LotAchete.jsx`) :
  1. l'achat (photo, titre, date, compte) et son prix payé ;
  2. une barre : « 25,00 € récupérés sur 300,00 € », dessous « Encore 275,00 € à récupérer » ou « Remboursé ✓ » ;
     s'il y a lieu, « 1 vente sans montant · 1 vente pas encore versée » ;
  3. Vendus · En stock · Pas en ligne (· Pas su) · Bénéfice du lot (« — » tant que tout n'est pas vendu ou qu'un
     montant manque) ;
  4. trois boutons : **Ajouter** (relier un de ses articles numérotés sans achat), **Détails** (la fiche de l'achat),
     **Diviser** (la feuille existante « Diviser cet achat ») ;
  5. les articles, chacun avec son état (« 25,00 € reçus », « Vendu, pas encore versé », « Vendu, montant pas lu »,
     « En ligne », « Pas encore en ligne ») ; toucher un article ouvre sa fiche ;
  6. « Pourquoi ? » : la règle en une phrase, la condition du bénéfice, d'où vient le prix (reçu ou commande).
- **La fiche d'un article** relié à un lot : « Fait partie du lot « … » » et « Voir le lot » (ouvre Achats puis la feuille).

## Les règles (CLAUDE.md §2.3, §2.5, §3 « Prix d'achat », §5)

Toutes dans `src/lotsAchetes.js` (module pur) :

- **Qui est dans le lot** (`articlesDuLot`) : `buyFromId` = le n° de transaction de CET achat, sur la fiche
  (`vinted_annonce_numeros`) ou la correction de vente (`vinted_sale_overrides`). C'est le lien déjà posé par « Relier
  un achat », par la division d'un achat, ou maintenant par « Ajouter » sur la feuille. Jamais le titre, la marque, la
  taille ni la photo.
- **Qu'est-ce qu'un lot** (`estLotSuivi`) : la règle d'Achats (`estLot` : titre « Lot … », plusieurs articles dans SA
  transaction, lot déclaré `vrm_lots_declares`), OU deux articles reliés au même achat, OU un lien marqué `lot: true`.
- **Ajouter** (`ecritureAjoutLot`, sur SON toucher, `confirme: true`) : écrit `buyFromId` + l'instantané `buyFrom`
  avec `lot: true` et `price: null`. **Aucun prix n'est posé** ; un prix déjà saisi reste. Un article relié à un AUTRE
  achat n'est pas déplacé (il délie d'abord depuis sa fiche : message dit). L'achat est déclaré lot
  (`vrm_lots_declares[tx] = true`) : `src/prixAchatRecu.js` ne pose plus jamais le reçu entier sur un de ses articles.
  L'écriture passe par `gesteVrm` (comparer-et-échanger, annulable 5 s, une lecture ratée n'écrit rien). **Aucune
  nouvelle clé de stockage.**
- **Les ventes du lot** (coque `ventesParAchat`, Comptabilite.jsx) : Vinted : l'entrée de la vente (`effEntry`) porte
  `buyFromId` = le lot. Leboncoin, eBay, Vestiaire, vendu ailleurs : la fiche UNIQUE de son N° (`ficheUniqueDuNumero`,
  les mêmes identités que le bénéfice, `ventesAutresBenefice`) porte `buyFromId`. Une vente annulée est écartée.
- **Chaque vente → son article** (`rattacherVentes`) : la fiche désignée, sinon `v:<tx vente>`, sinon `f:<item_id>`,
  sinon le N° s'il n'est porté que par un seul article du lot. Sinon `''` : la vente compte dans le lot (elle y est par
  identité) mais sur aucun article (« Vente du lot, article pas su »).
- **L'argent reçu** (`indexRecus`, `etatArgentVente`) : la sortie de `ventesDeclarables` (règle propriétaire de l'app),
  lignes datées ET « à dater » = versées, au montant lu. Écartée (`manque`) ou finalisée sans ligne ⇒ « sans montant » ;
  pas finalisée ⇒ « pas encore versée » ; dates de versement illisibles (`declarables === null`) ⇒ « sans montant »,
  jamais « 0 € reçu ». Les autres sites : le montant de `ventesAutresBenefice` (`montantRecuEbay`, `montantRecuVc`…),
  ou la ligne de `ventesDeclarables` au même id quand elle existe.
- **Le suivi** (`suiviLot`) : récupéré = somme des montants connus ; un article vendu sans vente retrouvée compte
  « sans montant » ; `remboursé` = récupéré ≥ prix (le connu suffit) ; `bénéfice` seulement si TOUT est vendu, aucun
  montant manquant ni vente en attente. Trois états : `encours` · `passu` (ventes ou articles pas lus : rien n'est
  compté, dit) · `lu`. Le mot « au moins » n'est jamais utilisé : la somme connue et « N ventes sans montant ».
- **Le prix du lot** (coque `prixDuLot`) : le reçu juste au centime (`totalARepartir(…, 'paye', …)`), sinon le prix de
  la commande — dit sous « Pourquoi ? ».

## Mesuré avant de coder (vraie base, lecture seule, 17 déc.)

Ligne `main` (projection des seuls champs, jamais `select=data`) : 47 liens `buyFromId`, **0** lien marqué lot, **0**
achat relié à deux articles, `vrm_lots_declares` absent. ⇒ Aujourd'hui aucun lot n'est encore relié : la fonction vit de
SON toucher « Ajouter » (ou de « Diviser », ou de « Relier »). C'est pour ça que « Ajouter » est sur la feuille.

## Preuves

- `node scripts/audit-lots-achetes.cjs` : 37 verts. `--prouve` : 14/14 mutations rougissent (rattachement par titre,
  lot par titre, prix divisé par article, montant manquant compté 0, vendu sans vente oublié, « rien lu » = 0 €,
  remboursé trop tôt, bénéfice incomplet ou pas tout vendu, versements illisibles comptés reçus, ajout sans toucher,
  ajout qui pose un prix, ajout qui déplace, N° ambigu deviné). Contient **50 articles identiques** : seul celui relié
  entre dans le lot, une vente au même titre ne se range sur aucun article. Sur l'arbre d'`origin/main` : rouge.
- Banc `scripts/bancs/lots-achetes.cjs` (`BANC_DESIGN_V2=defaut` posé par le banc) : 390 clair, 390 sombre, 1512 —
  **46 ✅**. Base inventée : un lot 300 € avec 3 articles reliés (un vendu, un en ligne, un pas en ligne) + 50 fiches au
  même titre reliées à rien ; l'achat simple n'a aucun suivi. « Ajouter » relie un article sans prix et déclare le lot.
- `ECRANS=achats,journee node scripts/bancs/budget-vitesse.cjs` : 28 ✅ (plafonds inchangés) ; `audit-has-non-sujet`
  vert (aucun `:has` ajouté) ; `audit-traduction`, `audit-quoi-de-neuf`, `audit-article-pas-paire`, `audit-icones`,
  `audit-boutons`, `audit-achats-lot`, `audit-achats-sourcing`, `audit-prix-achat-recu`, `audit-identite`,
  `audit-style-vintex` verts. `npm run build` (NODE_OPTIONS=--max-old-space-size=4096) vert.
- Captures regardées (données inventées) : `docs/passation/captures/2026-12-17-lots-achetes/`.

## Fichiers

- `src/lotsAchetes.js` (la règle) · `src/natif/ecrans/LotAchete.jsx` (la feuille, lazy) · `src/natif/lot-achat.css`
- `src/ecrans/Comptabilite.jsx` : `ventesParAchat`, `suiviDuLot`, `suivisLots`, `ajouterAuLot`, pastille, ouverture par
  la rangée, rendu de la feuille, événement `vrm:lot-ouvrir`
- `src/natif/ecrans/AchatsV3.jsx` (vitrine), `src/natif/ecrans/AchatsTableau.jsx` (tableau), `achats-vitrine.css`
- `src/App.jsx` + `src/natif/ecrans/Fiche.jsx` + `src/natif/fiche.css` : « Fait partie du lot … »
- `src/i18n/langues/{fr,en,es,it,de}/lotsAchetes.js` · `src/nouveautes.js` + `src/nouveautesLangues.js`

## Limites connues (dites, pas cachées)

- Un article déjà relié à un achat SIMPLE qui portait le prix entier de l'achat garde ce prix quand l'achat devient un
  lot (une saisie n'est jamais écrasée) ; son coût est alors à revoir à la main (ou par « Diviser »).
- Une vente Vestiaire au montant pas sûr n'a pas de N° lisible par la règle du bénéfice : l'article vendu apparaît
  « Vendu, montant pas lu » (compté sans montant), jamais à 0 €.
- La feuille ouverte depuis la fiche (« Voir le lot ») attend que la liste des achats soit lue.
