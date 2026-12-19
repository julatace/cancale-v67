-- ════════════════════════════════════════════════════════════════════════════
-- 070 — GROUPES : « TU AUTORISES VRM À PARTAGER TES VENTES ET TES ACHATS AVEC
--       LE PROPRIÉTAIRE ? » (19 déc. 2026) — BROUILLON, PAS APPLIQUÉ
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (19 déc.) : « Quand la personne rejoint le groupe, VRM lui dit :
-- "Monsieur X est le propriétaire du groupe. Est-ce que tu autorises VRM à
-- partager tes ventes et tes achats avec cette personne ?" Ensuite le créateur
-- du groupe pourra voir les ventes et les achats de ses membres. »
-- Puis : « il peut cacher certaines marques, il peut cacher certaines
-- informations », « voir l'évolution, ses statistiques ».
--
-- Demande : 006 (abonnement) et 025 (groupes d'accompagnement), en production.
-- Ne demande pas la 051 (les rôles pro) : le PROPRIÉTAIRE est `cree_par`.
--
-- CE QUE LA BASE GARANTIT (jamais un champ écrit par le navigateur) :
--   · le consentement est UNE ligne par (groupe, membre) : décision, portée,
--     marques et champs masqués, version du texte lu, date ET le propriétaire
--     au moment du choix — tiré du GROUPE par la base, jamais envoyé par l'app ;
--   · il ne vaut que pour CE propriétaire : si `cree_par` change, plus rien ne
--     se voit et la question est reposée (`a_demander`) ;
--   · chaque choix est écrit dans un journal (jamais réécrit) ;
--   · « Arrêter le partage », quitter le groupe, en être retiré, groupe fermé,
--     « Fermer mon compte » : l'accès est coupé TOUT DE SUITE (la lecture du
--     propriétaire revérifie tout à chaque appel) et ce que le membre avait
--     publié est effacé s'il ne le partage plus nulle part ;
--   · le propriétaire lit par UNE fonction (`vrm_gp_lire_proprietaire`) que
--     seule la clé de service exécute — la route `api/compte.js?mode=communaute`
--     (action `partage-membres`) l'appelle avec l'identité VÉRIFIÉE de la
--     session ; la base revérifie : propriétaire du groupe ouvert, membre
--     accepté, consentement « autorise » pour CE propriétaire, puis la
--     PROJECTION : marques masquées retirées (lignes ET totaux, puisque les
--     totaux sont faits sur ces lignes), champs masqués retirés de chaque ligne ;
--   · ce qui ne sort JAMAIS : acheteur, vendeur, messages, adresses, n° de
--     suivi, codes de retrait, données bancaires, e-mails — la publication ne
--     les GARDE même pas (chaque ligne est refaite champ par champ).
--
-- La FORME d'une ligne publiée (l'app du membre, src/communaute/partageGroupe.js) :
--   vente { t: ms, s: site, a: article, m: marque, p: prix €, c: prix d'achat €, l: mise en ligne ms }
--   achat { t: ms, s: site, a: article, m: marque, p: prix payé € }
--   prix illisible ⇒ absent (« pas su »), jamais 0.
--
-- Additif et rejouable : `create table if not exists`, `create or replace`.
-- Aucun DROP, aucune suppression de table ou de ligne de la 025.
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

do $$ begin
  if pg_catalog.to_regprocedure('public.vrm_acces_pour(uuid)') is null
     or pg_catalog.to_regclass('public.vrm_accomp_groupes') is null
     or pg_catalog.to_regclass('public.vrm_accomp_membres') is null then
    raise exception 'vrm_gp_prealable : la 006 et la 025 doivent être installées avant — rien n''est installé';
  end if;
end $$;

-- ── 1. LES TROIS TABLES ──────────────────────────────────────────────────────
create table if not exists public.vrm_gp_consentements (
  groupe uuid not null references public.vrm_accomp_groupes (id),
  membre uuid not null,
  proprietaire uuid not null,
  decision text not null,
  portee text not null default 'liste',
  marques text[] not null default '{}',
  champs text[] not null default '{}',
  version text not null,
  decide_le timestamptz not null default pg_catalog.now(),
  primary key (groupe, membre),
  constraint vrm_gp_decision check (decision in ('autorise', 'refuse', 'arrete')),
  constraint vrm_gp_portee check (portee in ('liste', 'totaux')),
  constraint vrm_gp_marques check (pg_catalog.cardinality(marques) <= 50),
  constraint vrm_gp_champs check (champs <@ array['prix_vente', 'prix_achat', 'site', 'article']::text[])
);
create table if not exists public.vrm_gp_journal (
  id bigserial primary key,
  groupe uuid not null,
  membre uuid not null,
  proprietaire uuid,
  evenement text not null,
  portee text,
  champs text[],
  nb_marques integer,
  version text,
  le timestamptz not null default pg_catalog.now()
);
create table if not exists public.vrm_gp_publications (
  membre uuid primary key,
  ventes jsonb,
  achats jsonb,
  publie_le timestamptz
);
create index if not exists vrm_gp_consentements_membre on public.vrm_gp_consentements (membre);
alter table public.vrm_gp_consentements enable row level security;
alter table public.vrm_gp_consentements force row level security;
alter table public.vrm_gp_journal enable row level security;
alter table public.vrm_gp_journal force row level security;
alter table public.vrm_gp_publications enable row level security;
alter table public.vrm_gp_publications force row level security;
revoke all on public.vrm_gp_consentements from public, anon, authenticated, service_role;
revoke all on public.vrm_gp_journal from public, anon, authenticated, service_role;
revoke all on public.vrm_gp_publications from public, anon, authenticated, service_role;
revoke all on sequence public.vrm_gp_journal_id_seq from public, anon, authenticated, service_role;

-- ── 2. LES AIDES (personne ne les exécute directement) ───────────────────────
-- La version du texte que l'écran montre (src/communaute/partageGroupe.js VERSION_TEXTE).
create or replace function public.vrm_gp_version()
returns text language sql immutable set search_path = '' as $$ select '2026-12-19'::text $$;

-- LE consentement qui vaut, pour (groupe, membre), MAINTENANT : groupe ouvert,
-- membre accepté, décision « autorise » donnée à l'ACTUEL propriétaire.
create or replace function public.vrm_gp_valide(p_groupe uuid, p_membre uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vrm_gp_consentements c
      join public.vrm_accomp_groupes g on g.id = c.groupe
      join public.vrm_accomp_membres m on m.groupe = c.groupe and m.owner = c.membre
     where c.groupe = p_groupe and c.membre = p_membre
       and c.decision = 'autorise'
       and c.proprietaire = g.cree_par
       and g.ferme_le is null
       and m.statut = 'accepte')
$$;

-- Ce que le membre a publié est effacé dès qu'il ne le partage plus nulle part
-- (« autorise » encore en cours dans un groupe où il attend ou est accepté).
create or replace function public.vrm_gp_purger(p_membre uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_membre is null then return; end if;
  if not exists (select 1 from public.vrm_gp_consentements c
                   join public.vrm_accomp_groupes g on g.id = c.groupe
                   join public.vrm_accomp_membres m on m.groupe = c.groupe and m.owner = c.membre
                  where c.membre = p_membre and c.decision = 'autorise' and c.proprietaire = g.cree_par
                    and g.ferme_le is null and m.statut in ('attente', 'accepte')) then
    update public.vrm_gp_publications p set ventes = null, achats = null, publie_le = null
     where p.membre = p_membre and (p.ventes is not null or p.achats is not null);
  end if;
end $$;

-- Une marque : minuscules, sans espace autour, lettres, chiffres, espace & ' . + -
create or replace function public.vrm_gp_marques(p text[])
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(pg_catalog.array_agg(distinct x order by x), '{}'::text[])
    from (select pg_catalog.lower(pg_catalog.btrim(v)) x from pg_catalog.unnest(coalesce(p, '{}'::text[])) v) s
   where x ~ '^[[:alnum:] &''.+-]{1,40}$'
$$;

-- Le prix d'une ligne : un nombre fini, 0 à 1 000 000 ; sinon NULL (« pas su »).
create or replace function public.vrm_gp_prix(v jsonb)
returns numeric language plpgsql immutable set search_path = '' as $$
declare t text;
begin
  if v is null or pg_catalog.jsonb_typeof(v) not in ('number', 'string') then return null; end if;
  t := pg_catalog.btrim(v #>> '{}');
  if t !~ '^\d{1,7}([.]\d{1,4})?$' then return null; end if;
  if t::numeric > 1000000 then return null; end if;
  return pg_catalog.round(t::numeric, 2);
end $$;

-- Une ligne refaite CHAMP PAR CHAMP (tout autre champ est perdu) ; NULL si sa date est illisible.
create or replace function public.vrm_gp_ligne(x jsonb, p_achat boolean)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare t bigint; l bigint; r jsonb;
begin
  if x is null or pg_catalog.jsonb_typeof(x) <> 'object' then return null; end if;
  if pg_catalog.jsonb_typeof(x -> 't') <> 'number' then return null; end if;
  t := pg_catalog.round((x ->> 't')::numeric)::bigint;
  if t < 946684800000 or t > 4102444800000 then return null; end if;
  r := jsonb_build_object('t', t,
         's', pg_catalog.left(pg_catalog.regexp_replace(coalesce(x ->> 's', ''), '[<>]', '', 'g'), 20),
         'a', pg_catalog.left(pg_catalog.regexp_replace(coalesce(x ->> 'a', ''), '[<>]', '', 'g'), 120),
         'm', pg_catalog.left(pg_catalog.regexp_replace(coalesce(x ->> 'm', ''), '[<>]', '', 'g'), 60));
  if public.vrm_gp_prix(x -> 'p') is not null then r := r || jsonb_build_object('p', public.vrm_gp_prix(x -> 'p')); end if;
  if not p_achat then
    if public.vrm_gp_prix(x -> 'c') is not null then r := r || jsonb_build_object('c', public.vrm_gp_prix(x -> 'c')); end if;
    if pg_catalog.jsonb_typeof(x -> 'l') = 'number' then
      l := pg_catalog.round((x ->> 'l')::numeric)::bigint;
      if l >= 946684800000 and l <= t then r := r || jsonb_build_object('l', l); end if;
    end if;
  end if;
  return r;
end $$;

-- LA PROJECTION : marques masquées retirées (par la marque lue, ou le mot de la
-- marque dans le titre — on cache trop plutôt que pas assez), puis champs masqués
-- retirés de chaque ligne. Les totaux du propriétaire sont faits sur CE résultat.
create or replace function public.vrm_gp_filtrer(p_lignes jsonb, p_marques text[], p_champs text[], p_achat boolean)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(
           x - (case when not p_achat and 'prix_vente' = any(p_champs) then array['p'] else '{}'::text[] end
                || case when 'prix_achat' = any(p_champs) then (case when p_achat then array['p'] else array['c'] end) else '{}'::text[] end
                || case when 'site' = any(p_champs) then array['s'] else '{}'::text[] end
                || case when 'article' = any(p_champs) then array['a'] else '{}'::text[] end)
           order by (x ->> 't')::bigint desc), '[]'::jsonb)
    from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(p_lignes) = 'array' then p_lignes else '[]'::jsonb end) e(x)
   where not exists (
           select 1 from pg_catalog.unnest(coalesce(p_marques, '{}'::text[])) mq
            where pg_catalog.lower(coalesce(x ->> 'm', '')) = mq
               or pg_catalog.lower(coalesce(x ->> 'a', '')) ~ ('(^|[^[:alnum:]])' || pg_catalog.regexp_replace(mq, '([^[:alnum:] ])', '\\\1', 'g') || '($|[^[:alnum:]])'))
$$;

create or replace function public.vrm_gp_noter(p_groupe uuid, p_membre uuid, p_proprio uuid, p_ev text, c public.vrm_gp_consentements)
returns void language sql volatile security definer set search_path = '' as $$
  insert into public.vrm_gp_journal (groupe, membre, proprietaire, evenement, portee, champs, nb_marques, version)
  values (p_groupe, p_membre, p_proprio, p_ev, c.portee, c.champs, pg_catalog.cardinality(c.marques), c.version)
$$;

-- ── 3. CE QUE LE MEMBRE VOIT ET DÉCIDE (sa session) ──────────────────────────
create or replace function public.vrm_gp_etat(p_groupe uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); g record; m record; c record;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select * into g from public.vrm_accomp_groupes x where x.id = p_groupe and x.ferme_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'raison', 'groupe'); end if;
  if g.cree_par = moi then return jsonb_build_object('ok', true, 'proprietaire', true, 'groupe', g.nom); end if;
  select * into m from public.vrm_accomp_membres x where x.groupe = p_groupe and x.owner = moi and x.statut in ('attente', 'accepte');
  if m.id is null then return jsonb_build_object('ok', false, 'raison', 'pas-membre'); end if;
  select * into c from public.vrm_gp_consentements x where x.groupe = p_groupe and x.membre = moi;
  return jsonb_build_object('ok', true, 'proprietaire', false, 'groupe', g.nom, 'proprietaire_nom', g.createur_nom,
    'version', public.vrm_gp_version(), 'statut', m.statut,
    'a_demander', c.groupe is null or c.proprietaire <> g.cree_par,
    'actif', public.vrm_gp_valide(p_groupe, moi) or (m.statut = 'attente' and c.decision = 'autorise' and c.proprietaire = g.cree_par),
    'consentement', case when c.groupe is null or c.proprietaire <> g.cree_par then null
                         else jsonb_build_object('decision', c.decision, 'portee', c.portee, 'marques', pg_catalog.to_jsonb(c.marques),
                                                 'champs', pg_catalog.to_jsonb(c.champs), 'decide_le', c.decide_le, 'version', c.version) end);
