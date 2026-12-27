-- ════════════════════════════════════════════════════════════════════════════
-- 081 — GROUPES : L'ANNUAIRE, LA FICHE ET LA SOMME DES VENTES (26 déc. 2026) — APPLIQUÉE le 27 déc. 2026
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (26 déc.) : un annuaire des groupes ; une fiche (photo carrée, bannière, présentation, SON lien) ; la somme des ventes
-- des membres et son évolution ; « demander à rejoindre » même sans le code, le propriétaire accepte ou refuse ; et chaque
-- membre dit lui-même s'il est compté pour tout le monde, pour son groupe, les deux ou aucun.
--
-- POSÉE SUR LA 051, SANS LA CHANGER. « Visible dans mon groupe » EST l'interrupteur `classement` de la 051
-- (`vrm_accomp_pro_vitrine`, faux par défaut) ; ce fichier ajoute « visible pour tout le monde » (faux par défaut).
--
-- LES RÈGLES, TENUES ICI (l'écran et la route ne font que relayer) :
--   • un groupe n'est dans l'annuaire que si SON propriétaire l'a choisi (faux par défaut), qu'il est ouvert et que son
--     abonnement est actif ; ni son code ni aucun identifiant de compte n'est rendu ;
--   • demander sans code ⇒ TOUJOURS « en attente » (même un groupe « public » : seul son code fait entrer tout de suite) ;
--   • la somme PUBLIQUE ne compte que les membres ACCEPTÉS qui partagent leurs chiffres ET ont dit « pour tout le monde » ;
--     moins de 3 ⇒ rien n'est rendu, pas même leur nombre ; un MOIS où 1 ou 2 d'entre eux ont vendu est rendu NULL et n'entre
--     pas dans le total (sinon la somme dirait le chiffre d'une personne) ;
--   • la somme DU GROUPE (ses membres et son équipe seulement) compte ceux qui ont dit « dans mon groupe » ;
--   • calculée à CHAQUE lecture : retirer son accord, baisser son partage ou partir sort du total à l'instant ; et partir
--     éteint l'accord (revenir plus tard ne le rallume pas) ;
--   • « pas su » n'est pas 0 : un membre d'accord dont l'app n'a encore rien publié n'est pas compté parmi les lus ;
--   • le lien du groupe : https seulement ; un paramètre de parrainage dedans ⇒ « lien partenaire » d'office.
-- LES IMAGES : seau PRIVÉ `groupes` (règle du dépôt : aucun seau public, `audit-rls-base` B8), 2 Mo, JPEG / PNG / WebP —
-- vérifiés par Storage ; on n'écrit et n'efface que dans le dossier d'UN DE SES groupes ; on ne lit que les images d'un groupe
-- qu'on voit (l'annuaire, ou le sien). La route signe un lien d'un jour avec le jeton de l'appelant : ces politiques décident.
-- Additif et rejouable. ANNULER : supprimer les 2 tables, le déclencheur, les fonctions `vrm_annuaire_*` et le seau.
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

do $$ begin
  if pg_catalog.to_regprocedure('public.vrm_accomp_pro_role_de(uuid,uuid)') is null
     or pg_catalog.to_regclass('public.vrm_accomp_pro_vitrine') is null then
    raise exception 'vrm_annuaire_prealable : la 051 (groupes pro) doit être appliquée d''abord — rien n''est installé';
  end if;
end $$;

-- ── 1. LES DEUX TABLES (rien n'est lisible en direct) ────────────────────────
create table if not exists public.vrm_annuaire_fiches (
  groupe uuid primary key references public.vrm_accomp_groupes (id),
  annuaire boolean not null default false,
  sorte text not null default 'accompagnement',
  lien text not null default '',
  partenaire boolean not null default false,
  photo text not null default '',
  banniere text not null default '',
  maj_le timestamptz not null default pg_catalog.now(),
  constraint vrm_annuaire_fiche_sorte check (sorte in ('accompagnement', 'formation')),
  constraint vrm_annuaire_fiche_lien check (lien = '' or (char_length(lien) <= 300 and lien ~* '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}([/?][^[:space:]<>"''\\]*)?$')),
  constraint vrm_annuaire_fiche_photo check (photo = '' or photo ~ '^[0-9a-f-]{36}/photo-[0-9a-f]{8,32}\.(jpg|png|webp)$'),
  constraint vrm_annuaire_fiche_banniere check (banniere = '' or banniere ~ '^[0-9a-f-]{36}/banniere-[0-9a-f]{8,32}\.(jpg|png|webp)$')
);
create table if not exists public.vrm_annuaire_accords (
  membre uuid primary key references public.vrm_accomp_membres (id),
  tous boolean not null default false,
  maj_le timestamptz not null default pg_catalog.now()
);
alter table public.vrm_annuaire_fiches enable row level security;
alter table public.vrm_annuaire_fiches force row level security;
alter table public.vrm_annuaire_accords enable row level security;
alter table public.vrm_annuaire_accords force row level security;
revoke all on public.vrm_annuaire_fiches from public, anon, authenticated, service_role;
revoke all on public.vrm_annuaire_accords from public, anon, authenticated, service_role;

-- ── 2. PARTIR (OU NE PLUS PARTAGER) ÉTEINT L'ACCORD « POUR TOUT LE MONDE » ───
create or replace function public.vrm_annuaire_t_membre()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.statut is distinct from 'accepte' or new.owner is distinct from old.owner or new.partage = 'rien' then
    update public.vrm_annuaire_accords a set tous = false, maj_le = pg_catalog.now() where a.membre = new.id and a.tous;
  end if;
  return null;
end $$;
do $$ begin
  if not exists (select 1 from pg_catalog.pg_trigger where tgname = 'vrm_annuaire_t_membre' and tgrelid = 'public.vrm_accomp_membres'::regclass) then
    create trigger vrm_annuaire_t_membre after update on public.vrm_accomp_membres for each row execute function public.vrm_annuaire_t_membre();
  end if;
end $$;

-- ── 3. LA SOMME (aide interne) : 12 mois, la portée décide qui compte ────────
create or replace function public.vrm_annuaire_somme(p_groupe uuid, p_tous boolean)
returns jsonb language sql stable set search_path = '' as $$
  with lus as (
    select s.chiffres -> 'mois' as mois
      from public.vrm_accomp_membres m
      join public.vrm_accomp_partages s on s.owner = m.owner and (s.chiffres ->> 'ventes') = 'true'
     where m.groupe = p_groupe and m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1
       and case when p_tous then exists (select 1 from public.vrm_annuaire_accords a where a.membre = m.id and a.tous)
                else exists (select 1 from public.vrm_accomp_pro_vitrine v where v.membre = m.id and v.classement) end
  ), cles as (
    select i, pg_catalog.to_char(pg_catalog.date_trunc('month', pg_catalog.now() at time zone 'Europe/Paris') - pg_catalog.make_interval(months => i), 'YYYY-MM') as cle
      from pg_catalog.generate_series(0, 11) i
  ), parmois as (
    select c.i, c.cle, coalesce(pg_catalog.sum((l.mois -> c.cle ->> 0)::bigint), 0) as n, coalesce(pg_catalog.sum((l.mois -> c.cle ->> 1)::bigint), 0) as ca,
           pg_catalog.count(*) filter (where (l.mois -> c.cle ->> 0)::bigint > 0) as vendeurs
      from cles c left join lus l on true group by c.i, c.cle
  ), montre as (
    select i, cle, n, ca, not (p_tous and vendeurs in (1, 2)) as ok from parmois
  )
  select case
    when p_tous and (select pg_catalog.count(*) from lus) < 3 then jsonb_build_object('portee', 'tous', 'assez', false)
    else jsonb_build_object('portee', case when p_tous then 'tous' else 'groupe' end, 'assez', (select pg_catalog.count(*) from lus) > 0,
      'comptes', (select pg_catalog.count(*) from lus),
      'ventes', (select pg_catalog.sum(n) from montre where ok), 'ca', (select pg_catalog.sum(ca) from montre where ok),
      'caches', (select pg_catalog.count(*) from montre where not ok),
      'mois', (select jsonb_agg(jsonb_build_array(cle, case when ok then n end, case when ok then ca end) order by i desc) from montre))
  end
$$;

-- ── 4. L'ANNUAIRE : recherche, sorte, 24 par page ────────────────────────────
create or replace function public.vrm_annuaire_lister(p_recherche text, p_sorte text, p_page int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); q text := pg_catalog.btrim(pg_catalog.left(coalesce(p_recherche, ''), 40)); pg int := greatest(0, least(coalesce(p_page, 0), 1000)); r jsonb;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  q := '%' || pg_catalog.replace(pg_catalog.replace(pg_catalog.replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  with vus as (
    select g.id, g.nom, g.description, g.createur_nom, g.cree_par, f.sorte, f.photo,
           (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'accepte') as membres
      from public.vrm_annuaire_fiches f join public.vrm_accomp_groupes g on g.id = f.groupe
     where f.annuaire and g.ferme_le is null and public.vrm_acces_pour(g.cree_par)
       and (coalesce(p_sorte, '') = '' or f.sorte = p_sorte)
       and (g.nom ilike q or g.description ilike q or g.createur_nom ilike q)
  ), page as (select * from vus order by membres desc, nom, id limit 24 offset pg * 24)
  select jsonb_build_object('acces', true, 'total', (select pg_catalog.count(*) from vus), 'page', pg, 'taille', 24,
    'lignes', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom, 'description', p.description, 'createur', p.createur_nom,
        'sorte', p.sorte, 'photo', p.photo, 'membres', p.membres, 'a_moi', p.cree_par = moi,
        'statut', (select m.statut from public.vrm_accomp_membres m where m.groupe = p.id and m.owner = moi and m.statut in ('attente', 'accepte')))
        order by p.membres desc, p.nom, p.id) from page p), '[]'::jsonb)) into r;
  return r;
