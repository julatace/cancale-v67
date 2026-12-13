# 10 déc. 2026 — Chargement rapide (« tu cherches seulement les informations qu'on voit »)

Julien (10 déc. après-midi) : « ça doit être beaucoup plus rapide de chargement. Ne cherche pas forcément toutes les pages :
tu cherches seulement les informations qu'on voit, et au fur et à mesure ça doit charger. Beaucoup plus fluide, beaucoup plus
rapide. » Branche `claude/chargement-rapide-10dec`, empilée sur #1926 (`claude/chargement-stable-10dec`).

## Ce qui a été mesuré d'abord (base au volume, 390, banc `lectures-ouverture`)

À l'ouverture de Ventes, **93 lectures** partaient avant que l'écran soit montré (appareil neuf), 109 à la 2ᵉ ouverture —
presque toutes d'un bloc, ~4 s après le lancement, juste après la liste des comptes. Parmi elles, celles que seul un AUTRE
écran montre : le passage « À faire » de la cloche (sa pastille, ses lectures de commandes par compte, eBay programmées…),
la veille des chiffres et les contrôles de nuit (carte d'Aujourd'hui, Fiabilité), les relances (Ventes), le journal de ce
que l'extension a capté (la feuille « Depuis ta dernière visite »), les têtes d'Aujourd'hui (colis Mondial Relay, suivis,
bordereaux reçus par e-mail) parties avec les commandes.

## La règle : `src/lecturesEcran.js`

- `LECTURES_ECRAN` : chaque **lot** de lectures et les écrans (onglets) qui le **montrent dès leur ouverture**.
- `apresEcran(lot)` : ouvert sur un écran qui le montre ⇒ tout de suite. Ailleurs ⇒ attend que l'écran ouvert soit **montré**
  (`AttenteEcran` conclu : `noterEcranPret`), puis un repos du navigateur (`requestIdleCallback`, 1,5 s au plus) ; passer sur
  un écran qui le montre le libère aussitôt ; **au plus 8 s** (`PLAFOND_MS`) quoi qu'il arrive. Avant que la coque dise son
  onglet (le préchargement part avant elle), un lot attend.
