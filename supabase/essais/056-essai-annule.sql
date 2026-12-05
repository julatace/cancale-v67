-- ════════════════════════════════════════════════════════════════════════════
-- ESSAI ANNULÉ de 056-updated-at-base.sql — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.
-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.
-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 056 — LOT 0-M de l'échelle de la base : `updated_at` posé PAR LA BASE à chaque écriture d'app_data (5 déc. 2026).
-- PAS APPLIQUÉE. Plan : docs/passation/2026-12-05-echelle-base.md §3.8 a (demande R6 + F8).
-- S'applique APRÈS la fusion du correctif F8 (#1754 : l'écriture de `main` garde l'heure RENDUE par la base) — sinon
-- la sonde de `main` relirait toute la ligne après chaque écriture (aucune donnée fausse, mais du trafic).
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI : `updated_at` ment aujourd'hui (loi §4.3) — il garde la date de création quand l'écrivain ne l'estampille
-- pas (l'extension), et l'heure du NAVIGATEUR quand il l'estampille (`withOwner`). Pour relire « seulement ce qui a
-- changé » (sauvegarde incrémentale de R6, veille incrémentale de F8), il faut une heure posée par UNE horloge : la base.
--
-- CE QUE FAIT CE FICHIER :
--   1. un déclencheur AVANT insert/update qui pose `new.updated_at := now()` (l'heure envoyée par le client est
--      IGNORÉE, quelle qu'elle soit) ;
--   2. l'index `(owner, updated_at)` posé sans bloquer les écritures (`concurrently`) ;
--   3. le marqueur `app_data_maj_fiable` (propriétaire NEUTRE, `data = { depuis }`) EN DERNIER : un lecteur ne lit
--      « depuis » que si le marqueur est là, et seulement pour des heures postérieures à `depuis`.
-- Ce qu'il ne fait pas : aucune ligne n'est réécrite (les `updated_at` d'avant restent ce qu'ils sont) ; `harvestTs`
-- lit toujours `capturedAt` d'abord ; aucune politique ne change.
--
-- LIRE SANS RIEN RATER : `now()` est l'heure du DÉBUT de la transaction ; une transaction longue peut être validée après
-- une plus courte qui porte une heure plus récente. Le lecteur relit donc avec un CHEVAUCHEMENT
-- (`updated_at=gte.<plus grande heure vue − 10 s>`) et dédoublonne par (id, updated_at). Prouvé par l'audit (M4).
--
-- APPLIQUER : instruction par instruction (`create index concurrently` interdit dans une transaction). Essai annulé
-- d'abord : supabase/essais/056-essai-annule.sql. Prouvé : node scripts/audit-lot0m-maj-sql.cjs (--prouve).
--
-- ANNULER (le marqueur d'abord : les lecteurs reviennent à la lecture complète avant que l'heure cesse d'être fiable) :
--   delete from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'app_data_maj_fiable';
--   drop trigger if exists vrm_maj_par_la_base on public.app_data;
--   drop function if exists public.vrm_maj_par_la_base();
--   drop index concurrently if exists public.app_data_owner_maj;
-- ════════════════════════════════════════════════════════════════════════════

set local lock_timeout = '3s';

create or replace function public.vrm_maj_par_la_base()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;
revoke all on function public.vrm_maj_par_la_base() from public, anon, authenticated;

drop trigger if exists vrm_maj_par_la_base on public.app_data;
create trigger vrm_maj_par_la_base
  before insert or update on public.app_data
  for each row execute function public.vrm_maj_par_la_base();

create index if not exists app_data_owner_maj on public.app_data (owner, updated_at);

-- Sur la vraie base, app_data.owner n'a AUCUNE clé étrangère (mesuré le 6 nov., historique-compta) ; la base d'essai
-- rejoue la 001 qui en pose une vers auth.users, où le propriétaire neutre n'existe pas. Le marqueur y est alors SAUTÉ
-- (avis) : sans lui, les lecteurs relisent tout (le sûr).
do $marqueur$
begin
  insert into public.app_data (owner, id, data)
  values ('00000000-0000-0000-0000-000000000000'::uuid, 'app_data_maj_fiable', jsonb_build_object('version', 1, 'depuis', now()))
  on conflict (owner, id) do nothing;
exception when foreign_key_violation then
  raise notice 'marqueur non posé (propriétaire neutre absent d''auth.users, base d''essai) : %', sqlerrm;
end
$marqueur$;

-- ── Contrôles (lecture seule) ──
-- Contrôles de l'essai annulé de la 056 (lecture seule, agrégats).
-- 1. Une écriture qui porte une heure inventée par le client : la base garde la sienne (dans l'essai, sur une ligne
--    du propriétaire neutre créée puis annulée avec le reste).
insert into public.app_data (owner, id, data, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'essai_056_horloge', '{}', '2001-01-01');
select (updated_at > now() - interval '1 minute')::text as heure_de_la_base
  from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'essai_056_horloge';
-- 2. L'index sert la lecture « depuis » d'un vendeur.
explain (costs off) select id from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and updated_at >= now() - interval '1 hour';
-- 3. Le marqueur.
select count(*) as marqueur from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'app_data_maj_fiable';
-- 4. Les lignes `harvest_*` sans `capturedAt` (leur heure de secours changera de sens : à regarder si non nul).
select count(*) as harvest_sans_captured_at from public.app_data where id like 'harvest\_%' and coalesce(meta->>'capturedAt', data->>'capturedAt') is null;

rollback;
