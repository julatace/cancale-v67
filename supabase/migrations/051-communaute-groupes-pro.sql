-- ════════════════════════════════════════════════════════════════════════════
-- 051 — LES GROUPES D'ACCOMPAGNEMENT « PRO » : des milliers de membres, des
-- rôles, des règles, un vrai classement (1er décembre 2026). PAS APPLIQUÉE.
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (1er déc.) : « Communauté, je n'aime pas du tout le design de la création
-- du groupe. Il faut que ce soit beaucoup plus professionnel : on parle de personnes
-- qui font des accompagnements avec plusieurs milliers d'utilisateurs […]. Les
-- classements, pareil : un vrai système de podium, de courbes, de vraies analyses
-- par marque, par modèle. »
--
-- Mesuré sur la vraie base le 1er déc. (lecture seule) : la 025 est appliquée
-- (22 fonctions, 3 tables), 0 groupe, 0 adhésion, 0 partage ; la 046 et la 032 ne
-- le sont pas. Rien à reprendre : le nouveau texte du consentement s'applique dès
-- le premier membre.
--
-- POSÉE SUR LA 025 SANS LA CHANGER (ses tables, ses fonctions et son empreinte sont
-- identiques avant et après ; l'audit le vérifie). Ce qu'elle ajoute :
--   • RÉGLAGES D'UN GROUPE (`vrm_accomp_pro_groupes`) : visibilité « sur invitation »
--     (chaque demande est validée) ou « public » (le lien ou le code suffit : on
--     entre tout de suite, partage RIEN par défaut comme toujours), les RÈGLES du
--     groupe (texte, 2 000 caractères), un plafond de membres (10 000 au plus ; la
--     025 en permettait 200). Un groupe créé par la 025 seule garde ses bornes.
--   • RÔLES (`vrm_accomp_pro_roles`) : propriétaire (le créateur) · coach · membre.
--     Un coach est un membre ACCEPTÉ nommé par le propriétaire : il voit la liste des
--     membres, valide et refuse les demandes, retire un membre (jamais un coach), voit
--     ce que chacun partage avec « l'équipe du groupe ». Il ne change ni les réglages,
--     ni le code, ni les rôles, et ne ferme pas le groupe. Le texte du partage le dit
--     AVANT qu'un membre choisisse (« le propriétaire et les coachs »).
--   • CE QUE LE MEMBRE CHOISIT DE MONTRER AUX AUTRES MEMBRES (`vrm_accomp_pro_vitrine`,
--     par adhésion, FAUX PAR DÉFAUT, révocable) :
--       classement → son nom et ses chiffres de la période dans le classement que
--                    voient les AUTRES membres (l'équipe du groupe les voit déjà par
--                    son partage) ;
--       analyses   → ses ventes comptent, ANONYMES, dans les analyses par marque et
--                    par modèle du groupe. Une marque ou un modèle n'est montré qu'à
--                    partir de 3 vendeurs différents ; jamais une ligne d'un membre.
--   • CE QUE L'APP DU MEMBRE PUBLIE EN PLUS (`vrm_accomp_pro_partages`, une ligne par
--     compte VRM, que SEULE son app remplit) :
--       perf     → par semaine, mois et année : [nombre de ventes au prix d'achat
--                  connu, vendu de ces ventes (centimes), leur coût (centimes),
--                  nombre de ventes au délai connu, délai médian (dixièmes de jour)].
--                  Rangée et rendue au même niveau que les chiffres (≥ « chiffres ») ;
--       analyses → au plus 600 ventes : [jour, marque, nom de marque, modèle, nom du
--                  modèle, prix (centimes), délai (dixièmes de jour) | null]. Rangée
--                  SEULEMENT s'il a allumé « analyses » dans un groupe ; jamais rendue
--                  telle quelle (seulement agrégée, ≥ 3 vendeurs par ligne).
--     La base ne lit toujours AUCUNE donnée du membre (ni app_data, ni vinted_accounts).
--   • ÉLAGUER, PARTOUT : des déclencheurs sur les tables de la 025 effacent ce qu'un
--     membre ne partage plus (perf, analyses), retirent un rôle et ses choix de
--     vitrine dès qu'il n'est plus membre — quelle que soit la fonction qui l'a fait
--     sortir (025 ou 051), et à « Fermer mon compte ».
--   • LIRE À L'ÉCHELLE : `vrm_accomp_pro_lire` ne rend que des COMPTES (jamais 2 000
--     membres d'un coup) ; la liste des membres est paginée côté base
--     (`vrm_accomp_pro_membres` : recherche, filtre, tri, 100 par page au plus).
--   • « PAS SU » N'EST JAMAIS 0 : un membre qui n'a rien publié pour une période rend
--     `null`, et son instant de publication (`at`) part avec, pour que l'écran dise
--     « au moins » d'une période publiée en cours de route.
--
-- ⚠️ Aucune suppression dans ce fichier (l'outil SQL demande une confirmation pour
-- ce mot) : il se colle d'un bloc. Additif et rejouable. Exige la 025.
-- ANNULER (à la main, si besoin) : supprimer les 4 tables `vrm_accomp_pro_*`, les
-- 2 déclencheurs `vrm_accomp_pro_t_*` et les fonctions `vrm_accomp_pro_*`.
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

-- ── 1. CE QUI DOIT ÊTRE LÀ AVANT ─────────────────────────────────────────────
do $$ begin
  if pg_catalog.to_regprocedure('public.vrm_accomp_elaguer(uuid)') is null
     or pg_catalog.to_regprocedure('public.vrm_accomp_vue(uuid)') is null
     or pg_catalog.to_regclass('public.vrm_accomp_membres') is null then
    raise exception 'vrm_accomp_pro_prealable : la 025 (groupes d''accompagnement) doit être appliquée d''abord — rien n''est installé';
  end if;
end $$;

-- ── 2. LES QUATRE TABLES ─────────────────────────────────────────────────────
create table if not exists public.vrm_accomp_pro_groupes (
  groupe uuid primary key,
  visibilite text not null default 'invitation',
  regles text not null default '',
  plafond int not null default 5000,
  maj_le timestamptz not null default now(),
  constraint vrm_accomp_pro_groupe_fk foreign key (groupe) references public.vrm_accomp_groupes (id),
  constraint vrm_accomp_pro_visibilite check (visibilite in ('invitation', 'public')),
  constraint vrm_accomp_pro_regles check (char_length(regles) <= 2000 and regles !~ '[<>]'),
  constraint vrm_accomp_pro_plafond check (plafond between 1 and 10000)
);

create table if not exists public.vrm_accomp_pro_roles (
  membre uuid primary key,
  role text,
  pose_le timestamptz not null default now(),
  constraint vrm_accomp_pro_role_fk foreign key (membre) references public.vrm_accomp_membres (id),
  constraint vrm_accomp_pro_role_forme check (role is null or role = 'coach')
);

create table if not exists public.vrm_accomp_pro_vitrine (
  membre uuid primary key,
  classement boolean not null default false,
  analyses boolean not null default false,
  maj_le timestamptz not null default now(),
  constraint vrm_accomp_pro_vitrine_fk foreign key (membre) references public.vrm_accomp_membres (id)
);

create table if not exists public.vrm_accomp_pro_partages (
  owner uuid primary key,
  perf jsonb,
  analyses jsonb,
  perf_le timestamptz,
  analyses_le timestamptz
);

