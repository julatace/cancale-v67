# 17 déc. 2026 — L'en-tête de Ventes (capture iPhone de Julien)

Branche `claude/ventes-entete-17dec`. Capture iPhone (Ventes, sombre, 390 px), le haut entouré ; puis « En haut le Tous est
moche, je sais pas ce qu'il vient faire ici » ; puis : l'onglet « Vinted » de la barre du bas, ALLUMÉ, perd son V ; puis « Tu peux
augmenter la largeur des annonces pour mettre le prix par exemple et que ça soit mieux car là pas ouf et change moi ces boutons de
merde ».

## Les causes

| ce qu'il a vu | cause | correction |
|---|---|---|
| un rectangle NOIR à la place du « V » dans la pilule Vinted choisie | `src/natif/visuel/inventaire.css` (couche `vrm-v3`) posait `background: currentColor !important` sur le logo d'une pilule choisie : réglage du masque CSS d'avant la marque unique (15 déc.). Pour un `!important`, la couche déclarée la PREMIÈRE gagne (`index.html` : `@layer vrm-v3, …`) : la garde de `marque-site.css` (couche `vrm-natif`) perdait, la boîte entière était peinte. | la règle pose la COULEUR (`color: currentColor`) ; une garde dans `vrm-v3` (`src/plateformes/marque-site.css`) interdit fond, masque et filtre sur la marque, partout |
| le V disparaît dans l'onglet Vinted allumé (noir sur noir) | `src/styles-mineral.css` : `.vrm-brand-icon { filter: var(--vrm-brand-filter) }`, et `--vrm-brand-filter` vaut `invert(1)` la nuit (`src/themeMineral.js`) — fait pour les anciens logos `<img>` noirs. La marque unique est déjà à la couleur du texte : le blanc de l'onglet allumé était inversé en noir (le gris de l'onglet éteint restait gris). | le filtre ne vise plus la marque (`:not(.vrm-marque-site)`) ; la garde `vrm-v3` pose `filter: none` |
| « Tous » gris, flottant, décalé du titre | dans `.n-fsc-sec` (14 déc.) les pilules au repos n'avaient ni fond ni contour : « Tous » n'était qu'un mot ; la rangée était posée dans un hôte à 16 px (Ventes) sous un titre à 22 px | chaque pilule a sa forme (un fond calme, sans bordure ; même hauteur, même rond, 8 px d’écart) ; la première pilule est alignée sur le bord du titre de l'écran (mesuré avant de peindre, `FiltrePlateformes.jsx`) |
| « Tous » alors qu'un seul site a des ventes | la rangée montrait « Tous » dès qu'un site PAS LU s'ajoutait (Leboncoin « — ») | un seul site lu ⇒ ni « Tous » ni pilule de site ; la note « — » d'un site pas lu reste (la lecture ratée se dit) ; « Comptes » reste |
| « 2 172 » sur la pilule ET sur « Terminées » | la pilule d'un site choisi seul dit le nombre de ses lignes, que les onglets (qui suivent le filtre) disent déjà | la pilule d'un site choisi SEUL dit son nom au lieu du nombre ; les autres pilules gardent le leur |
| « Toutes · 2 501 » sous « Terminées 2 172 » (et 60 px vides) | le lien vers la liste entière, sur sa propre ligne, se lisait comme un cinquième onglet avec un autre total | la ligne est retirée : « Toutes » est un onglet de plus AU BOUT de la rangée, sans nombre (la somme des cases) ; « au moins N » + « Pourquoi ? » seulement quand un site manque (§5) ; « Toutes les ventes » reste aussi dans « ⋯ » |
| des carrés sombres vides à la place des photos | données vérifiées en lecture seule : les ventes récentes PORTENT `photo.url` (images1.vinted.net) ; les anciennes, souvent pas (sur un compte : 170 photos pour 2 013 ventes). Une vente sans photo, ou dont la photo attend l'extension / est perdue, montrait un pictogramme « image » à 45 % du gris faible : sur le fond sombre, un carré vide. | la vignette d'une vente montre la silhouette des autres listes (`SilhouetteV4`) tant que la photo n'est pas chargée (pas d'adresse, attente, perdue) ; la photo la remplace dès qu'elle arrive |
| la carte de la liste plus étroite que « Litiges et retours » | l'hôte de l'entrée (App.jsx) est à 16 px, les cartes v4 (`.n-v3-liste`) à 22 | Ventes au téléphone : la liste ET l'entrée à 16 px (`v4.css`, « en-tête de Ventes ») |
| rangées étroites, prix parfois absent | la liste v4 : carte à 22 px + 16 px de retrait (rangée de 314 px sur 390), photo 50, titre sur une ligne ; une vente sans prix lu n'avait rien à droite | la rangée fait la largeur moins 32 (carte à 16, retrait 14 dans la rangée), photo 56 (52 à côté du rond d'« À envoyer »), titre sur 2 lignes, prix à droite de la 1re ligne (600, chiffres tabulaires), « — » s'il n'est pas lu. Le « ⋯ » d'une rangée n'existe pas au téléphone v4 (glisser = imprimer, la fiche porte les gestes) : rien à déplacer |
| au défilement, la rangée des sites passe sur les onglets | seule la rangée des sites (`.n-fsc-colle`) collait ; sous Terminées elle collait même DANS un bloc de 168 px (la section de l'en-tête), puis défilait au travers des onglets | un seul bloc collé et opaque sous la barre du titre : la rangée des sites + les onglets (`.vq-tete-colle` à À envoyer · En route ; la section qui porte `.vv-tete` sous Terminées · Annulées · Retours · Toutes, assez longue pour coller) |
| « Terminées » cerclé d'un épais anneau blanc ; pilule blanche | `v3.css` : la case choisie se disait par `box-shadow: inset 0 0 0 2px` ; les pilules des sites avaient un filet au repos et le plein blanc choisi | la case choisie : la règle du lot boutons-propres reprise À L'IDENTIQUE (fond gris relevé, 22 % d'encre, aucun anneau) ; les pilules des sites au même dessin (fond calme au repos, gris relevé choisi, aucune bordure, logo à la couleur du texte) ; l'anneau du clavier reste (`:focus-visible`) |
| (revue du coordinateur) « vendeur_1 · 1… » : la date coupée | la ligne sous le titre (`RangeeToutesV4`) était un seul texte à `text-overflow: ellipsis` : mot d'état + compte + date, la date en dernier, coupée la première | trois morceaux (`n-vt-compte`, `n-vt-sep`, `n-vt-jour`) dans une ligne flex : seul le nom du compte rétrécit (…), la date ne se coupe jamais ; sous Terminées le mot « Vendue » est tu à l'écran (l'onglet le dit), gardé pour le lecteur d'écran |
| (revue) la pilule Leboncoin : une icône et « 4 » | `inventaire.css` montrait le nom seulement sur la pilule d'un site choisi seul (`data-fsc-sans-n`) | chaque pilule de site montre logo ET nom (eBay : son logo est le mot), le nombre suit sauf pour le site choisi seul |

## Preuve

`scripts/bancs/ventes-entete.cjs` (BANC_DESIGN_V2=defaut, 390 sombre et 1512 sombre, base inventée à 1 et 2 sites, Ventes ·
Annonces · Achats, la barre du bas avec les quatre sites ; au téléphone sous Terminées ET À envoyer : R largeur des rangées,
$ prix à droite, J date entière et pas de « Vendue » sous Terminées, O en-tête collé après 600 px, C aucune bordure ; M nom
de chaque pilule). Captures avec la barre du bas de Julien (`vrm_onglets_barre` = Aujourd'hui · Annonces · Ventes · Vinted · Plus)
et des baskets DESSINÉES (SVG inventés servis par le banc). Rouge sur origin/main, vert après ; mutation dans la PR.


## Refonte de l'en-tête de Ventes ET Annonces (17 déc., soir)

Julien : « les boutons de merde en haut de Ventes et Annonces ». Avant, sur Annonces (390) : recherche + Filtrer, puis « Tous » blanc +
logos nus avec leurs nombres (« V 1 · ▢ 0 · VC 0 · ebay 0 ») + « Comptes », une phrase, puis « En ligne 1 · Brouillons 0 · Toutes 1 »,
puis les puces des filtres et le tri : 3 à 4 rangées de boutons de formes différentes. Ventes : la même rangée des sites + les cases.

| quoi | maintenant | où |
|---|---|---|
| les statuts | UN contrôle segmenté, le même sur les deux écrans (`Segmente` + classe `n-seg-statut`) : rail calme, choisi en gris relevé, aucun contour, 44 px au doigt ; un nombre seulement s'il vaut plus que 0 | `src/natif/v4.css` (fin), `Ventes.jsx` `segStatut`, `Annonces.jsx` `teteV4` |
| Ventes : Retours, Toutes | plus des segments : dans « ⋯ » ; ouverts, ils ont leur segment au bout | `Ventes.jsx` `optionsStatut`, `corpsOutils` |
| sites et comptes | le rond « Filtrer » de la barre du titre (pastille = filtres posés) → UNE feuille : sites (logo + nom + nombre ; jamais un site à 0 ; pas lu = « — ») puis comptes ; la phrase « un article sur deux sites » sous « Pourquoi ? » | `FiltrePlateformes.jsx` `FiltreRond` (forme « rond » de `BarreSitesComptes`) ; la place du rond : `src/App.jsx` `data-fsc-tete-place` |
| un filtre posé | une petite puce retirable sous les statuts (« Vinted × », « Nike × »), « Tout effacer » dès deux | `FiltreRond`, `.n-fsc-puce` |
| Annonces : recherche | une loupe dans la barre du titre (comme Ventes) ; le champ s'ouvre sous le titre | `App.jsx` (`vrm:v4-chercher`), `Annonces.jsx` |
| Annonces : Filtrer, tri | le rond de la barre ouvre LA feuille « Filtrer » de #2156 (plateforme, compte, marque, taille, couleur, tri) ; le tri n'est plus sous le titre | `Annonces.jsx` (`feuilleExterne`), banc `annonces-facettes` suivi |

Achats, Messages et Stock gardent la rangée (`forme` par défaut) : hors du lot.

## Revue du coordinateur, 17 déc. au soir (captures `revue-tout`)

| défaut vu | cause | correction |
|---|---|---|
| 390, Ventes : « Asics / Gel-1130 · 42 » sur deux lignes | `v4.css` (ce lot) bornait le titre à `line-clamp: 2` ; le rond, la photo et le prix ne laissent que ~140 px | `titreUneLigne` (`src/natif/v4.jsx`) : le modèle se raccourcit (…), la taille reste entière au bout ; Ventes (rangées) et VentesToutes |
| « Transporteur inconnu » sur chaque rangée | la ligne du transport était toujours écrite, même vide (régularité des rangées, onglets-v3 V11) | plus jamais ce mot : la ligne dit le transporteur, « Mondial Relay · En attente », « Bordereau en attente » / « Étiquette sur eBay », ou reste VIDE (hauteur gardée) ; vide dans toute la liste ⇒ elle se replie (`.is-vide`, `v4.css`) |
| « vers le 23 déc. · En … » coupé | la raison sans rond (« En attente ») suivait la date sur la 2e ligne | la raison passe sur la ligne du transport ; la date limite est seule et entière |
| 1512, détail ouvert : prix collé au logo, « Prix » et « Transporteur » l'un dans l'autre | `ventes-lisibles.css` : `padding-inline: 3px` sous 860 px de tableau | 8 px (16 entre deux colonnes) ; le titre (≥ 180 px, …) cède |
| « Date limite · 4 avant demain » sur deux lignes | le titre long de la colonne, tableau étroit | détail ouvert : « Date limite » seul (les dates proches restent en gras sur leur ligne) |
| 1512, Annonces : « 214 sur 309 annonces » sous « 262 annonces » | le groupe disait ses lignes affichées SUR ses lignes d'avant le filtre Statut (vendues, retirées comprises) ; l'en-tête, les lignes affichées de tous les groupes (262 = 214 + les autres comptes) | une règle, un propriétaire : `TableauTravail` compte les lignes affichées ; le groupe dit « 214 annonces », la somme des groupes = l'en-tête (banc revue-ux C22) |
| « taille 42 » dans le titre ET « T. 42 » dessous | le titre brut + `egalite.taille` dans la ligne du dessous | `titreTaille` : « Asics Gel-1130 · 42 », la ligne du dessous garde l'état |
| la croix de la feuille Ventes : double rond | `v4-argent.css` peint le bouton (rond plein) ET la croix native garde son disque `::before` (inset 7 px) | le disque intérieur tu pour cette feuille |
| 1512 : sous « En cours », une 2e rangée « À envoyer · En route » | à l'ordinateur un tableau à la fois, choisi par un 2e segmenté | « En cours » s'ouvre en ses deux tableaux DANS la rangée des statuts (À envoyer · En route · Terminées · Annulées) |
| logo Vinted noir sur noir (barre du bas allumée, barre de côté 1512) | le filtre `--vrm-brand-filter` (invert la nuit) et une règle `vrm-v3` qui peignait la boîte (corrigé plus haut dans ce lot, `marque-site.css`, `styles-mineral.css`) | vérifié : blanc dans les deux (banc B et nouveau B2) |

Banc `ventes-entete` : L (titre sur une ligne, taille entière ; jamais « Transporteur inconnu »), H à l'ordinateur sous À envoyer,
B2 (barre de côté, Vinted ouvert). À l'ordinateur, Annonces reste un tableau : sa barre d'outils (Statut, Ancienneté, Liaison,
Filtrer) est sa seule rangée — le banc le dit tel quel (M « tableau »).

## Annonces au téléphone, capture iPhone de Julien (17 déc., nuit)

| défaut vu | cause | correction |
|---|---|---|
| deux rangées de puces (« Tous · ■ 71 · LBC 9 · VC 4 · ebay · 3 comptes ⌄ », puis les statuts) | la prod n'a pas encore ce lot | la refonte de Ventes : une rangée (statuts), sites et comptes dans le rond « Filtrer » (feuille de #2156) |
| « Toutes 60 » à côté de « 71 » | « Toutes » portait son propre total (une autre base que le nombre du site) | « Toutes » sans nombre (`pilV4`, `Annonces.jsx`) : un nombre par notion |
| le rond ⊞ à côté de « ⋯ » | le rond Menu (10 déc.) doublait « Plus » de la barre du bas | retiré sur Ventes et Annonces (`TeteNative`, `App.jsx`) ; onglets-v3 V8 l'exige absent là |
| « … taille 36,5 · 36.5 » | `titreTaille` cherchait la taille au caractère près (« 36.5 » ≠ « 36,5 ») | la taille se compare en nombre (`,` = `.`) ; une taille nue à la fin du titre est retirée aussi (`src/natif/v4.jsx`) |
| « … · 47 » coupé au milieu | `line-clamp: 2` sur `.n-ar-titre` | `titreUneLigne` dans la rangée v4 d'Annonces : le modèle se raccourcit, la taille reste entière |
| le rond « Filtrer » arrivait 6–10 s après la barre (onglets-v3 V1) | il naissait dans un portail de l'écran, après les lectures | la barre le pose dès le premier dessin (`RondFiltrer`, `App.jsx`) ; l'écran y écrit son nombre et son nom (`FiltrePlateformes.jsx`, mode « statique ») |
| 1512 : le nombre du segment choisi à 2,3:1 | 55 % d'encre sur le gris relevé | l'encre pleine dans le segment choisi (`v4.css`) |
| les segments « Terminées 90 », « En ligne 262 » décalaient leurs voisins quand le nombre arrivait (onglets-v3 V1) | largeur de chaque segment = son texte | au téléphone, segments égaux (`flex: 1 1 0`, `v4.css`) |

Bancs (build b11) : `ventes-entete` 112 OK / 0 KO ; `annonces-facettes` 57 verts / 0 rouge ; `onglets-v3` (Ventes, Annonces, 390 clair et sombre) 0 défaut.
Reste hors lot : à 1512, Annonces (tableau) a « Nouvel article » qui grandit dans l'île à 7 s (V1, déjà là avant ce tour).

## Feuille Filtrer, revue du coordinateur (18 déc.)

| défaut vu | cause | correction |
|---|---|---|
| Marque : « New 47 » ET « New Balance 12 » | la BASE INVENTÉE des captures (`_base-demo-v4.cjs`) posait `brand_title` = premier mot du modèle ; l'app lit la marque du champ de l'annonce, jamais du titre (décision de Julien). Mesuré en base (lecture seule) : les vraies annonces portent « New Balance » (37), « The North Face », « Ralph Lauren »… entières | la base donne la marque entière (`marqueDuModele`, les marques de plusieurs mots d'abord) ; l'app n'est pas changée (lire le titre est interdit, `audit-annonces-facettes` mutation « titre ») |
| Couleur : « Non renseignée 262 » seule | une section se montrait même sans aucune valeur connue | `facetteUtile` (`src/articles/facettes.js`) : une section sans valeur connue est cachée (une cochée la garde) — Marque, Taille, Couleur |

`audit-annonces-facettes` : U1, U2, B1, B2 (rouges sur le code d'avant), mutation « utile » rougit. Bancs build b12 : `ventes-entete` 112/0,
`annonces-facettes` 57/0, `onglets-v3` (Ventes, Annonces, 390) 0 défaut.
