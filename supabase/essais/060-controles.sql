-- Contrôles de l'essai annulé de la 060 (lecture seule : le catalogue des droits ; aucune ligne de vendeur lue).
-- 1. La clé de service peut l'appeler (attendu : true).
select has_function_privilege('service_role', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_service;
-- 2. Ni la clé publique ni un vendeur connecté (attendu : false, false).
select has_function_privilege('anon', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_anon;
select has_function_privilege('authenticated', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_authenticated;
-- 3. Elle s'exécute et rend un objet (attendu : true). Dans l'essai, ce qu'elle retire est ANNULÉ par le ROLLBACK.
select (jsonb_typeof(public.vrm_purger_journal_nuit()) = 'object')::text as rend_un_objet;
