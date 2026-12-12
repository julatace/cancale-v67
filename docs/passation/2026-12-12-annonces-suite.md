# 12 déc. 2026 — lot « annonces-suite » (branche `claude/annonces-suite-12dec`, après #2027)

Demandé par la session de coordination après la relecture de #2027 (points 1, 4, 5, 6 du classement de
`2026-12-12-annonces.md`). Base de démonstration INVENTÉE (`_base-demo-v4`), 390 et 1512, sombre et clair.

| point | avant | après | preuve |
|---|---|---|---|
| 1 · un geste sur UN article à l'ordinateur | « ⋯ » de la ligne → Ouvrir la fiche → « ⋯ » de la fiche → le geste (3 clics) | le « ⋯ » de la ligne porte **Modifier les articles, Baisser le prix, Republier, Mettre en brouillon / Remettre en ligne** (`TableauTravail` `gestesLigne`, `AnnoncesTableau` `GESTES_LIGNE`) — 2 clics | banc G1, G2 |
| 4 · la pilule de sélection au téléphone | « 0 choisie » : elle cochait tout sans le dire | **« Tout cocher » / « Tout décocher »** (`v4a.sel.*`, 5 langues ; « Tout sélectionner » était tronqué et rognait « Tous les comptes ») ; le nombre reste sur le bouton blanc | banc G3 |
| 5 · « Récentes » au-dessus d'une liste vide | l'en-tête du tri triait du vide | posé seulement au-dessus d'une liste ou de sa forme d'attente (rien ne bouge au chargement) | banc G4 |
| 6 · le « + » de la coque « Préparer mes photos » | **mon constat était faux** : l'entrée `preparer` (`ea.prep.plus`) n'est rendue nulle part (téléphone : le Menu v4 la remplace par « Photos » → le studio ; ordinateur : `ordi ? null`) | rien à changer | lecture de `src/App.jsx` (`photosMenuV4`, `reste`) |

**Le même chemin, la même porte** : un geste de la ligne fait exactement ce que fait la même action sur cette seule ligne
cochée — `pour(l)`, puis `juger([l])` (la porte `peutAgir`, la raison du refus), puis `onAction(cle, [l])` (les mêmes
feuilles et confirmations). Refusé, il reste visible, éteint, sa raison dessous. Le banc G2 compare entrée par entrée le
« permis / refusé » de la ligne à celui de la barre de sélection sur la même ligne cochée.
⚠️ Limite : la démo n'a pas d'extension reliée, donc seul le chemin REFUSÉ est exercé ; le chemin permis est le
`onAction` de la sélection, déjà couvert par `annonces-actions`, `modifier-annonces`, `baisse-prix`.

**Banc** `scripts/bancs/annonces-gestes-ligne.cjs` (CI part 3) : **46 verts ici, 12 rouges sur `claude/annonces-12dec`**
(l'état de #2027, `git archive`, banc copié dedans). `annonces-nouvel-article` reste vert (18). Bancs voisins verts :
annonces-actions, annonces-vendues. Audits verts : traduction, quoi-de-neuf (`gestes-ligne-annonce`), boutons,
boutons-natifs, annonces-vendues, actions-app. Captures : `docs/captures-revue/annonces-suite/{avant,apres}/`.

Changement visible ⇒ **pas de fusion avant l'accord de Julien**. La même pilule « N choisies » existe dans l'atelier
Republier (`src/ecrans/Republier.jsx`, maquette 47) : laissée telle quelle (autre lot).
