# Découpe de `src/ecrans/Comptabilite.jsx` — le PLAN (5 déc.)

> ⛔ **SÉRIE C CLOSE le 5 déc. au soir : les gains visés sont DÉJÀ acquis.** Depuis le 27 nov., le build découpe les rendus
> de `Comptabilite` : `scripts/_sections-differees.cjs` (plugin `vrm-sections-differees` de `vite.config.js`, garde
> `audit-sections-differees`) sort Ventes, Achats, Annonces, Messages et Rapport dans leur morceau ; Ma journée et Colis
> restent exprès (Colis réaffecte des variables pendant le rendu). Ce plan a été écrit sans l'avoir vu.
> **Mesure du lot C1** (Achats coupé dans le SOURCE par l'outil C0) : captures identiques au pixel, 96/96 au banc
> témoin, mais le découpage du build ne s'appliquait plus à Achats ⇒ morceau Comptabilite **267 609 → 281 816 o gzip**,
> JS de Ma journée « appareil neuf » **1 986 → 2 002 Ko** (`budget-vitesse`). Plus lourd, pas plus léger : C1 annulé
> (deux commits de revert, jamais en PR), l'outil C0 (`decouper-rendu.cjs`, `recollerRendus`, `audit-decouper-rendu`)
> retiré. Reste utile : le banc témoin `scripts/bancs/decoupe-compta-roles.cjs` (rôles au pixel, avant/après).
> Leçon : avant de découper, regarder ce que le BUILD livre (sources des cartes `--sourcemap`), pas seulement le dépôt.
> Ce qui reste au démarrage (la logique partagée, Ma journée) est gardé là exprès ; le couper serait le C7, refusé.

Rien n'est codé ici : c'est le plan, à relire avant le premier lot. Les mesures viennent de `main` du 5 déc.,
lot 1 de la découpe d'App.jsx compris (PR #1773).

## 1. Ce qu'est ce fichier, et pourquoi il compte

Le fichier pèse 34 258 lignes et produit le morceau `Comptabilite-*.js` : **806 895 o, 267 828 o gzip**.

Il est **chargé au démarrage**, parce que Ma journée (l'onglet `journee`, écran d'accueil) EST ce composant. Le démarrage
télécharge donc App (957 Ko gzip) + Comptabilite (268 Ko gzip), et `prechargerTetes` l'appelle même avant le premier rendu
(App.jsx, « les têtes d'Aujourd'hui partent avec les commandes »).

Le fichier se compose ainsi :

| partie | lignes | source gzip | rôle |
|---|---|---|---|
| L1–6655 | 6 655 | 176 Ko | petits composants et règles, hors du composant |
| `function Comptabilite` L6656–34090 | **27 435** | — | UN seul composant |
| · logique (hooks, dérivations) L6656–23258 | 16 603 | 445 Ko | partagée par tous les rôles |
| · rendu `journee` L23287–25696 | 2 410 | 71 Ko | Ma journée |
| · rendu `litiges` L25697–25707 | 11 | 1 Ko | |
| · rendu `ventes` L25708–26607 | 900 | 31 Ko | Ventes › colis à envoyer |
| · rendu `achats` L26608–28360 | 1 753 | 55 Ko | Achats, retraits |
| · rendu `annonces` L28361–29706 | 1 346 | 41 Ko | Annonces |
| · rendu `messages` L29707–30147 | 441 | 16 Ko | Messages |
| · rendu `bordereaux` L30148–33137 | 2 990 | 100 Ko | Colis, bordereaux, scanner, dépôt |
| · fin (conversation ouverte, feuilles) L33138–34090 | 953 | 32 Ko | partagé |
| après le composant L34091–34258 | 168 | — | `prechargerTetes`, exports |

(« source gzip » = le texte du fichier, commentaires compris. Le morceau construit est environ 3,7 fois plus petit.)

## 2. Les rôles `only=` et leurs hooks partagés

App.jsx monte `Comptabilite` huit fois, chaque fois avec une `key` et un rôle fixes :

- `journee` : Ma journée ;
- `ventes` : avec `colisDans="ventes"`, ou en `bordereaux` ;
- `achats` : y compris `achats:colis` et les outils de retraits ;
- `annonces` ;
- `messages` (`filTous` ou non) ;
- `bordereaux` ;
- `litiges` ;
- `completer` : la feuille « compléter » ;
- `comptabilite` : sans `only`, `sub` interne, défaut `ventes`.

Le rôle se lit `curSub = only || sub` (L7861). **Le rôle d'une instance ne change jamais pendant sa vie** (la `key` change
avec lui) : c'est ce qui rend une découpe possible sans toucher à l'ordre des hooks.

