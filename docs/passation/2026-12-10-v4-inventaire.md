# 10 décembre 2026 · Inventaire v4 : chaque écran, téléphone et ordinateur

Julien : « applique le design à tout pour l'ordinateur et règle tous les bugs visuels », « trop d'écriture ».
Fait à partir des captures (base INVENTÉE, vrai `dist/`) : `scratchpad/captures-10dec/v4/inventaire-1918/` (390 sombre, 390 clair,
1512 sombre, ~260 captures, état de #1918), `inventaire/` (avant #1918, avec 1024), `ordi-noir/apres/` (#1933), et des captures
reprises sur `main` après #1918 + #1926 (`scratchpad/etat-main/`). Planches : `scratchpad/planches/`.

Légende : **v4** = au dessin v4 · **ancien** = ancien style · **défaut** = v4 mais un défaut précis. Hors de ce lot (autres agents) :
Argent, Achats/Ventes (états), l'espace eBay, l'extension, les pop-ups, le chargement.

## Les 15 pires (dans l'ordre où on les corrige)

| # | écran | où | défaut | lot |
|---|---|---|---|---|
| 1 | Ordinateur, tous les écrans | 1512 / 1024 | ardoise bleutée la nuit, coque blanche le jour | #1933 (noir) |
| 2 | Communauté, Brancher VRM, Parrainage, Mes comptes à distance, Automatismes, Leboncoin… | 390 | ancienne tête « ‹ Menu » + loupe, scanner, « + », Messages, photo (5 icônes) au lieu du rond de retour v4 | `v4-suite-tetes` |
| 3 | Ma semaine | 390 | titre en double (« Ma semaine » dans la barre ET dans l'écran), 4 icônes | `v4-suite-tetes` |
| 4 | Aujourd'hui | 1512 | pas la maquette 50 : Tout va bien, « 1 colis », Ce matin, héros 7 j / 30 j / Mois, porte-monnaie (D12) | à faire (Aujourdhui.jsx `if (!ordinateur)`) |
| 5 | Menu | 1512 | tuiles en deux colonnes larges, interrupteurs pâles ; pas la grille v4 du téléphone | à faire |
| 6 | Paramètres | 1512 | page ouverte en cartes d'avant (« Mon compte » 22, champ Prénom en creux) (D17) | à faire |
| 7 | Organisation | 390 / 1512 | ancien style : texte d'explication de 3 lignes, onglets coupés à droite, boutons gris en creux | à faire |
| 8 | Communauté | 390 / 1512 | « La carte des revendeurs » + paragraphe d'erreur de 3 lignes (trop d'écriture) | à faire |
| 9 | Brancher VRM (extension) | 390 / 1512 | « État des comptes » : 8 lignes de détail par compte (« — · état pas encore lu », « — · compteur pas publié ») | à faire |
| 10 | Masqués | 390 / 1512 | une carte avec une phrase de 2 lignes pour dire « rien » ; pas d'état vide v4 | à faire |
| 11 | Tout va bien ? | 390 / 1512 | chaque ligne porte « Pourquoi ? » (4 fois) et une seconde ligne grise | à faire |
| 12 | Stock | 1512 | case « Tout » cerclée de blanc 2 px, segmenté Meubles / Paires pâle, état vide calé à gauche (D16) | à faire |
| 13 | Annonces / Ventes / Achats | 1512 | tableaux d'avant (barres de 6 boutons texte, « Choisir une action », colonnes) — décision du 20 nov. ; maquettes 51–52 à trancher par Julien (D13, D14, D18) | à décider |
| 14 | Parrainage, Organisation, E-mails (erreur) | 390 / 1512 | « pas lu — rien n'est perdu, réessaie dans un instant » en phrase longue au milieu de l'écran | à faire |
| 15 | Connexions de l'extension | 1512 | carte navigateur + comptes en petites lignes grises, « Pourquoi ? » | à faire |

## Téléphone (390)

| écran | état | note |
|---|---|---|
| Aujourd'hui, Ventes, Achats, Argent, Annonces | v4 | maquettes 01–12 ; rond « grille » du Menu : #1939 |
| Messages, E-mails, Retours | v4 | |
| Stock | v4 | depuis #1918 (l'inventaire d'avant montrait « Stock » deux fois et « Comment marche le Stock ») |
| Favoris | v4 | ligne « 1 chose à régler » en plus |
| Paramètres et ses pages, Mes comptes, Connexions, Organisation (tête), Masqués (tête) | v4 (tête) | contenus : voir 7, 10 |
| Factures, Statistiques, Prix du marché | v4 | pages d'Argent |
| Déclarer | défaut | Argent (autre agent) : barre blanche à la place du chiffre |
| Menu | v4 | |
| Communauté, Brancher VRM, Parrainage, Mes comptes à distance, Automatismes | ancien (tête) | n° 2 |
| Ma semaine | défaut | n° 3 |
| Leboncoin, Annonces · site, Republier | v4 | listes v4 |
| Espace eBay | autre agent | |
| Connexion, Inscription | v4 | |

## Ordinateur (1512 et 1024)

| écran | état | note |
|---|---|---|
| Toute la coque (barre latérale, fonds, titres, contrôles 44) | v4 avec #1933 | sombre = le noir du téléphone |
| Aujourd'hui | ancien (composition) | n° 4 |
| Ventes, Annonces, Achats | ancien (tableaux) | n° 13, décision de Julien |
| Argent | autre agent | |
| Messages, Favoris | v4 (couleurs) | volet à deux colonnes gardé |
| Stock | défaut | n° 12 |
| Menu | défaut | n° 5 |
| Paramètres | défaut | n° 6 |
| Organisation, Communauté, Brancher VRM, Masqués, Tout va bien, Connexions, Parrainage | ancien | n° 7–11, 14, 15 |
| Connexion, Inscription | v4 | |

## Ce qui reste à vérifier
- Les captures 1512 de cet inventaire (`inventaire-1918/1512-sombre`) sont d'avant #1933 : refaire après sa fusion.
- iPad (768–1023) : seulement les couleurs (#1933) ; aucune capture regardée écran par écran.
