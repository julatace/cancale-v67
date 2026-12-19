-- ════════════════════════════════════════════════════════════════════════════
-- 069 (BROUILLON, PAS APPLIQUÉE) — L'ADMINISTRATION « TECHNIQUE » : CE QUE PÈSE
-- ET CE QUE FAIT VRAIMENT LA BASE, EN AGRÉGATS (19 décembre 2026,
-- branche claude/admin-technique-19dec)
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (19 déc.) : « un vrai onglet statistiques … voir vraiment absolument
-- tout, pas simplement des trucs simples, par exemple l'utilisation de la base
-- de données », puis « le nombre d'utilisations par utilisateur », puis « des
-- vraies statistiques pour gérer l'application ».
--
-- MESURÉ SUR LA VRAIE BASE (19 déc., lecture seule) :
--   · base 257,5 Mo : public 119 Mo (app_data 117,6 Mo, 19 050 lignes, 2 019
--     mortes), sauvegarde 96 Mo (journal_ecritures 95,5 Mo, 498 856 lignes depuis
--     le 30 sept.), realtime 17,8 Mo (≈ 5 Mo et ≈ 8 000 messages par jour) ;
--   · 35 connexions ouvertes sur 60 (serveur Micro) ;
--   · app_data : e-mails 28,5 Mo (12 370), transactions 11,2 Mo (1 556), studio
--     8 Mo (5), conversations 3,6 Mo, étiquettes 3,3 Mo ;
--   · pg_stat_statements et pg_cron présents (12 tâches, toutes réussies) ;
--   · le journal des écritures : 11 vendeurs, 285 440 écritures connectées.
--
-- CE QUE FAIT CE FICHIER : DEUX fonctions, `public.vrm_famille_ligne(id)` (pure) et
-- `public.vrm_admin_technique(p_jours)`, SECURITY DEFINER, exécutables par la clé de
-- service SEULE (jamais anon, jamais un vendeur connecté), qui rend UN objet JSON
-- d'AGRÉGATS :
--   base (taille, connexions par état), schémas, 25 plus grosses tables (taille,
--   index, lignes vivantes et mortes, dernier nettoyage), familles de lignes
--   d'app_data (préfixe de l'identifiant : « harvest_txn », « email_reception »… ;
--   une famille de moins de 3 lignes tombe dans « autres »), 10 requêtes les plus
--   coûteuses (l'OPÉRATION et la TABLE seulement — jamais le texte de la requête),
--   tâches planifiées (nom, horaire, dernier passage, échecs sur 7 jours — jamais
--   la commande), notifications par jour et par état, lectures par jour et par
--   site, écritures par jour (vendeurs distincts, par sorte d'appareil), ce qui
--   s'écrit le plus (familles), l'entonnoir (inscrit → extension → compte relié →
--   première lecture → première action → payant), les cohortes par semaine
--   d'inscription, la rétention J1 / J7 / J30, et, PAR COMPTE (l'identifiant du
--   compte VRM, que la route d'administration joint à la liste des comptes que
--   Julien voit déjà) : lignes, octets, lectures, écritures, jours actifs,
--   notifications, e-mails reçus, actions et lectures de la dernière heure.
-- JAMAIS : un e-mail, un titre, un prix, un pseudo, un texte de message, le texte
-- d'une requête, la commande d'une tâche, une adresse IP, un en-tête complet
-- (l'appareil est réduit à « ordinateur / iphone / android / serveur / autre »).
--
-- Rien n'est écrit, rien n'est effacé. Rejouable. Chaque partie facultative
-- (journal, pg_cron, pg_stat_statements) se tait si elle manque (clé absente du
-- JSON ⇒ l'écran dit « — » et pourquoi), sans faire échouer le reste.
--
-- APPLIQUER : Supabase → SQL Editor → coller ce fichier d'un bloc → Run ⇒
-- notice « ESSAI OK : vrm_admin_technique rend N clés ».
-- ANNULER : drop function if exists public.vrm_admin_technique(int);
--           drop function if exists public.vrm_famille_ligne(text);
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

-- La famille d'un identifiant de ligne : harvest_{uid}_{sorte}… ⇒ « harvest_sorte » ;
-- sinon les un ou deux premiers mots en minuscules (« email_reception_123 » ⇒ « email_reception »).
create or replace function public.vrm_famille_ligne(p_id text)
returns text
language sql
immutable
parallel safe
set search_path = pg_catalog
as $$
  select case
    when p_id ~ '^harvest_[0-9]+_[a-z]+' then 'harvest_' || substring(p_id from '^harvest_[0-9]+_([a-z]+)')
    else coalesce(substring(p_id from '^([a-z]+(?:_[a-z]+)?)(?:_|$)'), 'autres')
  end
$$;
revoke all on function public.vrm_famille_ligne(text) from public;
revoke all on function public.vrm_famille_ligne(text) from anon, authenticated;
grant execute on function public.vrm_famille_ligne(text) to service_role;

create or replace function public.vrm_admin_technique(p_jours int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
set statement_timeout = '20s'
as $$
declare
  j int := least(greatest(coalesce(p_jours, 30), 7), 90);
  depuis timestamptz := now() - make_interval(days => j);
  djour text := to_char((now() - make_interval(days => j)) at time zone 'UTC', 'YYYY-MM-DD');
  neutre uuid := '00000000-0000-0000-0000-000000000000';
  maintenant_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  out jsonb := '{}'::jsonb;
  x jsonb;
begin
  -- 1. La base : taille, connexions par état.
  select jsonb_build_object(
    'octets', pg_database_size(current_database()),
    'max_connexions', (select setting::int from pg_settings where name = 'max_connections'),
    'connexions', (select jsonb_build_object(
        'total', count(*),
        'actives', count(*) filter (where state = 'active'),
        'inactives', count(*) filter (where state = 'idle'),
        'transaction', count(*) filter (where state like 'idle in transaction%'),
        'autres', count(*) filter (where state is null or (state not in ('active', 'idle') and state not like 'idle in transaction%')))
      from pg_stat_activity where datname = current_database()),
    'version', current_setting('server_version_num')::int)
  into x;
  out := out || jsonb_build_object('base', x);

  -- 1 bis. Le stockage des fichiers (photos, PDF) : nombre et octets, rien d'autre.
  if pg_catalog.to_regclass('storage.objects') is not null then
    begin
      execute $q$ select jsonb_build_object('octets', coalesce(sum(case when coalesce(metadata->>'size', '') ~ '^[0-9]{1,15}$' then (metadata->>'size')::bigint end), 0), 'fichiers', count(*)) from storage.objects $q$ into x;
      out := out || jsonb_build_object('stockage', x);
    exception when others then
      out := out || jsonb_build_object('stockage_erreur', sqlstate);
    end;
  end if;

  -- 2. Les schémas et les 25 plus grosses tables.
  select coalesce(jsonb_agg(jsonb_build_object('schema', s, 'octets', b) order by b desc), '[]'::jsonb) into x
  from (select n.nspname s, sum(pg_total_relation_size(c.oid))::bigint b
          from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where c.relkind in ('r', 'm') and n.nspname not in ('pg_toast', 'information_schema')
         group by 1) t;
  out := out || jsonb_build_object('schemas', x);

  select coalesce(jsonb_agg(t order by (t->>'octets')::bigint desc), '[]'::jsonb) into x
  from (select jsonb_build_object('schema', n.nspname, 'table', c.relname,
                 'octets', pg_total_relation_size(c.oid), 'index', pg_indexes_size(c.oid),
                 'lignes', coalesce(s.n_live_tup, 0), 'mortes', coalesce(s.n_dead_tup, 0),
                 'nettoyage', greatest(s.last_autovacuum, s.last_vacuum)) t
          from pg_class c join pg_namespace n on n.oid = c.relnamespace
          left join pg_stat_all_tables s on s.relid = c.oid
         where c.relkind = 'r' and n.nspname in ('public', 'auth', 'storage', 'realtime', 'cron', 'net', 'sauvegarde', 'vault')
         order by pg_total_relation_size(c.oid) desc limit 25) z;
  out := out || jsonb_build_object('tables', x);

  -- 3. Les familles de lignes d'app_data (une famille de moins de 3 lignes ⇒ « autres »).
  select coalesce(jsonb_agg(jsonb_build_object('famille', f, 'lignes', n, 'octets', b) order by b desc), '[]'::jsonb) into x
  from (select case when n < 3 then 'autres' else f end f, sum(n)::bigint n, sum(b)::bigint b
          from (select public.vrm_famille_ligne(id) f, count(*) n, sum(pg_column_size(data) + coalesce(pg_column_size(meta), 0)) b
                  from public.app_data group by 1) a
         group by 1) t;
  out := out || jsonb_build_object('familles', x);

  -- 4. Les lectures (lignes rafraîchies par l'extension) par jour et par site — une ligne compte le jour de SA dernière lecture.
  select coalesce(jsonb_agg(jsonb_build_object('jour', d, 'site', s, 'n', n) order by d, s), '[]'::jsonb) into x
  from (select left(coalesce(meta->>'capturedAt', meta->>'updatedAt', meta->>'at'), 10) d,
               case when id like 'harvest\_%' then 'vinted' when id like 'lbc\_%' then 'lbc' when id like 'ebay\_%' then 'ebay' else 'vc' end s,
               count(*) n
          from public.app_data
         where (id like 'harvest\_%' or id like 'lbc\_%' or id like 'ebay\_%' or id like 'vc\_%')
           and coalesce(meta->>'capturedAt', meta->>'updatedAt', meta->>'at') >= djour
         group by 1, 2) t
  where d ~ '^\d{4}-\d{2}-\d{2}$';
  out := out || jsonb_build_object('lectures', x);

  -- 5. Les notifications par jour et par état (le journal de chaque vendeur : l'heure et l'état seulement).
  select coalesce(jsonb_agg(jsonb_build_object('jour', d, 'etat', e, 'n', n) order by d, e), '[]'::jsonb) into x
  from (select left(en->>'at', 10) d, coalesce(en->>'etat', 'envoyee') e, count(*) n
          from public.app_data a, jsonb_array_elements(case when jsonb_typeof(a.data->'entrees') = 'array' then a.data->'entrees' else '[]'::jsonb end) en
         where a.id = 'push_journal' and en->>'at' >= djour
         group by 1, 2) t;
  out := out || jsonb_build_object('notifications', x);

  -- 6. L'entonnoir (comptes VRM, propriétaire neutre exclu).
  with u as (select id from auth.users where id <> neutre),
  ext as (select distinct owner o from public.app_data where id like 'presence\_%' or id like 'ext\_appareil\_%'),
  rel as (select owner o from public.vinted_accounts
          union select owner from public.app_data where id in ('lbc_accounts', 'ebay_tokens', 'ebay_comptes', 'vc_session')),
  cap as (select distinct owner o from public.app_data where id like 'harvest\_%' or id in ('lbc_listings', 'lbc_ventes', 'ebay_listings', 'ebay_orders', 'vc_listings', 'vc_ventes')),
  act as (select distinct owner o from public.app_data where id like 'actions\_compte\_%'
            and ((jsonb_typeof(data->'ts') = 'array' and jsonb_array_length(data->'ts') > 0)
                 or (jsonb_typeof(data->'jour') = 'object' and coalesce(data->'jour'->>'n', '') ~ '^[1-9][0-9]*$')
                 or (jsonb_typeof(data->'ev') = 'array' and jsonb_array_length(data->'ev') > 0))),
  pay as (select distinct owner o from public.abonnements where statut in ('active', 'past_due') and coalesce(mode_test, false) = false)
  select jsonb_build_object(
    'inscrits', (select count(*) from u),
    'extension', (select count(*) from u where id in (select o from ext)),
    'compte_relie', (select count(*) from u where id in (select o from rel)),
    'lecture', (select count(*) from u where id in (select o from cap)),
    'action', (select count(*) from u where id in (select o from act)),
    'payant', (select count(*) from u where id in (select o from pay)))
  into x;
  out := out || jsonb_build_object('entonnoir', x);

  -- 7. Par compte VRM : poids, lectures, notifications, e-mails, budgets de l'heure (des nombres).
  select coalesce(jsonb_agg(jsonb_build_object('owner', o, 'lignes', lignes, 'octets', octets, 'lectures', lectures,
           'notifs', notifs, 'notifs_echec', notifs_echec, 'emails', emails, 'actions_jour', actions_jour,
           'actions_heure', actions_heure, 'lectures_heure', lectures_heure)), '[]'::jsonb) into x
  from (select a.owner o, count(*) lignes, sum(pg_column_size(a.data) + coalesce(pg_column_size(a.meta), 0))::bigint octets,
               count(*) filter (where (a.id like 'harvest\_%' or a.id like 'lbc\_%' or a.id like 'ebay\_%' or a.id like 'vc\_%')
                                  and coalesce(a.meta->>'capturedAt', a.meta->>'updatedAt', a.meta->>'at') >= djour) lectures,
               coalesce(sum(case when a.id = 'push_journal' and jsonb_typeof(a.data->'entrees') = 'array'
                                 then (select count(*) from jsonb_array_elements(a.data->'entrees') en where en->>'at' >= djour) end), 0) notifs,
               coalesce(sum(case when a.id = 'push_journal' and jsonb_typeof(a.data->'entrees') = 'array'
                                 then (select count(*) from jsonb_array_elements(a.data->'entrees') en where en->>'at' >= djour and en->>'etat' = 'echec') end), 0) notifs_echec,
               count(*) filter (where a.id like 'email\_reception\_%' and a.meta->>'at' >= djour) emails,
               coalesce(sum(case when a.id like 'actions\_compte\_%' and jsonb_typeof(a.data->'jour') = 'object'
                                      and a.data->'jour'->>'d' = to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD')
                                      and coalesce(a.data->'jour'->>'n', '') ~ '^[0-9]{1,5}$'
                                 then (a.data->'jour'->>'n')::int end), 0) actions_jour,
               coalesce(sum(case when a.id like 'actions\_compte\_%' and jsonb_typeof(a.data->'ts') = 'array'
                                 then (select count(*) from jsonb_array_elements_text(a.data->'ts') v where v ~ '^\d{10,14}$' and v::bigint > maintenant_ms - 3600000) end), 0) actions_heure,
               coalesce(sum(case when a.id like 'actions\_compte\_%' and jsonb_typeof(a.data->'lec') = 'array'
                                 then (select count(*) from jsonb_array_elements_text(a.data->'lec') v where v ~ '^\d{10,14}$' and v::bigint > maintenant_ms - 3600000) end), 0) lectures_heure
          from public.app_data a where a.owner <> neutre group by a.owner) t;
  out := out || jsonb_build_object('comptes', x);

  -- 8. Le journal des écritures (facultatif) : activité par jour, par appareil, ce qui s'écrit, cohortes, rétention, par compte.
  if pg_catalog.to_regclass('sauvegarde.journal_ecritures') is not null then
    begin
      select coalesce(jsonb_agg(jsonb_build_object('jour', d, 'ecritures', n, 'vendeurs', v, 'ordinateur', o, 'iphone', i, 'android', a, 'autre', au, 'serveur', s) order by d), '[]'::jsonb) into x
      from (select to_char(at at time zone 'Europe/Paris', 'YYYY-MM-DD') d,
                   count(*) filter (where role = 'authenticated') n,
                   count(distinct uid) filter (where role = 'authenticated' and uid <> neutre) v,
                   count(*) filter (where role = 'authenticated' and coalesce(agent, '') ~* '(Macintosh|Windows|X11|Linux x86|CrOS)' and coalesce(agent, '') !~* '(iPhone|iPad|Android)') o,
                   count(*) filter (where role = 'authenticated' and coalesce(agent, '') ~* '(iPhone|iPad)') i,
                   count(*) filter (where role = 'authenticated' and coalesce(agent, '') ~* 'Android') a,
                   count(*) filter (where role = 'authenticated' and coalesce(agent, '') !~* '(Macintosh|Windows|X11|Linux x86|CrOS|iPhone|iPad|Android)') au,
                   count(*) filter (where role in ('service_role', 'postgres')) s
              from sauvegarde.journal_ecritures where at >= depuis group by 1) t;
      out := out || jsonb_build_object('activite', x);

      select coalesce(jsonb_agg(jsonb_build_object('famille', f, 'ecritures', n, 'vendeurs', v) order by n desc), '[]'::jsonb) into x
      from (select f, sum(n)::bigint n, max(v)::bigint v from (
              select case when count(*) < 3 then 'autres' else public.vrm_famille_ligne(row_id) end f, count(*) n, count(distinct uid) v
                from sauvegarde.journal_ecritures where at >= depuis and role = 'authenticated' and row_id is not null
               group by public.vrm_famille_ligne(row_id)) a group by f order by 2 desc limit 25) t;
      out := out || jsonb_build_object('ecrit', x);

      -- Les jours actifs de chaque compte sur 120 jours (une écriture connectée ce jour-là), pour les cohortes.
      with jours as (
        select distinct uid, (at at time zone 'Europe/Paris')::date d
          from sauvegarde.journal_ecritures where role = 'authenticated' and uid is not null and uid <> neutre and at >= now() - interval '120 days'),
      u as (select id, (created_at at time zone 'Europe/Paris')::date c from auth.users where id <> neutre and created_at >= now() - interval '120 days'),
      cohorte as (select date_trunc('week', c)::date semaine, id, c from u),
      sem as (select semaine, count(*) taille from cohorte group by semaine)
      select jsonb_build_object(
        'semaines', coalesce((select jsonb_agg(jsonb_build_object('semaine', s.semaine, 'taille', s.taille, 'actifs',
            (select jsonb_agg((select count(distinct k2.id) from cohorte k2 join jours jj on jj.uid = k2.id
                                where k2.semaine = s.semaine and jj.d >= k2.c + w * 7 and jj.d < k2.c + w * 7 + 7) order by w)
               from generate_series(0, least(12, (current_date - s.semaine) / 7)) w)) order by s.semaine) from sem s), '[]'::jsonb),
        'j1', (select jsonb_build_object('eligibles', count(*), 'retenus', count(*) filter (where exists (select 1 from jours jj where jj.uid = u.id and jj.d = u.c + 1))) from u where u.c + 1 < current_date),
        'j7', (select jsonb_build_object('eligibles', count(*), 'retenus', count(*) filter (where exists (select 1 from jours jj where jj.uid = u.id and jj.d >= u.c + 7 and jj.d < u.c + 14))) from u where u.c + 14 <= current_date),
        'j30', (select jsonb_build_object('eligibles', count(*), 'retenus', count(*) filter (where exists (select 1 from jours jj where jj.uid = u.id and jj.d >= u.c + 30 and jj.d < u.c + 60))) from u where u.c + 60 <= current_date),
        'depuis', (select min(at)::date from sauvegarde.journal_ecritures))
      into x;
      out := out || jsonb_build_object('cohortes', x);

      select coalesce(jsonb_agg(jsonb_build_object('owner', uid, 'ecritures', n, 'jours', jours, 'courbe', courbe)), '[]'::jsonb) into x
      from (select e.uid, count(*) n, count(distinct (e.at at time zone 'Europe/Paris')::date) jours,
                   (select jsonb_agg(coalesce(c.n, 0) order by k.k desc)
                      from generate_series(0, 13) k(k)
                      left join (select (e3.at at time zone 'Europe/Paris')::date d, count(*) n from sauvegarde.journal_ecritures e3
                                  where e3.uid = e.uid and e3.role = 'authenticated' and e3.at >= now() - interval '15 days' group by 1) c
                        on c.d = (now() at time zone 'Europe/Paris')::date - k.k) courbe
              from sauvegarde.journal_ecritures e where e.role = 'authenticated' and e.uid is not null and e.uid <> neutre and e.at >= depuis group by e.uid) t;
      out := out || jsonb_build_object('ecritures_comptes', x);
    exception when others then
      out := out || jsonb_build_object('journal_erreur', sqlstate);
    end;
  end if;

  -- 9. Les tâches planifiées (pg_cron, facultatif) : le nom et l'horaire, jamais la commande.
  if pg_catalog.to_regclass('cron.job') is not null then
    begin
      execute $q$
        select coalesce(jsonb_agg(jsonb_build_object('nom', j.jobname, 'horaire', j.schedule, 'actif', j.active,
                 'dernier', (select jsonb_build_object('etat', d.status, 'debut', d.start_time, 'duree_ms', round(extract(epoch from d.end_time - d.start_time) * 1000))
                               from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1),
                 'passages_7j', (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.start_time > now() - interval '7 days'),
                 'echecs_7j', (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.start_time > now() - interval '7 days' and d.status = 'failed'))
               order by j.jobname), '[]'::jsonb)
          from cron.job j $q$ into x;
      out := out || jsonb_build_object('crons', x);
    exception when others then
      out := out || jsonb_build_object('crons_erreur', sqlstate);
    end;
  end if;

  -- 10. Les requêtes les plus coûteuses (pg_stat_statements, facultatif) : l'opération et la table, jamais le texte.
  if pg_catalog.to_regclass('extensions.pg_stat_statements') is not null or pg_catalog.to_regclass('public.pg_stat_statements') is not null then
    begin
      execute $q$
        select coalesce(jsonb_agg(t order by (t->>'total_ms')::numeric desc), '[]'::jsonb) from (
          select jsonb_build_object('op', op, 'cible', cible, 'appels', sum(calls), 'total_ms', round(sum(total_exec_time)::numeric),
                   'moyenne_ms', round((sum(total_exec_time) / nullif(sum(calls), 0))::numeric, 1)) t
            from (select calls, total_exec_time,
                         upper(coalesce(substring(query from '(?i)^\s*(?:with\s+pgrst_source\s+as\s*\(\s*)?(select|insert|update|delete)'), 'autre')) op,
                         coalesce(substring(query from '(?i)(?:from|into|update)\s+"?(?:public|auth|storage|realtime|cron|net|sauvegarde)"?\."?([a-z_]{1,40})"?'), 'autre') cible
                    from pg_stat_statements where dbid = (select oid from pg_database where datname = current_database())) q
           group by op, cible order by sum(total_exec_time) desc limit 10) z $q$ into x;
      out := out || jsonb_build_object('requetes', x);
    exception when others then
      out := out || jsonb_build_object('requetes_erreur', sqlstate);
    end;
  end if;

  return out || jsonb_build_object('jours', j, 'at', now());
end;
$$;

revoke all on function public.vrm_admin_technique(int) from public;
revoke all on function public.vrm_admin_technique(int) from anon, authenticated;
grant execute on function public.vrm_admin_technique(int) to service_role;

-- ESSAI : la fonction rend ses clés ; un vendeur connecté ne peut pas l'appeler.
do $$
declare r jsonb; n int;
begin
  r := public.vrm_admin_technique(30);
  select count(*) into n from jsonb_object_keys(r);
  if n < 8 then raise exception 'vrm_admin_technique : % clés seulement — annulé', n; end if;
  if has_function_privilege('authenticated', 'public.vrm_admin_technique(int)', 'execute') or has_function_privilege('anon', 'public.vrm_admin_technique(int)', 'execute') then
    raise exception 'vrm_admin_technique : exécutable par un vendeur — annulé';
  end if;
  raise notice 'ESSAI OK : vrm_admin_technique rend % clés', n;
end $$;

commit;
