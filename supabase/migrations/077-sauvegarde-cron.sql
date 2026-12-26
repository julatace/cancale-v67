-- ════════════════════════════════════════════════════════════════════════════
-- 077 — L'EXPORT QUOTIDIEN DES VENDEURS PASSE À pg_cron (24 déc. 2026, propositions 35-36 : « balance les 50 »).
-- PAS APPLIQUÉE. Julien la relit et l'applique lui-même. Récit et mesures : docs/passation/2026-12-24-sauvegarde-crons.md.
-- Contrôle : node scripts/audit-cron-sauvegarde.cjs (rouge sans ce fichier ; --prouve : mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI. Mesuré le 24 déc. (lecture seule) : l'export du jour (`/api/ship-reminders?moment=sauvegarde`) n'est appelé
-- que par GitHub (.github/workflows/sauvegarde.yml, job « export-serveur »), prévu à 02:23 et 03:23 UTC, et GitHub le
-- lance avec 6 h 30 à 7 h 30 de retard (08:00–11:00 UTC). Il a tourné chaque jour, mais l'heure n'est pas tenue : une
-- panne de la matinée tombe AVANT la copie du jour. Les 11 tâches de la 061 tournent dans la base à la seconde près
-- (7 jours, 3 290 appels, 0 échec, retard max 2,6 s ; réponses HTTP 200).
--
-- LA ROUTE EXISTE EN PRODUCTION (vérifié le 24 déc.) : `if (moment === 'sauvegarde')` dans api/ship-reminders.js de
-- `main` (8ea1d7d) ; et la réponse de production du 24 déc. à 08:57 UTC porte `jour`, `copies`, `journal`, que seul ce
-- chemin rend. ⚠️ Une valeur de `moment` inconnue de la production lance le passage du MATIN (rappels à tous les vendeurs) :
-- ne JAMAIS changer le chemin ci-dessous sans vérifier la route en production.
--
-- SANS RISQUE DE DOUBLE COPIE : la route range un manifeste par jour (heure de Paris) et ne refait que les vendeurs qui
-- manquent (api/_lib/sauvegarde-quotidienne.js) ; mesuré : le second passage de GitHub rend chaque jour `copies: 0`.
-- GitHub reste en garde (il passera vers 09:00 UTC et ne copiera rien). Puis la purge du journal (060) se fait au
-- même appel, comme avant.
--
-- HEURES : 01:29 et 02:29 UTC (02:29 / 03:29 à Paris en hiver, 03:29 / 04:29 en été) : le jour de Paris a déjà changé,
-- loin des passages des vendeurs ; la minute 29 n'est prise par aucune tâche de la 061 ni par la 075 (`2-59/5`).
-- Délai d'attente 300 s (la route se donne 200 s, la fonction Vercel a 300 s).
--
-- PRÉREQUIS : la 061 (appliquée) — `vrm_cron.appeler(chemin, délai)` lit la clé `vrm_cron_secret` dans le Vault AU
-- MOMENT de l'appel, n'appelle QUE https://vrm.center et refuse tout chemin qui n'est pas `/api/ship-reminders?…`.
-- AUCUN secret ici. Sans la 061, ce fichier s'arrête en le disant, sans rien planifier.
-- ⚠️ REJOUER LA 061 RETIRE CETTE TÂCHE (la 061 commence par retirer toutes les tâches `vrm-…`) : recoller ce fichier ensuite.
--
-- ── APPLIQUER ────────────────────────────────────────────────────────────────────────────────────────────────
--   Supabase → SQL Editor → coller ce fichier entier → Run. IDEMPOTENT : le recoller replanifie la même tâche, une seule fois.
-- ── VÉRIFIER (lecture seule), le lendemain matin ─────────────────────────────────────────────────────────────
--   select jobname, schedule, active from cron.job where jobname = 'vrm-sauvegarde';                    -- 1 ligne
--   select d.status, d.return_message, d.start_time from cron.job_run_details d join cron.job j using (jobid)
--     where j.jobname = 'vrm-sauvegarde' order by d.start_time desc limit 4;                            -- « succeeded »
--   (avant 07:30 UTC, pg_net garde ses réponses 6 h) :
--   select status_code, left(content, 220) from net._http_response
--     where content like '%"moment":"sauvegarde"%' order by created desc limit 4;   -- 200 ; « copies » 11 puis 0
--   Et le run GitHub de la matinée : export-serveur dit `"copies":0` (tout était déjà fait par la base).
-- ── ANNULER ──────────────────────────────────────────────────────────────────────────────────────────────────
--   select cron.unschedule('vrm-sauvegarde');
--   (GitHub continue d'appeler la même route chaque jour, comme avant.)
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) : planifie UNE tâche, `vrm-sauvegarde`, deux fois par nuit.
-- CE QU'IL NE FAIT PAS : aucune ligne de vendeur n'est lue ni écrite par le SQL ; aucune table, aucun droit, aucune
-- fonction n'est créé ; la copie chiffrée pg_dump (job « sauvegarde » de GitHub) reste sur GitHub (il lui faut pg_dump).
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('vrm_cron.appeler(text, integer)') is null then
    raise exception '077 : vrm_cron.appeler absente — appliquer d''abord supabase/migrations/061-crons-supabase.sql (rien n''est planifié)';
  end if;
end $$;

-- Idempotent : la tâche d'un collage précédent est retirée, puis replanifiée (aucune autre tâche n'est touchée).
select cron.unschedule(jobname) from cron.job where jobname = 'vrm-sauvegarde';
select cron.schedule('vrm-sauvegarde', '29 1,2 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=sauvegarde', 300000)$$);
