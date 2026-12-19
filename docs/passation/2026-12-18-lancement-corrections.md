# 18 déc. 2026 · Corrections de la revue « prêt pour le lancement » (points 4, 5, 8, 9, 11)

Branche `claude/lancement-corrections-18dec`. Code et documents seulement : rien n'a été changé chez Stripe,
Vercel ni Supabase.

## 4 · Webhook Stripe : une seule liste de 12 événements
- `EVENEMENTS_WEBHOOK` (`api/_lib/ouverture-paiements.js`) = tout ce que `webhook()` d'`api/compte.js` traite :
  les 5 d'avant + `invoice.payment_failed`, `invoice.created` + `EVENEMENTS_ANNULATION` (5 remboursements/litiges),
  qui vit désormais dans le même fichier et que `api/compte.js` importe.
- L'écran « Ouvrir les paiements » lit la liste du serveur (plus de « 5 événements » écrit en dur) ; un point
  Stripe réglé avec les 5 anciens passe « À faire » et nomme les 7 oubliés.
- `docs/ouvrir-aux-clients.md` (qui disait « les invoice.* sont ignorés ») et le guide de Julien
  (`2026-11-12-guide-paiement-julien.md`) recopient la liste entre `<!-- evenements-webhook -->`.
- `scripts/audit-webhook-evenements.cjs` (8 mutations vues ; 10 rouges sur `origin/main`).
- **Geste de Julien** : Stripe → Webhooks → son point → cocher les 12 (liste du guide, §4c).

## 5 · La vitrine et la règle d'accès
- La page publique ne lit pas la base (elle doit s'afficher sans attendre) : `ACCES_OFFERT` reste la valeur de la
  page, mais `api/_lib/vitrine-acces.js` l'IMPORTE et la compare à `vrm_reglages.abonnement_obligatoire` (même
  règle que `vrm_acces`). `/api/sante` publie `vitrine: { etat: ok|diverge|pas-su, base, vitrine }` (gardé 30 s).
- `diverge` ⇒ la sonde après mise en ligne (`verifier-production.mjs`) échoue et la surveillance horaire
  (`surveiller-prod.mjs`) ouvre son ticket GitHub avec la phrase « page publique et accès en désaccord ».
- `scripts/audit-vitrine-acces.cjs` : 10 combinaisons exécutées, le VRAI `/api/sante` dans le monde simulé,
  la surveillance exécutée, 7 mutations vues. Listes blanches de `/api/sante` mises à jour (`audit-sante-publique`,
  `audit-abonnement`, `audit-signalement`, `audit-confiance`).
- **Le jour J** : basculer la base ET `ACCES_OFFERT` dans la même heure ; tant que les deux ne concordent pas,
  l'alerte sonne.

## 8 · L'aide d'installation
- `public/aide/extension.html` disait « 5.409.0 » : la phrase porte maintenant une case remplie par
  `public/aide/aide.js` depuis `public/extension-version.json` (« la plus récente » sans JavaScript ou si le
  fichier est illisible). Source : `{{version-extension}}` dans `scripts/aide-contenu.cjs`.
- `scripts/audit-aide-version-extension.cjs` exécute `aide.js` sur une fausse page (4 mutations vues).

## 9 · Confidentialité
- Ajoutés aux sous-traitants : Brevo (envoi des e-mails), ImprovMX (réception @vrm.center), Google (Gmail :
  boîte de contact, relais des e-mails transférés), GitHub (copie chiffrée des sauvegardes, sondes) ; Supabase
  mentionne le stockage de fichiers. La page n'est qu'en français (pas de version traduite).
- Vercel Web Analytics n'a jamais été activé sur Vercel : retiré de la politique et de la page des cookies ; le
  `public/stats.js` ne fait plus rien tant que `MESURE_AUDIENCE = false` (`src/accueil-reglages.js`, recopiée dans stats.js).
  Pour l'allumer un jour : Vercel + la constante + les deux pages (l'audit l'exige).
- `scripts/audit-confidentialite-sous-traitants.cjs` (6 mutations vues ; 7 rouges sur `origin/main`).
- **Geste de Julien** : relire la politique (avec le juriste).

## 11 · Restauration
- `docs/sauvegarde-restauration.md` : les 12 tâches pg_cron appellent la PRODUCTION depuis une copie restaurée ⇒
  `update cron.job set active = false;` dans la copie, dans la première minute (jamais sur la vraie base) ;
  Storage hors sauvegarde ; nouveau §2 bis « restaurer UN client » (export quotidien, sauvegarde Supabase,
  copie chiffrée GitHub), aucun secret écrit.
