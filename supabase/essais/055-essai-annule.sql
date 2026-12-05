-- ════════════════════════════════════════════════════════════════════════════
-- ESSAI ANNULÉ de 055-email-adresses.sql — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.
-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.
-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 055 — LOT 0-E de l'échelle de la base : `email_adresses`, le registre des adresses tenu PAR LA BASE (5 déc. 2026).
-- PAS APPLIQUÉE. Contrat R6 validé avec corrections : docs/passation/2026-12-05-echelle-base.md §3.11.
-- S'applique APRÈS la fusion de la route R6 (#1753) qui lit cette table derrière le marqueur.
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI : pour un e-mail qui n'arrive pas sur l'adresse unique, `api/email-inbound.js` relit TOUTES les preuves
-- d'adresse et TOUT le registre `vrm_email_owners` de TOUS les vendeurs (`lirePreuvesProuvees`, `lireRegistreEmails`) :
-- un coût qui grandit avec le nombre de vendeurs, à chaque e-mail. Ici : une table rangée par adresse, une lecture
-- indexée par e-mail.
--
-- LES RÈGLES (§5 du dossier, « Les emails ») TENUES ICI :
--   · C'est l'adresse de RÉCEPTION et la LIGNE du registre (sa COLONNE `owner`) qui décident — jamais un champ du JSON
--     écrit par le navigateur. Une adresse du registre de B donne la ligne (adresse, B), rien d'autre.
--   · `prouvee` reproduit EXACTEMENT la garde du serveur (`retenue` → `etatAdresse`, api/_lib/preuve-adresse.js) : une
--     preuve sous le propriétaire NEUTRE, dont l'id est `vrm_email_preuve_` + sha256(owner|adresse normalisée)[0:40],
--     dont `data.owner` = owner, `data.adresse` normalisée = l'adresse, `data.etat` = 'prouvee'. Une ligne
--     `vrm_email_preuve_…` écrite chez un VENDEUR (la RLS le lui permet) ne compte JAMAIS.
--   · La base RANGE, elle ne tranche pas : deux vendeurs sur la même adresse = deux lignes ; la route garde ses règles
--     (installation `VRM_OWNER_UID`, conflit ⇒ quarantaine au propriétaire neutre).
--   · La normalisation est celle de `normAdresse` (api/_lib/proprietaire-email.js) : trim JavaScript (espaces Unicode
--     compris), minuscules Unicode (collation ICU « und », comme `toLowerCase`), « Nom <x> » ⇒ x, `mailto:` retiré, trim.
--     Banc d'équivalence JS ↔ SQL : scripts/audit-lot0e-email-adresses-sql.cjs.
--   · Une erreur dans un déclencheur ne fait JAMAIS échouer l'écriture du registre ou d'une preuve : elle EFFACE le
--     marqueur `email_adresses_pret`, et la route revient d'elle-même à l'ancienne lecture (jamais une table périmée lue).
--
-- DROITS : RLS activée SANS AUCUNE politique ; ni `anon` ni `authenticated` ne lisent ni n'écrivent ; seule la clé de
-- service (`api/`) lit. Les fonctions sont fermées à `anon` / `authenticated`.
--
-- ORDRE : table → fonctions → déclencheurs (actifs AVANT le remplissage : une écriture concurrente n'est jamais perdue)
-- → remplissage (`on conflict do update`, rejouable) → marqueur (EN DERNIER).
-- Essai annulé : supabase/essais/055-essai-annule.sql. Point de restauration (033) avant d'appliquer.
--
-- ANNULER (dans CET ordre — le marqueur d'abord, pour que la route quitte la table avant qu'elle cesse d'être tenue) :
--   delete from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'email_adresses_pret';
--   drop trigger if exists vrm_email_adresses_registre_i on public.app_data;  (et _u, _d)
--   drop trigger if exists vrm_email_adresses_preuve_i on public.app_data;    (et _u, _d)
--   drop function if exists public.vrm_email_adresses_registre_maj(), public.vrm_email_adresses_preuve_maj(),
--     public.vrm_email_adresse_prouvee(text, uuid), public.vrm_email_adresses_recalculer(uuid), public.vrm_norm_adresse(text);
--   drop table if exists public.email_adresses;
-- ════════════════════════════════════════════════════════════════════════════

set local lock_timeout = '3s';

-- 1. La normalisation de `normAdresse`.
--    JS `trim()` retire : \t \n \v \f \r espace, U+00A0, U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F,
--    U+3000, U+FEFF. JS `.` ne traverse ni \n, ni \r, ni U+2028, ni U+2029 : la même classe ici.
create or replace function public.vrm_norm_adresse(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(
    regexp_replace(
      regexp_replace(
        lower(btrim(coalesce(p, ''), E'\t\n\u000B\f\r \u00A0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF') collate "und-x-icu"),
        E'^[^\n\r\u2028\u2029]*<([^>]+)>[^\n\r\u2028\u2029]*$', E'\\1'),
      '^mailto:', ''),
    E'\t\n\u000B\f\r \u00A0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF')
$$;

-- 2. La table.
create table if not exists public.email_adresses (
  adresse text not null,
  owner uuid not null,
  prouvee boolean not null default false,
  maj timestamptz not null default now(),
  primary key (adresse, owner)
);
create index if not exists email_adresses_owner on public.email_adresses (owner);
alter table public.email_adresses enable row level security;
revoke all on table public.email_adresses from public, anon, authenticated;
grant select on table public.email_adresses to service_role;

-- 3. « Cette adresse est-elle prouvée pour ce vendeur ? » — la garde du serveur, mot pour mot.
create or replace function public.vrm_email_adresse_prouvee(p_adresse text, p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_data p
     where p.owner = '00000000-0000-0000-0000-000000000000'::uuid
       and p.id = 'vrm_email_preuve_' || left(encode(sha256(convert_to(p_owner::text || '|' || p_adresse, 'UTF8')), 'hex'), 40)
       and p.data->>'etat' = 'prouvee'
       and btrim(coalesce(p.data->>'owner', '')) = p_owner::text
       and public.vrm_norm_adresse(p.data->>'adresse') = p_adresse)
$$;

-- 4. Recalculer les adresses d'UN vendeur depuis SA ligne de registre (owner = la colonne, jamais le JSON).
create or replace function public.vrm_email_adresses_recalculer(p_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb;
  ad jsonb;
begin
  select data into d from public.app_data where owner = p_owner and id = 'vrm_email_owners';
  ad := case when jsonb_typeof(d->'adresses') = 'object' then d->'adresses'
             when jsonb_typeof(d) = 'object' then d else '{}'::jsonb end;
  delete from public.email_adresses e
   where e.owner = p_owner
     and not exists (select 1 from jsonb_object_keys(ad) k where public.vrm_norm_adresse(k) = e.adresse);
  insert into public.email_adresses (adresse, owner, prouvee, maj)
  select distinct a, p_owner, public.vrm_email_adresse_prouvee(a, p_owner), now()
    from (select public.vrm_norm_adresse(k) a from jsonb_object_keys(ad) k) x
   where a <> '' and position('@' in a) > 0
  on conflict (adresse, owner) do update set prouvee = excluded.prouvee, maj = excluded.maj
   where public.email_adresses.prouvee is distinct from excluded.prouvee;
end
$$;

-- 5. Les déclencheurs. Une erreur ⇒ le marqueur est effacé (la route reprend l'ancienne lecture), l'écriture passe.
create or replace function public.vrm_email_adresses_registre_maj()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') and old.id = 'vrm_email_owners' then perform public.vrm_email_adresses_recalculer(old.owner); end if;
    if tg_op in ('INSERT', 'UPDATE') and new.id = 'vrm_email_owners' then perform public.vrm_email_adresses_recalculer(new.owner); end if;
  exception when others then
    delete from public.app_data where owner = '00000000-0000-0000-0000-000000000000'::uuid and id = 'email_adresses_pret';
    raise warning 'email_adresses : recopie du registre ratée (%), marqueur retiré', sqlerrm;
  end;
  return null;
end
$$;

create or replace function public.vrm_email_adresses_preuve_maj()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  paires jsonb := '[]'::jsonb;
  x jsonb;
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') and old.owner = '00000000-0000-0000-0000-000000000000'::uuid and old.id ~ '^vrm_email_preuve_[0-9a-f]{40}$' then
      paires := paires || jsonb_build_array(jsonb_build_object('a', public.vrm_norm_adresse(old.data->>'adresse'), 'o', btrim(coalesce(old.data->>'owner', ''))));
    end if;
    if tg_op in ('INSERT', 'UPDATE') and new.owner = '00000000-0000-0000-0000-000000000000'::uuid and new.id ~ '^vrm_email_preuve_[0-9a-f]{40}$' then
      paires := paires || jsonb_build_array(jsonb_build_object('a', public.vrm_norm_adresse(new.data->>'adresse'), 'o', btrim(coalesce(new.data->>'owner', ''))));
    end if;
    for x in select * from jsonb_array_elements(paires) loop
      if x->>'o' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        update public.email_adresses
           set prouvee = public.vrm_email_adresse_prouvee(adresse, owner), maj = now()
         where adresse = x->>'a' and owner = (x->>'o')::uuid;
      end if;
    end loop;
  exception when others then
    delete from public.app_data where owner = '00000000-0000-0000-0000-000000000000'::uuid and id = 'email_adresses_pret';
    raise warning 'email_adresses : recopie d''une preuve ratée (%), marqueur retiré', sqlerrm;
  end;
  return null;
end
$$;

revoke all on function public.vrm_norm_adresse(text) from public, anon, authenticated;
revoke all on function public.vrm_email_adresse_prouvee(text, uuid) from public, anon, authenticated;
revoke all on function public.vrm_email_adresses_recalculer(uuid) from public, anon, authenticated;
revoke all on function public.vrm_email_adresses_registre_maj() from public, anon, authenticated;
revoke all on function public.vrm_email_adresses_preuve_maj() from public, anon, authenticated;
grant execute on function public.vrm_norm_adresse(text) to service_role;

-- `_` est un joker de LIKE : la condition des preuves est une expression régulière exacte (et `=` pour le registre).
-- (Une condition WHEN ne peut citer OLD que pour UPDATE/DELETE et NEW que pour INSERT/UPDATE : trois déclencheurs.)
drop trigger if exists vrm_email_adresses_registre_i on public.app_data;
drop trigger if exists vrm_email_adresses_registre_u on public.app_data;
drop trigger if exists vrm_email_adresses_registre_d on public.app_data;
create trigger vrm_email_adresses_registre_i after insert on public.app_data for each row
  when (new.id = 'vrm_email_owners') execute function public.vrm_email_adresses_registre_maj();
create trigger vrm_email_adresses_registre_u after update on public.app_data for each row
  when (new.id = 'vrm_email_owners' or old.id = 'vrm_email_owners') execute function public.vrm_email_adresses_registre_maj();
create trigger vrm_email_adresses_registre_d after delete on public.app_data for each row
  when (old.id = 'vrm_email_owners') execute function public.vrm_email_adresses_registre_maj();
drop trigger if exists vrm_email_adresses_preuve_i on public.app_data;
drop trigger if exists vrm_email_adresses_preuve_u on public.app_data;
drop trigger if exists vrm_email_adresses_preuve_d on public.app_data;
create trigger vrm_email_adresses_preuve_i after insert on public.app_data for each row
  when (new.id ~ '^vrm_email_preuve_[0-9a-f]{40}$') execute function public.vrm_email_adresses_preuve_maj();
create trigger vrm_email_adresses_preuve_u after update on public.app_data for each row
  when (new.id ~ '^vrm_email_preuve_[0-9a-f]{40}$' or old.id ~ '^vrm_email_preuve_[0-9a-f]{40}$') execute function public.vrm_email_adresses_preuve_maj();
create trigger vrm_email_adresses_preuve_d after delete on public.app_data for each row
  when (old.id ~ '^vrm_email_preuve_[0-9a-f]{40}$') execute function public.vrm_email_adresses_preuve_maj();

-- 6. Le remplissage (rejouable) : chaque vendeur qui a une ligne de registre.
select public.vrm_email_adresses_recalculer(owner) from public.app_data where id = 'vrm_email_owners';

-- 7. Le marqueur, EN DERNIER : la route ne lit la table que s'il est là, à cette version.
-- Sur la vraie base, app_data.owner n'a AUCUNE clé étrangère (mesuré le 6 nov., historique-compta) ; la base d'essai
-- rejoue la 001 qui en pose une vers auth.users, où le propriétaire neutre n'existe pas. Le marqueur y est alors SAUTÉ
-- (avis) : sans lui, la route garde l'ancien chemin (le sûr).
do $marqueur$
begin
  insert into public.app_data (owner, id, data)
  values ('00000000-0000-0000-0000-000000000000'::uuid, 'email_adresses_pret', jsonb_build_object('version', 1, 'depuis', now()))
  on conflict (owner, id) do update set data = excluded.data;
exception when foreign_key_violation then
  raise notice 'marqueur non posé (propriétaire neutre absent d''auth.users, base d''essai) : %', sqlerrm;
end
$marqueur$;

-- ── Contrôles (lecture seule) ──
-- Contrôles de l'essai annulé de la 055 (lecture seule, agrégats — aucune adresse affichée).
-- 1. La collation ICU existe (sans elle, `lower` ne mettrait pas « É » en minuscule comme le serveur).
select count(*) as collation_icu from pg_collation where collname = 'und-x-icu';
-- 2. Ce que la table contient après le remplissage.
select count(*) as lignes, count(distinct owner) as vendeurs, count(*) filter (where prouvee) as prouvees from public.email_adresses;
-- 3. Les adresses réclamées par plusieurs vendeurs (la route les mettra en quarantaine) : leur nombre seulement.
select count(*) as adresses_a_plusieurs from (select adresse from public.email_adresses group by adresse having count(*) > 1) x;
-- 4. Chaque vendeur qui a un registre a été recalculé : nombre de vendeurs du registre sans aucune ligne (adresses toutes
--    invalides, ou registre vide) — à regarder s'il n'est pas petit.
select count(*) as registres_sans_ligne from public.app_data r
 where r.id = 'vrm_email_owners' and not exists (select 1 from public.email_adresses e where e.owner = r.owner);
-- 5. Le marqueur est posé.
select count(*) as marqueur from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'email_adresses_pret';

rollback;
