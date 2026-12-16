# 12 déc. — « onglets-justes » (branche `claude/onglets-justes-12dec`)

Un regard extérieur sur les onglets principaux (captures du banc `design-passe`) a classé ses constats P1 → P20. Ce
chantier traite d'abord P1/P2 (« le même article sous deux N° » : le risque d'envoyer la mauvaise chaussure), puis
quelques constats simples. Rien n'est fusionné hors P1/P2 : les captures attendent l'accord de Julien.

## P1 — un article, deux N° ? Mesuré : la base du banc, PAS l'app… sauf trois lectures

**Ce que le regard extérieur a vu** : la vente N°12 dans Ventes et N°981 dans « Choisir ce qui part », l'annonce N°157 et
sa fiche 721, Ma journée 121–123.

**La cause des captures** : `design-passe.cjs` fabrique sa base par `_base-volume.cjs` SANS `formeReelle` : les N° y sont
rangés sous `num` et `vinted_used_nums` — des noms que l'app ne lit plus. Vraie base mesurée le 12 déc. (lecture seule,
noms de clés seulement) : `vinted_annonce_numeros` = 1 387 fiches aux clés `numero`, `numberedAt`, `title`, `size`,
`photo`, `photoK`, `accountId`, `price`, `auto`… ; `vinted_used_numeros` (tableau) ; aucune `num`, aucune
`vinted_used_nums`. L'app voyait donc ZÉRO fiche, renumérotait tout à chaque ouverture, et les écritures du banc ne sont
pas gardées (PATCH répondu, rien stocké) : chaque capture montrait un autre tirage. La même rangée de Ventes est passée
de N°12 (le N° inventé de l'e-mail, `numero: String(i)`) à N°135 entre deux captures.

**Mais trois lectures du N° d'une vente divergeaient vraiment** (vingt copies de la même formule dans
`Comptabilite.jsx`, trois différentes) :

| où | avant | risque |
|---|---|---|
| imprimer UNE vente (`imprimerBordereauVente`, le N° TAMPONNÉ) | la fiche AVANT le bordereau | un bordereau relié à la main (« Relier ») à un autre N° : la liste disait l'un, le papier l'autre |
| liste publiée pour la loupe (`vrm_colis_aposter.liste`) et « VRM a décidé » | tampon du lot, sinon la fiche seule | idem, sans le lien du bordereau |
| photo hors ligne de Ma journée (`envoyer[].numero`) | `saleOv.numero` sinon **le N° de l'e-mail** (retrouvé par le serveur PAR TITRE) | hors ligne, le N° d'une autre paire au même titre (§5 : le cas mesuré N°41 / N°131) |

**Correction** : UNE lecture, `numeroVente(o, b)` (le bordereau de SA transaction — `numForBord` : lien posé à la main,
annonce du bordereau capté, transaction → annonce — sinon `effEntry`), et `tamponVente(o, b)` (une vente en lot : les N°
de SES articles). Les vingt copies la lisent ; aucun ordre ne change pour les écrans qui lisaient déjà comme Ventes.

