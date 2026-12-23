# 23 déc. 2026 — Pause d'abonnement (1 à 3 mois) et prix gelé

Décisions de Julien (23 déc.) : pause « **Oui, 1 à 3 mois** » ; « ton prix est gelé tant que tu restes abonné » : « **Oui** ».
Branche `claude/pause-prix-gele-23dec`, partie de `claude/train-app-6-23dec` (grille 9,99 / 19,99 / 24,99, CGV v5).

## Ce que voit le vendeur

- **Paramètres → Abonnement → Résilier** (le seul endroit où la pause est proposée) : un abonné **au mois, actif** voit
  d'abord « **Plutôt faire une pause ?** » avec trois choix datés (« 1 mois · reprise le 28 février »…), « Non, résilier »
  et « Garder mon abonnement ». Une confirmation dit : VRM jusqu'au dernier jour payé, puis rien prélevé, aperçu,
  données intactes, reprise seule le …, au prix … (son prix gelé, remise à vie comprise).
- **Pause prévue** (le mois payé continue) : la tête « Pause prévue · Pause du … au … », le montant de la reprise,
  « Annuler la pause ».
- **En pause** : état « En pause · Reprise le … », « Rien n'est prélevé, tes données restent intactes. Le … : 6,99 € »,
  « **Reprendre maintenant** » (confirmé, le montant prélevé aujourd'hui), « Ton prix est gelé… », Résilier (l'abonnement
  s'arrête au lieu de reprendre). Ailleurs, l'app se comporte **comme sans abonnement** (aperçu flouté, aucune action) ;
  les données d'**avant** la pause restent nettes (`finAncien` = début de la pause). La carte flottante dit « En pause
  jusqu'au … » et ouvre l'écran Abonnement.
- **Page des offres** (`/tarifs`) : la ligne « Ton prix est gelé tant que tu restes abonné » sous le chapeau, et une
  carte « Une pause de 1 à 3 mois » dans « Et ensuite ? ». Abonnement actif : la même phrase sous « Prochain prélèvement ».
- Textes : `src/i18n/langues/*/abonnementPause.js` (5 langues), `tarifs.prixGele`, `tarifs.apres.pause.*`.

## Les règles (proposées, à confirmer par Julien)

| règle | valeur | où |
|---|---|---|
| durées | 1, 2 ou 3 mois | `PAUSE_MOIS`, `api/_lib/pause-regle.js` |
| qui | abonnement **mensuel actif** ; refusé : essai, impayé, **annuel** (déjà payé, une pause n'économiserait rien), pause déjà prévue | `pausePossible` |
| fréquence | **une pause par 6 mois** : 183 jours après le **début** de la précédente (rangé sur l'abonnement ET le client Stripe : un nouvel abonnement ne remet pas le compteur à zéro). Une pause annulée avant de commencer ne compte pas | `PAUSE_INTERVALLE_JOURS`, `vrm_pause_derniere` |
| début | la **fin de la période payée** (aucun jour payé perdu) | `planPause` |
| reprise | le renouvellement N mois plus tard (jour de l'ancre, ramené au dernier jour du mois), `resumes_at` posé **12 h avant** : cette facture-là est prélevée | `MARGE_REPRISE_MS` |
| reprendre maintenant | pendant : la période repart d'aujourd'hui (`billing_cycle_anchor=now`, sans prorata) ⇒ un mois facturé tout de suite à son prix ; avant le début : la pause s'annule sans rien facturer | `parametresReprise` |
| changer d'offre | refusé sous une pause (« reprends-le d'abord ») | `changerPlan` |
| résilier en pause | permis : l'abonnement s'arrête au lieu de reprendre, rien prélevé | `resilier` |
| fermer son compte en pause | l'abonnement est résilié (sinon il reprendrait après l'effacement) | `arreterAbonnement` |
| essai gratuit en pause | refusé (« déjà abonné ») | `routeEssaiSansCarte` |

## Côté Stripe (vérifié dans la documentation, 23 déc.)

- `pause_collection { behavior: 'void', resumes_at }` sur l'abonnement (docs.stripe.com/billing/subscriptions/pause-payment) :
  l'abonnement **reste `active`**, ses factures sont créées puis **annulées** (aucun prélèvement, aucun e-mail ni webhook
  de facture à venir pour elles), la collecte reprend seule à `resumes_at`. Reprendre = `pause_collection=` (vide).
- **Les coupons à vie restent** : la page « Pause subscriptions » dit qu'un coupon garde sa période de validité pendant la
  pause ; un coupon `forever` s'applique « à toutes les factures, indéfiniment » (page Coupons). `pause_collection` ne
  touche pas `discounts`, et VRM n'envoie **jamais** `discounts` avec une pause ou une reprise (il remplacerait la remise).
  Donc −30 % (`vrm_premiers_vie`) et −10 % (`vrm_lancement_vie`) s'appliquent de nouveau à la reprise ; un coupon `once`
  (bienvenue, filleul) est déjà consommé à la première facture. Le montant affiché à la reprise est calculé du prix de
  l'article et de la remise encore valable (`montantReprise`, remises développées `expand[]=discounts`).
- La pause « de Stripe » plus récente (`/pause`, statut `paused`, facturation flexible) n'est **pas** utilisée : elle demande
  le mode de facturation « flexible » ; `paused` reste chez VRM le statut d'un essai fini sans carte.
- **Aucun nouvel événement de webhook** : les changements arrivent par `customer.subscription.updated` (déjà demandé).
  Une facture annulée (`invoice.created` en `void`, si Stripe en envoie) ne reçoit pas les gains de parrainage.

## Côté VRM

- La ligne `abonnements.statut` vaut **`en_pause`** (statut À NOUS, Stripe dit `active`) pendant la fenêtre
  [début, reprise[ ; `comptes_vendeurs.pause = { debut, reprise, prelevement, mois }` tant que la reprise n'est pas passée.
  **Aucune migration** : `vrm_regle_acces` (006) n'ouvre que `active`/`trialing`/`past_due` ⇒ la base refuse les écritures,
  la lecture (027) reste ; `planEffectif` traite `en_pause` comme « pas abonné » (Gratuit quand l'abonnement est obligatoire).
- Le passage à `en_pause` : par le webhook du renouvellement (à l'heure), rattrapé chaque matin par `passagePauses`
  (`api/ship-reminders.js`, comparer-et-échanger sur `maj` et `statut`, jamais un abonnement résilié). Une pause posée À
  LA MAIN dans le tableau de bord Stripe (sans les métadonnées `vrm_pause_*`) n'est pas une pause VRM : l'accès reste.
- Routes (dans `api/compte.js`, pas de 13e fonction) : `POST ?mode=pause {mois}` · `POST ?mode=reprendre-pause` —
  `api/_lib/pause-abonnement.js`. La route `abonnement` rend `pause` (avec `enCours`, `montant`) et `pausePossible`
  (`ok`, `raison`, `prochaine`, trois `propositions` avec leur montant).
- Le rappel 3 jours avant (`api/_lib/rappel-prelevement.js`) : jamais pour un renouvellement annulé par la pause ; pour le
  premier prélèvement après elle, « **Votre pause se termine** » (mail `reprise-j3`, 5 langues) — par e-mail si
  `RELANCES_SMTP_*` est posé, sinon la notification seule (l'écran le dit déjà, `rappelPrelevement.email`).

## Le prix gelé — vrai techniquement

- Un abonnement Stripe garde le `price.id` de son article : un nouveau prix (clé de recherche transférée) ne le touche pas.
  Le **seul** appel du serveur qui change l'article est le changement d'offre confirmé par l'abonné (`changerPlan`) —
  vérifié par l'audit (Z6), sur tout `api/`.
- **Trou trouvé et bouché** : l'offre d'un abonnement se reconnaissait par la **clé de recherche** de son prix
  (`planDuPrix`). Si Julien transférait la clé à un nouveau prix, l'ancien prix la perdait et l'abonné tombait en « offre
  inconnue ». Désormais la page de paiement range **`vrm_plan`** sur l'abonnement (comme le changement d'offre le faisait
  déjà) et `planDeLAbonnement` le relit quand le prix n'a plus de clé. Personne ne paie encore : tous les abonnements à
  venir le porteront.
- La carte « Ton offre » montre SON prix (celui de son abonnement), plus celui du catalogue.
- CGV **version 7** (`CGV_VERSION = '2026-12-23.7'`, avec la compta dès 19,99 € du train 6) : §2 « Ton prix est gelé tant que tu restes abonné » (ancre
  `#prix-gele` : pause comprise ; changer soi-même d'offre change le prix ; résilier puis revenir = prix du moment) ; la
  réduction à vie n'est pas interrompue par une pause ; §4 « Pause de 1 à 3 mois » (ancre `#pause`).

## Vérifications

- `node scripts/audit-pause-abonnement.cjs` : 44 contrôles exécutés sur le vrai `api/compte.js` (monde simulé
  `_monde-paiement.cjs` + `pause_collection`, métadonnées, ancre, remises) ; `--prouve` : 26/26 mutations attrapées.
- `audit-rappel-prelevement` : bloc Z (pause), rouge sur le code d'avant (Z2, Z3).
- Banc de rendu `scripts/bancs/abonnement-pause.cjs` : 59 contrôles, 390 et 1512 px, clair et sombre (le thème est vérifié),
  captures regardées (proposition, confirmation, pause prévue, en pause, carte de l'aperçu sans vente d'offre, /tarifs).
- Audits ajustés pour les nouveautés (pas affaiblis) : `audit-acces-payeur` (modes `pause`, `reprendre-pause` rangés),
  `audit-offres-finales` (3 cartes d'aperçu : + la pause), `audit-suites-serveur` (la lecture globale du passage des pauses
  jugée à part : projetée, jamais `select=data`).
- Rouges déjà présents sur `claude/train-app-6-23dec`, pas touchés : `audit-achats-plateformes` S7, `audit-achats-refonte` K2,
  `audit-politique-hotes` (`src/colis/lieuExact.js`). Sur /tarifs à 1512 px, « 24,99 € » déborde de sa carte (déjà là avant).

## Gestes de Julien

- **Aucune migration.** Rien de nouveau chez Stripe (pas d'événement de webhook en plus, pas de prix ni de coupon).
- À confirmer : la règle « une pause par 6 mois » et le refus sur la formule annuelle.
- Le rappel de fin de pause part par e-mail seulement si l'envoi est branché (`RELANCES_SMTP_*`, déjà dans sa liste).
