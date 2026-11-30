# 30 nov. — Diagnostic STRUCTUREL : comment les données circulent à l'ouverture (branche `claude/structure-donnees`)

Julien : « c'est lent, pas fluide, les données doivent beaucoup mieux circuler » ; il accepte qu'on revoie la STRUCTURE.
Ce document est un **diagnostic mesuré et un plan**. Il ne contient **aucun code de production**. Un autre chantier
(`claude/vitesse-5b`) optimise en parallèle au cas par cas (lectures IndexedDB parallèles, Ma journée figée, preuve de
vente lue une fois) : les lots ci-dessous se rebasent après lui et ne le contredisent pas.

## 0. Comment c'est mesuré (refaisable)

- Build `origin/main` f06ed6d9e : minifié (`vite build`) et lisible (`VRM_SANS_NOMS=1 vite build --minify false`).
- Banc `scripts/bancs/iphone-rapide.cjs`, `ETAPES=demarrage` : 390 × 844 tactile, CPU ×4, 4G 150 ms / 9 Mbit/s,
  base **inventée** `_base-volume` (7 comptes, 1 200 annonces, 1 500 ventes, 800 achats ; aucune `fx/`, rien de réel).
  Froid = appareil neuf ; chaud = 2ᵉ et 3ᵉ ouvertures (service worker actif).
