# Audit design de VRM, écran par écran (19 déc. 2026)

**Demande de Julien (19 déc.)** : « Il y a énormément de choses bien dans l'application, mais c'est mal designé,
c'est de la grosse merde. Fais un audit du design : les choses trop banales, trop simples. » Puis : « pas seulement
chaque écran, chaque petit bouton qui amène sur un autre écran, chaque petit recoin de l'application doit être
peaufiné méticuleusement ».

**Ce que ce document est** : un audit en lecture seule d'`origin/main` (8ecf8b2f68, build du 19 déc. 18:21), servi
avec une base INVENTÉE (les mondes de `scripts/bancs/clic-partout.cjs`, branche `claude/clic-partout-19dec` :
3 comptes Vinted, 1 024 annonces, 1 000 conversations, ventes, achats, bordereaux, un compte Leboncoin, un eBay, un
Vestiaire). Rien n'est implémenté ici. **Celui qui implémente** : l'agent style (`claude/style-mes-chiffres-19dec`)
pour tout ce qui est système et `src/natif/` ; les propriétaires d'écran pour leurs écrans (étiquettes ci-dessous).

**La direction déjà choisie par Julien** (ne se rediscute pas) : le style de la page « Mes chiffres »
(`docs/design/STYLE-MES-CHIFFRES.md` sur la branche style), plus **des dégradés subtils et de la profondeur** ; pas de
glisser sur les rangées ; une puce choisie a **la même boîte** que les autres ; aucun contour de sélection laid ; logos des
sites **redessinés, nets et centrés** ; l'essentiel visible sur la rangée **sans toucher** ; ni orange, ni violet, ni
rouge (sauf deux articles sous un N°) ; « article », jamais « paire ».

**Références de jugement** : Revolut (héros chiffré, cents petits, cartes 20 px, profondeur douce), Linear (une barre
d'outils, des listes denses et alignées, filtres repliés), Apple (grands titres, listes groupées, feuilles), Wise (un
chiffre, une action), Mercury (tableaux calmes, chiffres alignés à droite). Skills appliqués : bencium-design-audit,
impeccable, emil-design-eng, apple-design, taste-skill (partie écrans d'app), references-design, vrm-design, dataviz,
accessibility-review.

**Étiquettes de propriétaire** (à transmettre telles quelles) :

| étiquette | branche | périmètre |
|---|---|---|
| **[STYLE]** | `claude/style-mes-chiffres-19dec` | jetons, `src/natif/*` partagés, coque, barre du bas, latérale, feuilles, puces, rangées, graphiques, états vides |
| **[ACHATS]** | `claude/achats-refonte-19dec` | écran Achats, ses feuilles, Achats à retirer (`colis.retirer`) |
| **[COMMU]** | `claude/communaute-separee-19dec` | Communauté, carte des revendeurs, groupes |
| **[SITES]** | `claude/onglets-sites-19dec` | puces de sites, onglet de site dans la barre du bas, écrans `plat_*`, Ventes / Annonces par site, Mes sites |
| **[RELANCES]** | `claude/relances-offres-19dec` | le panneau des relances (extension) et ses règles dans Automatismes |

Captures (données inventées seulement) : `scratchpad/audit-design/` de la session (390 sombre, 1512 sombre, 390 clair,
états vides, chargement, panne), planche des 10 pires endroits : `scratchpad/audit-design/planche.png`.
Les fixtures réelles ne montent jamais dans le dépôt (public) : **aucune capture n'est versionnée ici**.

---

## 1. Le verdict en une phrase

VRM a **la bonne grammaire** (grands titres, listes groupées, un chiffre héros, une seule couleur rare) mais elle est
**appliquée cinq fois, par cinq générations de design empilées**, et chaque écran garde des restes des quatre autres :
trois motifs d'en-tête, cinq dessins de logo de site, six styles de graphique, quatre styles du même bouton « Relier un
compte », des cartes vides « — » partout, des rails qui se coupent au bord de l'écran, et à l'ordinateur des colonnes de
cinq largeurs différentes sur le même canevas. Ce n'est pas « moche », c'est **non fini** : rien n'est aligné sur une
seule règle. Le travail est d'abord de **réduire** (un en-tête, une puce, un logo, une carte, un graphique, une
feuille), puis d'**ajouter la matière** que Julien a demandée (dégradés subtils, profondeur), pas l'inverse.

---

## 2. Les 15 problèmes les plus graves (par impact)