end $$;

create or replace function public.vrm_gp_decider(p_groupe uuid, p_autorise boolean, p_portee text, p_marques text[], p_champs text[], p_version text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); g record; m record; c public.vrm_gp_consentements;
        mq text[] := public.vrm_gp_marques(p_marques); ch text[];
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if p_autorise is null then return jsonb_build_object('ok', false, 'raison', 'decision'); end if;
  if coalesce(p_version, '') <> public.vrm_gp_version() then return jsonb_build_object('ok', false, 'raison', 'version'); end if;
  if coalesce(p_portee, '') not in ('liste', 'totaux') then return jsonb_build_object('ok', false, 'raison', 'portee'); end if;
  select coalesce(pg_catalog.array_agg(distinct v order by v), '{}'::text[]) into ch from pg_catalog.unnest(coalesce(p_champs, '{}'::text[])) v;
  if not (ch <@ array['prix_vente', 'prix_achat', 'site', 'article']::text[]) then return jsonb_build_object('ok', false, 'raison', 'champs'); end if;
  if pg_catalog.cardinality(coalesce(p_marques, '{}'::text[])) > 50 then return jsonb_build_object('ok', false, 'raison', 'marques'); end if;
  select * into g from public.vrm_accomp_groupes x where x.id = p_groupe and x.ferme_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'raison', 'groupe'); end if;
  if g.cree_par = moi then return jsonb_build_object('ok', false, 'raison', 'proprietaire'); end if;
  select * into m from public.vrm_accomp_membres x where x.groupe = p_groupe and x.owner = moi and x.statut in ('attente', 'accepte');
  if m.id is null then return jsonb_build_object('ok', false, 'raison', 'pas-membre'); end if;
  insert into public.vrm_gp_consentements as y (groupe, membre, proprietaire, decision, portee, marques, champs, version, decide_le)
  values (p_groupe, moi, g.cree_par, case when p_autorise then 'autorise' else 'refuse' end, p_portee, mq, ch, public.vrm_gp_version(), pg_catalog.now())
  on conflict (groupe, membre) do update set proprietaire = excluded.proprietaire, decision = excluded.decision, portee = excluded.portee,
       marques = excluded.marques, champs = excluded.champs, version = excluded.version, decide_le = excluded.decide_le
  returning * into c;
  perform public.vrm_gp_noter(p_groupe, moi, g.cree_par, c.decision, c);
  if not p_autorise then perform public.vrm_gp_purger(moi); end if;
  return jsonb_build_object('ok', true, 'decision', c.decision, 'portee', c.portee, 'marques', pg_catalog.to_jsonb(c.marques), 'champs', pg_catalog.to_jsonb(c.champs));