end $$;

-- ── 5. LA FICHE D'UN GROUPE : celle de l'annuaire, ou celle d'un groupe dont je suis ─
create or replace function public.vrm_annuaire_fiche(p_groupe uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); g record; r text; m record;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  select x.id, x.nom, x.description, x.createur_nom, x.cree_par, coalesce(f.annuaire, false) as annuaire, coalesce(f.sorte, 'accompagnement') as sorte,
         coalesce(f.lien, '') as lien, coalesce(f.partenaire, false) as partenaire, coalesce(f.photo, '') as photo, coalesce(f.banniere, '') as banniere
    into g from public.vrm_accomp_groupes x left join public.vrm_annuaire_fiches f on f.groupe = x.id where x.id = p_groupe and x.ferme_le is null;
  r := public.vrm_accomp_pro_role_de(p_groupe, moi);
  if g.id is null or (r is null and not (g.annuaire and public.vrm_acces_pour(g.cree_par))) then return jsonb_build_object('acces', true, 'erreur', 'introuvable'); end if;
  select y.id, y.statut into m from public.vrm_accomp_membres y where y.groupe = p_groupe and y.owner = moi and y.statut in ('attente', 'accepte');
  return jsonb_build_object('acces', true, 'fiche', jsonb_build_object('id', g.id, 'nom', g.nom, 'description', g.description, 'createur', g.createur_nom,
    'annuaire', g.annuaire, 'sorte', g.sorte, 'lien', g.lien, 'partenaire', g.partenaire, 'photo', g.photo, 'banniere', g.banniere,
    'membres', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = p_groupe and x.statut = 'accepte'),
    'role', r, 'statut', m.statut, 'adhesion', m.id,
    'accord_tous', coalesce((select a.tous from public.vrm_annuaire_accords a where a.membre = m.id), false),
    'somme', public.vrm_annuaire_somme(p_groupe, r is null)));