| # | problème | où on le voit | propriétaire |
|---|---|---|---|
| 1 | **Cartes vides « — »** : des tuiles de 96 à 200 px dont la valeur est un tiret (« En attente — », « Disponible — », « Bénéfice — Pas encore calculé », « Panier moyen — », « Part du CA — », le grand cadre « Ouvre Ventes une fois : le graphique s'y calcule »). Interdit par vrm-design AJOUT 3.3 et c'est ce qui fait « vide / pas fini ». | Aujourd'hui 390/1512, Argent Mois, Statistiques, Aujourd'hui § Achats | [STYLE] |
| 2 | **Cinq dessins de logo de site** : « V » nu, carré Leboncoin, lettres « VC », mot-marque eBay de 14 px illisible, tuiles blanches 32 px (Favoris, Mes sites). Le mot-marque eBay est posé tel quel dans la barre du bas, la latérale, les puces et les colonnes « Site ». | partout | [STYLE] (`LogoSite`/`MarqueSite`) + [SITES] |
| 3 | **La barre du bas perd « Argent »** au profit d'un onglet « eBay » (mot-marque 14 px) dès que 4 sites sont affichés ; « Argent » se retrouve dans Menu → Autres écrans, seul dans sa tuile. | toute la 390 | [SITES] |
| 4 | **Rails de statut coupés net au bord** : « Toutes 1 02… », « Annulées 30 » rogné, « Annulés 0 » rogné, puis « Toutes · 184 » orphelin sur la ligne d'en dessous. Pas de fondu de bord, pas de marge de défilement. | Annonces, Ventes, Achats (390) | [STYLE] (`Segmente`, puces `stc-puce`) |
| 5 | **Trois motifs d'en-tête d'écran** : titre + icônes sur la même ligne (Aujourd'hui, Annonces, Ventes, Achats) ; flèche retour au-dessus puis grand titre décalé de 48 px (Messages, Favoris, Stock, Paramètres, Statistiques) ; pas de titre du tout (Menu à l'ordinateur). Le titre ne tombe jamais au même y. | toute l'app | [STYLE] (`Page`, `ScreenHead`) |
| 6 | **Trois styles de titre de feuille** : à gauche 22/700 (« Annonces »), à gauche 28/700 (« Ventes »), centré 17/600 (« Messages », « Comptes », « Onglets de la barre »). Poignée ET croix sur la même feuille. | feuilles ⋯ | [STYLE] (`Feuille`) |
| 7 | **Rangées à hauteur variable et bavardes** : le titre passe sur 2 lignes et pousse la plaque du N° (Annonces « Salomon Samba OG · 36 »), une rangée de Ventes fait **108 px** (4 articles par écran au lieu de ≥ 8), la même phrase répétée sur chaque rangée (« Code pas encore lu · à vérifier », « Transporteur inconnu », « V vendeur_1 » sous un en-tête « vendeur_1 »). | Annonces, Ventes, Achats, Messages | [STYLE] (`RangeeArticle`, `Rangee`) + [ACHATS] |
| 8 | **Pastilles d'état flottantes permanentes** : « Mis à jour à 20:01 » posée au milieu du haut, « À jour 19:56 » collée au titre, « Favoris en cours de lecture · Pourquoi › » en bas à droite, « Extension pas joignable ⓘ Installer » en haut à droite. Interdit (vrm-design, liste 1, point 5). | Mes sites, Mes comptes, Menu, Communauté, Achats, Messages, Favoris (1512) | [STYLE] (coque) |
| 9 | **À l'ordinateur, cinq largeurs de colonne** sur un canevas de 1 272 px : tableau 1 180 (Annonces, Ventes), 880 centré (Achats), 690 centré (Argent), 670 (Stock), 390 collé à gauche (Automatismes, Mes comptes). Pas de grille. | 1512 | [STYLE] (`Page` largeurs) + [ACHATS] |
| 10 | **Barre d'outils de l'ordinateur surchargée** : Annonces aligne 14 commandes avant la 1re ligne (Choisir une action, recherche, Statut·4, Ancienneté, Liaison, Filtrer, Tout l'écran eBay, Nouvel article, cloche, Comptes, actualiser, liste/grille, Colonnes, + puces de sites) ; « Filtrer » double les trois menus voisins. | Annonces, Ventes 1512 | [STYLE] + [SITES] |
| 11 | **Six graphiques, six grammaires** : aire en dégradé noir sans échelle, bâtons hachurés (« hachuré : incomplet » écrit en clair), bâtons appairés, anneau géant de 220 px pour « 3 achats », bâton en contour pour le mois en cours, 3 bâtons de 26 px perdus dans 830 px. L'« incomplet » se dit tantôt par hachures, tantôt par contour. Des légendes nomment des séries qu'on ne voit pas (« Bénéfice brut »). | Aujourd'hui, Statistiques, Argent | [STYLE] (`Graphe`, `Courbe`, `Donut`, `Barres`) |
| 12 | **Quatre boutons différents pour le même geste « Relier un compte »** à l'état vide : pilule blanche pleine largeur, petite pilule sombre centrée, pilule blanche « › Brancher », lien. Les états vides sont une icône au trait de 32 px + une phrase grise : rien ne dit VRM. | Aujourd'hui, Annonces, Ventes, Messages, Premiers pas, Stock | [STYLE] (`Vide`) |
| 13 | **Vignettes de remplacement banales** : carré gris + icône « image » (Ventes, Messages : une case vide à droite de CHAQUE conversation), silhouette grise identique sur 120 achats, cases noires vides pendant le chargement des photos à l'ordinateur (Dernières ventes). | Ventes, Messages, Achats, Aujourd'hui 1512 | [STYLE] + [ACHATS] |
| 14 | **Panne et erreurs non dessinées** : base injoignable ⇒ écran Ventes NOIR avec une pilule « Hors ligne · Recharger » (ce n'est pas « hors ligne », c'est la base) ; Communauté ⇒ une barre « chargement impossible » seule sur 1 270 px, sous une pastille « Mis à jour à 20:00 » qui dit le contraire ; sans abonnement ⇒ une carte « VRM » en texte brut. | Ventes, Communauté, abonnement | [STYLE] + [COMMU] |
| 15 | **Écrans « même chose, autre dessin » par site** : Ventes eBay = tableau d'une ligne sur 1 270 px ; Ventes Leboncoin = une carte sans tableau ; Annonces Vestiaire = une tuile + des paragraphes gris « Mettre en vente / Outils Vestiaire ». La règle §2.11 (« chaque site a les mêmes informations et les mêmes gestes ») n'est pas visible. | `plat_ebay`, `plat_leboncoin`, `plat_vestiaire` | [SITES] |

---

## 3. Les problèmes de système (transversaux)

### 3.1 Cinq générations de style empilées (la cause de tout le reste)
Mesuré sur `origin/main` :

| mesure | valeur | ce qu'un système premium a |
|---|---|---|
| fichiers CSS | **423** (61 271 lignes), dont 50 dans `src/natif/` (12 029 lignes) | une couche de jetons + une feuille par composant |
| `!important` dans `src/natif/*.css` | **8 931** | 0 à 20 |
| ombres (`box-shadow`) distinctes dans `src/natif/` | **174** | 3 (carte, flottant, feuille) |
| rayons distincts | **~25** (1, 2, 3, 4, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 999…) | 6 |
| tailles de police écrites en dur dans `src/natif/` | **25** (7, 9,5, 10,5, 12, 12,5, 13 … 52, 56) | 9 |
| courbes d'animation | **10**, dont **4 avec dépassement** (`.2,1.15,.4,1` · `.34,1.4,.64,1` · `.2,1.3,.35,1`) alors que le contrat dit « aucun rebond » | 2 |
| objets `style={{…}}` en ligne | **5 213** dans `src/ecrans` + `src/natif`, 755 dans `App.jsx` | rares |
| jeux de jetons parallèles | `--n-*` (`jetons.css` : nuit `#22262B` ardoise) **et** `--n-v3-*` (`v3.css` : nuit `#0B0B0D`) **et** les valeurs de `v4-ordinateur.css`, plus `--svd-*`, `--mc-*` | un seul |
| écrans en plusieurs versions | Achats (V3, Vitrine, Journee, Tableau, Pièces, Suivi), Annonces (V4, Cartes, Tableau, Facettes), Argent (V4, Visuel, Mois, Graphe, ParSite) | une |

Conséquence visible : la même chose est dessinée différemment selon le fichier qui gagne la cascade (voir 3.2–3.9).

### 3.2 En-têtes
Trois motifs (problème 5). Les icônes du haut sont 3 ronds de 36 px partout — bien — mais leur libellé ment : le « ⋯ »
d'Annonces et de Ventes s'annonce « Menu et compte » au lecteur d'écran et ouvre la feuille d'actions de l'écran.

### 3.3 Puces, rails, segmentés
Quatre familles : puces de sites (`Tous` blanc 34 px + logos nus), puces de statut `stc-puce` (36 px), segmentés
`n-segmente` (Jour · Semaine · Mois, Achats/Ventes, Nombre/Montant), pilules d'onglet d'Argent (Mois · Année ·
Statistiques · Déclarer · Factures). À l'ordinateur, Ventes a **deux puces choisies blanches** côte à côte (« En cours »
et « À envoyer ») : on ne sait plus laquelle filtre. Aujourd'hui en 390 empile **4 segmentés** sur un écran.

### 3.4 Rangées
Hauteurs mesurées : Annonces 76 / 92 (titre sur 2 lignes), Ventes 108, Achats 82, Messages 91. La règle « ≥ 8 articles par
écran d'iPhone » (vrm-design AJOUT 2.1) n'est tenue nulle part : Ventes en montre 4, Annonces 6. Les badges d'une rangée
mélangent trois dessins : plaque N° monospace sur fond sombre, logo de site dans un carré blanc, « 1 j » gris nu.

### 3.5 Couleur et profondeur
Le noir v4 est juste, mais **tout est plat** : cartes #17171A sans reflet ni ombre, rails #1C1C1F, tuiles #17171A —
trois gris à 2 % d'écart, l'œil ne sépare pas les plans. La seule « profondeur » est le dégradé noir sous la courbe
d'Aujourd'hui, qui est presque invisible. Julien a demandé des **dégradés subtils et de la profondeur** : aujourd'hui il
n'y en a pas (valeurs en §4).

### 3.6 Typographie et chiffres
- Le héros affiche les centimes à la taille du chiffre (« 692,00 € » à 64 px) : les deux zéros pèsent autant que le
  nombre. Revolut et Wise mettent les décimales à 50 % et en gris.
- Formats incohérents dans une même feuille : « Vinted 1 024 » et « Voir **1024** annonces » ; « **1027** annonces » sous des
  puces « 1 024 ».
- Titres de rangée 17/700 en 390 (Ventes) contre 15/600 ailleurs.

### 3.7 États vides, chargement, erreurs
- Vides : icône au trait 32 px + phrase grise ; 4 styles de bouton pour « Relier un compte » ; Aujourd'hui aligné à gauche
  quand tous les autres sont centrés ; Annonces vide garde la rangée de puces « Tous / En ligne / Brouillons / Toutes »
  avec « Tous » seul sur sa ligne.
- Chargement : à 300 ms l'écran est noir (aucun squelette visible sur Aujourd'hui) ; à l'ordinateur les photos arrivent
  dans des cases vides de même teinte que la carte.
- Erreurs : voir problème 14.

