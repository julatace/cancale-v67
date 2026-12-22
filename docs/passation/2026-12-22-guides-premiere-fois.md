# Guides « la première fois » (22 déc.)

Décision de Julien (22 déc.) : un guide par geste qui compte, montré UNE seule fois, au moment du geste, au plus
3 étapes, le VRAI bouton mis en lumière, « J'ai compris » ⇒ plus jamais, mémoire synchronisée entre appareils,
« Revoir les guides » dans Paramètres ; chaque écran vide dit quoi faire en une ligne + un bouton.

## Inventaire de l'existant (avant de coder)

| existant | ce que c'est | repris ? |
|---|---|---|
| `src/VisiteBulles.jsx` + `src/visiteBulles.js` | la bulle posée sur l'élément réel (une à la fois, saute ce qui manque, Échap) — visite d'arrivée et visite des 4 écrans | **OUI : c'est LE composant des guides** (`mode="guide"`) |
| `src/accueilReste/visiteEcrans.js` + `aides.js` | visite des écrans par compte neuf (≤ 30 j), rangée dans `vrm_aides_accueil` (synchronisée) | modèle de la mémoire et de la règle « compte neuf » (`compteNeuf` importé) |
| `src/premiersPas/VisiteRobot.jsx` | le robot qui parcourt les onglets | non (autre usage) ; le guide attend qu'il soit fermé (`.pps-visite`) |
| `src/republierGuide.js` | le PARCOURS de « Republier à la main » (étapes cochées), pas une bulle | non touché |
| « retraitGuide » | n'existe pas dans le code | — |

Aucun deuxième système de bulle : l'hôte pose `VisiteBulles`.

## Ce qui est livré

- **Règle** `src/guides/premiereFois.js` (JS pur) : les 9 guides (publier/série, republier, favoris, bordereau,
  retrait, offre/contre-offre, argent vendu ≠ reçu, N°, extension + onglet vinted.fr), leurs cibles (les `data-*`
  des vrais boutons), `prochainGuide`, `noterGuide`, `revoirGuides`. Mémoire `vrm_guides_vus` dans `main`
  (SYNC_KEYS). Compte neuf (≤ 30 j) seulement, ou après « Revoir les guides » ; jamais en mode exemple ; « rien »
  (aucun bouton) ne range rien.
- **Hôte** `src/guides/GuidesPremiereFois.jsx`, monté une fois dans la coque (App.jsx, à côté de la visite des
  écrans) : un MutationObserver (relu ≤ 1 fois / 600 ms, seulement tant qu'un guide reste à voir) détecte le
  premier affichage du vrai bouton ; **aucun écran en cours chez d'autres agents n'a été modifié pour ça**.
  `guide('cle')` est exporté pour un écran qui voudrait demander son guide (même règle).
- **La bulle en mode guide** (`VisiteBulles`, `mode="guide"`) : aucun voile qui prend les touchers (la couche est
  `pointer-events: none`), un toucher hors de la bulle — ou sur le bouton montré — la range sans être avalé, pas de
  vol du focus ni de piège au Tab ; anneau à l'encre autour du vrai bouton ; « Pourquoi ? » replié ; « J'ai compris ».
- **Paramètres → Aide → Revoir** : rangée « Revoir les guides » (`data-reglage-guides-revoir`, icône `guidePointe`).
- **Écrans vides** : Annonces (« En ligne »/« Toutes ») ⇒ « Publier un article » (le « + ») ; Ventes « Rien à
  envoyer » et « Aucun colis en route » ⇒ « Voir mes annonces » ; Favoris vide ⇒ « Voir mes annonces »
  (`data-vide-geste`). Stock, Achats (cartes « à retirer ») : pas touchés (autres agents).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/guidesPremiereFois.js` ; « Quoi de neuf » : `guides-premiere-fois`.

## Preuves

- `node scripts/audit-guides-premiere-fois.cjs` (U/S/B/G/P/V/N) — rouge sur origin/main (la règle n'existe pas),
  `--prouve` : 15/15 mutations rougissent.
- `scripts/bancs/guides-premiere-fois.cjs` (390 tactile et 1512, clair et sombre) : A bordereau, B argent (2 étapes),
  C extension, D « Revoir », E compte installé (aucun guide), F écrans vides.

## Reste / à décider

- Le banc n'est pas ajouté à la CI (`verifier.yml`, budget de temps des parts) : à placer au prochain rééquilibrage.
- CLAUDE.md §9 : ligne posée à la reprise du 22 déc. soir (les plus anciennes déplacées telles quelles dans `historique-divers.md`).