**Fixture** : `_base-volume.cjs` gagne `ventesNumerotees` (avec `formeReelle`) : chaque vente garde la fiche de SON annonce
(titre, taille, photo, compte), l'e-mail du bordereau porte CE N° ; `design-passe.cjs` sert désormais la vraie forme
(`BASE_ANCIENNE=1` pour l'ancienne). Les bancs qui empruntent `design-passe.base()` voient donc des N° partout.

## P2 — l'annonce « N°156 » ouvrait une fiche vide « Sans titre, 720 »

Même cause dans la capture (le N° de la liste était un tirage), mais le défaut de fond était réel : Annonces ouvrait la
fiche PAR LE N° AFFICHÉ (`vrm:fiche-paire`). Désormais `ouvrirFicheArticle` (src/ecrans/AnnoncesEgalite.jsx) ouvre la
fiche par l'IDENTITÉ de l'annonce (`ouvrirLigne({ item: id })`, src/ficheLigne.js `numeroDeLigne`) : le N° est relu dans
la fiche de CETTE annonce au toucher ; sans fiche, la carte de la ligne (titre, photo) dit « pas de paire reliée » —
jamais une autre paire, jamais une fiche vide. Une annonce d'un autre site garde le N° que sa carte a trouvé par identité.

## Banc `scripts/bancs/numero-partout.cjs` (390 et 1512, sombre)

Base réelle + un bordereau relié à la main au N°900. Juge par `data-*` : Ventes (`data-vn-num`) = la fiche de SA
transaction ; « Choisir ce qui part » (`data-lot-num`), Ma journée (`data-fl-num`), la liste publiée pour la loupe et
la photo hors ligne = le N° de Ventes (dont 900) ; Annonces (`data-eg-numero`) = la fiche de SON annonce ; toucher la
rangée ouvre `[data-fiche-paire]` au même N°, `data-fiche-identite="un:annonce"`.

**Mesures (12 déc.)** — builds `dist` de la branche et d'`origin/main` 30b1a35c24 (`git archive`), même banc :

| | après | avant (origin/main) |
|---|---|---|
| A Ventes = fiche de SA transaction, N°900 relié | ✓ 390 · ✓ 1512 | ✓ · ✓ |
| B « Choisir ce qui part » = Ventes (15 en commun) | ✓ · ✓ | ✓ · ✓ |
| D liste publiée pour la loupe = Ventes, dont N°900 | ✓ · ✓ | **✗ · ✗** (`horsV:["16"]`, 900 absent) |
| E Annonces = fiche de SON annonce (11 / 36 rangées) | ✓ · ✓ | ✓ · ✓ |
| E fiche ouverte par l'identité (`un:annonce`) | ✓ · ✓ | **✗ · ✗** (`numero`) |
| erreurs de page | aucune | aucune |

22 vérifications, 0 échec après ; 4 échecs avant. Ma journée (C) et sa photo hors ligne : **non jugées** (dit par le
banc) — dans cette base, Ma journée ne montre « À envoyer » qu'en compte, sans rangée ni N° ; la photo hors ligne n'est
écrite qu'après une lecture complète, pas atteinte dans le temps du banc. Le banc n'est pas ajouté à la CI (long ; le
mettre en CI passe par `ci-controles.py`). Avec la vraie forme, l'ancien code ouvre aussi la bonne fiche quand le N° est
unique : P2 est un défaut de robustesse (doublon de N°, annonce sans fiche), pas une mauvaise fiche à chaque toucher.
Captures sombres : `captures-12dec/onglets-justes/{avant,apres}/np-*`.

## Le reste fait ici (non fusionné, captures à regarder)

- **P3 Favoris** : la tuile du Menu (et la barre latérale) ouvre le panneau de l'extension si elle peut agir, sinon
  l'écran Favoris de VRM (Messages › Favoris, `?tab=favoris`), en lecture seule — plus un simple message.
- **P18 « Relancer au bon moment »** : extension pas prête ⇒ la raison UNE fois sous le titre, plus aucun « Écrire » éteint.
- **P20** : Messages dit « Toutes / Non lues » au téléphone comme à l'ordinateur (c'étaient « Tous / Non lus » au
  téléphone) ; la feuille d'une vente disait « Envoyer avant · vers le demain » (une échéance « demain » passée dans
  « vers le {date} ») — elle dit « demain ».

## Deuxième passe (12 déc. soir)

**⚠️ Trouvé en route : les captures du regard extérieur montraient le DOM d'AVANT le 17 nov.** La garde réseau des bancs
(`_garde-reseau.cjs`) pose `vrm_banc_dom_ancien` sauf `BANC_DESIGN_V2=defaut` : `design-passe.cjs` lancé seul rendait donc
l'ancien écran (`designV2App` faux). Sur le vrai design, Achats n'a ni titre doublé, ni rangée « ? / loupe / cube / ⋯ », ni
trois choix du compte ; Messages et Favoris n'ont qu'un titre ; les chevrons bleus et le bleu pâle d'« Imprimer (6) » (P19)
n'y sont pas ; la carte « Relancer au bon moment » (P18) n'est pas sur l'Aujourd'hui v4. `design-passe.cjs` lancé seul
montre désormais le design de l'app (`DESIGN_PASSE_DOM_ANCIEN=1` redonne l'ancien) ; les bancs qui empruntent `ouvrir()`
gardent leur réglage. Captures : `captures-12dec/onglets-justes/apres/p16-achats-{design-reel,dom-ancien}-390.png`.

Fait (vrai design, captures sombres 390 et 1512 dans `apres/`) :
- **P7** « N colis vendus il y a 6 j ou plus » quand aucune limite n'est lue (au lieu de « pressés ») ;
- **P11** une liste vide n'accuse plus une recherche que personne n'a tapée ; « Tous les sites — » quand rien n'est lu ;
- **P16** Messages à 1512 : la pastille « Extension pas joignable » ne chevauche plus la ligne du robot (la tête réserve 64 px) ;
- **P17** la taille reste visible dans les listes (le modèle se coupe, jamais « · 42 ») — `TitreTaille` ;
- **P20** plus de rangée « Menu » dans les « ⋯ » (la grille y mène) ; « ⋯ » de Ventes sans Rechercher ni Annulées ;
  « Semaine passée » ; tuile à zéro non touchable ; « En attente de publication » se tait quand rien n'attend.
- **P8** revu sur la vraie forme : la colonne N° montre les N° ; les trois compteurs se lisent (tous statuts / filtre / par compte).

## Troisième passe (12 déc. soir)