### 3.8 Feuilles et menus
Poignée + croix (redondant, choisir la poignée + toucher à côté + Échap, garder la croix seulement sur les feuilles plein
écran). Les menus « ⋯ » mélangent actions (« Nouvel article », « Republier »), choses à faire avec un compteur
(« Prix d'achat à compléter 1 024 ») et navigation (« Menu ») sans en-tête de groupe.

### 3.9 Ordinateur
Latérale propre, mais « eBay » y est un écran de premier niveau avec un mot-marque de 14 px ; le bouton « Nouveau »
en pilule ; « Menu » à l'ordinateur duplique la latérale en tuiles de 300 px sans titre. Largeurs : problème 9.

### 3.10 Accessibilité (relevé rapide, WCAG 2.1 AA)
- Libellés d'icônes trompeurs (« Menu et compte » ouvre des actions).
- Le gris `--n-v3-gris` #9A9AA1 sur #17171A = 6,4:1 : bon ; mais les textes de 11 px des E-mails (1512) et « vendeur_1 »
  dans les badges de Messages descendent sous 4,5:1 à leur taille réelle (≈ #6E6E76 sur #17171A = 3,5:1).
- Cibles : les puces de sites et le « Tous » font 34 px dessinés, sauvés par `::after` (OK) ; la croix des feuilles 28 px
  dessinée sans zone étendue sur « Onglets de la barre » (« OK » 24 px de haut).
- Mouvement : `prefers-reduced-motion` respecté par `mouvements.css`, mais les 4 courbes à rebond ne le sont pas toutes.

---

## 4. Le système cible : valeurs exactes

Tout ce qui suit va dans **un** fichier de jetons (`src/natif/jetons.css`, couche `vrm-natif`), les `--n-v3-*`
deviennent des alias de ces valeurs, puis les surcharges qui les contredisent sont retirées (§5, phase 0).
Valeurs sombres d'abord (le défaut de Julien), clair entre parenthèses.

### 4.1 Surfaces et profondeur (« dégradés subtils »)
```css
--n-fond:        #0B0B0D;   (#F2F2F4)
--n-surface-1:   #141416;   (#FFFFFF)    /* carte, groupe, rangée */
--n-surface-2:   #1B1B1E;   (#F7F7F9)    /* tuile DANS une carte, rangée enfoncée */
--n-surface-3:   #232327;   (#EDEDF0)    /* puits : rail, puce non choisie, champ */
--n-trait:       rgb(255 255 255 / .06);  (rgb(16 18 24 / .07))
--n-reflet:      inset 0 1px 0 rgb(255 255 255 / .05);   (inset 0 1px 0 rgb(255 255 255 / .9))
--n-degrade-carte: linear-gradient(180deg, rgb(255 255 255 / .035) 0%, rgb(255 255 255 / 0) 42%);
                   (linear-gradient(180deg, #FFFFFF 0%, #FBFBFC 100%))
--n-degrade-heros: radial-gradient(120% 90% at 18% 0%, rgb(255 255 255 / .07) 0%, rgb(255 255 255 / 0) 62%);
                   (radial-gradient(120% 90% at 18% 0%, rgb(16 18 24 / .035) 0%, transparent 62%))
--n-ombre-carte:   0 1px 0 rgb(0 0 0 / .4), 0 8px 24px -12px rgb(0 0 0 / .6);
                   (0 1px 2px rgb(16 18 24 / .04), 0 6px 18px -8px rgb(16 18 24 / .10))
--n-ombre-flottant: 0 12px 32px -8px rgb(0 0 0 / .7);   (0 12px 32px -10px rgb(16 18 24 / .18))
--n-ombre-feuille:  0 -1px 0 rgb(255 255 255 / .06), 0 -16px 48px rgb(0 0 0 / .55);
--n-voile:          rgb(0 0 0 / .56);   (rgb(16 18 24 / .32))
```
Une carte = `background: var(--n-degrade-carte), var(--n-surface-1); box-shadow: var(--n-reflet), var(--n-ombre-carte);`.
Le héros d'Aujourd'hui et de Mes chiffres pose `--n-degrade-heros` sur la page derrière le chiffre (pas de carte).
**Trois ombres seulement** (carte, flottant, feuille). Aucune ombre ni dégradé sur une rangée de liste (vrm-design AJOUT 2.4).

### 4.2 Rayons (6 valeurs)
`--n-r-xs: 6px` (plaque N°, badge dans une rangée) · `--n-r-s: 10px` (vignette 44–48, champ) · `--n-r-m: 14px`
(vignette 56, bouton contour, tuile de logo 32) · `--n-r-l: 18px` (tuile) · `--n-r-xl: 22px` (carte, groupe) ·
`--n-r-feuille: 28px` (haut des feuilles) · `999px` (puce, pilule, rond). Tout le reste disparaît.

### 4.3 Typographie (9 crans, police système, `tabular-nums` sur tout chiffre)
| jeton | valeur | usage |
|---|---|---|
| `--n-t-heros` | 700 56px/56px, `-0.045em` (ordinateur 64px) | LE chiffre d'un écran ; décimales et « € » : `.n-dec` 0.46em/600, `--n-gris`, `vertical-align: 0.42em` |
| `--n-t-titre` | 700 30px/36px, `-0.025em` (ordinateur 30px) | titre d'écran, toujours à la même place (§4.6) |
| `--n-t-valeur` | 700 22px/28px, `-0.02em` | valeur de tuile ; « € » 15/600 gris |
| `--n-t-section` | 600 17px/22px, `-0.01em` | titre de feuille, titre de section hors carte |
| `--n-t-rangee` | 600 15px/20px | titre de rangée (une seule ligne, ellipse) |
| `--n-t-corps` | 400 15px/21px | texte |
| `--n-t-label` | 500 13px/18px | libellé de tuile, en-tête de groupe, puce |
| `--n-t-meta` | 400 12px/16px | méta d'une rangée, légende de graphique |
| `--n-t-onglet` | 500 10.5px/12px | barre du bas seulement |
Chiffres : `font-feature-settings: "tnum" 1, "ss01" 1;` ; séparateur de milliers **toujours** l'espace fine insécable
(U+202F) par `Intl.NumberFormat(localeCourante())`, y compris dans les libellés de bouton (« Voir 1 024 annonces »).

### 4.4 Espacement (grille de 4)
`4 · 8 · 12 · 16 · 24 · 32 · 48`. Marge latérale téléphone **16** (Mes chiffres) partout (le 22 du v4 disparaît) ;
ordinateur 32. Entre deux blocs : **28** au téléphone, 32 à l'ordinateur ; titre de section → contenu : 10 ; padding de
carte 16 ; tuile 14 · 14 · 12 ; gouttière de tuiles 10 (téléphone) / 12 (ordinateur).

### 4.5 Composants (un dessin chacun)
| composant | mesure exacte |
|---|---|
| **Puce** (`PuceFiltre`, puces de site, puces de statut, segmenté > 5 choix) | 34 dessinés (cible 44 par `::after`), padding `0 14px`, rayon 999, `--n-surface-3`, texte 13/500 `--n-gris`, compteur 13/500 `--n-faible` à 6 px. **Choisie : même boîte, même graisse**, fond `--n-encre`, texte `--n-fond` ; transition `background-color 160ms var(--n-sortie)`. Une rangée de puces défile avec `scroll-padding-inline: 16px`, `mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent)` sur le bord qui déborde. Une seule rangée de puces par écran au téléphone. |
| **Rail segmenté** (2 à 5 choix exclusifs) | 38 de haut, 3 de retrait, rayon 19, piste `--n-surface-3`, pastille 32 rayon 16 `--n-surface-1` + `--n-reflet` ; libellé 14/500, choisi 14/600 encre ; la pastille glisse `transform 280ms var(--n-courbe)`. |
| **Rangée d'article** (`RangeeArticle`) | **64 px** fixe, vignette **48** rayon 10, titre une ligne 15/600, sous-ligne une ligne 12/400 ; à droite le prix 15/600 encre, dessous l'état 12/500. Les badges (N°, site) sur la sous-ligne, même hauteur **18**, rayon 6 : plaque N° `--n-surface-3` 11/600 tnum ; logo de site **tuile 18 px**. Ce qui est commun à toutes les rangées d'un groupe monte dans l'en-tête du groupe. ≥ 9 rangées visibles à 390. |
| **Tuile** (`Tuile`, `DuoCases`) | hauteur ≥ 92, rayon 18, padding 14/14/12 ; libellé en haut 13/500 gris, valeur 22/700, ligne 12/400 ; **une tuile sans valeur n'est pas rendue** (§6). |
| **Carte / Groupe** | rayon 22, padding 16, `--n-degrade-carte` + `--n-reflet` + `--n-ombre-carte`, séparateurs indentés de 16 + vignette. |
| **Bouton plein** (`sb-btn-plein`, un par écran) | 50 de haut au téléphone, 44 à l'ordinateur, rayon 999, `--n-encre` / `--n-fond`, 16/600 ; ombre `0 1px 0 rgb(255 255 255/.25) inset, 0 8px 20px -10px rgb(0 0 0/.6)` ; appui `scale(.97)` 90 ms. |
| **Bouton secondaire** (`sb-touche`) | 40 dessinés (cible 44), rayon 999, `--n-surface-3`, 15/500. |
| **Rond d'icône** (`sb-rond`) | 36 dessinés, cible 44, `--n-surface-3`, icône 18 trait 1,75. |
| **Feuille** (`Feuille`) | haut rayon 28, poignée 36×5 à 6 px du bord, titre **17/600 centré** sur une barre de 52, action à droite (« OK », « Effacer ») 15/600 encre, **pas de croix** (fermer : poignée, toucher à côté, Échap, retour) sauf feuille plein écran (croix à gauche) ; entrée `translateY(100%) → 0` 380 ms `var(--n-courbe)`, sortie 240 ms `var(--n-sortie)` ; voile 0 → `--n-voile` 240 ms. |
| **En-tête d'écran** (`Page`/`ScreenHead`) | une seule forme : ligne d'outils de 52 (retour à gauche si écran de 2e niveau, ≤ 3 ronds à droite), puis grand titre 30/700 à **y = 64** sous la zone sûre, 16 de marge. Le titre ne monte jamais sur la ligne des outils. Au défilement, le grand titre se replie dans la barre (17/600 centré) en 200 ms. |
| **Barre du bas** | 5 onglets fixes **Aujourd'hui · Annonces · Ventes · Achats · Argent** ; un site n'est jamais un onglet (il est un filtre). Verre `--n-barre` + `backdrop-filter: saturate(180%) blur(20px)`, filet haut `--n-trait`. Actif : icône pleine + libellé encre ; inactif : trait + `--n-faible`. |
| **Logo de site** (`MarqueSite`/`LogoSite`) | **une** forme : tuile carrée `--n-surface-3`, rayon 28 % du côté, glyphe monochrome encre centré optiquement à 62 % du côté ; tailles 16 · 18 · 24 · 32 seulement ; eBay : sous 24 px, le mot-marque est remplacé par sa forme compacte dessinée sur la même boîte (jamais un mot-marque de 14 px). Même largeur pour les quatre sites. |
| **Vignette de remplacement** | tuile `--n-surface-2` + `--n-degrade-carte`, silhouette d'article au trait 1,5 px à 40 % de la taille, `--n-faible` ; jamais l'icône générique « image ». Pendant le chargement d'une photo : la même tuile + reflet `n-squelette` (pas une case vide). |
| **Pastille d'état** (« À jour », « Mis à jour ») | jamais permanente : un toast de 2 s en bas (au-dessus de la barre), puis une ligne de méta 12/400 au pied de la liste. |
| **Focus** | `:focus-visible` seul : `outline: 2px solid rgb(255 255 255 / .55); outline-offset: 2px;` rayon hérité ; aucun contour au toucher (`-webkit-tap-highlight-color: transparent`). |

### 4.6 Mouvement (2 courbes, 5 durées)
```css
--n-courbe: cubic-bezier(.32, .72, 0, 1);   /* entrées, feuilles, pastille du rail (la courbe iOS) */
--n-sortie: cubic-bezier(.4, 0, 1, 1);      /* sorties */
--n-d-appui: 90ms;     /* scale(.97) au toucher, retour 160ms */
--n-d-etat: 160ms;     /* couleur d'une puce, interrupteur, survol */
--n-d-entree: 280ms;   /* rangées qui apparaissent : opacity 0→1 + translateY(6px→0), décalage 24ms, 12 premières seulement */
--n-d-feuille: 380ms;  /* entrée de feuille ; sortie 240ms */
--n-d-chiffre: 450ms;  /* un chiffre héros qui change : roulement des chiffres, mêmes largeurs (tnum) */
```
Les 4 courbes à dépassement disparaissent (contrat « aucun rebond »). `prefers-reduced-motion` : fondus de 120 ms seuls.

### 4.7 Graphiques (une grammaire, skill dataviz)
- Une série : **barres** (période) ou **ligne** (évolution) ; jamais un anneau pour moins de 4 parts (l'anneau de 220 px
  pour « 3 achats » devient une ligne de 3 rangs `Rangs`).
- Barre : largeur `min(28px, 60 % du pas)`, rayon 4 en haut, la période choisie à l'encre, les autres à 24 % ; pas de
  bâton < 2 px (un zéro = un trait de 2 px gris à la ligne de base).
- **Incomplet = contour 1,5 px pointillé `4 3`** partout (plus de hachures) ; la légende « incomplet » est un petit
  échantillon de la marque elle-même, pas une phrase.
- Ligne : 2 px, extrémités rondes, dernier point en rond de 6 px encre + halo 12 px à 16 % ; aire sous la ligne
  `linear-gradient(180deg, rgb(255 255 255/.10), transparent)` (clair : `rgb(16 18 24/.06)`) ; 3 lignes de grille au plus,
  `--n-trait`, valeurs d'axe 11/500 gris à droite.
- Pas de légende pour une série unique ; une légende ne cite qu'une série visible.
- Le graphique occupe la largeur de sa carte (à l'ordinateur, 3 mois ⇒ 3 colonnes larges, pas 3 bâtons de 26 px).
- Toucher une barre : la valeur s'affiche dans un emplacement fixe au-dessus (le `Batons` de Mes chiffres), jamais une
  infobulle qui saute.

### 4.8 Texte
Une phrase visible par bloc (≤ 8 mots), le reste derrière « Pourquoi ? » (déjà la règle 23 nov.) ; les phrases
d'aide sous les puces (« Un article sur deux sites compte pour chacun. ») vont dans « Pourquoi ? ».

---

## 5. Le plan, par phases (ordre d'impact)

### Phase 0 — Un seul système (fondation, invisible mais tout en dépend) · [STYLE]
| # | changement | composant / fichier |
|---|---|---|
| 0.1 | Jetons §4.1–4.6 dans `jetons.css` ; `--n-v3-*`, `--svd-*`, `--mc-*` deviennent des alias ; nuit unique #0B0B0D (fin de l'ardoise #22262B de `jetons.css` qui ne sert plus qu'au code d'avant) | `src/natif/jetons.css`, `v3.css`, `v4-ordinateur.css` |
| 0.2 | Retirer les 4 courbes à rebond, ramener les durées à §4.6 | `mouvements.css`, `jeu.css`, `ile.css`, `galerie-pops.css` |
| 0.3 | Garde d'audit : `audit-jetons-uniques` (rouge si un rayon, une ombre, une taille ou une courbe hors liste apparaît dans `src/natif/`), mesure de départ = chiffres du §3.1 qui ne doivent que baisser | `scripts/` |
| 0.4 | Chaque écran en plusieurs versions garde la seule montée (`grep -c '<Nom'`, CLAUDE.md §4.11) ; les autres feuilles CSS de cet écran se vident | `src/natif/ecrans/*` |

### Phase 1 — Critique : hiérarchie, cohérence (ce que Julien voit en premier)
| # | changement | composant | propriétaire |
|---|---|---|---|
| 1.1 | **Aucune carte « — »** : une tuile sans valeur n'est pas rendue ; une rangée « Bénéfice · pas encore calculé › » de 44 px la remplace si la règle §5 exige de dire le manque. Le grand cadre vide d'Argent Mois disparaît (une ligne « Graphique : ouvre Ventes une fois › »). | `Tuile`, `DuoCases`, `GrandChiffre` | [STYLE] |
| 1.2 | **Un en-tête** (§4.5) sur tous les écrans, titre à y = 64 | `Page`, `ScreenHead` | [STYLE] |
| 1.3 | **Un logo de site** (§4.5) : tuiles 16/18/24/32 ; barre latérale, puces, colonnes « Site », rangées, feuilles | `MarqueSite`, `LogoSite` | [STYLE] puis [SITES] pour les emplacements |
| 1.4 | **Barre du bas fixe** : Aujourd'hui · Annonces · Ventes · Achats · Argent ; un site ne remplace jamais Argent ; « Onglets de la barre » ne propose plus de site | `BarreOnglets` | [SITES] |
| 1.5 | **Rangée d'article de 64 px** (§4.5), titre une ligne, l'info commune montée dans l'en-tête de groupe (« Transporteur inconnu · 32 », « Code pas encore lu »), le compte seulement si le groupe mélange les comptes | `RangeeArticle`, `Rangee`, `Groupe` | [STYLE] ; Achats : [ACHATS] |
| 1.6 | **Rails et puces** (§4.5) : fondu de bord, `scroll-padding`, une seule rangée de puces au téléphone (sites + statut fusionnés : « Tous ⌄ » ouvre la feuille des sites), plus d'orphelin « Toutes · 184 » | `Segmente`, `PuceFiltre`, `FiltrePlateformes` | [STYLE] + [SITES] |
| 1.7 | **Une feuille** (§4.5) : titre centré 17/600, poignée, pas de croix ; menus ⋯ en 3 groupes titrés (« Faire », « À compléter », « Affichage ») | `Feuille`, `V4Dialogue` | [STYLE] |
| 1.8 | **Pastilles flottantes** retirées (toast 2 s puis ligne de pied) | coque (`Coque.jsx`), `Toast` | [STYLE] |
| 1.9 | **Ordinateur, une grille** : contenu `max-width: 1120px` centré pour TOUS les écrans (tableaux compris), colonne de lecture 720 pour Argent / Réglages / Automatismes / Mes comptes / Mes sites, jamais collé à gauche | `Page` (largeurs), `ordi-sobre.css` | [STYLE] ; Achats : [ACHATS] |
| 1.10 | **Barre d'outils de l'ordinateur** : recherche 320 + « Filtres · 4 » (une feuille latérale qui porte Statut, Ancienneté, Liaison, Comptes, Sites) + Affichage + le plein ; « Choisir une action » n'apparaît qu'avec une sélection ; « Tout l'écran eBay » va dans ⋯ | `TableauTravail`, `Ile` | [STYLE] + [SITES] |
| 1.11 | **États d'erreur dessinés** : base injoignable = bandeau sous le titre « Base injoignable · Réessayer » (jamais « Hors ligne », jamais un écran noir ; la liste en cache reste visible ou un squelette) | `BaseInjoignable`, `Vide` | [STYLE] |

### Phase 2 — Raffinement : matière, typographie, graphiques
| # | changement | composant | propriétaire |
|---|---|---|---|
| 2.1 | **Profondeur** §4.1 : dégradé de carte, reflet, 3 ombres ; halo `--n-degrade-heros` derrière le héros d'Aujourd'hui et de Mes chiffres | `Carte`, `Groupe`, `Heros`, `v4.jsx GrandChiffre` | [STYLE] |
| 2.2 | **Héros** : décimales et « € » à 0,46 em gris (« 692 ,00 € ») ; « au moins » en 15/500 gris AU-DESSUS du chiffre, pas devant | `GrandChiffre`, `Affiche` | [STYLE] |
| 2.3 | **Graphiques** §4.7 : un incomplet (pointillé), plus de hachures, plus d'anneau < 4 parts, largeur des barres, point final, axes discrets | `Graphe`, `Courbe`, `Donut`, `Barres`, `chiffres.jsx Batons` | [STYLE] |
| 2.4 | **Aujourd'hui** : un seul segmenté (la période pilote tout l'écran), § Achats repliée en une rangée « Achats · 63 € dépensés › », l'anneau remplacé par `Rangs` | `natif/ecrans/Aujourdhui.jsx` | [STYLE] |
| 2.5 | **Nombres** : espace fine partout, y compris les boutons et les compteurs de tableau | `montant()`, `nombre()` | [STYLE] |
| 2.6 | **Vignette de remplacement** §4.5 (silhouette au trait), et la case vide à droite de chaque conversation disparaît quand il n'y a pas de photo | `Vignettes`, `RangeeArticle`, Messages | [STYLE] |
| 2.7 | **Tableaux à l'ordinateur** : chiffres alignés à droite, icône de tri APRÈS le libellé (à droite pour une colonne à droite), colonne entièrement vide (« Liaison — ») masquée d'office, l'état (« En ligne », « À envoyer ») en colonne visible sans toucher, en-tête collant | `TableauTravail`, `tableau.css` | [STYLE] |
| 2.8 | **Écrans de site à parité** : Ventes / Annonces d'un site = le même écran que « Tous » filtré (même tableau, mêmes puces, mêmes gestes), un en-tête « eBay » avec sa tuile de logo 24 | `plat_*`, `AnnoncesV4`, `Ventes` | [SITES] |
| 2.9 | **Menu (390)** : 3 groupes en liste (pas de tuiles orphelines), chaque entrée avec son compteur vivant (« Messages · 13 », « Favoris · 4 ») ; à l'ordinateur, Menu n'existe plus (la latérale suffit) | `GrilleMenu` | [STYLE] |
| 2.10 | **Puces choisies** : retirer la deuxième « choisie » blanche de Ventes 1512 (« À envoyer » devient un rail sous la liste ou un en-tête de groupe) | Ventes | [STYLE] |

### Phase 3 — Finition : mouvement, vides, chargement, détails
| # | changement | composant | propriétaire |
|---|---|---|---|
| 3.1 | **États vides avec un visage** : une illustration au trait (une basket de profil, 96 px, trait 1,5, `--n-faible`, propre à VRM), UNE phrase 17/600, UNE ligne 15/400 grise, UN bouton secondaire « Relier un compte » (le même partout), centré à 38 % de la hauteur | `Vide` | [STYLE] |
| 3.2 | **Squelettes** visibles dès 150 ms aux hauteurs exactes (`Attente`), le héros a son squelette (`affiche`) | `Attente` | [STYLE] |
| 3.3 | **Mouvement** §4.6 : apparition des 12 premières rangées, roulement du chiffre héros, pastille du rail qui glisse, appui 0,97 sur rangées et tuiles | `mouvements.css` | [STYLE] |
| 3.4 | **Sans abonnement** : la carte « VRM » en texte devient la marque dessinée (logo `vrm-marque`), un titre 22/700, une ligne, le bouton plein « Voir les offres » ; fond flouté de l'app derrière (déjà la règle §3) | `abonnement/apercu.js` | [STYLE] |
| 3.5 | **Accessibilité** : libellés vrais (« Actions d'Annonces » au lieu de « Menu et compte »), méta ≥ 4,5:1 à sa taille (12 px ⇒ ≥ #8E8E95 sur #141416, 5,6:1), croix et « OK » des feuilles à 44 | `Rangee`, `Feuille`, `Page` | [STYLE] |
| 3.6 | **Page d'accueil (non connecté)** : la maquette du téléphone montre des données parlantes (bordereaux à imprimer, tuiles remplies, vraies vignettes, pas « Aucun bordereau à imprimer », « — », « L », « V ») ; la rangée « Marche avec » prend les 4 tuiles de logo | `src/accueil/` | [STYLE] |

---

## 6. Notes par écran (390 sombre d'abord, puis 1512 sombre, 390 clair)

Note sur 10 contre une app de référence (Revolut, Linear, Apple). « non capturé » = le navigateur du banc est tombé
sous la charge de la machine (chargement de 40 et plus) : l'écran est à reprendre à la vague suivante, pas jugé bon.

### 6.1 Onglets principaux

| écran (destination) | 390 | 1512 | les 3 plus gros problèmes | propriétaire |
|---|---|---|---|---|
| **Aujourd'hui** (`journee`) | 6 | 5,5 | 1. Tuiles « En attente — / Disponible — » vides ; 2. quatre segmentés et six blocs de graphique sur un écran (aire, barres hachurées, barres appairées, anneau) ; 3. « CA 0,00 € » du jour sous un héros « 692,00 € » de la semaine (deux périodes sans transition) ; à 1512, photos des dernières ventes en cases vides au chargement | [STYLE] |
| **Annonces** (`annonces`) | 5,5 | 5 | 1. Deux rangées de puces + une phrase d'aide + tri avant la liste, rail coupé « Toutes 1 02… » ; 2. rangées 76/92 px (titre sur 2 lignes), badges de trois dessins ; 3. à 1512, 14 commandes au-dessus du tableau, colonne « Liaison » toute en « — », « 1027 » / « 1 024 » | [STYLE] + [SITES] |
| **Ventes** (`ventes`) | 4,5 | 5 | 1. Rangées de 108 px, 4 ventes par écran, « Transporteur inconnu » répété ; 2. rail coupé « Annulées 30 » + « Toutes · 184 » orphelin ; 3. à 1512 deux puces choisies blanches (« En cours », « À envoyer »), colonne « Achat » cryptique (« ⊘ + prix »), l'état de la vente n'est pas une colonne | [STYLE] |
| **Achats** (`achats`) | 4 | 4 | 1. 120 rangées identiques : même silhouette grise, même « Code pas encore lu · à vérifier », pas de prix ni d'état visible ; 2. en-tête de groupe « Point relais inconnu · 0 » au-dessus de rangées (le 0 contredit la liste) ; 3. à 1512 colonne de 880 centrée, pastille « À jour 19:56 » collée au titre, « Calculette » et « Relier » sur la ligne du titre | [ACHATS] |
| **Argent** (`dashboard`, 390 = Statistiques) | 6,5 | 5 | 1. « Combien j'ai gagné ? — pas encore calculé » et « En combien de temps — » en grandes cartes vides ; 2. trois niveaux de navigation (Mois · Année · Statistiques · Déclarer · Factures, puis Aperçu · Pilotage · Finances · Gains · Livreurs, puis « 30 j ⌄ ») ; 3. à 1512, cadre vide de 200 px « Ouvre Ventes une fois », 3 bâtons de 26 px sur 830 px | [STYLE] |
| **Menu** (`menu`) | 5 | 3,5 | 1. « Argent » seul dans sa tuile (chassé de la barre) ; 2. tuiles icône + mot sans aucune information vivante, « Mes sites » orpheline ; 3. à 1512 l'écran n'a pas de titre et duplique la latérale en tuiles de 300 px, pastille « Mis à jour » flottante | [STYLE] + [SITES] |

### 6.2 Les autres écrans joignables

| écran (destination) | 390 | 1512 | les 3 plus gros problèmes | propriétaire |
|---|---|---|---|---|
| **Messages** (`messages`) | 5,5 | 5 | 1. Badge « V vendeur_1 » répété sur chaque conversation sous un en-tête « vendeur_1 » ; 2. case photo vide à droite de chaque rangée ; 3. en-tête différent (retour puis titre), bandeau « À vérifier » générique ; à 1512 pastilles « Extension pas joignable » et « Favoris en cours de lecture » flottantes, état vide de droite en clip-art | [STYLE] |
| **Favoris** (`messages&vue=favoris`) | 5 | 4,5 | 1. Trois états vides sur un écran à 1512 (« Favoris pas lus », « Touche une ligne pour voir », « Lecture… ») ; 2. colonne de filtres de 170 px qui prend un tiers de l'écran ; 3. Pause / Tout arrêter / Messages en boutons au même poids que la recherche | [STYLE] |
| **Colis à envoyer** (`cat_bord&onglet=envoyer`) | = Ventes | = Ventes | arrive sur Ventes (normal depuis le 19 nov.) : mêmes défauts que Ventes | [STYLE] |
| **À retirer** (`cat_bord&onglet=retirer`) | = Achats | — | arrive sur Achats : mêmes défauts ; le scanner (feuille) : noir plein, champ du bas au contour blanc par défaut, « OK » gris éteint au même gris que le champ | [ACHATS] |
| **Stock** (`garage`) | 5 | 4,5 | 1. Deux tuiles 1 024 / 1 000 puis un grand vide « Aucun meuble » ; la liste « à ranger » n'apparaît qu'à l'ordinateur ; 2. à 1512, colonne de 670, bouton « Ranger » texte répété sur chaque rangée ; 3. trois boutons pour démarrer (« Installer mon stock », « Assistant de rangement », lien) | [STYLE] |
| **Paramètres** (`settings`) | 8 | 7,5 | 1. Courriel coupé « vendeur.exemple@exemple.t… » (il tient sur 2 lignes) ; 2. « Se déconnecter » et « Supprimer mon compte » au même poids que les réglages (un geste rare et lourd doit être plus loin et plus discret, sans rouge) ; 3. icônes au trait de deux graisses | [STYLE] |
| **Compta** (`compta`) | 4,5 | 5 | à 390 c'est Argent · Mois : « Bénéfice — Pas encore calculé » en grand vide, cadre de 120 px « Ouvre Ventes une fois : le graphique s'y calcule », « Reçu en décembre — » ; le ⋯ s'annonce « Menu et compte » | [STYLE] |
| **Factures** (`compta&section=factures`) | 6,5 | — | 1. « Aucune facture émise » en rangée (bien) mais avec une icône de document identique pour 4 rangées de sens différents ; 2. « Ma facture · SIRET, TVA » ne dit pas qu'il manque quelque chose ; 3. « + » en haut à droite sans libellé | [STYLE] |
| **Prix du marché** (`dashboard&section=prix`) | 7 | — | le meilleur écran de chiffres après Mes chiffres (héros « ≈ 8 306 € », anneau 10 %, rangs) ; 1. « ‹ Mes ventes » en lien sous le titre (2e retour) ; 2. pistes des rangs à 3 px, illisibles pour les petites valeurs ; 3. « Top ventes » : vignettes avec rang en pastille noire qui masque la photo | [STYLE] |
| **Communauté** (`communaute`) | 4 | 3 | 1. L'erreur « chargement impossible » est une barre de 1 270 px seule sur un écran vide ; 2. pastille « Mis à jour à 20:00 » au-dessus, qui contredit l'erreur ; 3. le sous-titre « La carte des revendeurs » est un H2 de 26 px collé au titre (deux grands titres) | [COMMU] |
| **Mes sites** (`messites`) | 7 | 5 | 1. Quatre rangées puis 800 px vides ; 2. pastille « Mis à jour » flottante ; 3. l'état de chaque site est une phrase grise (« 3 comptes · à jour »), pas un signal (pastille d'état + date) | [SITES] |
| **Mes comptes** (`vintedaccounts`) | 5,5 | 5 | 1. Colonne de 490 collée à gauche ; 2. initiales + mini-logos superposés (« V » sur « V ») ; 3. libellé « n° compteVc » | [SITES] |
| **Automatismes** (`automatisations`) | 6,5 | 5,5 | 1. Colonne de 390 sur 1 270 ; 2. un réglage en « — » sans explication (« Messages auto aux favoris — ») ; 3. sous-lignes « Allumé sur 0 / 3 comptes » répétées 6 fois (dire une fois en tête de groupe) | [STYLE] + [RELANCES] |
| **E-mails** (`emails`) | 6,5 | 4,5 | 1. Rangées de 11 px avec 6 à 8 étiquettes chacune ; 2. 9 puces de filtre ; 3. plaques de code « 300 000 » plus visibles que le sujet | [STYLE] |
| **Ventes eBay** (`plat_ebay`) | non capturé | 4 | une ligne de tableau dans 1 270 px ; double en-tête « Ventes » puis « eBay » puis « Tous les sites » à droite ; puces de sites ET de statut | [SITES] |
| **Ventes Leboncoin** (`plat_leboncoin`) | non capturé | 4 | un autre dessin que Ventes eBay (carte, pas tableau) ; phrase d'aide sous la liste | [SITES] |
| **Annonces Vestiaire** (`plat_vestiaire`) | non capturé | 3,5 | une tuile d'article + deux cartes de phrases grises (« Mettre en vente », « Outils Vestiaire ») ; « Lu il y a moins d'une heure » en pastille | [SITES] |
| **Republier** (`republier`) | = Annonces | = Annonces | le lien profond arrive sur Annonces ; l'atelier s'ouvre par ⋯ → Republier (feuille à reprendre en vague 2) | [STYLE] |
| **Premiers pas** (`premierspas`) | 6 | — | 1. Icônes d'étapes de trois natures (téléphone au trait, logo V plein, enveloppe) ; 2. « Maintenant » en gras sous la 1re étape au lieu d'un état visuel ; 3. robot en carte avec un bouton « › Brancher » de 4e style | [STYLE] |
| **Statistiques / Mes chiffres** (`stats`) | 6,5 | 5 | la référence choisie par Julien, mais : 1. trois mois à zéro dessinés en traits de 1 px puis deux bâtons et un hachuré ; 2. cartes « Combien j'ai gagné ? — pas encore calculé » et « En combien de temps — » ; 3. « hachuré : incomplet » écrit en phrase | [STYLE] |
| **Ma semaine** (`semaine`) | 3,5 | — | 1. quatre cartes vides sur six (« Bénéfice brut — », « Reçu — », « Colis envoyés — », « Articles qui dorment — ») ; 2. un 7e style de graphique (bâtons dans une piste en capsule) ; 3. « au moins 692 € » devant le chiffre au lieu d'au-dessus | [STYLE] |
| **Brancher VRM** (`extension`) | 6,5 | — | le meilleur parcours d'état (étapes cochées, comptes en puces) ; 1. le vert menthe de la coche partout (7 puces + 3 étapes) : le vert devient décor ; 2. « Compte non iden… » coupé ; 3. puces centrées en colonne irrégulière (largeurs différentes) | [STYLE] + [SITES] |
| **Connexions de l'extension** (`connexions`) | 6,5 | — | 1. titre sur 2 lignes (« Connexions de l'extension ») ; 2. « — » à droite de chaque compte sans sens ; 3. « Lecture seule » en puce répétée sur 6 rangées | [STYLE] |
| **À distance** (`adistance`) | 6 | — | 1. « Rien ici » nu dans une carte ; 2. rail « Attente · En cours · Fait · Refusé » dans une carte (autre dessin que le rail) ; 3. lien « Revoir l'accueil des comptes reliés » centré sous les cartes | [STYLE] |
| **Parrainer** (`parrainage`) | 4 | — | l'erreur « Parrainage pas lu · Rouvre cet écran dans un instant » est tout l'écran ; icône cadeau au trait ; « Réessayer » en pilule sombre (5e style) | [STYLE] |
| **Annonces · Leboncoin** (`annonces&site=leboncoin`) | 3,5 | — | 1. un autre écran qu'Annonces : deux montants en tête (« 70,00 € CA finalisé », « 55,00 € En attente »), 2 rangées d'alerte, recherche + ⟳ + « + », rail « Toutes · En ligne » dans une carte ; 2. la plaque N° AVANT le titre (ailleurs : après) ; 3. paragraphe « 999 à publier sur Leboncoin · 1 déjà reconnue en ligne » en texte | [SITES] |
| **Annonces · eBay** (`annonces&site=ebay`) | 3,5 | — | 1. deux recherches sur le même écran ; 2. onglets « Annonces · Trafic · Promotion · Automatismes » à choisi en rectangle blanc (un 6e dessin de choix) + pilule « + Publier » ; 3. carte d'alerte à contour blanc (le seul contour blanc de l'app) | [SITES] |
| **Annonces · Vestiaire** (`annonces&site=vestiaire`) | 3 | 3,5 | 1. une tuile d'article puis deux cartes de phrases grises ; 2. « Publier dans l'extension » éteint à côté de « Déjà publiée » (deux états pour un geste) ; 3. puces « 1 annonce », « Lu il y a moins d'une heure » qui ne filtrent rien | [SITES] |
| **Ventes · Leboncoin** (`ventes&site=leboncoin`) | 5 | 4 | rail dans une carte, phrase d'aide sous la liste, vignette générique ; pas le même dessin que Ventes « Tous » | [SITES] |
| **Ventes · eBay · À traiter** (`plat_ebay&section=agent`) | 3,5 | — | 1. onglets « Commandes · Tableau · À traiter · Offres » au choisi rectangulaire blanc ; 2. **quatre** « Actualiser » (trois liens, une pilule) ; 3. six « Pas lu » en cartes | [SITES] |
| **Fiche d'une annonce** (toucher une rangée d'Annonces) | 5 | — | 1. **« Prix — »** dans la fiche alors que la rangée dit « 30,00 € » (à vérifier par le propriétaire : forme de la base de banc ou vraie lecture ratée) ; 2. deux tuiles « — » (Prix, Achat) et quatre sites « • — » : six tirets sous la photo ; 3. la fiche met plus de 1,5 s à s'ouvrir (la capture à 1,5 s montre encore la liste) — belle photo et belle plaque N° par ailleurs | [STYLE] |
| **Fiche d'un achat** (toucher une rangée d'Achats) | 3 | — | la feuille ne contient qu'une boîte « QR pas reçu » : ni photo, ni prix, ni vendeur, ni état, ni suivi ; titre « Adidas achat 1 » 17/600 à gauche + croix | [ACHATS] |
| **Recherche de Ventes** (loupe) | 6,5 | — | le champ remplace bien la ligne de titre (micro + scanner) ; mais les puces, le rail et « Imprimer » restent dessous : la recherche ne prend pas l'écran | [STYLE] |
| **Page d'accueil / connexion** (non connecté) | 7 | 7,5 | 1. La maquette du téléphone montre « Aucun bordereau à imprimer », deux tuiles « — » et des lettres « L », « V » au lieu de photos ; 2. « Marche avec » : Vinted et Leboncoin en texte, eBay en logo ; 3. reste sombre quand l'appareil est en clair | [STYLE] |
| **Sans abonnement** | 3 | — | une carte « VRM » en texte, deux lignes, « Conditions de vente » souligné et « Se déconnecter » ; rien ne vend le produit | [STYLE] |
| **Base injoignable** | 2 | — | écran noir + pilule « Hors ligne · Recharger » : ni titre de liste, ni cache, ni raison | [STYLE] |
| **États vides** (Aujourd'hui, Annonces, Ventes, Messages) | 4 | — | quatre styles de bouton pour « Relier un compte », icône au trait banale, Aujourd'hui aligné à gauche et les autres centrés | [STYLE] |

### 6.3 Feuilles et sous-écrans touchés

| feuille (depuis) | note | les 3 plus gros problèmes | propriétaire |
|---|---|---|---|
| **⋯ d'Annonces** (« Annonces ») | 6 | 1. 14 entrées sans en-tête de groupe, actions et choses à faire mêlées ; 2. titre 22 à gauche + croix + poignée ; 3. « Menu » en dernière entrée (navigation dans une feuille d'actions) | [STYLE] |
| **⋯ de Ventes** (« Ventes ») | 5,5 | 1. Titre 28/700 à gauche (le seul) ; 2. « Imprimante A4 » et « Carte de remerciement » au même rang que « Toutes les ventes » ; 3. croix + poignée | [STYLE] |
| **⋯ de Messages** | 5 | 1. Demi-feuille de 3 entrées dont « Menu » ; 2. « Extension pas joignable » en texte libre ; 3. la puce « V 1 000 » seule | [STYLE] |
| **⋯ d'Argent** (« Argent ») | 6 | la feuille sert de navigation (Vendu ✓ · Gagné · À déclarer · À venir · Factures · Statistiques) : c'est un rail ou une liste d'écran, pas une feuille d'actions | [STYLE] |
| **Filtres d'Annonces** | 7 | 1. « Voir 1024 annonces » sans espace fine ; 2. logos de 14 px dans les puces ; 3. Taille en 4 colonnes coupées au bas | [STYLE] |
| **Comptes** (choix du compte) | 7 | logos V/V/V/LBC/eBay/VC de largeurs différentes ; « Tous les comptes » sans icône à côté de rangées qui en ont | [STYLE] + [SITES] |
| **Onglets de la barre** | 6,5 | propose « eBay » comme onglet (problème 3) ; « OK » 24 px ; tuile d'icône de logo de site au milieu d'icônes au trait | [SITES] |
| **Nouvel article** (caméra) | 5 | bande de prises coupée à droite (« Défa… ») ; coins du viseur seulement en bas ; « Terminer » éteint avec un anneau parasite | [STYLE] |
| **Scanner** (Achats) | 5 | noir plein sans cadre ; champ au contour blanc système ; « OK » éteint indiscernable | [ACHATS] |
| **Fiche d'une conversation** (Messages, ouverture) | 5,5 | 1. Pendant le chargement : écran noir, squelette en bas et bulle « Dernier message connu · la conversation arrive » collée au bord gauche ; 2. une fois chargée, la carte article (vignette lavande générique, « 1200 » en plaque) est bien, mais le titre `lea_sneakers` 17 centré n'a ni photo ni site ; 3. champ « Message » et envoi au même gris que les bulles | [STYLE] |
| **⋯ d'Achats** (« Achats ») | 5,5 | 1. Le mot « Achats » écrit deux fois (titre de page + titre de feuille 22/700) ; 2. croix + poignée (§4.5 : poignée seule) ; 3. « Tous les comptes ▾ » posé en texte dans un groupe d'actions | [ACHATS] |
| **Ventes eBay → Offres** | 5 | 1. Loupe isolée sur sa propre ligne au-dessus du segmenté ; 2. bouton ⟳ seul, aligné à droite, sans libellé, puis la carte d'erreur qui dit déjà « Réessayer » (deux gestes pour la même chose) ; 3. « Une offre ? Comment faire ? » en 12 px gris flottant | [SITES] |
| **Annonces eBay → Promotion** | 4,5 | 1. « Pas lu » écrit 4 fois sur un écran (réglage, frais, pub…) : un état « pas su » doit être dit UNE fois en tête ; 2. champ « % » vide sans valeur ni indication ; 3. trois niveaux de titres (« Promotion eBay » 15/700, « Promotion eBay » 13 gris, « Rentable ? » 13) | [SITES] |
| **Achats Leboncoin** | 2 | Écran entièrement vide sous « Leboncoin · Tous les sites » : ni état vide, ni phrase, ni geste (le pire écran rencontré, §3.7) | [ACHATS] + [SITES] |
| **Achats eBay** | 3,5 | 1. Des étiquettes orphelines (« En route », « Pas lu ») sans contenu dessous ; 2. « Actualiser » et ⟳ deux fois, deux formes ; 3. texte d'erreur en 11 px gris (sous le minimum lisible) | [ACHATS] + [SITES] |
| **Messages Leboncoin** | 5 | 1. Sur `site=leboncoin`, la liste montre des conversations marquées « V vendeur_1 » : soit le filtre de site n'est pas suivi, soit le logo est faux — à vérifier par le propriétaire (hors design) ; 2. vignettes à droite en icône d'image vide ; 3. point « non lu » 6 px collé à l'heure | [SITES] |
| **Panneau des relances** (extension, branche relances) | 6 | 1. Quatre étages d'en-tête (Ventes + compte, « Mis à jour il y a 10 min », « Onglet de travail actif · Voir », « ‹ Règles ») ; 2. `<select>` « Français » et `<textarea>` natifs (poignée de redimensionnement visible) ; 3. en-tête « Règles » 22/700 après la flèche alors que l'app met le titre sous la barre d'outils (§4.5) | [RELANCES] |

