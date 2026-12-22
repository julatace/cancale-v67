-- ═══════════════════════════════════════════════════════════════════════════
-- 068 — LES GRATUITS LÉGERS ET LES PLAFONDS PAR PLAN (22 décembre 2026)
--       ÉCRITE, PAS APPLIQUÉE (geste de Julien : Supabase → SQL Editor → coller ce fichier → Run).
--       Récit : docs/passation/2026-12-22-gratuits-legers.md. La règle : api/_lib/gratuits-legers.js (mêmes nombres,
--       recopiés ici et vérifiés par scripts/audit-gratuits-legers.cjs).
-- ═══════════════════════════════════════════════════════════════════════════
-- EN CLAIR :
--   1. `activite_gratuits` : la DERNIÈRE UTILISATION d'un compte Gratuit ou Extension (ouverture de l'app ou du panneau)
--      et la FENÊTRE de lecture du Gratuit (10 min). `vrm_ouverture_noter` la range (route `lecture-ponctuelle`) et rend
--      ses NUMÉROS DE RANGEMENT gardés à part s'il revient après un effacement.
--   2. `vrm_ecritures_heure` + `vrm_ecritures_prendre` : le compteur d'écritures PAR HEURE (toutes instances) : la route
--      `lignes-geste` (Gratuit 120/h, Extension 600/h) et le déclencheur ci-dessous (payants 3 000/h).
--   3. `vrm_plafonds_app_data` : un DÉCLENCHEUR sur `app_data` pour les écritures d'un navigateur (rôle `authenticated`)
--      d'un compte qui a l'accès (les autres sont déjà refusés par la RLS) : une ligne de plus de 16 Mo ou plus de
--      3 000 écritures dans l'heure ⇒ REFUS DIT (`vrm_plafond_taille`, `vrm_plafond_ecritures`, code P0001, avec le geste
--      dans `hint`). Rien n'est tronqué : la ligne d'avant reste, l'extension garde la sienne. Le propriétaire de
--      l'installation et le serveur (clé de service) n'ont aucun plafond.
--   4. L'EFFACEMENT DES GRATUITS INACTIFS — ÉTEINT : réglage `effacement_gratuits` = '0' à la pose ('simulation' : le
--      cron compte seulement ; '1' : réel, geste de Julien). `vrm_effacer_gratuit` relit LUI-MÊME le réglage et la règle
--      « jamais payé » (aucune ligne `abonnements`, aucun essai, aucune place de lancement, ni propriétaire, ni membre ou
--      vendeur d'une équipe) : un appel en mode éteint ou simulation, ou pour un compte qui a payé un jour, n'efface RIEN.
--      Avant d'effacer : ses numéros de rangement copiés dans `numeros_gardes` (jamais réattribués, CLAUDE.md §5).
--   5. (22 déc., nouvelle grille 10 / 20 / 25 €) Le plan `illimite` (25 €) accepté dans `abonnements` et dans l'essai sans
--      carte (même contrainte que la 067 de la branche ia-en-ligne : rejouer les deux ne change rien).
-- RLS activée SANS politique sur chaque table neuve ⇒ aucun navigateur n'y lit ni n'écrit ; les fonctions sont
-- exécutables par `service_role` seul (sauf le déclencheur, appelé par la base).
-- Additif : aucune donnée existante n'est touchée à la pose. Rejouable.
-- ANNULER :
--   drop trigger if exists vrm_plafonds_app_data on public.app_data;
--   drop function if exists public.vrm_plafonds_app_data();
--   drop function if exists public.vrm_effacer_gratuit(uuid);
--   drop function if exists public.vrm_ouverture_noter(uuid, int, int);
--   drop function if exists public.vrm_ecritures_prendre(uuid, int, int);
--   drop table if exists public.activite_gratuits, public.vrm_ecritures_heure, public.numeros_gardes;
--   delete from public.vrm_reglages where cle = 'effacement_gratuits';   -- (DELETE : confirmation humaine)
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. La dernière utilisation et la fenêtre de lecture ─────────────────────
create table if not exists public.activite_gratuits (
  owner              uuid primary key,
  derniere_ouverture timestamptz not null default now(),
  fenetre_jusqua     timestamptz,
  prevenu_le         timestamptz,          -- l'e-mail « tes données seront effacées » (14 jours avant)
  ouvertures         int not null default 0 check (ouvertures >= 0)
);
alter table public.activite_gratuits enable row level security;
revoke all on table public.activite_gratuits from public, anon, authenticated;
grant select, insert, update on table public.activite_gratuits to service_role;

-- Les numéros de rangement d'un compte effacé (écrits sur des cartons réels : jamais réattribués).
create table if not exists public.numeros_gardes (
  owner    uuid primary key,
  numeros  jsonb not null,
  garde_le timestamptz not null default now()
);
alter table public.numeros_gardes enable row level security;
revoke all on table public.numeros_gardes from public, anon, authenticated;
grant select, insert, update on table public.numeros_gardes to service_role;

-- Range une ouverture. `p_fenetre_s` : la fenêtre (600 au Gratuit, 0 sinon) ; `p_espacement_s` : une fenêtre neuve au plus
-- toutes les 300 s. Rend la fin de la fenêtre (ou NULL). Rend aussi, s'il revient, ses numéros gardés à part (fusionnés
-- dans `main` sans jamais retirer un numéro : le pool ne rétrécit jamais).
create or replace function public.vrm_ouverture_noter(p_owner uuid, p_fenetre_s int, p_espacement_s int default 300)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare f timestamptz; g jsonb; m jsonb; pool jsonb;
begin
  if p_owner is null then return null; end if;
  insert into public.activite_gratuits as a (owner, derniere_ouverture, fenetre_jusqua, ouvertures)
    values (p_owner, now(), case when coalesce(p_fenetre_s, 0) > 0 then now() + make_interval(secs => least(p_fenetre_s, 3600)) end, 1)
  on conflict (owner) do update set
    derniere_ouverture = now(),
    ouvertures = a.ouvertures + 1,
    fenetre_jusqua = case
      when coalesce(p_fenetre_s, 0) <= 0 then a.fenetre_jusqua
      when a.fenetre_jusqua is not null and a.fenetre_jusqua > now() - make_interval(secs => greatest(coalesce(p_espacement_s, 300), 0)) + make_interval(secs => least(p_fenetre_s, 3600)) then a.fenetre_jusqua
      else now() + make_interval(secs => least(p_fenetre_s, 3600)) end
  returning fenetre_jusqua into f;
  -- Ses numéros gardés à part : rendus (union, rien retiré).
  select n.numeros into g from public.numeros_gardes n where n.owner = p_owner;
  if g is not null then
    select a.data into m from public.app_data a where a.owner = p_owner and a.id = 'main' for update;
    pool := (select coalesce(pg_catalog.jsonb_agg(distinct e), '[]'::jsonb) from (
      select e from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(m->'vinted_used_numeros') = 'array' then m->'vinted_used_numeros' else '[]'::jsonb end) e
      union select e from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(g->'vinted_used_numeros') = 'array' then g->'vinted_used_numeros' else '[]'::jsonb end) e) z);
    if m is null then
      insert into public.app_data (owner, id, data) values (p_owner, 'main', (g - 'vinted_used_numeros') || pg_catalog.jsonb_build_object('vinted_used_numeros', pool, 'rev', 1));
    else
      update public.app_data a set data = a.data
          || pg_catalog.jsonb_build_object('vinted_used_numeros', pool)
          || case when a.data ? 'vinted_annonce_numeros' then '{}'::jsonb else coalesce(pg_catalog.jsonb_build_object('vinted_annonce_numeros', g->'vinted_annonce_numeros'), '{}'::jsonb) end,
        updated_at = now()
       where a.owner = p_owner and a.id = 'main';
    end if;
  end if;
  return f;
