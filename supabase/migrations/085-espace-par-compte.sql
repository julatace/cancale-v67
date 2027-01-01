-- ════════════════════════════════════════════════════════════════════════════
-- 085 — UN PLAFOND D'ESPACE PAR COMPTE SUR app_data (29 déc., revue sécurité v18 — API4)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️ PROPOSÉE, PAS APPLIQUÉE. Geste de Julien : Supabase → SQL Editor → coller ce fichier entier → Run, à une heure
--    calme (le remplissage du compteur relit une fois la taille de chaque ligne : quelques secondes sur ~130 Mo).
--
-- EN CLAIR. Aujourd'hui, un compte qui vient de s'inscrire peut écrire (`abonnement_obligatoire` = '0') jusqu'à
-- 3 000 lignes de 16 Mo PAR HEURE (068/074) : rien ne borne le NOMBRE de ses lignes ni leur volume total. Quelques
-- comptes gratuits rempliraient le disque de la base en quelques minutes, et toute la production tomberait.
-- Cette migration :
--   1. tient un COMPTEUR par propriétaire (`vrm_espace_compte` : lignes, octets), mis à jour par un déclencheur
--      AFTER (un ajout, une modification, une suppression : une seule ligne de compteur touchée) — jamais un `sum`
--      sur toutes ses lignes à chaque écriture ;
--   2. dans le déclencheur des plafonds (`vrm_plafonds_app_data`, recopié de la 074 tel quel, rien d'autre ne change),
--      refuse une écriture de NAVIGATEUR qui ferait dépasser 20 000 lignes ou 512 Mo à ce compte
--      (`vrm_plafond_espace`). Le propriétaire de l'installation, le serveur (clé de service) et le propriétaire
--      neutre (e-mails, index) restent libres, comme pour les autres plafonds.
-- Mesuré le 28 déc. : base 274 Mo, app_data 126 Mo pour 11 comptes — aucun compte réel n'approche ces nombres.
-- Ni DROP, ni DELETE ; rejouable (le compteur est recalculé à chaque passage).
-- Prouvé sur un Postgres jetable : node scripts/audit-085-espace-compte.cjs (--avant : sans la 085 ⇒ ROUGE ;
-- --prouve : un plafond retiré ⇒ ROUGE).
--
-- ANNULER : drop trigger vrm_espace_compter on public.app_data; puis recoller 074-plafonds-role-appelant.sql.
-- ════════════════════════════════════════════════════════════════════════════

set lock_timeout = '3s';

begin;

create table if not exists public.vrm_espace_compte (
  owner uuid primary key,
  lignes bigint not null default 0,
  octets bigint not null default 0,
  maj timestamptz not null default now()
);
alter table public.vrm_espace_compte enable row level security;   -- aucune politique : aucun client ne la lit ni ne l'écrit
revoke all on public.vrm_espace_compte from public, anon, authenticated;

-- Le remplissage (une fois ; rejoué, il recalcule). Le propriétaire neutre n'est pas compté (aucun plafond pour lui).
insert into public.vrm_espace_compte as e (owner, lignes, octets, maj)
  select a.owner, count(*), coalesce(sum(pg_catalog.pg_column_size(a.data)), 0), now()
  from public.app_data a
  where a.owner is not null and a.owner <> '00000000-0000-0000-0000-000000000000'::uuid
  group by a.owner
on conflict (owner) do update set lignes = excluded.lignes, octets = excluded.octets, maj = now();

create or replace function public.vrm_espace_compter()
returns trigger language plpgsql security definer set search_path = '' as $$
declare neutre constant uuid := '00000000-0000-0000-0000-000000000000';
begin
  if tg_op in ('UPDATE', 'DELETE') and old.owner is not null and old.owner <> neutre then
    update public.vrm_espace_compte set lignes = greatest(0, lignes - 1), octets = greatest(0, octets - pg_catalog.pg_column_size(old.data)), maj = now()
      where owner = old.owner;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.owner is not null and new.owner <> neutre then
    insert into public.vrm_espace_compte as e (owner, lignes, octets, maj) values (new.owner, 1, pg_catalog.pg_column_size(new.data), now())
      on conflict (owner) do update set lignes = e.lignes + 1, octets = e.octets + excluded.octets, maj = now();
  end if;
  return null;
end $$;
revoke all on function public.vrm_espace_compter() from public, anon, authenticated;

drop trigger if exists vrm_espace_compter on public.app_data;
create trigger vrm_espace_compter after insert or update of data, owner or delete on public.app_data
  for each row execute function public.vrm_espace_compter();

-- La 074, recopiée telle quelle, avec le plafond d'espace AVANT le débit (un refus ne consomme rien).
create or replace function public.vrm_plafonds_app_data()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); v int; l bigint; o bigint; avant bigint := 0;
begin
  -- Le rôle de l'APPELANT (PostgREST pose `set local role authenticated`) : dans une fonction SECURITY DEFINER,
  -- `current_user` vaut le propriétaire de la fonction, jamais `authenticated`.
  if coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated' or u is null then return new; end if;   -- serveur, migrations : libres
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  if not public.vrm_acces_pour(u) then return new; end if;                                  -- la RLS refusera de toute façon
  -- UN décompte par écriture réelle : un upsert en conflit (insert … on conflict do update) passe par BEFORE INSERT
  -- PUIS BEFORE UPDATE ; la ligne existe déjà ⇒ la branche INSERT laisse passer, la branche UPDATE juge (taille, débit).
  if tg_op = 'INSERT' and exists (select 1 from public.app_data a where a.owner = new.owner and a.id = new.id) then return new; end if;
  if pg_catalog.octet_length(new.data::text) > 16 * 1024 * 1024 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_taille',
      detail = 'Cette ligne dépasse 16 Mo : elle n''a pas été enregistrée, celle d''avant reste.',
      hint = 'Rien n''est perdu : l''extension la garde et la relira chez Vinted. Écris au support si ça revient.';
  end if;
  -- (085) L'espace de CE compte : 20 000 lignes, 512 Mo au plus (le compteur, une ligne lue).
  select e.lignes, e.octets into l, o from public.vrm_espace_compte e where e.owner = new.owner;
  if tg_op = 'UPDATE' then avant := pg_catalog.pg_column_size(old.data); end if;
  if (tg_op = 'INSERT' and coalesce(l, 0) >= 20000)
     or coalesce(o, 0) - avant + pg_catalog.pg_column_size(new.data) > 512::bigint * 1024 * 1024 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_espace',
      detail = 'Ce compte a atteint son espace (20 000 lignes ou 512 Mo) : cette écriture n''a pas été enregistrée.',
      hint = 'Rien n''est effacé. Écris au support : nous regardons avec toi.';
  end if;
  v := public.vrm_ecritures_prendre(u, 1, 3000);
  if v < 0 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_ecritures',
      detail = 'Plus de 3 000 enregistrements dans l''heure : celui-ci attend.',
      hint = 'Rien n''est perdu : l''extension renverra dans un moment.';
  end if;
  return new;
end $$;
revoke all on function public.vrm_plafonds_app_data() from public, anon, authenticated;

commit;