---

## 7. Listes par propriétaire (à transmettre)

### [STYLE] `claude/style-mes-chiffres-19dec`
Phase 0 entière (0.1–0.4) ; 1.1, 1.2, 1.3 (le dessin), 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11 ; 2.1–2.7, 2.9, 2.10 ;
3.1–3.6. Composants : `jetons.css`, `v3.css`, `v4-ordinateur.css`, `mouvements.css`, `Page`, `Feuille`, `V4Dialogue`,
`Segmente`, `PuceFiltre` (`chiffres.jsx`), `Tuile`/`DuoCases`/`GrandChiffre` (`v4.jsx`), `Rangee`, `RangeeArticle`,
`Groupe`, `Carte`, `Heros`, `Graphe`, `Courbe`, `Donut`, `Barres`, `Batons`, `Vide`, `Attente`, `Vignettes`, `Toast`,
`Coque`, `TableauTravail`, `GrilleMenu`, `MarqueSite`/`LogoSite`, `BaseInjoignable`, `abonnement/apercu.js`, `src/accueil/`.
Écrans à refaire avec ces pièces : Aujourd'hui, Annonces, Ventes, Argent / Statistiques, Menu, Messages, Favoris, Stock,
Paramètres, Compta, E-mails, Automatismes, Premiers pas, états vides, panne, sans abonnement.

