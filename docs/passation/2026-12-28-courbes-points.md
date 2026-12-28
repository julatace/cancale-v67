# 28 déc. 2026 — Courbes à points et camemberts

Julien : « des graphiques plus simples, genre des points reliés » ; « des camemberts pour la répartition par marque » ; « les barres sur le côté, j'aime bien ».

- **Courbe à points** (`Points`, src/graphes/pieces.jsx ; géométrie pure src/graphes/lignePoints.js, la MÊME dans le panneau via `vrm-gestion-regles.js`) : Statistiques/Argent « par jour / par mois » (`colonnes`), « 2025 / 2026 » (`comparer`), « Reçu » (`recu`), les deux courbes Vendu/Reçu sous les quatre carrés d'Argent (`BarresVenduRecu`) ; panneau : par jour/mois, 2025/2026, bénéfice par mois.
- **Un trou n'est pas un zéro** (`serieCases`) : à venir, avant la première vente connue, ou zéro sous une lecture partielle. La somme des points = le total affiché.
- **Camemberts** (5 parts + « autres », en nombre de ventes, nom · ventes · montant · %) : marque, catégorie, pays (app) ; marque, catégorie, pays, comptes (panneau). Les sites et les comptes de l'app l'étaient déjà.
- **Gardés en barres, exprès** : années (peu de points, des totaux à comparer), jour de la semaine, heures, prix, délai, taille (des répartitions de nombres, pas un temps), points relais, transporteurs, « à venir », cascade du bénéfice (classements, barres couchées que Julien aime).
- **Écarts trouvés et corrigés** : (1) panneau, bénéfice par mois : un mois en perte était dessiné à 0 (`Math.max(0, …)`) — la somme des barres ne faisait pas le total ; (2) Argent, Année : le reçu se rangeait au mois de `ts` sans l'année, et une finalisée sans date de versement disparaissait du graphique sans être dite — `parMois` range au mois du versement et dit « Sans mois : X € » ; les mois à venir étaient des zéros.
- Audit : `node scripts/audit-courbes-points.cjs --prouve` (64 contrôles, 9 mutations). Banc : `scripts/bancs/graphes.cjs` (G2 sur la somme des points ; `BANC_CLAIR`, `BANC_LARGEURS`).
