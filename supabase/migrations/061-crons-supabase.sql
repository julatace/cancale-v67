-- ════════════════════════════════════════════════════════════════════════════
-- 061 — LES TÂCHES PLANIFIÉES DE VRM PASSENT DE GITHUB À pg_cron (12 déc. 2026, lot « crons-supabase »).
-- PAS APPLIQUÉE. Récit et mesures : docs/passation/2026-12-12-crons-supabase.md.
-- Contrôle : node scripts/audit-crons-supabase.cjs (rouge sur origin/main ; --prouve : mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI. Mesuré le 12 déc. (lecture seule) : les « schedule » de GitHub Actions ne tournent qu'UNE fois par
-- jour environ, à des heures fausses (colis toutes les 15 min ⇒ 1 passage en 24 h ; relances du matin à 19:16 UTC ;
-- résumé du soir à 08:13 UTC). Et un dépôt PRIVÉ paierait chaque passage en minutes d'Actions. pg_cron tourne DANS
-- la base (gratuit, à la minute, en UTC) ; pg_net fait l'appel HTTPS. AUCUNE nouvelle fonction Vercel : chaque tâche
-- appelle la MÊME adresse que le workflow GitHub d'avant (`/api/ship-reminders?moment=…`), avec le même en-tête
-- `Authorization: Bearer <CRON_SECRET>`. Les routes décident seules (fenêtres de Paris, bail, mémos du jour) :
-- un appel en double (GitHub de garde + pg_cron) ne refait rien.
--
-- RELEVÉ DU 12 DÉC. (lecture seule) : pg_cron 1.6.4 et pg_net 0.20.0 sont DISPONIBLES mais PAS installées
-- (`cron.job` n'existe pas ; la 060 ne planifie rien, elle est appelée par le passage « sauvegarde ») ;
-- supabase_vault 0.3.1 est installée (schéma `vault`).
--
-- ── AVANT D'APPLIQUER : UNE CLÉ DÉDIÉE, NÉE DANS LE VAULT (jamais vue, jamais dans le dépôt ni ce fichier) ────
--   Nom EXACT : vrm_cron_secret. Ce n'est PAS le CRON_SECRET de Vercel : une clé à part, tirée au hasard PAR la
--   base (32 octets, hexadécimal), que personne ne lit. Vercel n'en garde que l'EMPREINTE (sha256), dans la
--   variable `CRON_SECRET_PG_SHA256` (production) ; la route accepte `Bearer <CRON_SECRET>` OU une clé dont
--   l'empreinte est celle-là (api/ship-reminders.js `cronAutorise`). Dans l'éditeur SQL :
--       select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'vrm_cron_secret', 'pg_cron → vrm.center (061)');
--       select encode(extensions.digest(decrypted_secret, 'sha256'), 'hex') from vault.decrypted_secrets where name = 'vrm_cron_secret';
--   puis coller CETTE EMPREINTE (64 caractères) dans Vercel → Settings → Environment Variables →
--   CRON_SECRET_PG_SHA256 (Production), et redéployer. Changer la clé : `vault.update_secret` avec une nouvelle
--   valeur tirée de la même façon, puis la nouvelle empreinte sur Vercel.
--   Sans ce secret, chaque passage ÉCHOUE et le dit (`cron.job_run_details.return_message` : « vrm_cron_secret
--   absent du Vault ») : aucun appel ne part sans clé.
--
-- ── APPLIQUER ────────────────────────────────────────────────────────────────────────────────────────────────
--   Supabase → SQL Editor → coller ce fichier entier → Run. Il est IDEMPOTENT : le recoller retire les tâches
--   `vrm-…` existantes et les replanifie (rien d'autre n'est touché).
--   (Si l'éditeur refuse `create extension pg_cron` : Database → Extensions → activer pg_cron et pg_net, puis recoller.)
--
-- ── VÉRIFIER (lecture seule) ─────────────────────────────────────────────────────────────────────────────────
--   select jobname, schedule, active from cron.job where jobname like 'vrm-%' order by jobname;     -- 12 lignes
--   select j.jobname, d.status, d.return_message, d.start_time from cron.job_run_details d
--     join cron.job j using (jobid) order by d.start_time desc limit 30;                             -- « succeeded »
--   select id, status_code, error_msg, left(content, 160) as debut, created
--     from net._http_response order by created desc limit 30;                                       -- 200 attendus
--   (pg_net garde ses réponses 6 h ; un 200 avec `saute: hors-fenetre` est NORMAL hors de la fenêtre de Paris.)
--
-- ── ANNULER (rend l'état d'avant ; les workflows GitHub restent en garde) ─────────────────────────────────────
--   select cron.unschedule(jobname) from cron.job where jobname like 'vrm-%';
--   drop schema if exists vrm_cron cascade;
--   -- et, si on n'en veut plus : supprimer le secret « vrm_cron_secret » dans Project Settings → Vault.
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) :
--   1. installe pg_cron et pg_net (si absentes) ;
--   2. crée le schéma PRIVÉ `vrm_cron` (pas exposé par l'API : ni anon, ni un vendeur connecté, ni la clé de
--      service par PostgREST ne peuvent l'appeler) et sa fonction `vrm_cron.appeler(chemin, délai)` : elle lit le
--      secret dans le Vault AU MOMENT de l'appel, refuse tout chemin qui n'est pas `/api/ship-reminders?…`, et
--      n'appelle QUE https://vrm.center (adresse écrite en dur) ;
--   3. planifie les 11 tâches qui étaient sur GitHub (mêmes chemins, mêmes `moment`, mêmes heures UTC) et une
--      purge de l'historique de pg_cron (`cron.job_run_details`, 7 jours).
-- CE QU'IL NE FAIT PAS : aucune ligne de vendeur n'est lue ni écrite ; aucune table de VRM n'est touchée.
-- Restent sur GitHub : la sauvegarde (pg_dump chiffré), la surveillance externe (issue), les contrôles navigateur.
-- Restent sur Vercel : les deux crons de vercel.json (matin 05:00 UTC, soir 18:00 UTC).
-- ════════════════════════════════════════════════════════════════════════════

-- Les deux extensions, si le serveur les offre (Supabase : oui). Sur un PostgreSQL nu (bancs, base d'essai locale), des
-- doublures des schémas `cron`, `net` et `vault` sont posées avant (scripts/essai/stub-storage.sql) ; sans elles ni
-- les extensions, la suite échoue en le disant (« schema "cron" does not exist »).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
end $$;

create schema if not exists vrm_cron;
revoke all on schema vrm_cron from public;
revoke all on schema vrm_cron from anon, authenticated, service_role;

-- L'appel : un GET asynchrone (pg_net) ; la réponse arrive dans net._http_response. Le délai suit celui du
-- `curl -m` du workflow d'avant (5 s à 300 s) ; la fonction Vercel a 300 s (vercel.json).
create or replace function vrm_cron.appeler(chemin text, delai_ms integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  cle text;
begin
  if chemin is null or chemin !~ '^/api/ship-reminders\?[a-z0-9=&]+$' then
    raise exception 'vrm_cron.appeler : chemin refusé (%)', chemin;
  end if;
  select s.decrypted_secret into cle from vault.decrypted_secrets s where s.name = 'vrm_cron_secret' limit 1;
  if cle is null or length(cle) < 16 then
    raise exception 'vrm_cron_secret absent du Vault : aucun appel (geste : en-tête de supabase/migrations/061-crons-supabase.sql)';
  end if;
  return net.http_get(
    url := 'https://vrm.center' || chemin,
    headers := jsonb_build_object('Authorization', 'Bearer ' || cle, 'User-Agent', 'vrm-pg-cron/1'),
    timeout_milliseconds := least(greatest(coalesce(delai_ms, 5000), 5000), 300000)
  );
end;
$$;
revoke all on function vrm_cron.appeler(text, integer) from public;
revoke all on function vrm_cron.appeler(text, integer) from anon, authenticated, service_role;

-- Idempotent : on retire TOUTES les tâches `vrm-…` (celles d'un collage précédent), puis on les replanifie.
select cron.unschedule(jobname) from cron.job where jobname like 'vrm-%';

-- ── Les tâches venues de GitHub (10 depuis le 18 déc. : `vrm-factures` retirée) (heures en UTC, comme les `cron:` des workflows) ──────────────────────────
-- .github/workflows/colis-frais.yml — statut des colis actifs, toutes les 15 min de 5 h à 21 h UTC
select cron.schedule('vrm-colis', '6,21,36,51 5-21 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=colis', 150000)$$);
-- .github/workflows/notifs-groupees.yml — résumés groupés, remises, republication programmée, « Vendu ! »
select cron.schedule('vrm-groupe', '4,19,34,49 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=groupe', 280000)$$);
-- .github/workflows/ebay-veille-rapide.yml — relecture eBay rapprochée (la minute 23 est celle de ebayauto)
select cron.schedule('vrm-ebayveille', '8,38,53 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=ebayveille', 280000)$$);
-- .github/workflows/factures-auto.yml — ⚠️ (18 déc., décision de Julien) `vrm-factures` RETIRÉE : ce passage envoyait des
-- factures d'anciennes ventes (FA-0041, FA-0042 le 18 déc. à 05:13). Désactivée en base le 18 déc.
-- (cron.alter_job(4, active := false)) ; ne JAMAIS la replanifier (supabase/NOTE-2026-12-18-vrm-factures-desactive.md).
-- Avant : '13,43 5-21 * * *' → /api/ship-reminders?moment=factures. Rejouer cette migration ne la recrée plus.
-- .github/workflows/alertes-ebay.yml — alertes d'achat eBay, chaque heure
select cron.schedule('vrm-alertes', '41 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=alertes', 280000)$$);
-- .github/workflows/ebay-automatismes.yml — automatismes eBay + veille de l'heure, chaque heure
select cron.schedule('vrm-ebayauto', '23 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=ebayauto', 280000)$$);
-- .github/workflows/sondes-statut.yml — sondes de vrm.center/statut, toutes les 10 min
select cron.schedule('vrm-sondes', '3,13,23,33,43,53 * * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=sondes', 90000)$$);
-- .github/workflows/relances-matin.yml — relances du matin (la route ne fait rien hors de 5 h–10 h à Paris)
select cron.schedule('vrm-relances-matin', '7,37 3-7 * * *', $$select vrm_cron.appeler('/api/ship-reminders?relance=1', 300000)$$);
-- .github/workflows/relances-soir.yml — relances du soir (la route ne fait rien hors de 18 h–21 h 30 à Paris)
select cron.schedule('vrm-relances-soir', '7,37 16-19 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=soir&relance=1', 300000)$$);
-- .github/workflows/resume-soir-heure.yml — résumé du soir à l'heure choisie (18–22 h à Paris ; rien après 23 h 30)
select cron.schedule('vrm-soir-heure', '13 16-21 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=soir&passage=heure', 280000)$$);
-- .github/workflows/reveil-notifs.yml — récapitulatif au réveil (la route attend la fin des heures calmes de CHAQUE vendeur)
select cron.schedule('vrm-reveil', '7,37 3-11 * * *', $$select vrm_cron.appeler('/api/ship-reminders?moment=reveil', 280000)$$);

-- ── L'historique de pg_cron ne grandit pas sans fin (≈ 2 000 lignes par jour) ────────────────────────────────
select cron.schedule('vrm-purge-historique-cron', '47 1 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
