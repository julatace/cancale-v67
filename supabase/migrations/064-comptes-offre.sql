-- ═══════════════════════════════════════════════════════════════════════════
-- 064 — LES COMPTES VINTED D'UNE OFFRE (décision finale de Julien, 21 déc. 2026)
--        PROPOSÉE, à appliquer par Julien APRÈS la 063 (Supabase → SQL Editor → coller ce fichier → Run)
-- ═══════════════════════════════════════════════════════════════════════════
-- Gratuit : 1 compte Vinted relié à l'extension ; Extension (10 €) : 5 ; Tout VRM (20 €) : sans limite.
-- La règle : api/_lib/plan-offres.js (`LIMITES_OFFRES.*.comptesVinted`), api/_lib/plan-regle.js (`decisionCompte`).
-- Ici, seulement ce que le SERVEUR range avec la clé de service : les PREMIERS comptes Vinted vus agir (route `permis`,
-- file des favoris) ou capter (route `lignes-geste`) pour un compte VRM prennent les places, dans l'ordre, une fois.
-- RLS activée SANS politique ⇒ aucun navigateur ne lit ni n'écrit ; la fonction n'est exécutable que par service_role.
--
-- Sans elle (abonnement obligatoire, Gratuit ou Extension) : le rang d'un compte ne peut pas être lu ⇒ le geste est
-- refusé (« pas su » n'ouvre jamais une porte). Avant l'ouverture des paiements (`abonnement_obligatoire` = '0') : rien
-- ne change pour personne.
-- Additif : aucune donnée existante n'est touchée.
-- Annuler :
--   drop function if exists public.vrm_compte_offre_prendre(uuid, text, text, int);
--   drop table if exists public.comptes_offre;
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.comptes_offre (
  owner      uuid not null,
  plateforme text not null check (plateforme in ('vinted')),
  compte     text not null check (compte ~ '^[1-9][0-9]{0,19}$'),
  rang       int  not null check (rang >= 1),
  cree       timestamptz not null default now(),
  primary key (owner, plateforme, compte),
  unique (owner, plateforme, rang)
);
alter table public.comptes_offre enable row level security;
revoke all on table public.comptes_offre from public, anon, authenticated;
grant select, insert on table public.comptes_offre to service_role;

-- Rend le RANG du compte (le même s'il a déjà une place), ou -1 si les `p_plafond` premières places sont prises par
-- d'autres comptes. Un compte au-delà du plafond ne prend AUCUNE place (il n'en volera pas une si l'offre monte).
-- Sous verrou par (compte VRM, plateforme) : deux appareils au même instant ne font pas 2/1.
create or replace function public.vrm_compte_offre_prendre(p_owner uuid, p_plateforme text, p_compte text, p_plafond int)
returns int language plpgsql security definer set search_path = '' as $$
declare v int; n int;
begin
  if p_owner is null or p_plateforme is null or p_compte is null or p_plafond is null or p_plafond < 1 then return -1; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_comptes_offre:' || p_owner::text), pg_catalog.hashtext(p_plateforme));
  select c.rang into v from public.comptes_offre c where c.owner = p_owner and c.plateforme = p_plateforme and c.compte = p_compte;
  if v is not null then return case when v <= p_plafond then v else -1 end; end if;
  select count(*) into n from public.comptes_offre c where c.owner = p_owner and c.plateforme = p_plateforme;
  if n >= p_plafond then return -1; end if;
  insert into public.comptes_offre (owner, plateforme, compte, rang) values (p_owner, p_plateforme, p_compte, n + 1);
  return n + 1;
end $$;
revoke all on function public.vrm_compte_offre_prendre(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.vrm_compte_offre_prendre(uuid, text, text, int) to service_role;
