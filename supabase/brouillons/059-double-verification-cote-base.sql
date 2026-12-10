-- ════════════════════════════════════════════════════════════════════════════
-- 059 (BROUILLON) — LA DOUBLE VÉRIFICATION TENUE PAR LA BASE, PAS SEULEMENT PAR L'ÉCRAN
--       (10 décembre 2026, lot securite-milliers ; faille H3 de
--       docs/passation/2026-12-10-securite-milliers.md). ⛔ NE PAS APPLIQUER EN L'ÉTAT.
-- ════════════════════════════════════════════════════════════════════════════
-- Le constat : la double vérification (TOTP) n'est exigée que par l'écran de l'app
-- (`PorteMfa`, `mfaPassee`) et par la route QR (`aalDe`). Les politiques RLS de
-- `app_data` et `vinted_accounts` ne regardent PAS le niveau du jeton (`aal`) : une
-- personne qui connaît le mot de passe d'un vendeur qui a ACTIVÉ la double
-- vérification obtient un jeton `aal1` et lit/écrit toutes ses données par l'API de
-- la base, sans jamais voir l'écran du code. La double vérification ne protège donc
-- que l'interface. (Mesuré le 10 déc. : 0 facteur VÉRIFIÉ en production — personne
-- n'est exposé AUJOURD'HUI ; tout vendeur qui l'activera le sera.)
--
-- Ce fichier ajoute une politique RESTRICTIVE : un vendeur qui a au moins un facteur
-- VÉRIFIÉ ne lit et n'écrit ses lignes qu'avec un jeton `aal2`. Un vendeur sans
-- facteur vérifié : rien ne change. La clé de service : rien ne change.
--
-- ⛔ PRÉALABLE (sinon l'extension d'un vendeur à double vérification ne lit plus rien) :
--    la session de l'extension fabriquée par `POST /api/compte?mode=session-extension`
--    (lien magique d'administration) est TOUJOURS `aal1`. Avant d'appliquer :
--    (1) l'extension d'un vendeur à double vérification reçoit la session `aal2` de
--        l'app (le pont, voie « page » 5.164/5.170) et n'appelle plus session-extension ;
--    (2) session-extension répond 409 `mfa` à un compte qui a un facteur vérifié ;
--    (3) les routes qui lisent AU NOM du vendeur (`lireCommeVendeur`) reçoivent le
--        jeton de l'app (déjà `aal2` après le code) — à vérifier route par route.
--    Historique : la branche `codex/mfa-sms` avait posé cette règle trop tôt (21 oct.,
--    historique-securite-base-serveur.md « Double vérification GRATUITE »).
--
-- Rejouable. Rien n'est effacé. Contrôle : node scripts/audit-mfa-base-sql.cjs.
-- ANNULER :
--   drop policy if exists vrm_double_verif on public.app_data;
--   drop policy if exists vrm_double_verif on public.vinted_accounts;
--   drop function if exists public.vrm_double_verif_ok();
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.vrm_double_verif_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
      or not exists (
           select 1 from auth.mfa_factors f
            where f.user_id = (select auth.uid())
              and f.status = 'verified'
         )
$$;
revoke all on function public.vrm_double_verif_ok() from public, anon;
grant execute on function public.vrm_double_verif_ok() to authenticated;

drop policy if exists vrm_double_verif on public.app_data;
create policy vrm_double_verif on public.app_data
  as restrictive for all to authenticated
  using ((select public.vrm_double_verif_ok()))
  with check ((select public.vrm_double_verif_ok()));

drop policy if exists vrm_double_verif on public.vinted_accounts;
create policy vrm_double_verif on public.vinted_accounts
  as restrictive for all to authenticated
  using ((select public.vrm_double_verif_ok()))
  with check ((select public.vrm_double_verif_ok()));
