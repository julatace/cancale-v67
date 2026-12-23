-- ════════════════════════════════════════════════════════════════════════════
-- 075 — L'HORLOGE SERVEUR DES ANNONCES eBAY « PRÉVUES » (23 déc. 2026, décision de Julien : « oui fais tout »).
-- PAS APPLIQUÉE. Julien la relit et l'applique lui-même. Récit : docs/passation/2026-12-23-finitions-ebay.md.
-- Contrôle : node scripts/audit-prevues-ebay-serveur.cjs (rouge sur l'avant ; --prouve : mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI. Une annonce eBay « Prévue » (programmation d'eBay payante, pas sue, ou au-delà de 3 semaines : VRM la publie
-- lui-même à l'heure) n'était publiée que par l'app, onglet eBay ouvert. Cette tâche appelle toutes les 5 minutes
-- `/api/ship-reminders?moment=ebayprevues` (api/_lib/ebay-prevues.js) : seules les lignes `ebay_brouillons` DUES sont lues,
-- une prévue partie n'est jamais renvoyée (identifiant d'envoi rangé avant l'envoi), une lecture ratée n'écrit rien.
--
-- PRÉREQUIS : la 061 (supabase/migrations/061-crons-supabase.sql) — pg_cron, pg_net, le schéma privé `vrm_cron` et sa
-- fonction `vrm_cron.appeler(chemin, délai)` qui lit la clé `vrm_cron_secret` dans le Vault AU MOMENT de l'appel, n'appelle
-- QUE https://vrm.center et refuse tout chemin qui n'est pas `/api/ship-reminders?…`. AUCUN secret n'est écrit ici : la clé
-- reste dans le Vault (son empreinte sur Vercel : `CRON_SECRET_PG_SHA256`, voir l'en-tête de la 061). Sans la 061, ce
-- fichier s'arrête en le disant, sans rien planifier.
--
-- ⚠️ REJOUER LA 061 RETIRE CETTE TÂCHE (la 061 commence par retirer toutes les tâches `vrm-…`) : recoller ce fichier ensuite.
--
-- ── APPLIQUER ────────────────────────────────────────────────────────────────────────────────────────────────
--   Supabase → SQL Editor → coller ce fichier entier → Run. IDEMPOTENT : le recoller replanifie la même tâche, une seule fois.
-- ── VÉRIFIER (lecture seule) ─────────────────────────────────────────────────────────────────────────────────
--   select jobname, schedule, active from cron.job where jobname = 'vrm-ebayprevues';                 -- 1 ligne
--   select d.status, d.return_message, d.start_time from cron.job_run_details d join cron.job j using (jobid)
--     where j.jobname = 'vrm-ebayprevues' order by d.start_time desc limit 10;                          -- « succeeded »
--   select status_code, left(content, 200) from net._http_response order by created desc limit 10;      -- 200, « moment: ebayprevues »
-- ── ANNULER ──────────────────────────────────────────────────────────────────────────────────────────────────
--   select cron.unschedule('vrm-ebayprevues');
--   (l'app continue de publier les prévues quand l'onglet eBay est ouvert, comme avant.)
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) : planifie UNE tâche, `vrm-ebayprevues`, toutes les 5 minutes (minutes 2, 7, 12…,
-- décalées des autres tâches de la 061), délai d'attente 280 s (la fonction Vercel a 300 s).
-- CE QU'IL NE FAIT PAS : aucune ligne de vendeur n'est lue ni écrite ; aucune table, aucun droit, aucune fonction n'est créé.
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('vrm_cron.appeler(text, integer)') is null then
    raise exception '075 : vrm_cron.appeler absente — appliquer d''abord supabase/migrations/061-crons-supabase.sql (rien n''est planifié)';
  end if;
end $$;

-- Idempotent : la tâche d'un collage précédent est retirée, puis replanifiée (aucune autre tâche n'est touchée).
select cron.unschedule(jobname) from cron.job where jobname = 'vrm-ebayprevues';
select cron.schedule('vrm-ebayprevues', '2-59/5 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=ebayprevues', 280000)$$);
