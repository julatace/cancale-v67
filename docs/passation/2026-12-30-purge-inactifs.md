# 30 déc. 2026 — Données effacées après 6 mois sans abonnement (branche `claude/v18-purge-30dec`)

**Décision de Julien (par écrit, 30 déc.)** : les données d'un vendeur dont l'abonnement est fini sont effacées après
**6 mois sans abonnement** ; il est prévenu par e-mail **30 jours avant** (à 5 mois), avec « Tout télécharger ».
Remplace la règle du 8 nov. « Sans abonnement : … rien n'est supprimé » (CLAUDE.md §3).

## Aujourd'hui : rien n'est effacé
`ACCES_OFFERT = true` (src/accueil-reglages.js) ⇒ le passage s'arrête avant toute lecture (`arret: 'acces offert : rien efface'`),
l'app ne montre aucune date. Et tant que `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` ne sont pas posés, il s'arrête aussi
(`smtp non configure : rien efface`) — même avec un avis et un constat déjà posés. Les deux doivent changer pour que ça s'allume.

## Où
- **Le passage** : `api/_lib/clients-partis.js` `passageClientsPartis`, appelé par le cron du matin existant
  (`api/ship-reminders.js`) — aucune fonction de plus (12/12), aucune migration. L'effacement : `effacerCompte`
  (api/_lib/effacer-compte.js, la même que « Supprimer mon compte » : toutes ses lignes, comptes, adresses, jetons, compteurs,
  photos, puis la connexion ; restent ses factures Pro, 10 ans). Pierre tombale : `noterJournal` (`vrm_suppression_<empreinte>`
  au propriétaire neutre, des NOMBRES seulement : lignes avant/effacées, `inactif6mois`, `joursDepuisFin`).
- **L'avis** : `mailAvis`, textes `avis.*` de `api/_lib/mail-textes.js` (5 langues) : quoi (articles, N°, prix d'achat,
  registre URSSAF, notes, réglages), quand (la date), comment garder (reprendre, ou « Tout télécharger » — un lien, aucune pièce jointe).
- **L'écran** : `mode=abonnement` (api/compte.js) rend `effacement: { le }` par `effacementDuCompte` (même règle) ; l'app :
  `src/abonnement/EffacementPrevu.jsx` dans la carte d'aperçu (App.jsx `ApercuSansAbonnement`) et l'écran Abonnement
  (état `expire`) ; `EXPORT_FERME` dit la date. Textes `purge.*` (`src/i18n/langues/*/purgeInactifs.js`).
- **Le fichier** : `src/toutTelecharger.js` — `telechargerTout` (route RGPD `mode=mes-donnees&pieces=0`, paginée, projetée :
  un JSON, les PDF de bordereaux NON inclus, leur résumé seulement, et le fichier le dit `sans_pdf`) ; `planRestauration`
  (Réglages → Sauvegarde → « Restaurer “Tout télécharger” »).

## Les gardes (toutes exigées ; « pas su » ⇒ rien)
- **(a)** abonnement LU et FINI : statut Stripe `canceled` relu chez Stripe, `ended_at` lu, pas un essai fini (`ended_at ≤
  trial_end + 1 j`), aucun autre abonnement vivant du client ; accès du vendeur relu (`vrm_acces_pour`) = **false**
  (offert, essai, « pas su » ⇒ rien) ; `ACCES_OFFERT` ⇒ rien. ⚠️ Plus étroit qu'avant : `paused`, `incomplete_expired` ne comptent plus.
- **(b)** fin il y a plus de 183 jours.
- **(c)** avis `envoye` (accepté par le SMTP), daté, rangé (`vrm_depart_avis` : date, empreinte de l'adresse — jamais l'adresse),
  à SON adresse confirmée, ≥ 30 j avant ; adresse changée depuis ⇒ nouvel avis.
- **(d)** ni connexion (`last_sign_in_at`), ni app ouverte (`revuLe`, posé par `mode=abonnement`), ni réabonnement depuis
  l'avis (ligne `abonnements` relue juste avant) ; revenu ⇒ avis levé, un nouveau partira si l'abonnement reste fini.
- **(e)** jamais le propriétaire (déclaré ; pas déclaré ⇒ le passage s'arrête), jamais le neutre `00000000-…`.
- Double constat (deux passages, ≥ 20 h), une suppression par passage, un échec arrête les suivants (comme avant).

## La restauration
Seules les clés de `SYNC_KEYS`, sans le marqueur serveur `vrm_numerotation`, ni comptes, ni clés. N'**ajoute** que ce qui manque :
une valeur présente n'est jamais remplacée ; une fiche dont le N° est porté ICI par une autre annonce n'est pas posée (conflit dit),
ni le prix / la note rangés sous ce N° ; le pool des N° est une union (jamais rétréci). Fermée sans abonnement (la base refuse
d'écrire) et avant le chargement du nuage. Limite connue : le marqueur `vrm_numerotation` (coupure du 11 oct.) n'est pas recopié.

## Preuves
- `node scripts/audit-purge-inactifs.cjs` (71 verts) · `--base` : rouge sur origin/main · `--prouve` : 21/21 mutations attrapées.
- `audit-clients-partis` remis au calendrier de 6 mois ; `audit-mails-bilan-masse` mesure le passage avec SMTP et accès payant.
- Banc `scripts/bancs/purge-effacement.cjs` (390/1512, clair/sombre, fr/de).
