-- ════════════════════════════════════════════════════════════════════════════
-- 083 — LA BASE SATURÉE PAR UN SEUL VENDEUR (27 déc. 2026, 20:27 UTC). PAS APPLIQUÉE.
-- ════════════════════════════════════════════════════════════════════════════
-- CE QUE FAIT CE FICHIER (aucune ligne modifiée, aucune politique changée) :
--   1. la 056, rejouée si elle manque : la BASE date chaque écriture (`updated_at = now()`), index (owner, updated_at) ;
--   2. `vrm_maj_par_la_base_prete()` : l'app demande si 1 est posé ; oui ⇒ la veille lit `updated_at > X` par l'index, au lieu de
--      relire toutes les lignes du vendeur toutes les 15 s ; pas de réponse ⇒ l'app fait comme avant ;
--   3. (owner, n° de transaction) sur les transactions Vinted ;
--   4. les e-mails gardés dont le sujet n'est pas dans `meta` (quelques lignes sur des milliers).
-- `photo_marque_*`, `email_track_*` : aucun index ajouté, (owner, id text_pattern_ops) de la 004 suffit ; l'app espace ces lectures.
--
-- ORDRE : l'app AVANT ou APRÈS, indifférent. UNE instruction à la fois (`concurrently` interdit dans une transaction), base calme.
-- Un `create index concurrently` interrompu laisse un index INVALIDE : le retirer (`drop index concurrently …`) puis recommencer.
--
-- ANNULER (la fonction d'abord : l'app revient à la sonde d'avant à sa prochaine ouverture) :
--   drop function if exists public.vrm_maj_par_la_base_prete();
--   drop index concurrently if exists public.app_data_txn_owner_tx;
--   drop index concurrently if exists public.app_data_email_sans_sujet;
--   -- (le déclencheur et l'index de la 056 : voir l'en-tête de la 056)
-- ════════════════════════════════════════════════════════════════════════════
set lock_timeout = '3s';

create or replace function public.vrm_maj_par_la_base() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;

revoke all on function public.vrm_maj_par_la_base() from public, anon, authenticated;

create or replace trigger vrm_maj_par_la_base before insert or update on public.app_data for each row execute function public.vrm_maj_par_la_base();

create index concurrently if not exists app_data_owner_maj on public.app_data (owner, updated_at);

create index concurrently if not exists app_data_txn_owner_tx on public.app_data (owner, (meta->>'id')) where id like 'harvest_%_txn_%';

create index concurrently if not exists app_data_email_sans_sujet on public.app_data (owner, id text_pattern_ops) where id like 'email_inconnu_%' and (meta->>'subject') is null;

create or replace function public.vrm_maj_par_la_base_prete() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from pg_catalog.pg_trigger t where t.tgrelid = 'public.app_data'::regclass and t.tgname = 'vrm_maj_par_la_base' and t.tgenabled <> 'D') and exists (select 1 from pg_catalog.pg_index i where i.indexrelid = to_regclass('public.app_data_owner_maj') and i.indisvalid) $$;

revoke all on function public.vrm_maj_par_la_base_prete() from public, anon;

grant execute on function public.vrm_maj_par_la_base_prete() to authenticated, service_role;
