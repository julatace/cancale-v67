# 30 déc. — iPhone : balayage de stabilité (iphone-stabilite)

Julien, le 30 déc., l'app installée sur son iPhone : « l'application VRM, elle bug beaucoup trop… ça bug énormément sur
iPhone ». Balayage de toute l'app hors création d'annonce (studio, atelier, `src/reprise/` : un autre chantier).

## Comment

App INSTALLÉE simulée (`display-mode: standalone`, `navigator.standalone`), 390 × 844 tactile, échelle 2, agent d'iPhone,
réglage « comme Julien », données inventées, vrai `dist/` (Chromium ; WebKit en CI). Un robot a touché chaque bouton
visible d'Aujourd'hui, Annonces, Ventes, Achats, Colis, Retraits, Messages, Favoris, Argent : toucher intercepté
(`elementFromPoint`), rien en 300 ms, feuille ouverte puis fermée par sa croix, couche fixe invisible, `overflow` laissé,
longues tâches.

⚠️ La machine des agents était saturée (groupe mémoire à 14,3 Go, partagé, tmpfs compris) : plusieurs onglets du robot
ont été tués par le noyau (« Target crashed », OOM). Ces plantages et les « bloqué 25 s » qui les précèdent sont des
morts de la MACHINE, pas de l'app : refaits un par un, ils ne se reproduisent pas.

## Trouvé, et corrigé

| # | défaut | cause | correction |
|---|---|---|---|
| 1 | La carte « Être prévenu de chaque vente » (app installée, 8 s après l'ouverture) passait AU-DESSUS du scanner plein écran et de toute feuille, et prenait leurs touchers | z 2147481000, aucune règle « feuille ouverte » (la pilule « Mettre à jour » en avait une) | `src/design/app-installable.css` : `body[data-vrm-d3] .vrm-inst { display: none }` — elle revient à la fermeture |
| 2 | Le clavier d'iPhone couvrait le bas des feuilles (le champ touché caché, Safari faisait glisser l'écran) | Safari ne rétrécit pas la page au clavier (ni `dvh` ni `interactive-widget`) ; la coque mesurait déjà `--vrm-clavier` pour les messages, pas pour les feuilles | `src/styles-composants.css` : au téléphone, SheetShell et `.n-feuille` remontent de `--vrm-clavier` et raccourcissent d'autant |
| 3 | Clavier refermé, iOS 26 laisse parfois la page décalée (barres et feuilles au mauvais endroit) | la page est remise par Safari après le panoramique du clavier | App.jsx (Toaster) : au `focusout`, une page qui ne défile pas elle-même (`overflow: hidden` sur html) est remise à 0 |
| 4 | Deux fenêtres fermées ensemble (ou dans le désordre) pouvaient laisser `overflow: hidden` posé | chaque fenêtre gardait SA copie du style d'avant ; React nettoie le parent avant l'enfant | `src/verrouDefilement.js`, un verrou COMPTÉ : Guichet, GuichetDepot, Visionneuse, « Où est l'article », galerie, Relier un achat, conversation au téléphone |
| 5 | Safari peut vider IndexedDB / localStorage (photos du studio pas envoyées, brouillons) | `navigator.storage.persist()` jamais demandé | `src/stockagePersistant.js` : une fois par lancement, 4 s après, sans question (Firefox, qui en pose une, est laissé) ; un refus est retenu 7 jours |
| 7 | La recherche de Paramètres était en 15 px : au toucher, Safari zoomait toute la page (et ne dézoomait pas) | `v4-parametres.css` posait `font: 15px` avec plus de poids que la règle « 16 px au téléphone » | au téléphone, 16 px (`src/natif/v4-parametres.css`) |
| 6 | 18 hauteurs en `100vh` dans `src/**/*.css` | — | chacune garde `100vh` et gagne son repli `100dvh` juste après |

Au téléphone, la page ne défile pas : c'est `.vrm-main` qui défile (html et body sont en `overflow: hidden` par la coque).
Le défaut 4 ne se voyait donc pas au téléphone ; il reste juste à l'ordinateur et pour la conversation (qui verrouille `main`).

## Vu, pas un défaut

- Annonces : « Baisser · Republier · Plus » sous la rangée : ce sont les gestes du glisser, cachés exprès.
- Messages : la carte des notifications couvre trois conversations tant qu'elle est là (une fois par appareil, une croix).
- « Aide : … » met 0,5 à 1,3 s à s'ouvrir la première fois (morceau chargé à la demande) ; il s'ouvre toujours.

## La preuve

`scripts/bancs/iphone-stabilite.cjs` (README des bancs) : C1, K1, K2, P1, V1 ROUGES sur l'arbre d'avant (origin/main du
30 déc., `git archive`, le banc copié dedans), verts après. En CI : part 3 Chromium, et le job **« Bancs sous WebKit
(Safari, bloquant) »**.

## WebKit bloquant

Le job WebKit était `continue-on-error` et rouge 8 fois sur 8. Il est coupé en deux :
- **bloquant** : les bancs verts sous WebKit sur les 8 derniers passages (une seule fois rouge, sur la PR qui les cassait,
  pour nouveau-vendeur, feuille-intacte, scanner-plein-ecran) + iphone-stabilite ;
- **non bloquant** (inchangé) : reperes-fixes et parcours-iphone (rouges 8/8 : squelettes de Ventes/Argent/Messages, P10
  « visible en 1,4–3,5 s » sous WebKit en CI), tout-imprimer et iphone-reprise (rouges 3/8). À passer au bloquant quand
  ils seront verts trois fois de suite.
`python3 -I scripts/ci-controles.py --diff origin/main` : seuls des « non bloquant » devenus « bloquant », et le banc ajouté.
