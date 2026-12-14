-- ════════════════════════════════════════════════════════════════════════════
-- ESSAI ANNULÉ de 057-conseils-supabase.sql — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.
-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.
-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 057 — CONSEILS DE SUPABASE (sécurité + performance) relus un par un (7 déc. 2026).
-- PAS APPLIQUÉE. Récit et verdict de CHAQUE conseil : docs/passation/2026-12-07-couts-limites.md §1.
-- Essai annulé d'abord : supabase/essais/057-essai-annule.sql (fabriqué par scripts/essai-annule.cjs).
-- Prouvé sur PostgreSQL jetable : node scripts/audit-conseils-supabase.cjs (--prouve : rouge avant + mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- Relevé du 7 déc. sur la vraie base (lecture seule) :
--   • sécurité : 37 « RLS sans politique » (VOULU : tables lues par la clé de service ou par des fonctions SECURITY
--     DEFINER seulement ; anon et authenticated n'y ont AUCUN droit de table, vérifié), 47 « SECURITY DEFINER
--     exécutable par un connecté » (VOULU : les RPC de la communauté, de l'accompagnement et de l'accès, revues une par
--     une par scripts/audit-securite-base.cjs ; toutes ont `search_path` figé ; aucune n'est exécutable par anon),
--     1 « search_path mutable » sur `public.famille(app_data)` (VOULU, voir plus bas : le corriger casserait l'index).
--   • performance : aucune politique ne réévalue `auth.uid()` ligne par ligne (toutes écrivent `(select auth.uid())`),
--     aucune paire de politiques PERMISSIVES pour le même rôle et la même action, aucun index en double dans
--     `public` ; 16 index « jamais utilisés » : tous gardés (verdicts de la 034 ; les trois `famille` datent du 5 déc.,
--     les routes y passent une à une) ; 4 tables sans clé primaire dans `sauvegarde` (copies, non exposées).
--   • RELEVÉ EN PLUS (aucun conseil ne le dit) : `anon` (la clé PUBLIQUE, sans compte) peut EXÉCUTER 8 fonctions de
--     `public` — vrm_meta, vrm_meta_trigger, vrm_famille, famille, vrm_cle_num, vrm_nums_garage, vrm_ebay_ids,
--     vrm_regle_acces — par les privilèges par défaut de Supabase (droit donné à `anon` et à PUBLIC à la création).
--     Aucune n'est SECURITY DEFINER, aucune ne lit une table : rien ne fuit aujourd'hui. Mais un droit qui ne sert à
--     rien est un droit de trop le jour où une fonction change (même raisonnement que la 007). Aucun appel sans
--     compte ne s'en sert : l'app et l'extension appellent avec le jeton du vendeur, le serveur avec la clé de service.
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) : retire EXECUTE à `anon` et à PUBLIC sur ces 8 fonctions, et le REDONNE
-- explicitement à `authenticated` et `service_role` (le déclencheur de `meta` appelle `vrm_meta` sous le rôle du
-- vendeur : il doit le garder). Une fonction absente est sautée (rejouable, et passe sur une base plus ancienne).
--
-- CE QU'IL NE FAIT PAS : aucune ligne lue, modifiée, retirée ; aucune table, colonne, politique ni index touché ;
-- `anon` GARDE son SELECT sur app_data et vinted_accounts (la sonde de schéma et la sonde « lecture sans compte » du
-- panneau Sécurité en dépendent, 007 ; RLS lui rend `[]`).
--
-- ⚠️ `public.famille(app_data)` reste SANS `search_path` : une fonction SQL qui porte un `SET` n'est plus « dépliée »
--    par le planificateur, et le filtre `famille=like.…` de PostgREST (api/_lib/colis-frequent.js) ne prendrait plus
--    l'index `app_data_famille_owner` (prouvé par l'audit, mutation `famille-search-path`). Elle n'appelle que
--    `public.vrm_famille` (qualifiée, search_path = '') : le conseil ne vise aucun risque réel ici.
--
-- ANNULER (rendre l'état d'avant, rien d'autre n'a été touché) :
--   grant execute on function public.vrm_meta(text, jsonb), public.vrm_meta_trigger(), public.vrm_cle_num(jsonb),
--     public.vrm_nums_garage(jsonb), public.vrm_ebay_ids(text, jsonb),
--     public.vrm_regle_acces(boolean, boolean, text, timestamptz) to public, anon;
--   grant execute on function public.vrm_famille(text), public.famille(public.app_data) to anon;
-- ════════════════════════════════════════════════════════════════════════════

set local lock_timeout = '3s';
-- (begin de la migration : l'essai a sa propre transaction)
do $$
declare
  sig text;
  f regprocedure;
begin
  foreach sig in array array[
    'public.vrm_meta(text, jsonb)',
    'public.vrm_meta_trigger()',
    'public.vrm_famille(text)',
    'public.famille(public.app_data)',
    'public.vrm_cle_num(jsonb)',
    'public.vrm_nums_garage(jsonb)',
    'public.vrm_ebay_ids(text, jsonb)',
    'public.vrm_regle_acces(boolean, boolean, text, timestamp with time zone)'
  ] loop
    f := to_regprocedure(sig);
    continue when f is null;
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;
-- (commit de la migration : l'essai a sa propre transaction)

-- ── Contrôles (lecture seule) ──
-- Contrôles de l'essai annulé de la 057 (lecture seule : le catalogue des droits, aucune ligne vendeur lue).
-- 1. Plus aucune fonction de `public` exécutable par `anon` (attendu : 0).
select count(*) as fonctions_publiques_pour_anon
  from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'EXECUTE');
-- 2. Le vendeur connecté garde les 8 (attendu : 8 sur la base de production).
select count(*) as gardees_par_authenticated
  from pg_proc p where p.pronamespace = 'public'::regnamespace
   and p.proname in ('vrm_meta','vrm_meta_trigger','vrm_famille','famille','vrm_cle_num','vrm_nums_garage','vrm_ebay_ids','vrm_regle_acces')
   and has_function_privilege('authenticated', p.oid, 'EXECUTE') and has_function_privilege('service_role', p.oid, 'EXECUTE');
-- 3. `famille` est restée dépliable (aucun `SET`) : attendu `true`.
select (proconfig is null)::text as famille_sans_set from pg_proc where oid = to_regprocedure('public.famille(public.app_data)');

rollback;
