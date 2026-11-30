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
