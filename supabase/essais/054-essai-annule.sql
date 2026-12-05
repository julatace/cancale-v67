-- ════════════════════════════════════════════════════════════════════════════
-- ESSAI ANNULÉ de 054-famille-index.sql — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.
-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.
-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 054 — LOT 0 de l'échelle de la base : la FAMILLE d'une ligne, indexée (5 déc. 2026).
-- PAS APPLIQUÉE. Plan : docs/passation/2026-12-05-echelle-base.md §3.12 (lot 0).
-- Prérequis : la 004 (colonne meta). La 048 se colle AVANT (elle est rejouable sans effet si déjà posée).
-- ════════════════════════════════════════════════════════════════════════════
-- POURQUOI : les passages planifiés (colis toutes les 15 min) font 13 requêtes GLOBALES sur `app_data` filtrées par
-- `id like 'harvest_%_txn_%'`, `'email_track_%'`… L'index `id text_pattern_ops` ne sert que le DÉBUT de l'id : pour
-- `harvest_%_txn_%` il parcourt toutes les lignes `harvest_` de tous les vendeurs. Le coût grandit avec le nombre de
-- vendeurs, à chaque passage.
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) :
--   1. `public.vrm_famille(id)` : la famille d'un identifiant (`harvest_123_txn_456` → `harvest_txn`,
--      `email_bord_789` → `email_bord`, `email_track_colissimo_X1` → `email_track`, `main` → `main`). Fonction PURE
--      (immuable) : elle ne lit rien d'autre que l'id.
--   2. `public.famille(app_data)` : le même calcul exposé comme « colonne calculée » de PostgREST — une route peut
--      filtrer `famille=eq.harvest_txn` sans qu'aucune colonne ne soit ajoutée à la table (AUCUNE réécriture).
--   3. Trois index posés SANS bloquer les écritures (`concurrently`) : `(famille, owner)` pour « toutes les lignes
--      d'une famille », `(famille, meta->>'id')` pour « ces transactions par leur n° » et `(famille, meta->>'status')`
--      pour « les suivis à tel état » (les deux balayages chauds de `api/ship-reminders.js`).
--
-- CE QU'IL NE FAIT PAS : il ne modifie, ne déplace, ne retire AUCUNE ligne ; aucune colonne n'est ajoutée ; aucune
-- politique ne change ; l'app, l'extension et le serveur lisent exactement comme avant (les routes passeront à
-- `famille=eq.` ensuite, R6, une par une, avec un contrôle d'égalité).
--
-- ⚠️ `vrm_famille` est dans des INDEX : ne JAMAIS changer sa règle par `create or replace` sans `reindex` des trois
--    index juste après (sinon l'index rendrait d'anciennes familles). Une règle nouvelle = une fonction nouvelle.
--
-- APPLIQUER (outil SQL de Supabase) : les `create index concurrently` ne peuvent pas être dans une transaction : les
-- envoyer UNE instruction à la fois (ou ce fichier tel quel dans l'éditeur SQL, qui les exécute séparément). Essai
-- annulé d'abord : supabase/essais/054-essai-annule.sql (même SQL sans `concurrently`, dans BEGIN … ROLLBACK).
-- Prouvé sur PostgreSQL jetable : node scripts/audit-lot0-famille-sql.cjs (--prouve : rouge avant + mutations).
--
-- ANNULER (rien d'autre n'a été touché) :
--   drop index concurrently if exists public.app_data_famille_owner;
--   drop index concurrently if exists public.app_data_famille_meta_id;
--   drop index concurrently if exists public.app_data_famille_meta_status;
--   drop function if exists public.famille(public.app_data);
--   drop function if exists public.vrm_famille(text);
-- ════════════════════════════════════════════════════════════════════════════

set local lock_timeout = '3s';

create or replace function public.vrm_famille(p_id text)
returns text
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  t text[];
  r text[] := '{}';
  i int := 1;
begin
  if p_id is null or p_id = '' then return null; end if;
  t := string_to_array(p_id, '_');
  -- `harvest_{uid}_…` : le n° de compte n'est pas la famille.
  if t[1] = 'harvest' and coalesce(t[2], '') ~ '^[0-9]+$' then r := array['harvest']; i := 3; end if;
  -- Les mots en minuscules du début, au plus 3 ; on s'arrête au premier morceau qui porte un chiffre, une
  -- majuscule ou qui est long (un n°, une empreinte, un uuid).
  while i <= coalesce(array_length(t, 1), 0) and coalesce(array_length(r, 1), 0) < 3 loop
    exit when t[i] !~ '^[a-z]+$' or length(t[i]) >= 16;
    r := r || t[i];
    i := i + 1;
  end loop;
  -- `email_track_{transporteur}_{n°}` : une seule famille, quel que soit le transporteur.
  if r[1] = 'email' and r[2] = 'track' then return 'email_track'; end if;
  if coalesce(array_length(r, 1), 0) = 0 then return ''; end if;
  return array_to_string(r, '_');
end
$$;

-- La « colonne calculée » de PostgREST : `app_data?famille=eq.harvest_txn`. SQL simple (le planificateur la remplace
-- par `vrm_famille(id)`, l'expression des index ci-dessous).
create or replace function public.famille(public.app_data)
returns text
language sql
immutable
parallel safe
as $$ select public.vrm_famille($1.id) $$;

revoke all on function public.vrm_famille(text) from public;
revoke all on function public.famille(public.app_data) from public;
grant execute on function public.vrm_famille(text) to authenticated, service_role;
grant execute on function public.famille(public.app_data) to authenticated, service_role;

create index if not exists app_data_famille_owner
  on public.app_data (public.vrm_famille(id) text_pattern_ops, owner);

create index if not exists app_data_famille_meta_id
  on public.app_data (public.vrm_famille(id), (meta->>'id'));

create index if not exists app_data_famille_meta_status
  on public.app_data (public.vrm_famille(id), (meta->>'status'));

-- ── Contrôles (lecture seule) ──
-- Contrôles de l'essai annulé de la 054 (lecture seule, agrégats seulement — aucun contenu de ligne).
-- 1. Les familles et leur nombre de lignes (la règle sur les vrais identifiants).
select public.vrm_famille(id) as famille, count(*) as lignes
  from public.app_data group by 1 order by 2 desc limit 40;
-- 2. Aucune ligne sans famille (une famille vide = un identifiant que la règle ne sait pas lire : à regarder).
select count(*) as sans_famille from public.app_data where coalesce(public.vrm_famille(id), '') = '';
-- 3. L'index est bien choisi par le planificateur pour le balayage des transactions.
explain (costs off) select id from public.app_data a where public.famille(a) = 'harvest_txn';
-- 4. Même ensemble de lignes par l'ancien filtre et par la famille (doit rendre 0 et 0).
select count(*) as seulement_ancien from (
  select owner, id from public.app_data where id like 'harvest\_%\_txn\_%'
  except select owner, id from public.app_data a where public.famille(a) = 'harvest_txn') x;
select count(*) as seulement_famille from (
  select owner, id from public.app_data a where public.famille(a) = 'harvest_txn'
  except select owner, id from public.app_data where id like 'harvest\_%\_txn\_%') x;

rollback;
