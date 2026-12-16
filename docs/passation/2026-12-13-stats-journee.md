# 13 déc. 2026 — Ma journée : les indicateurs jour · semaine · mois (lot stats-journee)

## Demande de Julien
« Je veux également que tu améliores les statistiques. Dans ma journée, le panier moyen, le chiffre d'affaires journalier …
le délai de vente moyen … sans texte, juste des informations claires, nettes et précises. » Puis : « une ligne ma semaine,
journée, mois … le chiffre d'affaires, le panier moyen … les délais de vente, les marques, le top marque. »

## Ce qui est fait
- `src/aujourdhui/indicateurs.js` (règle pure) : pour jour, semaine, mois → CA, ventes, panier moyen, bénéfice brut (k/n),
  délai de vente (médiane du relevé, k/n), marge (k/n), top marque (la marque LUE, la première du relevé) ; au mois en plus
  CA / jour, ventes / jour (mois ÷ jours écoulés, aujourd'hui compris, changement d'heure compté juste) et écoulement 30 j.
  AUCUNE règle neuve : `statsPeriodes`, `releveParPeriode`, `stats2.ecoulement`. Trois états : `undefined` lecture
  (squelette), `null` pas su (« — »), la valeur.
- `src/natif/ecrans/IndicateursJournee.jsx` : une grille par période, un chiffre et son nom par case. Montants à l'euro
  près dès 100 € (« 1 355 € », jamais coupé). Bénéfice et marge ouvrent Argent.
- Téléphone et tablette : dans `AujourdhuiV4Plus` (bas de page), à la place de « Ce mois · Bénéfice semaine » (les mêmes
  chiffres sont dedans ; la barre de l'objectif passe sur le CA du mois).
- Ordinateur : une colonne pleine sous le graphique, les trois périodes côte à côte (`n-v4-ind-cote`).
- CSS : `src/natif/v4.css` (étendu, aucun fichier neuf).

## Preuves
- `scripts/audit-indicateurs-journee.cjs` : 26 verts ; mutations rouges : `floor` au lieu de l'arrondi (A12, fuseau Paris),
  vendu partiel compté entier / pas su ⇒ 0 (A2, A14), « — » pendant la lecture (A17).
- Banc `scripts/bancs/journee-indicateurs.cjs` (390 et 1512, clair et sombre) : ordre des cases, CA semaine = grand chiffre,
  panier = CA ÷ ventes en entier seulement, par jour = mois ÷ jours, jamais 0 pour pas su, cases régulières, rien ne bouge
  pendant la lecture tenue (un bloc d'au-dessus qui se rend n'est pas une poussée).

## Reste / à décider
- À l'ordinateur, la carte « Chiffres » (Jour / Mois) répète le CA et les ventes du jour : à retirer si Julien le veut.
- Dans la base de démonstration, délai, marge et top marque de la semaine sont « — » (aucune vente finalisée de la semaine
  dans le relevé, aucune marque lue) : ils se remplissent avec ses données.
