-- ═══════════════════════════════════════════════════════════════════════════
-- 073 — LES COMPTES D'ACHAT LUS SUR KOPS / V-TOOLS : JAMAIS CEUX D'UN AUTRE COMPTE VRM (23 décembre 2026)
--       APPLIQUÉE le 26 déc. 2026 (geste de Julien, après les bancs : Supabase → SQL Editor → coller ce fichier → Run).
--       Récit : docs/passation/2026-12-23-ext-autonome.md. Banc : scripts/audit-073-tiers-comptes.cjs (Postgres jetable).
-- ═══════════════════════════════════════════════════════════════════════════
-- EN CLAIR :
--   La règle « un compte Vinted = un compte VRM » (042 `vrm_vinted_relier`, 409 `deja_relie`) arrête l'extension quand
--   elle relie un compte Vinted. Mais l'extension range aussi, sous SON compte VRM, les comptes d'achat que Kops / V-Tools
--   montrent (`harvest_{owner}_achats_tiers_{t1|t2|t3}`, 5.577 `kopscapte`) — Julien (7 déc.) les veut TOUS, « même ceux qui
--   ne sont pas connectés à l'extension ». Le trou : un compte Vinted DÉJÀ relié à un AUTRE compte VRM pouvait y entrer par
--   cette porte. Ce déclencheur le ferme, au niveau de la base (pas seulement dans le navigateur) :
--     1. l'identifiant de la ligne doit porter le compte VRM qui l'écrit (`harvest_{owner}_…` = `owner`) ; sinon REFUS DIT ;
--     2. dans `comptes`, chaque compte dont l'identifiant Vinted est relié (vinted_accounts) à un AUTRE compte VRM est RETIRÉ,
--        avec les achats rangés sous son pseudo ; le nombre retiré est écrit dans `data.retiresAutreVrm` (dit à l'écran).
--        Un compte INCONNU de vinted_accounts passe (décision du 7 déc.) ; un compte relié au MÊME compte VRM passe.
--   Seules les écritures d'un navigateur (rôle `authenticated`) sont jugées ; le serveur (clé de service) ne l'est pas.
--   Rien d'existant n'est touché à la pose ; rejouable.
-- ANNULER :
--   drop trigger if exists vrm_tiers_comptes_relies on public.app_data;
--   drop function if exists public.vrm_tiers_comptes_relies();
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.vrm_tiers_comptes_relies() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m text[];
  autres jsonb;      -- { pseudo: true } des comptes retirés
  n int := 0;
  c record;
begin
  -- ⚠️ Dans une fonction SECURITY DEFINER, `current_user` est le PROPRIÉTAIRE de la fonction, jamais `authenticated` :
  --    le rôle du navigateur se lit dans le réglage `role` (posé par PostgREST, `set local role authenticated`).
  if coalesce(current_setting('role', true), '') <> 'authenticated' then return new; end if;
  m := pg_catalog.regexp_match(new.id, '^harvest_([0-9a-f-]{36})_(achats|messages|retours)_tiers_');
  if m is null then return new; end if;
  if m[1] <> new.owner::text then
    raise exception 'vrm_tiers_autre_owner' using errcode = 'P0001', hint = 'Cette ligne porte un autre compte VRM : rien n''est écrit.';
  end if;
  if new.data is null or pg_catalog.jsonb_typeof(new.data->'comptes') <> 'object' then return new; end if;
  autres := '{}'::jsonb;
  for c in
    select k.key, k.value from pg_catalog.jsonb_each(new.data->'comptes') k
     where (k.value->>'id') ~ '^[0-9]{1,20}$'
       and exists (select 1 from public.vinted_accounts va where va.vinted_user_id = k.value->>'id' and va.owner <> new.owner)
  loop
    new.data := pg_catalog.jsonb_set(new.data, '{comptes}', (new.data->'comptes') - c.key);
    if coalesce(c.value->>'pseudo', '') <> '' then autres := autres || pg_catalog.jsonb_build_object(c.value->>'pseudo', true); end if;
    n := n + 1;
  end loop;
  if n = 0 then return new; end if;
  if pg_catalog.jsonb_typeof(new.data->'achats') = 'object' and autres <> '{}'::jsonb then
    new.data := pg_catalog.jsonb_set(new.data, '{achats}', coalesce((
      select pg_catalog.jsonb_object_agg(a.key, a.value) from pg_catalog.jsonb_each(new.data->'achats') a
       where not (autres ? coalesce(a.value->>'compte', ''))), '{}'::jsonb));
  end if;
  new.data := new.data || pg_catalog.jsonb_build_object('retiresAutreVrm', n,
    'nComptes', (select count(*) from pg_catalog.jsonb_object_keys(new.data->'comptes')),
    'n', case when pg_catalog.jsonb_typeof(new.data->'achats') = 'object' then (select count(*) from pg_catalog.jsonb_object_keys(new.data->'achats')) else 0 end);
  return new;
end $$;
revoke all on function public.vrm_tiers_comptes_relies() from public, anon, authenticated;

drop trigger if exists vrm_tiers_comptes_relies on public.app_data;
create trigger vrm_tiers_comptes_relies before insert or update on public.app_data
  for each row when (new.id like 'harvest\_%\_tiers\_%') execute function public.vrm_tiers_comptes_relies();
