-- ════════════════════════════════════════════════════════════════════════════
-- 070 — LES PANNES DE L'EXTENSION CHEZ LES CLIENTS, ANONYMES (23 décembre 2026, idée 5 de « Lance les 8 idées »)
--       PAS ENCORE APPLIQUÉE (geste de Julien). Récit : docs/passation/2026-12-23-ext-pilotage.md.
-- ════════════════════════════════════════════════════════════════════════════
-- EN CLAIR : l'extension signale qu'une de ses fonctions a raté (fonction, version, type de panne, champ manquant, nombre).
-- Rien d'autre : aucun nom, aucun article, aucun identifiant Vinted, aucun e-mail, aucune adresse IP. Le vendeur n'est
-- qu'une EMPREINTE à clé secrète (HMAC, calculée par le serveur), pour compter combien de vendeurs sont touchés.
-- L'Administration (propriétaire seul) les lit groupées sur 7 jours par `/api/compte?mode=pilotage&quoi=extension` ;
-- l'extension les envoie par `POST /api/compte?mode=rapport-extension&quoi=panne` (api/_lib/pilotage-extension.js).
--
-- QUI : la CLÉ DE SERVICE seule (le serveur, après avoir vérifié la session, et le propriétaire pour la lecture). RLS
-- activée SANS aucune politique ⇒ aucun navigateur (anon, authenticated) ne lit ni n'écrit ; la fonction n'est
-- exécutable que par service_role. PLAFOND : 30 lignes par vendeur et par heure (tenu ici ET par le serveur), un nombre
-- par ligne plafonné à 1 000. CONSERVATION : 30 jours (purgé à chaque envoi).
--
-- Sans elle : l'extension reçoit 503 `migration-070` (rien n'est rangé ailleurs) et l'Administration dit
-- « — (migration 070 pas appliquée) ». Rien ne casse.
--
-- Appliquer : Supabase → SQL Editor → coller ce fichier → Run. Aucun DROP ni DELETE de données existantes. Rejouable.
-- Annuler :
--   drop function if exists public.vrm_ext_pannes_ajouter(text, jsonb);
--   drop table if exists public.vrm_ext_pannes;
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.vrm_ext_pannes (
  heure timestamptz not null,
  vendeur text not null check (vendeur ~ '^[0-9a-f]{32}$'),
  fonction text not null check (fonction ~ '^[a-z][a-z0-9_-]{1,31}$'),
  version text not null check (version ~ '^[0-9]{1,4}\.[0-9]{1,5}\.[0-9]{1,6}$'),
  type text not null check (type in ('champ-manquant', 'forme-changee', 'statut-http', 'refus', 'delai', 'exception', 'selecteur-absent', 'autre')),
  champ text not null default '' check (champ ~ '^([A-Za-z_][A-Za-z0-9_.\[\]-]{0,59})?$' and champ !~ '[0-9]{4}'),
  n integer not null default 1 check (n between 1 and 1000),
  primary key (heure, vendeur, fonction, version, type, champ)
);
create index if not exists vrm_ext_pannes_version on public.vrm_ext_pannes (version, heure);

alter table public.vrm_ext_pannes enable row level security;
revoke all on table public.vrm_ext_pannes from public;
revoke all on table public.vrm_ext_pannes from anon;
revoke all on table public.vrm_ext_pannes from authenticated;
grant select, insert, update, delete on table public.vrm_ext_pannes to service_role;

-- Ranger un lot (déjà normalisé par le serveur) : 30 lignes par vendeur et par heure au plus ; rend le nombre de lignes
-- prises. Une ligne mal formée fait échouer TOUT le lot (les contraintes de la table) : rien n'est rangé à moitié.
create or replace function public.vrm_ext_pannes_ajouter(p_vendeur text, p_lignes jsonb)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  h timestamptz := date_trunc('hour', now());
  deja integer;
  pris integer := 0;
  x jsonb;
begin
  if p_vendeur is null or p_vendeur !~ '^[0-9a-f]{32}$' or jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) > 20 then
    raise exception 'forme';
  end if;
  select count(*) into deja from public.vrm_ext_pannes where vendeur = p_vendeur and heure = h;
  for x in select value from jsonb_array_elements(p_lignes) loop
    exit when deja + pris >= 30;
    insert into public.vrm_ext_pannes (heure, vendeur, fonction, version, type, champ, n)
    values (h, p_vendeur, x->>'fonction', x->>'version', x->>'type', coalesce(x->>'champ', ''), least(greatest(coalesce((x->>'n')::integer, 1), 1), 100))
    on conflict (heure, vendeur, fonction, version, type, champ)
    do update set n = least(public.vrm_ext_pannes.n + excluded.n, 1000);
    pris := pris + 1;
  end loop;
  delete from public.vrm_ext_pannes where heure < now() - interval '30 days';
  return pris;
end;
$$;
revoke all on function public.vrm_ext_pannes_ajouter(text, jsonb) from public;
revoke all on function public.vrm_ext_pannes_ajouter(text, jsonb) from anon;
revoke all on function public.vrm_ext_pannes_ajouter(text, jsonb) from authenticated;
grant execute on function public.vrm_ext_pannes_ajouter(text, jsonb) to service_role;

-- Vérification (doit rendre : rls = true, aucune politique, aucun droit pour anon/authenticated).
select c.relname, c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.tablename = c.relname) as politiques,
       (select count(*) from information_schema.role_table_grants g where g.table_name = c.relname and g.grantee in ('anon', 'authenticated')) as droits_clients
from pg_class c where c.relname = 'vrm_ext_pannes';
