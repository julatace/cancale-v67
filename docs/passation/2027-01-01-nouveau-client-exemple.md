# 1er janv. 2027 — l'accueil et « Voir en exemple » vus par un nouveau

Branche `claude/v20-nouveau-client-exemple`. Aucune règle de calcul changée. Rien n'est déployé.

| écran | avant | après |
|---|---|---|
| Accueil 390 / 1512 | 6 / 6 | 8 / 8 |
| Aujourd'hui | 3 | 9 |
| Ventes (impression comprise) | 4 | 9 |
| Achats | 5 | 8 |
| Stock | 4 | 8 |
| Statistiques | 1 | 9 (ouvert après Aujourd'hui) |
| Argent | 1 | 9 |
| eBay | 2 | 6 |
| Messages | 5 | 7 |
| Favoris | 2 | 2 |

**Causes.** Données d'exemple incomplètes (`src/exempleComplet.js` les complète, `exempleDonnees.js` inchangé pour les bancs) ; l'offre et
les lectures eBay n'avaient pas de réponse (`src/exempleServeur.js`, lectures seules, tout le reste reste 409) ; la base d'exemple lisait
mal `like` avec `\_` (« Aucun bordereau à imprimer », `src/exempleBase.js`).

**Captures.** `scripts/accueil-captures.cjs` attend l'écran prêt et refuse une image à moitié chargée ; l'horloge AVANCE (figée, « Vérification
de tes données » ne finissait jamais). Refaites : bureau, journee, numeros, compta. Pas refaites (non montrées) : expedier, comptes.

**Reste.**
- Favoris : vide. Les notifications sont là, mais l'écran lit `/api/compte?mode=favoris` (GET `vue`, POST `apercu`), pas répondu dans l'exemple.
- « À vérifier » en tête (ordinateur, Messages, Favoris) ; la version de l'extension a été donnée à `presence_*`, effet pas rejoué.
- Achats : les 4 achats en cours comptent l'article seul (36 € au lieu du reçu), cause pas trouvée.
- Stock ouvert directement : « Doublons de N° pas vérifiés » (vérifié après Aujourd'hui). eBay : « Bien démarrer » reste à 2 sur 3.
- Statistiques : « Pays de l'acheteur : pas encore lu » (le détail des ventes n'a pas de pays) ; le banc `nouveau-client` reste ROUGE là-dessus.
- Aujourd'hui : « incomplet » vu dans 1 passage sur 4 le 14 janvier (horloge qui avance), pas expliqué.
- `CLAUDE.md` n'a pas sa ligne : il est à 200 octets de sa limite (60 Ko).

Preuves : `audit-exemple-complet` (9 rouges avant), banc `nouveau-client` (19 rouges avant).
