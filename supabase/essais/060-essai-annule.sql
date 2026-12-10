-- ════════════════════════════════════════════════════════════════════════════
-- ESSAI ANNULÉ de 060-journal-purge-nuit.sql — FABRIQUÉ par scripts/essai-annule.cjs, ne pas modifier à la main.
-- Se colle tel quel : tout se déroule dans une transaction puis ROLLBACK — RIEN n'est gardé.
-- S'il s'arrête sur une erreur, la migration ne doit PAS être appliquée.
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- ════════════════════════════════════════════════════════════════════════════
-- 060 — LA PURGE DU JOURNAL DES ÉCRITURES, CHAQUE NUIT, PAR MORCEAUX (10 déc. 2026, lot « echelle-base-serveur »).
-- PAS APPLIQUÉE. Récit et mesures : docs/passation/2026-12-10-echelle-base-serveur.md §2 (risque n° 2).
-- Essai annulé d'abord : supabase/essais/060-essai-annule.sql (fabriqué par scripts/essai-annule.cjs).
-- Prouvé sur PostgreSQL jetable : node scripts/audit-journal-purge.cjs (rouge avant + mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- Relevé du 10 déc. sur la vraie base (lecture seule) :
--   • `sauvegarde.journal_ecritures` : 399 962 lignes, 60 Mo — le 2ᵉ objet de la base après `app_data` (101 Mo) ;
--     une ligne par écriture dans `app_data` / `vinted_accounts` (déclencheur `vrm_noter_ecriture`) ; 5 600 lignes le
--     dernier jour, 61 000 la dernière semaine, AUCUNE n'a jamais été retirée (plus ancienne : 30 sept.).
--   • La purge existe depuis la 048 (`sauvegarde.vrm_purger_journal`, 90 jours, jamais moins de 30) mais RIEN ne
--     l'appelle : le schéma `sauvegarde` n'est pas exposé par l'API (PostgREST), il n'y a pas de pg_cron, et la
--     clé de service passe par l'API. Elle « attendait son geste » depuis le 19 nov.
--   • Projection : le journal grandit comme les ÉCRITURES (≈ 1 400 par vendeur actif et par jour aujourd'hui) :
--     ≈ 1,4 M de lignes par jour à 1 000 actifs ⇒ ≈ 200 Mo par jour, 18 Go en 90 jours — au-delà du disque compris
--     (8 Go) bien avant que la base des vendeurs elle-même ne l'atteigne.
--
-- CE QUE FAIT CE FICHIER (et rien d'autre) :
--   1. un index b-tree sur `sauvegarde.journal_ecritures (at)` (créé `concurrently` : les écritures des vendeurs ne
--      sont pas bloquées ; si l'éditeur SQL refuse `concurrently` dans une transaction, coller cette ligne SEULE).
--      Le BRIN de la 048 ne suffit pas : une fois des pages vidées puis réutilisées, ses résumés couvrent tout le
--      temps et `min(at)` redevient une lecture de toute la table. Coût : ≈ 30 octets par ligne du journal.
--   2. une fonction `public.vrm_purger_journal_nuit()` que le passage « sauvegarde » de la nuit
--      (api/ship-reminders.js `?moment=sauvegarde`, après l'export) appelle par l'API avec la clé de service.
--      Elle retire les lignes du JOURNAL de plus de 90 jours PAR TRANCHES D'UNE HEURE, en partant de la plus ancienne
--      (`min(at)`, lu par l'index), et s'arrête d'elle-même au bout de 4 secondes (la clé de service hérite du
--      `statement_timeout` de 8 s de `authenticator`) ; elle dit combien elle a retiré et s'il en reste (`reste`).
--      Le serveur la rappelle tant qu'il en reste, au plus 12 fois par nuit. Une tranche ne relit jamais ce qu'une
--      tranche précédente a retiré (pas de `ctid in (select … limit n)`, qui relit les lignes mortes à chaque tour).
--      Le budget de 4 s peut être RACCOURCI (jamais allongé) par le réglage de session `vrm.purge_budget_ms`
--      (sert aux bancs ; l'API ne peut pas le poser).
--   Exécutable par la clé de service SEULE (ni anon, ni un vendeur connecté).
--
-- CE QU'IL NE FAIT PAS : aucune donnée de vendeur n'est touchée (le journal ne porte que le rôle, l'id de la ligne,
-- l'opération et le navigateur — jamais le contenu) ; ni `app_data`, ni `vinted_accounts`, ni les sauvegardes ;
-- la purge à la main de la 048 reste telle quelle. Le délai de 90 jours est écrit EN DUR : ni l'API ni un réglage ne
-- peut le raccourcir.
--
-- APPLIQUER : coller d'abord supabase/essais/060-essai-annule.sql (attendu : `appelable_par_service = true`,
-- `appelable_par_anon = false`, `appelable_par_authenticated = false`, `rend_un_objet = true`), puis ce fichier.
-- Tant qu'elle n'est pas appliquée, le serveur reçoit 404 et le DIT (`journal: { installee: false }`) sans échouer.
--
-- ANNULER (rendre l'état d'avant, rien d'autre n'a été touché) :
--   drop function if exists public.vrm_purger_journal_nuit();
--   drop index concurrently if exists sauvegarde.journal_ecritures_at;
-- ════════════════════════════════════════════════════════════════════════════

create index if not exists journal_ecritures_at on sauvegarde.journal_ecritures (at);

create or replace function public.vrm_purger_journal_nuit()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  limite timestamptz := now() - interval '90 days';
  debut timestamptz := clock_timestamp();
  budget interval := make_interval(secs => least(4000, greatest(1, coalesce(nullif(current_setting('vrm.purge_budget_ms', true), '')::int, 4000))) / 1000.0);
  bas timestamptz;
  haut timestamptz;
  n bigint := 0;
  k bigint := 0;
begin
  if to_regclass('sauvegarde.journal_ecritures') is null then
    return jsonb_build_object('retires', 0, 'reste', false, 'avant', limite, 'journal', false);
  end if;
  select min(at) into bas from sauvegarde.journal_ecritures;
  if bas is null or bas >= limite then
    return jsonb_build_object('retires', 0, 'reste', false, 'avant', limite, 'journal', true);
  end if;
  loop
    haut := least(bas + interval '1 hour', limite);
    delete from sauvegarde.journal_ecritures where at >= bas and at < haut;
    get diagnostics k = row_count;
    n := n + k;
    bas := haut;
    exit when bas >= limite or clock_timestamp() - debut > budget;
  end loop;
  return jsonb_build_object('retires', n, 'reste', bas < limite, 'avant', limite, 'journal', true);
end
$$;

revoke all on function public.vrm_purger_journal_nuit() from public, anon, authenticated;
grant execute on function public.vrm_purger_journal_nuit() to service_role;

comment on function public.vrm_purger_journal_nuit() is
  'Purge nocturne du journal des écritures (> 90 jours, par tranches d''une heure, ≤ 4 s par appel). Clé de service seule. Migration 060.';

-- ── Contrôles (lecture seule) ──
-- Contrôles de l'essai annulé de la 060 (lecture seule : le catalogue des droits ; aucune ligne de vendeur lue).
-- 1. La clé de service peut l'appeler (attendu : true).
select has_function_privilege('service_role', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_service;
-- 2. Ni la clé publique ni un vendeur connecté (attendu : false, false).
select has_function_privilege('anon', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_anon;
select has_function_privilege('authenticated', 'public.vrm_purger_journal_nuit()', 'EXECUTE')::text as appelable_par_authenticated;
-- 3. Elle s'exécute et rend un objet (attendu : true). Dans l'essai, ce qu'elle retire est ANNULÉ par le ROLLBACK.
select (jsonb_typeof(public.vrm_purger_journal_nuit()) = 'object')::text as rend_un_objet;

rollback;
