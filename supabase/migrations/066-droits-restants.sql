-- ════════════════════════════════════════════════════════════════════════════
-- 066 — SÉCURITÉ DE LA BASE : LES DERNIERS DROITS EN TROP (22 décembre 2026)
--       PAS ENCORE APPLIQUÉE (geste de Julien). Récit : docs/passation/2026-12-22-securite-rls.md.
-- ════════════════════════════════════════════════════════════════════════════
-- EN CLAIR : toutes les migrations ont été rejouées, dans l'ordre, sur une base vide qui imite Supabase (droits par
-- défaut compris), puis le catalogue a été relu : chaque table du schéma public a la RLS, aucune politique n'ouvre les
-- données d'un vendeur à un autre ni à un visiteur, aucune vue, chaque fonction SECURITY DEFINER a son `search_path`
-- et n'est appelable par un client que si elle lit `auth.uid()`. Il restait quatre droits EN TROP, sans effet sur l'app
-- (la RLS les bloque déjà), que cette migration retire — une ceinture en plus des bretelles :
--
--   1. `subscriptions` (la table de mai 2026, plus lue par personne : l'abonnement vit dans `abonnements`) gardait TOUS
--      les droits par défaut de Supabase pour `anon` et `authenticated`, y compris TRUNCATE (vider la table), que la RLS
--      ne filtre pas. On ne garde que la lecture de SA ligne par un vendeur connecté.
--   2. `abonnements` : `authenticated` gardait REFERENCES et TRIGGER (poser une clé étrangère ou un déclencheur). Seule
--      la lecture de SA ligne reste.
--   3. La séquence des numéros de `vinted_accounts` restait utilisable par `anon` (un visiteur pouvait faire avancer le
--      compteur). Elle reste aux vendeurs connectés (ils créent leurs lignes).
--   4. `vrm_usage_ajouter` et `vrm_usage_purger` (clé du serveur seulement) avaient `search_path = public` sans
--      `pg_temp` en dernier : la retouche que la 045 avait faite à `vrm_usage_vendeurs`, ici pour les deux autres, et
--      pour `sauvegarde.vrm_purger_journal` (purge de la nuit, 060). Sans `pg_temp` écrit en DERNIER, Postgres cherche
--      d'abord les tables temporaires de la session. Aucun client ne peut les appeler : c'est une précaution.
--   5. Pour l'AVENIR : une table ou une séquence créée plus tard dans `public` ne donnera plus aucun droit à `anon` par
--      défaut (Supabase les donne tous). Une future table devra ouvrir explicitement ce qu'un visiteur peut faire —
--      aucune ne le fait aujourd'hui. Les tables existantes ne changent pas.
--
-- CE QUI N'EST PAS TOUCHÉ : aucune donnée, aucune ligne, aucune politique, aucun corps de fonction, aucun droit
-- d'exécution, aucune table lue ou écrite par l'app ou l'extension (app_data, vinted_accounts gardent tout).
--
-- MODE D'EMPLOI (éditeur SQL de Supabase) : coller TOUT le fichier, Run. Aucun DROP ni DELETE. Rejouable : la 2e fois,
-- rien ne change. La dernière requête montre le résultat attendu (trois lignes) :
--   abonnements   | authenticated | SELECT
--   subscriptions | authenticated | SELECT
--   vrm_usage     | search_path   | public, pg_temp (×2)
--   vrm_purger_journal | search_path | sauvegarde, pg_catalog, pg_temp
--
-- ANNULER : `grant all on public.subscriptions to anon, authenticated;`
--   `grant references, trigger on public.abonnements to authenticated;`
--   `grant usage, select on sequence public.vinted_accounts_id_seq to anon;`
--   `alter default privileges in schema public grant all on tables to anon;`
--   `alter default privileges in schema public grant all on sequences to anon;`
--   et `alter function public.vrm_usage_ajouter(text, date, jsonb) set search_path = public;` (idem vrm_usage_purger(integer)) ;
--   `alter function sauvegarde.vrm_purger_journal(integer, integer) set search_path = sauvegarde, pg_catalog;`.
-- Garde : scripts/audit-rls-base.cjs (rejoue toutes les migrations et relit le catalogue).

do $$
begin
  if to_regclass('public.subscriptions') is not null then
    revoke all on table public.subscriptions from anon;
    revoke all on table public.subscriptions from authenticated;
    grant select on table public.subscriptions to authenticated;
  end if;
  if to_regclass('public.abonnements') is not null then
    revoke references, trigger, truncate, insert, update, delete on table public.abonnements from authenticated;
    revoke all on table public.abonnements from anon;
  end if;
  if to_regclass('public.vinted_accounts_id_seq') is not null then
    revoke all on sequence public.vinted_accounts_id_seq from anon;
  end if;
  if to_regprocedure('public.vrm_usage_ajouter(text, date, jsonb)') is not null then
    alter function public.vrm_usage_ajouter(text, date, jsonb) set search_path = public, pg_temp;
  end if;
  if to_regprocedure('public.vrm_usage_purger(integer)') is not null then
    alter function public.vrm_usage_purger(integer) set search_path = public, pg_temp;
  end if;
  if to_regprocedure('sauvegarde.vrm_purger_journal(integer, integer)') is not null then
    alter function sauvegarde.vrm_purger_journal(integer, integer) set search_path = sauvegarde, pg_catalog, pg_temp;
  end if;
end $$;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

select c.relname as objet, r.rolname as role, string_agg(distinct p.privilege_type, ',') as droits
  from information_schema.role_table_grants p
  join pg_class c on c.relname = p.table_name
  join pg_roles r on r.rolname = p.grantee
 where p.table_schema = 'public' and p.table_name in ('subscriptions', 'abonnements') and p.grantee in ('anon', 'authenticated')
 group by 1, 2
union all
select 'vrm_usage', 'search_path', array_to_string(p.proconfig, ',')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('vrm_usage_ajouter', 'vrm_usage_purger')
union all
select 'vrm_purger_journal', 'search_path', array_to_string(p.proconfig, ',')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'sauvegarde' and p.proname = 'vrm_purger_journal';