-- ── 3. LA FORME APRÈS (les quatre tables) ────────────────────────────────────
do $$ declare v text; begin
  select pg_catalog.md5(pg_catalog.string_agg(t.n || '{' ||
      coalesce((select pg_catalog.string_agg(a.attname || ':' || pg_catalog.format_type(a.atttypid, a.atttypmod) || ':' || a.attnotnull::text, ',' order by a.attnum)
         from pg_catalog.pg_attribute a where a.attrelid = pg_catalog.to_regclass('public.' || t.n) and a.attnum > 0 and not a.attisdropped), '') || '|' ||
      coalesce((select pg_catalog.string_agg(k.conname || '=' || pg_catalog.replace(pg_catalog.pg_get_constraintdef(k.oid), 'public.', ''), ',' order by k.conname)
         from pg_catalog.pg_constraint k where k.conrelid = pg_catalog.to_regclass('public.' || t.n)), '') || '}', ';' order by t.n))
      from pg_catalog.unnest(array['vrm_accomp_pro_groupes', 'vrm_accomp_pro_partages', 'vrm_accomp_pro_roles', 'vrm_accomp_pro_vitrine']) t(n)
    into v;
  if v is distinct from '1280f8bd0efdc64ab6e48e4cb312ba93' then
    raise exception 'vrm_accomp_pro_forme : une table des groupes pro existe sous une autre forme (empreinte %) — rien n''est installé', v;
  end if;
end $$;

create index if not exists vrm_accomp_membres_groupe_statut on public.vrm_accomp_membres (groupe, statut);
alter table public.vrm_accomp_pro_groupes enable row level security;
alter table public.vrm_accomp_pro_groupes force row level security;
alter table public.vrm_accomp_pro_roles enable row level security;
alter table public.vrm_accomp_pro_roles force row level security;
alter table public.vrm_accomp_pro_vitrine enable row level security;
alter table public.vrm_accomp_pro_vitrine force row level security;
alter table public.vrm_accomp_pro_partages enable row level security;
alter table public.vrm_accomp_pro_partages force row level security;
revoke all on public.vrm_accomp_pro_groupes from public, anon, authenticated, service_role;
revoke all on public.vrm_accomp_pro_roles from public, anon, authenticated, service_role;
revoke all on public.vrm_accomp_pro_vitrine from public, anon, authenticated, service_role;
revoke all on public.vrm_accomp_pro_partages from public, anon, authenticated, service_role;

-- ── 4. AIDES INTERNES (personne ne les exécute directement) ──────────────────
-- Le rôle d'une personne dans un groupe OUVERT : 'proprietaire' · 'coach' · 'membre'
-- (accepté) · null (rien : en attente, partie, inconnue).
create or replace function public.vrm_accomp_pro_role_de(p_groupe uuid, p_uid uuid)
returns text language sql stable set search_path = '' as $$
  select case
    when p_uid is null then null
    when exists (select 1 from public.vrm_accomp_groupes g where g.id = p_groupe and g.cree_par = p_uid and g.ferme_le is null) then 'proprietaire'
    when exists (select 1 from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                   join public.vrm_accomp_pro_roles r on r.membre = m.id
                  where m.groupe = p_groupe and m.owner = p_uid and m.statut = 'accepte' and g.ferme_le is null and r.role = 'coach') then 'coach'
    when exists (select 1 from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                  where m.groupe = p_groupe and m.owner = p_uid and m.statut = 'accepte' and g.ferme_le is null) then 'membre'
  end
$$;

-- L'équipe du groupe = le propriétaire et les coachs.
create or replace function public.vrm_accomp_pro_equipe(p_groupe uuid, p_uid uuid)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(public.vrm_accomp_pro_role_de(p_groupe, p_uid) in ('proprietaire', 'coach'), false)
$$;

-- Le rôle d'une adhésion (pour l'écran) : 'coach' ou 'membre'.
create or replace function public.vrm_accomp_pro_role_membre(p_membre uuid)
returns text language sql stable set search_path = '' as $$
  select case when exists (select 1 from public.vrm_accomp_pro_roles r join public.vrm_accomp_membres m on m.id = r.membre
                            where r.membre = p_membre and r.role = 'coach' and m.statut = 'accepte') then 'coach' else 'membre' end
$$;

-- ÉLAGUER LES AJOUTS DE LA 051 pour une personne (même verrou que la 025, pris
-- AVANT de lire : une publication qui croise une révocation attend et relit) :
--   perf     ⇐ gardée seulement si un partage ≥ « chiffres » vit (comme les chiffres) ;
--   analyses ⇐ gardée seulement si « analyses » est allumé sur une adhésion ACCEPTÉE
--               d'un groupe ouvert.
create or replace function public.vrm_accomp_pro_elaguer(p_owner uuid)
returns int language plpgsql volatile set search_path = '' as $$
declare n int; a boolean;
begin
  if p_owner is null then return 0; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_accomp_p'), pg_catalog.hashtext(p_owner::text));
  select coalesce(pg_catalog.max(public.vrm_accomp_niveau(m.partage)), 0) into n
    from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
   where m.owner = p_owner and m.statut in ('attente', 'accepte') and g.ferme_le is null;
  select exists (select 1 from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                   join public.vrm_accomp_pro_vitrine v on v.membre = m.id
                  where m.owner = p_owner and m.statut = 'accepte' and g.ferme_le is null and v.analyses) into a;
  update public.vrm_accomp_pro_partages s
     set perf = case when n >= 1 then s.perf end, perf_le = case when n >= 1 then s.perf_le end,
         analyses = case when a then s.analyses end, analyses_le = case when a then s.analyses_le end
   where s.owner = p_owner and ((n < 1 and s.perf is not null) or (not a and s.analyses is not null));
  return n;
end $$;

-- LES DÉCLENCHEURS : toute sortie (refus, retrait, départ, partage baissé, groupe
-- fermé, « Fermer mon compte » qui change le propriétaire d'une ligne) élague,
-- retire le rôle et éteint la vitrine — par la 025 comme par la 051.
create or replace function public.vrm_accomp_pro_t_membre()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.statut is distinct from 'accepte' then
    update public.vrm_accomp_pro_roles r set role = null, pose_le = pg_catalog.now() where r.membre = new.id and r.role is not null;
  end if;
  if new.statut not in ('attente', 'accepte') or new.owner is distinct from old.owner then
    update public.vrm_accomp_pro_vitrine v set classement = false, analyses = false, maj_le = pg_catalog.now()
     where v.membre = new.id and (v.classement or v.analyses);
  end if;
  perform public.vrm_accomp_pro_elaguer(old.owner);
  if new.owner is distinct from old.owner then perform public.vrm_accomp_pro_elaguer(new.owner); end if;
  return null;
end $$;
create or replace function public.vrm_accomp_pro_t_groupe()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if new.ferme_le is not null and old.ferme_le is null then
    update public.vrm_accomp_pro_roles r set role = null, pose_le = pg_catalog.now()
      from public.vrm_accomp_membres m where m.id = r.membre and m.groupe = new.id and r.role is not null;
    update public.vrm_accomp_pro_vitrine v set classement = false, analyses = false, maj_le = pg_catalog.now()
      from public.vrm_accomp_membres m where m.id = v.membre and m.groupe = new.id and (v.classement or v.analyses);
    for o in select distinct m.owner from public.vrm_accomp_membres m where m.groupe = new.id order by 1 loop
      perform public.vrm_accomp_pro_elaguer(o);
    end loop;
  end if;
  return null;
end $$;
do $$ begin
  if not exists (select 1 from pg_catalog.pg_trigger where tgname = 'vrm_accomp_pro_t_membre' and tgrelid = 'public.vrm_accomp_membres'::regclass) then
    create trigger vrm_accomp_pro_t_membre after update on public.vrm_accomp_membres
      for each row execute function public.vrm_accomp_pro_t_membre();
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgname = 'vrm_accomp_pro_t_groupe' and tgrelid = 'public.vrm_accomp_groupes'::regclass) then
    create trigger vrm_accomp_pro_t_groupe after update of ferme_le on public.vrm_accomp_groupes
      for each row execute function public.vrm_accomp_pro_t_groupe();
  end if;
