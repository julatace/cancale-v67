# 5 déc. — Vitesse d'ouverture de Ventes (chantier A3, branche `claude/audit-site-3`)

Demande de la coordination : Ventes prêt avec ses VRAIES données ≤ 3 s à chaud et à froid, copie datée ≤ 1 s
(iPhone 390 tactile, CPU ×4, 4G lente). Moins de lectures en chaîne, mesurer chaque levier à part, prouver
avant/après par le banc, mettre `ouverture.cjs` scénario 11 en CI.

## Ce qu'on mesure, et comment

`scripts/bancs/ouverture.cjs` scénario 11 (vrais serveurs, service worker actif, base `_base-volume` : 4 comptes,
1 000 annonces). Une ouverture à froid puis deux à chaud. Médianes sur 3 passages : `mesure.sh <A> <B> 3`
(scénario 11 répété). Options de diagnostic, toutes facultatives :
`DEBUG=1` (ce que l'écran attend, ses lectures, taille du DOM), `PROFIL=<f>` (profil processeur), `TRACE=<f>` (trace
Chrome avec le suivi des invalidations de style), `TEXTE_11=<f>` (le texte de l'écran prêt, pour comparer deux builds),
`SEUILS_11="copie=1000,chaud=3000,froid=3000"` (les cibles, jugées).

## Le banc mentait : trois défauts corrigés d'abord

1. **Gzip forcé sur les lectures paginées.** Chrome envoie `Accept-Encoding: identity` sur toute requête qui porte
   `Range` ; la base factice compressait quand même ⇒ `net::ERR_CONTENT_DECODING_FAILED` sur chaque page de `lireTout`
   ⇒ étiquettes « pas su » ⇒ l'écran attendait son plafond (les 18–20 s « mesurés » au début). Elle compresse
   maintenant seulement si on le lui demande ; une page vide porte `*/0` comme PostgREST.
2. **La sonde par image et le film** (`elementsFromPoint`, `getComputedStyle` à chaque image ; un `evaluate` toutes les
   100 ms) coûtaient le processeur bridé qu'on mesurait : retirés du scénario 11.
3. **`meta->>_pdf` en colonne** rendait le PDF entier (le traducteur commun `_meta.cjs` le traduit en `data->>pdfB64`,
   juste comme filtre `=eq.true`, faux comme colonne) : 1,5 Mo pour « a-t-il un PDF ? ». Corrigé dans `_base-volume.cjs`
   (la base des bancs de vitesse) : la colonne rend « true » comme la colonne SQL `meta`. ⚠️ Les ~50 autres bancs qui
   ont leur propre projecteur restent pessimistes en volume (aucune règle faussée).

## Les leviers, mesurés un par un

| levier | effet mesuré |
|---|---|
| Bordereaux captés en UNE lecture projetée (`lireBordereauxCaptes`, App.jsx) partagée par Ventes, la preuve de vente et le préchargement ; `label_latest` et l'index par transaction ne s'attendent plus | 8 lectures (deux tours) → 1 ; **temps inchangé** (chaud 7,48 s contre 7,54 s) |
| `lireTout` met la page dans l'adresse (`limit=`/`offset=`) au lieu de l'en-tête `Range` : Chromium refuse la compression sur une requête `Range` | **base servie à chaud 172 Ko → 17 Ko, à froid 1 249 Ko → 79 Ko** ; temps dans le bruit au banc (la 4G du banc n'était pas le goulot à chaud) |
| Lectures de mise en page différées après l'image (appareil, clavier, titre, ombre de la barre, largeur de la copie) | **aucun gain** (7,8 s contre 7,5 s) : la mise en page était due, pas doublée ⇒ **retiré** (83b0dc9aa) |

Le magasin local (`src/magasin/`) servait la première page de `lireTout` par l'en-tête `Range` seulement : il sert
maintenant aussi `limit=N` avec `offset` absent ou 0 (bornée à N lignes) ; une autre page part telle quelle
(F8 a relu ; `audit-magasin` K2 et G, rouges sur l'ancien code).

## Un vrai bug attrapé par la comparaison « mêmes chiffres » (corrigé avant la PR)

`creerFiltreSupprimes` (src/comptesSupprimes.js, retire les lignes des comptes supprimés) ne filtre pas une PAGE — reconnue
jusqu'ici par l'en-tête `Range` — car une page raccourcie fait croire à `lireTout` que la liste est finie. Avec la page
dans l'adresse, il raccourcissait les pages de 1 000 lignes ⇒ listes incomplètes prises pour complètes ⇒ au banc, les
annonces numérotées autrement. Trouvé par bissection, corrigé (`offset=` dans l'adresse = une page, passe intacte ;
un `limit=` seul reste filtré), `audit-comptes-supprimes` rouge sur l'ancien filtre.

## La preuve « identique à main » (même base, `ouverture.cjs` 11, `SANS_FREIN_11=1`, `TEXTE_11`, `LOG_LIGNES`, `CLES_11`)

- texte de Ventes prêt (8 s après) : identique, 96 lignes ;
- lignes servies par liste : identiques, 101 lectures distinctes (hors les lectures de bordereaux regroupées) ;
- numérotation : `vinted_annonce_numeros` (empreinte de chaque annonce → N°), `vinted_used_numeros`, `vrm_numeros_a_ecrire`
  identiques (pool 213, 48 fiches), deux passages chacun ;
- sous CPU ×4 + 4G lente, la branche garde ce même état ; **`main`, lui, finit ailleurs** (pool 56, N° max 173, autre
  empreinte), deux fois sur deux. ⚠️ Défaut PRÉEXISTANT de `main`, pas touché ici : le résultat de la numérotation au
  premier passage dépend de l'ordre d'arrivée des lectures (lectures lentes ⇒ autre état). À instruire à part (§5).

## Ce qui tient vraiment Ventes (profil et trace, chaud, CPU ×4)

- Le fil principal est occupé presque sans arrêt de 0 à ~7,5 s.
- **Recalcul de style : 2,5 s** sur 7,3 s de travail (66 recalculs ; ceux du document entier : 200 à 370 ms pour
  ~2 260 éléments). La mise en page elle-même : 85 ms. Le DOM est petit (~2 000 nœuds).
- La feuille de l'app : **`App-*.css` = 2,8 Mo, ~20 600 règles**, chargée d'un bloc. Expériences (copies de la dist,
  mesure seulement) : neutraliser les 55 ancres de `:has()` non restreintes ⇒ aucun gain ; neutraliser TOUS les
  `:has()` ⇒ aucun gain. Le coût est le NOMBRE de règles appliquées à chaque recalcul, pas `:has()`.
- À froid : 1,6 Mo de JS avant l'écran sur la 4G du banc (~8 s de transfert) : chantier de la découpe (R7).

**Les cibles (≤ 3 s) ne sont pas tenues.** Les deux leviers qui restent sont structurels : alléger / découper la
feuille de style par écran, et le JS du démarrage (découpe, R7). Rien n'a été tenté ici sur la feuille (elle touche
tous les écrans et les chantiers de style en cours).

## CI

Job « Vitesse d'ouverture (Ventes, non bloquant) » (`.github/workflows/verifier.yml`) : un second build, puis le
scénario 11 avec `SEUILS_11="copie=1000,chaud=3000,froid=3000"`. Non bloquant tant que les cibles ne sont pas tenues ;
les nombres sont dans le journal à chaque passage. Le rendre bloquant : retirer `continue-on-error` après trois verts.

## Restes nommés

- L'extension (`background.js`, lecture paginée ~l. 43390) a le même défaut `Range` ⇒ non compressé : pas touchée
  (F8 la note pour une prochaine version).
- `api/` : Node garde la compression avec `Range`, rien à faire.
- WebKit (Safari, l'iPhone) : le comportement `Range`/compression n'est pas mesuré ici.

## La feuille de style, lot A : les règles mortes (5 déc.)

**Ce qui a été retiré** : 562 règles CSS mortes dans 45 fichiers (`App-*.css` 2 853 474 → 2 817 154 octets ; toutes
les feuilles construites 4 042 845 → 3 984 930 octets, −58 Ko). Une règle est morte quand un jeton qu'elle EXIGE
(classe, id, `data-*`, hors parenthèses) n'est **ni dans le code** (`src/`, `index.html`, `public/`, nom construit
`'x-' + …` / `` `x-${…}` `` gardé) **ni dans le JS construit** (`dist/assets/*.js`, bibliothèques comprises : MapLibre),
et n'est pas un drapeau de racine `data-vrm-<m>` (`src/drapeauxRacine.table.js`). Outil : `scripts/css-regles-mortes.cjs`
(rapport ; `--retirer <fichier>` par postcss, un commit par fichier). Les classes d'un contrat de design (`audit-studio`,
`.sb-barre`) restent. Gardés exprès : les feuilles de l'accueil public (`styles-accueil-*`, `accueil/accueil.css`, 213
règles « mortes » au rapport) — leur page n'est pas dans le banc de captures, rien n'y a été retiré sans preuve.

