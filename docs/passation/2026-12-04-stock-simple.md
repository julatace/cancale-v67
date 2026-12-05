# 4 déc. — Le Stock « tout personnalisable » et accompagné (lot stock-simple, branche `claude/audit-vitesse`)

Demandes de Julien relayées par la coordinatrice, puis son « Lance tout » dans la session : « ne me propose plus comme
articles à ranger des articles que j'ai vendus » ; « je veux que tout soit personnalisable » ; « plusieurs étages, portants,
etc. » ; « même quand on vend un article, on doit avoir l'article en surbrillance » ; « on doit être parfaitement
accompagné ». Style : gris de Ma journée, pop-up comme les existants. Aucune migration, aucun N° changé.

## 1. Ce qui est fait

- **Vendue jamais à ranger** (`src/ecrans/Stock.jsx` `aRanger`, le compte de la bande, `src/stockV2/StockV2.jsx`) ; vendue
  sans case : groupe « Vendues, sans case » + feuille « Où est-elle ? On ne sait pas ». Banc `vendue-jamais-a-ranger`.
- **Le modèle** (`src/stockPlaces.js`, `src/caseCapacite.js`) : `piece`, formes `portant` (barres 1–3 × cintres), `carton`
  (1 place de 20), `commode` (tiroirs), `hors`, `fusions` (grande case), `divisions` (2 ou 3), `places` 1 à 20. Un meuble
  d'hier est inchangé. Un réglage qui enlève une place occupée NOMME les délogés ; appliqué, ils perdent seulement leur
  case. Audit `audit-stock-places` (6/6 mutations rouges).
- **Vue de loin** : sélecteur de pièces (« Toutes », puis chaque pièce), appui long sur un meuble ⇒ « La pièce »,
  « + Ajouter » demande la forme (`ChoixForme`). Le dessin (`MeubleDessin.jsx`) : portant en barres et cintres, case hors
  service barrée, grande case, compartiments, « 3/6 », vendue encadrée claire + « à sortir » (l'ambre retiré).
- **Meuble ouvert** : son contenu (N°, place, « À sortir »).
- **Éditeur** (`Personnaliser`) : forme, nom, pièce, étages/barres/tiroirs, cases/cintres, articles par place, puis case
  par case (articles, diviser, grande case, hors service) sur l'aperçu en direct ; dupliquer (vide), supprimer.
  `s.reglerMeuble` : confirmation qui nomme les N°, rien sans « Oui », geste annulable 5 s (`gesteVrm`).
- **Recherche** : « Garage · Étagère A · 2e rangée, 4e case » (`placeMots.js`, 5 langues).
- **Aller chercher** : bandeau « N vendues à sortir » (sous « À ranger »), séance une à la fois, « C'est sorti » = la
  sortie d'hier ; bouton « Aller chercher N » dans Ventes (`src/allerChercher.js`).
- **Accompagnement** (`Accompagnement.jsx`) : installation guidée (formes + combien, un écran par meuble, la première
  paire), bulles (après l'installation ou sur demande), « ? » avec démos animées en CSS (pulls, diviser, déplacer,
  vendue). Rien d'imposé : l'installation est le geste de l'écran vide, pas une feuille qui s'ouvre seule (elle couvrait
  l'écran et les bancs voisins).
- **Banc `stock-rangement`** remis : la vue Meubles posée (le Stock s'ouvre sur « Étagère » depuis le 1er déc.) ; à 375
  « Très grand », les tuiles de statut tiennent sur une ligne qui défile (container query < 330 px).

## 2. Preuves

| contrôle | origin/main | après |
|---|---|---|
| banc `stock-simple` (390, 1512) | 15 rouges | vert |
| banc `vendue-jamais-a-ranger` | 6 rouges | vert ; 3 mutations rouges |
| `audit-stock-places` | absent | vert ; 6/6 mutations |
| banc `stock-rangement` | 4 rouges | vert |
| bancs `etagere-a-poster`, `stock-vendus-sites`, `stock-case-a-sortir` | — | verts |
| audits stock, traduction, icônes, boutons, couleurs, style | — | verts |

Rouges AUSSI sur main, mêmes nombres avant/après (pas ce lot) : `stock-2d` 6, `stock-annonces` 68, `retours-stock` 31,
`stock-partis` 15, `stock-juste` 11, `etagere-plusieurs` (banc) 8, `pas-ranger-achat` (banc) 7.

## 3. Ce qui reste

- Le lien « Aller chercher » depuis Ma journée n'est pas posé (Ma journée « pas touchée ») : il vit dans Ventes.
- Le glisser-déposer d'un meuble dans la vue de loin n'existe pas : l'appui long ouvre « La pièce » (monter/descendre).
- Les bancs rouges sur main listés plus haut.

## 4. Gestes de Julien

Aucun.
