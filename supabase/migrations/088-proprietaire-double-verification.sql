-- ════════════════════════════════════════════════════════════════════════════
-- 088 — LE COMPTE PROPRIÉTAIRE N'ÉCRIT QU'EN DOUBLE VÉRIFICATION (29 déc., revue sécurité v18 — A07)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️⚠️ PROPOSÉE, PAS APPLIQUÉE — ET À N'APPLIQUER QU'APRÈS QUE JULIEN A ENRÔLÉ SON APPLICATION D'AUTHENTIFICATION
--    (Paramètres → Mon compte → Double vérification, plus un second appareil de secours, CLAUDE.md §3) ET S'EST
--    RECONNECTÉ AVEC ELLE. Appliquée avant, son propre compte ne lirait plus ses données : il se couperait lui-même.
--    Vérifier d'abord (lecture seule) : select count(*) from auth.mfa_factors f join public.vrm_reglages r
--      on r.cle = 'proprietaire' and f.user_id::text = r.valeur where f.status = 'verified';   -- doit rendre 1 ou plus
--
-- EN CLAIR. Le compte « proprietaire » (vrm_reglages) contourne l'abonnement et les plafonds d'écriture, reçoit les
-- adresses déclarées et la quarantaine : c'est le compte le plus précieux de l'installation, et il se connecte sans
-- second facteur (mesuré le 28 déc. : 0 facteur vérifié sur 11 comptes). Cette migration ajoute une politique
-- RESTRICTIVE sur app_data et vinted_accounts : pour CE compte seulement, la session doit être en `aal2` (mot de passe
-- + code de l'application). Les autres vendeurs, le serveur (clé de service) et l'extension d'un autre compte ne
-- changent pas.
-- Prouvé sur un Postgres jetable : node scripts/audit-088-proprietaire-aal2.cjs (--avant ⇒ ROUGE ; --prouve ⇒ ROUGE).
--
-- ANNULER : drop policy if exists proprietaire_aal2 on public.app_data;
--           drop policy if exists proprietaire_aal2 on public.vinted_accounts;
--           drop function if exists public.vrm_est_proprietaire();
-- ════════════════════════════════════════════════════════════════════════════

set lock_timeout = '3s';

begin;

-- `vrm_reglages` n'est lisible par aucun client (006) : la question « suis-je le propriétaire ? » passe par une fonction
-- du propriétaire de la base, qui ne répond que pour l'APPELANT (oui/non).
create or replace function public.vrm_est_proprietaire()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null
     and (select auth.uid())::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '')
$$;
revoke all on function public.vrm_est_proprietaire() from public, anon;
grant execute on function public.vrm_est_proprietaire() to authenticated, service_role;

drop policy if exists proprietaire_aal2 on public.app_data;
create policy proprietaire_aal2 on public.app_data as restrictive for all to authenticated
  using (not (select public.vrm_est_proprietaire())
         or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2')
  with check (not (select public.vrm_est_proprietaire())
         or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2');

do $$
begin
  if to_regclass('public.vinted_accounts') is null then return; end if;
  execute 'drop policy if exists proprietaire_aal2 on public.vinted_accounts';
  execute $p$create policy proprietaire_aal2 on public.vinted_accounts as restrictive for all to authenticated
    using (not (select public.vrm_est_proprietaire())
           or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2')
    with check (not (select public.vrm_est_proprietaire())
           or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2')$p$;
end $$;

commit;
