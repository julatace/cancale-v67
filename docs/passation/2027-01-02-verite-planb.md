# 2 janv. 2027 — La cause vraie d'un arrêt, et un plan B

Julien : « l'extension disait de la merde. Ça disait que Vinted avait changé la page alors que c'était juste moi qui avais coupé les
favoris. […] si une méthode marche pas, elle en teste plusieurs. » Branche `claude/v26-verite-planb`.

## La cause mesurée
`etapeFormulaire` voyait bien son arrêt (« Tout arrêter », pause…), mais rendait l'étape telle quelle (`selecteur`) ; l'appelant la
traduisait par « Vinted a changé sa page ». Les favoris éteints n'étaient pas regardés du tout. Une quinzaine d'endroits disaient aussi
« Vinted demande de ralentir » pour une requête retenue par SON « Tout arrêter ».

## Une seule règle : `causeArret` (`<cause-vraie-regle>`, background.js)
Ordre : son geste → onglet fermé / rechargé → page pas finie → autre compte → session → vérification → pause 403/429 → réseau → article
retiré / vendu / réservé → acheteur parti → « un bouton manque » (page finie, bon compte, tout essayé, MÊME élément absent à deux essais
séparés de 30 s au moins, `vrmManquesPage`, oublié dès que l'étape réussit) → « VRM n'a pas pu finir ». Le nom de code de l'élément reste
dans `manque` et au diagnostic (`manque_…`, `cause_…`), jamais à l'écran. Un arrêt voulu est rendu comme « Tout arrêter » (`arret: true`).

## Les gestes et leurs voies (rien n'est parti, aucun refus)
| geste | voies, dans l'ordre |
|---|---|
| toute étape de page | attendre 2–6 s (×2) → recharger UNE fois l'onglet de travail (étapes dont la page se suffit) → l'élément montré une fois → cause dite |
| repérage d'un élément | sélecteurs, mémoire, `vrm-trouver.js` (existait) |
| favori | cloche → accueil → page des notifications → lien → piste de la conversation → page de la demande (existait) |
| répondre, offre | requête de la page → **boutons de la conversation** (lecture sans réponse 0/5xx, ou jeton absent) |
| masquer / afficher | requête → **bouton de la page** (mêmes conditions) |
| baisse de prix | requête → formulaire (jeton absent, existait) |
| republication | requêtes → **formulaire** (jeton absent avant toute écriture) |
| file des favoris (serveur) | remise en attente 3 fois : **1, 2 puis 4 min** (1 min fixe avant) |

Jamais d'autre voie après un captcha, un 403/429, un 4xx, une écriture sans réponse, une étape partie. Plafonds et gardes inchangés.

## Phrases
« Vinted a changé… » retirée des phrases vues par le vendeur (extension, robot, favoris, Secours, notifications), 5 langues. Gardées : celles
qui portent le statut rendu par Vinted, l'écran Administration, et la garde de fraîcheur du serveur (« a changé ses pages » : plusieurs comptes
relus). Trois replis « Vinted a refusé » sans réponse de Vinted disent maintenant « VRM n'a pas pu finir ».

## Preuve
`scripts/audit-cause-vraie.cjs` (≈ 12 s) : 5 gestes × causes, favoris éteints à chaque étape, voies de secours sans double effet. 67 rouges sur
la base, 84 verts après ; `--prouve` : 9 mutations rouges. `regarderPage` joué une fois dans un vrai Chromium (8 pages inventées).

## Pas prouvé
Les repères « vendu », « réservé », « acheteur parti » sur les VRAIES pages de Vinted (aucune page réelle ici) : s'ils ne sont pas vus, VRM dit
« VRM n'a pas pu finir », jamais une fausse cause.
