# 21 déc. — Le français du démarrage : l'audit mesure ce que le build livre

## Le problème
`audit-francais-differe` mesurait **85,9 Ko** compressés pour la part « démarrage » du dictionnaire français
(main `a2e08b77eb`), contre une limite de **86 Ko**. Quatre chantiers en attente ajoutaient des textes : le
prochain aurait rougi la CI. Remonter la limite est interdit.

## Ce qu'on a trouvé
L'audit appelait `analyser()` sur **Comptabilite.jsx d'un seul tenant**. Le build, lui, ne le fait plus depuis le
27 nov. : `vite.config.js` (`francaisDiffere.buildStart`) lance la même analyse sur le Comptabilite **LIVRÉ**,
avec ses sections découpées par `scripts/_sections-differees.cjs` (Ventes, Achats, Annonces, Messages, les
feuilles…). Le français que seules les sections lisent part avec elles (`francaisSections`).
La part réellement posée dans le morceau App (`BASE`) pesait donc **58,4 Ko**, pas 85,9.
L'écart d'environ 27 Ko, c'est le texte des sections, qui partait déjà avec ses morceaux. L'audit mesurait une fiction
(CLAUDE.md §6.3 : « servir la vraie forme »).

## Ce qui change
- **Une seule analyse** : `analyserCommeLeBuild(R, dico, { textes, sansSections })` dans
  `scripts/_francais-differe.cjs`. `vite.config.js` (`buildStart`) et l'audit l'appellent tous les deux, de la
  même façon. La part mesurée par l'audit EST celle du morceau App.
- **La limite ne bouge pas** : toujours 86 Ko. Mesure : **57,8 Ko** (≈ 28 Ko de marge).
- Nouveaux contrôles dans l'audit : la part est jugée sur le Comptabilite livré (≥ 20 sections découpées) ;
  `buildStart` appelle `analyserCommeLeBuild` (pas un `analyser` à lui) et pose sa `a.base` dans `BASE`.
- Nouvelles mutations (`--prouve`, 13/13 rouges) : la découpe des sections retirée ; Republier et Réglages
  réimportés en statique dans App ; `buildStart` qui refait sa propre analyse. La mutation « aucun écran
  n'importe le reste » était cassée depuis le 11 déc. (`mutation introuvable`) : elle vise de nouveau le code actuel.
- Correction de précision (vraie place gagnée, ≈ 0,6 Ko) : `src/parcoursVestiaire.js` indexait une table LOCALE
  avec le littéral `'.refuse'`, que l'analyse lisait comme un suffixe de clé du démarrage. Résultat : les 41 clés
  `….refuse` de l'app partaient au démarrage. La clé se bâtit maintenant par `join` (même valeur, même rendu).
- Essayé puis retiré : faire suivre `x.autre` sa clé `x.sneakers` (comme `.art`). Aucune clé n'en sortait.
- Preuve d'affichage : `scripts/audit-dico-demarrage.cjs`. Il exécute la vraie analyse et le vrai
  `src/i18n/index.js` ; pose la part du démarrage puis la part de la section ou de l'écran de trois clés réelles
  hors du démarrage (Annonces, Achats, frise Vestiaire `….refuse`). La phrase française s'affiche, l'anglaise
  aussi. Il rougit si la clé manque à sa part ou si elle est restée au démarrage.

## Ce qui n'a pas été fait (décision du coordinateur)
Pas de conversion de feuilles en chargement à la demande dans Comptabilite.jsx / App.jsx : lent, et en conflit
avec les trains en cours. Pistes mesurées si un jour la marge refond : `src/ui/Accompagne.jsx` (≈ 11 Ko bruts lus
par gabarit `acc.${geste}.…`), `fiabilite/Fiabilite.jsx`, `SanteComptes.jsx`, `RepubProgramme.jsx` ; `RoomPlan`
(App.jsx, 1 474 lignes) n'est rendu nulle part mais des audits lisent son texte.

## Geste de Julien
Aucun.