- La **porte sur `fetch`** (`installerPorteEcran`, posée la dernière) : les lignes qu'un seul écran montre, lues par des
  appelants dispersés, se déclarent dans `RETENUES` (lot + motif de l'`id`). Une lecture GET d'une de ces lignes (un seul
  filtre `id`, `eq.` ou `like.`) attend `apresEcran(lot)`, puis part **telle quelle** (même adresse, mêmes en-têtes, même
  réponse ; un échec reste un échec). Écriture, route, autre table, `in.(…)`, `or=` : jamais retenus.

Lots posés :

| lot | quoi | montré par |
|---|---|---|
| `cloche` | le passage « À faire » (src/App.jsx) et sa pastille (`push_journal`, `push_journal_lu`) | Aujourd'hui |
| `tetesJournee` | colis Mondial Relay, suivis, bordereaux reçus par e-mail, bordereaux captés (préchargement) | Aujourd'hui, Ventes, Achats, Bordereaux |
| `veille` | `vrm_veille_chiffres`, `vrm_controle_nuit`, `vrm_controle_installation` | Aujourd'hui, Réglages |
| `relances` | `vrm_relances_*` | Ventes |
| `arrivee` | `capte_journal_*` (la feuille « Depuis ta dernière visite ») | Aujourd'hui (sa carte) |

Ce qui n'est **pas** retenu, exprès : tout ce qui décide d'un numéro (dressings, commandes, `main`, numéros, brouillons,
coffre — leur ordre d'arrivée compte, §5) ; les présences et appareils de l'extension (`peutAgir` en décide l'état des boutons :
un bouton qui changerait après « montré » bougerait) ; tout ce qu'une carte du haut de l'écran pourrait montrer.

## Rien ne bouge (vidéo de Julien, 10 déc. 15:28 — priorité donnée par la coordination)

Mouvements relevés image par image (10 i/s, 77 images) : Aujourd'hui, deux cartes « Retirée partout » insérées EN TÊTE après
l'écran (tout descend de ~147 px) ; Argent, la ligne « Vu à 13:22 » de la copie retirée (tout remonte de ~10 px) et une copie
d'Argent prise par la version d'avant (« ≥ 102 € ») ; Achats, le titre remonte d'environ 10 px de la copie à l'écran vrai, puis la case
saute seule de « En route » à « À retirer » (#1927) ; Ventes, la copie (5 rangées, prix « — ») est remplacée par 2 rangées.

- **« Retirée partout »** (src/ecrans/Comptabilite.jsx `CarteRetraits`, src/retrait/FeuilleRetrait.jsx `rangee`) : la place est décidée à
  la 1re image d'après la liste rangée sur l'appareil — UNE rangée de 72 px, les ventes défilent de côté ; vide le temps du
  morceau et des lectures ; plus rien à faire ⇒ « Retraits à jour » à la même place ; une liste arrivée après l'image flotte au-dessus
  de la barre d'onglets (`data-rpg-place="flottante"`, src/natif/v3.css).
- **Une copie d'un autre build n'est plus montrée** (src/copieEcran.js `copieMontrable`) — même règle que la copie peinte avant l'app.
- **Banc `scripts/bancs/reperes-fixes.cjs`** : à chaque image, la position de chaque repère (élément qui porte son propre texte,
  reconnu par ce texte sans chiffres) ; R1 aucun repère ne bouge de plus d'1 px sans geste ; R2 la case pleine ne change pas seule.
  Ajouté au job CI « Bancs sous WebKit ». Ici (Chromium, CPU ×2, machine chargée) : avant 1 défaut (journee:retraits, −156 px à
  9,5 s), après 0 sur 10 chargements.

### Suite : la forme d'attente v4 au pixel (Aujourd'hui, Argent)

- `src/Squelette.jsx` (`V4`) et `index.html` (`.bs-v4`, même table) : chaque os est posé à la place MESURÉE du bloc de l'écran vrai
  (`scripts/bancs/_sonde-blocs.cjs`, 390 sombre ; y relatifs au haut du corps, 70 px). Il couvre les pilules, le libellé, le grand
  chiffre, la ligne dessous, les barres, la répartition, le premier repli (Argent), et le graphe, le bouton plein, les deux cases et
  les photos (Aujourd'hui). Une liste « Retirée partout » rangée ⇒ sa rangée est réservée et tout le reste descend de 84 px, dans
  l'app comme avant elle (`data-vrm-boot-retraits`, public/demarrage-theme.js). L'ordinateur garde l'ancienne forme.
- `reperes-fixes` R3 : chaque os vu doit tenir DANS le bloc vrai du même nom et du même rang (même bord gauche, ±2 px). Pour
  Aujourd'hui et Argent, un squelette montré sans os est rouge.
  Build d'avant : 2 rouges (« aucun os »). Après : vert (journee, journee:retraits, compta ; neuf et retour ; `BANC_LENT=600`).
- Rouges présents AVANT comme APRÈS (pas causés ici) : Annonces (R1 : les rangées remontent de 3 px vers 7 à 9 s ; R2 :
  « En ligne » devient choisi tard) ; Achats (« En route » → « À retirer », #1927).
- « données du 23 nov. » (Ventes, son téléphone) : c'est `vrm_fraicheur`. Le serveur a un incident `casse:vinted:ventes` ouvert
  depuis le 23 nov. Lu en base (lecture seule) : 4 de ses comptes n'ont plus de ventes relues depuis le 23 nov.
  (`harvest_*_orders_sold` capturé le 23 nov.) ; 2 l'ont été le 8 et le 10 déc. La date est donc VRAIE. Elle mérite une ligne
  en tête avec le geste (« ouvrir Vinted sur ces comptes »), pas une note grise en bas. Pas fait ici.

### Suite 2 (soir) : Ventes, Achats, Annonces ; WebKit en CI ; chiffres de la CI

- **Formes v4 au pixel** de Ventes et d'Achats (les QUATRE cases 2 × 2 de #1927 `claude/achats-trois-etats`), d'Annonces (puces des
  sites, puis rangée des états). Même table dans l'app (`src/Squelette.jsx`) et avant l'app (`index.html` `.bs-v4-*`,
  `data-vrm-boot-tab`). Les rangées de pilules sont un seul os : la largeur de chaque pilule dépend de la police, et WebKit la
  mesure plus large.
- **Annonces** : la vraie rangée des états dès la 1re image, choix posé. Le nombre de la pilule choisie a une place réservée de 3,4 ch :
  plus de « En ligne » choisi tard, plus de pilules poussées. La tête d'attente du compte fait 46 px (au lieu de 44).
- **Ventes** : une ligne d'état EN TÊTE, à hauteur réservée (44 + 12), sous le bouton plein (`LigneEtatVentes`). Elle dit d'abord
  « Ventes pas relues depuis le 23 nov. » (avec le nombre de comptes s'il y en a plusieurs) et le geste « Ouvrir mes ventes sur
  Vinted », sinon « N ventes à confirmer ». La note grise sous la liste est retirée. Textes en 5 langues (`vn.perime*`).
- **CI Audits 1/3** : `audit-ebay-retrait-auto` exigeait `nuageAuDepart` avant le premier `await` du passage de la cloche. L'attente
  est maintenant après (prudent : un nuage arrivé pendant l'attente ne compte pas pour ce passage).
- **`reperes-fixes` sous WebKit (CI, run de 2a4e5e14bb)** : 12 défauts sur 18 chargements. Ce qu'il a montré, et ce qui a été fait :
  - les rangées de pilules d'Argent étaient plus larges sous WebKit → un seul os ;
  - un « Voir » d'Annonces qui part décalait les rangs → les rangs sont recalés quand le nombre d'un texte change ;
  - eBay jugé avec les os d'Aujourd'hui (le lien passe par Aujourd'hui) → un os n'est jugé que pour SON onglet ;
  - les refus de la garde réseau, écrits par WebKit comme erreurs de page → ignorés ;
  - Stock : « Menu » descend puis remonte de 4 px → pas corrigé.
  - **Le décalage d'environ 10 px copie → écran ne s'est PAS montré sous WebKit** (journee, achats, compta retour : aucun R1).
- **Chromium, avec #1927 fusionnée localement (jamais poussée), `BANC_LENT=600`, CPU ×2** :
  - verts : Ventes, Achats, Aujourd'hui (avec et sans « Retirée partout »), Argent, Messages ;
  - Annonces : il reste les rangées qui remontent de 3 px vers 5 à 10 s. La cause n'est pas trouvée : la géométrie des blocs est
    la même avant et après d'après la sonde ;
  - Stock : « Menu » bouge de 10 px vers 4 s, et le filtre « Tout » devient choisi tard (R2). Pas fait.
- **Chiffres CI « Vitesse d'ouverture » (Ventes, scénario 11 ; une passe par branche, pas une médiane)** :

  | branche | froid prêt | chaud prêt | chaud (2ᵉ) prêt | lectures froid / chaud |
  |---|---|---|---|---|
  | chargement-rapide (2a4e5e14bb) | 15 692 | 6 327 | 6 139 | 83 / 74 |
  | chargement-stable (3aa302cba8) | 14 878 | 5 361 | 5 466 | 92 / 76 |
  | argent-benefice (9bbdaaf8c0) | 14 045 | 4 809 | 4 245 | 92 / 74 |
  | extension-magnifique (4ba817eef4) | 15 093 | 6 618 | 5 017 | 92 / 74 |

  Moins de lectures à froid (83 contre 92). Le temps n'est pas meilleur : il est dans le bruit, voire un peu plus lent, d'une passe
  à l'autre. Report de la cloche et des lots, sur Ventes : **aucun gain de temps prouvé**.
- **Mesure de la feuille de style et du JS** (`scripts/bancs/_couverture-css.cjs`, 390, couverture CDP, première image + 9 s) :
  `App-*.css` = 2 860 Ko, dont 17 % utilisés à l'ouverture d'Aujourd'hui, 21 % pour Ventes, Argent, Annonces et Achats ; JS chargé
  6,1 à 6,7 Mo (non compressé), dont 34 à 37 % exécutés. Le découpage (feuille critique : coque + onglet ouvert ; le reste avec
  son écran) n'est **pas fait** : App importe ~220 feuilles pour garder l'ordre de la cascade, et ce découpage demande
  `styles-identiques` écran par écran.

### Suite 3 : la feuille du démarrage, attribuée fichier par fichier (mesure ; découpe pas faite)

Outils : `VRM_CARTES=1 vite build` pose sur chaque règle le fichier source qui l'a écrite (`--vrm-src`, vite.config.js ; jamais
en production), puis `scripts/bancs/_css-par-fichier.cjs` (390, sombre, Aujourd'hui · Ventes · Achats · Annonces · Argent, 9 s)
dit, pour chaque fichier, quelle part de ses règles sert (son sélecteur trouve un élément) sur au moins un onglet.

- `App.css` : 4 277 Ko de règles (texte CSSOM), dont **456 Ko** servent sur au moins un onglet (11 %).
- Des feuilles de morceaux préchargés arrivent aussi au démarrage sans servir : `stats.css` (47 Ko, 0 utile), `RetraitsPoints.css`
  (64 Ko, 0), `FichePaire.css` (37 Ko, 0), `FilsTous.css` (26 Ko, 0), `RetoursLitiges.css` (23 Ko, 0).

Les 25 fichiers d'`App.css` qui pèsent le plus de règles inutiles au premier écran (Ko de texte CSSOM) :

| fichier | total | inutile au 1er écran |
|---|---|---|
| `src/design/fusion.css` | 291 | 265 |
| `src/styles-mineral.css` | 130 | 124 |
| `src/styles-premium.css` | 116 | 109 |
| `src/design/studio-paires.css` | 121 | 108 |
| `src/plateformes/plateformes.css` | 73 | 72 |
| `src/design/verre-journee.css` | 72 | 71 |
| `src/design/verre-ecrans.css` | 84 | 70 |
| `src/natif/natif.css` | 87 | 64 |
| `src/styles-refonte-ms.css` | 62 | 62 |
| `src/styles-design-2026.css` | 72 | 62 |
| `src/design/ventes-verre.css` | 62 | 60 |
| `src/natif/v3.css` | 92 | 59 |
| `src/styles-mobile-studio.css` | 63 | 57 |
| `src/design/studio-reste.css` | 74 | 56 |
| `src/styles-captures.css` | 54 | 54 |
| `src/styles-systeme.css` | 69 | 51 |
| `src/natif/styles-choix-jetons.css` | 50 | 50 |
| `src/designV2/argent-v2.css` | 63 | 46 |
| `src/styles-gestion.css` | 49 | 46 |
| `src/design/outils-stats.css` | 45 | 45 |
| `src/styles-achats-photos.css` | 48 | 44 |
| `src/design/studio-journee.css` | 44 | 43 |
| `src/styles-colis-colonnes.css` | 44 | 43 |
| `src/messages/messages-parfaits.css` | 44 | 43 |
| `src/designV2/design-v2.css` | 47 | 41 |

**Pourquoi la découpe n'est pas faite ici :**
- **`@layer` n'est pas sûr dans ce code.** Il y a des milliers de `!important`, et une déclaration `!important` dans une couche
  ANTÉRIEURE l'emporte sur celle d'une couche postérieure : l'ordre s'inverserait pour tout ce qui est marqué `!important`. De
  plus, ce qui resterait hors couche (le `<style>` d'index.html) passerait devant tout.
- **Les feuilles sont entrelacées.** Les fichiers des anciens designs (fusion, mineral, premium, studio, verre…) partagent 70 à 95 %
  de leurs classes avec d'autres fichiers (calcul : `scratchpad/rapide/isoles.py`). Charger l'un d'eux plus tard le ferait passer
  devant ceux qu'il suivait. Seuls quelques fichiers sont presque isolés (`outils-stats`, `ui/listes-recherche`,
  `styles-achats-outils`, `facture-pro` : environ 150 Ko de texte, 4 à 23 classes partagées) — loin des 600 Ko visés.
- **La voie qui garde la cascade EXACTE :** découper `App.css` au build, par fichier source, en morceaux CONTIGUS : morceaux du
  démarrage et morceaux différés, dans l'ordre d'origine. Chaque morceau différé est inséré au chargement À SA PLACE dans le
  document (`<link>` posé avant le morceau qui le suivait), et non à la fin. L'ordre des feuilles est l'ordre du document : la
  cascade finale est identique. Les morceaux différés partent au repos après l'écran montré, ou avant l'ouverture d'un écran
  qui les demande (`AttenteEcran` attend leur chargement). Preuve : `styles-identiques` sur tous les écrans, Paramètres compris.
  Il faut un greffon Vite (`generateBundle` : couper `App-*.css` aux frontières des fichiers, grâce à un marqueur par fichier
  qui survive à la minification) et un petit chargeur dans `index.html`. Pas commencé.
- JS : 6,1 à 6,7 Mo chargés (non compressés), 34 à 37 % exécutés. Les langues sont déjà à la demande (src/i18n/index.js). Le
  reste est le morceau `App` (App.jsx, 37 000 lignes) et `Comptabilite` (34 000 lignes) : pas de bibliothèque lourde isolable vue au
  démarrage.
- Statique : `/assets/*` est servi `public, max-age=31536000, immutable` (vercel.json) ; Vercel compresse en brotli.

### Suite 4 (10 déc. nuit) : CSS mort retiré, feuilles différées

**Chiffres.** `App-*.css` : 2 931,24 Ko (gzip 413,46) → **2 591,49 Ko (gzip 370,20)**, −11,6 % ; sources CSS 3 707 → 3 358 Ko ;
`index-*.css` inchangé (33,55 Ko). 122 fichiers retouchés, un commit chacun (« CSS mort : … ») ; aucun fichier vidé, donc aucun import retiré.

**Méthode.**
- `scripts/_css-selecteurs.cjs` découpe chaque règle des sources et « élargit » son sélecteur pour qu'il réponde dès que le
  composant est rendu, quel que soit son état (pseudo-classes, `:not`, `:has`, combinateurs `+ ~ >`, attributs retirés ; une classe
  par composé ; classes posées par `classList`/`className`/`setAttribute`/`dataset` jamais exigées ; préfixes construits ⇒
  `[class*="x-"]` ; sélecteur illisible ⇒ `*`, gardé).
- `scripts/bancs/_css-collecte.cjs` (préchargé par `-r` sur n'importe quel banc) injecte les sélecteurs pas encore vus et les teste
  après chaque mutation du DOM ; union dans un JSON.
- `scripts/bancs/balayage-css.cjs` : chaque racine `?tab=`, défilement, toucher de chaque élément touchable, feuilles et sous-pages
  en profondeur ; vues 390/1024/1512, sombre et clair ; modes `api-muette`, `api-en-panne`, `sans-abonnement`, `sans-session`,
  `injoignable`, `hors-ligne`. Plus les robots existants (popups-propre, abonnement-propre, connexion-claire, stock-v4,
  ebay-visuel, achats-vitrine, stats-vitrine…) et une passe `styles-identiques UNE_FOIS=1` sous le collecteur.
- Union vue : 4 250 sélecteurs élargis sur 12 406.
- `scripts/css-morte.cjs --ecrire` retire. **Politique sûre (après deux versions trop agressives, voir leçons)** :
  design en service et fichiers de fonction : une règle ne part que si elle est morte au balayage ET « morte au texte » (une
  classe exigée n'apparaît dans aucun jeton du code) ; liste explicite des fichiers de designs abandonnés (`ANCIENNES` :
  styles-mineral, -premium, -design-2026, -captures, -visuel(-2), -vitrine, -finition, -systeme, -listes…, design/fusion,
  jetons, studio-*, verre-*) : morte au balayage suffit, SAUF si elle exige une classe écrite dans le code mais jamais vue
  (`composantJamaisVu` — composant vivant que le balayage n'a pas rendu). Les blocs `@layer` ne sont jamais retirés (la 1re
  apparition fixe l'ordre des couches) ; une liste de sélecteurs n'est raccourcie que sans préfixe moteur.

**Leçons.**
- 1re version (retrait dynamique partout) : 1 998 Ko, mais `styles-identiques` rouge — `.vrm-colis-resume` 4 → 10 px de marge
  (une règle de `styles-listes.css` vue seulement dans l'état « abonnement pas su ») ⇒ modes `api-muette`/`api-en-panne` ajoutés.
- 2e version (anciens designs seulement) : 2 056 Ko, mais retirait tout `studio-achats-relier.css` (`vrm-aar-*`, la carte
  `AchatsARelier` de Comptabilite.jsx, vivante, qui n'apparaît qu'avec des données précises) ⇒ garde `composantJamaisVu`.
- Reste jamais vu mais GARDÉ par prudence : ~1 311 Ko de sources (familles vrm-ann, vrm-fu, vrm-ledger, vrm-colis, vrm-fiche,
  vrm-chat, vrm-fp, vrm-msg…). Pour aller plus loin : un rendu ciblé de chaque composant (données qui l'allument), puis relancer
  `css-morte --rapport`.
- 3e erreur, vue par la CI (`audit-cout-vente` E5) : une classe d'ÉTAT construite (`is-${x.cle}` de CascadeVente.jsx) n'est pas
  un jeton du code, donc « morte au texte » ⇒ `.vrm-cv-seg.is-benefice` (et is-frais, is-emballage, is-versement d'ArgentARevenir…)
  retirées à tort. Corrigé : une classe d'état (`ETAT` de `_css-selecteurs.cjs`) ne décide plus ; les 122 fichiers refaits depuis
  leur version de main avec le même balayage ⇒ 30 règles rendues. App.css final **2 593,85 Ko (gzip 370,66)**.

**Feuilles différées (tranche 2).** `src/chargementSur.js` : un préchargement d'onglet au repos (`prechargerSansStyle`) télécharge
le morceau et sa feuille sans l'appliquer (`media="not all"` + `data-vrm-differee`) ; la feuille s'active au 1er rendu d'un composant
`lazySur`, au 1er geste, ou à `vrm:aller`/`popstate` (`activerFeuillesDifferees`). `copieEcran` ignore les feuilles différées.
Banc `feuilles-differees` : F1 (4 feuilles téléchargées et inactives au démarrage : AchatsTableau, AnnoncesEgalite, RetraitsPoints,
FilsTous), F2 (45 feuilles actives après Messages puis Achats) ; rouge sur le code d'avant (F1) et sous `MUTATION=activation` (F2).
Pas fait : `stats.css` reste chargée au démarrage (dépendance statique du morceau `Comptabilite`, `ArgentARevenir`) ;
FichePaire se charge après le 1er geste (inchangé).
Correction (CI rouge, `tout-va-bien-sondes`) : le filet s'appliquait à l'APPUI (`pointerdown`) ; une feuille posée entre l'appui et
le relâcher déplaçait la cible, et « Pourquoi ? » ne s'ouvrait plus (1 à 2 rouges sur 4 vues avec, 0 sans — mesuré sur deux builds).
Il s'applique au RELÂCHER (`pointerup`) : la cible du clic est déjà fixée ; deux passes vertes (128).

**Pas fait** : la découpe contiguë de la feuille (greffon Vite + chargeur), le cran de `budget-vitesse` (la mesure locale du `js`
varie de 1 513 à 1 973 Ko pour un même build sur la machine chargée : aucun gain prouvé à reporter, plafonds laissés tels quels),
Stock « Menu » qui glisse de 4–10 px / « Tout » sélectionné tard, Annonces −3 px vers 5–10 s.

## Preuves

| contrôle | avant (chargement-stable) | après |
|---|---|---|
| `lectures-ouverture` (7 écrans × neuf/2ᵉ) | 52 défauts | vert ; `MUTATION=tout` : 45 défauts |
| `audit-lectures-ecran --prouve` | — | vert ; 7/7 mutations rouges |
| `reperes-fixes` (Chromium) | 1 défaut | 0 |
| `budget-vitesse` | — | 112 contrôles, 0 rouge, aucun plafond relevé (une passe intermédiaire rouge : `vrm_room` lu deux fois sur Stock, corrigé par `vrmFond`) |
| `chargement-stable` | — | 2 rouges : `ventes · retour · S1` (y385→0, intermittent, déjà sur main d'après 2026-12-10-chargement-stable.md) et `plat_ebay · retour · S1 0,0014` (non instruit) |
| Suite 4 · `styles-identiques` (12 écrans × 390/1024/1512 × sombre/clair, propriétés calculées + pixels A/B moins bruit A/A) | — | 69 identiques, 3 rouges, 199 633 éléments comparés ; pixels A/B : 0 partout ; propriétés : rouges seulement sur du texte qui dépend de l'heure (Achats 390 : « il y a 4 min » ⇒ « 5 min », même largeur 138,281 ⇒ 138,734 px mesurée sous les DEUX feuilles ; Achats 1024 : `vrm-rpf-delai-plein`, largeur en style en ligne `d.pct` calculée sur l'heure) ; A/A (avant contre avant) vert ; `MUTATION=1` : 341 propriétés rouges |
| Suite 4 · `feuilles-differees` | F1 rouge | 3 OK ; `MUTATION=activation` : F2 rouge |
| Suite 4 · CI « Vitesse d'ouverture » (une passe chacune, inclut aussi ce que main a apporté) | f9b676c1cb : froid 14 885 ms (1er rendu 2 352), chaud 5 412 / 4 944, calcul 3 333 ms | d053ec462c : froid 14 318 ms (1er rendu 2 328), chaud 3 924 / 3 535, calcul 3 143 ms — toujours au-dessus des 3 000 ms visés |
| `audit-lectures-partagees`, `audit-lecture-bornee`, `audit-tdz`, `audit-variables`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-attente-copie`, `audit-chargement-sans-vide`, `audit-retirer-partout(-auto)`, `copie-ecran.test` | — | verts |

Lectures parties AVANT que l'écran soit montré (base de volume, 390, CPU ×1, une passe, machine à une charge de 20 à 30) :

| écran | avant (neuf / 2ᵉ) | après (neuf / 2ᵉ) |
|---|---|---|
| Aujourd'hui | 95 / 118 | 81 / 117 |
| Ventes | 90 / 101 | 62 / 96 |
| Annonces | 72 / 101 | 61 / 96 |
| Achats | 93 / 110 | 84 / 102 |
| Stock | 93 / 100 | 91 / 98 |
| Messages | 73 / 89 | 66 / 56 |
| Argent | 53 / 71 | 50 / 56 |

Les TEMPS (`iphone-rapide`, 390 @3, CPU ×4, 4G) n'ont pas pu être mesurés proprement : la machine partagée était à une charge
de 20 à 33 (écran utile à chaud mesuré entre 26 et 41 s, avant comme après). Deux passes seulement, aucune médiane valable : rien n'est
annoncé. À refaire sur une machine calme (`scratchpad/rapide/mesure2.sh`, ou le job CI « Vitesse d'ouverture »).

## Ce qui reste

- La forme v4 au pixel est faite pour Aujourd'hui et Argent. Reste : Ventes, Achats (4 cases avec #1927), Annonces, Messages,
  Stock, eBay. Méthode : `_sonde-blocs.cjs`, puis une table dans `V4`, puis la classe de repère dans `reperes-fixes` (`VRAI`).
- Ventes : les blocs sous la liste (« 1 vente à confirmer », « données du… ») dépendent de la longueur de la liste. Les monter
  au-dessus, sur une ligne réservée.
- Le décalage d'environ 10 px copie → écran vrai vu sur l'iPhone (Achats, Argent) ne se reproduit pas sous Chromium : à juger sous WebKit (CI).
- Achats : le saut de case — #1927.
- Les objectifs de temps (< 2 s avec la copie, < 3,5 s à froid, aucune tâche > 200 ms) ne sont PAS tenus. Ce qui les retient est
  structurel : 2 Mo de JS au démarrage, une feuille de style de 2,8 Mo, le rendu de `Comptabilite` (34 000 lignes).
- Autres lots à retenir candidats (pas faits, par prudence) : les présences et appareils de l'extension (l'état des boutons en
  dépend), les e-mails d'achats lus sur Ventes (`fetchRetoursAchat`), `ext_appareil_*`.
