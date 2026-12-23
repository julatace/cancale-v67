-- ════════════════════════════════════════════════════════════════════════════
-- 071 (BROUILLON, PROPOSÉE ; numérotée 062 jusqu'au 22 déc.) — ANTI-ABUS DANS LA BASE (18 décembre 2026, lot anti-abus)
-- ════════════════════════════════════════════════════════════════════════════
-- ⛔ NON APPLIQUÉE. Rangée dans supabase/brouillons/ : c'est Julien qui l'applique (SQL Editor de Supabase,
-- tout coller, « Run »), quand il le décide. Pas à pas : docs/passation/2026-12-18-anti-abus.md, « Ce que Julien fait ».
-- Exécutée sur PostgreSQL jetable par scripts/audit-anti-abus-base.cjs (rouge sans elle, rouge sous mutation).
--
-- POURQUOI. Un client connecté (et abonné, ou à l'essai : `abonnement_requis`) écrit DIRECTEMENT dans `app_data`
-- avec la clé publique et son jeton (PostgREST). Rien ne bornait ni la taille d'une ligne, ni leur nombre : un
-- script pouvait remplir le disque de la base (facture Supabase, panne pour TOUS les vendeurs).
--
-- MESURÉ SUR LA VRAIE BASE LE 18 DÉC. (lecture seule) — les seuils sont au moins ×5 au-dessus :
--   • plus grosse ligne : 3,47 Mo (texte JSON, `studio_*`)          → plafond par LIGNE  : 20 Mo   (×5,8)
--   • plus d'id : 84 signes                                          → plafond de l'id    : 512 signes
--   • vendeur le plus chargé : 17 856 lignes                         → plafond par VENDEUR : 100 000 lignes (×5,6)
--   • … et 62 Mo stockés (compressés, pg_column_size)                → plafond par VENDEUR : 500 Mo stockés (×8)
--   (11 vendeurs, 18 749 lignes, table de 110 Mo.)
--
-- CE QUI EST BORNÉ, ET QUI.
--   • SEULES les écritures d'un CLIENT (rôle `authenticated` du jeton) sont refusées au-delà. Le serveur (clé de
--     service : e-mails entrants, crons, extension par le serveur) n'est JAMAIS refusé — il est seulement COMPTÉ.
--   • Un vendeur au-dessus du plafond peut toujours EFFACER et RÉDUIRE (une mise à jour qui ne grossit pas passe).
--   • Le compteur `vrm_quota_base` (une ligne par vendeur) est tenu par un déclencheur, sans jamais relire ses lignes
--     (pg_column_size de la valeur écrite) : aucune somme sur 18 000 lignes à chaque écriture. Il compte les octets à
--     quelques octets près par ligne (l'en-tête d'une petite valeur est plus court sur le disque qu'en mémoire) :
--     une mesure de plafond, pas une comptabilité.
--   • Le refus est une erreur PostgREST HTTP 413 (SQLSTATE `PT413`) avec une phrase en français dans `message`
--     et le geste dans `hint`. L'app la traite comme toute écriture refusée (« pas enregistré », rien perdu en local).
--
-- COMMUNAUTÉ ET ACCOMPAGNEMENT (fonctions appelables par tout client connecté) : relues le 18 déc. — toutes
-- vérifient `auth.uid()` et bornent leurs textes ; les messages (20/h, 5 conversations/jour), les signalements
-- (20/jour), les groupes de la communauté (5 créés, 10 rejoints) et les demandes d'adhésion (100/2 000 en attente)
-- sont déjà freinés. Trois trous, fermés ici par un compteur à fenêtre (`vrm_frein_prendre`) :
--   • `vrm_accomp_creer` / `vrm_accomp_pro_creer` : « 5 groupes OUVERTS » — créer puis fermer en boucle créait des
--     groupes sans fin ⇒ 10 créations par jour ;
--   • `vrm_accomp_publier` / `vrm_accomp_pro_publier` : 256 Ko réécrits à chaque appel, sans limite ⇒ 120 par heure ;
--   • `vrm_accomp_demander` / `vrm_accomp_pro_demander` (une ligne par demande) ⇒ 30 par jour.
--   Le refus est une erreur (PT429) : l'écran de l'accompagnement dit déjà « pas su, réessaie ».
--
-- CE QUI N'EST PAS DANS CETTE MIGRATION, EXPRÈS :
--   • `public.famille` et son `search_path` : NE PAS le fixer (brouillon 061 : le planificateur ne « déplierait »
--     plus la fonction et `famille=like.…` perdrait ses index). Le conseil reste, en connaissance de cause.
--   • Les 37 tables « RLS sans politique » : VOULU — aucun droit pour anon ni authenticated (vérifié le 18 déc. :
--     has_table_privilege = false partout) ; seul le serveur (clé de service) et les fonctions SECURITY DEFINER y
--     touchent. Rien à ajouter.
--
-- ANNULER (tout retirer, rien n'est perdu — les données ne sont pas touchées) : bloc en fin de fichier.
-- ════════════════════════════════════════════════════════════════════════════

begin;

-- ── 1. Le compteur par vendeur ─────────────────────────────────────────────
create table if not exists public.vrm_quota_base (
  owner uuid primary key,
  lignes bigint not null default 0,
  octets bigint not null default 0,
  maj timestamptz not null default now()
);
alter table public.vrm_quota_base enable row level security;   -- aucune politique : invisible au client
revoke all on public.vrm_quota_base from anon, authenticated;

-- Les plafonds (un seul endroit ; changer un chiffre = rejouer cette fonction).
create or replace function public.vrm_quota_plafonds()
returns table (ligne_octets bigint, id_signes int, lignes bigint, octets bigint)
language sql immutable set search_path = '' as $$
  select 20971520::bigint, 512, 100000::bigint, 524288000::bigint
$$;
revoke all on function public.vrm_quota_plafonds() from public, anon, authenticated;

-- Le rôle du JETON de la requête (pas `current_user` : une fonction SECURITY DEFINER le change).
create or replace function public.vrm_role_requete()
returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(pg_catalog.current_setting('request.jwt.claim.role', true), ''),
                  (nullif(pg_catalog.current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'), '')
$$;
revoke all on function public.vrm_role_requete() from public, anon;
grant execute on function public.vrm_role_requete() to authenticated;

-- ── 2. Avant l'écriture : la ligne elle-même (client seulement) ────────────
create or replace function public.vrm_quota_ligne()
returns trigger language plpgsql security definer set search_path = '' as $$
declare p record; n bigint;
begin
  if public.vrm_role_requete() <> 'authenticated' then return new; end if;
  select * into p from public.vrm_quota_plafonds();
  if pg_catalog.char_length(new.id) > p.id_signes then
    raise exception using errcode = 'PT413',
      message = 'VRM : nom d''enregistrement trop long — rien n''a été écrit.',
      hint = 'Recharge VRM. Si ça revient, écris-nous depuis Réglages → Aide.';
  end if;
  n := pg_catalog.octet_length(new.data::text);
  if n > p.ligne_octets then
    raise exception using errcode = 'PT413',
      message = 'VRM : cet enregistrement est trop gros (plus de 20 Mo) — rien n''a été écrit.',
      hint = 'Recharge VRM. Si ça revient, écris-nous depuis Réglages → Aide : tes données déjà enregistrées ne bougent pas.';
  end if;
  return new;
end $$;
revoke all on function public.vrm_quota_ligne() from public, anon, authenticated;

drop trigger if exists vrm_quota_ligne on public.app_data;
create trigger vrm_quota_ligne before insert or update on public.app_data
  for each row execute function public.vrm_quota_ligne();

-- ── 3. Après l'écriture : le compteur, puis le plafond du vendeur ──────────
create or replace function public.vrm_quota_compter()
returns trigger language plpgsql security definer set search_path = '' as $$
declare p record; q record; d_lignes bigint := 0; d_octets bigint := 0; o uuid;
begin
  if tg_op = 'DELETE' then
    update public.vrm_quota_base set lignes = greatest(lignes - 1, 0), octets = greatest(octets - coalesce(pg_catalog.pg_column_size(old.data), 0), 0), maj = pg_catalog.now()
     where owner = old.owner;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.owner is distinct from new.owner then
    update public.vrm_quota_base set lignes = greatest(lignes - 1, 0), octets = greatest(octets - coalesce(pg_catalog.pg_column_size(old.data), 0), 0), maj = pg_catalog.now()
     where owner = old.owner;
    d_lignes := 1; d_octets := coalesce(pg_catalog.pg_column_size(new.data), 0);
  elsif tg_op = 'UPDATE' then
    d_octets := coalesce(pg_catalog.pg_column_size(new.data), 0) - coalesce(pg_catalog.pg_column_size(old.data), 0);
  else
    d_lignes := 1; d_octets := coalesce(pg_catalog.pg_column_size(new.data), 0);
  end if;
  o := new.owner;
  insert into public.vrm_quota_base as b (owner, lignes, octets) values (o, greatest(d_lignes, 0), greatest(d_octets, 0))
  on conflict (owner) do update set lignes = greatest(b.lignes + d_lignes, 0), octets = greatest(b.octets + d_octets, 0), maj = pg_catalog.now()
  returning b.lignes, b.octets into q;
  -- Le plafond ne refuse que ce qui GRANDIT, et seulement pour un client.
  if public.vrm_role_requete() = 'authenticated' and (d_lignes > 0 or d_octets > 0) then
    select * into p from public.vrm_quota_plafonds();
    if q.lignes > p.lignes or q.octets > p.octets then
      raise exception using errcode = 'PT413',
        message = 'VRM : ton espace de données est plein — rien n''a été écrit.',
        hint = 'Rien n''est perdu. Écris-nous depuis Réglages → Aide : on regarde avec toi ce qui prend la place.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.vrm_quota_compter() from public, anon, authenticated;

drop trigger if exists vrm_quota_compter on public.app_data;
create trigger vrm_quota_compter after insert or update or delete on public.app_data
  for each row execute function public.vrm_quota_compter();

-- L'état de départ (une fois ; sous le verrou de la table pour ne rien rater entre la somme et le déclencheur).
lock table public.app_data in share row exclusive mode;
insert into public.vrm_quota_base (owner, lignes, octets)
  select owner, pg_catalog.count(*), coalesce(pg_catalog.sum(pg_catalog.pg_column_size(data)), 0) from public.app_data group by owner
on conflict (owner) do update set lignes = excluded.lignes, octets = excluded.octets, maj = pg_catalog.now();

-- ── 4. Le frein à fenêtre des fonctions de l'accompagnement ────────────────
create table if not exists public.vrm_frein (
  owner uuid not null,
  cle text not null,
  fenetre bigint not null,          -- numéro de la fenêtre (epoch / durée)
  n int not null default 0,
  primary key (owner, cle)
);
alter table public.vrm_frein enable row level security;
revoke all on public.vrm_frein from anon, authenticated;

-- Compte UN geste de (auth.uid(), cle) ; au-delà de `maxi` dans la fenêtre ⇒ erreur PT429. Sans jeton client (le
-- serveur), rien n'est compté.
create or replace function public.vrm_frein_prendre(p_cle text, p_maxi int, p_fenetre_s int)
returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); f bigint; n int;
begin
  if moi is null or public.vrm_role_requete() <> 'authenticated' then return; end if;
  f := pg_catalog.floor(extract(epoch from pg_catalog.clock_timestamp()) / p_fenetre_s)::bigint;
  insert into public.vrm_frein as x (owner, cle, fenetre, n) values (moi, p_cle, f, 1)
  on conflict (owner, cle) do update set n = case when x.fenetre = f then x.n + 1 else 1 end, fenetre = f
  returning x.n into n;
  if n > p_maxi then
    raise exception using errcode = 'PT429',
      message = 'VRM : trop de demandes d''un coup — réessaie un peu plus tard.',
      hint = p_cle;
  end if;
end $$;
revoke all on function public.vrm_frein_prendre(text, int, int) from public, anon, authenticated;

create or replace function public.vrm_frein_accomp()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'vrm_accomp_groupes' then perform public.vrm_frein_prendre('accomp-creer', 10, 86400);
  elsif tg_table_name = 'vrm_accomp_membres' then perform public.vrm_frein_prendre('accomp-demander', 30, 86400);
  else perform public.vrm_frein_prendre('accomp-publier', 120, 3600);
  end if;
  return new;
end $$;
revoke all on function public.vrm_frein_accomp() from public, anon, authenticated;

drop trigger if exists vrm_frein_creer on public.vrm_accomp_groupes;
create trigger vrm_frein_creer before insert on public.vrm_accomp_groupes for each row execute function public.vrm_frein_accomp();
drop trigger if exists vrm_frein_demander on public.vrm_accomp_membres;
create trigger vrm_frein_demander before insert on public.vrm_accomp_membres for each row execute function public.vrm_frein_accomp();
-- Publier = une ligne par vendeur (clé `owner`) réécrite : on compte les MISES À JOUR (un `insert … on conflict do
-- update` déclenche « avant insertion » PUIS « avant mise à jour » : compter les deux compterait double).
drop trigger if exists vrm_frein_publier on public.vrm_accomp_partages;
create trigger vrm_frein_publier before update on public.vrm_accomp_partages for each row execute function public.vrm_frein_accomp();
drop trigger if exists vrm_frein_publier on public.vrm_accomp_pro_partages;
create trigger vrm_frein_publier before update on public.vrm_accomp_pro_partages for each row execute function public.vrm_frein_accomp();

commit;

-- ════════════════════════════════════════════════════════════════════════════
-- VÉRIFIER (après « Run ») — doit rendre une ligne par vendeur, les nombres proches de la mesure ci-dessus :
--   select owner, lignes, pg_size_pretty(octets) from public.vrm_quota_base order by octets desc;
--
-- ANNULER (ne touche à aucune donnée) :
--   begin;
--   drop trigger if exists vrm_quota_ligne on public.app_data;
--   drop trigger if exists vrm_quota_compter on public.app_data;
--   drop trigger if exists vrm_frein_creer on public.vrm_accomp_groupes;
--   drop trigger if exists vrm_frein_demander on public.vrm_accomp_membres;
--   drop trigger if exists vrm_frein_publier on public.vrm_accomp_partages;
--   drop trigger if exists vrm_frein_publier on public.vrm_accomp_pro_partages;
--   drop function if exists public.vrm_frein_accomp(), public.vrm_frein_prendre(text, int, int),
--     public.vrm_quota_compter(), public.vrm_quota_ligne(), public.vrm_role_requete(), public.vrm_quota_plafonds();
--   drop table if exists public.vrm_frein, public.vrm_quota_base;
--   commit;
-- ════════════════════════════════════════════════════════════════════════════
