-- ════════════════════════════════════════════════════════════════════════════
-- 067 (BROUILLON, PAS APPLIQUÉE) — COMMUNAUTÉ : PLUS PERSONNE N'ENTRE DANS UN
-- GROUPE AVEC UN SIMPLE CODE : LE CRÉATEUR CONFIRME CHAQUE ENTRÉE
-- (18 décembre 2026, branche claude/communaute-discord-18dec)
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (18 déc.) : « tu confirmes l'inscription des membres. Comme ça, une
-- personne qui met simplement un numéro de groupe ne peut pas rejoindre
-- n'importe quel groupe. »
--
-- MESURÉ SUR LA VRAIE BASE (18 déc., lecture seule, pg_get_functiondef) :
--   · groupes de la carte (020) : `vrm_communaute_groupe_rejoindre(code)` fait
--     ENTRER tout de suite quiconque tape les 8 caractères du code (1 groupe,
--     1 membre en base) ;
--   · groupes « pro » (051) : un groupe en accès `public` fait entrer sur le
--     lien seul (`st := 'accepte'`) ; 0 groupe pro en base.
--
-- CE QUE FAIT CE FICHIER (exige la 020 ; la partie 051 seulement si elle est là) :
--   1. table `vrm_communaute_groupe_demandes` (groupe, pid, état, quand) ;
--   2. `vrm_communaute_groupe_rejoindre(code)` NE FAIT PLUS ENTRER : il dépose une
--      DEMANDE (« en attente ») ; 10 demandes par 24 h par personne ; un refus
--      bloque une nouvelle demande au même groupe pendant 30 jours ;
--   3. le CRÉATEUR voit les demandes (pseudo et ville de la carte) et décide :
--      `vrm_communaute_groupe_attente()`, `vrm_communaute_groupe_decider(...)` ;
--      il retire un membre : `vrm_communaute_groupe_retirer(...)` ;
--      celui qui demande voit son état : `vrm_communaute_groupe_mes_demandes()` ;
--   4. groupes « pro » (051) : l'accès `public` n'existe plus — tout groupe est
--      « sur invitation » (chaque demande validée), par un déclencheur ; les
--      groupes déjà en `public` (0 le 18 déc.) passent en `invitation`.
-- Aucun membre déjà entré n'est retiré, rien n'est effacé. Rejouable.
--
-- APPLIQUER : Supabase → SQL Editor → coller ce fichier d'un bloc → Run ⇒
-- notice « ESSAI OK : entrée confirmée par le créateur (5 fonctions) ».
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

do $$ begin
  if pg_catalog.to_regclass('public.vrm_communaute_groupes') is null or pg_catalog.to_regclass('public.vrm_communaute_membres') is null then
    raise exception 'vrm_groupe_confirme_prealable : la 020 (groupes de la carte) doit être appliquée d''abord — rien n''est installé';
  end if;
end $$;

-- ── 1. LA TABLE DES DEMANDES ────────────────────────────────────────────────
create table if not exists public.vrm_communaute_groupe_demandes (
  groupe uuid not null,
  pid uuid not null,
  etat text not null default 'attente',
  demande_le timestamptz not null default now(),
  decide_le timestamptz,
  constraint vrm_groupe_demande_pk primary key (groupe, pid),
  constraint vrm_groupe_demande_groupe foreign key (groupe) references public.vrm_communaute_groupes (id),
  constraint vrm_groupe_demande_etat check (etat in ('attente', 'accepte', 'refuse'))
);
create index if not exists vrm_groupe_demande_pid on public.vrm_communaute_groupe_demandes (pid, demande_le);
alter table public.vrm_communaute_groupe_demandes enable row level security;
alter table public.vrm_communaute_groupe_demandes force row level security;
revoke all on public.vrm_communaute_groupe_demandes from public, anon, authenticated, service_role;

-- ── 2. AIDE : le pid du créateur de CE groupe est-il le mien ? ───────────────
create or replace function public.vrm_groupe_est_createur(p_groupe uuid, p_owner uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.vrm_communaute_groupes g join public.vrm_communaute_profils p on p.pid = g.cree_par
                  where g.id = p_groupe and p.owner = p_owner)
$$;

