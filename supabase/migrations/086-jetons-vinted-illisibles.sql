-- ⛔ CONDITION AVANT D'APPLIQUER (1er janv. 2027) : l'extension servie ET installée chez tous ne lit plus `vinted_accounts?select=*`.
--    Vérifier : `grep -n "vinted_accounts?select=\*" vinted-sync-extension/background.js` ne doit RIEN rendre, et aucune version
--    plus ancienne ne doit rester en service (EXT_ATTENDUE). Le 1er janv., cette lecture y est encore : appliquée maintenant, l'extension
--    ne verrait plus aucun compte Vinted.
-- ════════════════════════════════════════════════════════════════════════════
-- 086 — LES JETONS VINTED NE SE RELISENT PLUS DEPUIS UN NAVIGATEUR (29 déc., revue sécurité v18 — API3)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️ PROPOSÉE, PAS APPLIQUÉE — ET À NE PAS APPLIQUER AVANT L'EXTENSION QUI NE LIT PLUS `select=*`.
--    L'extension (vinted-sync-extension/background.js, lecture de la liste des comptes) lit encore
--    `vinted_accounts?select=*` avec la session du vendeur : après cette migration, cette lecture serait REFUSÉE
--    (droit manquant sur les colonnes des jetons) et l'extension ne verrait plus ses comptes. Ordre des gestes :
--    1. publier une extension qui lit `select=id,owner,vinted_user_id,login,domain,created_at,updated_at,anon_id` ;
--    2. attendre que tous les vendeurs l'aient (EXT_ATTENDUE) ; 3. Supabase → SQL Editor → coller ce fichier → Run.
--
-- EN CLAIR. `vinted_accounts` garde, par compte Vinted relié, `access_token`, `refresh_token` et `csrf_token`, en
-- clair. La RLS limite chaque ligne à son propriétaire, mais quiconque tient la session VRM d'un vendeur (jeton volé,
-- poste partagé) pouvait les RELIRE (`select=refresh_token`) et prendre durablement ses comptes Vinted. L'app n'en a
-- pas besoin (elle lit `SELECT_COMPTES_VINTED`, sans jeton) ; l'extension ne fait sur eux qu'un PATCH qui les vide.
-- Cette migration retire à `anon` et `authenticated` la LECTURE de ces trois colonnes, et seulement elle :
--   · lire les autres colonnes, écrire (PATCH qui vide, DELETE), et tout ce que fait le serveur (clé de service,
--     `vrm_vinted_relier`, vinted-refresh) ne changent pas ;
--   · un UPDATE ne demande la lecture que des colonnes de son filtre (owner, vinted_user_id), toujours permise.
-- La liste des colonnes lisibles est relue dans le catalogue (rejouable, passe si une colonne manque ou s'ajoute).
-- Prouvé sur un Postgres jetable : node scripts/audit-rls-base.cjs (B15 ; --prouve : rendre la lecture ⇒ ROUGE).
--
-- ANNULER : grant select on public.vinted_accounts to anon, authenticated;
-- À terme : chiffrer ces jetons côté serveur (comme le coffre de la 014), la clé hors de la base.
-- ════════════════════════════════════════════════════════════════════════════

set lock_timeout = '3s';

begin;

do $$
declare cols text;
begin
  if to_regclass('public.vinted_accounts') is null then return; end if;
  select string_agg(pg_catalog.quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
    where table_schema = 'public' and table_name = 'vinted_accounts'
      and column_name not in ('access_token', 'refresh_token', 'csrf_token');
  execute 'revoke select on public.vinted_accounts from anon, authenticated, public';
  if cols is not null then
    execute format('grant select (%s) on public.vinted_accounts to anon, authenticated', cols);
  end if;
end $$;

commit;
