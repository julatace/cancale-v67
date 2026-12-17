# Audit de performance — 17 déc. 2026

Plainte de Julien : « ça prend du temps au chargement et ça bouge encore ».
Audit **en lecture seule** : aucune ligne de code changée, aucun budget relevé. Seuls ce rapport et 4 bandes
d'images sont commités. Les images viennent de la base INVENTÉE `_base-volume` des bancs (pseudos « acheteur0 »,
« vendeur_1 »).

> ⚠️ **Toutes les mesures sont prises sur le VRAI design** (`BANC_DESIGN_V2=defaut`). Sans cette variable,
> `scripts/bancs/_garde-reseau.cjs:67-81` pose `vrm_banc_dom_ancien=1` et l'app rend le DOM d'avant le 17 nov.,
> qu'aucun vendeur ne voit. Une première version de ce rapport (même branche, commit précédent) avait été mesurée
> sans cette variable. Ses chiffres de sauts et de profil étaient faux pour le vrai design, et ils sont remplacés
> ici. Le constat 6 tire la leçon pour les bancs eux-mêmes.

Hors champ, parce que traité ailleurs : la copie d'écran gardée après une mise en ligne (branche
`claude/ouverture-instantanee-17dec`, lue : elle accepte la copie de la version d'avant si rien de sa mise en page
n'a changé de nom). Le constat 9 touche au même sujet sous un autre angle : il est marqué « à voir avec cette
branche ».

## Comment c'est mesuré

| quoi | outil | profil |
|---|---|---|
| poids par morceau | `dist/` de `main` (`d167ea24`), gzip -9 ; cartes de sources tirées d'un second build (`VRM_SANS_NOMS=1 vite build --sourcemap hidden`, hors dépôt) | — |
| lectures, octets, doublons | `BANC_DESIGN_V2=defaut node scripts/bancs/budget-vitesse.cjs`, plus un relevé adresse par adresse avec `V.ouvrir` de `scripts/bancs/vitesse.cjs` | 390 px, réseau de la base simulé (150 ms, 2 Mo/s) |
| sauts image par image, tâches longues, marqueurs (`.vrm-main`, briques, copie) | sonde jetable sur `V.ouvrir` (`opts.initScript` : `PerformanceObserver` `layout-shift` avec ses `sources`, et `longtask`), plus un film d'une capture toutes les ~200 ms | 390 px tactile, **processeur ×4**, `VITESSE_RESEAU=4g` (4G lente : 150 ms, 1,6 Mbit/s) |
| profil processeur | CDP `Profiler`, positions ramenées aux sources par les cartes | Achats, 2ᵉ ouverture, ×4 |
| styles et mise en page | trace Chrome `devtools.timeline` (sommes de `UpdateLayoutTree`, `Layout`, `FunctionCall`…) | ×4 |
| code utile | `page.coverage` JS et CSS | Ma journée et Achats, ×1 |

« Neuf » = appareil neuf, rien en cache. « 2ᵉ » = la même page rechargée, avec les morceaux en cache et les copies
d'écran rangées. **La 2ᵉ ouverture est le cas de tous les jours de Julien** (la PWA est déjà chargée).

### Les chiffres de base (vrai design, 4G lente, processeur ×4, 390 px)

| écran | utile neuf | utile 2ᵉ | coque → copie (2ᵉ) | lectures neuf / 2ᵉ | CLS neuf | tâches longues 2ᵉ (total · max) |
|---|---|---|---|---|---|---|
| Ma journée | 14,4 s | 2,7–4,1 s | 1,7–2,6 → 2,6–3,9 s | 147 / 142 | 0 | 4,0–6,3 s · 1 057 ms |
| Ventes | 14,2 s | 3,9 s | 2,7 → 3,8 s | 128 / 124 | 0 | 8,3 s · 981 ms |
| Annonces | 17,1 s | 2,8 s | 2,2 → 2,7 s | 134 / 125 | 0 | 4,0 s · 624 ms |
| Achats | 15,4 s | 4,4 s | 2,9 → 4,3 s | 146 / 142 | 0 | **11,2 s · 3 519 ms** |
| Stock | 15,3 s | 5,8 s | pas de copie | 84 / 80 | 0 | 2,1 s · 899 ms |
| Messages | 16,3 s | 5,4–6,0 s | **pas de copie** | 133 / 129 | **0,075** | 4,8–5,3 s · 1 017 ms |
| Argent | 12,5 s | 2,1 s | 1,4 → 2,0 s | 95 / 91 | 0 | 1,8–2,4 s · 582 ms |
| E-mails | 13,6 s | 3,7 s | pas de copie | 82 / 79 | 0 | 2,1 s · 807 ms |

