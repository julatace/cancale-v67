# 30 nov. — Structure des données, lots S5 et S2a (branche `claude/structure-s5`)

Suite du diagnostic `2026-11-30-structure-donnees.md` (branche `claude/structure-donnees`) : Julien veut une app
« beaucoup plus rapide et fluide ». Deux lots, mis en ligne séparément. Aucune règle métier ne change, aucun chiffre
affiché ne change (`chiffres-volume` : 35 relevés identiques). Geste de Julien : aucun.

## S5 — le stockage de l'appareil lu une fois, en mémoire

### Ce qui était mesuré (main f06ed6d9e, banc `lectures-locales`, 390 px ×4, base inventée `_base-volume`)

| Ma journée | `getItem` | clé la plus lue | fiches (`vinted_annonce_numeros`) re-parsées inchangées |
|---|---|---|---|
| appareil neuf | **14 990 – 15 400** | `vinted_account_labels` ×8 600–9 000 | 5 |
| 2ᵉ ouverture | **14 200 – 15 000** | `vinted_account_labels` ×10 500–11 200 | **44** (75 textes > 20 Ko re-parsés en tout) |

`load(k, d)` faisait `getItem` + `JSON.parse` à chaque appel, depuis des fonctions appelées à chaque rendu
(`nomCompte`, `numerotationPermise`, `numeroEcritActif`…).

### Ce qui est fait