Les hooks du composant : 323 `useState`, 238 `useEffect`, 239 `useMemo`, 83 `useRef`, 13 `useCallback`. Ils sont tous
appelés à chaque rendu, quel que soit le rôle. Le rôle ne décide que de ce que chacun FAIT, par exemple :

- `useInventaireEnCours(only === 'journee')` ;
- les lectures de `loadOrders`, `loadListings`, `loadConvs`, gardées par `curSub` (L14287, L14634–14636) ;
- les effets gardés par `only !== …` (L13030, L13131, L13145).

Beaucoup de dérivations servent plusieurs rôles :

- les colis à envoyer et à retirer : `journee`, `ventes`, `achats`, `bordereaux` ;
- les ventes et commandes lues : `journee` et tous les autres ;
- les numéros (`useNumerosAEcrire`, doublons, « à vérifier ») : partout.

**La logique (16 600 lignes) ne se coupe donc pas par rôle sans réécriture.** Ce plan ne la coupe pas dans les lots 1 à 5.

## 3. La méthode : couper le RENDU, jamais la logique d'abord

Chaque bloc de rendu `{curSub==='X' && …}` devient un composant `RenduX` dans son propre fichier
(`src/ecrans/compta/RenduX.jsx`), chargé à la demande.

`Comptabilite` garde **tous** ses hooks, dans le même ordre, et passe à `RenduX` un seul objet `c`. Cet objet porte
exactement les noms que le bloc lisait, calculés par Babel (variables libres du bloc), et le bloc les relit par
déstructuration en tête :

```jsx
const { a, b, setC } = c;
```

Le texte du bloc ne change pas.

Pourquoi c'est sûr :

- **Ordre des hooks inchangé** : aucun hook ne bouge. Un bloc de rendu qui contient un hook en ligne (rare : à vérifier par
  Babel, voir §5) n'est pas coupé.
- **Mêmes valeurs** : le bloc lit les mêmes liaisons, au même rendu.
- **Réversible** : remettre le bloc à sa place et supprimer le fichier. L'outil le fait comme `decouper-app.cjs`, avec les
  balises `⟦→ …⟧` / `⟦← …⟧` que `scripts/_source-app.cjs` recolle pour les audits.
- **Ma journée n'est pas touchée** : son bloc reste dans `Comptabilite`. Seuls les AUTRES rôles partent.