end $$;

-- La forme de PERF : { v: 1, semaines: { "2026-W48": [5 entiers] }, mois: { "2026-11": [...] },
--   annees: { "2026": [...] }, at?: nombre } — [nCout, caCouvertC, coutC, nDelai, delaiMedian10].
create or replace function public.vrm_accomp_pro_cinq_ok(v jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select pg_catalog.jsonb_typeof(v) = 'array' and pg_catalog.jsonb_array_length(v) = 5
     and not exists (select 1 from pg_catalog.jsonb_array_elements(v) x
                      where pg_catalog.jsonb_typeof(x) <> 'number'
                         or (x #>> '{}')::numeric < 0 or (x #>> '{}')::numeric > 100000000000
                         or (x #>> '{}')::numeric <> pg_catalog.trunc((x #>> '{}')::numeric))
$$;
create or replace function public.vrm_accomp_pro_perf_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_typeof(p) = 'object'
     and (p ->> 'v') = '1'
     and pg_catalog.jsonb_typeof(p -> 'semaines') = 'object' and pg_catalog.jsonb_typeof(p -> 'mois') = 'object'
     and pg_catalog.jsonb_typeof(p -> 'annees') = 'object'
     and (p -> 'at' is null or pg_catalog.jsonb_typeof(p -> 'at') = 'number')
     and not exists (select 1 from pg_catalog.jsonb_object_keys(p) k where k not in ('v', 'semaines', 'mois', 'annees', 'at'))
     and (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(p -> 'semaines')) <= 110
     and (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(p -> 'mois')) <= 36
     and (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(p -> 'annees')) <= 4
     and not exists (select 1 from pg_catalog.jsonb_each(p -> 'semaines') e(k, v) where e.k !~ '^[0-9]{4}-W[0-9]{2}$' or not public.vrm_accomp_pro_cinq_ok(e.v))
     and not exists (select 1 from pg_catalog.jsonb_each(p -> 'mois') e(k, v) where e.k !~ '^[0-9]{4}-[0-9]{2}$' or not public.vrm_accomp_pro_cinq_ok(e.v))
     and not exists (select 1 from pg_catalog.jsonb_each(p -> 'annees') e(k, v) where e.k !~ '^[0-9]{4}$' or not public.vrm_accomp_pro_cinq_ok(e.v)), false)
$$;
-- La forme d'ANALYSES : { v: 1, l: [[jour, marqueCle, marqueNom, modeleCle, modeleNom, prixC, delai10|null]], at?: nombre }
-- `jour` = jours depuis le 1er janvier 1970 ; textes ≤ 80, sans « < » ni « > » ; 600 lignes au plus.
create or replace function public.vrm_accomp_pro_ligne_ok(l jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select pg_catalog.jsonb_typeof(l) = 'array' and pg_catalog.jsonb_array_length(l) = 7
     and pg_catalog.jsonb_typeof(l -> 0) = 'number' and (l ->> 0)::numeric between 0 and 100000 and (l ->> 0)::numeric = pg_catalog.trunc((l ->> 0)::numeric)
     and pg_catalog.jsonb_typeof(l -> 5) = 'number' and (l ->> 5)::numeric between 0 and 100000000 and (l ->> 5)::numeric = pg_catalog.trunc((l ->> 5)::numeric)
     and (pg_catalog.jsonb_typeof(l -> 6) = 'null' or (pg_catalog.jsonb_typeof(l -> 6) = 'number' and (l ->> 6)::numeric between 0 and 100000 and (l ->> 6)::numeric = pg_catalog.trunc((l ->> 6)::numeric)))
     and not exists (select 1 from pg_catalog.generate_series(1, 4) i
                      where pg_catalog.jsonb_typeof(l -> i) <> 'string' or pg_catalog.char_length(l ->> i) > 80 or (l ->> i) ~ '[<>]')
$$;
create or replace function public.vrm_accomp_pro_analyses_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_typeof(p) = 'object'
     and (p ->> 'v') = '1' and pg_catalog.jsonb_typeof(p -> 'l') = 'array'
     and (p -> 'at' is null or pg_catalog.jsonb_typeof(p -> 'at') = 'number')
     and not exists (select 1 from pg_catalog.jsonb_object_keys(p) k where k not in ('v', 'l', 'at'))
     and pg_catalog.jsonb_array_length(p -> 'l') <= 600
     and not exists (select 1 from pg_catalog.jsonb_array_elements(p -> 'l') l where not public.vrm_accomp_pro_ligne_ok(l)), false)
$$;

-- Les chiffres d'UNE période (clé « 2026-W48 », « 2026-11 » ou « 2026 ») tirés d'un
-- objet { semaines, mois, annees? } : null si la période n'existe pas dans l'objet
-- (l'appelant décide si c'est « 0 connu » ou « pas su ») ; une année sans clé
-- `annees` = la somme de ses mois.
create or replace function public.vrm_accomp_pro_periode(p jsonb, p_cle text)
returns jsonb language sql immutable set search_path = '' as $$
  select case
    when p is null then null
    when p_cle ~ '^[0-9]{4}-W[0-9]{2}$' then p -> 'semaines' -> p_cle
    when p_cle ~ '^[0-9]{4}-[0-9]{2}$' then p -> 'mois' -> p_cle
    when p_cle ~ '^[0-9]{4}$' and p ? 'annees' then p -> 'annees' -> p_cle
    when p_cle ~ '^[0-9]{4}$' then (select case when pg_catalog.count(*) = 0 then null else pg_catalog.jsonb_build_array(
             pg_catalog.sum((e.v ->> 0)::bigint), pg_catalog.sum((e.v ->> 1)::bigint)) end
           from pg_catalog.jsonb_each(p -> 'mois') e(k, v) where e.k like p_cle || '-%')
  end
$$;

-- Qui un appelant voit au classement d'un groupe : l'équipe voit tout membre accepté
-- qui partage ≥ « chiffres » ; un membre ne voit que ceux qui ont allumé « classement »
-- (et lui-même). Jamais un membre en attente, parti ou retiré.
create or replace function public.vrm_accomp_pro_visible(p_groupe uuid, p_uid uuid, p_membre uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.vrm_accomp_membres m
                  where m.id = p_membre and m.groupe = p_groupe and m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1
                    and (public.vrm_accomp_pro_equipe(p_groupe, p_uid)
                         or (public.vrm_accomp_pro_role_de(p_groupe, p_uid) in ('membre', 'coach')
                             and (m.owner = p_uid or exists (select 1 from public.vrm_accomp_pro_vitrine v where v.membre = m.id and v.classement)))))
$$;

-- ── 5. LIRE : mes groupes (propriétaire ou coach) en COMPTES · mes adhésions ─
create or replace function public.vrm_accomp_pro_lire()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when not public.vrm_acces_pour(auth.uid()) then jsonb_build_object('acces', false)
    else jsonb_build_object('acces', true,
      'equipe', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'nom', g.nom, 'description', g.description, 'code', g.code,
                     'createur', g.createur_nom, 'cree_le', g.cree_le, 'role', public.vrm_accomp_pro_role_de(g.id, auth.uid()),
                     'visibilite', coalesce(p.visibilite, 'invitation'), 'regles', coalesce(p.regles, ''),
                     'plafond', coalesce(p.plafond, 200), 'pro', p.groupe is not null,
                     'membres', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'accepte'),
                     'attente', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'attente'),
                     'partagent', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'accepte' and public.vrm_accomp_niveau(x.partage) >= 1),
                     'coachs', (select pg_catalog.count(*) from public.vrm_accomp_membres x join public.vrm_accomp_pro_roles r on r.membre = x.id
                                 where x.groupe = g.id and x.statut = 'accepte' and r.role = 'coach'))
                     order by g.cree_le, g.id)
                   from public.vrm_accomp_groupes g left join public.vrm_accomp_pro_groupes p on p.groupe = g.id
                  where g.ferme_le is null and public.vrm_accomp_pro_equipe(g.id, auth.uid())), '[]'::jsonb),
      'rejoints', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'groupe', g.id, 'nom', g.nom, 'description', g.description,
                     'createur', g.createur_nom, 'moi', m.nom, 'statut', m.statut, 'partage', m.partage, 'role', public.vrm_accomp_pro_role_membre(m.id),
                     'demande_le', m.demande_le, 'decide_le', m.decide_le, 'ferme', g.ferme_le is not null,
                     'visibilite', coalesce(p.visibilite, 'invitation'), 'regles', coalesce(p.regles, ''),
                     'classement', coalesce(v.classement, false), 'analyses', coalesce(v.analyses, false),
                     'membres', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'accepte'))
                     order by m.demande_le, m.id)
                   from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                   left join public.vrm_accomp_pro_groupes p on p.groupe = g.id
                   left join public.vrm_accomp_pro_vitrine v on v.membre = m.id
                  where m.owner = auth.uid() and m.statut <> 'parti'), '[]'::jsonb),
      'niveau', coalesce((select pg_catalog.max(public.vrm_accomp_niveau(m.partage))
                            from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                           where m.owner = auth.uid() and m.statut in ('attente', 'accepte') and g.ferme_le is null), 0),
      'analyses', exists (select 1 from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                            join public.vrm_accomp_pro_vitrine v on v.membre = m.id
                           where m.owner = auth.uid() and m.statut = 'accepte' and g.ferme_le is null and v.analyses),
      'publie', (select jsonb_build_object('chiffres_le', s.chiffres_le, 'detail_le', s.detail_le, 'perf_le', q.perf_le, 'analyses_le', q.analyses_le)
                   from (select auth.uid() as o) x
                   left join public.vrm_accomp_partages s on s.owner = x.o
                   left join public.vrm_accomp_pro_partages q on q.owner = x.o))
  end
