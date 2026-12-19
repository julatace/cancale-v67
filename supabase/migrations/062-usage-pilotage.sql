-- ═══════════════════════════════════════════════════════════════════════════
-- 062 — LA MESURE D'USAGE DU PILOTAGE (18 déc. 2026, lot « pilotage-admin ») — PROPOSÉE, à appliquer par Julien
-- ═══════════════════════════════════════════════════════════════════════════
-- Julien veut voir comment VRM est utilisée (heures, temps passé, écrans, boutons jamais touchés,
-- parcours, versions de l'extension) pour l'améliorer sans poser de questions. Réglages → Pilotage
-- (propriétaire seul) lit ces lignes par `/api/compte?mode=pilotage&quoi=usage` ; les appareils les
-- remplissent par `/api/compte?mode=usage` (api/_lib/usage-pilotage.js).
--
-- CE QUI EST RANGÉ : une ligne par PSEUDONYME et par JOUR. Le pseudonyme est une empreinte à clé
-- secrète (HMAC-SHA256) calculée par le serveur : ni identifiant de compte, ni e-mail, ni IP. `d` ne
-- porte que des compteurs sous des clés fermées (src/usage/regle.js) : minutes actives par heure,
-- sessions, écrans, boutons, étapes de parcours, erreurs, type d'appareil, langue, version d'extension.
-- Aucun contenu (titre, prix, message, pseudo Vinted, n° d'annonce).
--
-- QUI : la CLÉ DE SERVICE seule. RLS activée SANS aucune politique ⇒ aucun navigateur (anon,
-- authenticated) ne lit ni n'écrit ; les deux fonctions ne sont exécutables que par service_role.
-- CONSERVATION : 13 mois (`vrm_usage_purger`, appelée à chaque lecture du Pilotage, et chaque nuit par
-- pg_cron s'il est installé). « Supprimer mon compte » efface aussi ses lignes (api/compte.js).
--
-- Appliquer : Supabase → SQL Editor → coller ce fichier → Run. Sans elle, le Pilotage dit « — (migration
-- 062 pas appliquée) » et les appareils reçoivent 503 (rien n'est rangé ailleurs).
-- Annuler :
--   select cron.unschedule('vrm-usage-purge');   -- si pg_cron
--   drop function if exists public.vrm_usage_ajouter(text, date, jsonb);
--   drop function if exists public.vrm_usage_purger(int);
--   drop function if exists public.vrm_usage_somme(jsonb, jsonb);
--   drop table if exists public.vrm_usage_jour;
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.vrm_usage_jour (
  pseudo text not null check (pseudo ~ '^[0-9a-f]{32}$'),
  jour date not null,
  d jsonb not null default '{}'::jsonb check (jsonb_typeof(d) = 'object'),
  maj timestamptz not null default now(),
  primary key (pseudo, jour)
);
create index if not exists vrm_usage_jour_jour on public.vrm_usage_jour (jour);

alter table public.vrm_usage_jour enable row level security;
revoke all on table public.vrm_usage_jour from public;
revoke all on table public.vrm_usage_jour from anon;
revoke all on table public.vrm_usage_jour from authenticated;
grant select, insert, update, delete on table public.vrm_usage_jour to service_role;

-- L'ADDITION de deux jeux de compteurs : un nombre s'ajoute, un objet s'additionne clé par clé (un niveau),
-- un texte (appareil, langue, version) remplace l'ancien. Rien d'autre n'est gardé.
create or replace function public.vrm_usage_somme(a jsonb, b jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  k text; v jsonb; k2 text; v2 jsonb; sous jsonb;
  out jsonb := case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end;
begin
  if jsonb_typeof(b) <> 'object' then return out; end if;
  for k, v in select * from jsonb_each(b) loop
    if jsonb_typeof(v) = 'number' then
      out := jsonb_set(out, array[k], to_jsonb(coalesce(case when jsonb_typeof(out -> k) = 'number' then (out ->> k)::numeric end, 0) + (v #>> '{}')::numeric), true);
    elsif jsonb_typeof(v) = 'object' then
      sous := case when jsonb_typeof(out -> k) = 'object' then out -> k else '{}'::jsonb end;
      for k2, v2 in select * from jsonb_each(v) loop
        if jsonb_typeof(v2) = 'number' then
          sous := jsonb_set(sous, array[k2], to_jsonb(coalesce(case when jsonb_typeof(sous -> k2) = 'number' then (sous ->> k2)::numeric end, 0) + (v2 #>> '{}')::numeric), true);
        end if;
      end loop;
      out := jsonb_set(out, array[k], sous, true);
    elsif jsonb_typeof(v) = 'string' then
      out := jsonb_set(out, array[k], v, true);
    end if;
  end loop;
  return out;
end;
$$;

-- AJOUTER un lot (déjà filtré par le serveur) à la ligne du jour, en une écriture atomique. Une ligne qui
-- dépasserait 16 Ko n'est plus grossie (le lot est ignoré, rien d'autre ne change).
create or replace function public.vrm_usage_ajouter(p_pseudo text, p_jour date, p_lot jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_pseudo !~ '^[0-9a-f]{32}$' or p_jour is null or p_jour < current_date - 2 or p_jour > current_date + 1 or jsonb_typeof(p_lot) <> 'object' or pg_column_size(p_lot) > 8000 then
    raise exception 'lot refusé';
  end if;
  insert into public.vrm_usage_jour as u (pseudo, jour, d, maj)
  values (p_pseudo, p_jour, public.vrm_usage_somme('{}'::jsonb, p_lot), now())
  on conflict (pseudo, jour) do update
    set d = public.vrm_usage_somme(u.d, excluded.d), maj = now()
    where pg_column_size(u.d) < 16000;
end;
$$;

-- PURGER ce qui a plus de 13 mois (395 jours par défaut, jamais moins de 30).
create or replace function public.vrm_usage_purger(p_jours int default 395)
returns bigint
language sql
security definer
set search_path = public
as $$
  with x as (delete from public.vrm_usage_jour where jour < current_date - greatest(30, coalesce(p_jours, 395)) returning 1)
  select count(*)::bigint from x;
$$;

revoke all on function public.vrm_usage_somme(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.vrm_usage_ajouter(text, date, jsonb) from public, anon, authenticated;
revoke all on function public.vrm_usage_purger(int) from public, anon, authenticated;
grant execute on function public.vrm_usage_somme(jsonb, jsonb) to service_role;
grant execute on function public.vrm_usage_ajouter(text, date, jsonb) to service_role;
grant execute on function public.vrm_usage_purger(int) to service_role;

-- La purge de la nuit (si pg_cron est installé ; sinon la lecture du Pilotage la fait).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('vrm-usage-purge', '17 3 * * *', 'select public.vrm_usage_purger(395)');
  end if;
end;
$$;
