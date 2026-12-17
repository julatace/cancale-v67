# Audit de performance — 17 déc. 2026

Plainte de Julien : « ça prend du temps au chargement et ça bouge encore ».
Audit **en lecture seule** : aucune ligne de code changée, aucun budget relevé. Seuls ce rapport et 5 bandes
d'images (base INVENTÉE `_base-volume` des bancs, pseudos « acheteur0 », « vendeur_1 ») sont commités.

Hors champ, parce que traité ailleurs : la copie d'écran gardée après une mise en ligne (branche
`claude/ouverture-instantanee-17dec`, lue : elle accepte la copie de la version d'avant si rien de sa mise
en page n'a changé de nom). Les constats ci-dessous ne la recoupent pas. Le constat 8 la touche : il est
signalé comme « à voir avec cette branche ».

## Comment c'est mesuré

| quoi | outil | profil |
|---|---|---|
| poids par morceau | `dist/` de `main` (`d167ea24`), gzip -9 ; cartes de sources faites par un second build (`VRM_SANS_NOMS=1 vite build --sourcemap hidden`, hors dépôt) | — |
| lectures, octets, doublons | `node scripts/bancs/budget-vitesse.cjs` (vert, exit 0) + relevé adresse par adresse avec `V.ouvrir` de `scripts/bancs/vitesse.cjs` | 390 px, réseau de la base simulé (150 ms, 2 Mo/s) |
| sauts image par image, tâches longues, marqueurs (`.vrm-main`, briques, copie) | sonde jetable sur `V.ouvrir` (`opts.initScript` : `PerformanceObserver` `layout-shift` avec ses `sources`, `longtask`) + film d'une capture toutes les ~200 ms | 390 px tactile, **processeur ×4**, `VITESSE_RESEAU=4g` (4G lente : 150 ms, 1,6 Mbit/s) |
| profil processeur | CDP `Profiler`, positions ramenées aux sources par les cartes | Achats, 2ᵉ ouverture, ×4 |
| styles et mise en page | trace Chrome `devtools.timeline` (somme des `UpdateLayoutTree`, `Layout`, `FunctionCall`…) | ×4 |
| code utile | `page.coverage` JS + CSS | Ma journée et Achats, ×1 |

« Neuf » = appareil neuf, rien en cache. « 2ᵉ » = la même page rechargée : morceaux en cache, copies
d'écran rangées. **La 2ᵉ ouverture est le cas de tous les jours de Julien** (PWA déjà chargée).

### Les chiffres de base (4G lente, processeur ×4, 390 px)

| écran | utile neuf | utile 2ᵉ | lectures neuf / 2ᵉ | CLS neuf | tâches longues 2ᵉ (total · max) |
|---|---|---|---|---|---|
| Ma journée | 15,7 s | 3,7 s | 142 / 137 | **0,097** | 4,5 s · 621 ms |
| Ventes | 13,3 s | 3,4 s | 127 / 124 | 0 | 6,7 s · 968 ms |
| Annonces | 16,9 s | 2,5 s | 131 / 125 | 0 | 4,4 s · 512 ms |
| Achats | 14,5 s | 3,4 s | 146 / 142 | **0,075** | **10,5 s · 2 242 ms** |
| Stock | 13,5 s | 3,5 s | 84 / 80 | 0 | 1,7 s · 667 ms |
| Messages | 15,1 s | 4,0 s | 129 / 124 | **0,094–0,108** | 3,9 s · 783 ms |
| Argent | 13,3 s | 3,3 s | 95 / 91 | **0,079** | 3,0 s · 934 ms |
| E-mails | 12,5 s | 3,7 s | 82 / 79 | 0 | 2,0 s · 926 ms |