$$;

-- ── 6. CRÉER (le parcours complet) ET RÉGLER UN GROUPE ───────────────────────
create or replace function public.vrm_accomp_pro_regles_ok(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is not null and pg_catalog.char_length(p) <= 2000 and p !~ '[<>]'
$$;
create or replace function public.vrm_accomp_pro_creer(p_nom text, p_description text, p_createur text, p_visibilite text, p_regles text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r jsonb; vis text := coalesce(p_visibilite, 'invitation'); reg text := pg_catalog.btrim(coalesce(p_regles, ''));
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if vis not in ('invitation', 'public') then return jsonb_build_object('ok', false, 'raison', 'visibilite'); end if;
  if not public.vrm_accomp_pro_regles_ok(reg) then return jsonb_build_object('ok', false, 'raison', 'regles'); end if;
  r := public.vrm_accomp_creer(p_nom, p_description, p_createur);
  if (r ->> 'ok') is distinct from 'true' then return r; end if;
  insert into public.vrm_accomp_pro_groupes (groupe, visibilite, regles) values ((r ->> 'id')::uuid, vis, reg)
  on conflict (groupe) do nothing;
  return r || jsonb_build_object('visibilite', vis);
end $$;

create or replace function public.vrm_accomp_pro_reglages(p_groupe uuid, p_nom text, p_description text, p_visibilite text, p_regles text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n text := pg_catalog.btrim(coalesce(p_nom, '')); d text := pg_catalog.btrim(coalesce(p_description, ''));
        vis text := coalesce(p_visibilite, 'invitation'); reg text := pg_catalog.btrim(coalesce(p_regles, ''));
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if public.vrm_accomp_pro_role_de(p_groupe, moi) is distinct from 'proprietaire' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;
  if pg_catalog.char_length(n) not between 2 and 60 or n ~ '[@<>]' then return jsonb_build_object('ok', false, 'raison', 'nom-groupe'); end if;
  if pg_catalog.char_length(d) > 500 or d ~ '[<>]' then return jsonb_build_object('ok', false, 'raison', 'description'); end if;
  if vis not in ('invitation', 'public') then return jsonb_build_object('ok', false, 'raison', 'visibilite'); end if;
  if not public.vrm_accomp_pro_regles_ok(reg) then return jsonb_build_object('ok', false, 'raison', 'regles'); end if;
  update public.vrm_accomp_groupes g set nom = n, description = d where g.id = p_groupe;
  insert into public.vrm_accomp_pro_groupes as p (groupe, visibilite, regles) values (p_groupe, vis, reg)
  on conflict (groupe) do update set visibilite = excluded.visibilite, regles = excluded.regles, maj_le = pg_catalog.now();
  return jsonb_build_object('ok', true);
end $$;

-- ── 7. UN CODE : ce qu'on rejoint (avec les règles et l'entrée), AVANT de demander ──
create or replace function public.vrm_accomp_pro_apercu(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; c text := public.vrm_communaute_code_lu(p_code); p record;
begin
  r := public.vrm_accomp_apercu(p_code);
  if (r ->> 'ok') is distinct from 'true' then return r; end if;
  select x.visibilite, x.regles into p from public.vrm_accomp_pro_groupes x join public.vrm_accomp_groupes g on g.id = x.groupe where g.code = c;
  return r || jsonb_build_object('visibilite', coalesce(p.visibilite, 'invitation'), 'regles', coalesce(p.regles, ''));
end $$;

-- ── 8. DEMANDER À ENTRER : « public » ⇒ accepté tout de suite ; sinon en attente ──
-- (Un groupe sans réglages 051 : la règle de la 025, inchangée.)
create or replace function public.vrm_accomp_pro_demander(p_code text, p_nom text, p_partage text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); c text := public.vrm_communaute_code_lu(p_code); q text := pg_catalog.btrim(coalesce(p_nom, ''));
        pa text := coalesce(p_partage, 'rien'); g record; m record; id_m uuid; st text;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select x.id, x.nom, x.cree_par, p.visibilite, p.plafond into g
    from public.vrm_accomp_groupes x left join public.vrm_accomp_pro_groupes p on p.groupe = x.id
   where x.code = c and x.ferme_le is null;
  if g.id is null or g.visibilite is null then return public.vrm_accomp_demander(p_code, p_nom, p_partage); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if pa not in ('rien', 'chiffres', 'detail') then return jsonb_build_object('ok', false, 'raison', 'partage'); end if;
  if not public.vrm_accomp_nom_ok(q) then return jsonb_build_object('ok', false, 'raison', 'nom'); end if;
  if g.cree_par = moi then return jsonb_build_object('ok', false, 'raison', 'soi'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_accomp'), pg_catalog.hashtext(moi::text));
  select y.id, y.statut into m from public.vrm_accomp_membres y where y.groupe = g.id and y.owner = moi;
  if m.statut in ('attente', 'accepte') then
    return jsonb_build_object('ok', true, 'id', m.id, 'nom', g.nom, 'statut', m.statut, 'deja', true);
  end if;
  if (select pg_catalog.count(*) from public.vrm_accomp_membres x join public.vrm_accomp_groupes z on z.id = x.groupe
       where x.owner = moi and x.statut in ('attente', 'accepte') and z.ferme_le is null) >= 20 then
    return jsonb_build_object('ok', false, 'raison', 'trop-groupes');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_accomp_n'), pg_catalog.hashtext(g.id::text));
  if g.visibilite = 'public' then
    if (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'accepte') >= g.plafond then
      return jsonb_build_object('ok', false, 'raison', 'groupe-plein');
    end if;
    st := 'accepte';
  else
    if (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = g.id and x.statut = 'attente') >= 2000 then
      return jsonb_build_object('ok', false, 'raison', 'trop-demandes');
    end if;
    st := 'attente';
  end if;
  insert into public.vrm_accomp_membres as y (groupe, owner, nom, statut, partage, partage_le, decide_le)
       values (g.id, moi, q, st, pa, pg_catalog.now(), case when st = 'accepte' then pg_catalog.now() end)
  on conflict (groupe, owner) do update set nom = excluded.nom, statut = excluded.statut, partage = excluded.partage,
       demande_le = pg_catalog.now(), decide_le = excluded.decide_le, partage_le = pg_catalog.now()
  returning y.id into id_m;
  perform public.vrm_accomp_elaguer(moi);
  return jsonb_build_object('ok', true, 'id', id_m, 'nom', g.nom, 'statut', st);
end $$;

-- ── 9. L'ÉQUIPE DÉCIDE, RETIRE ; LE PROPRIÉTAIRE NOMME LES COACHS ───────────
create or replace function public.vrm_accomp_pro_decider(p_membre uuid, p_oui boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m record; s text; plaf int;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  select y.id, y.groupe, y.owner, y.statut into m from public.vrm_accomp_membres y where y.id = p_membre;
  if m.id is null or not public.vrm_accomp_pro_equipe(m.groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-equipe'); end if;
  if m.statut <> 'attente' then return jsonb_build_object('ok', false, 'raison', 'etat'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_accomp_n'), pg_catalog.hashtext(m.groupe::text));
  select coalesce((select p.plafond from public.vrm_accomp_pro_groupes p where p.groupe = m.groupe), 200) into plaf;
  if p_oui is true and (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = m.groupe and x.statut = 'accepte') >= plaf then
    return jsonb_build_object('ok', false, 'raison', 'groupe-plein');
  end if;
  s := case when p_oui is true then 'accepte' else 'refuse' end;
  update public.vrm_accomp_membres y set statut = s, decide_le = pg_catalog.now() where y.id = m.id;
  perform public.vrm_accomp_elaguer(m.owner);
  return jsonb_build_object('ok', true, 'statut', s);
end $$;

create or replace function public.vrm_accomp_pro_retirer(p_membre uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m record; r text;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  select y.id, y.groupe, y.owner, y.statut into m from public.vrm_accomp_membres y where y.id = p_membre;
  r := public.vrm_accomp_pro_role_de(m.groupe, moi);
  if m.id is null or coalesce(r, '') not in ('proprietaire', 'coach') then return jsonb_build_object('ok', false, 'raison', 'pas-equipe'); end if;
  if m.owner = moi then return jsonb_build_object('ok', false, 'raison', 'soi'); end if;
  -- Un coach ne retire jamais un autre coach : c'est le propriétaire qui décide.
  if r = 'coach' and public.vrm_accomp_pro_role_membre(m.id) = 'coach' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;
  if m.statut not in ('attente', 'accepte') then return jsonb_build_object('ok', true, 'statut', m.statut); end if;
  update public.vrm_accomp_membres y set statut = 'retire', decide_le = pg_catalog.now() where y.id = m.id;
  perform public.vrm_accomp_elaguer(m.owner);
  return jsonb_build_object('ok', true, 'statut', 'retire');
end $$;

create or replace function public.vrm_accomp_pro_role(p_membre uuid, p_role text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m record;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if coalesce(p_role, '') not in ('coach', 'membre') then return jsonb_build_object('ok', false, 'raison', 'role'); end if;
  select y.id, y.groupe, y.statut into m from public.vrm_accomp_membres y where y.id = p_membre;
  if m.id is null or public.vrm_accomp_pro_role_de(m.groupe, moi) is distinct from 'proprietaire' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;
  if m.statut <> 'accepte' then return jsonb_build_object('ok', false, 'raison', 'etat'); end if;
  if p_role = 'coach' and (select pg_catalog.count(*) from public.vrm_accomp_membres x join public.vrm_accomp_pro_roles r on r.membre = x.id
                            where x.groupe = m.groupe and x.statut = 'accepte' and r.role = 'coach') >= 50 then
    return jsonb_build_object('ok', false, 'raison', 'trop-coachs');
  end if;
  insert into public.vrm_accomp_pro_roles as r (membre, role) values (m.id, case when p_role = 'coach' then 'coach' end)
  on conflict (membre) do update set role = excluded.role, pose_le = pg_catalog.now();
  return jsonb_build_object('ok', true, 'role', p_role);
end $$;

-- ── 10. LES MEMBRES, PAGINÉS (l'équipe seulement) ───────────────────────────
-- filtre : tous · attente · accepte · coachs · partagent · silencieux ; tri : recent · nom · actif.
-- Une page = 100 au plus. `actif_le` = la dernière publication de ses chiffres,
-- SEULEMENT s'il les partage (sinon null : pas su, jamais « inactif »).
create or replace function public.vrm_accomp_pro_membres(p_groupe uuid, p_recherche text, p_filtre text, p_tri text, p_page int, p_taille int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); t int := least(greatest(coalesce(p_taille, 50), 1), 100); pg int := greatest(coalesce(p_page, 0), 0);
        q text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_recherche, ''))); f text := coalesce(p_filtre, 'tous'); tri text := coalesce(p_tri, 'recent');
        total int; lignes jsonb;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  if not public.vrm_accomp_pro_equipe(p_groupe, moi) then return jsonb_build_object('acces', true, 'erreur', 'pas-equipe'); end if;
  if f not in ('tous', 'attente', 'accepte', 'coachs', 'partagent', 'silencieux') then f := 'tous'; end if;
  if tri not in ('recent', 'nom', 'actif') then tri := 'recent'; end if;
  q := pg_catalog.left(q, 40);
  with base as (
    select m.id, m.nom, m.statut, m.partage, m.demande_le, m.decide_le, public.vrm_accomp_pro_role_membre(m.id) as role,
           case when m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1 then s.chiffres_le end as actif_le
      from public.vrm_accomp_membres m left join public.vrm_accomp_partages s on s.owner = m.owner
     where m.groupe = p_groupe and m.statut in ('attente', 'accepte')
       and (q = '' or pg_catalog.strpos(pg_catalog.lower(m.nom), q) > 0)
  ), filtre as (
    select * from base b where case f
      when 'attente' then b.statut = 'attente' when 'accepte' then b.statut = 'accepte'
      when 'coachs' then b.role = 'coach' and b.statut = 'accepte'
      when 'partagent' then b.statut = 'accepte' and public.vrm_accomp_niveau(b.partage) >= 1
      when 'silencieux' then b.statut = 'accepte' and public.vrm_accomp_niveau(b.partage) = 0
      else true end
  )
  select (select pg_catalog.count(*) from filtre),
         coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nom', x.nom, 'statut', x.statut, 'partage', x.partage, 'role', x.role,
                     'demande_le', x.demande_le, 'decide_le', x.decide_le, 'actif_le', x.actif_le) order by x.o)
                     from (select fi.*, pg_catalog.row_number() over (order by
                             case when tri = 'nom' then pg_catalog.lower(fi.nom) end asc,
                             case when tri = 'actif' then fi.actif_le end desc nulls last,
                             (fi.statut = 'attente') desc, coalesce(fi.decide_le, fi.demande_le) desc, fi.id) as o
                             from filtre fi) x
                    where x.o > pg * t and x.o <= (pg + 1) * t), '[]'::jsonb)
    into total, lignes;
  return jsonb_build_object('acces', true, 'total', total, 'page', pg, 'taille', t, 'lignes', lignes,
    'compte', (select jsonb_build_object(
       'accepte', pg_catalog.count(*) filter (where m.statut = 'accepte'),
       'attente', pg_catalog.count(*) filter (where m.statut = 'attente'),
       'partagent', pg_catalog.count(*) filter (where m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1),
       'coachs', pg_catalog.count(*) filter (where m.statut = 'accepte' and public.vrm_accomp_pro_role_membre(m.id) = 'coach'))
       from public.vrm_accomp_membres m where m.groupe = p_groupe));
end $$;

-- ── 11. CE QUE VOIT L'ÉQUIPE D'UN MEMBRE (la vue de la 025 + perf + rôle) ────
-- Le membre lit LA MÊME pour lui-même (`vrm_accomp_pro_ce_que_voit`).
create or replace function public.vrm_accomp_pro_vue_de(p_membre uuid)
returns jsonb language sql stable set search_path = '' as $$
  select public.vrm_accomp_vue(m.id) || jsonb_build_object('role', public.vrm_accomp_pro_role_membre(m.id))
      || case when m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1
              then jsonb_build_object('perf', q.perf, 'perf_le', q.perf_le) else '{}'::jsonb end
    from public.vrm_accomp_membres m left join public.vrm_accomp_pro_partages q on q.owner = m.owner
   where m.id = p_membre
$$;
create or replace function public.vrm_accomp_pro_vue(p_membre uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then return null; end if;
  if not public.vrm_acces_pour(auth.uid()) then return jsonb_build_object('acces', false); end if;
  select m.groupe into g from public.vrm_accomp_membres m where m.id = p_membre and m.statut in ('attente', 'accepte');
  if g is null or not public.vrm_accomp_pro_equipe(g, auth.uid()) then return jsonb_build_object('acces', true, 'erreur', 'pas-equipe'); end if;
  return jsonb_build_object('acces', true, 'vue', public.vrm_accomp_pro_vue_de(p_membre));
end $$;
create or replace function public.vrm_accomp_pro_ce_que_voit(p_adhesion uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then return null; end if;
  if not public.vrm_acces_pour(auth.uid()) then return jsonb_build_object('acces', false); end if;
  if not exists (select 1 from public.vrm_accomp_membres m where m.id = p_adhesion and m.owner = auth.uid() and m.statut <> 'parti') then
    return jsonb_build_object('acces', true, 'erreur', 'adhesion');
  end if;
  return jsonb_build_object('acces', true, 'vue', public.vrm_accomp_pro_vue_de(p_adhesion));
end $$;

-- ── 12. LE MEMBRE CHOISIT CE QU'IL MONTRE AUX AUTRES MEMBRES ────────────────
create or replace function public.vrm_accomp_pro_vitrine(p_adhesion uuid, p_classement boolean, p_analyses boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m record; cl boolean := p_classement is true; an boolean := p_analyses is true;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select y.id, y.statut into m from public.vrm_accomp_membres y join public.vrm_accomp_groupes g on g.id = y.groupe
   where y.id = p_adhesion and y.owner = moi and y.statut in ('attente', 'accepte') and g.ferme_le is null;
  if m.id is null then return jsonb_build_object('ok', false, 'raison', 'adhesion'); end if;
  -- Éteindre marche toujours ; allumer demande l'accès.
  if (cl or an) and not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  insert into public.vrm_accomp_pro_vitrine as v (membre, classement, analyses) values (m.id, cl, an)
  on conflict (membre) do update set classement = excluded.classement, analyses = excluded.analyses, maj_le = pg_catalog.now();
  perform public.vrm_accomp_pro_elaguer(moi);
  return jsonb_build_object('ok', true, 'classement', cl, 'analyses', an);
end $$;

-- ── 13. PUBLIER (l'app du membre, pour lui-même) — rien au-delà de ce qu'il permet ──
create or replace function public.vrm_accomp_pro_publier(p_perf jsonb, p_analyses jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n int; a boolean; pe jsonb; an jsonb;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  n := public.vrm_accomp_pro_elaguer(moi);
  select exists (select 1 from public.vrm_accomp_membres m join public.vrm_accomp_groupes g on g.id = m.groupe
                   join public.vrm_accomp_pro_vitrine v on v.membre = m.id
                  where m.owner = moi and m.statut = 'accepte' and g.ferme_le is null and v.analyses) into a;
  if n < 1 and not a then return jsonb_build_object('ok', false, 'raison', 'rien-a-partager'); end if;
  if n >= 1 and p_perf is not null and not public.vrm_accomp_pro_perf_ok(p_perf) then return jsonb_build_object('ok', false, 'raison', 'forme'); end if;
  if a and p_analyses is not null and not public.vrm_accomp_pro_analyses_ok(p_analyses) then return jsonb_build_object('ok', false, 'raison', 'forme'); end if;
  pe := case when n >= 1 then p_perf end;
  an := case when a then p_analyses end;
  if pg_catalog.octet_length(coalesce(pe::text, '')) + pg_catalog.octet_length(coalesce(an::text, '')) > 262144 then
    return jsonb_build_object('ok', false, 'raison', 'trop-lourd');
  end if;
  insert into public.vrm_accomp_pro_partages as s (owner, perf, analyses, perf_le, analyses_le)
       values (moi, pe, an, case when pe is not null then pg_catalog.now() end, case when an is not null then pg_catalog.now() end)
  on conflict (owner) do update set
       perf = case when n >= 1 then coalesce(excluded.perf, s.perf) end,
       perf_le = case when n >= 1 then coalesce(excluded.perf_le, s.perf_le) end,
       analyses = case when a then coalesce(excluded.analyses, s.analyses) end,
       analyses_le = case when a then coalesce(excluded.analyses_le, s.analyses_le) end;
  return jsonb_build_object('ok', true, 'perf', pe is not null, 'analyses', an is not null);
end $$;

-- ── 14. LE CLASSEMENT D'UNE PÉRIODE ─────────────────────────────────────────
-- Une ligne par membre VISIBLE (règle `vrm_accomp_pro_visible`) : ventes, vendu
-- (centimes), et de perf : ventes au coût connu, leur vendu, leur coût, ventes au
-- délai connu, délai médian. `null` = pas su (rien publié pour cette période, ou la
-- moitié « ventes » pas connue) — JAMAIS 0. `at` = l'instant de publication : l'écran
-- dit « au moins » d'une période publiée avant sa fin. Le classement (rang, ordre) est
-- fait par l'écran, sur la métrique choisie, par une règle pure exécutée par un audit.
create or replace function public.vrm_accomp_pro_classement(p_groupe uuid, p_cle text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); r text;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  r := public.vrm_accomp_pro_role_de(p_groupe, moi);
  if r is null then return jsonb_build_object('acces', true, 'erreur', 'pas-membre'); end if;
  if coalesce(p_cle, '') !~ '^[0-9]{4}(-W[0-9]{2}|-[0-9]{2})?$' then return jsonb_build_object('acces', true, 'erreur', 'periode'); end if;
  return jsonb_build_object('acces', true, 'role', r, 'cle', p_cle,
    'membres', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = p_groupe and x.statut = 'accepte'),
    'partagent', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = p_groupe and x.statut = 'accepte' and public.vrm_accomp_niveau(x.partage) >= 1),
    'lignes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'nom', m.nom, 'moi', m.owner = moi, 'role', public.vrm_accomp_pro_role_membre(m.id),
        'ventes', case when (s.chiffres ->> 'ventes') = 'true' then coalesce((public.vrm_accomp_pro_periode(s.chiffres, p_cle) ->> 0)::bigint, 0) end,
        'ca', case when (s.chiffres ->> 'ventes') = 'true' then coalesce((public.vrm_accomp_pro_periode(s.chiffres, p_cle) ->> 1)::bigint, 0) end,
        'at', (s.chiffres ->> 'at')::numeric,
        'perf', case when q.perf is not null then coalesce(public.vrm_accomp_pro_periode(q.perf, p_cle), '[0,0,0,0,0]'::jsonb) end,
        'perf_at', (q.perf ->> 'at')::numeric) order by m.id)
      from public.vrm_accomp_membres m
      left join public.vrm_accomp_partages s on s.owner = m.owner
      left join public.vrm_accomp_pro_partages q on q.owner = m.owner
      left join public.vrm_accomp_pro_vitrine v on v.membre = m.id
     -- La règle de `vrm_accomp_pro_visible`, écrite ici avec le rôle lu UNE fois (2 000 lignes).
     where m.groupe = p_groupe and m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1
       and (r in ('proprietaire', 'coach') or m.owner = moi or coalesce(v.classement, false))), '[]'::jsonb));
end $$;

-- ── 15. LES COURBES : la série de quelques membres VISIBLES + la médiane du groupe ──
-- `p_pas` = semaine | mois ; `p_cles` = les périodes (12 au plus) ; `p_membres` ≤ 8.
-- La médiane du groupe porte sur TOUS les membres qui partagent leurs chiffres —
-- un agrégat, rendu seulement à partir de 5 membres (sinon null).
create or replace function public.vrm_accomp_pro_courbes(p_groupe uuid, p_cles text[], p_membres uuid[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  if public.vrm_accomp_pro_role_de(p_groupe, moi) is null then return jsonb_build_object('acces', true, 'erreur', 'pas-membre'); end if;
  if coalesce(pg_catalog.array_length(p_cles, 1), 0) not between 1 and 12 or coalesce(pg_catalog.array_length(p_membres, 1), 0) > 8
     or exists (select 1 from pg_catalog.unnest(p_cles) k where k !~ '^[0-9]{4}(-W[0-9]{2}|-[0-9]{2})?$') then
    return jsonb_build_object('acces', true, 'erreur', 'periode');
  end if;
  return jsonb_build_object('acces', true,
    'series', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'nom', m.nom, 'moi', m.owner = moi, 'at', (s.chiffres ->> 'at')::numeric,
        'points', (select jsonb_agg(case when (s.chiffres ->> 'ventes') = 'true'
                     then jsonb_build_array(coalesce((public.vrm_accomp_pro_periode(s.chiffres, k.k) ->> 0)::bigint, 0), coalesce((public.vrm_accomp_pro_periode(s.chiffres, k.k) ->> 1)::bigint, 0))
                     else null end order by k.i) from pg_catalog.unnest(p_cles) with ordinality k(k, i)))
        order by pg_catalog.array_position(p_membres, m.id))
      from public.vrm_accomp_membres m left join public.vrm_accomp_partages s on s.owner = m.owner
     where m.id = any (p_membres) and public.vrm_accomp_pro_visible(p_groupe, moi, m.id)), '[]'::jsonb),
    'mediane', (select jsonb_agg(z.v order by z.i) from (
        select k.i, case when pg_catalog.count(x.n) >= 5 then jsonb_build_array(
                 pg_catalog.percentile_cont(0.5) within group (order by x.n), pg_catalog.percentile_cont(0.5) within group (order by x.c), pg_catalog.count(x.n)) end as v
          from pg_catalog.unnest(p_cles) with ordinality k(k, i)
          left join lateral (select coalesce((public.vrm_accomp_pro_periode(s.chiffres, k.k) ->> 0)::bigint, 0) as n,
                                    coalesce((public.vrm_accomp_pro_periode(s.chiffres, k.k) ->> 1)::bigint, 0) as c
                               from public.vrm_accomp_membres m join public.vrm_accomp_partages s on s.owner = m.owner
                              where m.groupe = p_groupe and m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1
                                and (s.chiffres ->> 'ventes') = 'true') x on true
         group by k.i) z));