- **`src/memoireLocale.js`** (nouveau, premier import d'`App.jsx`) : par clé, le TEXTE rangé et, une fois parsée, la
  VALEUR.
  - Oubliée à CHAQUE écriture, quel que soit l'écrivain : `Storage.prototype.setItem / removeItem / clear` enveloppés
    (sur `localStorage` seulement) — `save()`, `ecrireCopieLocale`, la fusion du nuage et les ~180 écritures
    directes des modules (73 fichiers) passent par là sans y penser, une écriture future aussi. Le MÊME texte
    réécrit (publication refaite à l'identique) garde la valeur parsée.
  - Autre onglet ou cadre : évènement `storage` en CAPTURE (avant les 34 écouteurs `storage` de l'app qui relisent
    aussitôt) ; clé `null` ⇒ tout oublié.
  - `getItem` direct (~200 endroits hors de `load`) servi par la même mémoire : un texte est immuable, rien à abîmer.
  - Mode exemple (`src/modeExemple.js` remplace `window.localStorage` par un stockage en mémoire qui n'est pas un
    `Storage`) : jamais gardé, chaque lecture va au stockage comme avant ; un stockage remplacé vide la mémoire.
  - L'extension n'écrit pas le stockage de vrm.center (vérifié : `bridge.js`, `oauth-retour.js` lisent seulement ;
    `lbc-inject.js` écrit celui de leboncoin.fr).
- **`load()`** lit le texte par `localStorage.getItem` (servi par la mémoire) puis la valeur par `lireValeur` ;
  **`readSession()`** par `getItem` (objet neuf à chaque appel). ⚠️ **Jamais `lireBrut` directement dans `load`** : le suivi
  des clés lues (`src/versionDonnees.js`, `suivreStockage` — les calculs mémorisés de Ma journée se refont quand une clé
  qu'ils ont lue change) enveloppe `getItem` ; une lecture qui le contourne laisserait un calcul PÉRIMÉ sans rien dire
  (attrapé par `audit-cle-verifier` en CI). D'où : `src/memoireLocale.js` est le PREMIER import de `src/main.jsx` (son
  `getItem` le plus intérieur, le suivi autour) et n'enveloppe pas `getItem` si le suivi est déjà posé (M9). Comportement d'échec inchangé : stockage refusé ⇒ l'exception d'avant (rien gardé, la lecture suivante
  retente) ⇒ `load` rend le défaut ; JSON abîmé ⇒ même erreur à chaque appel, défaut + avertissement.
- **Un appelant qui modifie ce qu'il a lu** : `lireValeur` rend une COPIE DE SURFACE (`slice` / `{...}`). Mesuré, pas
  supposé :
  - balayage du source (`audit-memoire-locale` M8) : les ~650 lectures affectées à une variable — celles qui modifient
    le font au premier niveau (`t[id] = …`, `delete cur[k]`, `pool.push` après `slice`, `cur[id] = …` dans
    `rejouerSaisies`, `m[itemId] = …` de `noterRetraitAutoIncertain`), couvert par la copie ; aucune ne modifie un
    niveau plus bas ; aucun `setX(p => { p[a].b = … })` ;
  - à l'exécution : `GELER=1` gèle en profondeur la valeur gardée (une modification profonde lève) — Ma journée,
    Ventes, Annonces, Argent, Messages, Stock, Achats ouverts deux fois : **aucune erreur**.

### Résultats (même banc, même base)

| | `getItem` (neuf / 2ᵉ) | `vinted_account_labels` | fiches re-parsées inchangées |
|---|---|---|---|
| main | 14 990 / 14 225 | 8 612 / 10 539 | 5 / 44 |
| S5 | **450 / 398** | 1 | 0 / 2 |

Ventes 418 / 371, Achats 465 / 392 ; toutes les ouvertures vertes.
`window.__vrmMemoireLocale.stats()` dit, par ouverture, ~13 000–26 000 lectures servies par la mémoire.

### Preuves

- `scripts/bancs/lectures-locales.cjs` (CI, part 2) : L1 `getItem` ≤ 1 500, L2 aucune clé > 400 fois, L3 `setItem` /
  `removeItem` dans l'onglet puis lecture ⇒ la nouvelle, L4 un cadre `srcdoc` (son propre `Storage.prototype`, comme un
  autre onglet) écrit ⇒ la nouvelle par `storage`, L5 modifier ce qu'on a lu ne change rien, L6 ≤ 10 textes > 20 Ko
  inchangés re-parsés. **Rouge sur main** (6 rouges : L1, L2, L6, L3-L5 absents) ; **rouge sous mutation**
  `MUTATION=sans-oubli` (enveloppe retirée, `storage` arrêté : 5 rouges L3-L5).
- `scripts/audit-memoire-locale.cjs --prouve` : le VRAI module exécuté sur un faux `Storage` (M1–M6), branchement dans
  `App.jsx` (M7), balayage des modifications profondes (M8) ; 9 mutations, chacune rouge.
- `chiffres-volume` main ↔ S5 : 35 relevés identiques.

## S2a — la coque mémorisée, les écoutes `vrm:save` par clé

### Ce qui était mesuré (après S5, banc `iphone-rapide RENDUS=1 RENDUS_TOUT=1`, build lisible, 390 ×4, jusqu'à l'écran utile)

Chaque rendu d'`AppCoeur` (12 au chaud, 8 au froid) refaisait TOUTE la coque : barre du bas (+ 5 `NavigationIcon`), tête
(`TetePage`, `ActionsCoque`, `PastilleProfil`), et ~20 hôtes qui n'avaient rien de neuf (`ConfirmHost`, `Toaster`,
`RepublieeHost`, `HoteRappels`, `LiaisonCoque`…). ⚠️ Le compteur `RENDUS` d'`iphone-rapide` comptait à tort « rendue »
une fibre sautée par `React.memo` (restée partagée, comparée à un `alternate` plus ancien) : corrigé (comparée à ce que
le banc a VU d'elle), `RENDUS_TOUT=1` liste tous les composants.

### Ce qui est fait

- **`memoCoque(Composant, nom)`** (`src/App.jsx`, à côté de `useStateCle`) : rendu de nouveau seulement si ce qu'il
  reçoit change — valeurs simples, listes et objets simples (un niveau) comparés par contenu ; une fonction (un geste)
  ne compte pas, le composant reçoit une fonction STABLE qui appelle la DERNIÈRE reçue ; un nom en Majuscule (composant
  passé en prop) comparé tel quel ; le thème (`C`, réassigné au rendu), le vendeur connecté et la langue sont dans la clé.
  Posé sur 19 composants par réaffectation de leur déclaration (`Toaster = memoCoque(Toaster, 'Toaster')` : le NOM ne
  change pas, les audits qui lisent `<Toaster/>` restent justes) : `TitreDocument`, `PastillePresentation`, `Toaster`,
  `GaleriePopsCoque`, `LiaisonCoque`, `RattrapageNumerosRanges`, `AtelierArriveeCoque`, `HoteRappels`,
  `MenuProfilCoque`, `DefilementPartout`, `ConfirmHost`, `NouveauxNumerosHost`, `RepublieeHost`, `SuiviTravailCoque`,
  `TeteNative`, `BottomBar`, `MemoireDefilement`, `ArgentAVenirHote`, `EtatActions`.
  ⚠️ PAS mémorisés (ils lisent au rendu une donnée du module qui change sans les prévenir) : `SourceAgir` (effet sans
  dépendances), `PiluleAnnulerCoque` (`_gestes`), `CentreAide` (`vendActuel()`), `CentreNotifsCoque` (`enTete` appelé au
  rendu), `IdeesArgentRacine` (verdict). Avant d'en ajouter un : vérifier qu'il ne lit rien du module au rendu.
- `<TeteNative>` ne reçoit plus `etats={…}` : elle ne le lisait pas (rien n'en était dessiné) et cet élément neuf la
  refaisait à chaque rendu.
- **`src/ecouteCles.js`** : UN écouteur `vrm:save` sur la fenêtre, distribué par clé (`ecouterSauvegarde(cles, fn)`).
  Passent par lui : `useLigneSynchro` (monté par de nombreux composants), `useLigneUrssaf`, `useReglageCarte`,
  `useObjectifMois`, `useATrancher`, `useRegimeFiscal` et la « vente masquée » de la coque ; ceux qui relisent une valeur
  gardent l'ancienne si le contenu est le même (`memeContenu`) — `vrm_a_trancher` réécrite à l'identique par chaque écran
  ne rend plus ses lecteurs. Les écouteurs qui réagissent à TOUTE sauvegarde restent des `addEventListener`.
- Un écran gardé caché (src/ecransGardes.jsx) est déjà GELÉ (aucun rendu) ; l'écran vrai caché derrière sa copie
  (`AttenteEcran`) doit, lui, se rendre pour se compléter : il n'est pas touché ici (S1d du diagnostic).

### Résultats (rendus jusqu'à l'écran utile, `iphone-rapide RENDUS=1 RENDUS_TOUT=1`, build lisible, compteur corrigé)

| composant | S5 froid / chaud 1 / chaud 2 | S2a froid / chaud 1 / chaud 2 |
|---|---|---|
| `AppCoeur` (inchangé : S2b) | 8 / 12 / 15 | 9 / 13 / 13 |
| `BottomBar` + `BarreOnglets` | 7 / 11 / 15 | 5 / 7 / 6 |
| `NavigationIcon` | 35 / 55 / 75 | 25 / 35 / 30 |
| `EtatActions` | 8 / 12 / 16 | 5 / 5 / 5 |
| `Toaster` | 8 / 12 / 16 | 3 / 3 / 3 |
| `ConfirmHost` (et les autres hôtes) | 7 / 11 / 15 | 1 / 1 / 1 |
| `TeteNative`, `TetePage`, `ActionsCoque`, `PastilleProfil` | 9 / 13 / 17 | ≈ 8 / 13 / 11 (avant le retrait de ses props inutilisées ; après, banc `rendus-coque` : 9 pour 14–21 `AppCoeur`) |

Banc `rendus-coque` (build minifié, jusqu'au calme) : hôtes 14–17 rendus ⇒ 1 à 3 ; barre du bas 17 ⇒ 6–9 ; tête 17 ⇒ 9.

### Preuves

- `scripts/bancs/rendus-coque.cjs` (CI part 3) : C1 `AppCoeur` ≥ 4 rendus, C2 chaque hôte ≤ 3, C3 barre du bas, tête et
  `EtatActions` < `AppCoeur`, C4 sans erreur. **Rouge sous `MUTATION=sans-memo`** (`__vrmSansMemoCoque` : la
  comparaison dit toujours « changé ») : 5 rouges. (Sur main, les noms n'existent pas au build minifié : C1 rouge.)
- `scripts/audit-ecoute-cles.cjs --prouve` : le vrai module exécuté (E1–E4), les lecteurs convertis (E5), 4 mutations.
- `chiffres-volume` S5 ↔ S2a : 35 relevés identiques ; `ecran-immobile` : 9 bouges, CLS 0,006 ; captures Ma journée et
  Ventes à 390 regardées (barre, pastilles, tête, toast) ; audits : tout vert sauf ceux qui manquaient de disque ici
  (`agent-sql`, `tables-typees-sql`, Postgres « No space left ») et `facturx` (validateurs absents ici, comme sur main).
- Ajustés à la nouvelle forme (même règle) : `audit-onglets-rapides` K2 (« À trancher » écoutée par clé),
  `audit-pastilles-menu` M1 (`nonLus` sur `<TeteNative>`).

## Temps d'ouverture (iphone-rapide `ETAPES=demarrage`, 390 ×4, 4G, base inventée ; moyenne de 4 passes alternées)

| ms | froid écran utile | froid chiffres | chaud écran utile | chaud chiffres |
|---|---|---|---|---|
| main avant S5 (f06ed6d9e + vitesse-5b) | 7 311 | 10 798 | 10 654 | 8 295 |
| S5 (même série) | 7 680 | 11 577 | 10 379 | 7 912 |
| S5 (2ᵉ série, autre charge) | 6 932 | 9 865 | 8 066 | 6 330 |
| S2a (2ᵉ série) | 7 052 | 9 912 | 7 954 | 6 195 |

Lecture honnête : **dans le bruit de la machine partagée** (±1,5 s d'une passe à l'autre ; deux séries du même build
à 2 s d'écart). Au chaud, la tendance va dans le bon sens (S5 −0,3 à −0,4 s ; S2a −0,1 s), au froid elle n'apparaît pas.
Les gains certains sont les COMPTES : ~15 000 → ~450 lectures du stockage, des hôtes rendus 11–17 fois ⇒ 1 à 3. Le gros
du fil reste `AppCoeur` (12–15 rendus) et `Comptabilite` (~10–15 rendus cachés) : c'est S2b/S2c du diagnostic.
