# 27 déc. 2026 — « Publications en attente » (branche `claude/v18-publier`)

Demande de Julien (dictée) : rien ne part sur le compte ouvert par hasard ; une annonce préparée attend SON compte ; il voit la liste ;
il change le compte, l'heure, tout. « Normalement c'est en place, mais c'est pas clair. »

## Ce qui existait, ce qui n'allait pas
La file `vrm_aussi_file`, le robot qui demande, la programmation : en place. Mais :
- aucune liste : l'état se lisait article par article, les programmées au fond de « Publier en série » ;
- compte, heure, ordre : non modifiables (annuler puis refaire) ;
- **la tâche la plus ancienne bloquait tout le site** quand elle visait un compte fermé (`faProchaine` ne regardait pas le compte) ;
- **une tâche Vinted sans compte** partait sur le compte de l'onglet ;
- la file coupée à 200 entrées : les nouvelles disparaissaient.

## Livré
- **Règle** `src/enAttente/publications.js` (pure ; empaquetée dans `<gardes-app>`) : l'état en un code, les gestes (`compte`, `heure`,
  `ouverture`, `maintenant`, `pause`, `reprendre`, `monter`, `descendre`, `retirer`), l'ordre, le nombre. Une tâche partie n'est jamais touchée.
- **File** (`<file-aussi-regle>`, recopiée) : `faPourCompte` (identifiant exact ; Vinted sans compte ⇒ jamais), `faDues`, `pause`, `rang`, `faPlace`,
  refus `file-pleine`, les plus vieilles FINIES sortent seules.
- **App** `src/enAttente/Publications.jsx` : un cadre par compte, « ⋯ » par article, sélection en lot, réglage « Quand le compte s'ouvre ».
  Entrée au Menu et dans la colonne avec le nombre, en tête d'Annonces, « Voir la liste » après une préparation. Le dossier
  « En attente de publication » s'appelle « Articles préparés » (deux choses, deux noms).
- **Extension** : la même liste en tête d'Annonces, la carte « 3 articles attendent ce compte » (Publier tout · Voir), le nombre sur l'onglet.
- **Réglage** `vrm_publier_reglages.ouverture` : `proposer` (défaut) ou `seule` (`pbAccorderSeule` : la série du robot, 1 à 3 min entre deux ;
  jamais après « Plus tard » / « Arrêter », jamais sur iPhone, jamais une fiche incomplète).
- **Les six constats de l'audit de l'extension** (F1 à F6) : `scripts/audit-v18-publier.cjs`.

## Règles à ne pas défaire
« Publier maintenant » = `prog` à l'instant, écart d'au moins 1 min dans un lot ; changer de compte retire l'accord ; « pas su » ne se relance pas.
Une extension d'avant ne prend pas une tâche en pause (`attendre` sans accord ni heure).

## Preuves
`audit-publications-attente`, `audit-v18-publier` (mutations) ; bancs `publications-attente` (app, `--prouve`), `publications-attente-ext` et `publications-entree` (app construite).

## Limites
- Leboncoin et Vestiaire sans compte choisi gardent leur règle (le seul compte ouvert). Leur compte ne se change pas dans la liste.
- « Photos en vrac » du panneau publie sur le compte de l'onglet, nommé dans sa confirmation ; ses fiches vivent dans ce Chrome.
- eBay a sa propre programmation (serveur) : pas dans cette liste.
- Capacité d'extension à dater au train : la liste du panneau, `pause`, `rang`, `ouverture: 'seule'`.
