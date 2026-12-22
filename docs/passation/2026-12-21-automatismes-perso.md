# 21 déc. 2026 — Automatismes réglables dans l'app (branche `claude/automatismes-perso-21dec`)

Julien : « une vente où on a accepté l'offre… au moins 12 heures » ; « c'est une règle que la personne peut mettre dans VRM…
beaucoup plus personnalisable » ; puis « générer le bordereau automatiquement dès qu'il y a une vente ».

## Offre acceptée, pas payée
- La règle vit dans `relances`, motif `offre` (`src/relancesAcheteurs.js`, bloc `<relances-regle>` recopié dans `background.js`
  par `node scripts/audit-relances.cjs --recopie`) — PAS un troisième moteur, pour qu'un acheteur ne reçoive jamais deux messages.
- Délai EN HEURES : 12 h par défaut, 12 h minimum, 7 j maximum (`RL_DELAIS.offre`). Une ancienne valeur de 1 à 11 h retombe à 12 h.
- Le délai compte depuis l'heure d'acceptation SÛRE : `status_updated_at_ts` / `accepted_at_ts` lus, sinon la première capture
  qui a vu l'offre acceptée (`vu[tx].acc`, borne haute : jamais trop tôt). Aucune des deux ⇒ `acceptation-pas-sure`, rien ne part.
  ⚠️ Présence de `status_updated_at_ts` dans les vraies données : PAS mesurée (base pas joignable depuis la session).
- Conditions : note minimale de l'acheteur (`offreNoteMin`, dixièmes d'étoile ; note inconnue ⇒ rien), jamais sur un compte
  précieux (`offrePrecieux`, vrai par défaut). `{prix}` dans les messages (une version qui demande un prix inconnu est sautée).
- Le motif couvre aussi l'offre du VENDEUR restée sans achat.
- « Relancer les offres ratées » (`relanceOffres`, `src/lotRelance.js`) : offres refusées ou expirées SEULEMENT ; la contre-offre au
  prix accepté est une case à part, `relanceOffres.acceptee`, ÉTEINTE par défaut (avant, elle partait toujours).
- Extension 5.750.0, capacité `relanceacceptee` (`relancesUniquesLire`).
- Audit `scripts/audit-relance-acceptee.cjs` : rouge sur origin/main, rouge sous `--mutation=min` et `--mutation=acc`.

## L'écran Automatismes : une feuille qui règle
- `src/automatisations/ReglagesRegle.jsx` (+ `EDITION`, `ecrireSection`, aperçus dans `regle.js`) : par compte, l'interrupteur, le
  délai, SES versions par langue (variables insérées au curseur, aperçu), les conditions, « Ce qui partira » (lecture seule ;
  lecture ratée ⇒ « Pas su », jamais une liste vide), « Pourquoi ? ».
- Écriture : `vinted_bleam` par `reglageAutoNormalise`, puis `vrm_reglages_auto` en comparer-et-échanger sur `rev` ; une lecture
  ratée n'écrit rien ; régler n'allume jamais.
- Couvertes : `offreAcceptee`, `relanceOffres`, `msgVente`, `msgEvaluation`, `eval5`, `bordereau`. Pas couvertes : `lotFavoris`,
  `paliers`/`offres`, `favorisAuto`, `baisse` (sa feuille avait déjà ses réglages), `msgFinalise`/`msgRelais` (absentes de l'écran).

## Bordereau tout seul
- En tête d'« Après la vente », éteint par défaut, par compte ; dépôt Colissimo (point relais / boîte, `bordereau.colissimo`).
- « Ce qui partira » : les ventes Vinted de CE compte à expédier sans bordereau reçu, lues dans la publication de Ventes
  (`vrm_colis_aposter.liste`, qui porte maintenant `uid` et `bord`) ; absente, de plus de 12 h ou d'avant ces champs ⇒ « Pas su ».

## Preuves
- Banc `scripts/bancs/automatismes-perso.cjs` (P1–P7, 390 et 1512, clair et sombre) ; `automatismes-clairs` reste vert.
- Geste de Julien : installer l'extension 5.750.0 ; allumer ce qu'il veut (tout est éteint par défaut).
