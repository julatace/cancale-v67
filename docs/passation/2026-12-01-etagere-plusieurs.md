# 1er déc. 2026 — Plusieurs articles dans une même case (branche `claude/etagere-plusieurs`, sur `claude/etagere-a-poster`)

## La demande (Julien, mot pour mot)
« je veux que on puisse par exemple sur la meme case mettre deux article imagine tu as 3 pulls que tu met sur le meme niveau
que une paire de chaussures ca prend pas la meme place mais ils sont ranger a cote »

## Mesuré avant de coder (base réelle, lecture seule, scalaires)
`vrm_slots` (ligne `main`) : 14 entrées sur 14 cases, aucune case partagée ; clés des entrées `m`, `i` seulement. Meubles :
2, champs `cols, couleur, couleurs, gravite, id, name, ordre, piles, planches, rows, type` — aucun `places`.
Le modèle `{ [cleNum]: { m, i } }` permettait DÉJÀ deux N° sur une case (la gravité `tasserPiles` les déplace ensemble) :
c'étaient les règles autour qui traitaient « occupée » comme « pleine ».

## Ce qui est fait
- **La règle** (`src/caseCapacite.js`, pure) : la PLACE d'une case en nombre d'articles, champ facultatif du meuble
  `places: { 'rangée:colonne': n }` (comme `couleurs`), absent ⇒ 1 (la case d'hier, inchangée), borné 1–12.
  `poseDansCase` rend `libre` · `acote` (d'autres articles, encore de la place : posé à côté, SANS question) · `pleine`.
  `avecPlaces` écrit la place (`{ ...ancien, places }`, rien d'autre). `prisesDe` : les cases prises avec leur nombre.
- **C'est la place qui se partage, jamais le numéro** : chaque article garde SA clé de `vrm_slots` ; aucun N° écrit, donné,
  renommé. Le rouge reste le doublon de N° (`vrm_num_doublons`, calculé sur les numéros, jamais sur les cases).
- **La pose** (`src/ecrans/Stock.jsx`, `poser`) : `acote` ⇒ rangé, le message dit « À côté de N°x ». `pleine` ⇒ UNE question :
  « À côté · la case tient 2 / 3 / 4 articles » (un toucher écrit la place, les suivants se rangent sans question), puis les
  choix d'hier quand une seule paire montrée l'occupe (échanger, choisir sa nouvelle case, « À ranger ») ou « libérer » pour
  un N° noté pas montré. « Annuler » ne change rien.
- **« Où ranger »** (`src/ouRanger.js`) et **l'arrivée d'un achat** (`src/rangementArrivee.js`) : une case qui a de la place
  est proposée / acceptée ; une pile pose sur toute case occupée ; un meuble sans `places` se range exactement comme avant.
- **L'étagère en photos** (`src/stockV2/StockV2.jsx`) : une case qui tient plusieurs articles s'élargit de ce qu'elle tient
  (3 pulls + 1 paire = quatre places de large), les articles côte à côte (chacun sa photo, SA plaque, son statut), la place
  qui reste en creux (toucher ⇒ la liste à ranger), « 2/4 » dans le coin. Toutes les planches d'un meuble à la même mesure.
  Toucher un article ouvre SA fiche (ou sort une vendue). **Les meubles dessinés** (`MeubleDessin.jsx`) : « +N » sur la case.

## Preuves
- `node scripts/audit-etagere-plusieurs.cjs` : 9 verts (P1 à côté sans question · P2 pleine ⇒ demande, seule la place écrite ·
  P3 4 N° sur une place, la pile les descend ensemble · P4 « Où ranger » remplit puis passe à la suivante, meuble d'hier
  inchangé · P5 arrivée · P6 robustesse · P7 code de l'écran). Sur `claude/etagere-a-poster` : 9 rouges.
  `--mutation=plein|propose|arrivee` : chacune rougit.
- `BANC_PORT=8972 node scripts/bancs/etagere-plusieurs.cjs` (390 tactile / 1512, clair / sombre ; `SHOT=` captures).
- `audit-coque-parametres` (sa copie de la règle emporte `caseCapacite.js`), `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-etagere-a-poster`, `audit-stock-etageres`, `audit-pas-ranger-achat`, `audit-agent-rangement`, `audit-arrivee-scan`,
  `audit-tdz`, `npm run build`.

## Ce qui reste
- Réduire la place d'une case (aujourd'hui elle ne fait que grandir, par SON « la case tient N ») : un réglage dans la case.
- L'assistant de rangement (`src/rangement/plan.js`) compte encore une case = un article (prudent : il ne remplit pas une
  case partagée, il ne crée aucun conflit).
- `audit-stock-etiquetage` S1/A1 rouges déjà sur `claude/etagere-a-poster` (clé `vrm_stock_statut`, liste « à ranger ») :
  pas de ce lot.
