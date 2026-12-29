# 29 déc. 2026 — revue « argent » : les corrections

Branche `claude/v18-rv-argent-29dec` (partie de `claude/v18-suite-28dec`). La revue avait 33 constats, numérotés 0 à 32.
31 sont corrigés, 2 restent (n° 13 en partie, n° 20). Aucun n'a été écarté. L'extension n'a pas été touchée (5.818.0).

## Ce qui a changé

| n° | quoi | où |
|---|---|---|
| 0 | une seule lecture des versements Vinted, partagée par les cartes (mémoire par compte et par état des transactions, oubliée avec les autres lectures) | `src/App.jsx` `fetchVersementsVinted`, `audit-bilan-semaine` (règle gardée, prouvée par mutation) |
| 1-2 | exports CSV : une cellule qui commence par `= + - @`, une tabulation ou un retour chariot est préfixée d'une apostrophe, les nombres restent des nombres | `src/celluleCsv.js`, 7 exports + `Compta.jsx` ; `audit-csv-sans-formule` (avec `--mutation`) |
| 3-4 | frais pas lus = pas de bénéfice brut (jamais 0) ; comptes côte à côte sur le relevé | `src/graphes/calculs.js`, `argentPlus.jsx` |
| 5 | Analyses « Tout » dit depuis quand les ventes sont lues | `src/argent/analyses.js`, `AnalysesArgent.jsx` |
| 6, 17 | export URSSAF « À recopier » : le reste après le précompte des plateformes (déjà déclaré, à vérifier), le bon chemin vers le statut | `src/exportUrssaf.js` |
| 7, 8 | un nombre n'est écrit qu'une fois : la liste « Plus » de Mois et Année ne répète ni le vendu, ni le reçu, ni le bénéfice, ni l'à venir ; la ligne choisie laisse son nombre à la grande carte, et la grille ne répète pas les lignes | `ArgentV4.jsx`, `Graphes.jsx`, `pieces.jsx` ; banc `graphes` (la valeur d'une ligne se lit dans `data-gx-choix-val`) |
| 9, 10, 21 | précompte : le cumul égal au « déjà payé » se tait, et la rangée du mois en tête ne répète pas son montant ; « Retirer » prend la forme `.sb-lien`, 44 px ; les explications sont sous « Pourquoi ? » | `src/UrssafPrecompte.jsx` ; banc `urssaf-precompte` P1 |
| 11, 12, 14 | vitesse : les autres sites sont lus une fois par minute, les gestes des graphiques sont stables, la carte qui attend ne reste plus en attente après un démontage | `releveStats.js`, `Graphes.jsx`, `AnalysesArgent.jsx` |
| 13 (en partie) | Argent du mois : chaque chiffre est calculé une fois par affichage (cache par rendu) | `Compta.jsx` `ArgentMoisV2` |
| 15, 28 | bénéfice : un « — » dit sa vraie raison | `Graphes.jsx`, `Compta.jsx` |
| 16, 29 | factures : une erreur dit quoi faire, et Super PDP n'est plus accusé à tort | `Compta.jsx` |
| 18 | la prévision et les exports URSSAF prennent le taux de LA période (`tauxUrssaf(jour)`) | `Compta.jsx` |
| 19, 30, 31 | carrés Vendu et Reçu : « au moins » sur un mois passé partiel, petites courbes dessinées, comparaison honnête | `Compta.jsx` |
| 22-27, 32 | la cascade ne répète pas le chiffre de la carte ; légende et mois d'Analyses à 44 px au doigt ; les colis ne se refont pas quand un autre onglet écrit autre chose ; les cartes d'Analyses ne rejouent pas leur entrée ; « Le délai de paiement » pas lu est traduit et dit le geste ; une feuille de carré qui se ferme garde sa liste | `pieces.jsx`, `graphes.css`, `analyses-argent.css`, `Graphes.jsx`, `AnalysesArgent.jsx`, `Compta.jsx`, `QuatreCarres.jsx` |

## Ce qui reste

- **n° 13** : `ArgentMoisV2` refait encore ses gros calculs à chaque rendu. Le cache par rendu évite seulement les doublons. La vraie correction est un `useMemo` sur les sources, placé après tout ce qu'il lit (§4.6, piège TDZ).
- **n° 20** : les graphiques (`src/graphes/calculs.js` : `bornesG`, `moisDe`, `colonnesPeriode`…, et `cleMois` de `constatsDecisions.js`) rangent les ventes à l'heure de l'appareil, alors que les carrés sont à l'heure de Paris (`src/dateParis.js`). La différence ne se voit que sur un appareil réglé hors de Paris, pour une vente autour de minuit. Il faut reprendre toutes les bornes en minuit de Paris ; ce n'est pas un petit changement.
- `vrm-gestion-regles.js` (la copie dans l'extension des règles de gestion) était déjà rouge dans `audit-gestion-egalite` sur la base. Elle doit être refabriquée (`scripts/gestion-extension.cjs`, plus les zips) par celui qui tient l'extension.

## Audits

Les audits de chaque lot passent (liste dans les messages de commit). Les audits rouges, déjà rouges sur la base :
`audit-facturx` (sortie 2 : pas de validateur officiel), `audit-gestion-egalite` (la copie de l'extension),
`audit-traduction-restes` (`PiecesEcrans.jsx`), `audit-traduction-glossaire` (es/it `dg.e1.enLecture`).

Geste de Julien : aucun.
