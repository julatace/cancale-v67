# 30 nov. — Structure des données, lot S2b : le moteur ne recalcule plus pour rien (branche `claude/structure-s2b`)

Suite de `2026-11-30-structure-donnees.md` (diagnostic, branche `claude/structure-donnees`), `2026-11-30-structure-s5-s2a.md`,
`2026-11-30-magasin-local.md`, `2026-11-30-vitesse-5.md`. Julien : une app « beaucoup plus rapide et fluide ». Aucune règle
métier ne change, aucun chiffre affiché ne change (`chiffres-volume` : 35 relevés identiques). Geste de Julien : aucun.

## 1. Ce qui a été mesuré (main a867bd619, build lisible, `iphone-rapide`, 390 ×4, base inventée `_base-volume`)

Nouveaux outils du banc `iphone-rapide` (ils rapportent, ne jugent pas) :
- `RENDUS=1 RAISONS=AppCoeur,Comptabilite` : POURQUOI chaque rendu — neuf, props changées (clés), états changés (n° de
  crochet, `=` quand la valeur neuve a le même contenu que l'ancienne : une pose inutile).
- `SONDE=__nom` : liste une sonde JETABLE posée dans un build d'essai. Celle qui a servi (hors dépôt) remplaçait
  `useMemo`/`useEffect` de `Comptabilite` par une version qui date chaque calcul et note QUELLES dépendances ont changé
  (`3=` : la n° 3 a changé d'identité, pas de contenu). Recette au §5.
- `OUVERTURE_NOMS=froid,chaud 1,chaud 2` remplit `cpuOuverture` (temps de fil de la trace jusqu'à l'écran complet) ;
  `longuesMsPret` (toutes les tâches longues jusqu'à l'écran complet) ; `NOEUDS=1` (les plus gros sous-arbres du DOM).

Ce qu'ils ont montré (ouverture au chaud) :
- Profil : ~6,7 s de fil, React 4,3 s — rendu 2,8 s (`Comptabilite` 1,45 s, `SectionJournee` 0,42 s, `AppCoeur` 0,24 s),
  effets passifs 1,25 s, validation ~1 s. Le corps de `Comptabilite` n'a PAS de point chaud : ~430 calculs mémorisés et
  effets, une longue traîne (le plus cher : la publication des stats transporteurs, ~40 ms ×6).
- `Comptabilite` : ~10 rendus cachés avant l'écran utile, presque tous avec un vrai changement — mais **la moitié des
  recalculs et des effets repartaient parce qu'une dépendance avait changé d'IDENTITÉ sans changer de CONTENU** (`[]`→`[]`,
  `{}`→`{}`, un filtre refait sur les mêmes achats, `vendus.lignes` identique, un `Set` refait avec les mêmes éléments…),
  et chacun en relançait d'autres en cascade.

## 2. Ce qui est fait

- **`src/poseEgale.js`** (nouveau) :
  - `egalBorne(a, b)` : même contenu, sans sérialiser, borné (20 000 valeurs visitées, au-delà « différent »). « Égal »
    seulement dans les cas sûrs : valeurs simples (`Object.is`), listes simples, objets simples (prototype `Object` ou
    `null`) SANS propriété cachée (non énumérable ou symbole — la carte de dates `__vrmSources` ⇒ « différent »), `Set` /
    `Map` simples (même taille, même ordre, éléments `Object.is`, valeurs égales). Tout le reste (élément React, `Date`,
    instance de classe, fonction) : l'identité seule. « Différent » est toujours le choix sûr (la pose part comme avant).
  - `poseEgale(set)` : le poseur d'état qui garde la valeur d'avant quand la nouvelle a le même contenu (une fonction
    `set(p => …)` est appelée par React avec la valeur du moment, comme avant ; son résultat est comparé de même).
  - `useMemoStable(f, deps)` : `useMemo`, et un résultat au même contenu rend l'identité d'avant (le calcul, et ce qu'il fait
    en passant, a lieu comme avant).
- Branché :
  - `Comptabilite.jsx` : `useStateVague` pose par `poseEgale` ; `useMemo` du fichier = `useMemoStable` (import en tête) ;
    `Comptabilite.displayName` (le banc compte ses rendus au build minifié).
  - `App.jsx` : `AppCoeur` prend `const useState = useStateEgal` (ses ~100 états) ; `useStateCle` rend un poseur `poseEgale`.
- ⚠️ Ce qui casserait la règle : un code qui MODIFIE en place l'objet d'un état puis pose une copie au même contenu (il
  comptait sur le rendu) — balayé dans `Comptabilite.jsx` et `App.jsx` : aucun poseur `set(p => { p[k] = … })`, et S5 (M8)
  avait balayé les lectures. Un état qui doit relancer un effet au même contenu doit passer par un compteur (`tic`), comme
  le fait déjà `relire`.

## 3. Résultats

Banc `rendus-moteur` (build minifié, Ma journée 390 ×4, jusqu'au calme) :

| | recalculs de `Comptabilite` | rendus de `Comptabilite` | identités gardées |
|---|---|---|---|
| sans le lot (`MUTATION=sans-egal`, = main) appareil neuf / 2ᵉ ouverture | 1 648 / 1 237 | 39 / 29 | 0 / 0 |
| avec le lot | **855 / 436** | 41 / **15** | 679 / 228 |

Sonde (temps cumulé des calculs mémorisés et effets de `Comptabilite`, ×4, jusqu'à l'écran complet, chaud) :
main 1 180–1 640 ms ⇒ lot ~890–1 100 ms.

`iphone-rapide` `ETAPES=demarrage`, 8 passes alternées main / lot (premier état du lot, sans les `Set`/`Map` ni
`useStateCle`), médianes, machine partagée (charge 6 à 11) :

| ms | main | lot |
|---|---|---|
| chaud · `cpuOuverture` (temps de fil) | 8 506 | **7 864** (−640) |
| chaud · tâches longues jusqu'à l'écran complet | 7 038 | 7 277 |
| chaud · écran utile | 8 638 | 9 014 |
| froid · `cpuOuverture` | 9 005 | 8 897 |

Lecture honnête : les COMPTES baissent nettement (recalculs −48 % à −65 %, rendus cachés de `Comptabilite` 29 ⇒ 15 à la
2ᵉ ouverture) ; le temps de fil baisse de ~0,6 s au chaud ; l'horloge et les tâches longues restent **dans le bruit**
(±1 s d'une passe à l'autre). L'objectif « −2 s de fil » n'est PAS atteint (§4).

## 4. Ce qui reste (le plus gros d'abord)

1. Le travail restant de `Comptabilite` est fait de vrais changements (les données arrivent en ~10 vagues) : chaque rendu
   coûte la tenue de ~800 crochets (≈ 40–60 ms ×4) plus ce qui recalcule vraiment. Le seul levier qui ferait gagner
   ~1 à 2 s est de ne PAS rendre le moteur caché à chaque vague — mais ses publications (`vrm_colis_aposter`,
   `vinted_urssaf_mois`…) partent de ses effets et doivent rester « au même moment ou plus tôt » : il faut d'abord sortir
   ces publications du rendu (S2c du diagnostic : les règles dans un magasin, hors React).
2. La publication des stats transporteurs (`clePubTransp`, ~40 ms ×6 au chaud) refait tous les sites à chaque arrivée :
   la couper par site (mêmes publications, mêmes moments) la diviserait.
3. `echelleTexte` (src/grandTexte.js) force un recalcul de style de toute la page au montage d'`AppCoeur` (~100 ms ×4).
4. La copie d'écran (`VueCopie`, `inert` + mesure, ~200 ms) : chantier `claude/apparition-fluide`, pas touché ici.

## 5. Preuves

- `scripts/bancs/rendus-moteur.cjs` (CI part 2) : M1 le banc mesure, M2 identités gardées ≥ 20, M3 recalculs ≤ 1 100,
  M4 sans erreur. Vert avec le lot (855 / 436) ; **rouge sous `MUTATION=sans-egal`** (1 648 / 1 237 recalculs, 0 gardée :
  4 rouges) ; rouge sur main (le compteur n'existe pas : M1–M3).
- `chiffres-volume` main ↔ lot : **35 relevés identiques**.
- Audits `audit-numeros-*`, `audit-identite`, `audit-coherence`, `audit-tdz`, `audit-variables`, `audit-memoire-locale`,
  `audit-ecoute-cles`, `audit-sections-differees` : verts ; `lancer-audits` : voir la PR.
- `ecran-immobile` : 9 bouges, CLS 0,006 (comme main). Capture de Ma journée à 390 (chaud) regardée.
- Refaire la sonde : copier le module de sonde (`useMemo`/`useEffect` qui datent `f()` et comparent les dépendances au rendu
  d'avant, `globalThis.__sonde[clé] = { n, ms, r }`) dans `src/_sondeTemp.js`, remplacer les imports de `useMemo` /
  `useEffect` de `Comptabilite.jsx` par lui, `VRM_SANS_NOMS=1 vite build --minify false`, `SONDE=__sonde`, puis remettre
  le source. Jamais commitée.

## 6. Gestes de Julien

Aucun.