end $$;

-- « Arrêter le partage » : marche TOUJOURS (même hors du groupe, même sans abonnement).
create or replace function public.vrm_gp_arreter(p_groupe uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); c public.vrm_gp_consentements;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  update public.vrm_gp_consentements y set decision = 'arrete', decide_le = pg_catalog.now()
   where y.groupe = p_groupe and y.membre = moi and y.decision = 'autorise' returning * into c;
  if c.groupe is not null then perform public.vrm_gp_noter(p_groupe, moi, c.proprietaire, 'arrete', c); end if;
  perform public.vrm_gp_purger(moi);
  return jsonb_build_object('ok', true, 'arrete', c.groupe is not null);
end $$;

-- La publication du membre : refusée s'il n'autorise rien ; chaque ligne refaite.
create or replace function public.vrm_gp_publier(p_ventes jsonb, p_achats jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); v jsonb; a jsonb;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not exists (select 1 from public.vrm_gp_consentements c
                   join public.vrm_accomp_groupes g on g.id = c.groupe
                   join public.vrm_accomp_membres m on m.groupe = c.groupe and m.owner = c.membre
                  where c.membre = moi and c.decision = 'autorise' and c.proprietaire = g.cree_par
                    and g.ferme_le is null and m.statut in ('attente', 'accepte')) then
    perform public.vrm_gp_purger(moi);
    return jsonb_build_object('ok', false, 'raison', 'rien-a-partager');
  end if;
  if (p_ventes is not null and pg_catalog.jsonb_typeof(p_ventes) <> 'array') or (p_achats is not null and pg_catalog.jsonb_typeof(p_achats) <> 'array')
     or pg_catalog.jsonb_array_length(coalesce(p_ventes, '[]'::jsonb)) > 2000 or pg_catalog.jsonb_array_length(coalesce(p_achats, '[]'::jsonb)) > 2000 then
    return jsonb_build_object('ok', false, 'raison', 'forme');
  end if;
  select case when p_ventes is null then null else coalesce(jsonb_agg(l), '[]'::jsonb) end into v
    from (select public.vrm_gp_ligne(x, false) l from pg_catalog.jsonb_array_elements(coalesce(p_ventes, '[]'::jsonb)) e(x)) s where l is not null;
  select case when p_achats is null then null else coalesce(jsonb_agg(l), '[]'::jsonb) end into a
    from (select public.vrm_gp_ligne(x, true) l from pg_catalog.jsonb_array_elements(coalesce(p_achats, '[]'::jsonb)) e(x)) s where l is not null;
  insert into public.vrm_gp_publications as y (membre, ventes, achats, publie_le) values (moi, v, a, pg_catalog.now())
  on conflict (membre) do update set ventes = coalesce(excluded.ventes, y.ventes), achats = coalesce(excluded.achats, y.achats), publie_le = excluded.publie_le;
  return jsonb_build_object('ok', true, 'ventes', pg_catalog.jsonb_array_length(coalesce(v, '[]'::jsonb)), 'achats', pg_catalog.jsonb_array_length(coalesce(a, '[]'::jsonb)));
