-- Contrôles de l'essai annulé de la 056 (lecture seule, agrégats).
-- 1. Une écriture qui porte une heure inventée par le client : la base garde la sienne (dans l'essai, sur une ligne
--    du propriétaire neutre créée puis annulée avec le reste).
insert into public.app_data (owner, id, data, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'essai_056_horloge', '{}', '2001-01-01');
select (updated_at > now() - interval '1 minute')::text as heure_de_la_base
  from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'essai_056_horloge';
-- 2. L'index sert la lecture « depuis » d'un vendeur.
explain (costs off) select id from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and updated_at >= now() - interval '1 hour';
-- 3. Le marqueur.
select count(*) as marqueur from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'app_data_maj_fiable';
-- 4. Les lignes `harvest_*` sans `capturedAt` (leur heure de secours changera de sens : à regarder si non nul).
select count(*) as harvest_sans_captured_at from public.app_data where id like 'harvest\_%' and coalesce(meta->>'capturedAt', data->>'capturedAt') is null;