Le CLS de la 2ᵉ ouverture mesure 0 partout. **C'est trompeur** : ce qui bouge à la 2ᵉ ouverture, c'est un
écran entier remplacé par un autre (squelette, puis copie, puis l'écran vrai). Un remplacement n'est pas un
« layout shift » pour le navigateur (constat 2).

---

## Les constats, du plus grave au moins grave

### 1. S1 · Le démarrage télécharge 1,57 Mo compressés, dont les deux tiers ne servent pas — **confirmé**

- **Où** : `index.html:5` (`data-js` / `data-css` posés par `vite.config.js`, `prechargerApp`) ; `src/App.jsx` (≈ 22 000 lignes).
- **Mesure** (`dist/`, gzip -9) : le chemin critique fait **6,43 Mo bruts / 1,57 Mo compressés**. Dedans :
  `App-*.js` fait **3,20 Mo / 1 036 Ko**, et `App-*.css` **2,73 Mo / 384 Ko**.
  Couverture à l'ouverture de Ma journée : **34,8 % du JS d'App exécuté**, **24,5 % des règles d'App.css appliquées**.
  Même chose pour Achats (34,5 % et 25,2 %).
- **Effet** (4G lente, neuf) : App.css arrive à 5,3 s et App.js à **8,6 s**. Suit une tâche longue de 1,1 à 1,8 s
  (compilation et premier rendu), puis `.vrm-main` se peint à **10,2–11,5 s** sur tous les écrans.
- **Ce qu'il y a dans App.js** (carte de sources, tailles minifiées, approchées) :
  - `src/App.jsx` : 1,09 Mo (35 %) ;
  - copies des règles serveur `api/_lib/*` : 208 Ko ;
  - `src/ebay/*` : 203 Ko (une partie mal attribuée par les transformations `map: null`) ;
  - `src/natif/*` : 104 Ko ;
  - plus 540 autres modules.
- **Reproduire** : `npm run build`, puis `gzip -9c dist/assets/App-*.js | wc -c` ; la couverture se mesure par `page.coverage` sur `V.ouvrir(…, 'journee')`.
- **Correction** :
  1. Sortir d'App ce qu'aucun premier écran ne rend : les copies `api/_lib/*` (seuls des calculs les lisent, en
     import dynamique), `src/ebay/*`, l'agent, le studio, l'import CSV (`importAchatsCsv`, 18 Ko). Ce sont des
     `import()` derrière leurs écrans, au même titre que `scripts/_sections-differees.cjs` pour Comptabilite.
  2. Découper `App.css` par écran, comme les morceaux. 75 % des règles ne s'appliquent pas à l'ouverture.
     Aujourd'hui, chaque recalcul de styles les parcourt toutes (constat 4).
- **Gain attendu** : −35 à −45 % sur le JS critique, soit environ −400 Ko compressés, et −250 Ko de CSS. En 4G lente,
  cela fait **−2,5 à −3,5 s** avant le premier écran sur appareil neuf, et −300 à −600 ms de compilation à chaque ouverture.

### 2. S1 · Trois squelettes puis un écran d'une autre forme : tout l'écran se redessine — **confirmé (film)**

![Ma journée, 2ᵉ ouverture](captures-performance/journee-2e-ouverture.png)
![Les trois squelettes, contraste poussé](captures-performance/journee-2e-squelettes.png)

- **Où** :
  - le squelette d'`index.html`, `.vrm-boot-sq` (`index.html:586-604`) ;
  - puis le squelette de l'app (`AttenteEcran`, briques `vrm-sq-*`), qui dessine d'autres blocs ;
  - puis la coque avec le grand titre ;
  - puis le contenu, ou la copie.
- **Mesure** (Ma journée, 2ᵉ ouverture) :
  - 0 s : squelette d'index ;
  - 1,1 s : un autre squelette (barre de titre, gros bloc à y = 235–350, pilule à 378–432, deux tuiles à 466–562, quatre à 626–706) ;
  - 1,7 s : la coque ;
  - 3,2 s : le contenu, qui n'a **aucun bloc à la place d'une brique**. La pilule « À vérifier » est à y = 66, la carte colis à 210–283, le héros à 330–460, les trois chiffres à 517–650.
  - Argent est pareil ([bande](captures-performance/argent-neuf-saut.png)) : une rangée de six briques à y = 230 devient des onglets à y = 75. Messages aussi : le squelette d'1,3 s n'a pas le second titre « Messages » qui arrive ensuite.
  - Le CLS reste à 0, parce que ce sont des remplacements. C'est pourtant ce que Julien voit bouger.
- **Reproduire** : la sonde avec le film (`pendant` de `V.ouvrir`, captures toutes les ~200 ms), sur `journee`, `compta`, `messages`.
- **Correction** :
  1. **Un seul squelette par écran**, tracé depuis l'écran vrai. Le `cadre` que `copieEcran.js` range déjà
     (index synchrone `vrm_copie_index`) donne les hauteurs des blocs du dernier rendu. Peindre les briques
     à ces hauteurs dès `index.html` (`.vrm-boot-sq`), puis garder les mêmes boîtes dans l'app.
  2. À défaut, que le squelette d'`index.html` et celui de l'app soient le même dessin, généré depuis une source unique.
  3. Ajouter au banc `rien-ne-bouge` un jugement « brique → bloc » : position du premier bloc réel contre position de la brique qu'il remplace.
- **Gain attendu** : deux redessins plein écran de moins par ouverture, sur tous les onglets. C'est le premier levier de « ça bouge ».

### 3. S1 · Des blocs insérés ou retirés au-dessus du contenu, tard — **confirmé**

![Ma journée, neuf : la carte « 67 colis à vérifier » arrive à 16 s](captures-performance/journee-neuf-sauts.png)
![Messages : bandeau « Favoris en cours de lecture », titre en double](captures-performance/messages-ouvertures.png)

Les sauts mesurés (layout-shift avec leurs `sources`, 4G lente ×4, neuf) :

| écran | quand | ce qui bouge | CLS |
|---|---|---|---|
| Ma journée | 15,2 s | la tuile « Prix à baisser » disparaît, « Messages » et « À retirer » passent de 110 à 48 px de haut | 0,014 |
| Ma journée | 16,9 s | la carte « 67 colis à vérifier » (`src/ecrans/Comptabilite.jsx` ≈ 24762) s'insère **au-dessus** du héros : `sj-affiche` passe de y = 208 à 296 (**+88 px**), le bento de 430 à 518 | **0,069** |
| Messages | 15,0 s | le bandeau `.vrm-etat-lecture` « Favoris en cours de lecture » (`src/EtatLecture.jsx:170`, 79 px) disparaît | **0,094** |
| Messages | 13,2 s | un second titre « Messages » s'insère sous celui de la coque et pousse la liste de ~45 px (remplacement, non compté) | — |
| Argent | 13,9 s | `section#compta-detail` (`src/ecrans/Compta.jsx:5562`) descend de **120 px** quand les cartes au-dessus (`vg-a-duo`, `src/ecrans/Compta.jsx:4171`, et URSSAF) prennent leur taille | **0,079** |
| Achats | 18,8 s | tout `[data-achats-morceau]` descend de 10 px, une carte d'achat disparaît | **0,067** |
| Achats | 15,9 s | « Filtres » et « Trier » changent de rangée (`src/natif/FiltrePlateformes.jsx:266-275` passe en `serre` après une mesure) | 0,009 |

Messages dépasse 0,1, le seuil « mauvais » de Google, sur un des deux passages (0,108).

- **Pourquoi `rien-ne-bouge` ne le voit pas** : il TIENT toutes les réponses puis les relâche **d'un coup**. En vrai,
  elles arrivent en 3 à 8 vagues sur 7 à 20 s (constat 5). Une seconde vague qui dépend de la première, par exemple la
  carte « à vérifier » qui attend les colis, se pose donc tard sur un écran déjà dessiné.
- **Correction** :
  1. Rien ne s'insère au-dessus d'un bloc déjà peint. La carte « colis à vérifier » réserve sa rangée dès la première
     image (hauteur fixe, texte « — »), ou vient sous le héros.
  2. Le bandeau d'état de lecture flotte (`position: fixed`, hors du flux) ou garde sa place vide.
  3. Les tuiles de Ma journée ont une hauteur fixe par taille (`data-taille`), jamais tirée du contenu.
  4. `FiltrePlateformes` décide `serre` par CSS (container query) et non par mesure suivie d'un `setState` dans un `useLayoutEffect`.
  5. Un titre par écran.
  6. Dans `rien-ne-bouge` : un mode `VAGUES=1` qui relâche les réponses dans l'ordre et au rythme mesurés (vagues de `V.ouvrir`).
- **Gain attendu** : CLS de 0,08–0,11 à moins de 0,01 sur les quatre écrans.

### 4. S1 · Le fil principal est occupé 4 à 10 s à chaque ouverture — **confirmé**

- **Mesure** (2ᵉ ouverture, ×4) :
  - total des tâches longues : de 1,7 s (Stock) à **10,5 s (Achats)** ;
  - Achats porte deux tâches de **2,24 s et 2,04 s** : l'écran ne répond pas au doigt pendant ce temps ;
  - trace d'Achats : `FunctionCall` 9,0 s, `UpdateLayoutTree` (recalcul de styles) **2,5 s en 161 passes**, `Layout` 0,57 s ;
  - trace de Ma journée : 4,4 s, 1,2 s et 0,16 s.
- **Profil d'Achats** (2ᵉ ouverture, sources par carte) :
  - le rendu de `Comptabilite` coûte **2,26 s** inclusif, dont `SectionAchats` 0,8 s et `useMemoStable` 1,27 s (les calculs eux-mêmes) ;
  - quatre lectures de mise en page **forcées** pendant le chargement coûtent 1,3 s à elles seules, parce que chacune force un recalcul sur 2,7 Mo de CSS :

| appel natif | appelant | temps |
|---|---|---|
| `scrollIntoView` | `src/natif/ecrans/AchatsTableau.jsx:113`, `useEffect` au montage, onglet déjà visible | **501 ms** |
| `getClientRects` | `src/natif/Page.jsx:161` (`vu` dans `verifier`) | **475 ms** |
| `getBoundingClientRect` | `src/CopieEcran.jsx:33` (`placeMention` : boucle sur tous les `div`/`span` de la copie) | 197 ms |
| `getClientRects` | `src/App.jsx:15797` (titre du document : `querySelectorAll('h1')` à 0, 150, 600, 1 500 et 4 000 ms) | 141 ms |

  - `src/App.jsx:32341` (`CaptureCopie`) prend 375 ms à lui seul, pendant le chargement.
- **Le CSS** : `App.css` contient 19 557 règles, **22 848 `!important`**, **237 `:has(`**, 140 `backdrop-filter`
  et 1 618 `box-shadow`. Chaque recalcul les parcourt toutes.
- **Correction** :
  1. `AchatsTableau.jsx:113` : ne défiler que sur un **changement** d'onglet (pas au montage), et seulement si l'onglet est hors de vue (`IntersectionObserver`).
  2. `Page.jsx:161` : remplacer `getClientRects` par un `IntersectionObserver` sur le titre. La barre réduite se décide alors sans lire la mise en page.
  3. `CopieEcran.jsx:33` : placer la mention par CSS, dans une colonne réservée, sans balayer tous les nœuds.
  4. `App.jsx:15797` : poser le titre du document depuis l'onglet courant (l'app le connaît), sans `h1` ni minuteries.
  5. `CaptureCopie` : attendre `requestIdleCallback` avec une échéance après l'ouverture.
  6. Les styles : le découpage du constat 1, et chasser les `:has()` restants de la racine (le chantier `drapeauxRacine` l'a commencé).
- **Gain attendu** : −1,3 s de mise en page forcée sur Achats. La plus longue tâche passe sous 1 s. Le recalcul de
  styles baisse de 30 à 50 % si App.css est coupé de moitié.

### 5. S2 · 123 à 148 lectures par ouverture, même la 2ᵉ ; 104 renvoient une liste vide — **confirmé**

- **Mesure** (`budget-vitesse`, et relevé adresse par adresse de Ma journée, 2ᵉ ouverture) :
  - 137 lectures en **17 allers-retours à la suite** ;
  - **104 renvoient `[]`** (2 octets) ;
  - **57 sont des lectures d'UNE ligne** (`app_data?id=eq.X&select=…`) et 61 des `id=like.` ;
  - la base répond en 6 vagues : 523 ms, 702–1 606 ms (≈ 115 lectures), 1,7–2,9 s, 4,8 s, 5,4 s, 7,7 s, 11,5 s et 20,8 s.
  - Doublons dans une même ouverture :
    - `vrm_veille_chiffres` ×3 (1 270, 1 465 et 2 084 ms) ;
    - `ext_appareil_*` ×3 (sous trois projections) ;
    - `panel_num_reserves` ×2, `moderation_vinted_*` ×2, `photo_marque_*` ×2 (deux projections de la même ligne), `email_inconnu_*` ×4 (quatre filtres voisins) ;
    - à froid seulement, `vinted_accounts` ×2 et `vrm_blocked_accounts` ×2.
  - À froid, il y a « 3 balayages des transactions » : les index `harvest_%_txn_%` (219 Ko et 41 Ko), plus l'index `harvest_*` lu deux fois (127 Ko chacun).
- **Correction** :
  1. Regrouper les 57 lectures d'une ligne en **3 à 5 `id=in.(…)`**, une par projection commune, ou en une fonction
     `rpc/vrm_ouverture` qui rend un objet `{id: projection}`. Les lectures partagées (`src/lecturesPartagees.js`)
     peuvent porter le regroupement : elles voient passer toutes les adresses pendant 2 s.
  2. Fusionner les variantes d'une même famille (`email_inconnu_*`, `photo_marque_*`, `ext_appareil_*`) en une lecture.
  3. Supprimer le troisième balayage des transactions.
- **Gain attendu** : de −50 à −70 requêtes par ouverture, et de 17 allers-retours à la suite à environ 8. Sur une vraie
  4G (165–536 ms d'aller-retour mesurés vers Supabase), c'est **−1,5 à −4 s** avant que les chiffres soient complets, et
  autant de vagues de rendu en moins (chacune relance `Comptabilite`, constat 4).

### 6. S2 · À froid, aucune lecture ne part avant le morceau App — **confirmé (mesure) / correction plausible**

- **Mesure** (neuf, 4G lente) : la première lecture de la base part à **9,2–9,4 s** sur tous les écrans, juste après
  l'arrivée d'App.js (8,6 s). La session est pourtant connue dès 0,2 s (`localStorage`).
- **Où** : `public/demarrage-app.js` précharge les morceaux mais aucune donnée. `src/main.jsx:195` monte l'app, puis les écrans lisent.
- **Correction** : partir dès `src/main.jsx` (morceau `index`, 39 Ko) avec la première vague de lectures connues :
  `vinted_accounts`, `main` projeté, les lignes du constat 5 regroupées. Le jeton rangé sert d'autorisation, et les
  promesses sont déposées dans `lecturesPartagees` pour que l'app les reprenne au lieu de relire. Tout reste sous
  la porte existante (session cohérente, `porteHorsLigne`).
- **Gain attendu** : les données arrivent avec App au lieu d'après lui, soit **−1 à −2 s** de « briques » sur appareil
  neuf en 4G (vagues 1–2 recouvertes par le téléchargement).

### 7. S2 · Messages n'a jamais de copie : chaque ouverture repart du squelette — **confirmé**

- **Mesure** : Messages, Stock et E-mails ouverts 20–30 s, puis `vrm_copie_index:*` relu.
  - Achats y est. Messages n'y est **pas**, alors qu'il fait partie de `ECRANS_COPIE` (`src/copieEcran.js:63`).
  - À la 2ᵉ ouverture de Messages, la sonde ne voit aucune `[data-copie-ecran]`.
  - Stock et E-mails ne sont pas dans la liste.
- **Cause probable** : la capture n'a lieu que l'écran « complet » (`useAttenteComplete`, `src/App.jsx:32339`). Sur Messages, le bandeau « Favoris en cours de lecture » montre qu'une lecture reste ouverte, et l'écran n'est jamais déclaré prêt.
- **Correction** : la lecture des favoris ne fait pas partie des données essentielles de la liste de messages. La
  sortir de la condition « complet » de Messages, ou capturer au bout d'un délai si les conversations sont là.
  Ajouter Stock à `ECRANS_COPIE`.
- **Gain attendu** : Messages s'ouvre sur sa copie à 2ᵉ ouverture, comme Achats. Le saut squelette → liste disparaît.

### 8. S2 · La copie arrive 0,6 à 1,7 s après la coque — **confirmé (mesure) / à voir avec `claude/ouverture-instantanee-17dec`**

- **Mesure** (2ᵉ ouverture, ×4, 4G) : écart entre `.vrm-main` et la copie (`[data-copie-ecran]`).

| écran | coque | copie |
|---|---|---|
| Ma journée | 1,9–2,8 s | 3,6–3,9 s |
| Ventes | 2,2 s | 3,3 s |
| Annonces | 1,6 s | 2,3 s |
| Achats | 2,3 s | 3,4 s |
| Argent | 1,7–2,2 s | 2,3–3,1 s |

  Entre les deux, on voit le squelette de l'app (constat 2).
- **Pourquoi** : la copie est rendue par React (`src/CopieEcran.jsx`), après l'évaluation d'App et une lecture
  IndexedDB. L'instantané de Ma journée, lui, est peint par `src/main.jsx` avant l'app (`src/ouvertureInstantanee.js`).
- **Correction** : peindre la copie de **chaque** écran de `ECRANS_COPIE` depuis `main.jsx`, dans l'écran de
  démarrage, comme l'instantané, avant d'attendre App. L'index synchrone dit déjà quel écran a une copie, et la
  lecture IndexedDB peut partir en même temps qu'App. La branche citée traite la validité de la copie après une
  mise en ligne, pas ce moment : à coordonner avec elle.
- **Gain attendu** : contenu (daté) visible à environ 1 s au lieu de 2,3–3,9 s, et un squelette de moins.

### 9. S2 · En anglais, espagnol, italien et allemand, +400 Ko compressés sur le chemin critique, demandés tard — **confirmé (poids) / plausible (temps)**

- **Mesure** :
  - dictionnaires `en` 1,36 Mo / **396 Ko**, `es` 410 Ko, `it` 408 Ko, `de` **420 Ko** compressés, en un seul morceau chacun ;
  - le français est découpé (base dans App, `fr-reste` 1,24 Mo différé) ;
  - pour un vendeur anglais, le chemin critique passe de 1,57 à **≈ 1,97 Mo** (+25 %).
- **Où** :
  - `src/main.jsx:384` attend `preparerLangue(2000, …)` (jusqu'à **2 s**) avant de monter ;
  - `src/main.jsx:195` charge App **avec** `completerLangueCourante()` ;
  - `public/demarrage-app.js` ne précharge pas le dictionnaire de la langue choisie : il part après l'exécution de `main.jsx`.
- **Correction** :
  1. Précharger le dictionnaire de `vrm_langue` dans `demarrage-app.js`, comme App.
  2. Le découper comme le français (base + reste par section), avec la mécanique de `vite.config.js` (`ajouterSourceSection`).
- **Gain attendu** : −300 à −1 000 ms d'ouverture hors français en 4G, et −250 Ko sur le chemin critique.

### 10. S2 · 327 Ko relus à chaque 2ᵉ ouverture sans que rien n'ait changé — **confirmé**

- **Mesure** (Ma journée, 2ᵉ ouverture) :
  - `app_data?id=eq.main&select=data,updated_at` : **67 Ko**, la ligne entière, à chaque ouverture ;
  - `email\_bord\_*` : 83 Ko ;
  - `email_track_*` : 80 Ko ;
  - `email_*`, l'index des comptes : 30 Ko ;
  - le delta `owner=…&or=(updated_at.gt…)` rend les **mêmes 9,7 Ko** à 4,8 s puis à 20,8 s.
- **Correction** :
  1. Lire d'abord le scalaire (`meta->>rev` ou `capturedAt`, §4.2) et ne relire la ligne que s'il a changé. Les dressings le font déjà (« 1 Ko en 2 lectures » à 2ᵉ ouverture contre 161 Ko à froid).
  2. Pour le delta : avancer le repère au plus grand horodatage **reçu**, pas à l'heure locale, pour qu'une ligne déjà vue ne revienne pas.
- **Gain attendu** : de −250 à −300 Ko par ouverture (−1,2 s de transfert en 4G lente), et moins de rendus.

### 11. S3 · Police Inter en `swap`, jamais préchargée ; les bancs coupent les polices — **plausible**

- **Où** :
  - `@font-face` « Inter VRM » (`src/design/studio-polices.css:19`) en `font-display: swap`, 48 Ko, arrivée à 2,6 s (neuf, 4G) ;
  - `--sb-police-texte` la met **en tête** (`src/design/studio.css:83`).
  - Sur iPhone, `-apple-system` passe d'abord dans les jetons natifs, mais pas sur Android ni sur ordinateur, où le texte se recompose à l'arrivée de la police.
  - `scripts/bancs/vitesse.cjs:157` **coupe** les requêtes `font`, image et media : aucun banc de vitesse ni de stabilité qui en dérive ne voit ce saut.
- **Correction** :
  1. `<link rel="preload" as="font" type="font/woff2" crossorigin>` dans `index.html`.
  2. Une police de repli ajustée (`size-adjust` / `ascent-override`).
  3. Servir la police dans les bancs de stabilité au lieu de la couper.
- **Gain attendu** : aucun saut de texte sur Android ou ordinateur, et un angle mort des bancs en moins.

### 12. S3 · Les budgets laissent passer une régression ×6 — **confirmé**

- **Mesure** : valeurs du jour contre plafonds de `scripts/budget-vitesse.json`.

| écran | mesure | aujourd'hui | plafond |
|---|---|---|---|
| Ma journée, neuf | doublons | 4 | ≤ 27 |
| Ma journée, neuf | lectures | 143 | ≤ 174 |
| Ma journée, neuf | JS | 1 555 Ko | ≤ 2 060 Ko |
| Annonces, 2ᵉ | doublons | 3 | ≤ 29 |
| Achats, 2ᵉ | octets | 314 Ko | ≤ 613 Ko |

  Le banc ne mesure aucun temps et aucun CLS. `rien-ne-bouge` relâche tout d'un coup (constat 3).
- **Correction** (jamais relever) :
  1. **Baisser** ces plafonds aux valeurs du jour + la marge, avec la procédure du banc (`BUDGET_RELEVER=1`, commit du seul `.json`, « baisser un budget se fait pareil »).
  2. Ajouter au banc le total des tâches longues à ×4 et le CLS en 4G, jugés sur le meilleur de 3 essais.
- **Gain attendu** : les gains des constats 1, 4 et 5 ne peuvent plus être reperdus en silence.

### 13. S3 · Onze enveloppes de `window.fetch` empilées — **plausible**

- **Où** : `window.fetch` est réassigné par
  - `src/App.jsx:8516` ;
  - `src/jetonFrais.js:96`, `src/porteHorsLigne.js:197`, `src/abonnement/etatAbonnement.js:119`, `src/comptesSupprimes.js:94` ;
  - `src/magasin/servir.js:242`, `src/lecturesEcran.js:161`, `src/lectureBornee.js:44`, `src/lecturesRecentes.js:47`, `src/lecturesPartagees.js:334` ;
  - plus `src/lisibleParLaPage.js`.
- **Mesure** : Achats, 2ᵉ ouverture : ≈ 420 ms inclusif sous la pile d'enveloppes pour environ 140 requêtes. Chaque
  couche relit et décode l'adresse, mais la part propre aux enveloppes n'est pas isolée.
- **Correction** : une seule enveloppe qui décode l'adresse une fois et passe un objet `{url, chemin, params}` aux règles, dans l'ordre actuel.
- **Gain attendu** : −100 à −200 ms par ouverture à ×4, et moins de risque d'ordre entre couches.

### 14. S3 · Le méta `viewport` vient après un script bloquant — **plausible**

- **Où** : `dist/index.html:5`. `<script src="/demarrage-app.js">`, synchrone, précède `<meta name="viewport">` (ligne 6).
  C'est `vite.config.js:319-322` (`prechargerApp`) qui pose la balise juste après `<meta name="referrer">`, et donc
  avant le viewport (`index.html:10`).
- **Mesure** : la première image filmée de la 2ᵉ ouverture montre le squelette d'index à **40 % de la largeur**
  (155 px sur 390, soit le rapport 390/980 d'une mise en page à 980 px). Ce peut être un artefact de capture.
- **Correction** : dans `prechargerApp`, poser la balise après `<meta name="viewport">`. Elle reste après la meta
  referrer, comme l'exige la garde du 8 nov. (banc `recuperation-retour`).
- **Gain attendu** : pas de première image à la mauvaise échelle sur un téléphone lent.

### 15. S3 · Petites dépenses de fond

- **Minuteries** : `TimerFire` coûte 1,2–1,8 s à froid et 0,3–0,65 s à la 2ᵉ ouverture (×4), sur 190–300 minuteries. Le titre du document (constat 4) en pose 4, et 73 `setInterval` existent dans `src/`. **Plausible**.
- **CSS en trop** : à l'ouverture d'Achats, des feuilles de morceaux préchargés s'appliquent à **0 %** : `RetraitsPoints` 41 Ko, `stats` 23 Ko, `RetoursLitiges` 15,5 Ko, `AccueilNouveaux` 10 Ko… Elles viennent des dépendances de `Comptabilite` préchargées par `data-js-ensuite`. **Confirmé**.
- **Images** : rien à signaler sur le chemin de l'app. 186 images publiques font 3,15 Mo, toutes servies hors de l'app (accueil, aide, e-mails), la plus lourde à 102 Ko, et une seule image `data:` de 5,8 Ko dans App.js. Les photos des articles viennent de Vinted. **Confirmé**.

---

## Ordre conseillé

1. Constats 3 et 2, pour que ça ne bouge plus : réserver les places, un seul squelette fidèle. C'est la plainte « ça bouge ».
2. Constat 4, petites corrections ciblées : 4 lectures forcées, `CaptureCopie` en idle. On gagne 1,3 s de fil principal sans toucher aux données.
3. Constats 5, 10 et 6, pour les lectures : regrouper, ne relire que ce qui a changé, partir plus tôt.
4. Constats 1 et 9, pour le poids : découper App.js, App.css et les dictionnaires.
5. Constat 12 : baisser les budgets après chaque gain.
6. Constats 7 et 8, avec la branche `claude/ouverture-instantanee-17dec`.

## Bandes d'images (base inventée)

| fichier | ce qu'elle montre |
|---|---|
| `captures-performance/journee-2e-ouverture.png` | 2ᵉ ouverture de Ma journée, de 0 à 7,5 s |
| `captures-performance/journee-2e-squelettes.png` | les trois squelettes et le contenu, contraste poussé |
| `captures-performance/journee-neuf-sauts.png` | appareil neuf : bordereaux à 15,5 s, carte « colis à vérifier » insérée à 16 s |
| `captures-performance/argent-neuf-saut.png` | squelette d'Argent et contenu de formes différentes |
| `captures-performance/messages-ouvertures.png` | double titre, bandeau des favoris, squelettes différents |