end $$;

-- ── 4. CE QUE LE PROPRIÉTAIRE VOIT (clé de service, identité vérifiée par la route) ──
-- Revérifié À CHAQUE APPEL : propriétaire du groupe ouvert, abonnement, membre
-- accepté, consentement valide pour LUI. Sans tout ça : « ne partage pas », sans
-- une ligne ni un chiffre. 25 membres par page.
create or replace function public.vrm_gp_lire_proprietaire(p_demandeur uuid, p_groupe uuid, p_page integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g record; pg integer := greatest(0, least(coalesce(p_page, 0), 1000));
begin
  if p_demandeur is null or p_groupe is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select * into g from public.vrm_accomp_groupes x where x.id = p_groupe and x.ferme_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'raison', 'groupe'); end if;
  if g.cree_par is distinct from p_demandeur then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;
  if not public.vrm_acces_pour(p_demandeur) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  return jsonb_build_object('ok', true, 'groupe', g.nom, 'page', pg,
    'n', (select pg_catalog.count(*) from public.vrm_accomp_membres m where m.groupe = p_groupe and m.statut = 'accepte' and m.owner <> p_demandeur),
    'partagent', (select pg_catalog.count(*) from public.vrm_accomp_membres m where m.groupe = p_groupe and m.statut = 'accepte' and m.owner <> p_demandeur
                    and public.vrm_gp_valide(p_groupe, m.owner)),
    'membres', coalesce((
      select jsonb_agg(z.o order by z.ok desc, z.nom, z.id)
        from (select m.id, m.nom, v.ok,
                     case when not v.ok then jsonb_build_object('id', m.id, 'nom', m.nom, 'partage', false)
                          else jsonb_build_object('id', m.id, 'nom', m.nom, 'partage', true,
                                 'portee', c.portee, 'champs', pg_catalog.to_jsonb(c.champs), 'marques_masquees', pg_catalog.cardinality(c.marques),
                                 'depuis', c.decide_le, 'publie_le', p.publie_le,
                                 'ventes', case when p.ventes is null then null else public.vrm_gp_filtrer(p.ventes, c.marques, c.champs, false) end,
                                 'achats', case when p.achats is null then null else public.vrm_gp_filtrer(p.achats, c.marques, c.champs, true) end) end o
                from public.vrm_accomp_membres m
                cross join lateral (select public.vrm_gp_valide(p_groupe, m.owner) ok) v
                left join public.vrm_gp_consentements c on v.ok and c.groupe = p_groupe and c.membre = m.owner
                left join public.vrm_gp_publications p on v.ok and p.membre = m.owner
               where m.groupe = p_groupe and m.statut = 'accepte' and m.owner <> p_demandeur
               order by v.ok desc, m.nom, m.id
               offset pg * 25 limit 25) z), '[]'::jsonb));
