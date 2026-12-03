# 3 déc. 2026 — Écran d'ouverture « Flux »

Julien a choisi le concept 2 « Flux » parmi huit maquettes : des grains de lumière tourbillonnent, écrivent
le logo de gauche à droite, puis soufflent vers l'extérieur à la sortie. Son avis : « j'aime bien le deux,
juste le logo est horrible ». Il a ensuite envoyé son icône (« Comme ça ») : carré noir arrondi, « VRM »
anguleux en argent brossé. Puis : « ça doit être qualitatif ».

**PR non fusionnée** : Julien valide d'abord la vidéo.

## Ce qui est livré

- `public/demarrage-flux.js` (~13,8 Ko, budget 15 Ko) : WebGL1, tout le mouvement est calculé dans le vertex
  shader (2 400 grains, traînées par un décalage `lag`). Il est chargé par un `<script src>` avant React (la CSP
  interdit les scripts en ligne) et démarre aussitôt.
- **Cible branchable** : la forme est UN chemin SVG, `path[data-vrm-forme]` dans `index.html` (viewBox
  `0 0 517.83 127.49`, 960 octets). Le script le rastérise (Path2D, evenodd) et y pose ses grains. Pour changer le
  logo, il suffit de remplacer ce `d=`.
- **Le tracé** : il est vectorisé depuis `vrm-wordmark-v3.png`, le plus grand PNG du dépôt et les mêmes lettres
  que son icône. On n'a rien redessiné à la main. La méthode est un ajustement géométrique : longues droites par
  moindres carrés, coins vifs à l'intersection, congés en cubiques G1 ailleurs. **IoU 0,992** avec la source,
  49 segments. La superposition avec la source et son icône a été vérifiée à taille réelle (dpr 3).
- **Fin** : la marque nette se pose dans un dégradé argent (blanc en haut, gris en bas, `#vrm-boot-argent`) avec
  un reflet qui passe (`#vrm-boot-reflet`). Ensuite le carré noir arrondi de l'icône apparaît derrière, dans les
  deux thèmes. C'est le choix retenu : l'écran ressemble alors à l'icône de l'écran d'accueil, et en clair
  l'argent sur blanc est illisible sans le carré.
- **Sortie** : `finDemarrage` (src/demarrage.js) émet `vrm:demarrage-fin`. Le script déplace alors le canvas et un
  clone du cadre dans une couche `#vrm-flux-sortie` posée sur `body`.
  - Il tient jusqu'à 1 s après son départ (MIN), puis souffle pendant 0,8 s et se retire.
  - Un toucher pendant l'attente fait sortir tout de suite.
  - Pendant le souffle, la couche ne capte aucun clic (`pointer-events: none`).
  - Sortie réelle = **max(app prête, 1 s)**.
- **Instantané peint** (`data-apercu`, ouverture à chaud) : le flux s'arrête et aucune couche n'est posée.
  L'ouverture à chaud reste donc aussi rapide qu'avant. ⚠️ Julien verra donc surtout Flux à froid.
- **Mouvement réduit / sans WebGL / forme absente** : la marque nette et l'icône s'affichent d'un coup,
  sans animation.
- **Clair** : fond blanc, encre sombre, mélange « over » prémultiplié (additif en sombre).
- **Images de lancement iOS** (`scripts/demarrage-images.cjs`, `public/demarrage/*.jpg`) : elles n'ont plus que le
  fond, sans logo. Sinon le logo apparaîtrait déjà posé, puis serait réécrit par les grains.
- Aucun texte visible ajouté (le « Recharger » et le rail d'origine restent).

## Le décor autour (3 déc., second tour)

Julien, sur la vidéo : « Ouais le chargement est pas mal, améliore encore, hésite pas à mettre des choses autour ». On
garde son logo et on ajoute, en gris, argent et blanc seulement (pointe froide à peine), sans aucun texte :

- **Le sol** (HTML et CSS, donc aussi en version calme) :
  - l'icône se reflète (`.vrm-boot-sol`, miroir 8 px sous l'icône, masque dégradé) ;
  - une flaque de lumière dessous (en clair, une ombre douce) ;
  - la ligne de progression (le vrai `--vrm-boot-p`) passe juste sous l'icône, comme une ligne d'horizon (1,5 × la
    marque, bouts fondus).
  - Tout suit l'icône par `--vrm-sol`.
  - La marque n'est plus écrite qu'une fois : le chemin est dans `<defs>` (`#vrm-boot-forme`), et l'argent, le reflet
    et le miroir sont des `<use>`.
- **Le fond** (nuanceur du fond, un seul passage) :
  - trois anneaux aux coins continus (la forme de l'icône), balayés par une lumière qui tourne lentement ;
  - un halo au bord de l'icône ;
  - une onde qui part de l'icône toutes les 2,8 s ;
  - ou un projecteur venu du haut.
- **Le courant** : 150 fils de lumière viennent de loin vers l'icône en spirale, sans fin, avec une intensité variée.
  Ils apparaissent quand la marque est posée, et le souffle de sortie les emporte aussi.
- **Le reflet** sur les lettres argent passe maintenant en biais.
- **Variantes**, par `data-vrm-flux-decor` sur `#vrm-demarrage` :
  - `b` : anneaux ;
  - `c` (**par défaut**) : anneaux, onde et courant ;
  - `d` : projecteur et courant.
- Les fils du courant sont des comètes : tête claire, queue qui s'éteint (dégradé le long du trait), plus de point au bout.
- Vidéos des trois variantes (390 et 1512, sombre et clair) et planche : dans le bloc-notes de la session, `chargement/v5/videos/decor/`.
- Le script pèse 15,0 Ko (14,7 Kio). Il ne réécrit la marque, l'icône et le sol que si leur valeur change.

## Le banc `scripts/bancs/chargement-flux.cjs`

- **A, écran seul** (l'app retenue, fin simulée comme `demarrage.js`) :
  - le flux dessine ;
  - prête à 0,2 s ⇒ sortie entre 980 et 1150 ms ;
  - prête à 1,6 s ⇒ sortie aussitôt ;
  - un toucher ⇒ sortie ;
  - sous un instantané ⇒ aucune couche ;
  - mouvement réduit, sans WebGL, clair.
- **B, app entière à froid** (`_base-volume`), avec et sans le script : sortie à max(prête, 1 s), écran utile
  pas plus tard, écart d'ouverture ≤ 1 s, aucune erreur de page.
- **Preuves rouges** :
  - origin/main (git archive, build) donne 12 rouges ;
  - mutations : `MIN = 0` ⇒ A2 rouge ; souffle qui capte les touchers ⇒ A2 rouge ; sortie sous instantané
    retirée ⇒ A5 rouge.
- Mouvement réduit / sans WebGL : l'icône, le reflet et la ligne doivent être visibles d'emblée.
- Il est en CI, partie 2 (`verifier.yml`), avec la durée `DUREES_CI` 120 s.

## Mesures (SwiftShader, conteneur)

- Le travail du script avant l'app (`__vrmFlux.initMs`) va de 36 à 650 ms selon la charge du conteneur, avec un
  rendu logiciel. Sur un vrai GPU, il devrait être bien plus bas.
- Écart « app prête » avec ou sans le script, mesuré au banc B : 45 à 150 ms.

## Livrables vidéo (hors dépôt)

`scratchpad/chargement/v5/videos/02-flux-logo.mp4` (sombre, 2,66 Mo, 4 s, 60 i/s), `02-flux-logo-clair.mp4`,
image fixe `02-flux-logo.png` (dpr 3).

## Geste de Julien

Regarder la vidéo et valider le logo. On fusionne seulement après.