end $$;

-- ── 6. LE PROPRIÉTAIRE RANGE SA FICHE ────────────────────────────────────────
create or replace function public.vrm_annuaire_fiche_ranger(p_groupe uuid, p_annuaire boolean, p_sorte text, p_lien text, p_partenaire boolean, p_photo text, p_banniere text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); l text := pg_catalog.btrim(coalesce(p_lien, '')); ph text := coalesce(p_photo, ''); ba text := coalesce(p_banniere, ''); pa boolean;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if public.vrm_accomp_pro_role_de(p_groupe, moi) is distinct from 'proprietaire' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;
  if coalesce(p_sorte, '') not in ('accompagnement', 'formation') then return jsonb_build_object('ok', false, 'raison', 'sorte'); end if;
  -- L'image est dans le dossier de CE groupe, et nulle part ailleurs.
  if (ph <> '' and pg_catalog.split_part(ph, '/', 1) <> p_groupe::text) or (ba <> '' and pg_catalog.split_part(ba, '/', 1) <> p_groupe::text) then
    return jsonb_build_object('ok', false, 'raison', 'image');
  end if;
  pa := l <> '' and (coalesce(p_partenaire, false) or l ~* '[?&](ref|aff|affiliate|affiliate_id|via|partner|parrain|referral|fpr|tap_a)=');
  begin
    insert into public.vrm_annuaire_fiches as f (groupe, annuaire, sorte, lien, partenaire, photo, banniere)
         values (p_groupe, coalesce(p_annuaire, false), p_sorte, l, pa, ph, ba)
    on conflict (groupe) do update set annuaire = excluded.annuaire, sorte = excluded.sorte, lien = excluded.lien, partenaire = excluded.partenaire,
         photo = excluded.photo, banniere = excluded.banniere, maj_le = pg_catalog.now();
  exception when check_violation then
    return jsonb_build_object('ok', false, 'raison', case when sqlerrm like '%fiche_lien%' then 'lien' else 'image' end);
  end;
  return jsonb_build_object('ok', true, 'partenaire', pa);
