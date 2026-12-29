# 28 déc. 2026 · Chaque clic de l'extension fait ce qu'il dit (lot v18-boutons)

Julien, 28 déc. : « Les boutons, quand on appuie dessus, ne marchent pas forcément. »

## La cause

Le panneau de l'extension (`vrm-badge.js`) se redessine EN ENTIER à chaque rendu : `rendre()` ⇒ `rendreCarte()` ⇒
`poserHtml(contenu, …)` ⇒ `replaceChildren`. Un rendu part tout seul, sans geste du vendeur :

- une capture de Vinted (`vrmFlux`, `vrmVcCapte`…) ⇒ `rafraichirBientot(1500)` ⇒ `rafraichir()` ⇒ `rendre()` ;
- le retour sur l'onglet (`visibilitychange`) ⇒ `rafraichir()` ;
- l'horloge des favoris à échéance, les réponses du fond (listes, offres, file), `vrmFavorisListeLue`, `VU8`…

Un clic de souris n'existe que si l'appui ET le relâché tombent sur le MÊME nœud. Si un de ces rendus tombe entre les
deux, le bouton relâché est un nœud neuf : le navigateur ne fait aucun clic, rien ne se passe, aucune erreur. Sur une
page Vinted qui capte toutes les 1,5 s, c'est « ça ne marche pas forcément ». Le banc l'a mesuré sur le code d'avant
(« Chercher » de l'Accueil : clic perdu quand le panneau se relit pendant l'appui).

Même défaut, plus rare : la fenêtre de l'extension (`popup.js`) relit son Accueil à chaque capture et sa session ;
la bulle du robot (`vrm-capte.js`) passait à la phrase suivante (ou se taisait) entre un toucher et son clic.

Second défaut : un DOUBLE clic. Le premier clic agit et le panneau se redessine ; le second tombe sur le bouton neuf,
au même endroit : la même demande repart, ou le « Oui » d'une confirmation à peine ouverte est touché sans être lu.

## Ce qui est fait

| où | règle | quoi |
|---|---|---|
| `vrm-badge.js` (avant `rendre`) | `<clic-garde-regle>` | un bouton du panneau enfoncé (`pointerdown` dans la carte) ⇒ tout rendu demandé ATTEND le relâché (`pointerup`/`pointercancel`/`blur`, 1,5 s au plus) puis part juste après le clic ; le clic, lui, rend tout de suite |
| `vrm-badge.js` (après `const connexion`) | `<double-envoi-regle>` | le second clic d'un double clic (`detail` ≥ 2, vrai geste) PARTOUT dans le panneau (le voile d'une feuille à peine ouverte compris : il la refermait) est arrêté AVANT tout gestionnaire ; restent libres : ± d'un délai, « Voir plus », cases, champs, labels |
| `vrm-badge.js` (`poserHtml`) | `<pourquoi-garde-regle>` | un « Pourquoi ? », une explication, un journal ouverts par SON toucher restent ouverts d'un rendu à l'autre (ils se refermaient à la capture suivante, 1,5 s plus tard) ; les menus et volets que le panneau règle selon SON état ne sont pas concernés |
| `vrm-badge.js` (`relacher16`) | `<clic-garde-regle>` | le rendu gardé part 80 ms après le relâché : le `toggle` d'un menu ouvert par ce clic (« Choisir une action », « Statut ») a rangé son état avant |
| `popup.js` | `<clic-garde-regle>` · `<double-envoi-regle>` | les relectures venues d'ailleurs (Accueil de la fenêtre, session) attendent le relâché ; le second clic d'un double clic est arrêté |
| `vrm-capte.js` | `<clic-garde-regle>` · `<double-envoi-regle>` | la bulle du robot ne change ni ne se tait pendant un toucher, ni dans les 450 ms qui suivent ; un double clic sur le robot n'ouvre plus sa fiche pour la refermer aussitôt |

Rien n'est retiré : aucune confirmation, aucun garde-fou, aucune écriture sans son clic (le double clic en fait MOINS).

## La preuve

