-- ════════════════════════════════════════════════════════════════════════════
-- 080 — PROLONGER UN ESSAI UNE FOIS QUAND L'EXTENSION N'A RIEN LU (24 déc. 2026, proposition 84) — ⚠️ APPLIQUÉE le 26 déc. 2026
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (24 déc.) : « prolonger l'essai une seule fois quand l'extension n'a encore rien lu » (+3 jours, sa durée).
-- La base borne l'essai sans carte à 3 jours (`least(e.fin, e.debut + interval '3 days')`, 063 → 069) : sans cette
-- migration, une prolongation écrite par le serveur n'ouvrirait RIEN en base. Le serveur le sait : tant que la table
-- `essais_prolonges` n'existe pas, `lireProlongation` rend « pas su » et la prolongation n'est jamais proposée
-- (api/_lib/montee-regle.js `prolongationPossible`, raison `pas-ouvert`).
-- 1. `essais_prolonges` : UNE prolongation par compte (clé primaire), toujours 3 jours (check), écrite par la clé de
--    service seule (route `prolonger-essai`, qui vérifie : essai en cours, dernières 24 h, aucune ligne `harvest_*`).
-- 2. `vrm_acces_pour` : la définition de la 069, TELLE QUELLE, sauf la borne de l'essai : + 3 jours si une prolongation
--    est rangée. Rien d'autre ne change.
-- 3. `vrm_flux_legers` (076, ÉCRITE, PAS APPLIQUÉE) : si elle est déjà en base, la même borne y est posée ; si la 076 est
--    appliquée APRÈS la 080, réappliquer la 080 (sinon les jours prolongés rangeraient les flux comme au Gratuit : rien
--    d'effacé, des lignes de compta sautées).
-- Annulation (à la main) : réappliquer `vrm_acces_pour` de la 069, puis
--   drop table if exists public.essais_prolonges;
--   drop trigger if exists vrm_extension_vue on public.app_data; drop function if exists public.vrm_extension_vue();
--   drop table if exists public.extension_vue;
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.essais_prolonges (
  owner uuid primary key,                       -- UNE prolongation par compte VRM
  jours int  not null check (jours = 3),
  cree  timestamptz not null default now()
);
alter table public.essais_prolonges enable row level security;
revoke all on table public.essais_prolonges from public, anon, authenticated;
grant select, insert on table public.essais_prolonges to service_role;

-- 1 bis. (24 déc., revue sécurité) LA PREUVE SERVEUR « l'extension a déjà écrit pour ce compte ». Une ligne `harvest_*` absente
--    ne prouve rien : le client peut effacer SES lignes (RLS) et rouvrir la prolongation. `extension_vue` : l'owner y est posé
--    par un déclencheur à la 1re ligne `harvest_*` ou `ext_appareil_*` (le test `exists` évite toute écriture ensuite) ;
--    aucun rôle client ne la lit, ne l'écrit ni ne l'efface ; la route `prolonger-essai` la lit (api/_lib/montee-offre.js
--    `extensionALu`). Rattrapage des comptes déjà lus. Contrôle : node scripts/audit-extension-vue-sql.cjs.
create table if not exists public.extension_vue (
  owner    uuid primary key,
  premiere timestamptz not null default now()
);
alter table public.extension_vue enable row level security;
revoke all on table public.extension_vue from public, anon, authenticated;
grant select, insert on table public.extension_vue to service_role;

create or replace function public.vrm_extension_vue()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.owner is not null and not exists (select 1 from public.extension_vue v where v.owner = new.owner) then
    insert into public.extension_vue (owner) values (new.owner) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.vrm_extension_vue() from public, anon, authenticated;
drop trigger if exists vrm_extension_vue on public.app_data;
create trigger vrm_extension_vue after insert on public.app_data
  for each row when (starts_with(new.id, 'harvest_') or starts_with(new.id, 'ext_appareil_'))
  execute function public.vrm_extension_vue();

insert into public.extension_vue (owner)
  select distinct a.owner from public.app_data a
   where a.owner is not null and (starts_with(a.id, 'harvest_') or starts_with(a.id, 'ext_appareil_'))
  on conflict do nothing;

-- `vrm_acces_pour` : la 069 telle quelle, la borne de l'essai prolongée d'une prolongation rangée.
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.vrm_regle_acces(
      coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
      u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
      (select a.statut from public.abonnements a where a.owner = u),
      (select a.impaye_depuis from public.abonnements a where a.owner = u))
    -- (23 déc., lot essentiel-leger) PAS la clause « Extension = aperçu » de la 063 : la 068 (appliquée en production) l'a
    -- retirée — l'offre à 9,99 € écrit elle-même ses lignes comme les autres offres payantes.
    )
  or (u is not null and exists (select 1 from public.essais_sans_carte e
        where e.owner = u and e.debut <= now()
          and now() < least(e.fin, e.debut + interval '3 days')
                      + (case when exists (select 1 from public.essais_prolonges p where p.owner = u) then interval '3 days' else interval '0 days' end)))
  or public.vrm_partenaire_acces(u)
$$;
revoke all on function public.vrm_acces_pour(uuid) from public, anon, authenticated;
grant execute on function public.vrm_acces_pour(uuid) to service_role;

-- `vrm_flux_legers` : seulement si la 076 est déjà en base (même corps, la borne prolongée).
do $do$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'vrm_flux_legers') then
    execute $f$
create or replace function public.vrm_flux_legers()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  u uuid := auth.uid();
  plan_ab text; statut_ab text; plan_essai text; plan_eff text;
begin
  if current_user <> 'authenticated' or u is null then return new; end if;
  if new.id is null or not (
       new.id ~ '^harvest_[1-9][0-9]{0,19}_(billing|forme_releve|releve_[A-Za-z0-9_-]{1,40}|versement_[A-Za-z0-9_-]{1,40})$'
    or new.id ~ '^harvest_[1-9][0-9]{0,19}_avis_laisses$') then return new; end if;
  if coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') <> '1' then return new; end if;
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  select a.plan, a.statut into plan_ab, statut_ab from public.abonnements a where a.owner = u;
  select e.plan into plan_essai from public.essais_sans_carte e
    where e.owner = u and e.debut <= now()
      and now() < least(e.fin, e.debut + interval '3 days')
                  + (case when exists (select 1 from public.essais_prolonges p where p.owner = u) then interval '3 days' else interval '0 days' end);
  if statut_ab in ('active', 'trialing', 'past_due') then
    plan_eff := case when plan_ab = 'extension' and statut_ab = 'active' and plan_essai is not null then plan_essai else plan_ab end;
  elsif plan_essai is not null then plan_eff := plan_essai;
  else plan_eff := 'gratuit';
  end if;
  if plan_eff in ('gratuit', 'extension') then return null; end if;
  return new;
end $fn$;
$f$;
  end if;
end
$do$;
