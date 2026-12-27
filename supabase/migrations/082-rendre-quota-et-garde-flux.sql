-- ════════════════════════════════════════════════════════════════════════════
-- 082 — RENDRE UNE PLACE DU MOIS NON UTILISÉE, ET LA GARDE DES FLUX LÉGERS (27 déc. 2026, audit serveur) — APPLIQUÉE le 27 déc. 2026
-- ════════════════════════════════════════════════════════════════════════════
-- 1. `vrm_quota_rendre` : au Gratuit, la place d'un message aux favoris est prise AVANT l'envoi (`vrm_quota_prendre`, 063). Quand
--    l'extension répond que RIEN n'est parti (annonce vendue, onglet Vinted absent, plafond de l'heure…), la place de CETTE clé est
--    rendue : une seule fois (la clé est retirée sous le même verrou que la prise), jamais sous zéro, dans la période où elle a
--    été prise. Clé de service seule : aucun navigateur ne peut l'appeler. Le code marche sans elle (fonction absente ⇒ la place
--    reste prise, comme avant : api/_lib/offres-serveur.js `rendreQuota`).
-- 2. `vrm_flux_legers` (076, PAS appliquée au 27 déc. ; recopiée sous condition par la 080) testait `current_user`, qui vaut le
--    PROPRIÉTAIRE de la fonction dans une fonction SECURITY DEFINER : la garde laissait tout passer. Le même défaut avait été
--    corrigé ailleurs par la 074. ICI : la définition corrigée, posée SEULEMENT si la fonction existe déjà en base.
--    Elle ajoute ce que le serveur sait (`planServeur`) : l'essai de l'offre du dessus et l'accès d'un créateur partenaire ouvrent
--    la compta, leurs lignes ne sont donc pas sautées.
--    ⇒ Si la 076 (ou de nouveau la 080) est appliquée APRÈS la 082, réappliquer la 082.
-- Additif : aucune donnée n'est touchée. Rejouable. Contrôle : node scripts/audit-serveur-critique.cjs (PostgreSQL jetable).
-- Annulation (à la main) : drop function if exists public.vrm_quota_rendre(uuid, text, text);
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.vrm_quota_rendre(p_owner uuid, p_action text, p_cle text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_periode text;
begin
  if p_owner is null or p_action is null or coalesce(p_cle, '') = '' then return false; end if;
  -- Le même verrou que `vrm_quota_prendre` : une prise et un rendu ne se croisent pas.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_quota:' || p_owner::text), pg_catalog.hashtext(p_action));
  select k.periode into v_periode from public.quotas_gratuits_cles k
    where k.owner = p_owner and k.action = p_action and k.cle = p_cle order by k.cree desc limit 1;
  if v_periode is null then return false; end if;   -- jamais prise, ou déjà rendue
  delete from public.quotas_gratuits_cles k where k.owner = p_owner and k.action = p_action and k.periode = v_periode and k.cle = p_cle;
  update public.quotas_gratuits q set n = greatest(q.n - 1, 0), maj = now()
    where q.owner = p_owner and q.action = p_action and q.periode = v_periode;
  return true;
end $$;
revoke all on function public.vrm_quota_rendre(uuid, text, text) from public, anon, authenticated;
grant execute on function public.vrm_quota_rendre(uuid, text, text) to service_role;

do $do$
begin
  if exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'vrm_flux_legers') then
    execute $f$
create or replace function public.vrm_flux_legers()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  u uuid := auth.uid();
  plan_ab text; statut_ab text; plan_essai text; plan_dessus text; plan_eff text;
begin
  -- Le rôle de l'APPELANT (PostgREST pose `set local role authenticated`), comme la 074 : `current_user` serait celui de la fonction.
  if coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated' or u is null then return new; end if;
  if new.id is null or not (
       new.id ~ '^harvest_[1-9][0-9]{0,19}_(billing|forme_releve|releve_[A-Za-z0-9_-]{1,40}|versement_[A-Za-z0-9_-]{1,40})$'
    or new.id ~ '^harvest_[1-9][0-9]{0,19}_avis_laisses$') then return new; end if;
  if coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') <> '1' then return new; end if;
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  if public.vrm_partenaire_acces(u) then return new; end if;
  select a.plan, a.statut into plan_ab, statut_ab from public.abonnements a where a.owner = u;
  select e.plan into plan_essai from public.essais_sans_carte e
    where e.owner = u and e.debut <= now()
      and now() < least(e.fin, e.debut + interval '3 days')
                  + (case when exists (select 1 from public.essais_prolonges p where p.owner = u) then interval '3 days' else interval '0 days' end);
  if statut_ab = 'active' then
    select pg_catalog.substr(g.abonnement_stripe, 8) into plan_dessus from public.essais_gratuits g
      where g.cle = 'dessus:' || u::text and g.abonnement_stripe in ('dessus:pro', 'dessus:illimite') and g.cree <= now() and now() < g.cree + interval '3 days';
  end if;
  if statut_ab in ('active', 'trialing', 'past_due') then
    plan_eff := case when plan_ab = 'extension' and statut_ab = 'active' then coalesce(plan_essai, plan_dessus, plan_ab) else plan_ab end;
  elsif plan_essai is not null then plan_eff := plan_essai;
  else plan_eff := 'gratuit';
  end if;
  if plan_eff in ('gratuit', 'extension') then return null; end if;
  return new;
end $fn$;
$f$;
    execute 'revoke all on function public.vrm_flux_legers() from public, anon, authenticated';
  end if;
end
$do$;
