# 10 décembre 2026 · la v4 à l'ordinateur et sur l'iPad

Julien : « Est-ce que tu as aussi mis le design sur l'ordi ? Fais tout parfaitement s'il te plaît. »
Branche `claude/v4-ordinateur` (PR, **pas fusionnée**). Session : https://claude.ai/code/session_01L9qoLMVoXh8UiDqmdmGtdw

## 1. Ce qu'on voyait (inventaire, origin/main 0e1f05a5c, base INVENTÉE)
Captures 1512 × 945 et 1024 × 768, sombre et clair, 14 écrans (Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Colis,
Stock, eBay, Leboncoin, Vestiaire, Favoris, Paramètres, Menu) — `scratchpad/v4-ordinateur/avant/` (hors dépôt).

**La cause** : toute la v4 (jetons, fonds, géométrie) est posée sous `@media (max-width: 759px)` (src/natif/v3.css, v4.css), et
les écrans v4 rendent leur maquette dans `if (!ordinateur)` (Aujourdhui.jsx, Ventes.jsx, AchatsV3.jsx, ArgentV4…). Dès 760 px :

| # | défaut | où | état |
|---|---|---|---|
| D1 | **ardoise bleutée d'avant partout la nuit** : coque #22262B, barre latérale et cartes #2E3339, surfaces #383E45, filets #474E56 | tous les écrans | ✅ corrigé (jetons + fonds v4) |
| D2 | **le jour inversé** : coque BLANCHE, cartes grises #F3F3F3 (v4 : page #F2F2F4, cartes blanches) | tous | ✅ |
| D3 | le plein en **ardoise #C9D6E3** (« Imprimer 6 bordereaux » bleu pâle) au lieu du blanc v4 | Aujourd'hui, Ventes | ✅ (`--n-plein`) |
| D4 | « + Nouveau » blanc plein dans la barre latérale : DEUX pleins par écran | coque | ✅ surface #17171A |
| D5 | les nombres de la barre latérale en **pastilles blanches** (maquettes 50–53 : gris simple) | coque | ✅ |
| D6 | entrées de la barre latérale 36 px, « Nouveau » 32, réduire 36 ; ronds de la tête 40 ; outils 36 ; tri du tableau 32 ; « + prix » 32 ; pilules d'Achats 38 ; capsules 32 ; cases 36 ; segmentés 40 | coque, Ventes, Annonces, Achats, Argent | ✅ 44 |
| D7 | **cinq titres d'écran** (26, 28, 30 px, cinq classes) — v4 : 34/700 | tous | ✅ |
| D8 | **« Aujourd'h / ui » sur deux lignes à 1024** (la puce d'extension et « Mis à jour » poussaient le titre) | Aujourd'hui 1024 | ✅ la tête passe à la ligne, le titre jamais coupé |
| D9 | à 1024 × 768 le pied de la barre latérale (161 px) cachait « Aide » et ses entrées | coque 1024 | ✅ outils sur une rangée de 4 ronds (le mot reste le nom lu) |
| D10 | cartes, groupes, tuiles du Menu **cerclées** d'un filet (v4 : aucune bordure) | Aujourd'hui, Menu, Paramètres | ✅ |
| D11 | Messages / Favoris : l'espace de travail et la puce d'état sur l'ardoise et son filet, posés en dur ; le fil en jetons --mb-* ardoise | Messages, Favoris | ✅ |
| D12 | **Aujourd'hui n'est pas la maquette 50** (grand chiffre 64 + courbe + bouton blanc 54 à gauche ; En attente / Disponible + Dernières ventes à droite) : l'ordinateur garde l'ancienne composition (Tout va bien, carte « 1 colis », Ce matin, héros Vendu avec 7 j / 30 j / Mois, ronds d'actions, porte-monnaie) | Aujourdhui.jsx (`if (!ordinateur)`) — fichier de #1918 | ⏳ transmis à l'agent de #1918 |
| D13 | **Ventes n'est pas la maquette 51** (liste groupée « Avant demain · Cette semaine » + vente ouverte à droite) : l'ordinateur garde le tableau de travail (décision du 20 nov.) | Ventes.jsx `VentesBureau` | ⏳ à décider par Julien (tableau ≠ maquette) |
| D14 | **Achats n'est pas la maquette 52** (codes + comptoir) : capsule À retirer / En route / À relier, liste à 50 % de la largeur, la colonne de droite vide hors « À retirer » | AchatsV3.jsx — en cours sur `claude/achats-trois-etats` | ⏳ transmis |
| D15 | **Argent n'est pas la maquette 53** (5 pilules Mois · Année · Déclarer · Factures · Statistiques) : 8 pilules d'avant (Mois, Statistiques, Déclarer, Factures, Vendu, Gagné, À déclarer, À venir), carte « Combien j'ai vendu ? » à 440 px, « Objectif du mois » | ArgentMois / ArgentV4 — #1925 | ⏳ transmis |
| D16 | Stock : la case « Tout » choisie cerclée de blanc 2 px, segmenté Meubles / Paires pâle | StockV2 / v4-stock.css — #1918 | ⏳ transmis |
| D17 | Paramètres (maquette 54) : la page ouverte garde ses cartes d'avant (titre « Mon compte » 22 dans le volet, champ « Prénom » en creux) | v4-parametres.css — #1918 | ⏳ transmis |
| D18 | Annonces : barre d'outils de tableau (6 boutons texte) — pas de maquette ordinateur pour Annonces | AnnoncesTableau — #1918 | ⏳ transmis |
| D19 | eBay et Leboncoin (`?tab=plat_*`) ouvrent Ventes filtré ; Vestiaire aussi : rien de propre à l'ordinateur | — | rien à faire ici |
| D20 | iPad debout (768–1023) : ni la v4 du téléphone (≤ 759) ni l'ordinateur (≥ 1024) | toutes | ✅ pour les couleurs, les contrôles et les titres (la feuille vaut dès 760) |

## 2. Ce qui est fait
- `src/natif/v4-ordinateur.css` (nouvelle feuille, exprès : v3.css et v4.css sont réécrits en même temps par #1918 ; celle-ci ne vise
  QUE ≥ 760 px) : §1 les jetons v4 hors couche (les mêmes que le téléphone dans v3.css, + `--n-plein` blanc, `--n-encre-2` gris
  v4, `--mb-*` du fil) ; §2 les fonds de la coque, de l'écran, du volet, de la barre latérale (filet à droite) et la correspondance
  des ardoises posées en ligne (`background-color`, pour ne pas effacer une photo posée en `background`) ; §3 la barre latérale ;
  §3b la tête et les cinq titres ; §3c les contrôles de 44 ; §4 aucune bordure ; §5 le plein.
- Chargée **à la demande** depuis `src/natif/BarreLaterale.jsx` (`matchMedia('(min-width: 760px)')`, et si l'écran s'élargit) :
  le téléphone ne la télécharge jamais (budget-vitesse mesure à 390 : rien ne change).
- Banc `scripts/bancs/v4-ordinateur.cjs` (O1 débordement, O2 marqueurs de l'ancien dessin, O3 44 × 44, O4 titre 34/700 sur une
  ligne, O5 aucune carte cerclée, O6 erreurs de page) ; `CSS_ESSAI=<feuille>` pour essayer une règle sans reconstruire.

## 3. Ce qui reste (pour l'agent suivant)
- D12–D18 : la COMPOSITION des maquettes 50–54 à l'ordinateur demande de rendre la branche v4 des écrans à l'ordinateur (deux
  colonnes) — fichiers tenus par #1918, #1925, `claude/achats-trois-etats`. Défauts exacts envoyés à l'agent de #1918.
- D13 : le tableau de Ventes à l'ordinateur est une décision de Julien (20 nov.) ; la maquette 51 le remplace par une liste + la
  vente ouverte : à lui faire trancher.
- Les bancs `onglets-v3` (1512) et `design-passe` jugent l'ordinateur aussi : à relancer après la fusion de #1918.
