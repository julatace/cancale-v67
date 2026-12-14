# 9 déc. 2026 · eBay : l'ordre des photos et la santé de chaque annonce

Branche `claude/ebay-photos-sante`. Demande : « le meilleur outil eBay » — deux gestes dans la fiche d'une
annonce eBay (eBay → Annonces → « ⋯ »).

## 1. Photos dans le bon ordre

Existant (4 déc., F2, `src/ebay/PhotosAnnonce.jsx`) : la liste lue chez eBay, « En premier », « Retirer »,
« Ajouter », « Enregistrer les photos » → route `photosannonce` (liste vue = liste d'eBay au moment d'écrire,
relue après).

Ajouté :
- chaque photo porte son **rang** (1 = couverture), l'ordre affiché est celui qu'eBay montrera ;
- **↑ ↓** sous chaque photo (cibles 44 px) et **glisser-déposer** (souris ; au doigt, les flèches) ;
- règle pure `src/ebay/ordrePhotos.js` (`deplacerVers`, `memeEnsemble`, `ordreSeulChange`), partagée app/route ;
- quand SEUL l'ordre change, le bouton devient **« Appliquer sur eBay »**, une confirmation « Mêmes photos,
  nouvel ordre », et l'envoi porte `ordreSeul: true` : la route (`api/_lib/ebay-gestes.js`, `remplacerPhotos`)
  refuse alors tout ajout/retrait AVANT eBay (`pas-que-ordre`) ;
- « fait » n'est dit que si la réponse est **relue** (`relu: true`) et que la liste relue est exactement l'ordre
  voulu ; sinon « Ordre pas relu sur eBay ».

## 2. Santé de chaque annonce

`src/ebay/santeAnnonce.js` (pur) + `src/ebay/SanteAnnonce.jsx`, montée en haut de la fiche. Score sur 100,
**sur les faits lus seulement** (« n faits lus sur 6 ») :

| fait | source | faible si | geste |
|---|---|---|---|
| photos | `detail.photos` (GetItem) | < 6 | ouvre la fiche Photos |
| titre | titre lu | < 60 signes sur 80 | « Modifier l'annonce » |
| caractéristiques demandées | route `diagnostic` (Compliance), **`sansComparables: true`** | ≥ 1 manquante | les valeurs proposées par eBay, ajout (`corrigeraspects`) après SA confirmation, relu |
| description | `detail.description` | vide | « Modifier l'annonce » |
| prix | SES ventes eBay de la MÊME catégorie | > 125 % de la médiane (3 ventes au moins, EUR) | « Modifier l'annonce » |
| intérêt | observateurs (WatchCount) + vues 30 j (route `trafic`) | < 10 vues sans observateur | ouvre les photos (couverture) |

- Un fait pas lu (lecture ratée, droit Analytics manquant, < 3 ventes, autre devise) : **« — », jamais une
  pénalité** ; aucun fait lu ⇒ score « — ».
- **Jamais de prix conseillé** (refusé le 11 oct.) : seule SA médiane est citée, aucun prix proposé ; le flag
  `sansComparables` ajouté à `diagnostic` coupe la recherche Browse des annonces des autres.
- SES ventes par catégorie (`ventesParCategorie`) : la catégorie d'une vente est celle de l'annonce vendue,
  connue par son **n° d'annonce** (`legacyItemId`) dans les annonces lues — jamais par le titre (§5). Commande
  annulée, autre devise : écartées ; quantité divisée. Limite assumée : une vente dont l'annonce n'est plus
  lue n'a pas de catégorie connue ⇒ elle ne compte pas (souvent « — » au début).
- Lectures : `diagnostic` une fois par annonce et `trafic` une fois par compte, par visite (cache du module).
- La branche `claude/ebay-analyse` (PR #1891, pas fusionnée au moment du lot) a son propre entonnoir ; rien
  n'en dépend ici (la route `trafic` de `ebay-tableau.js` est déjà sur `main`).

## Preuves

- `scripts/audit-ebay-photos-sante.cjs` : 25 contrôles (route réelle contre un faux eBay, règles pures, écran,
  textes) ; `--avant` : 11 rouges sur origin/main ; `--prouve` : 18/18 mutations rougies.
- `scripts/bancs/ebay-photos-sante.cjs` : 390 tactile et 1512, clair et sombre (SA1–SA3, PO1–PO4, PS1 « pas
  su »). Captures `scripts/bancs/captures/ebay-sante-*.png`, `ebay-photos-ordre-*.png`.
- `audit-ebay-photos-annonce`, `audit-vendeur-generaliste`, `audit-vocabulaire-article`, `audit-traduction`,
  `audit-quoi-de-neuf` verts.

## Geste de Julien

Aucun. Si « Intérêt » reste à « — » : reconnecter eBay (droit d'analyse des annonces).
