-- ════════════════════════════════════════════════════════════════════════════
-- 076 — LES FLUX HORS OFFRE NE S'ÉCRIVENT PAS (23 déc. 2026, lot essentiel-leger) — ⚠️ ÉCRITE, PAS APPLIQUÉE
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (23 déc.) : au Gratuit et à l'Essentiel (9,99 €), ni compta ni santé détaillée. Le porte-monnaie (`harvest_<uid>_billing`),
-- les relevés (`_releve_*`, `_forme_releve`), les versements (`_versement_*`) et les avis LAISSÉS (`_avis_laisses`) ne sont pas
-- rangés pour ces offres. Mêmes motifs que `FLUX_HORS_OFFRE` (api/_lib/plan-regle.js) et que l'extension 5.796
-- (`FLUX_HORS_OFFRE_EXT`) ; `scripts/audit-essentiel-leger.cjs` compare les trois.
-- Pourquoi en base : depuis la 068, l'offre à 9,99 € écrit DIRECTEMENT sous RLS (sans passer par une route) ; une extension
-- d'avant la 5.796 enverrait encore ces lignes. Le Gratuit passe par la route `lignes-geste` (clé de service), qui les refuse déjà
-- (`flux-hors-offre`) : ce déclencheur ne le touche pas (le rôle de service est libre).
-- Le geste : un déclencheur BEFORE qui rend NULL — la ligne est SAUTÉE en silence, l'ancienne reste telle quelle, le lot
-- d'écriture n'est pas cassé (une exception refuserait toute la requête, captures utiles comprises). Rien de rangé n'est effacé.
-- Libres : le serveur et les migrations (rôle ≠ authenticated), le propriétaire de l'installation, l'abonnement pas encore
-- obligatoire (`abonnement_obligatoire` ≠ '1'), toute offre avec la compta (Tout VRM, 24,99 €, l'ancien solo), un essai
-- sans carte en cours d'une offre avec la compta, et un plan illisible (« pas su » ⇒ rien coupé).
-- ⚠️ (27 déc.) Après elle, appliquer la 080 PUIS la 082 (la prolongation d'essai, l'essai du dessus, les créateurs partenaires).
-- Annulation (à la main) :
--   drop trigger if exists vrm_flux_legers on public.app_data;
--   drop function if exists public.vrm_flux_legers();
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.vrm_flux_legers()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  plan_ab text; statut_ab text; plan_essai text; plan_eff text;
begin
  -- (27 déc.) le rôle de l'APPELANT, comme la 074 : `current_user` est celui de la fonction (SECURITY DEFINER).
  if coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated' or u is null then return new; end if;
  if new.id is null or not (
       new.id ~ '^harvest_[1-9][0-9]{0,19}_(billing|forme_releve|releve_[A-Za-z0-9_-]{1,40}|versement_[A-Za-z0-9_-]{1,40})$'
    or new.id ~ '^harvest_[1-9][0-9]{0,19}_avis_laisses$') then return new; end if;
  if coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') <> '1' then return new; end if;
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  select a.plan, a.statut into plan_ab, statut_ab from public.abonnements a where a.owner = u;
  select e.plan into plan_essai from public.essais_sans_carte e
    where e.owner = u and e.debut <= now() and now() < least(e.fin, e.debut + interval '3 days');
  -- Le plan effectif (api/_lib/plan-regle.js `planEffectif`) : abonnement vivant ⇒ son plan (l'essai de Tout VRM d'un abonné
  -- à 9,99 € passe devant) ; sinon l'essai en cours ; sinon le Gratuit.
  if statut_ab in ('active', 'trialing', 'past_due') then
    plan_eff := case when plan_ab = 'extension' and statut_ab = 'active' and plan_essai is not null then plan_essai else plan_ab end;
  elsif plan_essai is not null then plan_eff := plan_essai;
  else plan_eff := 'gratuit';
  end if;
  if plan_eff in ('gratuit', 'extension') then return null; end if;   -- sautée : l'ancienne ligne reste, rien n'est effacé
  return new;
end $$;
revoke all on function public.vrm_flux_legers() from public, anon, authenticated;
drop trigger if exists vrm_flux_legers on public.app_data;
create trigger vrm_flux_legers before insert or update on public.app_data
  for each row execute function public.vrm_flux_legers();