- **« Mis à jour à … » ne cache plus rien** (src/VeilleTempsReel.jsx `ileCouvreLeHaut`) : avant de montrer l'île, sa place
  (zone fixe du haut, 240 × 56 centrée) est comparée aux titres, boutons, liens et champs visibles ; si elle tomberait dessus,
  elle se tait. Partout (avant : seul Argent, #2046). Au téléphone elle se tait donc presque toujours ; à l'ordinateur elle reste
  là où le milieu est libre (5 écrans sur 8). Banc `ile-mis-a-jour` (8 écrans × 390/1512, en CI part 2) : **8 rouges sur la tête
  d'avant** (390 : Aujourd'hui, Annonces, Ventes, Achats, Argent, Stock, Messages ; 1512 : Aujourd'hui), 17 verts après.
- **La tuile « Reçu · mois — ouvre Ventes / Bénéfice — pas calculé » sur 3 lignes** : n'existe que dans le DOM d'avant le 17 nov.
  (vu sur les captures du banc) ; l'Aujourd'hui de l'app n'a pas cette tuile. Rien changé.
- **P7** : une seule formule pour une date limite jamais lue — « Date limite à vérifier » (comme « N dates limites à vérifier »).
- **P13** : Brut et Net du bloc Chiffres disaient tous deux « 18 prix manquants » ; le nombre n'est écrit qu'une fois (sous Brut),
  Net garde la même porte au toucher. (15 dans le héros = la fenêtre 7 j, 18 = le mois : deux périodes, pas une contradiction.)
- **P19 bords gauches (1512)** : groupes et cartes du tableau d'Aujourd'hui avaient 8 px de plus que le héros et le robot ;
  un seul bord (288 px). Captures `apres/p19-aujourdhui-bords{-avant,}-1512.png`.
- **P12 non changé** : à l'ordinateur les Chiffres s'ouvrent sur « Mois » pendant que le graphique est sur « 7 j » — voulu
  (banc `une-frise` U3 : le vendu du jour est déjà la Une, il ne s'écrit pas deux fois). À trancher par Julien.
- **P4/P5/P6/P14** : P6 (« À retirer 0 / — / 60 / +60 ») et la carte des chiffres d'Achats n'existent que dans le DOM d'avant ;
  P4/P5 croisent #2015 (`claude/chiffres-alignes-12dec`, Comptabilite/App) : pas touché.

## Pas fait (et pourquoi)

- **P9 Stock ⇒ « Annonces » allumé dans la barre** : décision du 9 déc. (maquette v4, `allume=tabMontre==='garage'?ID_PAIRES`),
  pas un défaut — à trancher par Julien.
- **« Mettre à jour l'extension » sans extension** : la base du banc porte un appareil (`ext_appareil_…`, 5.375) ; la
  ligne vient de lui. Vrai si un autre appareil a une vieille extension.
- P4, P5, P6, P7, P8, P11, P12, P13, P14, P16, P17, P19, le reste de P20 : non traités (temps, machine surchargée).
  P4/P5/P13 croisent `claude/chiffres-alignes-12dec` (lu : il ne touche ni le reçu publié par Ventes, ni « En route »,
  ni les prix d'achat manquants). P8 (colonne N° « — » à 1512) venait très probablement de la même base `num` : à revoir
  sur les captures de la vraie forme.

## P12 tranché par Julien (12 déc. soir)

À l'ordinateur, avec le graphique, les **Chiffres suivent sa période** (7 j · 30 j · Mois : un seul choix, celui du graphique ;
`Chiffres({ suit })`, src/natif/ecrans/Aujourdhui.jsx). Le bloc ne redit aucun nombre déjà écrit par la Une (vendu du jour) ou le
graphique (vendu, ventes, bénéfice brut de la fenêtre, reçu, à venir) : il montre les AUTRES — Net (le mois seulement : aucune
lecture du net sur 7/30 j), Panier moyen, Par jour. Titre « Chiffres · 7 j » / « Chiffres · Mois ». Téléphone inchangé.
Banc `une-frise` U3 à 1512 : pour 7, 30 et Mois, le bloc suit (`data-v2-periode` f7/f30/mois), aucun nombre du bloc dans la Une ou
le héros, 102 € écrit une fois — **rouge sur le code d'avant** (Mois : 968 et 21 écrits deux fois ; 7/30 : le bloc restait sur le
mois). Les rouges U1 (1512) et « la Une est rendue » (390) existent à l'identique sur le code d'avant (banc hors CI).
`compta-finitions` et `offres-objectif` choisissent « Mois » sur le graphique quand le bloc suit. Verts : compta-finitions 83/0,
chiffres-coherents 25/0, aujourdhui-portes-27nov 44/0. Hors CI, non relancés : journee-stats, aujourdhui-natif,
bugs-totale-journee (ils jugent l'ancien bloc à l'ordinateur). Captures `apres/p12-chiffres-{7j,mois}-1512.png`.