**Preuve** : `scripts/bancs/css-identique.cjs` — 8 écrans (journée, ventes, annonces, achats, messages, stats, garage,
réglages) × 390 / 1512 × clair / sombre, mouvement réduit, écran AU REPOS (deux images de suite identiques), comparés au
pixel. Masqués, parce qu'ils changent d'une ouverture à l'autre du MÊME build : les heures affichées, la pastille « en
direct », les ronds de l'en-tête (liseré de 1 à 4 niveaux). Chaque capture a sa base neuve, l'heure des lignes FIXE
(la base du banc la refabriquait à chaque lecture : depuis la veille de `main`, l'écran se relisait pendant la capture —
« clair » rendu sombre, N° décalés). Après la fusion de `main` du 5 déc. : `main` deux fois ⇒ 30/32 identiques, Réglages
1512 diffère de 3–4 pixels (écart max 2 niveaux, 416,116) d'une ouverture à l'autre ; lot A contre la 2e ouverture de
`main` : **32/32 identiques au pixel**. Contre-épreuve : la règle vivante `.n-groupe` retirée de la feuille construite ⇒
Ventes rouge aux 4 vues (93 000 à 161 000 pixels, écart jusqu'à 255). Avant la fusion : `main` 32/32 contre lui-même et
contre lot A. Et sur le code fusionné, les 562 règles retirées sont toujours mortes (775 mortes avec les feuilles de
`main`, 213 après = 562).

**Mesure (scénario 11, Ventes, 390 tactile, CPU ×4, 4G lente ; médianes de 5)** : à froid 17,0 → 16,8 s ; chaud
11,2 → 11,2 s ; recalcul de style (trace de la 2e ouverture à chaud) 5,9 → 5,4 s. **Dans le bruit** : 562 règles sur
~28 900 (2 %) ne changent pas le coût du recalcul. Le levier est le lot B (ne charger que la feuille de l'écran : mesuré
au plafond −35 % de style sur Ventes).

## La feuille de style, lot B / B' : ce qui a été mesuré, et pourquoi c'est arrêté (5 déc.)

**B (une feuille par écran) — pas fait, mesuré** : sonde « chaque sélecteur de chaque fichier source contre le DOM au repos
des 8 écrans » — Ventes se sert de 84 fichiers sur 366 ; les fichiers propres à UN écran sont peu nombreux (Ventes 3,
Réglages 39…). Sur 221 feuilles du morceau App, 39 seulement sont importées uniquement depuis des morceaux à la demande ;
les 182 autres le sont par des composants DU morceau App (les sortir = rendre ces composants paresseux). Et surtout :
**le coût n'est pas le nombre de règles de classe**. Expérience (copies de la dist, Ventes chaud, trace, médiane de 3) :
retirer les 13 449 règles non servies à clé de CLASSE ⇒ style −8 %, écran prêt inchangé ; retirer les 4 418 règles non
servies à clé LARGE (balise, attribut, `*`, pseudo seul) ⇒ style −27 %, prêt −7 %.

**B' (les règles à clé large, une famille par PR)** : le relevé « coût par sélecteur » de Chrome (`TRACE_CAT=
disabled-by-default-blink.debug,disabled-by-default-devtools.timeline.selector-stats`, banc `ouverture`, scénario 11)
montre un coût **étalé** : les 50 sélecteurs les plus chers = 41 % du temps de correspondance, 500 = 81 %. Par famille :
sujet universel (`*`, `:where(*)`) 32 %, balise en fin 25 %, `::selection` 11 %, `> :not()/:nth` 11 %, `:has(…)` nu 6 %,
`[class*=]/[style*=]` 3 %. Une règle à sujet universel est essayée sur CHAQUE élément (~18 000 par ouverture de Ventes) ;
la rendre bon marché demande la classe de l'élément visé (souvent dans le JSX), règle par règle.
B'1 (#1781, `::selection` : 4 règles → 2, résultat identique) : essais −33 %, recalcul total dans le bruit (le style tire
de 2,9 à 4,7 s d'une ouverture à l'autre du même build). **Arrêté sur décision du coordinateur** : chaque famille gagne
moins que le bruit de mesure. Si on y revient : prendre le compteur d'essais de selector-stats comme mesure
déterministe, et viser les centaines de sujets universels ensemble (le −27 % ne vient que de leur somme).

**Outils laissés** : `scripts/css-regles-mortes.cjs` (rapport, `--retirer`), banc `css-identique` (pixels ; `STYLES=1` :
style calculé de chaque élément, `::selection`/`::before`/`::after` compris ; base neuve et heure fixe par capture ; écran
au repos), banc `ouverture` (`TRACE`, `TRACE_CAT`).
