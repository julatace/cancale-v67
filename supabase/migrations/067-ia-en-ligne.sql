-- ═══════════════════════════════════════════════════════════════════════════
-- 067 — L'IA EN LIGNE ET L'OFFRE « ILLIMITÉ » (22 déc. 2026, lot ia-en-ligne) — PROPOSÉE, PAS APPLIQUÉE.
--        À appliquer par Julien (Supabase → SQL Editor → coller ce fichier → Run) AVANT de créer les prix Stripe
--        `vrm_illimite_mensuel` / `vrm_illimite_annuel`.
-- ═══════════════════════════════════════════════════════════════════════════
-- La règle : api/_lib/plan-regle.js (§ « L'IA EN LIGNE », `droitsIa`) et api/_lib/plan-offres.js (`IA_EN_LIGNE`). Ici,
-- seulement ce que le SERVEUR range et compte, avec la clé de service : RLS activée SANS politique ⇒ aucun navigateur
-- (anon, authenticated) ne lit ni n'écrit ; les fonctions ne sont exécutables que par service_role.
--
-- 1. `abonnements.plan` accepte 'illimite' (25 € : Tout VRM + l'IA en ligne illimitée).
-- 2. `ia_compteurs` : les crédits pris par (compte, mois, sorte) ; `ia_generations` : chaque génération (article, rang
--    dans le mois, questions posées) ; `ia_minutes` : le débit par minute ; `ia_depenses` : la dépense réservée puis
--    réglée de CE compte ce mois ; `ia_global` : celle de TOUT VRM.
-- 3. `vrm_ia_prendre` : sous verrou par compte (deux appareils au dernier crédit : un seul passe), puis sous un verrou
--    global (le plafond de dépense de tout VRM) : vérifie débit, génération, CRÉDIT, budget du compte, plafond global —
--    et n'écrit RIEN tant qu'une garde refuse. Crédit et dépense sont pris AVANT l'appel au fournisseur.
--    `vrm_ia_regler` ramène la réservation au coût réel lu ; `vrm_ia_rendre` rend le crédit d'une génération dont la
--    PREMIÈRE question a échoué (la dépense réservée reste comptée : borne haute).
--
-- Sans elle : la route lit une table absente ⇒ « pas su » ⇒ AUCUN appel au fournisseur ; un abonnement Illimité ne peut
-- pas être rangé (contrainte) ⇒ ne créez pas son prix Stripe avant.
-- Additif : aucune donnée existante n'est touchée.
-- Annuler :
--   drop function if exists public.vrm_ia_prendre(uuid, text, text, text, text, int, bigint, int, int, int, text, bigint, bigint);
--   drop function if exists public.vrm_ia_regler(uuid, text, bigint, bigint);
--   drop function if exists public.vrm_ia_rendre(uuid, text, text);
--   drop table if exists public.ia_compteurs, public.ia_generations, public.ia_minutes, public.ia_depenses, public.ia_global;
--   alter table public.abonnements drop constraint if exists abonnements_plan_valide;
--   alter table public.abonnements add constraint abonnements_plan_valide check (plan is null or plan in ('extension', 'solo', 'pro'));
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Le plan Illimité ─────────────────────────────────────────────────────
alter table public.abonnements drop constraint if exists abonnements_plan_valide;
alter table public.abonnements add constraint abonnements_plan_valide check (plan is null or plan in ('extension', 'solo', 'pro', 'illimite'));

-- ── 2. Les compteurs ────────────────────────────────────────────────────────
create table if not exists public.ia_compteurs (
  owner   uuid not null,
  periode text not null check (periode ~ '^M[0-9]{4}-[0-9]{2}$'),
  sorte   text not null check (sorte in ('annonce', 'reponse')),
  n       int  not null default 0 check (n >= 0),
  maj     timestamptz not null default now(),
  primary key (owner, periode, sorte)
);
create table if not exists public.ia_generations (
  owner      uuid not null,
  generation text not null check (generation ~ '^[A-Za-z0-9_-]{8,64}$'),
  periode    text not null,
  sorte      text not null check (sorte in ('annonce', 'reponse')),
  article    text not null check (length(article) between 1 and 120),
  rang       int  not null check (rang >= 0),
  credit     boolean not null,
  demandes   int  not null default 1 check (demandes >= 0),
  cree       timestamptz not null default now(),
  primary key (owner, generation)
);
create index if not exists ia_generations_article on public.ia_generations (owner, periode, sorte, article);
create table if not exists public.ia_minutes (
  owner  uuid not null,
  minute text not null,
  n      int  not null default 0,
  primary key (owner, minute)
);
create table if not exists public.ia_depenses (
  owner   uuid not null,
  periode text not null,
  micro   bigint not null default 0 check (micro >= 0),
  primary key (owner, periode)
);
create table if not exists public.ia_global (
  periode text primary key,
  micro   bigint not null default 0 check (micro >= 0),
  maj     timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['ia_compteurs', 'ia_generations', 'ia_minutes', 'ia_depenses', 'ia_global'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;

-- ── 3. Prendre, régler, rendre ─────────────────────────────────────────────
-- p_total : les crédits du mois pour cette sorte (25/500 Tout VRM, 2 000/20 000 Illimité — plafond caché), p_budget_micro :
-- la dépense permise à CE compte, calculés par api/_lib/plan-regle.js `droitsIa` sur la ligne `abonnements` LUE en base.
-- Exécutée par scripts/audit-ia-en-ligne.cjs (partie P) sur un Postgres jetable : quota, simultané, plafond global.
create or replace function public.vrm_ia_prendre(p_owner uuid, p_sorte text, p_periode text, p_article text, p_generation text,
  p_total int, p_budget_micro bigint, p_gen_par_credit int, p_demandes_max int, p_debit_minute int, p_minute text,
  p_cout_micro bigint, p_plafond_global_micro bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g record; v_existe boolean := false; v_rang int; v_credit boolean; v_n int; v_dep bigint; v_glob bigint; v_min int;
begin
  if p_total is null or p_total < 1 then return jsonb_build_object('ok', false, 'raison', 'non-abonne'); end if;
  if p_sorte not in ('annonce', 'reponse') or p_cout_micro is null or p_cout_micro < 0 then return jsonb_build_object('ok', false, 'raison', 'demande'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_ia:' || p_owner::text));
  -- le débit
  select m.n into v_min from public.ia_minutes m where m.owner = p_owner and m.minute = p_minute;
  if coalesce(v_min, 0) >= p_debit_minute then return jsonb_build_object('ok', false, 'raison', 'trop-vite'); end if;
  -- la génération
  select * into g from public.ia_generations x where x.owner = p_owner and x.generation = p_generation;
  v_existe := found;
  if v_existe then
    if g.periode <> p_periode or g.sorte <> p_sorte or g.article <> p_article then return jsonb_build_object('ok', false, 'raison', 'generation'); end if;
    if g.demandes >= p_demandes_max then return jsonb_build_object('ok', false, 'raison', 'generation-finie'); end if;
    v_credit := false; v_rang := g.rang;
  else
    select count(*) into v_rang from public.ia_generations x where x.owner = p_owner and x.periode = p_periode and x.sorte = p_sorte and x.article = p_article;
    v_credit := (p_sorte <> 'annonce') or (v_rang % greatest(p_gen_par_credit, 1) = 0);
  end if;
  -- le crédit
  select c.n into v_n from public.ia_compteurs c where c.owner = p_owner and c.periode = p_periode and c.sorte = p_sorte;
  v_n := coalesce(v_n, 0);
  if v_credit and v_n >= p_total then return jsonb_build_object('ok', false, 'raison', 'quota', 'utilise', v_n, 'total', p_total); end if;
  -- le budget de CE compte
  select d.micro into v_dep from public.ia_depenses d where d.owner = p_owner and d.periode = p_periode;
  if coalesce(v_dep, 0) + p_cout_micro > coalesce(p_budget_micro, 0) then return jsonb_build_object('ok', false, 'raison', 'budget'); end if;
  -- le plafond de TOUT VRM
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_ia_global'));
  select x.micro into v_glob from public.ia_global x where x.periode = p_periode;
  if coalesce(v_glob, 0) + p_cout_micro > coalesce(p_plafond_global_micro, 0) then return jsonb_build_object('ok', false, 'raison', 'plafond-global'); end if;
  -- toutes les gardes ont dit oui : on écrit
  insert into public.ia_minutes as m (owner, minute, n) values (p_owner, p_minute, 1)
    on conflict (owner, minute) do update set n = m.n + 1;
  delete from public.ia_minutes m where m.owner = p_owner and m.minute < p_minute;
  if v_existe then
    update public.ia_generations x set demandes = x.demandes + 1 where x.owner = p_owner and x.generation = p_generation;
  else
    insert into public.ia_generations (owner, generation, periode, sorte, article, rang, credit, demandes)
      values (p_owner, p_generation, p_periode, p_sorte, p_article, v_rang, v_credit, 1);
  end if;
  if v_credit then
    insert into public.ia_compteurs as c (owner, periode, sorte, n, maj) values (p_owner, p_periode, p_sorte, 1, now())
      on conflict (owner, periode, sorte) do update set n = c.n + 1, maj = now() returning n into v_n;
  end if;
  insert into public.ia_depenses as d (owner, periode, micro) values (p_owner, p_periode, p_cout_micro)
    on conflict (owner, periode) do update set micro = d.micro + excluded.micro;
  insert into public.ia_global as x (periode, micro, maj) values (p_periode, p_cout_micro, now())
    on conflict (periode) do update set micro = x.micro + excluded.micro, maj = now();
  return jsonb_build_object('ok', true, 'credit', v_credit, 'utilise', v_n, 'total', p_total, 'rang', v_rang);
end $$;
revoke all on function public.vrm_ia_prendre(uuid, text, text, text, text, int, bigint, int, int, int, text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.vrm_ia_prendre(uuid, text, text, text, text, int, bigint, int, int, int, text, bigint, bigint) to service_role;

-- Ramène la réservation au coût réel (jamais au-dessus de la réservation, jamais sous 0).
create or replace function public.vrm_ia_regler(p_owner uuid, p_periode text, p_reserve bigint, p_reel bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_diff bigint := greatest(coalesce(p_reserve, 0) - greatest(coalesce(p_reel, 0), 0), 0);
begin
  if v_diff = 0 then return true; end if;
  update public.ia_depenses d set micro = greatest(d.micro - v_diff, 0) where d.owner = p_owner and d.periode = p_periode;
  update public.ia_global x set micro = greatest(x.micro - v_diff, 0), maj = now() where x.periode = p_periode;
  return true;
end $$;
revoke all on function public.vrm_ia_regler(uuid, text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.vrm_ia_regler(uuid, text, bigint, bigint) to service_role;

-- Rend le crédit d'une génération NEUVE dont la première demande a échoué (la génération disparaît).
create or replace function public.vrm_ia_rendre(p_owner uuid, p_periode text, p_generation text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare g record;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_ia:' || p_owner::text));
  select * into g from public.ia_generations x where x.owner = p_owner and x.generation = p_generation and x.periode = p_periode;
  if not found or g.demandes <> 1 then return false; end if;
  delete from public.ia_generations x where x.owner = p_owner and x.generation = p_generation;
  if g.credit then
    update public.ia_compteurs c set n = greatest(c.n - 1, 0), maj = now() where c.owner = p_owner and c.periode = p_periode and c.sorte = g.sorte;
  end if;
  return true;
end $$;
revoke all on function public.vrm_ia_rendre(uuid, text, text) from public, anon, authenticated;
grant execute on function public.vrm_ia_rendre(uuid, text, text) to service_role;
