# 17 déc. 2026 — Suivi des lots achetés (lot `lots-achetes`)

Branche `claude/lots-achetes-17dec`. Demande de Julien (17 déc.) : « Suivi des lots achetés ». Exemple : il achète un lot
300 €. VRM additionne ce que ses articles ont rapporté (« 210 € récupérés sur 300 € ») et dit combien d'articles sont
vendus, en stock ou pas encore en ligne. **Le prix du lot n'est jamais divisé par article.**

## Ce que Julien voit (refait le 17 déc. sur la maquette des cases)

> Première version (« 210 € sur 300 € », compteurs, « Ajouter », « Diviser ») remplacée le même jour : la session qui
> coordonne a demandé de suivre la maquette montrée à Julien (son message « hold the UI » était arrivé après la 1re PR).
> « Diviser » est RETIRÉ de la feuille du lot (un lot n'est jamais divisé) et le mot « paire » n'apparaît plus (« Lot de 4 · Nike »).

- **Achats** (liste par défaut) : la rangée d'un lot = vignettes empilées (ses articles reliés), « Lot de 4 · Nike », le prix à
  droite, une barre fine, « 160 € récupérés · 3/4 » sur une ligne (ou « Remboursé ✓ · … »). « Reçu attendu » n'y est plus.
  Toucher la rangée ouvre la feuille du lot. Tableau et ancienne rangée : la même ligne.
- **La feuille du lot** (`src/natif/ecrans/LotAchete.jsx`, chargée à la demande) :
  1. « 160 € » en grand (euros ronds : récupéré arrondi vers le bas), « sur 300 € », la barre, « Encore 140 € pour rembourser
     le lot » (reste arrondi vers le haut) ; quand c'est atteint : « Remboursé ✓ », et « Bénéfice +60 € » seulement s'il est connu ;
     « N ventes sans montant · N ventes pas encore versées » s'il y a lieu ;
  2. « Les N cases » + « Modifier » (− N +, jamais moins que les articles reliés ; rangé dans `vrm_lots_declares[tx] = n`) ;
  3. la grille de tuiles carrées, 2 colonnes : un article relié (photo, N°, « En ligne · 95,00 € » / « Vendu · 25,00 € reçus » /
     « Pas en ligne ») ; une vente de plusieurs articles = UNE tuile large « Cases 1 et 2 · vendues ensemble · 160,00 € reçus »
     avec ses N° (comptée une fois) ; une case vide en pointillé « + Case 4 · à relier » ; toucher un article ouvre sa fiche ;
  4. « Détails de l'achat » (la fiche de l'achat, ce que la rangée ouvrait avant) ; « Pourquoi ? ».
- **« Relier la case N »** (toucher une case vide) : champ « N°, modèle, taille » ; « Du même achat » d'abord (articles dont la
  photo est EXACTEMENT un fichier de l'achat, badge « Sûr ») ; puis « Tes articles sans lot » (les plus récents d'abord, 60
  affichés, « tape pour affiner ») avec une coche ; le bouton plein « Relier N° 48 ». Le lien porte la case (`buyFrom.lotCase`).
  Les articles **sûrs** sont reliés tout seuls à l'ouverture de la feuille quand des cases sont libres (un geste annulable, dit :
  « Même photo que l'achat : N°… relié(s) au lot »).
- **La fiche d'un article** (téléphone : sous les cases Prix/Achat ; ordinateur : sous « Relié ») : « Lot de 4 · Nike — Case 3 › »
  (ouvre le suivi) et « Prix d'achat — compté dans le lot ».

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
- **Les cases** (`casesDesArticles`, `caseLibre`) : la case écrite sur le lien est gardée, les autres articles prennent les
  premières libres ; jamais deux articles dans une case ; jamais moins de cases que d'articles. Nombre de cases : `nombreLot`
  (posé par « Modifier », sa transaction, le titre « Lot de 4 »), sinon les articles reliés.
- **Ventes groupées** : une vente Vinted de plusieurs articles (`order.items` de SA transaction, lue par `fetchTransactionsLots`),
  ou une commande eBay de plusieurs N° : chaque article par SON identité (identifiant d'annonce ⇒ fiche ; N° ⇒ fiche unique). Ses
  articles d'un même lot = UNE vente (`clesFiches`). Si la vente porte aussi un article d'ailleurs, son argent n'est pas à ce lot
  seul ⇒ « sans montant » (jamais réparti).
- **Recherche** (`filtrerLibres`) : chaque mot dans le N°, le titre ou la taille ; les plus récents d'abord. **Du même achat**
  (`candidatsMemeAchat`) : photo exacte (fichier) ; un fichier porté par deux articles n'en désigne aucun.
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

- `node scripts/audit-lots-achetes.cjs` : 51 verts. `--prouve` : 20/20 mutations rougissent (rattachement par titre,
  lot par titre, prix divisé par article, montant manquant compté 0, vendu sans vente oublié, « rien lu » = 0 €,
  remboursé trop tôt, bénéfice incomplet ou pas tout vendu, versements illisibles comptés reçus, ajout sans toucher,
  ajout qui pose un prix, ajout qui déplace, N° ambigu deviné, vente groupée comptée deux fois, case posée écrasée,
  photo ambiguë ou qui ressemble, recherche pas récente, nombre de cases ignoré). Contient **50 articles identiques** : seul celui relié
  entre dans le lot, une vente au même titre ne se range sur aucun article. Sur l'arbre d'`origin/main` : rouge.
- Banc `scripts/bancs/lots-achetes.cjs` (`BANC_DESIGN_V2=defaut` posé par le banc) : 390 clair, 390 sombre, 1512 —
  **75 ✅** (après la relecture des captures : grand chiffre visible à l'ouverture, rangée sans débordement, « Choisis un article » écrit une fois, taille pas répétée, tuiles plus compactes). Base inventée : « Lot de 4 Nike » 300 € (cases 1+2 vendues ensemble 160 €, case 3 en ligne, case 4 pas en ligne,
  un article libre à la photo de l'achat), « Lot de 2 Adidas » 50 € (35 + 40 € reçus ⇒ Remboursé ✓, Bénéfice +25 €), 50 fiches
  au même titre, un achat simple. Joue : la rangée, la feuille, « Modifier » ⇒ 5 cases, « Relier la case 5 » (recherche
  « 9207 » ⇒ un seul résultat parmi 50 identiques ; « Sûr » ; lien sans prix, case 5 écrite), la fiche (« Case 3 »).
- `budget-vitesse` (achats, journée) : vert, plafonds inchangés ; `audit-has-non-sujet`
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
