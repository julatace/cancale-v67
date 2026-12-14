# 10 déc. 2026 — Argent : bénéfice, argent généré et détail par site

Demande de Julien (capture d'Argent, iPhone, vue « Année ») : « Je veux que tu mettes le
bénéfice ici, l'argent généré au total et par plateforme. Et toujours avec le même design. »
Puis : « Fait bien stp ».

Branche `claude/argent-benefice`, PR non fusionnée (feu vert du coordinateur).

## Ce qui change à l'écran

- **Mois et Année (iPhone, v4)** : au-dessus de la liste Ventes / Achats / Frais / Bénéfice,
  une ligne dit sa base : « Ventes finalisées, au jour de la vente » (le héros « Reçu » reste
  daté au VERSEMENT — vendu ≠ reçu, chacun dit le sien).
- **Année** : la ligne « Bénéfice » est désormais dans la liste comme au Mois (même porte
  « N prix manquants » vers la saisie en série) ; elle n'est plus répétée sous le grand chiffre.
- **« Par site »** (nouveau, sous la liste) : Vinted, Leboncoin, eBay, Vestiaire, « Ailleurs » —
  pour chacun l'argent généré (ventes) et, en petit, « bénéfice X € », « bénéfice X € · 2 sur 3 »
  (couverture des prix d'achat connus) ou « bénéfice — ». Une rangée où il manque des prix est une
  porte vers la saisie. Le total des sites = la ligne Ventes, au cent. Une seule plateforme ⇒ la
  liste ne s'affiche pas (elle répéterait Ventes et Bénéfice). « Pourquoi ? » explique le reste.
- **Bureau (≥ 760 px)** : sous « Combien j'ai gagné ? », deux cartes « Par site · décembre » et
  « Par site · 2026 », un seul « Pourquoi ? ».
- **Achats « — »** quand aucun prix d'achat n'est connu (avant : « ≥ 0 € », interdit par §5
  « au moins 0 ne se dit jamais »). Mois et Année.

## La règle (aucune seconde règle)

Propriétaire unique inchangé : `vrm_benefice_jours`, publié par l'écran Ventes
(`src/ecrans/Comptabilite.jsx`, `ajouterVenteBenefice` / `jourBeneficeEnTableau`), lu par
`beneficePeriode` (`src/App.jsx`).

- `BENEF_CHAMPS` gagne 20 champs en fin de tableau : pour Leboncoin (L), eBay (E), Vestiaire (Vc),
  Ailleurs (Ai) : `ca`, `caCouv`, `cout`, `fraisCouv`, `fi` (frais inconnus). Vinted = total − les
  autres. Un jour sans vente hors Vinted reste à 16 cases (poids de la ligne inchangé pour Julien :
  mesuré 2026, 1 235 ventes dont 4 hors Vinted, ~110 Ko).
- Publication passée en `v: 3` (republiée une fois par l'écran Ventes). Un jour à l'ancien format
  qui a des ventes hors Vinted ⇒ `parEur: false` : les euros par site disent « — » (avec la phrase
  `v4ps.pasPublie` sous « Pourquoi ? ») jusqu'à la republication — jamais une répartition devinée.
- `beneficeParSite(v, taux, urssaf)` : bénéfice d'un site = ventes au prix connu − leurs achats −
  leurs frais connus − l'URSSAF de ces ventes ; `null` (« — ») si aucun prix connu ou des frais
  inconnus. Les dépenses ne se répartissent pas par site (dit sous « Pourquoi ? »). eBay : montant
  reçu (`montantRecuEbay`), le port n'est ni recette ni charge (règle existante, pas touchée).
- Comptes exclus et ventes annulées : hors publication (règle existante), donc hors sites.
- Copie serveur refabriquée : `node scripts/audit-bilan-mois.cjs --recopie` (`api/_lib/benefice-regle.js`).

## Fichiers

`src/App.jsx` (BENEF_CHAMPS, cumulerBenefice, resumeBenefice, beneficeParSite, beneficePeriode) ·
`src/ecrans/Comptabilite.jsx` · `src/ecrans/Compta.jsx` (Mois/Année : `parSite`, `parEur`,
`saisirPrix`, porte Année) · `src/natif/ecrans/ArgentParSite.jsx` (morceau à la demande, 1,85 kB) ·
`src/natif/ecrans/ArgentV4.jsx` · `src/natif/ecrans/ArgentMois.jsx` · `src/natif/v4-argent.css` ·
`src/i18n/langues/*/argentParSite.js` (5 langues) · `src/nouveautes.js` ·
`scripts/audit-argent-par-site.cjs` · `scripts/bancs/argent-par-site.cjs` · listes d'extraction de
5 audits (`beneficeParSite`).

## Preuves

- `audit-argent-par-site` : 34 verts ; `--prouve` : 12 mutations, 12 rouges (euros d'un site
  oubliés, publication coupée à 16, ancien jour rangé chez Vinted, bénéfice sans URSSAF, site sans
  prix à 0 € au lieu de « — », frais eBay pas lus à 0, liste à un site, porte retirée, Mois/Année
  sans sites, v: 2 gardé, bénéfice écrit deux fois à l'Année).
- Banc `argent-par-site` (vrai chemin : Ventes publie, Argent lit) : 54 verts à 390 px tactile et
  1512 px, sombre et clair, + cas « aucun prix connu » et « une seule plateforme ». Données :
  quatre comptes dont un exclu (vente de 99 999,99 € qui ne doit apparaître nulle part), une vente
  annulée, une vente de 123 456 € (6 chiffres), eBay (SKU), Leboncoin sans prix ; Vestiaire et un
  bénéfice négatif sont dans l'audit. Aucun montant écrit deux fois dans la liste et les sites ;
  rien ne bouge au chargement (position de la liste mesurée par rapport à la section).
- Verts : bilan-mois, benefice, benefice-unique, benefices-jours, carte-chiffres, comparer-mois,
  transp-depenses, urssaf, revue-argent, argent*, boutons, boutons-natifs, couleurs, icônes,
  traduction(-appels), quoi-de-neuf ; bancs budget-vitesse (compta, journee, ventes : aucun plafond
  relevé) et textes-visibles (compta).

## Remarques pour la suite

- Au bureau, Leboncoin/eBay peuvent montrer le même montant dans les deux cartes (mois et année)
  quand toutes leurs ventes sont du mois : deux périodes, pas un doublon de notion.
- Le bandeau « Porte-monnaie en cours de lecture » s'insère AU-DESSUS d'Argent pendant le
  chargement et décale toute la section (~70 px) : pas de ce lot, signalé au coordinateur.

## Revue du coordinateur (10 déc., après l'ouverture de la PR)

- **Rangée Bénéfice, la même au Mois et à l'Année** (`valeurBenefice`, `src/natif/ecrans/ArgentV4.jsx`) : le montant,
  puis « N prix manquants » sur sa propre ligne (à l'encre ; la rangée entière ouvre la saisie en série — banc P11 :
  le toucher à l'Année ouvre la feuille de saisie), puis « avant tes dépenses » en gris. La hauteur suit le nombre de
  lignes (`data-arg-benef-lignes`, 54 / 64 / 82 px) : plus rien ne déborde de la rangée.
- **Pas de « ≥ » devant le bénéfice partiel** (demandé, refusé avec raison) : c'est le bénéfice des ventes au prix
  connu, PAS un plancher — une paire au prix inconnu peut être vendue à perte (`src/beneficeNoms.js`, App.jsx
  `netConnu` : « jamais au moins »). Écrire « ≥ » affirmerait un minimum faux. Le manque est NOMMÉ dessous à la place
  (§5 « le manque nommé ») ; l'audit refuse un « ≥ » ajouté (mutation).
- **« 3 sur 4 » ⇒ « prix connu 3/4 »** par site ; « Pourquoi ? » dit que ce n'est pas un minimum.
- **« avant tes dépenses » à l'Année aussi** (même condition que Mois, `avantDepenses` dans `Compta.jsx`).
- **« bénéfice — » expliqué** sous « Pourquoi ? », site par site (`raisonsPasSu`) : aucun prix d'achat connu, frais
  de vente pas lus, ou montants par site pas encore calculés. Au bureau, les raisons du mois sont dites sous la carte
  de l'année (une seule « Pourquoi ? »).
- Captures du haut d'écran (héros + liste) ajoutées au banc (`argent-haut-mois-*`, `argent-haut-annee-*`).

## Deuxième demande de Julien (10 déc.) : du visuel, et plus de « ≥ »

Ses mots : « pour les bénéfices, eBay, Vinted et tout, essaye de faire des choses visuelles, parce que là, c'est pas
exceptionnel. Et fais pas le inférieur ou égal. »

### Décision : plus de signe « ≥ » sur Argent (décision de Julien du 10 déc.)
Le signe est retiré PARTOUT sur Argent : grand chiffre « Reçu » (Mois, Année), Achats, Frais, Déclarer (CA et
cotisations), jauges des seuils, anneau de l'objectif. La franchise de §5 reste, par une ligne de COUVERTURE à la place :
- Reçu du mois partiel : la note de SA règle (`qR.note` : « N à dater », « sans … »), sinon « une partie pas encore lue » ;
- Reçu de l'année partiel : « N ventes à dater · N mois pas lus » (`couverture`, `Compta.jsx`) ;
- Achats partiels : « prix connu 4/6 » sous le montant, la rangée ouvre la saisie en série ; Frais : « N frais pas lus » ;
- Déclarer : « N ventes à dater » (ou « une partie pas encore lue ») après les cotisations ;
- Seuils de l'année et objectif : « · une partie pas encore lue » (le « au moins » du montant des seuils aussi retiré).
Les bancs/audits qui EXIGEAIENT « ≥ » exigent maintenant la nouvelle règle (aucun « ≥ » ET la ligne de couverture
présente quand le total est partiel, rouge si elle disparaît) : `visuel-argent` (S CA partiel), `audit-argent-par-site`
(sources sans « ≥ », couvertures Mois/Année/Achats/Frais/Déclarer/objectif, mutations « ≥ remis », « couverture retirée »),
banc `argent-par-site` P12 (aucun « ≥ » dans Mois, Année et Argent au bureau).

**Encore avec « ≥ » ou « au moins » hors de ce lot (non modifiés, à trancher)** :
- Aujourd'hui : `src/natif/ecrans/Aujourdhui.jsx` (`auMoinsCourt` « ≥ » sur le reçu, bulles du graphique),
  `src/natif/ecrans/AujourdhuiV4Plus.jsx` (`valCh`) ;
- anneau d'objectif de Ventes : `src/anneauObjectif.js` ; trafic eBay : `src/ebay/EspaceEbay.jsx` (affichages, vues) ;
  CA par compte : `src/ecrans/Comptabilite.jsx` (`v.pasLu ? '≥ '`) ;
- le texte « au moins » (pas le signe) dans les anciens panneaux d'Argent au bureau (`ArgentMois.jsx` questions,
  `Compta.jsx` : récap, « À venir », cotisations) ; le widget (`api/widget.js`) n'écrit pas « ≥ ».

### Le visuel « Par site »
Méthode dataviz (la forme d'abord, la couleur en dernier, l'accent rare) :
- **barre empilée** en haut de la carte = la part de chaque site dans les ventes ; gris d'encre à pas fixes PAR SITE
  (Vinted le plus foncé… Vestiaire le plus clair — la couleur suit le site, jamais son rang), 2 px de surface entre
  segments ; `role="img"` + `aria-label` qui écrit les parts ;
- par site : **monogramme** dans le même gris que son segment, nom, part (« 51 % »), montant ; un **trait fin = la
  marge** (bénéfice ÷ ventes AU PRIX CONNU — la base de ce bénéfice), à l'encre ; une perte ne remplit rien et s'écrit
  « perte 28,68 € » ; « — » laisse la piste vide ; dessous « bénéfice 46,18 € · marge 25 % » et la couverture
  « prix connu 2/3 » (à l'encre quand la rangée ouvre la saisie) ;
- chaque valeur est écrite en texte (aucune ne se lit à la couleur seule) ; une part minuscule ne s'écrit jamais
  « 0 % » ni une presque totale « 100 % » (un chiffre significatif de plus : « 0,04 % », « 99,8 % »).
- Le validateur de palette du skill dataviz vise des teintes catégorielles : ici ce sont des gris (règle VRM : une seule
  couleur d'accent, rare) ; l'identité est portée par le nom ET la position, le gris n'est qu'un lien visuel barre ↔ rangée.
- Non fait (proposé par le coordinateur, pas indispensable) : courbe du bénéfice par mois à l'Année, carte héros de la
  marge globale. La donnée existe (`vrm_benefice_jours`) : un lot suivant peut l'ajouter.
- Poids : morceau `ArgentParSite` 4,5 kB, toujours à la demande ; budget-vitesse Argent inchangé.

## Troisième demande (10 déc. après-midi) : la refonte d'Argent avec des graphiques

Ses mots : « On doit avoir des graphiques dans Argent, hyper simples à comprendre, vraiment hyper minimalistes. Tout doit être
sobre, un petit peu comme ça l'est actuellement. »

### L'écran (Mois et Année ; la MÊME vue au téléphone et à l'ordinateur)
De haut en bas (`VueArgentV4`, src/natif/ecrans/ArgentV4.jsx ; fabriquée par `vues` dans `ArgentMoisV2`, src/ecrans/Compta.jsx) :
1. Pilules Mois · Année · Déclarer (à l'ordinateur, le « ⋯ » d'Argent à droite : la feuille des questions, Factures,
   Statistiques, Comptes, Menu — rien de retiré) ; au Mois, **le choix du mois** (une pilule à menu native, du mois en cours
   à janvier de l'année d'avant : ce que la publication couvre).
2. **Le bénéfice en tête** (64 px) : « Bénéfice en décembre », dessous « marge 35 % · 2 prix manquants » — le manque est un
   bouton (zone de 44 px) qui ouvre la saisie en série. Notion = `herosBenefice` (src/argentGraphes.js) : tout connu ⇒ le
   bénéfice ; prix manquants ⇒ le bénéfice des ventes connues ET le manque nommé (jamais « au moins », jamais « ≥ ») ; frais pas
   lus ⇒ « Bénéfice brut » sous son nom ; rien ⇒ « — » et la raison (« aucune vente », « ouvre Ventes une fois… »).
3. **« Reçu en décembre »** (daté au versement, inchangé) : une rangée ; dessous, « +18 % vs nov. au 9 » quand la règle le dit,
   ou sa couverture (« 3 ventes à dater », « 9 mois pas lus »).
4. **Le graphique** (morceau à la demande `ArgentGraphe.jsx`, 4,7 kB ; boîte réservée dès la 1re image) : « Ventes finalisées
   en décembre », le total ÉCRIT à droite (« 524,80 € · 6 ventes ») ; une barre par jour (Mois) ou par mois (Année), le jour /
   mois en cours à l'encre, les autres à l'encre 20 % ; ligne de base, repères 1 · 8 · 15 · 22 · dernier jour ; aucune grille,
   aucun dégradé. À l'Année, la petite courbe du bénéfice de chaque mois (un mois « brut » ou « — » coupe la courbe) et ses deux
   clés écrites (« Vendu », « Bénéfice »). Toucher / survoler / flèches : la valeur et la date dans un emplacement de hauteur
   fixe. Table équivalente pour le lecteur d'écran. 0 vente : « Aucune vente finalisée en … » ; jamais publié : « — » et
   « Ouvre Ventes une fois : le graphique s'y calcule. » (plus de squelette sans fin).
5. **Par site** : la barre empilée ; par site le LOGO (src/natif/LogoSite.jsx), le nom, une pastille grise = son segment et sa
   part, le montant, le trait de marge, « N ventes · bénéfice … · marge … », la couverture. Chargé avec la vue (arrivé à part,
   il poussait « Ce qui sort » : banc argent-par-site P5).
6. **Ce qui sort** : Achats (« prix connu 4/6 », porte), Frais (« N frais pas lus »), Dépenses (« — · rien de noté » si rien
   n'a jamais été noté), URSSAF ; **À venir** : En attente, À revenir de tes achats ; **Annulées et retours** : nombre et
   montant des ventes Vinted annulées ou retournées de la période, À PART (jamais dans le vendu) — publication `annulees`
   ajoutée à `vrm_benefice_jours` par `joursBenefice` (src/ventesJours.js) ; publication d'avant ⇒ « — » et le geste.
Un nombre n'est écrit qu'une fois : les ventes = le total du graphique, le bénéfice = le héros (« Reçu » est une autre notion).
À l'ordinateur (≥ 760 px) : deux colonnes — à gauche bénéfice, Reçu, graphique LARGE (230 px) ; à droite Par site, ce qui sort,
à venir, annulées ; listes en cartes (`--n-carte`). Les replis Gains / Dépenses / Rapports et les seuils restent dessous.

### Règles (aucune neuve)
`beneficePeriode` (mois en cours : la case Bénéfice d'hier ; mois choisi : `beneficeDuMoisPub`) ; le total écrit = `B.ca` ; les
barres = la même publication rangée par `serieJours` / `serieMois` (mêmes clés de jour) ⇒ total écrit = somme des barres au
centime (à l'euro au-delà de 1 000 €, la règle d'affichage d'Argent). URSSAF / CA déclaré inchangés (date de versement). Aucune
copie serveur à refaire : `annulees` n'est lu que par l'écran (`audit-bilan-mois` vert).

### Preuves
- `node scripts/audit-argent-graphiques.cjs --mutation` : 31 verts ; 8 mutations rouges (« ≥ » remis, ligne de couverture
  retirée, couverture d'Achats retirée, dernier jour oublié, total pris ailleurs que `B.ca`, manque oublié, marge sur la
  mauvaise base, annulées pas sues comptées 0). Rouge sur le code d'avant (51e2721732 : module absent).
- Banc `scripts/bancs/argent-graphiques.cjs` (G1–G12, 390 tactile et 1512, sombre et clair ; cas 0 vente, un site, 200 ventes à
  six chiffres à 390 et 1512, jamais publié) : vert. Rouge sur le code d'avant (13 rouges, 0 vert, 390 sombre). Mutations sur
  des builds : « ≥ » remis ⇒ G2 rouge ; ligne « 2 prix manquants » retirée ⇒ G3 rouge (et la cible de 44 px) ; total écrit pris
  sur `caCouvert` ⇒ G1 rouge (392,80 € écrits ≠ 524,80 € de barres).
- `argent-par-site` porté sur la vue v4 (116 verts) ; `onglets-v3` V16 joue le nouveau graphique ; `audit-argent-par-site`,
  `audit-comparaison-meme-point`, `audit-traduction`, `audit-quoi-de-neuf` verts ; budget-vitesse Argent vert sans plafond relevé
  (JS 1 948 Ko ≤ 1 966 à l'appareil neuf).

### Restes connus (pas de ce lot)
- La bannière « N changements en attente d'envoi » et « Porte-monnaie en cours de lecture » s'insèrent AU-DESSUS d'Argent
  pendant le chargement (mesuré : +89 px) : #1926 (chargement-stable) les traite ; la vue d'Argent, elle, ne bouge pas.
- Annulées : Vinted seulement (Leboncoin et eBay ont leurs annulations ailleurs) — dit sur la ligne (« · Vinted »).

### Revue du coordinateur (10 déc., fin d'après-midi) : ce qui a changé
1. **Barres lisibles** : l'encre à 55 % (blanc cassé en sombre, gris en clair), le jour / mois en cours à l'encre pleine, haut
   arrondi, 3 px au moins pour un jour qui a vendu, ligne de base pâle, les jours à venir en petits points sur la ligne de base.
2. **Année** : la courbe sur la même échelle est remplacée par **une bande « Bénéfice par mois » sous le graphique, avec SA propre
   échelle** (deux graphiques, jamais deux échelles sur un tracé — règle dataviz) ; une perte descend sous la ligne zéro ; le
   meilleur mois est écrit au-dessus de sa barre ; touché, un mois dit vendu ET bénéfice.
3. **Ordinateur** : à gauche bénéfice et reçu (côte à côte dès 1280 px), le graphique (260 px), « Ce qui sort » ; à droite « Par
   site », « À venir », « Annulées ». Un seul site ⇒ « Ce qui sort » passe à droite. **1024** : bénéfice et reçu côte à côte, le
   graphique sur toute la largeur, puis « Par site » face à « Ce qui sort », à venir, annulées.
4. « 2 prix manquants » : une petite pilule calme avec chevron (zone de 44 px) ; « 139 € » : l'unité à l'encre, 40 px, sur la
   ligne de base.
5. Le total sous le titre (« Ventes finalisées en décembre » puis « 1 959 € · 21 ventes ») : jamais coupé, même à six chiffres.
6. « Tes seuils de l'année » (src/AlertesSeuils.jsx) au dessin v4 : en-tête de section, liste groupée, la source en ligne grise,
   « Compris » en touche texte (CSS seulement, v4-argent.css).
7. Le reçu qui tombe sur le même nombre que le vendu s'écrit « comme le vendu » (un nombre une fois) ; « Dépenses — · bénéfice avant
   tes dépenses » (la règle du 22 oct. dite sur la vue v4).
8. Bancs portés : `argent-vintex` (P/L/V/K de l'ancienne mise en page ⇒ jugés par argent-graphiques sur la vue v4),
   `argent-questions` (les quatre questions s'ouvrent dans la feuille « ⋯ »), `compta-finitions` (le graphique v4, « 0 € » pas jugé
   comme redit), `onglets-v3` V16 (un jour sans donnée n'a pas de barre à blanchir), `argent-par-site` (la pilule) ;
   `audit-argent-par-site` (« Par site » vient avec la vue, jamais au démarrage). `visuel-argent` : mêmes rouges que sur main
   (16 : toucher > 100 ms à 1512, etc.), pas aggravés.
9. Banc `argent-graphiques` : + 1024 sombre et clair, + le **mois plein** (ventes sur la plupart des jours, plusieurs sites) pour les
   captures principales ; le cas clairsemé reste capturé à part.
- WebKit : aucun navigateur WebKit dans ce conteneur (`/opt/pw-browsers` n'a que Chromium) — pas joué.

## CI au vert (10 déc. soir, reprise) — rien ne change à l'écran
1. `audit-has-non-sujet` (21 pour 18) : les trois `.n-v4a-haut:has(.n-v4a-b-site > [hidden])` (un seul site, 760-1279 px)
   deviennent `.n-v4a-haut[data-arg-un-site]`, drapeau posé par la vue (`VueArgentV4`) sur la MÊME règle que « Par site »
   caché (`parSite.length < 2`, `lignesParSite`). Sondé à 1024 px, un site : drapeau posé, « À venir » rangée 3 / colonne 2.
2. `audit-ouverture` : le graphique (`ArgentGraphe.jsx`) passe par `lazySur` (plus de `React.lazy` nu).
3. `audit-vocabulaire-article` S1 : « une paire au prix inconnu » ⇒ « un article » dans l'aide « Par site » (5 langues).
4. `facture-numero` [ordi-sombre] : à l'ordinateur Factures s'ouvre par le « ⋯ » des pilules (`data-arg-v4-plus`), comme
   au téléphone : le banc y passe (même garantie : Factures joignable, N° à lettres, virgule, 12,50 €).
5. `budget-vitesse` (aucun plafond relevé) — MESURÉ (build local de main a73e703 et de la branche, `fichiers.cjs`) : la
   mesure « appareil neuf » est BIMODALE (1 552 Ko quand le service worker réchauffe le morceau Comptabilité préchargé avant la
   page ; ~1 950-2 040 sinon). Dans le mode haut, `main` lui-même mesure Ventes 1 992 (plafond 1 991) et Messages 1 971
   (plafond 1 966) ; les 4 feuilles des dépendances du préchargement de Comptabilité (Comptabilite.css, stats.css,
   import-achats.css, relie.css : 8,3 Ko, identiques sur main) sont comptées ou non selon la même course. Le surpoids PROPRE
   du lot sur Ma journée, Messages et Ventes : App.js +0,6 Ko (champs par site du bénéfice, `beneficeParSite`) ; le reste
   d'Argent (vue, graphique, textes de « Par site ») n'est chargé qu'à l'ouverture d'Argent.
