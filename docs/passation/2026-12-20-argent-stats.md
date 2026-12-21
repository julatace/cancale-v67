# 20 déc. 2026 — Argent · Statistiques : ventes | achats côte à côte, bâtons lisibles

Branche `claude/argent-stats-20dec`.

## Ce que Julien a demandé

> « Je voudrais bien les dépenses d'achat, au cours du mois, des jours, de la semaine, le panier moyen, la répartition
> par marque […] un camembert […] en achat, en vente […] une partie à gauche sur la vente, une partie à droite sur
> l'achat […] la provenance des colis, la provenance des ventes. »

Puis, sur sa photo de l'Aperçu (1512, sombre) :

> « des graphiques en bâton, mais beaux, bien lisibles, bien séparés, très clairs, très précis, avec toutes les
> statistiques autour »

Il fallait donc GARDER toutes les statistiques existantes (CA par mois, bénéfice par mois, rythme du mois, ventes,
prix moyen, marge, sites, comptes) et les reposer dans la mise en page Ventes | Achats.

## Ce qui est livré (Statistiques → Aperçu)

Chaque bloc a deux côtés. À l'ordinateur, Ventes est à gauche et Achats à droite. Au téléphone, l'Aperçu s'ouvre par
« Toutes les statistiques » ; un choix Ventes · Achats y montre un côté à la fois, dans la même mise en page.

1. **En bref** :
   - Ventes : ventes, prix moyen et marge, à la fenêtre 7/30/90 j.
   - Achats : achats, prix moyen « sur k achats au prix connu », et le montant dépensé, avec les achats sans prix NOMMÉS.
2. **Montants** :
   - Pas au choix : Jour (14 cases, 7 au téléphone), Semaine (12 ou 8) ou Mois (12 ou 6).
   - Les deux graphes ont les MÊMES cases et la MÊME échelle.
   - Ventes = `valeurSel('vendu')`, le propriétaire. Achats = `vrm_achats_stats` (`achatsFenetre`).
3. **Bénéfice** (`vraiBenefice`) :
   - La couverture est dite en UNE phrase (« Sur k des n ventes au prix d'achat connu »).
   - Chaque mois a la sienne dans sa bulle ; il n'y a plus de rangée de fractions.
4. **Rythme du mois** : inchangé.
5. **Par marque** :
   - Deux anneaux (`Donut`), au nombre ou au montant.
   - Côté achats, seule la marque du CHAMP compte (`partsMarques`).
6. **D'où ça vient, où ça part** :
   - Ventes : par site, par compte, et le pays de l'acheteur (`lieuxVentes`, détail de la transaction Vinted) ou « — » avec sa raison.
   - Achats : par site et par compte. La ville du vendeur n'est lue nulle part : « — · pas lue par VRM, jamais devinée ».

Les bâtons :
- Une ardoise sourde, et la période en cours en contour (elle n'est pas finie).
- Des repères pâles.
- DEUX montants écrits au plus, à la forme courte « 8,3 k€ » : le plus haut et la période en cours, jamais « 0 € ».
- Toutes les valeurs sont dans la bulle (survol, toucher, lecteur d'écran) ; une case pas sue n'a pas de barre et sa bulle dit « — ».

Choix (rubriques Aperçu · Pilotage · …, pas, mesure, côté) :
- Une tuile un peu plus claire, marquée d'une diode, rayon 10, jamais la pilule blanche.
- Les rubriques ne passent plus par `Segmente`, que `src/natif/ordi-sobre.css` repeint en pilule avec `!important`. Elles utilisent `Choix` (`StatsBatons.jsx`).

## Pièges trouvés

- La légende d'un `Donut` posé DANS une `.n-carte` retombait en boutons gris du navigateur. Le pont `src/coque-native.css` (`.n-carte button { all: revert-layer }`, sans couche) efface `donut.css`, qui est sans couche lui aussi. Le dessin est recopié dans la couche (`stats-compare.css`, `.n-st2-marques .n-donut-ligne`).
- Au doigt, toucher une barre la focalise (la bulle s'ouvre), puis le clic la refermait. Un repère posé au `pointerdown` corrige ça.
- Avec un seul site, son montant redisait le « Vendu » du haut. Il dit maintenant son nombre de ventes.

## Contrôles

- `scripts/bancs/argent-stats-comparees.cjs` (1512 sombre, 1512 clair, 390 tactile) : 9 familles de contrôles, publication d'achats INVENTÉE.
  - Il est ROUGE sur main (0 OK / 12 KO) et vert sur la branche.
- Contrôles retirés par décision, avec leur remplacement plus strict :
  - `argent-lisible` G « un montant au-dessus de chaque colonne ».
  - `vrai-benefice` V7 « 2/4 sous le mois » et « — » écrit à 0.

## Laissé tel quel (à décider par Julien)

- Sous l'Aperçu, `Dashboard` pose toujours son mur de cartes d'avant : Mes chiffres, Plus de chiffres, Tes comptes Vinted, Ce qui rapporte le plus, Vitesse d'envoi, Santé des comptes, etc. « Ce qui n'est pas sur sa liste reste où il vit déjà. »
- La barre Mois · Année · Statistiques · Déclarer · Factures (`ArgentNav`) garde sa pilule blanche, ailleurs que dans Statistiques.
- Le téléphone s'ouvre toujours sur les « questions » du 18 déc. (`StatsQuestions`). Ventes | Achats est derrière « Toutes les statistiques ».
