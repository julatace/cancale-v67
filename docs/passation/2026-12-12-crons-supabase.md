# 12 déc. 2026 — Les tâches planifiées passent de GitHub à pg_cron (lot « crons-supabase »)

> ⚠️ **18 déc. (décision de Julien)** : `vrm-factures` est **DÉSACTIVÉE** et ne doit pas être réactivée ; le passage `?moment=factures` n'envoie plus rien. Une facture ne part seule que pour la vente dont l'e-mail vient d'arriver. Voir `docs/passation/2026-12-18-factures-seulement-nouvelle.md`.

Branches `claude/crons-supabase-a-12dec` (PR #2011, étape 1) et `claude/crons-supabase-12dec` (PR #2008, étape 2).
**Migration 061 APPLIQUÉE le 12 déc. à 17 h 01 UTC** (accord de Julien, par l'outil Supabase), vérifiée : voir « En service ».

## Le problème (mesuré le 12 déc. au matin, lecture seule)

Les `schedule:` de GitHub Actions ne tournent qu'**une fois par jour environ**, à des heures fausses. Sur 24 h :

| workflow | attendu | passé |
|---|---|---|
| colis-frais | toutes les 15 min | 1 |
| notifs-groupees | toutes les 15 min | 1 |
| ebay-veille-rapide | 3 par heure | 1 |
| factures-auto | toutes les 30 min | 1 |
| alertes-ebay / ebay-automatismes | chaque heure | 1 / 1 |
| surveillance | toutes les 5 min | 2 |
| sondes-statut | toutes les 10 min | 2 |
| controle-nuit-iphone | chaque nuit | 0 |

Retards : relances du matin (dues 03–07 UTC) à 19:16 UTC ; réveil à 19:19 ; résumé du soir à 08:13 UTC ;
sauvegarde (due 02:23) entre 10:30 et 19:48. Tout passage qui a lieu réussit. Et Julien va rendre le dépôt
**privé** : chaque passage planifié coûterait des minutes d'Actions (aux cadences voulues, des milliers par mois).

## Relevé de la base (12 déc., lecture seule)

- `pg_cron` 1.6.4 et `pg_net` 0.20.0 : **disponibles, PAS installées** (`cron.job` n'existe pas). ⚠️ La 060 ne
  planifie rien (son en-tête le dit : « il n'y a pas de pg_cron ») ; sa purge est appelée par le passage
  « sauvegarde ». La 060 n'est elle-même pas appliquée.
- `supabase_vault` 0.3.1 : installée (schéma `vault`).

## Ce qui est livré

1. **`supabase/migrations/061-crons-supabase.sql`** (appliquée le 12 déc.) :
   - installe `pg_cron` (schéma `pg_catalog`, comme le tableau de bord de Supabase) et `pg_net` (`extensions`) ;
   - schéma privé `vrm_cron` + fonction `vrm_cron.appeler(chemin, délai_ms)` (security definer, `search_path` vide) :
     lit le secret **`vrm_cron_secret`** dans `vault.decrypted_secrets` **au moment de l'appel**, refuse tout chemin
     qui n'est pas `/api/ship-reminders?[a-z0-9=&]+`, n'appelle que `https://vrm.center` (en dur), délai borné
     5–300 s ; fermée à `anon`, `authenticated`, `service_role` (fonction ET schéma) ;
   - **idempotente** : `cron.unschedule` de toutes les tâches `vrm-%`, puis `cron.schedule` de chacune ;
   - secret absent ⇒ la tâche échoue en le disant (`cron.job_run_details.return_message`), aucun appel ;
   - en-tête : comment poser le secret, appliquer, vérifier, annuler.
2. **Les tâches** (cadences UTC = celles des workflows d'avant, chemins identiques) :

| tâche pg_cron | cadence (UTC) | chemin | délai |
|---|---|---|---|
| `vrm-colis` | `6,21,36,51 5-21 * * *` | `?moment=colis` | 150 s |
| `vrm-groupe` | `4,19,34,49 * * * *` | `?moment=groupe` | 280 s |
| `vrm-ebayveille` | `8,38,53 * * * *` | `?moment=ebayveille` | 280 s |
| `vrm-factures` | `13,43 5-21 * * *` | `?moment=factures` | 150 s — ⛔ **désactivée le 18 déc.** (décision de Julien), retirée de la 061 |
| `vrm-alertes` | `41 * * * *` | `?moment=alertes` | 280 s |
| `vrm-ebayauto` | `23 * * * *` | `?moment=ebayauto` | 280 s |
| `vrm-sondes` | `3,13,23,33,43,53 * * * *` | `?moment=sondes` | 90 s |
| `vrm-relances-matin` | `7,37 3-7 * * *` | `?relance=1` | 300 s |
| `vrm-relances-soir` | `7,37 16-19 * * *` | `?moment=soir&relance=1` | 300 s |
| `vrm-soir-heure` | `13 16-21 * * *` | `?moment=soir&passage=heure` | 280 s |
| `vrm-reveil` | `7,37 3-11 * * *` | `?moment=reveil` | 280 s |
| `vrm-purge-historique-cron` | `47 1 * * *` | (SQL : `cron.job_run_details` > 7 j) | — |

   pg_cron est en UTC : les cadences couvrent l'heure d'été ET d'hiver, la ROUTE décide selon l'heure de Paris
   (comme avant). Aucune nouvelle fonction Vercel (12/12 inchangé). Les deux crons de `vercel.json` (matin 05:00,
   soir 18:00 UTC) restent tels quels.
3. **La route** (`api/ship-reminders.js`, `api/_lib/notif-textes.js`) : vérifiée à l'horloge simulée.
   - Matin `?relance=1` : déjà borné (5 h–10 h Paris, rappel du matin seulement avant 9 h) — rien changé.
   - Réveil `?moment=reveil` : le récapitulatif est déjà borné par vendeur (3 h après la fin de SES heures calmes) —
     rien changé. (Les rappels « Me le rappeler » posés pour 9 h restent rattrapés plus tard dans la journée s'ils
     n'ont pas pu partir : c'est la règle de rattrapage d'avant, aussi servie par le soir.)
   - Soir : `soirALHeure` refusait le matin (avant SON heure), mais **rien ne bornait la nuit** : un passage en
     retard à 23 h 50 aurait fait sonner « Demain : … ». **Nouveau** : `soirTropTard` — après **23 h 30** (Paris),
     le résumé du soir ne part plus (rien n'est mémorisé). Choix : la dernière heure choisissable est 22 h ; le
     passage horaire de 21:13 UTC tombe à 22 h 13 l'hiver.
   - Idempotence : le bail par moment (`prendreBail`) et les mémos du jour font qu'un double appel (pg_cron + garde
     GitHub) ne refait rien — inchangé.
4. **Workflows** : les 11 workflows jumeaux passent à **UN passage par jour** (garde, à une heure dans la fenêtre
   pour les passages du matin/soir) + `workflow_dispatch` ; chacun dit en tête que la cadence vit dans pg_cron.
   `surveillance.yml` (sonde externe + issue, impossible dans la base) passe de `*/5` à **une fois par heure**.
   `sauvegarde.yml` reste quotidienne ; son message d'échec dit maintenant QUOI manque, que l'export serveur tourne
   à part, et le geste exact (écrit aussi dans le résumé du run). Aucun workflow de PR touché :
   `python3 -I scripts/ci-controles.py --diff origin/main` ⇒ identiques.
5. **`scripts/audit-crons-supabase.cjs`** (110 contrôles, `--prouve` 12/12 mutations) :
   - A : chaque workflow qui appelle `/api/ship-reminders?…` (sauf `sauvegarde.yml`) a sa jumelle pg_cron, même
     chemin, même cadence d'avant ; garde ≤ 1 passage/jour ; surveillance ≤ 1/heure ; purge de l'historique ;
   - B : aucun secret dans la migration ni les workflows ; le secret vient du Vault par son nom ;
   - C : la migration **exécutée** sur un PostgreSQL jetable (doublures de pg_cron, pg_net, Vault ; droits par
     défaut « pire cas » qui donnent EXECUTE aux rôles de l'API) : rejouable, 12 tâches, l'appel construit, secret
     absent ⇒ rien, chemin étranger refusé, fermée aux rôles de l'API, secret jamais dans `cron.job` ;
   - D : le vrai `handler` exécuté à horloge simulée : soir à 23 h 45 / 1 h 10 / 08:13 UTC refusé, 20 h 13 passe ;
     relance du soir à 22 h 37 et du matin à 19:16 UTC / 4 h 07 refusées ; réveil à 19:19 UTC refusé, 8 h 37 passe.
   - Sur l'arbre d'`origin/main` : 44 rouges (A, B, C, et D1 « trop tard »). D2–D9 sont VERTS sur origin/main :
     ces gardes existaient déjà ; elles sont tenues par les mutations « soir sans heure », « relance sans fenêtre »,
     « réveil sans fenêtre ».
   - Audits suivis vers la 061 (ils lisaient la cadence dans le workflow) : `audit-surveillance-retour` (W1 + sa
     mutation), `audit-alertes-ebay` S1, `audit-ebay-temps-reel` R, `audit-colis-non-retire` P3, banc `rappel-soir` C8.

## La clé de pg_cron (12 déc., après l'accord de Julien)

Une clé DÉDIÉE, pas une copie de `CRON_SECRET` : tirée PAR la base (`vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'vrm_cron_secret', …)`),
elle n'a jamais quitté Supabase (ni fichier, ni journal, ni conversation). Vercel n'en garde que l'EMPREINTE
sha256 : variable **`CRON_SECRET_PG_SHA256`** (Production, « sensitive »). La route (`cronAutorise`, api/ship-reminders.js)
accepte `Bearer <CRON_SECRET>` OU un jeton dont le sha256 est cette empreinte ; comparaisons en temps constant ; un jeton
vide, une empreinte absente ou mal formée n'ouvrent rien ; rien de configuré ⇒ 503. Audit : `audit-crons-supabase` §E
(fonction et route exécutées ; mutations « clé vide acceptée », « empreinte comparée en clair », « CRON_SECRET seul »).
Rotation : `vault.update_secret` avec une nouvelle valeur tirée de même, puis la nouvelle empreinte sur Vercel et un redéploiement.

**En deux étapes** : (1) PR « crons-supabase-a » — migration, route, audits ; fusion, production prête, 061 appliquée,
vérifiée ; (2) PR #2008 — les workflows ramenés à une garde quotidienne, la surveillance à une fois par heure.

## En service (12 déc., vérifié en lecture seule)

- PR #2011 fusionnée (8487037) ; production Vercel `dpl_J6xhHh5ov42mHCzFeSpWKvwUDFie` READY avec `CRON_SECRET_PG_SHA256`.
- 061 appliquée à 17 h 01 UTC : pg_cron 1.6.4 et pg_net 0.20.0 installés ; `cron.job` : **12** tâches `vrm-…`, 12 actives ;
  `vrm_cron.appeler` : exécution refusée à anon, authenticated, service_role.
- De 17 h 03 à 17 h 23 UTC : **12** passages, **12** `succeeded` dans `cron.job_run_details` ; **12** réponses **200** dans
  `net._http_response` (sondes ×3, groupe, colis, relances-soir, ebayveille, factures, soir-heure, ebayauto…), `echecs: 0`
  partout : la clé du Vault est acceptée par la route. Aucune ligne écrite à la main en base.
- Pas encore passées à l'heure de la vérification : alertes (:41), relances-matin et reveil (3 h–11 h UTC), purge (1 h 47).
- Étape 2 (PR #2008) fusionnée APRÈS cette vérification : les workflows deviennent la garde quotidienne.

## Réappliquer (déjà fait le 12 déc. ; utile après une annulation)

1. Le secret `vrm_cron_secret` est déjà dans le Vault (tiré par la base, voir « La clé de pg_cron ») ; son empreinte est sur Vercel.
2. SQL Editor → coller `supabase/migrations/061-crons-supabase.sql` → Run.
3. Vérifier 30 min après : `select jobname, schedule, active from cron.job where jobname like 'vrm-%';` (12),
   `cron.job_run_details` (« succeeded »), `net._http_response` (200 ; `saute: hors-fenetre` est normal hors fenêtre).
4. Annuler : `select cron.unschedule(jobname) from cron.job where jobname like 'vrm-%'; drop schema if exists vrm_cron cascade;`

## Risques

- **Délai de pg_net** : `timeout_milliseconds` jusqu'à 300 s ; si pg_net coupe avant la fin, la fonction Vercel
  continue en général (réponse perdue, `net._http_response` dit « timeout ») — le travail est fait, le journal ment.
  Le statut se lit alors dans la réponse suivante / les mémos.
- **Secret dans la file de pg_net** : l'en-tête `Authorization` est écrit dans `net.http_request_queue` le temps de
  l'envoi (rôle `postgres` seul). Rotation de `CRON_SECRET` sur Vercel ⇒ mettre à jour le Vault le même jour.
- **Charge** : ≈ 300 appels/jour à vrm.center (dans les quotas d'invocations Vercel Hobby) ; chaque appel occupe
  une fonction jusqu'à 300 s (durée facturée en GB-h : à surveiller sur le tableau Vercel).
- **Doublons** : garde GitHub + pg_cron le même jour ⇒ le bail et les mémos font qu'un seul travaille.
- **Minutes GitHub en privé** : jumeaux 11 × 30 ≈ 330 min/mois + surveillance horaire ≈ 720 + sauvegarde, contrôles
  navigateur (contrôle de nuit iPhone : 2 jobs jusqu'à 120 min chacun, le plus gros poste) et la CI des PR — **non
  touchés par ce lot** ; à revoir avant de passer le dépôt en privé (forfait gratuit : 2 000 min/mois).
- **Base d'essai** (`scripts/essai/appliquer-migrations.mjs`, ESSAI_DB_URL) : y appliquer la 061 planifierait les 11 tâches
  vers vrm.center ; sans `vrm_cron_secret` dans SON Vault, chacune échoue sans rien appeler (`unschedule` les retire).
  En local, `scripts/essai/stub-storage.sql` porte des doublures de `cron`, `net`, `vault` (audit-base-essai vert).
- `controle-nuit-iphone` (0 passage) et `sauvegarde` (secrets `SUPABASE_DB_URL` / `SAUVEGARDE_PHRASE` absents,
  geste de Julien) restent sur GitHub.