-- ── 3. « ENTRER AVEC UN CODE » DEVIENT « DEMANDER À ENTRER » ────────────────
create or replace function public.vrm_communaute_groupe_rejoindre(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); mp uuid; c text := public.vrm_communaute_code_lu(p_code); gr record; d record;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  select p.pid into mp from public.vrm_communaute_profils p where p.owner = moi;
  if mp is null then return jsonb_build_object('ok', false, 'raison', 'invisible'); end if;
  if c !~ '^[A-HJ-NP-Z2-9]{8}$' then return jsonb_build_object('ok', false, 'raison', 'code'); end if;
  select g.id, g.nom into gr from public.vrm_communaute_groupes g where g.code = c;
  if gr.id is null then return jsonb_build_object('ok', false, 'raison', 'code'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_communaute_groupe'), pg_catalog.hashtext(moi::text));
  if exists (select 1 from public.vrm_communaute_membres m where m.groupe = gr.id and m.pid = mp and m.quitte_le is null) then
    return jsonb_build_object('ok', true, 'id', gr.id, 'nom', gr.nom, 'statut', 'membre', 'deja', true);
  end if;
  select x.etat, x.decide_le into d from public.vrm_communaute_groupe_demandes x where x.groupe = gr.id and x.pid = mp;
  if d.etat = 'attente' then return jsonb_build_object('ok', true, 'id', gr.id, 'nom', gr.nom, 'statut', 'attente', 'deja', true); end if;
  if d.etat = 'refuse' and d.decide_le > pg_catalog.now() - interval '30 days' then
    return jsonb_build_object('ok', false, 'raison', 'refuse-recemment');
  end if;
  if (select pg_catalog.count(*) from public.vrm_communaute_groupe_demandes x where x.pid = mp and x.demande_le > pg_catalog.now() - interval '24 hours') >= 10 then
    return jsonb_build_object('ok', false, 'raison', 'plafond-demandes');
  end if;
  if (select pg_catalog.count(*) from public.vrm_communaute_membres m where m.pid = mp and m.quitte_le is null) >= 10 then
    return jsonb_build_object('ok', false, 'raison', 'trop-groupes');
  end if;
  insert into public.vrm_communaute_groupe_demandes as x (groupe, pid, etat, demande_le, decide_le) values (gr.id, mp, 'attente', pg_catalog.now(), null)
  on conflict (groupe, pid) do update set etat = 'attente', demande_le = pg_catalog.now(), decide_le = null;
  -- AUCUNE ligne dans vrm_communaute_membres : on n'est pas membre avant le Oui du créateur.
  return jsonb_build_object('ok', true, 'id', gr.id, 'nom', gr.nom, 'statut', 'attente');
end $$;

-- ── 4. LE CRÉATEUR : les demandes de SES groupes (pseudo et ville de la carte) ──
create or replace function public.vrm_communaute_groupe_attente()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  return jsonb_build_object('acces', true, 'demandes', coalesce((
    select jsonb_agg(jsonb_build_object('groupe', g.id, 'groupe_nom', g.nom, 'pid', p.pid, 'pseudo', p.pseudo, 'ville', p.ville, 'le', d.demande_le) order by d.demande_le, p.pid)
      from public.vrm_communaute_groupe_demandes d
      join public.vrm_communaute_groupes g on g.id = d.groupe
      join public.vrm_communaute_profils p on p.pid = d.pid
     where d.etat = 'attente' and public.vrm_groupe_est_createur(g.id, moi)
       and not exists (select 1 from public.vrm_communaute_blocages b where b.qui = moi and b.bloque = p.owner)), '[]'::jsonb));
end $$;

create or replace function public.vrm_communaute_groupe_decider(p_groupe uuid, p_pid uuid, p_oui boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n int;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if not public.vrm_groupe_est_createur(p_groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-createur'); end if;
  if p_oui is null then return jsonb_build_object('ok', false, 'raison', 'reponse'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_communaute_groupe_n'), pg_catalog.hashtext(p_groupe::text));
  if not exists (select 1 from public.vrm_communaute_groupe_demandes d where d.groupe = p_groupe and d.pid = p_pid and d.etat = 'attente') then
    return jsonb_build_object('ok', false, 'raison', 'demande');
  end if;
  if p_oui then
    if (select pg_catalog.count(*) from public.vrm_communaute_membres m where m.groupe = p_groupe and m.quitte_le is null) >= 200 then
      return jsonb_build_object('ok', false, 'raison', 'groupe-plein');
    end if;
    if (select pg_catalog.count(*) from public.vrm_communaute_membres m where m.pid = p_pid and m.quitte_le is null) >= 10 then
      return jsonb_build_object('ok', false, 'raison', 'trop-groupes');
    end if;
    insert into public.vrm_communaute_membres (groupe, pid) values (p_groupe, p_pid)
      on conflict (groupe, pid) do update set quitte_le = null, rejoint_le = pg_catalog.now();
  end if;
  update public.vrm_communaute_groupe_demandes d set etat = case when p_oui then 'accepte' else 'refuse' end, decide_le = pg_catalog.now()
   where d.groupe = p_groupe and d.pid = p_pid;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1, 'statut', case when p_oui then 'accepte' else 'refuse' end);
end $$;

-- Le créateur retire un membre (jamais lui-même : pour partir, « Quitter »).
create or replace function public.vrm_communaute_groupe_retirer(p_groupe uuid, p_pid uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n int;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_groupe_est_createur(p_groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-createur'); end if;
  if exists (select 1 from public.vrm_communaute_groupes g where g.id = p_groupe and g.cree_par = p_pid) then
    return jsonb_build_object('ok', false, 'raison', 'soi');
  end if;
  update public.vrm_communaute_membres m set quitte_le = pg_catalog.now() where m.groupe = p_groupe and m.pid = p_pid and m.quitte_le is null;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'retire', n = 1);
end $$;

-- Celui qui demande : l'état de SES demandes (le nom du groupe, rien d'autre).
create or replace function public.vrm_communaute_groupe_mes_demandes()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null
    else coalesce((select jsonb_agg(jsonb_build_object('groupe', g.id, 'nom', g.nom, 'etat', d.etat, 'le', d.demande_le) order by d.demande_le desc)
                     from public.vrm_communaute_groupe_demandes d
                     join public.vrm_communaute_groupes g on g.id = d.groupe
                     join public.vrm_communaute_profils p on p.pid = d.pid and p.owner = auth.uid()
                    where d.etat in ('attente', 'refuse') and d.demande_le > pg_catalog.now() - interval '30 days'), '[]'::jsonb) end
$$;

-- ── 5. GROUPES « PRO » (051) : plus d'accès public, chaque demande validée ──
do $p$ begin
  if pg_catalog.to_regclass('public.vrm_accomp_pro_groupes') is not null then
    execute $f$
      create or replace function public.vrm_accomp_pro_sur_invitation()
      returns trigger language plpgsql set search_path = '' as $t$
      begin new.visibilite := 'invitation'; return new; end $t$;
    $f$;
    execute 'revoke all on function public.vrm_accomp_pro_sur_invitation() from public, anon, authenticated, service_role';
    if not exists (select 1 from pg_catalog.pg_trigger t where t.tgname = 'vrm_accomp_pro_sur_invitation' and t.tgrelid = 'public.vrm_accomp_pro_groupes'::regclass) then
      execute 'create trigger vrm_accomp_pro_sur_invitation before insert or update on public.vrm_accomp_pro_groupes for each row execute function public.vrm_accomp_pro_sur_invitation()';
    end if;
    execute $u$ update public.vrm_accomp_pro_groupes set visibilite = 'invitation' where visibilite = 'public' $u$;
  end if;
end $p$;

-- ── 6. LES DROITS ────────────────────────────────────────────────────────────
revoke all on function public.vrm_groupe_est_createur(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_groupe_rejoindre(text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_groupe_attente() from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_groupe_decider(uuid, uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_groupe_retirer(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_groupe_mes_demandes() from public, anon, authenticated, service_role;
grant execute on function public.vrm_communaute_groupe_rejoindre(text) to authenticated;
grant execute on function public.vrm_communaute_groupe_attente() to authenticated;
grant execute on function public.vrm_communaute_groupe_decider(uuid, uuid, boolean) to authenticated;
grant execute on function public.vrm_communaute_groupe_retirer(uuid, uuid) to authenticated;
grant execute on function public.vrm_communaute_groupe_mes_demandes() to authenticated;

-- ── 7. L'ESSAI ───────────────────────────────────────────────────────────────
do $e$ declare n int; begin
  select pg_catalog.count(*) into n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('vrm_communaute_groupe_rejoindre', 'vrm_communaute_groupe_attente', 'vrm_communaute_groupe_decider',
     'vrm_communaute_groupe_retirer', 'vrm_communaute_groupe_mes_demandes');
  if n <> 5 then raise exception 'vrm_groupe_confirme_essai : % fonctions sur 5', n; end if;
  if pg_catalog.strpos(pg_catalog.pg_get_functiondef('public.vrm_communaute_groupe_rejoindre(text)'::regprocedure), 'insert into public.vrm_communaute_membres') > 0 then
    raise exception 'vrm_groupe_confirme_essai : un code fait encore entrer sans le créateur';
  end if;
  raise notice 'ESSAI OK : entrée confirmée par le créateur (5 fonctions)';
end $e$;

commit;