end $$;

-- ── 5. LES SORTIES (déclencheurs) : quitter, être retiré, groupe fermé, compte fermé ──
create or replace function public.vrm_gp_t_membre()
returns trigger language plpgsql security definer set search_path = '' as $$
declare c public.vrm_gp_consentements;
begin
  if old.statut in ('attente', 'accepte') and (new.statut not in ('attente', 'accepte') or new.owner <> old.owner) then
    update public.vrm_gp_consentements y set decision = 'arrete', decide_le = pg_catalog.now()
     where y.groupe = old.groupe and y.membre = old.owner and y.decision = 'autorise' returning * into c;
    if c.groupe is not null then perform public.vrm_gp_noter(old.groupe, old.owner, c.proprietaire, 'sortie-' || new.statut, c); end if;
    perform public.vrm_gp_purger(old.owner);
  end if;
  return null;
end $$;
create or replace function public.vrm_gp_t_groupe()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if (new.ferme_le is not null and old.ferme_le is null) or new.cree_par is distinct from old.cree_par then
    insert into public.vrm_gp_journal (groupe, membre, proprietaire, evenement)
      select new.id, c.membre, c.proprietaire, case when new.ferme_le is not null and old.ferme_le is null then 'groupe-ferme' else 'proprietaire-change' end
        from public.vrm_gp_consentements c where c.groupe = new.id and c.decision = 'autorise';
    -- Un consentement est donné à UNE personne : propriétaire changé ou groupe fermé ⇒ il s'arrête
    -- (même si l'ancien propriétaire revient, la question est reposée).
    update public.vrm_gp_consentements c set decision = 'arrete', decide_le = pg_catalog.now()
     where c.groupe = new.id and c.decision = 'autorise';
    for o in select c.membre from public.vrm_gp_consentements c where c.groupe = new.id order by 1 loop
      perform public.vrm_gp_purger(o);
    end loop;
  end if;
  return null;
end $$;
do $$ begin
  if not exists (select 1 from pg_catalog.pg_trigger where tgname = 'vrm_gp_t_membre' and tgrelid = 'public.vrm_accomp_membres'::regclass) then
    create trigger vrm_gp_t_membre after update on public.vrm_accomp_membres for each row execute function public.vrm_gp_t_membre();
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgname = 'vrm_gp_t_groupe' and tgrelid = 'public.vrm_accomp_groupes'::regclass) then
    create trigger vrm_gp_t_groupe after update on public.vrm_accomp_groupes for each row execute function public.vrm_gp_t_groupe();
  end if;
