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
-- 5. L'ACCÈS, UNE règle serveur (`vrm_regle_acces`, 006) lue par la base (RLS), l'app (`vrm_acces`) et le serveur
--    (`vrm_acces_pour`) : réglage `abonnement_obligatoire` à '0' ⇒ tout le monde ; sinon le propriétaire de
--    l'installation, un abonnement vivant rangé par le webhook Stripe (actif, essai Stripe, impayé depuis moins de
--    14 jours — un abonnement d'avant les CGV du 19 déc. compris) HORS offre Extension (10 € : l'extension seule, VRM
--    en aperçu, comme le Gratuit — ses gestes passent par le serveur), ou un essai sans carte EN COURS, borné à 3 jours
--    par la base elle-même (daté par le serveur, un par compte). `vrm_acces_ok()` (RLS des écritures) reste
--    `vrm_acces_pour(auth.uid())` : sans accès, la lecture de SES lignes reste permise (aperçu, 027), aucune écriture.
--    Les gestes du Gratuit et de l'Extension passent par le serveur (route `permis`, quotas ; route `lignes-geste` pour
--    les seules lignes de travail d'un geste : coffre de la republication, ce que relit la file des favoris).
-- 6. LES AUTOMATISMES du Gratuit et de l'Extension (écran Automatismes, modifiable) : `vrm_main_automatismes` fusionne
--    dans `main` les SEULES clés de réglage des automatismes (liste fermée, ici ET dans api/_lib/automatismes.js),
--    comparer-et-échanger sur `data.rev` ; jamais `main` remplacée ; une autre clé ⇒ refusée, rien n'est écrit.
--
-- Sans elle : l'abonnement Extension s'écrit avec `plan` vide (« pas su » ⇒ rien n'est bridé, il a payé) ;
-- le Gratuit ne peut rien décompter ⇒ les gestes sous quota sont refusés « compteur indisponible » (comme
-- aujourd'hui sans abonnement : aucune action) ; l'essai sans carte et l'offre de lancement restent fermés.
-- Additif : aucune donnée existante n'est touchée.
-- Annuler :
--   (5) recoller la définition de `vrm_acces_pour` de 006-acces-abonnement.sql (`vrm_acces_ok` n'est pas modifiée) ;
--   drop function if exists public.vrm_main_automatismes(uuid, jsonb, jsonb);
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
  action  text not null check (action in ('republication', 'offre', 'favori')),
  periode text not null check (periode ~ '^(D[0-9]{4}-[0-9]{2}-[0-9]{2}|M[0-9]{4}-[0-9]{2}|S[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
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

-- ── 5. L'accès : l'essai sans carte s'ajoute à la règle ─────────────────────
-- `least(e.fin, e.debut + 3 jours)` : la base borne l'essai elle-même, quelle que soit la `fin` rangée.
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.vrm_regle_acces(
      coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
      u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
      (select a.statut from public.abonnements a where a.owner = u),
      (select a.impaye_depuis from public.abonnements a where a.owner = u))
    -- L'offre Extension (10 €) : l'extension seule, VRM en aperçu (Julien, 21 déc.) — comme le Gratuit, une fois
    -- l'abonnement obligatoire ; le propriétaire garde tout.
    and not (coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1'
             and coalesce((select a.plan from public.abonnements a where a.owner = u), '') = 'extension'
             and not (u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''))))
  or (u is not null and exists (select 1 from public.essais_sans_carte e
        where e.owner = u and e.debut <= now() and now() < least(e.fin, e.debut + interval '3 days')))
$$;
revoke all on function public.vrm_acces_pour(uuid) from public, anon, authenticated;
grant execute on function public.vrm_acces_pour(uuid) to service_role;
-- `vrm_acces_ok()` (RLS) n'est PAS redéfinie ici : elle reste `vrm_acces_pour(auth.uid())` (006).

-- ── 6. Les réglages des automatismes dans `main` (Gratuit, Extension) ──────────
-- Appelée par la route `automatismes` (api/compte.js, clé de service, propriétaire = la session). `p_rev` : la version
-- LUE (`data->'rev'`, null si absente) ; rend 1 (écrit), 0 (devancé ou `main` absente : la route relit). Les clés de
-- `p_cles` hors de la liste fermée ⇒ erreur, rien n'est écrit. `rev` : entier + 1 (sinon 1), comme api/_lib/cas.js.
create or replace function public.vrm_main_automatismes(p_owner uuid, p_rev jsonb, p_cles jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare n int; ancien jsonb; rev_lu jsonb;
begin
  if p_owner is null or p_cles is null or pg_catalog.jsonb_typeof(p_cles) <> 'object' then raise exception 'automatismes: demande illisible'; end if;
  if exists (select 1 from pg_catalog.jsonb_object_keys(p_cles) k
             where k not in ('vinted_offres_auto', 'vinted_offre_refus_msg', 'vinted_offre_refus_variantes', 'vinted_offre_accepte_msg',
                             'vinted_offres_paliers', 'vinted_offres_garde', 'vinted_baisse_regle', 'vinted_bleam', 'vinted_cadence',
                             'vrm_seuil_prix', 'vrm_retirer_partout_reglage', 'vinted_annonce_numeros')) then
    raise exception 'automatismes: clé hors liste';
  end if;
  -- La ligne est verrouillée jusqu'à l'écriture : la version comparée et la carte des fiches sont celles qu'on écrit.
  select a.data->'rev', a.data->'vinted_annonce_numeros' into rev_lu, ancien
    from public.app_data a where a.owner = p_owner and a.id = 'main' for update;
  if not found or rev_lu is distinct from p_rev then return 0; end if;
  -- Les fiches : seuls `min` (prix mini accepté) et `refuse` (seuil de refus) d'une fiche EXISTANTE peuvent changer.
  if p_cles ? 'vinted_annonce_numeros' then
    if pg_catalog.jsonb_typeof(p_cles->'vinted_annonce_numeros') <> 'object' or exists (
         select 1 from pg_catalog.jsonb_each(p_cles->'vinted_annonce_numeros') e
           full join pg_catalog.jsonb_each(case when pg_catalog.jsonb_typeof(ancien) = 'object' then ancien else '{}'::jsonb end) o on o.key = e.key
          where e.key is null or o.key is null
             or (case when pg_catalog.jsonb_typeof(e.value) = 'object' and pg_catalog.jsonb_typeof(o.value) = 'object'
                      then (e.value - 'min' - 'refuse') is distinct from (o.value - 'min' - 'refuse')
                      else e.value is distinct from o.value end)) then
      raise exception 'automatismes: fiche changée hors du prix mini';
    end if;
  end if;
  update public.app_data a
     set data = (a.data || p_cles) || pg_catalog.jsonb_build_object('rev',
                  case when pg_catalog.jsonb_typeof(a.data->'rev') = 'number' and (a.data->>'rev') ~ '^[0-9]{1,15}$'
                       then (a.data->>'rev')::bigint + 1 else 1 end),
         updated_at = now()
   where a.owner = p_owner and a.id = 'main';   -- verrouillée plus haut, version déjà comparée
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.vrm_main_automatismes(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.vrm_main_automatismes(uuid, jsonb, jsonb) to service_role;