end $$;

-- ── 16. LES ANALYSES PAR MARQUE ET PAR MODÈLE (agrégées, ≥ 3 vendeurs) ──────
-- Contributeurs = les membres ACCEPTÉS qui ont allumé « analyses » DANS CE GROUPE.
-- Une ligne (marque ou modèle) n'est rendue qu'à partir de 3 vendeurs différents ;
-- les ventes des autres lignes sont COMPTÉES (`masquees`), jamais montrées. Une vente
-- sans marque (ou sans modèle reconnu) n'est dans aucune ligne (`sans`). Rien d'un
-- membre n'est rendu seul : ni son nom, ni ses prix, ni sa part.
create or replace function public.vrm_accomp_pro_analyses(p_groupe uuid, p_axe text, p_debut int, p_fin int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); ix int; nx int;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  if public.vrm_accomp_pro_role_de(p_groupe, moi) is null then return jsonb_build_object('acces', true, 'erreur', 'pas-membre'); end if;
  if coalesce(p_axe, '') not in ('marque', 'modele') or p_debut is null or p_fin is null or p_fin < p_debut then
    return jsonb_build_object('acces', true, 'erreur', 'periode');
  end if;
  ix := case when p_axe = 'marque' then 1 else 3 end; nx := ix + 1;
  return (with contrib as (
      select m.owner, q.analyses from public.vrm_accomp_membres m
        join public.vrm_accomp_pro_vitrine v on v.membre = m.id and v.analyses
        join public.vrm_accomp_pro_partages q on q.owner = m.owner and q.analyses is not null
       where m.groupe = p_groupe and m.statut = 'accepte'
    ), ventes as (
      select c.owner, (l ->> 0)::int as jour, l ->> ix as cle, l ->> nx as nom, (l ->> 5)::bigint as prix,
             case when pg_catalog.jsonb_typeof(l -> 6) = 'number' then (l ->> 6)::int end as delai
        from contrib c, pg_catalog.jsonb_array_elements(c.analyses -> 'l') l
       where (l ->> 0)::int between p_debut and p_fin
    ), parcle as (
      select v.cle, pg_catalog.mode() within group (order by v.nom) as nom, pg_catalog.count(*) as n, pg_catalog.count(distinct v.owner) as vendeurs,
             pg_catalog.percentile_cont(0.5) within group (order by v.prix) as p50,
             pg_catalog.percentile_cont(0.25) within group (order by v.prix) as p25,
             pg_catalog.percentile_cont(0.75) within group (order by v.prix) as p75,
             pg_catalog.percentile_cont(0.5) within group (order by v.delai) filter (where v.delai is not null) as d50,
             pg_catalog.count(v.delai) as nd
        from ventes v where v.cle <> '' group by v.cle
    )
    select jsonb_build_object('acces', true, 'axe', p_axe,
      'membres', (select pg_catalog.count(*) from public.vrm_accomp_membres x where x.groupe = p_groupe and x.statut = 'accepte'),
      'contributeurs', (select pg_catalog.count(distinct c.owner) from contrib c),
      'ventes', (select pg_catalog.count(*) from ventes),
      'sans', (select pg_catalog.count(*) from ventes v where v.cle = ''),
      'masquees', coalesce((select pg_catalog.sum(p.n) from parcle p where p.vendeurs < 3), 0),
      'lignes', coalesce((select jsonb_agg(jsonb_build_object('cle', p.cle, 'nom', p.nom, 'ventes', p.n, 'vendeurs', p.vendeurs,
                 'prix', pg_catalog.round(p.p50), 'p25', pg_catalog.round(p.p25), 'p75', pg_catalog.round(p.p75),
                 'delai', case when p.nd >= 3 then pg_catalog.round(p.d50) end, 'n_delai', p.nd) order by p.n desc, p.cle)
                from (select * from parcle where vendeurs >= 3 order by n desc, cle limit 50) p), '[]'::jsonb)));
