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