Ce qu'il faut ajouter à l'outil (un lot « outil » sans effet sur l'app) :

- `decouper-app.cjs --rendu Comptabilite:ventes` : extraire un BLOC JSX (pas une déclaration de tête), calculer ses
  variables libres, refuser s'il contient un appel de hook, une affectation à une liaison du composant (`x = …`, `x++`), ou
  un `return` qui sort du composant.
- `_source-app.cjs` doit déjà recoller les morceaux d'un écran découpé. À vérifier, et sinon étendre aux fichiers de
  `src/ecrans/compta/`.

## 4. L'ordre des lots (un lot = une PR, indépendante, réversible)

| lot | quoi | gain attendu au démarrage (Ma journée) | risque |
|---|---|---|---|
| C0 | outil : `--rendu`, variables libres, refus (hooks, affectations, `return`), recollage pour les audits ; bancs témoins pris sur `main` (captures + empreintes de chaque rôle) | 0 | nul (aucun fichier de l'app) |
| C1 | `bordereaux` (L30148–33137) → `RenduColis.jsx` | ≈ 25–30 Ko gzip | moyen : beaucoup de feuilles (scanner, dépôt, relais) ; portails à vérifier |
| C2 | `achats` (L26608–28360) → `RenduAchats.jsx` (avec son `createPortal` de tête) | ≈ 15 Ko | moyen : `createPortal` dans la tête |
| C3 | `annonces` (L28361–29706) → `RenduAnnonces.jsx` | ≈ 11 Ko | faible |
| C4 | `ventes` (L25708–26607) → `RenduVentesColis.jsx` | ≈ 8 Ko | faible |
| C5 | `messages` (L29707–30147) → `RenduMessages.jsx` | ≈ 4 Ko | faible |
| C6 | composants de tête L1–6655 qui ne servent qu'à un rendu parti (Babel : référencés seulement depuis ce rendu) : ils suivent leur rendu | à mesurer | faible |
| C7 (à décider plus tard) | la logique : déplacer dans `RenduX` les hooks qui ne servent qu'au rôle X, rôle par rôle, preuve que la valeur n'est lue par aucun autre rôle | à mesurer | **élevé** : change l'ordre des hooks (sûr seulement parce que le rôle d'une instance ne change pas) ; plan à part |

Total C1–C5 estimé : **≈ 65 Ko gzip de moins au démarrage**, sur 268 Ko (de 2 002 à environ 1 935 Ko JS+CSS pour Ma
journée « appareil neuf »). Chaque lot MESURE son gain réel (taille du morceau Comptabilite avant/après, `budget-vitesse`
journée et l'écran coupé).

Contrepartie : l'écran coupé charge un morceau de plus à sa première ouverture (une requête, ≈ le poids retiré).
`aLaDemande` montre la coque pendant ce temps (pas d'écran blanc).

## 5. Les risques et leur garde

- **TDZ (§4.6)** : le bloc coupé est rendu APRÈS toute la logique, comme avant. Il reçoit des valeurs, il n'en déclare
  aucune que la logique lirait. Garde : `audit-tdz`, et le refus de l'outil si une liaison du bloc est lue par le composant
  hors du bloc.
- **Helper visible seulement dans sa fonction (§4.8)** : une fonction déclarée DANS le bloc reste dans le bloc. Une
  fonction déclarée dans le composant et appelée par le bloc passe par `c`. Garde : `audit-variables` (chaque module
  importe tout ce qu'il lit).
- **Écran monté jamais rendu (§4.11)** : avant et après chaque lot, compter les rôles montés par App.jsx (`<Comptabilite`
  et leurs `only=`, aujourd'hui 8 montages) et les blocs `curSub==='X'` de tête du rendu (aujourd'hui 20). Chaque
  `RenduX` doit être rendu (`grep -c '<RenduX'` = 1).
- **Portails et feuilles** : `createPortal` (achats, bordereaux), `Z_CONFIRMATION`, `FermeAuRetour` restent dans le bloc.
  Le chargement à la demande ne doit pas faire apparaître la feuille « après » la coque : banc d'ouverture de chaque
  feuille du rôle.
- **Mise en ligne pendant que l'app tourne** : un morceau d'ancien hash doit recharger proprement, jamais un écran sans
  coque. Réutiliser `aLaDemande` (déjà gardé par `audit-morceau-perime` et `audit-morceaux-perimes`).
- **Mémoïsation** : `journeeGelee`, `memoCoque` et les `React.memo` ne doivent pas voir changer l'identité de ce qu'ils
  comparent. `c` est un objet neuf à chaque rendu de `Comptabilite`, ce qui ne change rien : le bloc n'était pas mémoïsé.
  Ne PAS mémoïser `RenduX` dans ces lots.

## 6. Ce qui ne doit JAMAIS bouger

- **Ma journée, intacte visuellement** : son bloc reste en place (L23287–25696). Avant/après chaque lot, captures
  pixel-identiques et 0 rouge sur :
  - `journee-intacte`, `journee-chiffres`, `journee-coherence`, `journee-instantanee`, `aujourdhui-natif`,
    `aujourdhui-propre`, `benefice-journee` ;
  - `budget-vitesse@ECRANS=journee` (ses lectures ne doivent pas augmenter).
- **Les règles de numérotation** : aucune ne bouge (`useNumerosAEcrire`, `doublonsAReattribuer`, `prochainLibre`,
  `confirmerNumerosAVerifier`). Elles restent dans la logique.
  - Audits obligatoires à chaque lot : `audit-numeros-deja-pris` (#1767), `audit-identite`, `audit-numeros-*`.
- **Les lectures** : mêmes requêtes, même nombre, mêmes projections (§4.4). `budget-vitesse` de chaque rôle coupé : lectures
  et doublons ≤ avant.
- **Les `import './x.css'`** : laissés à A3 (CSS par écran).

## 7. La preuve exigée à chaque lot

1. Banc témoin du rôle coupé (données inventées du socle `_a11y.cjs`) :
   - 390 et 1512 px, clair et sombre ;
   - empreinte du DOM rendu (attributs `data-*`, nombres, ordre) **égale** sur l'arbre d'avant et d'après ;
   - captures **identiques au pixel** ;
   - aucune erreur de page.
2. Le même banc pour Ma journée (elle ne doit pas bouger d'un pixel).
3. Tous les audits qui lisent l'app (≈ 530), lancés sur l'arbre d'avant et d'après : 0 rouge ajouté.
4. `audit-morceau-app` étendu : `RenduX` n'est pas réimporté en statique (mutation).
5. Mesures : taille du morceau Comptabilite et du nouveau morceau, `budget-vitesse` (journée + rôle coupé).
6. Build vert.

Une PR par lot. Le lot suivant ne part qu'après la fusion du précédent.
