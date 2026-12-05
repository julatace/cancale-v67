# 5 déc. 2026 — « VRM prêt pour des milliers de vendeurs » : le CLIENT (app) et l'extension

Chantier lancé par le coordinateur sur la décision de Julien (« structure et architecture
irréprochables »). Trois sessions : R8 la base, R6 le serveur, **celle-ci le client (src/) et la
charge réseau de l'extension**. Branche `claude/recettes-a-distance` (après la fusion de #1708).

## 1. Ce qui a été MESURÉ (rien d'estimé sans le dire)

### Extension installée, au repos — `node scripts/mesure-charge-extension.cjs`
Le VRAI `background.js` dans un vm, un vendeur connecté, un onglet vinted.fr, une heure d'alarmes
jouée avec leurs vraies périodes (`PERIODES`), une ligne `main` de la taille mesurée en base le
15 sept. (≈ 197 Ko, contenu inventé). Le plancher : ce qu'un vendeur coûte quand il ne se passe RIEN.

| | avant | après (ce lot) |
|---|---|---|
| requêtes Supabase REST / h | 348 | 348 |
| octets reçus de Supabase / h | **254 Ko** | **28 Ko** |
| dont `vrm_reglages_auto` | 248 Ko (70 lectures entières) | 22 Ko (6 entières + 64 sondes de ~30 o) |
| vrm.center/api / h | 17 (`favoris`) | 17 |

Les requêtes les plus fréquentes (après) : `vrm_repub_programme` 120/h (l'index léger `attentes`,
~12 o — la programmation de republication doit partir à l'heure), `main` 74/h (projections de
quelques clés, 2,6 Ko/h), `vrm_reglages_auto` 70/h (sondes), `vrm_blocked_accounts` 18/h.

### App ouverte — banc `scripts/bancs/charge-navigateur.cjs` (somme de 4 écrans : Ma journée, Ventes, Bordereaux, Messages)

| | avant | après (ce lot) |
|---|---|---|
| onglet CACHÉ, lectures/min | **9,4** (Ma journée seule : 31 en 10 min) | **1,2** (3 en 10 min) |
| visible sans geste depuis 10 min | 21,8 | 14,9 |
| visible au repos | 43,5 | 43,1 |
| ouverture (20 s) | 518 | ~530 |

L'inventaire complet des relectures (fichier:ligne, période, projection, pause onglet caché) a été
fait le 5 déc. ; les plus grosses par ordre d'égress probable :
1. la veille (`tempsReel.js`, `requeteVeille`) : toutes les **15 s** tant que le temps réel n'a pas
   fait ses preuves (sinon 2 min), fenêtre **glissante de 10 min** (chaque lecture rend toutes les
   lignes écrites dans les 10 dernières minutes, pas seulement les nouvelles) ;