end $$;

-- ── 17. « FERMER MON COMPTE » (clé de service) — appelée AVANT `vrm_accomp_effacer` ──
create or replace function public.vrm_accomp_pro_effacer(p_owner uuid)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare n integer := 0; k integer;
begin
  if p_owner is null then return 0; end if;
  update public.vrm_accomp_pro_partages s set owner = pg_catalog.gen_random_uuid(), perf = null, analyses = null, perf_le = null, analyses_le = null
   where s.owner = p_owner; get diagnostics k = row_count; n := n + k;
  update public.vrm_accomp_pro_vitrine v set classement = false, analyses = false, maj_le = pg_catalog.now()
    from public.vrm_accomp_membres m where m.id = v.membre and m.owner = p_owner and (v.classement or v.analyses);
  get diagnostics k = row_count; n := n + k;
  update public.vrm_accomp_pro_roles r set role = null, pose_le = pg_catalog.now()
    from public.vrm_accomp_membres m where m.id = r.membre and m.owner = p_owner and r.role is not null;
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;

-- ── 18. LES DROITS DES FONCTIONS ─────────────────────────────────────────────
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname like 'vrm\_accomp\_pro\_%' loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated, service_role';
  end loop;
end $$;
-- Les mêmes retraits, écrits un par un (lisibles par le contrôle statique
-- scripts/tests/rls-migrations.test.mjs) : sans effet après la boucle ci-dessus.
revoke execute on function public.vrm_accomp_pro_lire() from public, anon;
revoke execute on function public.vrm_accomp_pro_creer(text, text, text, text, text) from public, anon;
revoke execute on function public.vrm_accomp_pro_reglages(uuid, text, text, text, text) from public, anon;
revoke execute on function public.vrm_accomp_pro_apercu(text) from public, anon;
revoke execute on function public.vrm_accomp_pro_demander(text, text, text) from public, anon;
revoke execute on function public.vrm_accomp_pro_decider(uuid, boolean) from public, anon;
revoke execute on function public.vrm_accomp_pro_retirer(uuid) from public, anon;
revoke execute on function public.vrm_accomp_pro_role(uuid, text) from public, anon;
revoke execute on function public.vrm_accomp_pro_membres(uuid, text, text, text, int, int) from public, anon;
revoke execute on function public.vrm_accomp_pro_vue(uuid) from public, anon;
revoke execute on function public.vrm_accomp_pro_ce_que_voit(uuid) from public, anon;
revoke execute on function public.vrm_accomp_pro_vitrine(uuid, boolean, boolean) from public, anon;
revoke execute on function public.vrm_accomp_pro_publier(jsonb, jsonb) from public, anon;
revoke execute on function public.vrm_accomp_pro_classement(uuid, text) from public, anon;
revoke execute on function public.vrm_accomp_pro_courbes(uuid, text[], uuid[]) from public, anon;
revoke execute on function public.vrm_accomp_pro_analyses(uuid, text, int, int) from public, anon;
revoke execute on function public.vrm_accomp_pro_effacer(uuid) from public, anon, authenticated;
grant execute on function public.vrm_accomp_pro_lire() to authenticated;
grant execute on function public.vrm_accomp_pro_creer(text, text, text, text, text) to authenticated;
grant execute on function public.vrm_accomp_pro_reglages(uuid, text, text, text, text) to authenticated;
grant execute on function public.vrm_accomp_pro_apercu(text) to authenticated;
grant execute on function public.vrm_accomp_pro_demander(text, text, text) to authenticated;
grant execute on function public.vrm_accomp_pro_decider(uuid, boolean) to authenticated;
grant execute on function public.vrm_accomp_pro_retirer(uuid) to authenticated;
grant execute on function public.vrm_accomp_pro_role(uuid, text) to authenticated;
grant execute on function public.vrm_accomp_pro_membres(uuid, text, text, text, int, int) to authenticated;
grant execute on function public.vrm_accomp_pro_vue(uuid) to authenticated;
grant execute on function public.vrm_accomp_pro_ce_que_voit(uuid) to authenticated;
grant execute on function public.vrm_accomp_pro_vitrine(uuid, boolean, boolean) to authenticated;
grant execute on function public.vrm_accomp_pro_publier(jsonb, jsonb) to authenticated;
grant execute on function public.vrm_accomp_pro_classement(uuid, text) to authenticated;
grant execute on function public.vrm_accomp_pro_courbes(uuid, text[], uuid[]) to authenticated;
grant execute on function public.vrm_accomp_pro_analyses(uuid, text, int, int) to authenticated;
grant execute on function public.vrm_accomp_pro_effacer(uuid) to service_role;

commit;
