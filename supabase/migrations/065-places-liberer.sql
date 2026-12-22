-- ═══════════════════════════════════════════════════════════════════════════
-- 065 — LIBÉRER LA PLACE D'UN COMPTE VINTED (21 déc. 2026, premier lancement)
--        PROPOSÉE, à appliquer par Julien APRÈS la 064 (Supabase → SQL Editor → coller ce fichier → Run)
-- ═══════════════════════════════════════════════════════════════════════════
-- Avant : un compte Vinted qui a pris une place de l'offre (Gratuit 1, Extension 5 — migration 064) la gardait pour
-- toujours ; un vendeur à 10 € qui change de compte restait bloqué.
-- Désormais : le vendeur libère la place d'un de SES comptes (Paramètres → Abonnement, route
-- `POST /api/compte?mode=liberer-place`, au nom du compte VRM de SA session, clé de service).
-- GARDE CONTRE LA ROTATION : la place libérée reste GELÉE 7 jours pour tout AUTRE compte Vinted (le même compte peut la
-- reprendre). Une place sert donc au plus un nouveau compte par 7 jours : un abonné à 10 € ne fait pas tourner 50 comptes.
-- La durée est `GEL_PLACE_JOURS` d'api/_lib/plan-offres.js (le serveur la passe en paramètre, la base ne la devine pas).
-- RLS activée SANS politique ⇒ aucun navigateur ne lit ni n'écrit ; les fonctions ne sont exécutables que par service_role.
-- Additif sur la 064 : `vrm_compte_offre_prendre` est remplacée par une version qui saute les places gelées et prend la
-- PLUS PETITE place libre (les places ne se suivent plus forcément après une libération). Aucune ligne existante touchée.
-- Annuler :
--   drop function if exists public.vrm_compte_offre_liberer(uuid, text, text, int);
--   drop table if exists public.comptes_offre_liberations;
--   puis recoller la fonction `vrm_compte_offre_prendre` de la 064.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.comptes_offre_liberations (
  owner      uuid not null,
  plateforme text not null check (plateforme in ('vinted')),
  rang       int  not null check (rang >= 1),
  compte     text not null check (compte ~ '^[1-9][0-9]{0,19}$'),
  libere     timestamptz not null default now(),
  jusqua     timestamptz not null,
  primary key (owner, plateforme, rang, libere)
);
create index if not exists comptes_offre_liberations_gel on public.comptes_offre_liberations (owner, plateforme, jusqua);
alter table public.comptes_offre_liberations enable row level security;
revoke all on table public.comptes_offre_liberations from public, anon, authenticated;
grant select, insert on table public.comptes_offre_liberations to service_role;
grant delete on table public.comptes_offre to service_role;

-- Libère la place de `p_compte` pour `p_owner`. Rend le RANG libéré (≥ 1), 0 si ce compte n'a pas de place (rien ne
-- change), -1 si un paramètre est illisible. La place est gelée `p_jours` jours pour tout autre compte.
create or replace function public.vrm_compte_offre_liberer(p_owner uuid, p_plateforme text, p_compte text, p_jours int)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if p_owner is null or p_plateforme is null or p_compte is null or p_jours is null or p_jours < 1 or p_jours > 60 then return -1; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_comptes_offre:' || p_owner::text), pg_catalog.hashtext(p_plateforme));
  delete from public.comptes_offre c where c.owner = p_owner and c.plateforme = p_plateforme and c.compte = p_compte returning c.rang into v;
  if v is null then return 0; end if;
  insert into public.comptes_offre_liberations (owner, plateforme, rang, compte, jusqua)
    values (p_owner, p_plateforme, v, p_compte, pg_catalog.now() + pg_catalog.make_interval(days => p_jours));
  return v;
end $$;
revoke all on function public.vrm_compte_offre_liberer(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.vrm_compte_offre_liberer(uuid, text, text, int) to service_role;

-- La 064, avec le gel : rend le RANG du compte (le même s'il a déjà une place), ou -1. Un compte neuf prend la plus
-- petite place de 1 à `p_plafond` ni occupée ni gelée pour lui (gelée = libérée par un AUTRE compte il y a moins de
-- 7 jours). Sous le même verrou que la libération.
create or replace function public.vrm_compte_offre_prendre(p_owner uuid, p_plateforme text, p_compte text, p_plafond int)
returns int language plpgsql security definer set search_path = '' as $$
declare v int; r int;
begin
  if p_owner is null or p_plateforme is null or p_compte is null or p_plafond is null or p_plafond < 1 then return -1; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_comptes_offre:' || p_owner::text), pg_catalog.hashtext(p_plateforme));
  select c.rang into v from public.comptes_offre c where c.owner = p_owner and c.plateforme = p_plateforme and c.compte = p_compte;
  if v is not null then return case when v <= p_plafond then v else -1 end; end if;
  select s.r into r from pg_catalog.generate_series(1, p_plafond) as s(r)
   where not exists (select 1 from public.comptes_offre c where c.owner = p_owner and c.plateforme = p_plateforme and c.rang = s.r)
     and not exists (select 1 from public.comptes_offre_liberations l where l.owner = p_owner and l.plateforme = p_plateforme
                       and l.rang = s.r and l.jusqua > pg_catalog.now() and l.compte <> p_compte)
   order by s.r limit 1;
  if r is null then return -1; end if;
  insert into public.comptes_offre (owner, plateforme, compte, rang) values (p_owner, p_plateforme, p_compte, r);
  return r;
end $$;
revoke all on function public.vrm_compte_offre_prendre(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.vrm_compte_offre_prendre(uuid, text, text, int) to service_role;