end $$;

-- ── 7. DEMANDER SANS CODE : toujours en attente, partage RIEN ────────────────
create or replace function public.vrm_annuaire_demander(p_groupe uuid, p_nom text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); c text;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select g.code into c from public.vrm_accomp_groupes g join public.vrm_annuaire_fiches f on f.groupe = g.id
   where g.id = p_groupe and f.annuaire and g.ferme_le is null and public.vrm_acces_pour(g.cree_par);
  if c is null then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;
  return public.vrm_accomp_demander(c, p_nom, 'rien');   -- la 025 : « attente », bornes et anti-doublon compris
end $$;

-- ── 8. « VISIBLE POUR TOUT LE MONDE » : la réponse du membre, à lui seul ─────
create or replace function public.vrm_annuaire_accord(p_adhesion uuid, p_tous boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m record;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select y.id, y.statut, y.partage into m from public.vrm_accomp_membres y where y.id = p_adhesion and y.owner = moi;
  if m.id is null then return jsonb_build_object('ok', false, 'raison', 'adhesion'); end if;
  -- Éteindre est toujours permis, même sans abonnement.
  if p_tous is true then
    if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
    if m.statut <> 'accepte' then return jsonb_build_object('ok', false, 'raison', 'adhesion'); end if;
    if public.vrm_accomp_niveau(m.partage) < 1 then return jsonb_build_object('ok', false, 'raison', 'partage-dabord'); end if;
  end if;
  insert into public.vrm_annuaire_accords as a (membre, tous) values (m.id, coalesce(p_tous, false))
  on conflict (membre) do update set tous = excluded.tous, maj_le = pg_catalog.now();
  return jsonb_build_object('ok', true, 'tous', coalesce(p_tous, false));
end $$;

-- ── 9. « FERMER MON COMPTE » (avant la 051 et la 025) ────────────────────────
create or replace function public.vrm_annuaire_effacer(p_owner uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare n int := 0; k int; d jsonb;
begin
  if p_owner is null then return jsonb_build_object('n', 0, 'dossiers', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(g.id), '[]'::jsonb) into d from public.vrm_accomp_groupes g join public.vrm_annuaire_fiches f on f.groupe = g.id where g.cree_par = p_owner;
  update public.vrm_annuaire_accords a set tous = false, maj_le = pg_catalog.now() from public.vrm_accomp_membres m where m.id = a.membre and m.owner = p_owner and a.tous;
  get diagnostics k = row_count; n := n + k;
  update public.vrm_annuaire_fiches f set annuaire = false, lien = '', partenaire = false, photo = '', banniere = '', maj_le = pg_catalog.now()
    from public.vrm_accomp_groupes g where g.id = f.groupe and g.cree_par = p_owner;
  get diagnostics k = row_count; n := n + k;
  return jsonb_build_object('n', n, 'dossiers', d);
end $$;

-- ── 10. LES IMAGES : j'écris dans le dossier d'un de MES groupes, je lis celles d'un groupe que je vois ─
create or replace function public.vrm_annuaire_dossier_a_moi(p_dossier text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vrm_accomp_groupes g where g.id::text = p_dossier and g.cree_par = auth.uid() and g.ferme_le is null)
$$;
create or replace function public.vrm_annuaire_dossier_visible(p_dossier text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vrm_accomp_groupes g left join public.vrm_annuaire_fiches f on f.groupe = g.id
    where g.id::text = p_dossier and g.ferme_le is null and public.vrm_acces_pour(auth.uid())
      and (public.vrm_accomp_pro_role_de(g.id, auth.uid()) is not null or (f.annuaire and public.vrm_acces_pour(g.cree_par))))
$$;
do $$ begin
  if pg_catalog.to_regclass('storage.buckets') is null then return; end if;   -- un Postgres sans Storage (l'audit)
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('groupes', 'groupes', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname = 'storage' and policyname = 'groupes_ajout_proprietaire') then
    create policy groupes_ajout_proprietaire on storage.objects for insert to authenticated
      with check (bucket_id = 'groupes' and (select auth.uid()) is not null and public.vrm_annuaire_dossier_a_moi((storage.foldername(name))[1]));
    create policy groupes_voir_membre_ou_annuaire on storage.objects for select to authenticated
      using (bucket_id = 'groupes' and (select auth.uid()) is not null and public.vrm_annuaire_dossier_visible((storage.foldername(name))[1]));
    create policy groupes_effacer_proprietaire on storage.objects for delete to authenticated
      using (bucket_id = 'groupes' and (select auth.uid()) is not null and public.vrm_annuaire_dossier_a_moi((storage.foldername(name))[1]));
  end if;
end $$;

-- ── 11. LES DROITS ───────────────────────────────────────────────────────────
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname like 'vrm\_annuaire\_%' loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated, service_role';
  end loop;
end $$;
-- (27 déc.) Les mêmes retraits, écrits un par un : relisibles à l'œil et par scripts/tests/rls-migrations.test.mjs (aucun changement en base).
revoke all on function public.vrm_annuaire_t_membre() from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_somme(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_lister(text, text, int) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_fiche(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_fiche_ranger(uuid, boolean, text, text, boolean, text, text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_demander(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_accord(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_effacer(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_dossier_a_moi(text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_annuaire_dossier_visible(text) from public, anon, authenticated, service_role;
grant execute on function public.vrm_annuaire_lister(text, text, int) to authenticated;
grant execute on function public.vrm_annuaire_fiche(uuid) to authenticated;
grant execute on function public.vrm_annuaire_fiche_ranger(uuid, boolean, text, text, boolean, text, text) to authenticated;
grant execute on function public.vrm_annuaire_demander(uuid, text) to authenticated;
grant execute on function public.vrm_annuaire_accord(uuid, boolean) to authenticated;
grant execute on function public.vrm_annuaire_dossier_a_moi(text) to authenticated;
grant execute on function public.vrm_annuaire_dossier_visible(text) to authenticated;
grant execute on function public.vrm_annuaire_effacer(uuid) to service_role;
commit;