`scripts/bancs/extension-chaque-clic.cjs` : le vrai panneau relié au vrai fond (`_pont-panneau.cjs`), la vraie souris.
Pour chaque contrôle visible de chaque page (1512) et de la fenêtre : B (appuyer, faire relire le panneau, attendre que
le rendu soit tombé, relâcher : l'effet doit être là), A si B n'a rien fait (perdu ou mort), C (double clic : une
écriture ne part pas deux fois). Juge aussi la cible (`elementFromPoint`), les erreurs, le fond muet ; rapporte les
cibles < 44 px, les boutons grisés sans raison, les demandes parties sans rien à l'écran.

- `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge (clic perdu) ;
- `MUTATION=rendu` (garde du rendu retirée) : rouge ; `MUTATION=double` (garde du double clic retirée) : rouge ;
  `MUTATION=pourquoi` (volets ouverts plus gardés) : rouge sur « Pourquoi ? ».
- `--seul=<expression>` : une preuve ciblée quand la machine est chargée (un contrôle = 20 à 40 s sur une machine libre).

Résultats de la session : voir la fin de ce fichier.

## Résultats (28 déc., machine partagée très chargée)

Banc complet, 8 pages du panneau (1512) + 2 états de la fenêtre, **396 contrôles** cliqués à la vraie souris :

| page | contrôles | avant : clics perdus | avant : double clic compté deux fois | après |
|---|---|---|---|---|
| Accueil | 44 | 42 | 37 | 0 · 0 |
| Annonces | 72 | 70 | 66 | 0 · 0 |
| Ventes | 51 | 49 | 40 | 0 · 0 |
| Achats | 26 | 24 | 20 | 0 · 0 |
| Messages | 32 | 29 | 21 | 0 · 0 |
| Favoris | 54 | 52 | 40 | 0 · 0 (menu « … » corrigé ensuite, relancé seul : vert) |
| Automatisations | 64 | 62 | 60 | 0 · 0 |
| Paramètres | 37 | 35 | 35 | 0 · 0 |
| Fenêtre reliée | 9 | 0 | 11 | 0 · 0 |
| Fenêtre « état de l'onglet » | 7 | 0 | 8 | 0 · 0 |

Avant comme après : aucun contrôle couvert, aucun mort, aucune erreur de console, le fond répond toujours.
Trouvés en route et corrigés : « Pourquoi ? » refermé au rendu suivant ; « Choisir une action », « Statut » refermés
(rendu parti avant leur `toggle`) ; menu « … » de chaque favori refermé ; second clic qui refermait la feuille ouverte.

Mutations, chacune rouge : `rendu` (5 clics perdus sur 5), `double` (5 doubles), `pourquoi` (2 perdus).

Pas jugé ici (rapporté) : **135 cibles sous 44 px** à 1512 (lignes de la barre latérale 211×32, segments 64×30, boutons
36 px, menus « … » 32×32) — la mise en page appartient au lot stabilité/design. Le robot et les calques posés sur les
pages Vinted ne sont pas cliqués par ce banc (garde du robot posée et relue, non mesurée à la souris).

## Réunion avec le lot « stable » (28 déc. soir, branche `claude/v18-reconcilie-28dec`)

Les deux lots réécrivaient le rendu du panneau ; les deux règles sont gardées et se doublent :
- `poserHtml` (vrm-badge.js) : volets ouverts relevés (`pqOuverts16`) → rendu RÉCONCILIÉ (`reconcilier`, <rendu-garde-regle>)
  → volets rouverts (`pqRouvrir16`, <pourquoi-garde-regle>) ; `rendre()` attend toujours le relâché (<clic-garde-regle>) ;
  le second clic d'un double clic reste arrêté (<double-envoi-regle>). popup.js : réconciliation + attente du relâché + double clic.
- Conséquence mesurée : avec le rendu réconcilié, plus AUCUN rendu n'enlève le bouton enfoncé ; retirer la seule garde du clic
  ne perd plus de clic. `MUTATION=rendu` juge donc la garde du clic SEULE, sur l'ancien remplacement (`__vrmRenduRemplace`) :
  4 clics perdus sur 5 (rouge) ; témoin `MUTATION=remplace` (ancien remplacement, garde gardée) : vert. Le rendu réconcilié
  seul reste jugé par `extension-stable` sous `MUTATION=recree` (rouge).
- `santeCarte` (lecture de la carte « santé », cache de 30 s) est classée lecture : relue par un rendu quand son cache expire,
  elle faisait compter un « double » sur une machine lente (« Achats d'un autre outil », « Offre groupée »), jamais un geste.
