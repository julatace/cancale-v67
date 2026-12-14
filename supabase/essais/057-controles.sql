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