### [ACHATS] `claude/achats-refonte-19dec`
- Rangée d'achat de 64 px avec **prix et état visibles sans toucher** ; ce qui est commun (« Code pas encore lu ») monte
  dans l'en-tête de groupe ; le compteur de l'en-tête est celui du groupe (jamais « 0 » au-dessus de 10 rangées).
- Vignette : la photo de l'annonce achetée quand elle existe, sinon la vignette de remplacement §4.5 (pas 120 silhouettes).
- Rail « En cours · Finalisés · Annulés · Retours » sans coupure (§4.5) ; recherche et puces de sites alignées sur Annonces
  et Ventes (même rangée, même place).
- À l'ordinateur : même grille que les autres (§1.9), tableau comme Ventes ; « À jour 19:56 » retiré du titre ;
  « Calculette » et « Relier » dans ⋯ ou en un seul plein.
- Scanner : cadre de viseur aux 4 coins, champ `--n-surface-3` sans contour blanc, « OK » plein encre dès qu'il y a un
  caractère.
- (Observé, non prouvé) l'écran Achats à 390 avec 240 achats a fait tomber le rendu du banc 3 fois sur 4 sous la charge de
  la machine, alors qu'Annonces (1 024 annonces) tenait : mesurer le nombre de nœuds et la mémoire de la liste.
