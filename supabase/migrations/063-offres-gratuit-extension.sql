-- ═══════════════════════════════════════════════════════════════════════════
-- 063 — LES OFFRES DU 20 DÉC. 2026 : GRATUIT (quotas), EXTENSION, ESSAI SANS CARTE, OFFRE DE LANCEMENT
--        PROPOSÉE, à appliquer par Julien (Supabase → SQL Editor → coller ce fichier → Run)
-- ═══════════════════════════════════════════════════════════════════════════
-- La règle : api/_lib/plan-regle.js (QUOTAS_GRATUIT, PLANS_ESSAI, planEffectif). Ici, seulement ce que le
-- SERVEUR range et compte, avec la clé de service : RLS activée SANS politique ⇒ aucun navigateur (anon,
-- authenticated) ne lit ni n'écrit ; les fonctions ne sont exécutables que par service_role.
--
-- 1. `abonnements.plan` accepte 'extension' (10 € : l'extension sans limite, Vinted).
-- 2. `quotas_gratuits` : une ligne par (compte VRM, action, période) ; `vrm_quota_prendre` décompte UNE action
--    de façon atomique et refuse au plafond (deux appareils au même instant ne passent pas à 6/5).
-- 3. `essais_sans_carte` : l'essai de 3 jours sans carte (Une plateforme / Toutes), UN par compte ; la clé
--    `essais_gratuits` (022 : e-mail + comptes Vinted reliés) garde « une fois » au-delà du compte.
-- 4. `offre_lancement` : les 100 premiers payants (−10 % à vie), un rang par compte, posé une fois, sans
--    course au-delà de 100 (verrou consultatif).
-- 5. L'ACCÈS : (a) un essai sans carte en cours ouvre l'accès comme un abonnement (`vrm_acces_pour`) ; (b) le
--    Gratuit ÉCRIT ses propres lignes (l'extension range ses captures : c'est elle que le Gratuit offre, et ce qui
--    arrive après la fin d'un abonnement doit exister pour être montré flouté) : `vrm_acces_ok()` (les écritures, RLS
--    `with check`) devient « connecté ». Les droits PAYANTS ne passent plus par l'écriture de SES lignes mais par le
--    serveur (route `permis` avant chaque geste, routes de compta) et l'aperçu de l'app. Les notifications et le
--    widget restent à `vrm_acces_pour` (abonnés et essai).
--
-- Sans elle : l'abonnement Extension s'écrit avec `plan` vide (« pas su » ⇒ rien n'est bridé, il a payé) ;
-- le Gratuit ne peut rien décompter ⇒ les gestes sous quota sont refusés « compteur indisponible » (comme
-- aujourd'hui sans abonnement : aucune action) ; l'essai sans carte et l'offre de lancement restent fermés.
-- Additif : aucune donnée existante n'est touchée.
-- Annuler :
--   (5) recoller les définitions de `vrm_acces_pour` et `vrm_acces_ok` de 057-conseils-supabase.sql ;
--   drop function if exists public.vrm_quota_prendre(uuid, text, text, int, text);
--   drop function if exists public.vrm_lancement_place(uuid, int);
--   drop table if exists public.quotas_gratuits, public.quotas_gratuits_cles, public.essais_sans_carte, public.offre_lancement;
--   alter table public.abonnements drop constraint if exists abonnements_plan_valide;
--   alter table public.abonnements add constraint abonnements_plan_valide check (plan is null or plan in ('solo', 'pro'));
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Le plan Extension ────────────────────────────────────────────────────
alter table public.abonnements drop constraint if exists abonnements_plan_valide;
alter table public.abonnements add constraint abonnements_plan_valide check (plan is null or plan in ('extension', 'solo', 'pro'));

-- ── 2. Les quotas du Gratuit ────────────────────────────────────────────────
create table if not exists public.quotas_gratuits (
  owner   uuid not null,
  action  text not null check (action in ('republication', 'achat', 'favori')),
  periode text not null check (periode ~ '^(M[0-9]{4}-[0-9]{2}|S[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  n       int  not null default 0 check (n >= 0),
  maj     timestamptz not null default now(),
  primary key (owner, action, periode)
);
alter table public.quotas_gratuits enable row level security;
revoke all on table public.quotas_gratuits from public, anon, authenticated;
grant select, insert, update on table public.quotas_gratuits to service_role;

-- Le même geste (la même annonce republiée, le même message à un favori, le même achat relié) ne se compte
-- qu'UNE fois par période : sa clé (`p_cle`) est rangée ; un geste en plusieurs requêtes Vinted (brouillon,
-- suppression, mise en ligne) ne coûte donc qu'une republication.
create table if not exists public.quotas_gratuits_cles (
  owner   uuid not null,
  action  text not null,
  periode text not null,
  cle     text not null check (length(cle) between 1 and 120),
  cree    timestamptz not null default now(),
  primary key (owner, action, periode, cle)
);
alter table public.quotas_gratuits_cles enable row level security;
revoke all on table public.quotas_gratuits_cles from public, anon, authenticated;
grant select, insert on table public.quotas_gratuits_cles to service_role;

-- Décompte UNE action si elle passe sous le plafond. Rend le nouveau total (ou le total inchangé si la clé était
-- déjà comptée), ou -1 (plafond atteint). Sous verrou par (compte, action) : deux appareils ne passent pas à 6/5.
create or replace function public.vrm_quota_prendre(p_owner uuid, p_action text, p_periode text, p_plafond int, p_cle text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if p_plafond is null or p_plafond < 1 then return -1; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_quota:' || p_owner::text), pg_catalog.hashtext(p_action));
  if p_cle is not null and exists (select 1 from public.quotas_gratuits_cles k where k.owner = p_owner and k.action = p_action and k.periode = p_periode and k.cle = p_cle) then
    select q.n into v from public.quotas_gratuits q where q.owner = p_owner and q.action = p_action and q.periode = p_periode;
    return coalesce(v, 0);
  end if;
  select q.n into v from public.quotas_gratuits q where q.owner = p_owner and q.action = p_action and q.periode = p_periode;
  if coalesce(v, 0) >= p_plafond then return -1; end if;
  insert into public.quotas_gratuits as q (owner, action, periode, n, maj)
    values (p_owner, p_action, p_periode, 1, now())
  on conflict (owner, action, periode) do update set n = q.n + 1, maj = now()
  returning n into v;
  if p_cle is not null then
    insert into public.quotas_gratuits_cles (owner, action, periode, cle) values (p_owner, p_action, p_periode, p_cle) on conflict do nothing;
  end if;
  return v;
end $$;
revoke all on function public.vrm_quota_prendre(uuid, text, text, int, text) from public, anon, authenticated;
grant execute on function public.vrm_quota_prendre(uuid, text, text, int, text) to service_role;

-- ── 3. L'essai sans carte ───────────────────────────────────────────────────
create table if not exists public.essais_sans_carte (
  owner      uuid primary key,                 -- UN essai par compte VRM
  plan       text not null check (plan in ('solo', 'pro')),
  plateforme text check (plateforme is null or plateforme in ('vinted', 'leboncoin', 'ebay', 'vestiaire')),
  debut      timestamptz not null default now(),
  fin        timestamptz not null,
  check (fin > debut)
);
alter table public.essais_sans_carte enable row level security;
revoke all on table public.essais_sans_carte from public, anon, authenticated;
grant select, insert on table public.essais_sans_carte to service_role;

-- ── 4. L'offre de lancement : les 100 premiers payants ──────────────────────
create table if not exists public.offre_lancement (
  owner uuid primary key,                       -- un rang par compte, une fois
  rang  int  not null unique check (rang >= 1),
  cree  timestamptz not null default now()
);
alter table public.offre_lancement enable row level security;
revoke all on table public.offre_lancement from public, anon, authenticated;
grant select on table public.offre_lancement to service_role;

-- Rend le rang du compte (le même s'il en a déjà un), ou NULL si les `p_places` places sont prises.
create or replace function public.vrm_lancement_place(p_owner uuid, p_places int)
returns int language plpgsql security definer set search_path = '' as $$
declare v int; n int;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_offre_lancement'));
  select rang into v from public.offre_lancement where owner = p_owner;
  if v is not null then return v; end if;
  select count(*) into n from public.offre_lancement;
  if n >= p_places then return null; end if;
  insert into public.offre_lancement (owner, rang) values (p_owner, n + 1);
  return n + 1;
end $$;
revoke all on function public.vrm_lancement_place(uuid, int) from public, anon, authenticated;
grant execute on function public.vrm_lancement_place(uuid, int) to service_role;

-- ── 5. L'accès : l'essai sans carte, et le Gratuit qui écrit ses lignes ────────
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.vrm_regle_acces(
    coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
    u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
    (select a.statut from public.abonnements a where a.owner = u),
    (select a.impaye_depuis from public.abonnements a where a.owner = u))
  or exists (select 1 from public.essais_sans_carte e where e.owner = u and e.debut <= now() and now() < e.fin)
$$;
create or replace function public.vrm_acces_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
$$;