end $$;

-- ── 6. LES DROITS ────────────────────────────────────────────────────────────
revoke all on function public.vrm_gp_version() from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_valide(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_purger(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_marques(text[]) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_prix(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_ligne(jsonb, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_filtrer(jsonb, text[], text[], boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_noter(uuid, uuid, uuid, text, public.vrm_gp_consentements) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_etat(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_decider(uuid, boolean, text, text[], text[], text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_arreter(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_publier(jsonb, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_lire_proprietaire(uuid, uuid, integer) from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_t_membre() from public, anon, authenticated, service_role;
revoke all on function public.vrm_gp_t_groupe() from public, anon, authenticated, service_role;
grant execute on function public.vrm_gp_etat(uuid) to authenticated;
grant execute on function public.vrm_gp_decider(uuid, boolean, text, text[], text[], text) to authenticated;
grant execute on function public.vrm_gp_arreter(uuid) to authenticated;
grant execute on function public.vrm_gp_publier(jsonb, jsonb) to authenticated;
grant execute on function public.vrm_gp_lire_proprietaire(uuid, uuid, integer) to service_role;

-- ── 7. ESSAI ─────────────────────────────────────────────────────────────────
do $$ begin
  if pg_catalog.has_function_privilege('authenticated', 'public.vrm_gp_lire_proprietaire(uuid, uuid, integer)', 'execute')
     or pg_catalog.has_function_privilege('anon', 'public.vrm_gp_lire_proprietaire(uuid, uuid, integer)', 'execute')
     or pg_catalog.has_function_privilege('anon', 'public.vrm_gp_decider(uuid, boolean, text, text[], text[], text)', 'execute')
     or pg_catalog.has_table_privilege('authenticated', 'public.vrm_gp_publications', 'select')
     or pg_catalog.has_table_privilege('authenticated', 'public.vrm_gp_consentements', 'select') then
    raise exception 'vrm_gp : droits trop larges — rien n''est installé';
  end if;
  raise notice 'ESSAI OK : partage des ventes et achats avec le propriétaire du groupe (consentement, masques, lecture du propriétaire)';
end $$;
commit;
