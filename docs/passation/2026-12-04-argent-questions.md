# Argent : un onglet = une question (4 déc., chantier F9 `argent-visuel`)

Consigne du lancement : « Refaire Argent pour qu'il se comprenne : un onglet = une question, un grand chiffre, un
graphique simple, aucune contradiction entre onglets (une source par chiffre), le manque NOMMÉ, jamais 0 pour pas su.
Noir, comme R1. »

## Ce qui change

Argent → **Mois** (l'écran d'ouverture) porte maintenant quatre onglets, sous le segmenté Mois · Statistiques · Déclarer ·
Factures (qui ne change pas) :

| onglet | question | grand chiffre (source, inchangée) | graphique |
|---|---|---|---|
| Vendu | Combien j'ai vendu ? | `valeurChiffre('vendu')` du mois (date de vente) | six mois du vendu : `valeurObjectifMois('ca')` (mois plein + `couvert`), le mois en cours = le grand chiffre |
| Gagné | Combien j'ai gagné ? | le bénéfice de la case (net, net des ventes connues, brut nommé) | vendu face au gagné à la même échelle ; prix d'achat manquants ⇒ la couverture (k sur n) ; les dépenses du mois dessous |
| À déclarer | Combien je déclare ? | la prochaine déclaration : `declarerDe` (`questionsArgent`), statut sans URSSAF ⇒ son mot (« Rien », « Export ») | six mois du reçu (date de versement, ligne publiée), les mois de la période en accent ; une période d'un mois : sa rangée ne redit pas le chiffre à l'œil |
| À venir | Combien j'attends ? | `valeurChiffre('attente')`, ou le porte-monnaie LU sous SON nom | l'argent à venir par étape (`AVenirCartes`) ; le disponible dessous |

L'onglet choisi est gardé pour la session (`sessionStorage` `vrm_argent_question`, lecture protégée). Les seuils de
l'année et les versements du mois vivent sous « À déclarer » ; « Comptes · N » est la dernière rangée de chaque onglet.

Rien n'est recalculé : `src/ecrans/Compta.jsx` (`ArgentMoisV2`) passe les mêmes valeurs qu'hier, plus `vendu6` et
`declarer` (+ `mois` de `previsionUrssaf`). La vue est `src/natif/ecrans/ArgentMois.jsx`. Textes : clés `arq.*`
(`src/i18n/langues/*/argentQuestions.js`). ⚠️ La classe `.n-arg-q` existait déjà (un petit rond) : la section porte
`.n-arg-quest`.

## Preuves

- `scripts/bancs/argent-questions.cjs` (390 tactile et 1512, clair et sombre ; base inventée `volume` + base où RIEN n'est
  lu) : 396 verts. Rouge sur origin/main (aucun onglet). Mutations : grand chiffre « 0 » quand pas su ⇒ Z rouge ; six mois
  du vendu nourris par le reçu ⇒ C rouge.
- Les bancs d'Argent d'avant : adaptés pour toucher l'onglet qui porte ce qu'ils mesurent (la règle jugée ne change pas).