end $$;
revoke all on function public.vrm_ouverture_noter(uuid, int, int) from public, anon, authenticated;
grant execute on function public.vrm_ouverture_noter(uuid, int, int) to service_role;

-- ── 2. Le compteur d'écritures par heure ────────────────────────────────────
-- UNLOGGED : un compteur perdu à un redémarrage de la base repart à zéro (au pire une heure sans plafond) — jamais une
-- écriture de vendeur perdue. Les heures passées sont purgées au passage.
create unlogged table if not exists public.vrm_ecritures_heure (
  owner uuid not null,
  heure timestamptz not null,
  n     int not null default 0,
  primary key (owner, heure)
);
alter table public.vrm_ecritures_heure enable row level security;
revoke all on table public.vrm_ecritures_heure from public, anon, authenticated;
grant select, insert, update, delete on table public.vrm_ecritures_heure to service_role;

-- Décompte `p_n` écritures dans l'heure en cours si le total reste sous `p_plafond` ; rend le nouveau total, ou -1 (rien
-- décompté). Heure glissante approchée par l'heure civile en cours + la précédente au prorata.
create or replace function public.vrm_ecritures_prendre(p_owner uuid, p_n int, p_plafond int)
returns int language plpgsql security definer set search_path = '' as $$
declare h timestamptz := pg_catalog.date_trunc('hour', now()); cur int; prev int; total numeric;
begin
  if p_owner is null or coalesce(p_n, 0) < 1 or coalesce(p_plafond, 0) < 1 then return -1; end if;
  select coalesce(sum(case when e.heure = h then e.n end), 0), coalesce(sum(case when e.heure = h - interval '1 hour' then e.n end), 0)
    into cur, prev from public.vrm_ecritures_heure e where e.owner = p_owner and e.heure >= h - interval '1 hour';
  total := cur + prev * (1 - extract(epoch from (now() - h)) / 3600.0) + p_n;
  if total > p_plafond then return -1; end if;
  insert into public.vrm_ecritures_heure as e (owner, heure, n) values (p_owner, h, p_n)
    on conflict (owner, heure) do update set n = e.n + p_n
  returning n into cur;
  if random() < 0.01 then delete from public.vrm_ecritures_heure where heure < h - interval '2 hours'; end if;
  return cur;
