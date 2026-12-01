# 1er déc. 2026 — « Ton entreprise », le tableau du propriétaire complété (branche `claude/tableau-entreprise`)

**Demande (1er déc.)** : écran PROPRIÉTAIRE seulement : inscrits (jour/semaine/mois), essais en cours,
passages en payant, départs, taux de conversion essai → payant, revenu mensuel récurrent sur les
abonnements RÉELS (Stripe si lisible, sinon la base `abonnements` avec les prix réels du code), courbe
90 j ; agrégats seulement ; clé de service APRÈS la vérification du propriétaire ; 12 fonctions au plus.

## L'existant (9 nov., `api/_lib/pilotage.js`, `src/composants/TableauProprietaire.jsx`) — gardé
Paramètres → Propriétaire → « Ton entreprise » (entrée visible pour le propriétaire seul) ;
`/api/compte?mode=pilotage` : jeton vérifié par Supabase, `proprietaireInstallation`, 403 sinon (rien lu
avant la garde — test), clé de service après ; inscrits, actifs 7/30 j, essais, abonnés, revenus Stripe,
désabonnements du mois, incidents, plantages, usage, satisfaction, courbes 90 j ; aucun e-mail ni
identifiant ne sort (test).

## Ce qui est ajouté
- **Inscrits aujourd'hui (jour de Paris), sur 7 jours, sur 30 jours** — quatre tuiles.
- **Passés en payant et départs** (30 j, sous-titre 7 j) et **leurs courbes de 90 jours**, refaits depuis
  les abonnements Stripe (`passagesEtDeparts`, la vraie histoire) : passage = fin d'essai (`trial_end`),
  sinon début ; un essai résilié avant sa fin n'est PAS un passage ; une fin d'essai à venir non plus ;
  départ = fin d'un abonnement payé. Le propriétaire écarté. Sans Stripe lisible ⇒ « — » et pourquoi.
- **Essai → payant** : convertis / essais FINIS (un essai en cours n'a pas choisi) ; aucun fini ⇒ « — ».
- **Revenu récurrent sans Stripe** (`revenusDeLaBase`) : abonnements payés de la base × le prix RÉEL du
  plan (`PRIX_CGV` 16,99 €, `PRIX_PRO_CGV` 19,99 €, passés par `api/compte.js`) ; plan pas su compté à
  part, abonnement de test écarté, le propriétaire écarté ; affiché « au moins … · d'après VRM (Stripe pas
  branché) » (§5 : un total partiel ne se présente jamais complet ; les comptes vendeurs de plus et la
  formule annuelle ne sont pas dans la base de façon sûre). Le plan est lu à part : une colonne absente
  (028) ne fait pas tomber les abonnés. La courbe du revenu ne note que Stripe.
- **Tout le tableau par `tr()`** (5 langues, `src/i18n/langues/*/tableauEntreprise.js`).

## Preuves
| contrôle | résultat |
|---|---|
| `node --test scripts/tests/pilotage.test.mjs` (la VRAIE route, faux Supabase + faux Stripe) | 10/10 (3 neufs) ; mutations à la main : 12/12 rougissent (essai résilié compté, fin d'essai à venir, client du propriétaire, taux sur les essais en cours, plan deviné, test compté, inscrits du jour à 0, prix pas passés…) ; 403 pour un autre compte, rien lu avant la garde |
| banc `scripts/bancs/tableau-proprietaire.cjs` | 224 verts, rien à signaler (390/1512, clair/sombre, avec et sans Stripe ; V1 un vendeur ne voit ni l’entrée ni sa catégorie) ; banc réparé (Paramètres en catégories, feuilles de démarrage devant l’écran — il rougissait sur main) |

## ÉTAT À LA REPRISE
Fini. Geste de Julien : aucun (Stripe branché ⇒ les passages et départs s'affichent).