Le CLS de la 2ᵉ ouverture vaut 0 partout. **C'est trompeur** : ce qui bouge à la 2ᵉ ouverture, c'est un écran
entier remplacé par un autre (squelette, puis copie, puis l'écran vrai). Pour le navigateur, un remplacement n'est
pas un « layout shift » (constat 3).

---

## Les constats, du plus grave au moins grave

### 1. S1 · Le démarrage télécharge 1,57 Mo compressés, dont les trois quarts ne servent pas — **confirmé**

- **Où** :
  - `vite.config.js:312` (`prechargerApp`) pose `data-js` et `data-css` dans `dist/index.html:5` ;
  - `src/App.jsx` fait environ 37 000 lignes.
- **Mesure** (`dist/`, gzip -9) : le chemin critique pèse **6,43 Mo bruts / 1,57 Mo compressés**.
  - `App-*.js` : **3,20 Mo / 1 036 Ko**.
  - `App-*.css` : **2,73 Mo / 384 Ko**.
  - À l'ouverture, **34,4–34,7 % du JS d'App est exécuté**.
  - **18,6 % (Ma journée) à 21,8 % (Achats) des règles d'App.css sont appliquées**.
- **Effet** (4G lente, appareil neuf) :
  - App.css arrive à 5,3 s, App.js à **8,6 s** ;
  - suit une tâche longue de 0,8 à 1,8 s (compilation et premier rendu) ;
  - `.vrm-main` se peint à **10,3–11,5 s** sur tous les écrans.
- **Contenu d'App.js** (carte de sources, tailles minifiées, approchées) :
  - `src/App.jsx` : 1,09 Mo, soit 35 % ;
  - copies des règles serveur `api/_lib/*` : 208 Ko ;
  - `src/ebay/*` : 203 Ko (une partie est mal attribuée à cause des transformations `map: null`) ;
  - `src/natif/*` : 104 Ko ;
  - et 540 autres modules.
- **Reproduire** : `npm run build`, puis `gzip -9c dist/assets/App-*.js | wc -c`. Pour la couverture : `page.coverage` sur `V.ouvrir(…, 'journee')`.
- **Correction** :
  1. Sortir d'App ce qu'aucun premier écran ne rend. Ce sont les copies `api/_lib/*` (seuls des calculs les lisent,
     elles peuvent passer en import dynamique), `src/ebay/*`, l'agent, le studio et l'import CSV
     (`importAchatsCsv`, 18 Ko). On les charge par `import()` derrière leur écran, comme le fait déjà
     `scripts/_sections-differees.cjs` pour Comptabilite.
  2. Découper `App.css` par écran, comme les morceaux. 80 % des règles ne s'appliquent pas à l'ouverture, et chaque
     recalcul de styles les parcourt toutes (constat 2).
- **Gain attendu** :
  - −35 à −45 % sur le JS critique (environ −400 Ko compressés) et −250 Ko de CSS ;
  - en 4G lente, **−2,5 à −3,5 s** avant le premier écran sur appareil neuf ;
  - −300 à −600 ms de compilation à chaque ouverture.

### 2. S1 · Le fil principal est occupé 2 à 11 s à chaque ouverture ; Achats bloque 3,5 s d'un coup — **confirmé**

- **Mesure** (2ᵉ ouverture, ×4) :
  - le total des tâches longues va de 1,8 s (Argent) à **11,2 s (Achats)** ;
  - Achats contient une tâche de **3,52 s** à 5,3 s, juste après la grande vague de lectures. Pendant ce temps,
    l'écran ne répond pas au doigt.
  - Traces de la 2ᵉ ouverture :

| écran | `FunctionCall` | recalcul de styles (`UpdateLayoutTree`) | `Layout` |
|---|---|---|---|
| Achats | 6,0 s | 1,0 s (118 passes) | 0,08 s |
| Ma journée | 5,3 s | 1,3 s (113 passes) | 0,1 s |

  - Sur appareil neuf, Achats monte à 10,9 s de `FunctionCall` et 1,75 s de styles.
- **Profil d'Achats** (2ᵉ ouverture, sources retrouvées par les cartes) :

| où | quoi | coût |
|---|---|---|
| `src/ecrans/Comptabilite.jsx:4339` | rendu de `Comptabilite` | **2,35 s** inclusif |
| `src/poseEgale.js:102` | `useMemoStable` (les calculs eux-mêmes) | 1,2 s |
| `src/ecrans/Comptabilite.jsx:29307` | le tableau des achats est **refait dans le rendu**, par une fonction immédiate : chaque achat repasse par `trackForBuy`, `achatStage`, `suivisAchat` et `quandCommandeVinted`, et chaque arrivée de données relance tout | **831 ms** |
| `src/natif/FiltrePlateformes.jsx:266-275` | `useLayoutEffect` qui mesure (`scrollWidth`, `getBoundingClientRect`), puis `setSerre` et un nouveau rendu | 299 ms |
| `src/App.jsx:8516` et suivants | pile des enveloppes `fetch` (constat 13) | 491 ms inclusif |
| `src/App.jsx:32348` | `CaptureCopie`, pendant le chargement | 164 ms |
| `src/App.jsx:15797` | titre du document (`querySelectorAll('h1')` + `getClientRects`, à 0, 150, 600, 1 500 et 4 000 ms) | 151 ms |
| `src/natif/useMouvement.js:50` | `getAnimations` (`revelerLancement`) | 151 ms |
| `src/CopieEcran.jsx:33` | `placeMention` balaie tous les nœuds de la copie | 45 ms |

- **Le CSS** : `App.css` contient 19 557 règles, **22 848 `!important`**, **237 `:has(`**, 140 `backdrop-filter` et
  1 618 `box-shadow`. Chaque recalcul (113 à 189 par ouverture) les parcourt toutes.
- **Correction** :
  1. Construire les lignes du tableau d'Achats (`Comptabilite.jsx:29307`) dans un `useMemoStable` qui dépend
     seulement de `buysBase`, des suivis et du filtre. Le reste du rendu les reprend telles quelles.
  2. `FiltrePlateformes` : décider `serre` par CSS (container query), sans mesure suivie d'un `setState`.
  3. `CaptureCopie` : `requestIdleCallback` avec une échéance après l'ouverture.
  4. Titre du document : le poser depuis l'onglet courant, que l'app connaît, sans `h1` ni minuteries.
  5. Styles : le découpage du constat 1, et chasser les `:has()` restants à la racine (le chantier `drapeauxRacine` l'a commencé).
- **Gain attendu** :
  - Achats : −0,8 à −1,2 s de rendu par ouverture, et la tâche de 3,5 s coupée sous 1,5 s ;
  - −0,3 s de petites dépenses ;
  - recalcul de styles −30 à −50 % si App.css est coupé de moitié.

### 3. S2 · Des squelettes qui ne ressemblent pas à l'écran (Argent, Messages) — **confirmé (film)**

![Argent, 2ᵉ ouverture : squelette puis contenu](captures-performance/argent-2e-squelette.png)
![Messages, 2ᵉ ouverture : deux squelettes, puis le contenu](captures-performance/messages-2e-squelettes.png)

- **Où** :
  - le squelette d'`index.html`, `.vrm-boot-sq` (`index.html:586-604`) ;
  - puis celui de l'app (`AttenteEcran`, briques `vrm-sq-*`) ;
  - puis la copie ou le contenu.
- **Mesure** (2ᵉ ouverture) :
  - **Ma journée colle bien** ([bande](captures-performance/journee-2e-ouverture.png)) : héros, bouton, deux cases
    et quatre cases sont aux places des briques. C'est le modèle à suivre.
  - **Argent** : à 0,7–0,9 s, le squelette montre une pilule, un bloc, une rangée de six briques à y = 230 et un
    grand bloc. À 1,8 s, le contenu montre une rangée d'onglets à y = 75, une pilule « Décembre 2026 » et des
    rangées de liste. **Aucun bloc** n'est à la place de sa brique.
  - **Messages** : trois dessins se succèdent.
    - 0,9–1,3 s : le squelette d'index, une liste groupée dans une carte.
    - 2,7 s : celui de l'app, deux barres en haut et des rangées séparées.
    - 4,6 s : le contenu, avec la pilule « À vérifier », les filtres et une liste groupée sous l'en-tête du compte.
  - Le CLS reste à 0, parce que ce sont des remplacements. C'est pourtant ce que Julien voit bouger.
- **Reproduire** : `BANC_DESIGN_V2=defaut`, puis le film (`pendant` de `V.ouvrir`, une capture toutes les ~200 ms) sur `compta` et `messages`.
- **Correction** :
  1. Tracer les briques d'Argent et de Messages depuis l'écran vrai, comme Ma journée. Le `cadre` que
     `copieEcran.js` range déjà (index synchrone `vrm_copie_index`) donne les hauteurs des blocs du dernier rendu.
  2. Que le squelette d'`index.html` et celui de l'app soient **le même dessin**, tiré d'une source unique.
  3. Ajouter au banc `rien-ne-bouge` un jugement « brique → bloc » : la position du premier bloc réel comparée à celle de la brique qu'il remplace.
- **Gain attendu** : un et deux redessins plein écran de moins à chaque ouverture d'Argent et de Messages.

### 4. S2 · Messages : le bandeau « Favoris en cours de lecture » part tard (CLS 0,075), et l'écran n'a jamais de copie — **confirmé**

![Messages, appareil neuf : le bandeau disparaît à 15,4 s](captures-performance/messages-neuf-bandeau.png)

- **Mesure** :
  - Sur appareil neuf, le bandeau `.vrm-etat-lecture` (`src/EtatLecture.jsx:170`, 63 px, bas de l'écran) disparaît
    à **15,4 s**. CLS **0,075**, le seul saut mesuré sur le vrai design.
  - Ensuite, Messages, Stock et E-mails ont été ouverts 20 à 30 s, puis `vrm_copie_index:*` a été relu :
    - **Messages n'y figure pas**, alors qu'il fait partie de `ECRANS_COPIE` (`src/copieEcran.js:63`) ;
    - à la 2ᵉ ouverture, la sonde ne voit aucune `[data-copie-ecran]` ;
    - Achats y figure ;
    - Stock et E-mails ne sont pas dans la liste.
- **Cause probable** : la capture n'a lieu que lorsque l'écran est « complet » (`useAttenteComplete`,
  `src/App.jsx:32339`). La lecture des favoris reste ouverte (c'est ce que dit le bandeau), donc Messages n'est
  jamais déclaré prêt.
- **Correction** :
  1. La lecture des favoris ne fait pas partie des données essentielles de la liste de messages : la sortir de la
     condition « complet » de Messages, ou capturer quand les conversations sont là.
  2. Faire flotter le bandeau d'état (`position: fixed`, hors du flux).
  3. Ajouter Stock à `ECRANS_COPIE`.
- **Gain attendu** : Messages s'ouvre sur sa copie à 2,4 s au lieu de 5,4–6,0 s, comme Achats, et son CLS tombe à 0.

### 5. S2 · 124 à 148 lectures par ouverture, même la 2ᵉ ; 102 renvoient une liste vide — **confirmé**

- **Mesure** (`budget-vitesse`, et relevé adresse par adresse de Ma journée en 2ᵉ ouverture) :
  - **138 lectures**, dont **102 renvoient `[]`** (2 octets) ;
  - **55 lisent UNE ligne** (`app_data?id=eq.X&select=…`) et 65 sont des `id=like.` ;
  - les réponses arrivent en vagues : 0,5 s, puis 1,0–1,6 s (≈ 90 lectures), 1,5–2,5 s, 2,5–3 s, 4,5 s, 5,5 s,
    8 s, 12 s et 20,5 s.
  - Doublons dans une même ouverture :
    - `harvest_%_txn_%` lu ×3, sous trois projections ;
    - `ext_appareil_*` ×2 ;
    - `photo_marque_*` ×2, deux projections de la même ligne ;
    - `moderation_vinted_*` ×2 ;
    - `panel_num_reserves` ×2.
  - Sur appareil neuf, il y a 145 lectures, 3,3 Mo et 3 « balayages des transactions ».
- **Correction** :
  1. Regrouper les 55 lectures d'une ligne en **3 à 5 `id=in.(…)`**, une par projection commune, ou en une
     fonction `rpc/vrm_ouverture` qui rend un objet `{id: projection}`. Les lectures partagées
     (`src/lecturesPartagees.js`) peuvent porter ce regroupement, puisqu'elles voient passer toutes les adresses
     pendant 2 s.
  2. Fusionner les variantes d'une même famille en une seule lecture.
  3. Supprimer le troisième balayage des transactions.
- **Gain attendu** :
  - −50 à −70 requêtes par ouverture, et de 17 allers-retours à la suite à environ 8 ;
  - sur une vraie 4G (165–536 ms d'aller-retour mesurés vers Supabase), **−1,5 à −4 s** avant que les chiffres soient complets ;
  - autant de vagues de rendu en moins : chaque vague relance `Comptabilite` (constat 2).

### 6. S2 · Les bancs de vitesse mesurent l'ANCIEN design, et Ma journée n'y est plus mesurée — **confirmé**

- **Où** :
  - `scripts/bancs/budget-vitesse.cjs`, `scripts/bancs/vitesse.cjs` et `scripts/bancs/ecran-immobile.cjs` ne posent
    ni `BANC_DESIGN_V2=defaut` ni `vrm_design_v2=1`. `_garde-reseau.cjs:67-81` leur sert donc le DOM d'avant le 17 nov.
  - En CI, `budget-vitesse@ECRANS=journ…` tourne ainsi (`.github/workflows/verifier.yml:156`).
  - `rien-ne-bouge.cjs:217`, lui, pose `vrm_design_v2=1`.
- **Mesure** :
  - lancé avec `BANC_DESIGN_V2=defaut`, `budget-vitesse` est **rouge** : « Ma journée : jamais affiché (30 s) »
    pour les deux ouvertures et les trois essais ;
  - le prédicat de `vitesse.cjs:410` (`[data-vendu-mois]`, ou « € Vendu · mois » écrit) ne se trouve plus sur le
    vrai écran, qui affiche « Vendu cette semaine 427,00 € » ;
  - **l'ouverture de l'app — le démarrage — n'est donc mesurée par aucun budget sur le vrai design.**
- **Plafonds lâches** (`scripts/budget-vitesse.json`), en plus :

| écran | mesure | aujourd'hui | plafond |
|---|---|---|---|
| Ma journée, neuf | doublons | 4 | ≤ 27 |
| Ma journée, neuf | lectures | 143 | ≤ 174 |
| Ma journée, neuf | JS | 1 555 Ko | ≤ 2 060 Ko |
| Annonces, 2ᵉ | doublons | 3 | ≤ 29 |
| Achats, 2ᵉ | octets | 313 Ko | ≤ 613 Ko |

- **Correction** (jamais relever) :
  1. Faire poser `vrm_design_v2=1` par `vitesse.cjs` et `ecran-immobile.cjs` (comme `rien-ne-bouge`), ou exporter
     `BANC_DESIGN_V2=defaut` dans leur lot de CI.
  2. Remplacer le prédicat de Ma journée par un attribut de donnée du vrai héros.
  3. Ensuite, **baisser** les plafonds aux valeurs du jour + la marge, par la procédure du banc
     (`BUDGET_RELEVER=1`, commit du seul `.json`).
  4. Ajouter le total des tâches longues à ×4 et le CLS en 4G, jugés sur le meilleur de 3 essais.
- **Gain attendu** : les gains des constats 1, 2 et 5 se voient, et ne peuvent plus être reperdus en silence.

### 7. S2 · À froid, aucune lecture ne part avant le morceau App — **confirmé (mesure) / correction plausible**

- **Mesure** (appareil neuf, 4G lente) : la première lecture de la base part à **9,0–9,5 s** sur tous les écrans,
  juste après l'arrivée d'App.js (8,6 s). La session est pourtant connue dès 0,2 s (`localStorage`).
- **Où** :
  - `public/demarrage-app.js` précharge les morceaux, mais aucune donnée ;
  - `src/main.jsx:195` monte l'app, puis les écrans lisent.
- **Correction** :
  - Lancer la première vague de lectures connues dès `src/main.jsx` (morceau `index`, 39 Ko) : `vinted_accounts`,
    `main` projeté, et les lignes du constat 5 regroupées.
  - Le jeton rangé sert d'autorisation. Les promesses sont déposées dans `lecturesPartagees`, et l'app les reprend
    au lieu de relire.
  - La même porte reste appliquée : session cohérente, `porteHorsLigne`.
- **Gain attendu** : les données arrivent avec App au lieu d'après lui, soit **−1 à −2 s** de briques sur appareil neuf en 4G.

### 8. S2 · 593 Ko relus à chaque 2ᵉ ouverture de Ma journée sans que rien n'ait changé — **confirmé**

- **Mesure** (vrai design, Ma journée, 2ᵉ ouverture : 593 Ko au total) :
  - **208 Ko** : `id=like.harvest_%_listings&select=id,items:data->payload->items`. Ce sont **tous les articles de
    tous les dressings**, lus par `lireExtrasRepartitionNeuve` (`src/App.jsx:28483`). La mémoire `_memoExtras`
    ne vit que dans la page : elle est perdue à chaque ouverture.
  - 41 Ko : `harvest_%_txn_%` (pays et acheteur), lu par la même fonction (`src/App.jsx:28482`).
  - 67 Ko : `app_data?id=eq.main&select=data,updated_at`, la ligne entière.
  - 83 Ko : `email\_bord\_*`.
  - 80 Ko : `email_track_*`.
  - 30 Ko : `email_*`, l'index des comptes.
- **Correction** :
  1. Pour la répartition : ranger le résultat de `lireExtrasRepartition` avec la date de capture de chaque dressing,
     et ne relire un dressing que si son `capturedAt` (lecture scalaire, §4.2) a changé. Les dressings de l'écran
     Annonces font déjà ainsi : « 1 Ko en 2 lectures » à la 2ᵉ ouverture.
  2. Ne pas lancer cette lecture avant que la carte qui l'affiche soit visible.
  3. Pour `main` et les e-mails : lire d'abord le scalaire (`meta->>rev` ou `capturedAt`).
- **Gain attendu** : −450 à −550 Ko par 2ᵉ ouverture, soit environ −2,5 s de transfert en 4G lente, et moins de rendus.

### 9. S2 · La copie arrive 0,5 à 1,4 s après la coque — **confirmé (mesure) / à voir avec `claude/ouverture-instantanee-17dec`**

- **Mesure** (2ᵉ ouverture, ×4, 4G) : écart entre `.vrm-main` et la copie (`[data-copie-ecran]`).

| écran | coque | copie |
|---|---|---|
| Ma journée | 1,7–2,6 s | 2,6–3,9 s |
| Ventes | 2,7 s | 3,8 s |
| Annonces | 2,2 s | 2,7 s |
| Achats | 2,9 s | 4,3 s |
| Argent | 1,4 s | 2,0 s |

  Entre les deux, c'est le squelette de l'app qui est visible.
- **Pourquoi** :
  - la copie est rendue par React (`src/CopieEcran.jsx`), après l'évaluation d'App et une lecture IndexedDB ;
  - l'instantané de Ma journée, lui, est peint par `src/main.jsx` avant l'app (`src/ouvertureInstantanee.js`).
- **Correction** :
  - Peindre la copie de **chaque** écran de `ECRANS_COPIE` depuis `main.jsx`, dans l'écran de démarrage, comme
    l'instantané. L'index synchrone dit déjà quel écran a une copie, et la lecture IndexedDB peut partir en même temps qu'App.
  - La branche citée traite la validité de la copie après une mise en ligne, pas ce moment : à coordonner avec elle.
- **Gain attendu** : un contenu (daté) visible vers 1 s au lieu de 2–4,3 s, et un squelette de moins.

### 10. S2 · En anglais, espagnol, italien et allemand : +400 Ko compressés sur le chemin critique, demandés tard — **confirmé (poids) / plausible (temps)**

- **Mesure** :
  - les dictionnaires `en` pèsent 1,36 Mo / **396 Ko**, `es` 410 Ko, `it` 408 Ko, `de` **420 Ko** compressés, en un seul morceau chacun ;
  - le français, lui, est découpé : une base dans App, et `fr-reste` (1,24 Mo) différé ;
  - pour un vendeur anglophone, le chemin critique passe de 1,57 à **environ 1,97 Mo** (+25 %).
- **Où** :
  - `src/main.jsx:384` attend `preparerLangue(2000, …)`, jusqu'à **2 s**, avant de monter ;
  - `src/main.jsx:195` charge App **avec** `completerLangueCourante()` ;
  - `public/demarrage-app.js` ne précharge pas le dictionnaire de la langue choisie.
- **Correction** :
  1. Précharger le dictionnaire de `vrm_langue` depuis `demarrage-app.js`, comme App.
  2. Le découper comme le français (base + reste par section, `ajouterSourceSection` de `vite.config.js`).
- **Gain attendu** : −300 à −1 000 ms d'ouverture hors français en 4G, et −250 Ko sur le chemin critique.

### 11. S3 · Police Inter en `swap`, jamais préchargée, et les bancs coupent les polices — **plausible**

- **Où** :
  - `@font-face` « Inter VRM » (`src/design/studio-polices.css:19`) en `font-display: swap`, 48 Ko, arrivée à 2,6 s (appareil neuf, 4G) ;
  - `--sb-police-texte` la place en tête (`src/design/studio.css:83`). Sur Android et sur ordinateur, le texte se recompose donc à son arrivée.
  - `scripts/bancs/vitesse.cjs:157` **coupe** les requêtes `font`, image et media : aucun banc qui en dérive ne voit ce saut.
- **Correction** :
  1. `<link rel="preload" as="font" type="font/woff2" crossorigin>`.
  2. Une police de repli ajustée (`size-adjust` / `ascent-override`).
  3. Servir la police dans les bancs de stabilité.
- **Gain attendu** : aucun saut de texte sur Android et sur ordinateur, et un angle mort des bancs en moins.

### 12. S3 · La première image est faite à 980 px de large — **plausible**

- **Où** : `dist/index.html:5`. `<script src="/demarrage-app.js">` est synchrone et précède
  `<meta name="viewport">` (ligne 6). C'est `vite.config.js:319-322` (`prechargerApp`) qui pose la balise juste
  après `<meta name="referrer">`, donc avant le viewport (`index.html:10`).
- **Mesure** : la première image filmée de la 2ᵉ ouverture (bande de Ma journée, 0,0 s) montre le squelette à **40 %
  de la largeur** : 155 px sur 390, soit le rapport 390/980. Ce pourrait être un artefact de capture.
- **Correction** : dans `prechargerApp`, poser la balise après `<meta name="viewport">`. Elle reste après la meta
  referrer, comme l'exige la garde du 8 nov. (banc `recuperation-retour`).
- **Gain attendu** : plus de première image à la mauvaise échelle sur un téléphone lent.

### 13. S3 · Onze enveloppes de `window.fetch` empilées — **plausible**

- **Où** : `window.fetch` est remplacé successivement par :
  - `src/App.jsx:8516` ;
  - `src/jetonFrais.js:96`, `src/porteHorsLigne.js:197` ;
  - `src/abonnement/etatAbonnement.js:119`, `src/comptesSupprimes.js:94` ;
  - `src/magasin/servir.js:242`, `src/lecturesEcran.js:161` ;
  - `src/lectureBornee.js:44`, `src/lecturesRecentes.js:47`, `src/lecturesPartagees.js:334` ;
  - et `src/lisibleParLaPage.js`.
- **Mesure** : 491 ms inclusifs sous la pile pour environ 140 requêtes (Achats, 2ᵉ ouverture). Chaque couche
  relit et décode l'adresse ; la part propre aux enveloppes n'est pas isolée.
- **Correction** : une seule enveloppe, qui décode l'adresse une fois et passe `{url, chemin, params}` aux règles, dans le même ordre.
- **Gain attendu** : −100 à −200 ms par ouverture à ×4.

### 14. S3 · Petites dépenses de fond

- **Minuteries** : `TimerFire` coûte 0,7 à 1,35 s sur appareil neuf et 0,24 à 0,31 s à la 2ᵉ ouverture (×4). Le titre
  du document en pose 4 (constat 2), et `src/` contient 73 `setInterval`. **Plausible**.
- **CSS en trop** : à l'ouverture d'Achats, des feuilles de morceaux préchargés s'appliquent à **0 %** :
  `RetraitsPoints` 41 Ko, `stats` 23 Ko, `RetoursLitiges` 15,5 Ko, `AccueilNouveaux` 10 Ko… Elles arrivent avec les
  dépendances de `Comptabilite`, préchargées par `data-js-ensuite`. Relevé sans `BANC_DESIGN_V2`, mais ce sont les
  mêmes morceaux préchargés. **Confirmé**.
- **Images** : rien à signaler sur le chemin de l'app. **Confirmé**.
  - 186 images publiques, 3,15 Mo, toutes hors de l'app (accueil, aide, e-mails) ; la plus lourde fait 102 Ko.
  - Une seule image `data:` dans App.js, de 5,8 Ko.
  - Les photos des articles viennent de Vinted.

### Ce que la première version disait et qui ne vaut pas pour le vrai design

Ces points avaient été mesurés sur l'ancien DOM :
- les sauts de Ma journée (+88 px), d'Argent (+120 px) et d'Achats : le vrai design ne saute pas (CLS 0) ;
- le double titre de Messages ;
- les lectures de mise en page forcées de `AchatsTableau.jsx:113` et `Page.jsx:161` : absentes du profil du vrai design ;
- le squelette de Ma journée sans rapport avec le contenu : sur le vrai design, il colle.

---

## Ordre conseillé

1. **Constat 6** d'abord, pour que les bancs mesurent le vrai design. Sans lui, aucun gain ne se voit.
2. **Constat 2**, ciblé : mémoriser le tableau d'Achats, `FiltrePlateformes` en CSS, `CaptureCopie` en idle. On
   gagne plus d'une seconde de fil principal sans toucher aux données.
3. **Constats 4 et 3**, pour que ça ne bouge plus : la copie de Messages, des squelettes fidèles pour Argent et
   Messages, le bandeau flottant.
4. **Constats 8, 5 et 7**, pour les lectures : ne relire que ce qui a changé, regrouper, partir plus tôt.
5. **Constats 1 et 10**, pour le poids : découper App.js, App.css et les dictionnaires.
6. **Constat 9**, avec la branche `claude/ouverture-instantanee-17dec`.

## Bandes d'images (vrai design, base inventée)

| fichier | ce qu'elle montre |
|---|---|
| `captures-performance/journee-2e-ouverture.png` | 2ᵉ ouverture de Ma journée, de 0 à 5,3 s : le squelette colle au contenu (modèle) ; image à 0 s rendue à 40 % de la largeur (constat 12) |
| `captures-performance/argent-2e-squelette.png` | Argent : squelette et contenu sans un bloc commun |
| `captures-performance/messages-2e-squelettes.png` | Messages : squelette d'index, squelette de l'app, contenu |
| `captures-performance/messages-neuf-bandeau.png` | Messages, appareil neuf : le bandeau « Favoris en cours de lecture » part à 15,4 s |