- Ajouts JETABLES (dans une copie du banc, hors dépôt) : une sonde posée avant l'app qui date chaque requête
  IndexedDB (`open`, transactions, `get/getAll/put/delete`), chaque `Response.json()` de la base, chaque
  `localStorage.getItem/setItem` (par clé), chaque validation React ; `RENDUS=1` (rendus par composant, build lisible),
  `PROFIL=` (profil CPU de l'ouverture chaude), `_mesure-demarrage.cjs DETAIL=`. Pour la refaire : ajouter
  `await ctx.addInitScript({ path: SONDE })` après `addInitScript(jalons)` et lire `window.__idbLog`, `__jsonLog`,
  `__lsLog`, `__commitsT` après le calme (le script de la sonde est décrit au §1.4, 40 lignes).
- Machine partagée (charge 2 à 3) : un écart de ±1,5 s entre deux passes du même build est normal ; les chiffres
  ci-dessous sont des fourchettes sur 4 passes (2 minifiées, 2 lisibles — le lisible est ~15 % plus lent).

## 1. La chronologie de l'ouverture

### 1.1 Les jalons (ms depuis la navigation, 390 px, ×4)

| | 1re peinture | coque (barre d'onglets) | 1re lecture base | données de la coque là (`manques` vide) | chiffres d'Aujourd'hui | **écran utile** |
|---|---|---|---|---|---|---|
| **froid** | 860–1 300 | 4 600–5 000 | ~3 700–4 400 | 7 100 | **11 000–11 300** | **7 400–7 500** |
| **chaud** | 890–2 200 | 2 350–4 200 | ~2 400–3 400 | 5 100–5 800 | **6 300–8 700** | **8 600–10 400** |

### 1.2 Pourquoi le froid « est plus rapide » que le chaud : ce n'est pas le même jalon

**Au chaud, TOUT arrive plus tôt** — coque −1,5 à −2,5 s, chiffres −2,5 à −4,5 s — **sauf « l'écran utile »**.
La raison est la règle de `src/AttenteEcran.jsx`, pas la vitesse :

- **Froid : aucune copie d'écran à montrer.** L'écran vrai est monté dès que la coque a ses comptes et son nuage
  (`attente:` vide à 7,1 s) et se déclare « prêt » 0,3 s plus tard (7,4 s) **avec ses sections encore en lecture**
  (les chiffres n'arrivent qu'à 11 s, 3,5 s APRÈS « prêt »). L'œil voit un écran qui se remplit.
- **Chaud : une copie inerte est montrée** (dès ~1 s). L'écran vrai reste caché derrière tant que son premier écran
  n'est pas COMPLET (`tetesJourneeEnLecture` : « À faire » de la cloche, suivis, bordereaux), au plus 6 s après ses
  données. Mesuré : les données de la coque sont là à 5,1–5,8 s, les chiffres à 6,3–8,7 s, et la copie ne cède qu'à
  8,6–10,4 s : **3 à 5 s où l'écran vrai existe, caché, et se re-rend** en attendant la cloche.
- Et le chaud fait **plus de travail avant « prêt »** parce qu'il attend plus de choses : 134 lectures avant « prêt »
  (froid : 110), **5,9 à 7,1 s de tâches longues** avant « prêt » (froid : 3,2 à 3,5 s), 37 validations React (froid : 23),
  plus l'IndexedDB (§1.4).

⇒ Comparer froid et chaud sur « écran utile » compare un écran partiel à un écran complet. **Le bon jalon commun est
« premier écran complet et vrai »** : froid ≈ 11 s, chaud ≈ 8,6–10,4 s. Le chaud est donc bien plus rapide, mais
pas de beaucoup : **le coût dominant n'est ni le réseau ni le JS téléchargé, c'est le fil principal saturé** (§1.5).

### 1.3 Le réseau (base) — chaque requête

| | lectures | Ko | avant « prêt » | même ligne relue | ids exacts relus | 1re lecture |
|---|---|---|---|---|---|---|
| froid | 150 | 4 035 | 110 / 915 Ko | 45 lignes sur 164 · **70 lectures en trop** | | ~4 s |
| chaud | 146 | 522 | 134 / 506 Ko | 30 lignes sur 153 · **47 lectures en trop** | | ~2,4–3,4 s |

- **Les identiques strictes** (même adresse) ne sont que 9–14 : `lecturesPartagees.js` les fusionne déjà (fenêtre 2 s).
- **Le vrai doublon est la MÊME LIGNE lue sous des PROJECTIONS différentes**, par des endroits différents du code — ce
  que la fusion par adresse ne peut pas voir. Chaud, une ouverture :
  - `vc_listings` **×7–8** (`cap`, `id`, `ventes,liens`, `items,liens,capturedAt`, `…,complet`, `ids,liens`, `owner,items,…`) ;
  - `vc_ventes` ×5–6, `lbc_accounts` ×4–5 (dont un `select=data` entier), `ebay_orders` ×4–5, `ebay_listings` ×3–4,
    `lbc_listings` ×3–4, `vinted_lbc_posted` ×3, `panel_accounts_off` ×3 ;
  - 7 lignes `panel_*` / `vinted_listing_dates` lues ×2 à ~1,5 s d'écart (une fois en lot `id=in.(…)`, puis seules) ;
  - `email_track_*` ×3 (trois filtres sur la même famille, au même instant : 116 + 20 + 2 Ko) ;
  - `vinted_accounts` et `vrm_blocked_accounts` relus ×2 (à 2,4 s puis 10–13 s).
- Les octets ne sont PAS le problème au chaud (522 Ko, dont 116 Ko d'`email_track_*`, 108 Ko de `vinted_item_details`,
  93 Ko de `main`). Au froid, 1,8 Mo de commandes `orders_*` (une lecture) et 560 Ko de dressings.
- **Aucune lecture ne part avant la coque React** (1re à ~2,4 s au chaud) : la session est pourtant dans
  `localStorage` dès 0 ms.
- **Le fil principal retarde chaque réponse** : entre l'arrivée de la réponse au réseau et la résolution de son
  `json()` dans la page, médiane **~1,0 s** au chaud (p90 2 s, max 2,8 s) ; froid médiane 0,46 s. Une réponse
  servie en 150 ms est donc « reçue » 1 s plus tard parce que le fil est occupé à re-rendre.
- `fetch` traverse **8 couches** posées sur `window.fetch` (`porteHorsLigne`, `jetonFrais`, `comptesSupprimes`,
  `lectureBornee`, `lecturesRecentes`, `lecturesPartagees`, le mémo d'App.jsx, la garde d'abonnement) : ~0,45 s de
  fil inclusif au profil chaud ×4. Chacune est une règle juste ; c'est leur forme (intercepter le réseau au lieu
  d'avoir un endroit où passent les données) qui est le symptôme.

### 1.4 IndexedDB et localStorage

Trois bases IndexedDB différentes s'ouvrent au démarrage (`vrm-copies-ecrans`, `vrm_copies`, `vrm-gestes`) :

| chaud (une ouverture) | mesuré |
|---|---|
| ouverture de `vrm_copies` | 0,77–0,87 s (à 2,7–3,6 s) |
| transactions de lecture `vrm_copies/lignes` | 6, cumul **4,8–5,9 s**, la plus longue 1,1–2,6 s |
| transactions d'écriture `vrm_copies/lignes` (rangement) | 3, la plus longue **1,5–3,0 s**, pendant l'ouverture (6,5 → 11,6 s) |
| `delete` sur `vrm_copies/lignes` | 6, cumul 2,6–6,3 s |
| copies d'écrans (`vrm-copies-ecrans`) | 7 lectures, cumul 2,9–3,3 s, puis une réécriture (0,5 s) |
| froid : `put` de 41 lignes | cumul 3,9 s |

(Les durées IndexedDB incluent l'attente du fil : une transaction « dure » tant que la page n'a pas traité son
`success`.) `vitesse-5b` parallélise déjà ces lectures ; le point STRUCTUREL est autre : la copie de l'appareil est
**une deuxième source** que chaque famille consulte à sa façon (`lireAvecCopie` puis versions), pas la source affichée.

**`localStorage` comme chemin de lecture des rendus** (clés comptées pendant UNE ouverture chaude) :

| clé | `getItem` | octets relus |
|---|---|---|
| `vinted_account_labels` | **26 000–26 600** | (vide dans le banc ; chez Julien, un `JSON.parse` à chaque fois) |
| `vrm_numerotation` | 500–1 170 | |
| `vrm_numero_ecrit` | 450–880 | |
| `vrm_session` | 415–790 | 130–250 Ko |
| `vinted_annonce_numeros` | 53 | **2,7 Mo** (~51 Ko relus et re-parsés à chaque fois) |
| total | **28 000–33 000** | 4–6 Mo |

`load(k, d)` (App.jsx l. 4827) fait `getItem` + `JSON.parse` à chaque appel ; il est appelé dans des fonctions par
ligne (`accName(acc)`, `nomCompte(uid)` : 42 endroits du code lisent `vinted_account_labels`) exécutées à chaque rendu. Au
profil chaud, `load` coûte ~130 ms de fil à lui seul AVEC une clé vide — plus chez lui.

### 1.5 Le fil principal et React

Profil chaud ×4 (build lisible), de la navigation à « prêt » : ~8,1 s échantillonnées, **React 5,6 s**, dont :

- `Comptabilite` (le moteur de Ma journée et de 6 écrans) **1,9 s inclusif**, **~20 rendus** avant « prêt », presque
  tous cachés derrière la copie ; `SectionJournee` 0,6 s (12 rendus) ; `journeeGelee` 0,6 s ;
- validations / effets de React ~3,8 s (parcours d'un arbre de ~4 000 nœuds à chaque validation) ;
- `AppCoeur` **15 rendus** avant « prêt » au chaud. À chaque rendu, toute la coque est re-rendue : `BarreOnglets`,
  `TetePage`, `ActionsCoque`, `PastilleProfil`, `AvatarCompte`… **~30 rendus chacun** pour 37 validations ;
  `Icon` ~300, `MorceauSur` ~320.

Taille des composants (comptée dans le source) :

| composant | lignes | `useState` | `useEffect` | `useMemo` | effets qui lisent la base | écouteurs d'évènements |
|---|---|---|---|---|---|---|
| `AppCoeur` (App.jsx 31 888–37 197) | 5 310 | 103 (+10 `useStateCle`) | 130 | 14 | **36** | 50 |
| `Comptabilite` (Comptabilite.jsx 6 552–fin) | 26 940 | **316** | 230 | 232 | **76** | 35 |

Bus d'évènements : 93 écouteurs `vrm:save`, 64 `vrm:ext`, 34 `storage`. **Une donnée qui change = un évènement
global = chaque abonné relit `localStorage` et pose son état = un rendu d'`AppCoeur` ou de `Comptabilite` entier.**

### 1.6 Réponses directes aux questions

- **Combien de fois chaque ligne `app_data` est lue au démarrage** : 153–164 lignes/familles distinctes ; 30–45
  lues plus d'une fois ; record `vc_listings` ×7–8 (chaud et froid).
- **Combien de rendus de l'arbre racine** : 23 validations (froid) · 36–37 (chaud) avant « prêt » ; 56–82 jusqu'au
  calme ; `AppCoeur` 15 rendus au chaud.
- **Combien de `useEffect` de données concurrents** : 36 dans `AppCoeur` + 76 dans `Comptabilite` qui lancent une
  lecture (≥ 112 sources indépendantes, sans compter les 29 modules `src/*.js` qui parlent à `rest/v1`) ; entre 3 et
  7 s au chaud, ~100 lectures partent en 3 s.
- **Ce qui retient l'écran réel au chaud** : la copie attend le premier écran complet ; la dernière pièce est la cloche
  (« À faire », `notifsLus`), qui attend les dressings, les boîtes et les ventes de 7 comptes, puis 6 lectures et le
  cycle — sur un fil où chaque réponse attend ~1 s son tour.

## 2. La circulation des données aujourd'hui

```
            ┌───────────── Supabase app_data (≈160 lignes lues) ─────────────┐
            │                                                                 │
  8 couches sur window.fetch  (mémo 2 s, filtre supprimés, garde, borne…)    │
            │                                                                 │
   ┌────────┴────────┬─────────────────┬──────────────────┬────────────────┐  │
 AppCoeur (36 effets) Comptabilite (76)  écrans à la demande  29 modules src/*.js
   │ chacun : SA projection, SA copie IndexedDB (vrm_copies), SON état React
   │
   └─► localStorage (231 SYNC_KEYS = ligne `main`) ─► `load()` à chaque rendu (30 000×)
           ▲                                   │
           └── `save()` ─► `vrm:save` (93 écouteurs) ─► chacun relit et repose son état ─► re-rendu global
```

**Combien de sources de vérité pour une même notion** (exemples mesurés) :

| notion | sources lues à l'ouverture |
|---|---|
| annonces Vestiaire | `vc_listings` sous 7–8 projections (7–8 lecteurs), + copie IndexedDB, + état de chaque lecteur |
| comptes Leboncoin | `lbc_accounts` ×4–5 (dont `select=data`), + `panel_accounts_off`, + états locaux |
| commandes eBay | `ebay_orders` ×4–5 (capturedAt seul, orders, orders+complet…) |
| comptes Vinted | `vinted_accounts` (table) ×2, `vrm_blocked_accounts` ×2, `vinted_accounts_hidden`, `vrm_comptes_supprimes`, `vrm_comptes_lies`, `vrm_comptes_copie` (localStorage), `vinted_account_labels` lu 26 000× |
| colis / suivis | `email_track_*` ×3 filtres + `panel_colis_*` ×2 + cloche + Ma journée |

Les écrans qui relisent ce qu'un autre a lu : la cloche de la coque, Ma journée (`prechargerTetes`), Ventes, Colis et
Annonces lisent chacun dressings, ventes Vestiaire/Leboncoin et eBay ; la règle « une seule règle, un seul
propriétaire » (§5 CLAUDE.md) est tenue pour les CALCULS publiés (`vrm_colis_aposter`…) mais **pas pour les
LECTURES** : chaque calculateur relit sa matière première.

**Ce qui pourrait être un seul magasin** : toutes les lignes `app_data` lues par l'app (≈160) et les 231 clés de
`main`. Elles ont déjà une identité (`id`), une version (`meta->>capturedAt`, `data.rev`, `updated_at` via
`harvestTs`) et une copie d'appareil (IndexedDB). Il manque UN endroit qui les tienne en mémoire, les serve à tous,
et notifie par clé.

## 3. Les changements structurels, classés par gain

Les gains sont estimés depuis les mesures du §1 (390 px, ×4, chaud sauf mention). Ils ne s'additionnent pas
exactement : ils attaquent tous le même fil saturé.

### S1 — Un magasin de données unique, local d'abord (le changement de fond)

**Quoi.** Un module `src/magasin/` (sans React) qui tient en mémoire chaque ligne lue, par id :
`{ etat: undefined | null | valeur, version, source: 'appareil'|'serveur', lu, complet }`.
- Au démarrage, il charge en UNE transaction IndexedDB les lignes gardées (une seule base, `getAll` par famille) et
  sert immédiatement ces valeurs marquées `source:'appareil'` (« pas relu », comme `etatCopies` aujourd'hui).
- Synchro différentielle en arrière-plan : UNE lecture des versions (`meta->>capturedAt`, `rev`, `supprime`) pour
  toutes les familles, puis seulement les lignes changées, en projection complète (la plus large des projections
  utilisées aujourd'hui, jamais `select=data` sur une ligne lourde §4.4). Les sélecteurs (`items`, `ventes`,
  `liens`…) se font **dans le magasin**, plus dans l'URL.
- Abonnement par clé (`useLigne(id, selecteur)` sur `useSyncExternalStore`) : seul le composant qui lit `vc_listings`
  se re-rend quand `vc_listings` change.
- `localStorage` reste le support des 231 clés de `main`, mais lu UNE fois en mémoire (S5), écrit par le magasin.

**Gain estimé.** Lectures base au chaud 146 → ~60 (les 47 relectures + les 7–8 projections par ligne fusionnées ;
mesure de référence : 153 lignes distinctes, dont ~45 lues plus d'une fois). Surtout : l'écran vrai peut être rendu
**depuis les valeurs de l'appareil dès la coque (~2,4–3,4 s)** au lieu d'attendre le réseau puis 3–5 s de cloche ;
une seule passe de calcul au lieu de ~20 rendus de `Comptabilite`. Ordre de grandeur : **chaud 8,6–10,4 s → 4–5 s**
pour le premier écran complet (montré avec « relu il y a… » tant que la synchro n'a pas confirmé).

**Risque (règles §4/§5).** Le plus élevé de la liste.
- *Une lecture ratée n'écrit rien* : le magasin ne pose jamais une valeur sur un échec ; une synchro ratée laisse
  `source:'appareil'` et l'écran dit « pas relu ». Le cas « lecture KO, écriture OK » doit être un banc.
- *Trois états* : le magasin porte `undefined` (jamais lu, ni appareil ni serveur) / `null` (le serveur dit : pas de
  ligne) / valeur. Une valeur d'appareil n'est jamais `null`.
- *Partiel n'écrase pas complet* : `listePlusRiche` et le compteur scalaire deviennent la règle d'écriture du magasin
  (une seule implémentation au lieu d'une par lecteur).
- *Pas de chiffre présenté comme sûr sur une copie* : un total calculé sur des lignes `source:'appareil'` porte la
  mention ; un geste qui ÉCRIT (vente, N°, offre) exige `source:'serveur'` frais (aujourd'hui `copieLignes` le garantit
  déjà : la règle se déplace, elle ne disparaît pas).
- *Aucune donnée inventée* : rien n'est interpolé ; une ligne absente reste absente.
- Numéros de rangement : la fusion `fusionNumerosAuChargement` reste le seul chemin pour `main` ; le magasin ne
  touche pas à la numérotation au lot 1.

**Lots indépendants, mergeables.**
1. S1a — `src/magasin/` + `useLigne`, branché sur UNE famille (`vc_listings`/`vc_ventes`, 7–8 lecteurs) ; les
   anciens lecteurs lisent le magasin. Prouvé par : banc « une ligne, une lecture » (rouge sur main : `vc_listings`
   ×7) + `chiffres-volume` identique (35 relevés).
2. S1b — Leboncoin (`lbc_*`), eBay (`ebay_*`), `panel_*`, `email_track_*` (même banc, mêmes chiffres).
3. S1c — dressings / boîtes / ventes Vinted (la cloche) + copie de l'appareil fusionnée dans le magasin (une base
   IndexedDB au lieu de trois).
4. S1d — la copie d'écran (`AttenteEcran`) cède dès que l'écran vrai est rendu depuis le magasin (même avec des
   lignes `appareil`) ; `ecran-immobile` doit rester ≤ 9 bouges, CLS ≤ 0,01 (l'écran vrai ne doit plus BOUGER quand
   la synchro confirme : mêmes valeurs ⇒ même identité, `memeContenu`).

### S2 — Couper les rendus globaux : état par domaine, abonnement fin

**Quoi.** Sortir l'état de données de `AppCoeur` (103 `useState`, 50 écouteurs) et de `Comptabilite` (316
`useState`, 76 effets de lecture) vers des magasins par domaine (comptes, ventes, colis, annonces, réglages) lus par
`useSyncExternalStore` avec sélecteur ; mémoriser la coque (`BarreOnglets`, `TetePage`, `ActionsCoque`… rendus 30×
pour 37 validations) ; découper `Comptabilite` en moteurs par section (piste déjà notée par vitesse-4 §5.2 et
vitesse-5 §5.1). Les bus `vrm:save` (93 écouteurs) et `vrm:ext` (64) deviennent des notifications PAR CLÉ du magasin.

**Gain estimé.** React = 5,6 s de fil avant « prêt » au chaud ×4. Ramener `AppCoeur` de 15 à ~3 rendus et
`Comptabilite` de ~20 à ~5 (une passe par arrivée réellement utile) : **−2 à −3 s de fil** au chaud, et chaque
réponse réseau traitée ~1 s plus tôt (l'écart réseau → `json()` mesuré). Gain aussi sur chaque changement d'onglet
et chaque frappe (mêmes rendus globaux).

**Risque.** Moyen. Pièges connus : TDZ (§4.6), un composant jamais rendu (§4.11 : compter `tab===` avant/après),
découpe par numéros de ligne (§4.11). Aucune règle métier ne change : seule la PLACE de l'état bouge.

**Lots.** S2a coque mémorisée (aucun changement de données) ; S2b comptes + réglages hors d'`AppCoeur` ; S2c un moteur
de `Comptabilite` par section, une section par lot. Preuve : `RENDUS=1` d'`iphone-rapide` transformé en banc qui
échoue au-dessus d'un plafond de rendus par composant (rouge sur main : `AppCoeur` 15, `BarreOnglets` 30), +
`chiffres-volume` identique + `styles-identiques`.

### S3 — Lancer les lectures avant React (amorce de démarrage)

**Quoi.** Un petit module chargé avec `index.html` (avant le gros bundle) qui, si une session est rangée, lance
tout de suite : la lecture des versions de toutes les familles, `main`, `vinted_accounts`, `vrm_blocked_accounts`,
et ouvre la base IndexedDB. Le magasin (S1) les reprend au lieu de relancer. Sans S1, il peut s'appuyer sur
`lecturesPartagees` (même adresse ⇒ même réponse).

**Gain estimé.** Aujourd'hui la 1re lecture part à 2,4–3,4 s (chaud) et ~4 s (froid), après la coque ; la session est
connue à 0 ms. Les réponses de tête arriveraient **~2 s plus tôt** ; au froid, pendant le téléchargement des 1,97 Mo de
JS (le JS finit à ~6–7 s). Gain réel sur « premier écran complet » : **−1 à −2 s**, borné par le fil (S2).

**Risque.** Faible à moyen : une lecture partie avant la porte de confidentialité ne doit rien afficher ni écrire
avant que la coque ait validé la session (la réponse reste en mémoire et meurt si l'uid ne correspond pas) ; jeton
expiré ⇒ la lecture échoue « pas su », rien n'est écrit.

**Preuve.** `iphone-rapide` : 1re lecture < 600 ms au chaud (rouge sur main : ~2 400 ms) ; mêmes lectures, même
texte (`VITESSE_REFERENCE`).

### S4 — Une lecture groupée côté serveur pour le démarrage (dans une fonction existante)

**Quoi.** Un `mode=demarrage` dans `api/compte.js` (pas de 13ᵉ fonction, `audit-fonctions-api`) qui rend en UNE
réponse compressée les versions de toutes les familles + les petites lignes de tête (`panel_*`, `vinted_listing_dates`,
`vc_*`, `lbc_*`, `ebay_*` en projection, sans PDF), lues par la clé du vendeur avec le même filtre `owner` que l'app.
Le pattern existe déjà : `mode=commandes-lire` (`api/_lib/commandes-lecture.js`, ETag).

**Gain estimé.** Avant « prêt » au chaud : 134 requêtes → ~15–20 (les lourdes restent directes). Gain réseau modeste
(HTTP/2, 522 Ko au total), gain de fil réel : ~120 `json()` en moins, 8 couches de `fetch` traversées 120 fois de
moins (~0,45 s inclusif mesuré) : **−0,5 à −1 s**.

**Risque.** Moyen : la règle « une fonction serverless n'est vérifiée que si un banc l'EXÉCUTE » (§4.10) ; une ligne
absente de la réponse groupée doit valoir `undefined` (pas lu) et non `null` ; une réponse groupée ratée ⇒ chaque
lecteur retombe sur sa lecture d'aujourd'hui (rien n'est écrit).

**Preuve.** Banc qui exécute la vraie route (comme `_route-commandes.cjs`) + panne de la route ⇒ mêmes écrans
qu'avant + compte des requêtes.

### S5 — `localStorage` lu une fois, en mémoire (petit, sûr, et c'est la première brique de S1)

**Quoi.** `load(k)` lit d'un cache mémoire `Map` rempli au premier appel et tenu à jour par `save()`, l'évènement
`storage` (autre onglet) et la fusion du nuage (`poserFusionLocale`) ; la valeur parsée garde son identité tant que
le texte ne change pas (règle `js-cache-storage` de Vercel). Même chose pour `vrm_session`.

**Gain estimé.** 28 000–33 000 `getItem` et 4–6 Mo re-parsés par ouverture → quelques centaines. Au profil : ~130 ms
de fil mesurés avec la clé des noms VIDE ; chez Julien (7 comptes nommés, `vinted_annonce_numeros` 51 Ko relu 53 fois)
**~0,2 à 0,5 s** à l'ouverture, et sur chaque changement d'onglet. Bonus : les valeurs gardent leur identité ⇒ moins
de `useMemo` recalculés.

**Risque.** Faible, à un point près : un autre onglet ou l'extension qui écrit `localStorage` sans passer par
`save()` (évènement `storage` seulement inter-onglets) — la clé doit être invalidée par `storage`, `vrm:save` et
la fusion ; un `setItem` direct dans le même onglet (grep : à recenser) doit passer par `save`. Une valeur corrompue
garde le comportement de `load` (défaut + avertissement).

**Preuve.** Banc d'ouverture qui compte les `getItem` (rouge sur main : 26 000 pour une clé) + `chiffres-volume`
identique + un test de l'invalidation (écriture par un autre onglet ⇒ nouvelle valeur lue).

### Non retenus (mesurés)

- **Un worker pour le parsing/calcul** : au profil, `JSON.parse` et les calculs métier purs (`classifyOrderStatus`,
  `tsCommande`, `commandesAVerifier` : ~40–100 ms chacun) pèsent peu à côté des rendus React (5,6 s). Le chaud ne
  transfère que 522 Ko. Un worker coûterait la sérialisation des listes (structured clone) pour un gain < 0,3 s. À
  reconsidérer APRÈS S2, pour un gros vendeur (`VENTES=20000`).
- **Préchargement des DONNÉES par le service worker** : il sert déjà le JS ; lui faire lire la base dédouble les
  jetons et les règles de lecture (deux endroits à tenir). S3 obtient le même gain dans la page.

## 4. Ordre de livraison (lots indépendants, chacun mergeable seul)

| ordre | lot | gain estimé (chaud, ×4) | risque | dépend de |
|---|---|---|---|---|
| 1 | **S5** cache mémoire de `load` | −0,2 à −0,5 s, partout | faible | — |
| 2 | **S2a** coque mémorisée | −0,5 à −1 s de fil | faible | — |
| 3 | **S1a** magasin + `useLigne`, famille Vestiaire | −10 lectures, base du reste | moyen | S5 |
| 4 | **S3** amorce de démarrage | −1 à −2 s | faible-moyen | (S1a idéalement) |
| 5 | **S1b/S1c** autres familles, une base IndexedDB | −50 lectures, −1 à −2 s IndexedDB | moyen-élevé | S1a |
| 6 | **S2b/S2c** état par domaine, `Comptabilite` découpé | −2 à −3 s de fil | moyen | S1 |
| 7 | **S1d** l'écran vrai depuis le magasin, la copie cède tôt | **premier écran complet 8,6–10,4 → ~4–5 s** | élevé | S1, S2 |
| 8 | **S4** lecture groupée `mode=demarrage` | −0,5 à −1 s | moyen | S1 |

Après `vitesse-5b` : rebaser, refaire les mesures du §1 (même banc, mêmes réglages) avant S1a.

## 5. Les compétences (skills)

- **`vercel-react-best-practices`** (chargée) : ce qui s'applique ici, concrètement —
  `js-cache-storage` (= S5, mesuré à 26 000 lectures) ; `client-event-listeners` (dédupliquer 93 écouteurs
  `vrm:save`) ; `rerender-derived-state`, `rerender-defer-reads`, `rerender-split-combined-hooks` et `rerender-memo`
  (= S2 : s'abonner à un booléen ou une ligne, pas à tout `AppCoeur`) ; `async-parallel` / `async-defer-await` (= ce que
  fait déjà vitesse-5b, et S3 : partir tôt, attendre tard) ; `client-swr-dedup` (l'idée de S1 : une clé, une
  requête, des abonnés — sans ajouter SWR, la règle des trois états est propre à VRM). Les règles `server-*` et
  `bundle-*` Next.js ne s'appliquent pas (Vite, pas de SSR) ; le JS (1,97 Mo gzip au froid) n'est pas le goulot au
  chaud (servi par le service worker, 0 Ko).
- **`mobile-native`** (non chargée) : elle porte sur la sensation tactile (survol collant, zoom des champs, 100vh,
  toucher retardé) — déjà traitée par les lots `toucher-juste` et `ecran-immobile`. Elle ne change rien à la
  circulation des données ; à charger pour S1d seulement (l'écran qui ne doit pas bouger quand la synchro confirme).

## 6. Gestes de Julien

Aucun (diagnostic). Une décision à lui proposer avant S1d, en clair : « au démarrage, VRM peut t'afficher tout de suite
ce qu'il avait la dernière fois, marqué « relu il y a 2 h », et le mettre à jour sous tes yeux — d'accord ? » (aujourd'hui
c'est une copie figée puis l'écran vrai).
