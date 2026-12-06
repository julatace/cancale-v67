# 30 nov. 2026 — Le toucher fantôme sur iPhone

Julien, mot pour mot : « Là pour le site c'est vraiment catastrophique, ça appuie sur des boutons tout seul quand
j'appuie dessus c'est vraiment horrible donc il faut vraiment que tu corriges ça sur son téléphone ça bug dans tous les
sens ». Il n'a pas dit quel écran.

## Ce qui a été mesuré

Banc `scripts/bancs/toucher-juste.cjs` (iPhone 390 × 844, tactile, processeur ×4, base inventée `_base-volume`, service
worker et copies d'écran actifs). De VRAIS doigts (CDP `Input.dispatchTouchEvent` : posé, levé 90 ms plus tard, sans
attendre que la page réponde — un doigt n'attend pas le téléphone). Le clic est celui que le navigateur décide.

Sur `origin/main` c7822f9c9 (avant la correction), trois passages complets des huit écrans (Aujourd'hui, Annonces, Ventes,
Achats, Argent, Colis, Messages, Stock) : **3 à 8 clics partis sur un AUTRE bouton** (sur ~230 touchers) que celui sous le doigt, tous
pendant l'**ouverture** d'un écran. Exemples relevés :

- doigt posé sur la **copie** d'Annonces (inerte), clic parti 176 ms plus tard sur « Vendu en nov. » de l'écran vrai ;
- doigt posé sur la copie d'Achats, clic parti 736 ms plus tard sur « Adidas achat 1 · Code sur Vinted » ;
- doigt posé sur un **fond** d'Argent, clic parti 48–139 ms plus tard sur « Semaine », « Prix qui marche », « Pourquoi ? »
  (un bloc arrivé au-dessus a poussé la page sous le doigt) ;
- doigt sur « Reçu · mois », clic parti sur « Vendu · mois » (la rangée a bougé entre l'appui et le clic).

**La cause** : pendant l'ouverture, le téléphone est occupé (rendu de l'écran vrai, lectures). Le doigt se pose sur ce
qui est dessiné — la copie de l'écran (vitesse-4 : elle reste jusqu'à ~8 s), ou une liste encore en train de se
remplir — et le navigateur ne tire le clic que quand il a la main, 50 ms à 1 s plus tard. Entre les deux, l'écran vrai
a pris la place, ou la liste s'est décalée : le clic part sur ce qui se trouve LÀ à ce moment-là. La copie elle-même
est bien inerte (`inert` + `pointer-events:none`) : ce n'est pas elle qui reçoit le toucher, c'est ce qui la remplace.

Rien trouvé sur les écrans **posés** (14 boutons par écran), à la **fermeture des feuilles** (voile, croix, poignée),
en **glissant** (listes, barre d'onglets) : aucun clic de trop, aucune double ouverture.

## La correction — une règle pour toute l'app

`src/toucherJuste.js`, posé dans `src/main.jsx` avant l'app, en capture sur `window` : **un clic né d'un doigt ne part
que sur un élément actionnable qui était DÉJÀ là, au même endroit, quand le doigt s'est posé** ; sinon il est arrêté
avant que l'app ne le voie (rien ne part, rien ne change). Laissés passer : l'élément sous le doigt ; un VOISIN du doigt
(≤ 22 px) présent à l'appui et pas bougé (Safari et Chromium rattrapent un doigt posé à côté d'un bouton : ce rattrapage
reste permis — une première version qui l'arrêtait a fait rougir `ventes-ligne-propre` sous WebKit) ; le même bouton
redessiné à l'identique (même balise, mêmes attributs, même texte) ; l'étiquette qui passe le clic à son champ ; le
parent commun. Non concernés : la souris, le clavier (`detail === 0`), les clics fabriqués par le code.

Pas de délai, pas de blocage global de l'écran : un toucher sur un écran posé passe exactement comme avant (R5 du banc).

## Preuves

- avant (c7822f9c9, `git archive` + banc copié dedans) : rouge à chaque passage (8, 6, 3 puis, banc final, 1 faute) ;
- après : 0 faute sur cinq passages (dont deux avec la garde finale) (huit écrans + passage d'onglet), 1 à 2 clics arrêtés par la garde par passage,
  R5 vert (la garde n'arrête rien sur un écran posé ni sur un onglet) ;
- mutation (`clicPermis` qui laisse tout passer, même banc, même machine) : rouge (2 puis 6 fautes : « Vendu en nov. »,
  « Compris », « J'ai retiré », « Tous les comptes »… partis d'un toucher posé sur la copie).

Les fautes sont des courses (un écran qui arrive pendant un toucher) : leur nombre varie d'un passage à l'autre, le
banc touche ~230 fois pour les voir.
