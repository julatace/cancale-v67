-- ════════════════════════════════════════════════════════════════════════════
-- 058 — LES JETONS eBAY NE SE LISENT QUE PAR LE SERVEUR (10 décembre 2026)
--       APPLIQUÉE le 10 déc. 2026 (registre : 20261210223533 `058_jetons_ebay_serveur`) ; la politique
--       RESTRICTIVE `vrm_jetons_ebay_serveur` existe sur la vraie base (relu en lecture seule le 12 déc. 2026).
--       (Note du 12 déc. : l'en-tête disait « PAS ENCORE APPLIQUÉE » — c'était l'état avant son accord. SQL inchangé.)
--       Récit : docs/passation/2026-12-10-securite-milliers.md (faille H2).
-- ════════════════════════════════════════════════════════════════════════════
-- Mesuré sur la vraie base le 10 déc. (lecture seule, aucune valeur lue) : la ligne
-- `ebay_tokens` d'un vendeur porte son `refresh_token` eBay EN CLAIR (18 mois, droits
-- de vente), et `ebay_tokens_acces` son jeton d'accès. La migration 014 empêche un
-- navigateur de les ÉCRIRE (`vrm_garde_ebay_tokens`), mais la RLS (`owner = auth.uid()`)
-- le laisse les LIRE : une faille d'affichage dans l'app (XSS), une extension tierce
-- qui lit la session, ou un jeton VRM volé suffisaient à emporter l'accès vendeur eBay.
-- Or ni l'app ni l'extension ne lisent jamais `ebay_tokens*` (vérifié : seules des
-- listes d'exclusion les nomment, src/sauvegardeDonnees.js, src/App.jsx) ; toutes les
-- lectures passent par la clé de service (api/_lib/ebay.js `lireDonnee`, api/ebay.js,
-- api/ship-reminders.js, api/_lib/ebay-veille.js…).
--
-- Ce fichier ajoute UNE politique RESTRICTIVE en lecture : pour les rôles du client
-- (`authenticated`, `anon`), les lignes dont l'id commence par `ebay_tokens` n'existent
-- plus. La clé de service (`service_role`, BYPASSRLS) n'est pas concernée : rien ne
-- change pour les routes serveur. Les autres lignes du vendeur restent lisibles.
--
-- Effet de bord voulu : une suppression du navigateur qui visait `ebay_*` ne voit plus
-- ces lignes (avant : le déclencheur de la 014 levait une erreur) — elle n'échoue plus.
--
-- Rejouable. Rien n'est effacé, aucune donnée n'est modifiée.
-- Contrôle : node scripts/audit-jetons-ebay-sql.cjs (PostgreSQL jetable, jamais la prod).
--
-- ANNULER :
--   drop policy if exists vrm_jetons_ebay_serveur on public.app_data;
-- ════════════════════════════════════════════════════════════════════════════

drop policy if exists vrm_jetons_ebay_serveur on public.app_data;
create policy vrm_jetons_ebay_serveur on public.app_data
  as restrictive
  for select
  to authenticated, anon
  using (not starts_with(id, 'ebay_tokens'));

-- Vérification (lecture seule, à lancer après) : une ligne, restrictive, select.
-- select policyname, permissive, cmd, roles, qual from pg_policies
--  where schemaname = 'public' and tablename = 'app_data' and policyname = 'vrm_jetons_ebay_serveur';