- Achats Leboncoin (écran entièrement vide) et Achats eBay (étiquettes orphelines « En route », « Pas lu ») : un état
  vide ou « pas su » dessiné (§3.1 de la phase 3), dit UNE fois ; la feuille ⋯ d'Achats ne répète pas « Achats » et
  n'a plus de croix.

### [COMMU] `claude/communaute-separee-19dec`
- La carte des revendeurs et les statistiques sont séparées (déjà le chantier) : un titre par écran, jamais un H2 de 26 px
  sous le H1.
- Erreur de chargement de la carte : un état d'erreur §1.11 DANS le cadre de la carte (même hauteur que la carte, icône,
  une phrase, « Réessayer »), le reste de l'écran (groupes, statistiques) reste rendu.
- Pas de pastille « Mis à jour » au-dessus d'une erreur.
- Un seul « Créer un groupe » (celui de l'onglet Groupes), la carte n'en porte pas (demande de Julien du 19 déc.).

### [SITES] `claude/onglets-sites-19dec`
- La barre du bas garde Argent ; un site n'y entre jamais (1.4) ; « Onglets de la barre » ne propose plus de site.
- Les emplacements du logo (puces, colonnes « Site », latérale, rangées) prennent la tuile unique de [STYLE] (1.3) ; la
  latérale ne porte plus « eBay » comme écran de premier niveau (ou alors les quatre sites, sous « Sites », avec la tuile 18).
- Puces de sites + puces de statut fusionnées au téléphone (1.6).
- Écrans de site à parité (2.8) : Ventes eBay, Ventes Leboncoin, Annonces Vestiaire = l'écran commun filtré.
- Mes sites et Mes comptes : colonne de 720 centrée, état de chaque site en pastille + date (« À jour · 20:01 »), plus de
  pastille flottante ; « n° compteVc » renommé.
- Sous-écrans eBay : Promotion dit « pas lu » UNE fois en tête (pas 4) ; Offres sans loupe isolée ni ⟳ doublé par
  « Réessayer » ; Messages Leboncoin : vérifier que `site=leboncoin` filtre bien (des conversations « V » s'y affichent).

### [RELANCES] `claude/relances-offres-19dec`
- Un seul en-tête (le nom du compte en puce dans la barre, l'état « Mis à jour » en méta au pied), « ‹ Règles » en
  2e niveau seulement.
- Choix de la langue en rail segmenté ou en rangée › (pas de `<select>` natif) ; zone de message sans poignée de
  redimensionnement (`resize: none`, hauteur auto).
- Les règles dans Automatismes (« Relancer les offres », « Négocier par paliers ») prennent la même rangée + feuille que
  le panneau.

---

## 8. Ce qui est bien et ne doit pas bouger
- Le héros chiffré d'Aujourd'hui et de Mes chiffres (« 692,00 € », « 2 399 € ») : bonne échelle, bon contraste.
- Paramètres : liste groupée iOS propre (8/10).
- La feuille des filtres d'Annonces (puces avec compteurs, bouton plein « Voir N annonces » en bas).
- La barre latérale de l'ordinateur (groupes Gestion / Outils, compteurs à droite).
- Le tableau d'Annonces à l'ordinateur (densité 65 px, N° en plaque, prix alignés) — à alléger, pas à refaire.
- Un seul plein par écran est tenu presque partout.
- Aucun orange, aucun violet, aucun « paire » vu dans les captures.

### 8.1 Le clair (390)
Le clair tient **mieux** que le sombre, et c'est instructif : les cartes blanches sur #F2F2F4 donnent la profondeur que le
noir n'a pas (§3.5). Mêmes défauts de structure (tuiles « — », rangées identiques d'Achats, rail coupé, « eBay » dans la
barre), plus deux propres au clair : les photos des « Dernières ventes » restent des cases grises au chargement, et
l'aire sous la courbe d'Aujourd'hui est un gris sale. Notes clair : Aujourd'hui 6,5 · Achats 4 · Statistiques 7 ·
Messages 6 · Stock 5,5 · Menu 5,5 · Communauté 4 · Paramètres 8,5. Le plan §4 donne les valeurs claires entre parenthèses.

## 9. Méthode et limites
- Build : `dist` d'`origin/main` 8ecf8b2f68 (construit sous `flock /tmp/vrm-build.lock` ; repris tel quel d'un arbre
  propre au même commit, la file de build ayant 10 à 25 builds d'avance), servi par `design-passe.cjs` + les mondes de
  `clic-partout.cjs` (base inventée), 390 tactile et 1512 sombre, 390 clair sur 8 écrans.
- Parcours : chaque lien profond de `clic-partout.cjs` (SEMIS, 55 destinations), chaque bouton du haut, le ⋯, la
  recherche, les filtres et la fiche du premier élément de chaque écran principal, plus les états vide, panne, sans
  abonnement, chargement, et la page d'accueil non connectée.
- La machine tournait à un chargement de 28 à 43 avec 1,3 Go de disque libre : le rendu du banc est tombé plusieurs fois.
  Ce qui n'a pas pu être capturé est noté « non capturé » ou « — », jamais jugé bon.
- Mesures de code : `grep` sur `src/natif/*.css` et `src/**/*.jsx` d'`origin/main`.

## 10. Ce qui reste à capturer (vague suivante, même méthode)
- Les « Pourquoi ? » ouverts (le geste ne s'est pas trouvé par le banc sur les écrans principaux), la fiche d'une vente,
  l'atelier Republier ouvert, Organisation, Achats masqués, `espace_ebay`, `stockvinted`, `litiges`, `trancher`,
  `serveur`, Messages et Achats par site, Ventes eBay Offres et Promotion à 1512, et la passe clair à 1512.
