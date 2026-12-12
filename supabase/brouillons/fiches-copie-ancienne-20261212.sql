-- ════════════════════════════════════════════════════════════════════════════
-- 12 déc. 2026 — Fiches « copie ancienne » d'un second compte VRM (brouillon)
-- ════════════════════════════════════════════════════════════════════════════
-- PAS APPLIQUÉ. À lancer par Julien lui-même, dans l'éditeur SQL de Supabase,
-- après avoir remplacé <OWNER> par l'identifiant du compte concerné (donné hors
-- dépôt : le dépôt est public, aucun identifiant réel ici).
--
-- Mesuré (lecture seule, docs/passation/2026-12-12-donnees-propres.md §A) : un
-- compte VRM sans AUCUNE lecture de dressing porte une copie ancienne
-- (juillet–août, avant la coupure 013) des fiches d'un autre compte : mêmes
-- clés d'annonce. Parmi elles, 34 fiches (13 groupes) portent un N° en double
-- DANS ce compte. Ce sont elles, et seulement elles, que ce script retire.
--
-- Règle (aucun titre, aucune ressemblance) : une fiche du compte <OWNER> dont le
-- N° (`vrm_cle_num`) est porté par au moins deux fiches de CE compte.
--
-- Ce qui n'est PAS touché : le pool `vinted_used_numeros` (un N° n'est jamais
-- redonné), les ventes, les prix d'achat, les autres fiches, les autres comptes.
-- Le déclencheur `vrm_garde_numeros` ne s'applique qu'aux rôles de l'app
-- (authenticated/anon) : l'éditeur SQL passe, c'est voulu ici.
--
-- Idempotent : la sauvegarde ignore ce qu'elle a déjà ; une seconde passe ne
-- trouve plus de N° en double ⇒ ne sauvegarde ni ne retire rien de plus.
-- Annuler : réinsérer les fiches de la sauvegarde (requête en bas, commentée).
-- ⚠️ Si un appareil de ce compte garde encore ces fiches en mémoire locale, il
-- peut les renvoyer à sa prochaine ouverture (fusion des numéros au chargement).
-- ════════════════════════════════════════════════════════════════════════════

begin;

create table if not exists sauvegarde.fiches_copie_20261212 (
  owner    uuid        not null,
  cle      text        not null,
  fiche    jsonb       not null,
  sauve_le timestamptz not null default now(),
  primary key (owner, cle)
);

-- 1. Sauvegarde des fiches visées (avant tout retrait).
with f as (
  select m.owner, e.k as cle, e.v as fiche, public.vrm_cle_num(e.v -> 'numero') as c
    from public.app_data m, jsonb_each(m.data -> 'vinted_annonce_numeros') e(k, v)
   where m.id = 'main' and m.owner = '<OWNER>'::uuid and jsonb_typeof(e.v) = 'object'
), d as (
  select c from f where coalesce(c, '') <> '' group by c having count(*) > 1
)
insert into sauvegarde.fiches_copie_20261212 (owner, cle, fiche)
select f.owner, f.cle, f.fiche from f join d using (c)
on conflict (owner, cle) do nothing;

-- 2. Contrôle : on attend 34 (première passe).
select count(*) as sauvegardees from sauvegarde.fiches_copie_20261212 where owner = '<OWNER>'::uuid;

-- 3. Retrait de ces fiches, et d'elles seules, de la ligne `main` de ce compte.
update public.app_data m
   set data = jsonb_set(m.data, '{vinted_annonce_numeros}',
                        (m.data -> 'vinted_annonce_numeros')
                        - array(select s.cle from sauvegarde.fiches_copie_20261212 s where s.owner = m.owner)),
       updated_at = now()
 where m.id = 'main' and m.owner = '<OWNER>'::uuid
   and (m.data -> 'vinted_annonce_numeros') ?| array(select s.cle from sauvegarde.fiches_copie_20261212 s where s.owner = m.owner);

-- 4. Contrôle : plus aucun N° en double dans ce compte (on attend 0).
select count(*) as numeros_en_double from (
  select c from (
    select public.vrm_cle_num(e.v -> 'numero') c
      from public.app_data m, jsonb_each(m.data -> 'vinted_annonce_numeros') e(k, v)
     where m.id = 'main' and m.owner = '<OWNER>'::uuid and jsonb_typeof(e.v) = 'object') f
   where coalesce(c, '') <> '' group by c having count(*) > 1) z;

commit;

-- Annuler (remettre les fiches sauvegardées) :
-- update public.app_data m
--    set data = jsonb_set(m.data, '{vinted_annonce_numeros}',
--                         coalesce(m.data -> 'vinted_annonce_numeros', '{}'::jsonb)
--                         || (select jsonb_object_agg(s.cle, s.fiche) from sauvegarde.fiches_copie_20261212 s where s.owner = m.owner)),
--        updated_at = now()
--  where m.id = 'main' and m.owner = '<OWNER>'::uuid;