end $$;
revoke all on function public.vrm_ecritures_prendre(uuid, int, int) from public, anon, authenticated;
grant execute on function public.vrm_ecritures_prendre(uuid, int, int) to service_role;

-- ── 3. Les plafonds des écritures directes (payants) ────────────────────────
-- Mêmes nombres que `PLAFONDS_PLAN.payant` (api/_lib/gratuits-legers.js) : 16 Mo par ligne, 3 000 écritures par heure.
create or replace function public.vrm_plafonds_app_data()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); v int;
begin
  if current_user <> 'authenticated' or u is null then return new; end if;                 -- serveur, migrations : libres
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  if not public.vrm_acces_pour(u) then return new; end if;                                  -- la RLS refusera de toute façon
  if pg_catalog.octet_length(new.data::text) > 16 * 1024 * 1024 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_taille',
      detail = 'Cette ligne dépasse 16 Mo : elle n''a pas été enregistrée, celle d''avant reste.',
      hint = 'Rien n''est perdu : l''extension la garde et la relira chez Vinted. Écris au support si ça revient.';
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
drop trigger if exists vrm_plafonds_app_data on public.app_data;
create trigger vrm_plafonds_app_data before insert or update on public.app_data
  for each row execute function public.vrm_plafonds_app_data();

-- ── 4. L'effacement des Gratuits inactifs — ÉTEINT ──────────────────────────
insert into public.vrm_reglages (cle, valeur) values ('effacement_gratuits', '0') on conflict (cle) do nothing;

