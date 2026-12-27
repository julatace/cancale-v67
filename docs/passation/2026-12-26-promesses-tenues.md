# 26 déc. 2026 — Les promesses rendues vraies (`claude/ro-promesses`)

Julien, devant la liste des promesses fausses ou partielles : « corrige tout alors ». Les textes : `claude/ro-offres`. Ici, les fonctions.

| sujet | règle | où | audit |
|---|---|---|---|
| Un abonné n'a jamais moins qu'un compte sans abonnement | réglage `abonnement_obligatoire` LU à 0 ⇒ droits de tout le monde (`plan: null`), l'offre reste dite (`planPaye`, `avecPlanPaye`) ; à 1, ou pas lu ⇒ droits de l'offre | `plan-regle.js` `droitsOuverts`, `offres-serveur.js` `planServeur` | `audit-acces-matrice` T12 |
| Vendue ailleurs ⇒ masquée sur Vinted | requête prouvée `PUT /api/v2/items/{id}/is_hidden {"is_hidden":bool}` depuis la page, sans geste appris ; lue avant, relue après ; réserve `vrmModifChemin='interface'` | `background.js` `<masquer-requete-regle>` | `audit-masquer-requete` |
| Avis avant un renouvellement annuel (L215-1) | une fois par échéance, entre 3 mois et 1 mois avant (mois civils) ; hors délai ⇒ rien, et le passage le dit | `cycle-mails.js` `etapeAnnuel` | `audit-avis-annuel` |
| Stock auto sans N° de VRM | quantité posée sur l'ANNONCE (`A:{id}`), elle suit son nouvel identifiant lu ; SON numéro à lui ne prouve rien (étagère partagée) | `background.js` `stockAutoGeste` | `audit-bleam-suite` |
| Rétractation en ligne (L221-21, D221-5) | « Renoncer au contrat ici », 14 jours, consommateur ; deux étapes ; demande rangée d'abord ; abonnement arrêté SANS prorata ; accusé daté ; le remboursement des jours restants = toucher de Julien (Administration → Demandes) | `retractation.js`, `Retractation.jsx` | `audit-retractation-en-ligne` |
| Virement du parrainage, page Créateurs | « bientôt » dit AVANT de remplir ; s'ouvre seul dès que la clé et les tables sont là | `affiliation-route.js`, `OutilsLien.jsx`, `createurs.js` | `audit-affiliation-bientot` |

⚠️ **Pas de remboursement (Julien, rappelé le 26 déc.)** : résilier = fin de la période payée. Un jour commencé compte comme utilisé.
⚠️ Le texte de D221-5 n'a pas pu être lu sur Légifrance d'ici (réseau) : à faire relire par un juriste.

Lecture des favoris (depuis le 15) et de la boîte (depuis le 19) : corrigée dans le code de la prochaine version (5.806), pas dans la
5.805 servie pour un onglet vinted.com (mauvais hôte). Le navigateur actif de la production était encore en 5.804.0 le 26 au soir.
Rejoué avec la forme réelle de la cloche (10 lignes) sur vinted.fr et vinted.com : lue, rangée, sans pause.

Affiliation en production : AUCUNE table `partenaires` ni `affiliation_*`. Il faut 043, 069, 072 (dans cet ordre), puis `AFFILIATION_IBAN_CLE`.
Pas encore vu à l'écran : feuille de rétractation, ligne d'Administration, e-mails « annuel » et « accusé ».
