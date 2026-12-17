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

Banc `scripts/bancs/ouverture-apres-mise-en-ligne.cjs` : 390 px, sombre, téléphone tactile, processeur ×4 (étalonné),
service worker actif, vrais serveurs locaux (aucune route Playwright), base **TENUE** jusqu'à ce que le contenu soit vu
1,2 s (ou 8 s). Une visite sur la version A range la copie, puis l'ouverture est mesurée. Les deux builds ont été mesurés
dans les mêmes conditions (machine chargée, file `lourd.sh`) : comparer les colonnes, pas les valeurs absolues.

| ouverture (ms) | origin/main : même version | origin/main : **après une mise en ligne** | cette branche : même version | cette branche : **après une mise en ligne** |
|---|---|---|---|---|
| première image | 1300 | 1000 | 1659 | 1768 |
| contenu à l'écran | 1213 (copie) | **10585** (ancien instantané) | 1519 (copie) | **1545 (copie)** |
| copie montrée | 1213 | jamais (« copie:build ») | 1519 | **1545** |
| écran vrai (base relâchée) | 10713 | 17294 | 10219 | 17064 |
| CLS jusqu'à l'écran vrai + 2 s | 0 | 0 | 0 | 0 |
| repères qui bougent (> 1 px) | 0 | 0 | 0 | 0 |

**Même version, mesurée 3 fois de plus par build** (coordinateur : « 1213 → 1519 ms, régression ? ») — contenu à l'écran (copie), ms :

| build | essai 1 | essai 2 | essai 3 | médiane |
|---|---|---|---|---|
| origin/main | 1910 | 1398 | 1314 | **1398** |
| cette branche | 1775 | 1367 | 1322 | **1367** |

C'est du bruit de machine (±300 ms d'un essai à l'autre sur la même version ; la première image bouge d'autant, avant même
que le code changé ne tourne). Sur la même version, le chemin ajouté est un test de build qui rend aussitôt (`feuillesIci`) ;
le coût réel est index.html +1,7 Ko compressé (la liste des noms) et +0,3 Ko dans le morceau `etatAbonnement`.

Avant la base : rien n'est demandé à la base pour peindre la copie (elle vient d'IndexedDB et de l'index du
`localStorage`) ; la base est tenue pendant toute la mesure et le contenu arrive avant sa première réponse.

Bandes d'images (0,2 → 8 s) :
- avant, après une mise en ligne : `/tmp/claude-0/s/042132025297/scratchpad/ouverture/avant-bancs/deploie-bande.png` (8 s de squelette)
- après, après une mise en ligne : `/tmp/claude-0/s/042132025297/scratchpad/ouverture/apres2-bancs/deploie-bande.png` (copie à 1,5 s, rien ne bouge ensuite)
- même version : `/tmp/claude-0/s/042132025297/scratchpad/ouverture/avant-bancs/meme-bande.png`, `/tmp/claude-0/s/042132025297/scratchpad/ouverture/apres2-bancs/meme-bande.png`

Constaté, pas traité ici : le scénario « autre compte » (aucune copie, l'écran vrai se remplit) mesure CLS 0,0189 sur les
deux builds — le chemin sans copie, hors du sujet de ce lot.

## 4. Preuves

- Banc : **21 verts, 0 rouge** sur cette branche (`/tmp/claude-0/s/042132025297/scratchpad/ouverture/banc-apres2.log`) ; sur origin/main, **2 rouges**
  (`deploie · O1` ×2, décision « copie:build », `/tmp/claude-0/s/042132025297/scratchpad/ouverture/banc-avant.log`).
- Il a attrapé un vrai défaut au premier passage de la branche : la feuille d'entrée (`index-*.css`, posée par un `<link>`
  d'index.html) manquait à `data-css-noms`, donc TOUTE copie d'une autre version était refusée (« pas-lue »). Corrigé dans
  `vite.config.js` ; le contrôle **O7** (chaque feuille du build est nommée) le garde.
- Mutation `VRM_COPIE_MUTATION=feuilles` (une feuille disparue est sautée au lieu de refuser la copie) : **O4 rouge** (« montrée à 1290 ms »), `/tmp/claude-0/s/042132025297/scratchpad/ouverture/banc-mut.log`.
- O5 : un autre compte sur le même appareil ne voit jamais la copie du premier ; O6 : aucun jeton d'accès ni de
  rafraîchissement dans les copies ni l'index.
- Tests : `node scripts/tests/copie-ecran.test.mjs` (22 verts, test 9 = `feuillesIci` ; `--prouve` voit la mutation),
  `ouverture-instantanee.test.mjs` 11, `journee-instantanee.test.mjs` 6.
- Audits : quoi-de-neuf, vocabulaire-article, traduction, tdz, has-non-sujet (17/18), poids-demarrage (1535 Ko / 2060),
  francais-differe (85,1 Ko ≤ 86) — verts. index.html : 10,4 → 12,1 Ko compressé (la liste des noms de feuilles).
- budget-vitesse (build de la branche) : **112 contrôles dans le budget, 0 rouge**, aucun plafond relevé (`/tmp/claude-0/s/042132025297/scratchpad/ouverture/budget.log`).

## 5. Geste de Julien

Aucun.

## 6. Messages : la copie enfin prise, plus de saut (branche claude/messages-copie-17dec)

Audit de performance du 17 déc. §4 : Messages n'avait jamais de copie, et la ligne « … en cours de lecture »
(`.vrm-etat-lecture`) faisait sauter l'écran (CLS 0,075). La cause n'était pas `useAttenteComplete`, c'était
`src/EtatLecture.jsx` :
- à l'OUVERTURE de l'app, son morceau arrive toujours après le premier rendu (`tard`) ;
- une ligne gardée de la visite d'avant y était alors mise en flottant **et** envoyait `vrm:copie-perimee`, ce qui
  effaçait la copie de Messages et interdisait d'en reprendre une pendant toute la visite ;
- comme c'était le cas à chaque visite, Messages n'avait jamais de copie.

Changement :
- la ligne gardée prend la place que la copie MONTRÉE lui a gardée (`ligneDeLaCopie` : en tête, flottante ou absente).
  Elle ne pousse donc jamais la copie, et la copie et l'écran vrai ont la même forme ;
- plus de copie périmée au montage, ni à l'arrivée tardive d'une ligne : la copie reprise pendant la visite porte la ligne
  là où elle est ;
- seule une ligne montrée EN TÊTE qui s'en va périme la copie, car la copie qui la porte n'a plus la forme de l'écran.

Mesure : banc `ouverture-apres-mise-en-ligne` avec `ONGLET=messages SCENARIOS=meme` (même profil : 390 px, ×4, base
tenue).

| Messages | origin/main | branche |
|---|---|---|
| copie rangée après une visite | **non** | oui |
| contenu à l'écran | 12 668 ms (écran vrai) | **1 095 ms (copie)** |
| CLS jusqu'à l'écran vrai + 2 s | **0,1079** (`div.vrm-etat-lecture` y711→0) | **0** |
| contrôles du banc | 3 verts, 5 rouges | 8 verts, 0 rouge |

Journaux : `/tmp/claude-0/s/042132025297/scratchpad/ouverture/msg-avant.log`, `/tmp/claude-0/s/042132025297/scratchpad/ouverture/msg-apres.log`. Bandes : `/tmp/claude-0/s/042132025297/scratchpad/ouverture/msg-avant/meme-bande.png` (squelette
jusqu'à 8 s), `/tmp/claude-0/s/042132025297/scratchpad/ouverture/msg-apres/meme-bande.png` (copie à 1,1 s, rien ne bouge).
