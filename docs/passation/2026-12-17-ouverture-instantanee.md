# 17 déc. 2026 — Ouverture instantanée, même après une mise en ligne

Julien a choisi « Ouverture instantanée » : l'app s'affiche tout de suite avec les dernières données gardées sur
l'appareil, puis se met à jour sans que rien ne bouge. Il disait avant : « ça prend du temps au chargement et ça
bouge encore ». Branche `claude/ouverture-instantanee-17dec`.

## 1. Ce qui existait déjà (et pourquoi ça ne servait presque plus)

L'ouverture « stale-while-revalidate » existe depuis novembre ; il ne fallait pas la refaire :

| pièce | rôle |
|---|---|
| `src/copieEcran.js` · `src/CopieEcran.jsx` | la COPIE de chaque onglet (Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages) : le DOM de l'écran prêt, nettoyé par liste blanche, dans IndexedDB `vrm-copies-ecrans`, clé `vrm_copie_{owner}_{ecran}`, l'owner dans la clé ET la valeur, effacée à la déconnexion (`effacerCopiesEcrans`) ; inerte, datée (« Vu à hh:mm ») |
| `src/ouvertureInstantanee.js` · `src/OuvertureInstantanee.jsx` · `src/main.jsx` | la copie peinte AVANT l'app, dans l'écran de démarrage (porte hors ligne, double vérification, abonnement, boutique propre) |
| `src/AttenteEcran.jsx` · `src/App.jsx` (`VueCopie`, `CaptureCopie`) | la copie dans l'app à la place exacte de l'écran vrai, puis l'écran vrai au même endroit ; capture 4 s après l'écran montré + 2,5 s de calme, et à `pagehide` |
| `public/sw.js` | la coquille de l'app gardée (service worker), `/assets/` en cache d'abord |

**Le trou, mesuré dans le code et l'historique de `main`** : depuis le 10 déc. (`copieMontrable`, vidéo de Julien
« ≥ 102 € ») et le 5 déc. (`apercuCopie`, « noir puis gris »), une copie prise par un **autre build** n'est jamais
montrée. Or `main` est mis en ligne **11, 20, 27 fois** les 14, 15 et 16 déc. (fusions sur `main`). Le service
worker va alors chercher la nouvelle coquille (`versionEnLigne`, 600 ms au plus) : à presque chaque ouverture de
Julien (après une heure sans l'app), la copie est d'une autre version ⇒ refusée ⇒ l'attente (squelette), puis,
sur Aujourd'hui, l'ANCIEN instantané de Ma journée (`JourneeInstantanee`, une autre mise en page), puis l'écran
vrai : deux remplacements. C'est le « ça prend du temps et ça bouge ».

Pourquoi pas une empreinte des feuilles de style : `App-*.css` fait 2,7 Mo et regroupe les 704 feuilles importées
par `src/App.jsx` ; une feuille a changé dans 38 des 64 mises en ligne du 13 au 17 déc. Une empreinte globale aurait
refusé la copie aussi souvent ou presque.

## 2. Ce qui change

Une copie prise par la version d'avant se montre de nouveau **quand rien de sa mise en page n'a changé de nom** :

1. même schéma (`SCHEMA_COPIE`, monté par chaque lot qui change les blocs d'un écran — règle déjà en place) ;
2. même table de drapeaux de la racine (`dt`, empreinte de `src/drapeauxRacine.table.js` : les `data-vrm-dN`
   d'une autre table viseraient d'autres règles) ;
3. CHAQUE feuille que la copie portait existe dans la version qui tourne **sous le même nom de morceau** ; c'est la
   feuille de CETTE version qui est posée (`feuillesIci`), jamais celle d'hier (la règle du 5 déc. reste : aucune
   palette d'hier). La liste vient d'index.html : `data-css-noms` (vite.config.js `prechargerApp`, ≈ 130 noms).
   Un nom absent ou porté par deux morceaux ⇒ jamais montrée (l'attente à sa place, comme avant).

Le reste ne bouge pas : même jour, même largeur, même thème, même owner (clé et valeur), inerte, daté, jamais relue
pour un N°, un prix, un envoi ; rien n'est écrit vers la base ; le nuage n'est jamais écrasé (la copie n'est que du
HTML à montrer). Les numéros de version écrits dans une copie d'un autre build restent masqués
(`masquerVersionsAutreBuild`). Une copie d'avant ce lot (sans `dt`) n'est pas reprise : la première ouverture après
la mise en ligne de ce lot se comporte comme avant.

Fichiers : `src/copieEcran.js` (`feuillesDuBuild`, `feuillesIci`, `SIG_DRAPEAUX`, `copieMontrable`,
`chargerFeuillesCopie`, capture `dt`, index `dt`), `src/OuvertureInstantanee.jsx` (`peindreCopie`),
`src/ouvertureInstantanee.js` (`apercuCopie`), `vite.config.js` (`data-css-noms`).

### Ce qui n'est pas fait, exprès

- **La mention « Vu à hh:mm »** reste toujours visible sur une copie (décision de Julien du 1er déc., exigée par
  `chargement-sans-vide` C5) — pas de seuil « seulement si vieux ».
- **Le jour** : une copie d'hier n'est toujours pas montrée (Aujourd'hui et Argent disent « aujourd'hui », « ce mois »).
- **Un changement de JSX sans changement de nom de feuille** (un bloc ajouté dans un écran sans monter
  `SCHEMA_COPIE`) peut encore montrer la copie d'avant, que l'écran vrai remplace ensuite. C'est le risque restant ;
  la règle existante est de monter `SCHEMA_COPIE` dans ce cas.
- **Réseau lent juste après une mise en ligne** : la copie peinte avant l'app attend les feuilles de la nouvelle
  version (1,5 s au plus, `DELAI_FEUILLE_MS`) ; si elles ne sont pas encore là, la copie se montre dans l'app (dès
  que son JavaScript est chargé), au lieu de l'attente puis de l'ancien instantané.
- Le service worker attend toujours `version-app.json` 600 ms au plus à chaque ouverture (règle du 5 déc.) : non touché.

## 3. Mesures

MESURES_ICI

## 4. Preuves

PREUVES_ICI

## 5. Geste de Julien

Aucun.