2. `main` relue ENTIÈRE (`select=owner,data`) à chaque changement de `rev` vu par `relireNuage`
   (60 s + retour sur l'onglet) — toute écriture d'un autre appareil ou de l'extension ;
3. présences / appareils de la porte « Agir » (45 s / 120 s) — **ne dormaient pas onglet caché**
   (corrigé ici) ;
4. les grosses lignes de moisson relues sur changement (`harvest_*_listings` ~300 Ko par compte,
   commandes par la route à ETag) ;
5. `LigneFraicheur` (~7 requêtes toutes les 5 min), mails de vente (30 j), jauges.

### Bundle de départ (`npm run build`)
Coquille de démarrage `index-*.js` : **106 Ko (35 Ko gzip)**. Le gros morceau `App-*.js` :
**2,96 Mo (965 Ko gzip)**, chargé après la coquille ; 444 morceaux au total ; les langues
(~1 Mo chacune, 280 Ko gzip) et maplibre (1 Mo) sont à la demande. `src/App.jsx` : 37 130 lignes,
32 écrans déjà sortis dans `src/ecrans/` (outil `scripts/decouper-app.cjs`).

## 2. Ce qui a été CORRIGÉ dans ce lot (chaque correctif prouvé)

1. **La ligne des réglages relue par sonde `rev`/`at`** (extension, `lireClesReglagesAuto`) :
   toutes les écritures de `vrm_reglages_auto` (app et extension) passent par comparer-et-échanger
   et montent `data.rev` ; `at` est daté. Sonde de ~30 octets ; mêmes valeurs, même compte VRM,
   moins de 10 min ⇒ les `cles` rangées dans `chrome.storage.local` (jamais une variable de module,
   loi §4.9). Sonde ratée ⇒ `null` (« pas su » : les moteurs ne font rien). Ligne sans `rev` ⇒ jamais
   de cache. **−90 % d'octets** pour une extension au repos.
   Preuve : `scripts/audit-reglages-auto-cache.cjs` 10/10 ; sur `origin/main` 2 rouges ; mutations
   (comparaison `rev`, compte VRM, sonde ratée, garde « sans rev » à l'écriture) toutes rouges.
   Extension **5.548.0** (numéro attribué par le coordinateur ; 5.547.0 est partie à #1731).
2. **Les relectures toujours montées dorment onglet caché** (`relireSiVisible`,
   `src/rythmeLectures.js`) : présences et appareils de la porte « Agir » (App.jsx, `SourceAgir`),
   la ligne de l'ordinateur (Ma journée), les comptes en vérification, les nouveaux favoris, la
   jauge d'actions. Même règle que le reste (`rythme().doitLire` : rien caché, ×5 sans geste) ; au
   retour sur l'onglet, la relecture sautée part tout de suite ; les lectures sur événement
   (temps réel, message de l'extension, geste) sont inchangées.
   Preuve : `audit-rythme-lectures.cjs --prouve` (tests 8–11 + mutation « minuteur visible qui lit
   caché ») ; banc `charge-navigateur` : caché 9,4 → 1,2 lectures/min.

## 2 bis. Suite du 5 déc. (décisions du coordinateur appliquées)

3. **Signal de travail de l'extension** (décision 4) : les trois lignes que chaque tic de 30 s relisait pour savoir s'il
   y a du travail (`main`, `vrm_repub_programme`, `vrm_reglages_auto`) portent déjà une version (`rev` monté par tout
   comparer-échanger, `updated_at`, `at`). UNE lecture scalaire de leurs versions par réveil (`versionsLignesTravail`,
   partagée 3 s, oubliée dès que l'extension écrit elle-même une de ces lignes) ; une ligne n'est relue que si SA version a
   bougé (`avecVersionLigne`, rangement `chrome.storage.local` par compte VRM, 10 min, ≤ 2 Mo). Versions pas lues ⇒ la
   lecture d'avant. Aucun déposant n'a eu à changer (pas de nouvelle ligne à tenir à jour).
   Mesure : extension au repos **348 → 232 requêtes/h** ; index des republications 120 → 6/h ; `main` 74 → 16/h ;
   réglages 70 → 6 lectures/h. Octets 28 → 42 Ko/h (la lecture des versions rend 3 petites lignes) — toujours loin des
   254 Ko/h d'avant ce chantier. Preuve : `audit-signal-travail.cjs` (9 contrôles, rouge sur `origin/main`, mutations :
   version ignorée, compte VRM ignoré, ligne sans `rev` rangée, mémo sans fin, « versions pas lues ⇒ rangement »,
   écriture propre ignorée — toutes rouges) ; `audit-reglages-auto-cache.cjs` adapté (10/10).
4. **« Une seule sonde » côté app** : la veille signale aussi `main` (`nuage`), `presence_*` (`presence`) et
   `ext_appareil_*` (`appareil`) — `meta->>atMs` ajouté à sa lecture ; les sondes périodiques qu'elle couvre se taisent
   tant qu'elle a répondu depuis moins de 5 min (`veilleVivante`) et relisent sur SON signal (`relireSiVisible(…, {
   signal })`) : ventes (coque et écran), nuage, version de numérotation, présences et appareils de la porte Agir,
   ligne de l'ordinateur, jauges. Veille muette ⇒ elles reprennent seules. Veille : 15 s quand on touche l'écran (Julien,
   25 nov.), 30 s après 2 min sans geste, 2 min avec temps réel prouvé.
   Banc `charge-navigateur` (4 écrans) : visible 43,5 → 21,5 lectures/min, inactif 21,8 → 11,9, caché 9,4 → 1,2.
   Plafonds du banc (3 et 1 par écran) toujours dépassés (~5 et ~2,7) : tenables seulement avec le temps réel — choix
   demandé au coordinateur (banc avec temps réel simulé, ou plafond « veille + 1/min »).
5. **Favoris de Ma journée** (décision 6) : relus entiers seulement si leur version a changé (`versionsFavoris`) — une
   projection ne gagnait rien (la liste des notifications EST la ligne).

## 2 ter. Banc `charge-navigateur` remis au vert PAR LE CODE (décision 7 du coordinateur)

Deux scénarios dans le banc (`BANC_SCENARIOS=prouve,coupe`) : « temps réel prouvé » (Realtime simulé par
`routeWebSocket`, plafonds d'origine 3/min visible et 1/min sans geste, inchangés) et « temps réel coupé » (la veille
sonde seule : plafond « veille + 1/min » visible et sans geste). Aucun plafond baissé, aucun banc affaibli.

Ce qui a été corrigé (chacun mesuré au banc avant/après) :
- **E-mails de vente** (`useMailsVente`, `useVentesEmailFraiches`, 2 min) : signal `ventesmail` (`email_sale_*`, le serveur
  estampille `updated_at`) ; minuteur seulement veille muette.
- **Ligne de fraîcheur** (`LigneFraicheur`, ~7 requêtes toutes les 5 min) : relue sur les signaux de ce qu'elle lit
  (ventes, achats, annonces, appareil, état des comptes, diagnostic, transporteurs, comptes), 4 s après, au plus une
  fois par minute ; minuteur seulement veille muette (`relireSiVisible` accepte une LISTE de familles).
- **Comptes bloqués** (`compteBloqueEtat`, 5 min, `setInterval` qui tournait même sans geste) et **liste des comptes**
  (5 min) : signaux `etatcompte` et `comptes`. La veille lit désormais `meta->>majAt` (seule date de
  `panel_comptes_etat` et `panel_diag_capture`) ; une ligne sans `majAt` garde EXACTEMENT sa version d'avant (aucun signal
  rejoué au déploiement). Le profil d'un compte déjà connu ne relit rien (l'extension le recapte à chaque passage).
- **Veille vivante avec temps réel** : la sonde ralentit à 2 min × 5 sans geste (10 min) ; la veille restait « vivante »
  5 min seulement ⇒ les sondes couvertes reprenaient. Prise jointe et prouvée ⇒ vivante 15 min (`noterRealtimeVivant`) ;
  prise coupée ⇒ 5 min, aussitôt.
- **Onglet caché** : le minuteur de 15 min des prix des ventes récentes (preuves de vente, 3 lectures) tournait caché ⇒
  `relireSiVisible`. Caché : 0 lecture sur les 4 écrans.
- **Doublons à l'ouverture** : (1) le magasin de lignes relançait une lecture large identique quand une écriture
  périmait le groupe pendant le vol (`lbc_accounts`, `lbc_listings…`) ⇒ la relecture part APRÈS celle en vol (au plus
  1,5 s d'attente, une vieille lecture lente ne retient jamais la neuve), une seule pour tous (`audit-magasin` E2,
  mutation prouvée) ; (2) la publication de `widget_stats` : passages en file, le plus neuf gagne.
- **Présences sur Messages** : l'empreinte de l'extension porte la minute (`signatureExt`) ⇒ la revérification de
  Messages (30 s) relisait les présences chaque minute. La porte « Agir » compare l'empreinte sans la minute.

Résultat (4 écrans, lectures/min, somme) — `origin/main` 16d5c131d → ce lot :

| | temps réel prouvé | temps réel coupé (dont veille) |
|---|---|---|
| visible au repos | Ma journée 8,2 → **1,3** ; Ventes, Bordereaux, Messages **0,9** | Ma journée 11,4 → **2,7** (veille 2,2) ; chacun **2,7** |
| sans geste depuis 10 min | Ma journée 5,9 → **0,2** ; les autres **0,2–0,3** | Ma journée 6,0 → **0,3** ; les autres **0,3–0,4** |
| onglet caché 10 min | Ma journée 31 lectures → **0** ; les autres **0** | **0** |
| doublons en vol à l'ouverture | — | `lbc_accounts` → **aucun** |

Preuves : rouge sur `origin/main` (les deux scénarios, Ma journée : 7 contrôles rouges) ; rouge par MUTATION
(`veilleVivante` rendue toujours fausse : prouvé 7,3/min visible, coupé « autres » 6,7/min) ; vert sur ce lot (4 écrans × 2
scénarios, 254 s). En CI : `charge-navigateur@SCENARIOS=prouve` (part 2) et `@SCENARIOS=coupe` (part 3) —
`ci-controles.py --diff origin/main` : trois ajouts, rien de retiré.

**Correctif du 5 déc. (CI rouge sur `audit-compte-bloque` E4)** : le signal de travail rangeait une ligne ABSENTE
(version « absente ») ; l'app crée `main` sans `rev` (le choix « pause » d'un compte bloqué) et, dans le même réveil
(mémo des versions, 3 s), l'extension relisait la valeur « absente » rangée : SA pause n'était pas vue et l'arrêt
« modération » répondait à sa place. Une ligne absente n'est plus jamais rangée (`avecVersionLigne`) ;
`audit-signal-travail` 10 (rouge sur l'ancien fond). Zips régénérés (5.548.0).
⚠️ J'avais classé à tort `audit-compte-bloque` « rouge aussi sur main » : il était vert sur `main`.

⚠️ Constaté, PAS corrigé ici (rouge aussi sur `origin/main` 16d5c131d, donc antérieur) : `scripts/bancs/deux-appareils.cjs`
(hors CI) — « B : son mode sombre est en base — false » après un PATCH en conflit puis un PATCH réussi. À instruire à
part (le mode sombre par défaut du 25 nov. contre la fixture `vinted_dark: false` ? ou une vraie perte à la fusion).

## 3. Ce qui casse en premier à 1 000 / 5 000 vendeurs (projection, à revoir avec R8/R6)

Hypothèse : chaque vendeur a l'extension ouverte 24 h/24 et un onglet de l'app visible 8 h/jour
(~650 requêtes/h visible, l'inventaire du 5 déc. donne 700–900/h sur Ma journée).

| | 1 000 vendeurs | 5 000 vendeurs |
|---|---|---|
| extension, requêtes REST | ~97 /s | ~480 /s |
| app visible, requêtes REST (moyenne jour) | ~60 /s | ~300 /s |
| extension, égress/mois (au repos, après ce lot) | ~20 Go | ~100 Go |
| même chose AVANT ce lot | ~180 Go | **~900 Go** |
| sockets temps réel (1 par onglet ouvert) | ≤ 1 000 | ≤ 5 000 |

À vérifier sur la page tarifs Supabase du jour (ordres de grandeur connus : Pro = 250 Go d'égress
inclus, ~500 connexions temps réel simultanées incluses, le reste facturé ; pas de quota de
requêtes, mais le calcul/pool de connexions de l'instance) :
1. **Les connexions temps réel** cassent d'abord : une socket par onglet ouvert.
2. **Le débit REST** (~800 req/s à 5 000) demande une instance plus grosse que la plus petite ;
   la moitié vient de l'extension au repos (sondes toutes les 30 s).
3. **L'égress** tient après ce lot pour l'extension ; côté app, `main` entière et les moissons
   relues sur changement restent les gros postes (non mesurés en octets ici).

## 4. Ce qui demande une DÉCISION (rien n'a été changé)

1. **La veille de l'app à 15 s sans temps réel** (240 lectures/h par onglet) : passer à 30 s, ou
   ne garder que le temps réel + 2 min. C'est la fraîcheur affichée qui change (« vendu » vu en
   15 s ou en 30 s).
2. **La fenêtre glissante de 10 min de la veille** : la rendre incrémentale (depuis la dernière
   ligne vue) diviserait ses octets, mais `updated_at` est posé par l'horloge du NAVIGATEUR qui
   écrit (`withOwner`) : un appareil en retard d'horloge écrirait « dans le passé » et ne serait
   plus vu. Il faut soit une date posée par la BASE (déclencheur, côté R8), soit garder la fenêtre.
3. **`main` relue entière à chaque changement** : la relire par clés changées (projection) demande
   de savoir QUELLES clés ont changé (un registre de versions par clé dans `main`, ou des lignes
   séparées). Chantier de structure, à décider avec R8.
4. **Les tics de 30 s de l'extension** (`vrm-relais`, 30 tâches) : la plupart relisent une ligne
   pour savoir s'il y a du travail. Un « signal de travail » unique (une ligne par vendeur, ou le
   temps réel côté extension) remplacerait ~250 requêtes/h par vendeur au repos. Touche toutes les
   files : à décider.
5. **Le gros morceau `App-*.js` (965 Ko gzip)** : chaque découpe se fait avec
   `scripts/decouper-app.cjs` + comptage des écrans montés avant/après (loi §4.11) + captures ; non
   fait dans ce lot (risque d'écran disparu sans erreur, et R6/R8 touchent aussi App.jsx en
   parallèle). À planifier écran par écran, une PR par écran.
6. **`useNouveauxFavoris`** lit `harvest_<uid>_notifications` et `_favoris_archive` ENTIÈRES
   (`select=owner,data`) toutes les 30 min sur Ma journée (dort maintenant onglet caché) : la
   projeter demande de lister les champs que `lireFavorisVinted` lit vraiment.

## 5. Outils laissés
- `scripts/mesure-charge-extension.cjs [--heures N] [--json f]` : la charge d'une extension au repos.
- `scripts/bancs/charge-navigateur.cjs` (existant) : la charge de l'app ; ⚠️ il était déjà ROUGE
  sur `main` avant ce lot (plafonds « visible ≤ 3/min », « inactif ≤ 1/min », et un doublon
  `lbc_accounts` à l'ouverture de Ma journée, présent sans ce lot) — non masqué, non affaibli.