-- Efface les DONNÉES (app_data, vinted_accounts) d'un compte Gratuit jamais payé, après avoir gardé ses numéros. Le compte
-- de connexion reste (il peut revenir). Rend { efface: bool, raison, lignes, comptes }.
create or replace function public.vrm_effacer_gratuit(p_owner uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare m jsonb; n1 int := 0; n2 int := 0; d timestamptz;
begin
  if p_owner is null then return json_build_object('efface', false, 'raison', 'demande'); end if;
  if coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'effacement_gratuits'), '0') <> '1' then
    return json_build_object('efface', false, 'raison', 'eteint');
  end if;
  if p_owner::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '')
     or exists (select 1 from public.abonnements a where a.owner = p_owner)
     or (to_regclass('public.essais_sans_carte') is not null and exists (select 1 from public.essais_sans_carte e where e.owner = p_owner))
     or (to_regclass('public.offre_lancement') is not null and exists (select 1 from public.offre_lancement o where o.owner = p_owner))
     or (to_regclass('public.vrm_equipe') is not null and exists (select 1 from public.vrm_equipe q where q.vendeur = p_owner or q.membre = p_owner)) then
    return json_build_object('efface', false, 'raison', 'a-paye-ou-garde');
  end if;
  -- Inactif depuis 90 jours ET prévenu il y a 14 jours au moins, après sa dernière utilisation : relu ICI.
  select a.derniere_ouverture into d from public.activite_gratuits a where a.owner = p_owner and a.prevenu_le is not null
     and a.prevenu_le > a.derniere_ouverture and a.prevenu_le <= now() - interval '14 days' and a.derniere_ouverture <= now() - interval '90 days';
  if d is null then return json_build_object('efface', false, 'raison', 'pas-du'); end if;
  select a.data into m from public.app_data a where a.owner = p_owner and a.id = 'main';
  if m is not null and (m ? 'vinted_used_numeros' or m ? 'vinted_annonce_numeros') then
    insert into public.numeros_gardes as g (owner, numeros) values (p_owner, pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
        'vinted_used_numeros', m->'vinted_used_numeros', 'vinted_annonce_numeros', m->'vinted_annonce_numeros', 'vrm_numerotation', m->'vrm_numerotation')))
      on conflict (owner) do update set numeros = g.numeros || excluded.numeros, garde_le = now();
  end if;
  delete from public.app_data a where a.owner = p_owner;
  get diagnostics n1 = row_count;
  delete from public.vinted_accounts v where v.owner = p_owner;
  get diagnostics n2 = row_count;
  return json_build_object('efface', true, 'raison', null, 'lignes', n1, 'comptes', n2);
end $$;
revoke all on function public.vrm_effacer_gratuit(uuid) from public, anon, authenticated;
grant execute on function public.vrm_effacer_gratuit(uuid) to service_role;

-- ── 5. La grille 10 / 20 / 25 € : le plan `illimite` ─────────────────────────
alter table public.abonnements drop constraint if exists abonnements_plan_valide;
alter table public.abonnements add constraint abonnements_plan_valide check (plan is null or plan in ('extension', 'solo', 'pro', 'illimite'));
do $$ begin
  if to_regclass('public.essais_sans_carte') is not null then
    alter table public.essais_sans_carte drop constraint if exists essais_sans_carte_plan_check;
    alter table public.essais_sans_carte add constraint essais_sans_carte_plan_check check (plan in ('extension', 'solo', 'pro', 'illimite'));
  end if;
end $$;

-- ── 6. (22 déc., 17 h 53, décision de Julien) L'essai de 3 jours sans carte couvre TOUTES les offres payantes ──
-- 10, 20 et 25 € ; UN essai par compte, toutes offres confondues (clé primaire `owner`, e-mail et comptes Vinted
-- dans `essais_gratuits`). Un essai à 10 € n'ouvre PAS la base en RLS (comme l'offre Extension payée : ses écritures
-- passent par la route serveur `lignes-geste`) ; un essai à 20 / 25 € l'ouvre comme avant (063).
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.vrm_regle_acces(
      coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
      u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
      (select a.statut from public.abonnements a where a.owner = u),
      (select a.impaye_depuis from public.abonnements a where a.owner = u))
    -- L'offre Extension (10 €) : l'extension seule, VRM en aperçu (Julien, 21 déc.) — comme le Gratuit, une fois
    -- l'abonnement obligatoire ; le propriétaire garde tout.
    and not (coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1'
             and coalesce((select a.plan from public.abonnements a where a.owner = u), '') = 'extension'
             and not (u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''))))
  or (u is not null and exists (select 1 from public.essais_sans_carte e
        where e.owner = u and e.plan <> 'extension' and e.debut <= now() and now() < least(e.fin, e.debut + interval '3 days')))
$$;
revoke all on function public.vrm_acces_pour(uuid) from public, anon, authenticated;
grant execute on function public.vrm_acces_pour(uuid) to service_role;
