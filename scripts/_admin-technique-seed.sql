-- Base INVENTÉE pour scripts/audit-admin-technique.cjs (jamais la production) : la FORME des tables que la 069 lit,
-- avec des contenus personnels piégés (e-mail, titre, message, commande de tâche, texte de requête, appareil complet)
-- qui ne doivent JAMAIS ressortir de `vrm_admin_technique`.
create table if not exists auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz);
create table public.vinted_accounts (owner uuid, login text);
create table public.abonnements (owner uuid, statut text, plan text, mode_test boolean default false);
grant select on public.vinted_accounts, public.abonnements to service_role;
create schema if not exists storage;
create table storage.objects (id bigserial primary key, name text, metadata jsonb);
drop table if exists sauvegarde.journal_ecritures;
create table sauvegarde.journal_ecritures (at timestamptz default now(), role text, uid uuid, tbl text, row_id text, op text, agent text);
create schema if not exists cron;
create table cron.job (jobid bigserial primary key, jobname text, schedule text, command text, active boolean default true);
create table cron.job_run_details (jobid bigint, status text, start_time timestamptz, end_time timestamptz, return_message text);
create table public.pg_stat_statements (dbid oid, query text, calls bigint, total_exec_time double precision);

-- Trois comptes VRM (A = gros vendeur, B = moyen, C = inscrit sans rien), le propriétaire neutre.
insert into auth.users (id, email, created_at) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'piege.a@exemple.fr', now() - interval '70 days'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'piege.b@exemple.fr', now() - interval '20 days'),
  ('cccccccc-0000-4000-8000-000000000003', 'piege.c@exemple.fr', now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000000000', 'neutre@exemple.fr', now() - interval '90 days');
insert into public.vinted_accounts values ('aaaaaaaa-0000-4000-8000-000000000001', 'pseudo_piege'), ('bbbbbbbb-0000-4000-8000-000000000002', 'autre_piege');
insert into public.abonnements values ('aaaaaaaa-0000-4000-8000-000000000001', 'active', 'solo', false), ('bbbbbbbb-0000-4000-8000-000000000002', 'active', 'solo', true);
insert into storage.objects (name, metadata) values ('photo-piege-nike.jpg', '{"size": 120000}'), ('b.pdf', '{"size": 80000}');

insert into public.app_data (owner, id, data) select 'aaaaaaaa-0000-4000-8000-000000000001', 'harvest_3175765377_txn_' || g,
  jsonb_build_object('capturedAt', to_char(now() - (g || ' hours')::interval, 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'payload', jsonb_build_object('title', 'TITRE PIEGE Nike Air Max ' || g, 'price', '{"amount":"99"}'::jsonb))
  from generate_series(1, 40) g;
insert into public.app_data (owner, id, data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'main', '{"nums": {"1": "MESSAGE PIEGE bonjour"}}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'main', '{}'),
  ('cccccccc-0000-4000-8000-000000000003', 'main', '{}'),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'lbc_listings', jsonb_build_object('capturedAt', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'presence_x1', jsonb_build_object('atMs', 1, 'ver', '5.684.0')),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'presence_x2', jsonb_build_object('atMs', 1, 'ver', '5.676.0')),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'actions_compte_3175765377_0123456789abcdef', jsonb_build_object('ts', jsonb_build_array((extract(epoch from now()) * 1000)::bigint - 60000, (extract(epoch from now()) * 1000)::bigint - 7200000), 'lec', jsonb_build_array((extract(epoch from now()) * 1000)::bigint - 1000), 'jour', jsonb_build_object('d', to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD'), 'n', 7))),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'push_journal', jsonb_build_object('n', 3, 'entrees', jsonb_build_array(
     jsonb_build_object('at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'etat', 'envoyee', 'titre', 'NOTIF PIEGE vendue', 'texte', 'acheteur piege'),
     jsonb_build_object('at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'etat', 'echec', 'titre', 'NOTIF PIEGE 2'),
     jsonb_build_object('at', '2020-01-01T00:00:00Z', 'etat', 'envoyee')))),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'email_reception_1734', jsonb_build_object('at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'etat', 'integre', 'subject', 'SUJET PIEGE')),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'email_reception_1735', jsonb_build_object('at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'etat', 'integre')),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'email_reception_1736', jsonb_build_object('at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'etat', 'erreur')),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'coffre_nike_julien_secret', '{}');

-- Le journal : A écrit chaque jour depuis 70 jours, B le lendemain de son inscription seulement.
insert into sauvegarde.journal_ecritures (at, role, uid, tbl, row_id, op, agent)
  select now() - (d || ' days')::interval, 'authenticated', 'aaaaaaaa-0000-4000-8000-000000000001', 'app_data', 'harvest_3175765377_txn_' || d, 'UPDATE',
         'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) APPAREIL-PIEGE'
    from generate_series(0, 69) d;
insert into sauvegarde.journal_ecritures (at, role, uid, tbl, row_id, op, agent) values
  (now() - interval '19 days', 'authenticated', 'bbbbbbbb-0000-4000-8000-000000000002', 'app_data', 'main', 'UPDATE', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7)'),
  (now() - interval '19 days', 'authenticated', 'bbbbbbbb-0000-4000-8000-000000000002', 'app_data', 'main', 'UPDATE', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7)'),
  (now() - interval '19 days', 'authenticated', 'bbbbbbbb-0000-4000-8000-000000000002', 'app_data', 'main', 'UPDATE', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7)'),
  (now() - interval '1 day', 'service_role', null, 'app_data', 'push_journal', 'UPDATE', 'node');

insert into cron.job (jobname, schedule, command) values ('vrm-colis', '6,21,36,51 5-21 * * *', 'select vrm_cron.appeler(''/api/ship-reminders?moment=colis'', COMMANDE-PIEGE)');
insert into cron.job_run_details values (1, 'succeeded', now() - interval '10 minutes', now() - interval '10 minutes' + interval '8 ms', 'RETOUR-PIEGE'), (1, 'failed', now() - interval '2 days', now() - interval '2 days', 'x');
insert into public.pg_stat_statements values
  ((select oid from pg_database where datname = current_database()), 'WITH pgrst_source AS (UPDATE "public"."app_data" SET "data" = ''REQUETE-PIEGE piege.a@exemple.fr''', 100, 35000.5),
  ((select oid from pg_database where datname = current_database()), 'select * from public.app_data where id = ''REQUETE-PIEGE''', 9, 12.0);
