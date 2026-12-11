# Chasse aux bugs à l'ordinateur — 10 et 11 déc. 2026 (branche `claude/bugs-ordi-10dec`)

Partie de `claude/train-10dec-b`. Vrai `dist/`, base de démo v4 (`_base-demo-v4.cjs`), base de 1 000 articles
(`_base-volume.cjs`) ; rien ne sort (garde réseau des bancs). Vues : 1512 × 982, 1920 × 1080, 2560 × 1440,
1440 × 900, 1024 × 768, sombre puis clair ; iPad 820 × 1180 tactile. Chaque capture a été regardée.

Banc : `scripts/bancs/ordi-bugs-10dec.cjs` (N1, N2, S1, M1, V1, E1, A1, L1, P1, I1, puis le 11 déc. C1, K1, X1, X2, D1, H1, R1,
E2 — toutes vertes sur la tête ; chacune rouge sur le build d'avant sa correction). Audits : `scripts/audit-lbc-sans-ouvrir.cjs`,
`scripts/audit-textes-courts-10dec.cjs`. Banc `coque-ordi` : 54 verts (22 rouges avant).

## 0. Pourquoi « c'est encore gris » en production

Le noir v4 à l'ordinateur (`src/natif/v4-ordinateur.css`) vient de la PR #1933 (`v4-ordinateur-noir`), **encore ouverte,
pas dans `main`** ; elle est dans `train-10dec-b`. Tant que ce train n'est pas fusionné, vrm.center reste gris à l'ordinateur.
Sur `train-10dec-b`, l'inventaire des fonds calculés (16 écrans, 1512 / 1920 / 2560 sombre, Réglages et ses 8 catégories)
ne trouve plus de gris hors jetons, sauf la fiche d'une paire (corrigée ici, §1).

## 1. Corrigés (du plus grave au moins grave)

| # | écran | largeur | symptôme | cause | commit |
|---|---|---|---|---|---|
| 1 | Réglages › Mes comptes (Leboncoin) | toutes | lien « Ouvrir » à côté d'un compte Leboncoin, inutile dans un autre navigateur (Julien) | `action={ouvrir('leboncoin')}` dans `ComptesAutresSites` | `c2befa7218` · audit `audit-lbc-sans-ouvrir` |
| 2 | Annonces › fiche d'une paire | 1512, 1920, 2560 sombre | fiche sur ardoise bleutée #22262B, cartes cerclées d'un filet, bandeau et pilules « Prix », « Écrire » en #2E3339 | `premium-ecrans.css` et `fiche.css` posent l'ardoise en dur sur un portail hors de `.vrm-main` | `c9efb4b2f0`, `7cb68a8f10` · N2 |
| 3 | Annonces | 760 à 1023 (iPad 820) | cœurs de 42 px posés sur les prix, « Annonces » coupé de 20 px | sous 1024, `Annonces.jsx` rend la liste du téléphone, mais ses règles s'arrêtaient à 759 ; le masque `0 -32px` de la barre collée (retiré à ≥ 1024 le 29 nov.) restait entre 760 et 1023 | `52efcd2339` · I1 |
| 4 | Paramètres | 820 (iPad) | la page ouverte écrasée à 126 px (« A… », « Se d… ») | colonne des catégories fixe à 360 px | `4fed419fb2` · P1 |
| 5 | E-mails | ≥ 760 | chaque rangée poussée de 469 à 1 049 px vers la droite | la tuile d'icône v4 du téléphone (`.n-mail-v4-ic`) prenait la colonne `1fr` de la grille | `585f4f65a8` · E1 |
| 6 | Achats | 1024 (et iPad) | recherche écrasée en un rond vide de 46 px ; colonne « À retirer » à 344 px (« Adidas S… ») | barre d'outils sans passage à la ligne ; colonne de droite fixe à 360 px | `5bace5eb99` · A1 |
| 7 | Colonne latérale | hauteur ≤ 960 (1440 × 900, 1366 × 768, 1024 × 768) | le rond « Réduire » coupé par le bord de la colonne | marque + « Nouveau » + rond de 44 = 249 px dans 215 | `ffcdc5537a` · L1 |
| 8 | Argent › Statistiques | 1024 à 2560 | « Pilota… », « Financ… », « Livreu… » coupés | capsule v3 `flex: 1 1 0` : chaque choix calculé au plus étroit | `997de8e5c5` · S1 |
| 9 | Stock sans meuble | ≥ 900 | « Aucun meuble » coincé dans la 1re case de 360 px, décentré de 397 px | `.n-vide` dans la grille `.sm-tous` sans `grid-column: 1 / -1` | `f1ca15b457` · V1 |
| 10 | Messages | ≥ 760 | « eBay : pas pu lire » collé au bord gauche du volet | `<p>` sans la marge des rangées | `5fe961d738` · M1 |

### 1 bis. Deuxième passe (11 déc., demandes du coordinateur et décisions de Julien)

| # | écran | symptôme | correction | commit · preuve |
|---|---|---|---|---|
| 11 | Argent › Statistiques | la page sautait (≈ 1 000 px du Pilotage posés d'un coup au-dessus de la vitrine) | le Pilotage tient sa place pendant que son morceau arrive | `d95b6d2630` · X1 (0,38 ⇒ < 0,02, morceau TENU 3 s) |
| 12 | Colonne latérale | < 820 px de haut : « État des actions », « Communauté » hors de la vue | entrées à 32 px à la souris, défilement interne gardé ; banc `coque-ordi` mis à la v4 (O2 fond plein, O3 nom + cible 44) | `ed32857ffc` · coque-ordi 54/54 |
| 13 | Notifications | squelette ET « Rien pour l'instant » | la ligne de fraîcheur « en cours » garde sa place sans se montrer | `d0bcb56ad5` · C1 |
| 14 | Communauté, Meilleures sources | textes en dur, 16 et 19 mots | `tr()` 5 langues, 7 et 10 mots | `8413fd3174` · audit-textes-courts-10dec |
| 15 | Tableaux | cible de case 32 px | 44 × 44 (case visible 18) | `88224f6e51` · K1 |
| 16 | E-mails, Messages | sauts à l'ouverture (0,21 ; 0,05 à 0,08) | quarantaine après la liste ; barre de Messages à 44 px ; squelette de Messages à la largeur des volets | `ea1268b89a`, `d3c926b5d4`, `fcee10af2e` · X2 |
| 17 | Ventes (décision) | deux « Toutes » | le choix des sites dit « Tous les sites » | `500ead6f78` · D1 |
| 18 | E-mails < 1 100 (décision) | méta coupées | la rangée garde expéditeur, sujet, date | `47f2e2c1ae` · E2 |
| 19 | Argent (décision) | deux navigations ; « — » en barre blanche | UNE rangée Mois · Année · Statistiques · Déclarer · Factures ; « — » gris | `d6e496305f` · R1 |
| 20 | Haut d'écran, iPad (décision) | barre séparée avec une cloche seule ; Ventes sans cloche ; Aujourd'hui et Argent sans titre sur iPad | la barre flotte sur la ligne du titre (île à droite), Ventes a sa cloche ; 744–1023 : même modèle, titre posé selon la coque (MQ_ORDINATEUR) | `fdaa2f1081` · H1 (1512, 1920, 820) |

Gardé tel quel (décision) : ≥ 1920, largeur de contenu fixe. Menu (sans titre) garde sa barre.

## 2. Trouvés, pas corrigés

| gravité | écran | largeur | symptôme | cause / piste |
|---|---|---|---|---|
| basse | Aujourd'hui (1 000 articles) | ≥ 760 | « — 13 prix manquants » : cible de 22 px de haut | `.n-heros-trio-porte` |
| moyenne | Favoris, Extension | ≥ 760 | petits sauts au chargement (CLS 0,05 à 0,2) | non instruits (E-mails et Messages corrigés, §1 bis) |
| basse | Aujourd'hui | 1920 | « Ce matin · lecture… » reste affiché au premier passage | lecture lente de la démo, à revoir sur la vraie base |
| basse | Aujourd'hui | ≥ 760 | les groupes « Ce matin » rentrés de 8 px par rapport aux grandes cartes (296 / 288) | marges de `Groupe` ≠ cartes héros |
| basse | Messages | ≥ 760 | avatar « A » doublé d'une pastille « A » | pastille de compte identique à l'initiale |
| basse | Nouveau (feuille) | ≥ 760 | groupe intérieur encore cerclé d'un filet | anneau `--pr-filet` dans la feuille |

## 3. Décisions (posées le 10 déc. ; 2 à 8 tranchées par Julien le 11 déc., voir §1 bis)

1. **Fusionner le train qui porte la PR #1933** : sans elle, le noir n'est pas à l'ordinateur en production.
2. **La tête des écrans** : Messages, Argent, Paramètres, E-mails, Stock, Menu, Achats ont une barre du haut à part (cloche seule + filet, titre dessous) ; Aujourd'hui, Ventes, Annonces non. Une seule composition ?
3. **Ventes : deux « Toutes »** (sites « Toutes 30 », états « Toutes 95 ») côte à côte : renommer l'un ?
4. **Argent** : la navigation diffère entre Mois (Mois / Année / Déclarer) et Statistiques (Mois / Statistiques / Déclarer / Factures).
5. **Argent › Mois** : bénéfice « — » dessiné comme une grande barre blanche avec « ouvre Ventes une fois pour le calculer ».
6. **E-mails à 1024** : quelles colonnes de méta disparaissent sous 1 100 px.
7. **iPad (760 à 1023 px)** : coque de l'ordinateur mais écrans du téléphone (seuil `useOrdinateur` à 1024) — choisir un seul seuil.
8. **1920 et plus** : garder la largeur bornée ou élargir les tableaux.
9. Gardés exprès (pas le lien d'un compte Leboncoin) : « Ouvrir » de la page Mes comptes v4 (ouvre la page du compte dans VRM) et le geste de réparation « Ouvrir Leboncoin » (État des comptes / Extension).

## 4. Captures

`/tmp/claude-0/-home-user-cancale-v67/517b0990-19ad-5f5f-a558-552f2498e1f5/scratchpad/captures-10dec/bugs-ordi/` (hors dépôt) :
une paire `…-avant.png` / `…-apres.png` par correctif ; la deuxième passe dans `apres-2/` (une capture par vérification et vue).
