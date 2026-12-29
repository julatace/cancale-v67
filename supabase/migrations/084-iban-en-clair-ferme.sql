-- ════════════════════════════════════════════════════════════════════════════
-- 084 — PLUS AUCUN IBAN EN CLAIR NE PEUT ÊTRE ÉCRIT EN BASE (28 déc., revue sécurité v18)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️ PROPOSÉE, PAS APPLIQUÉE. Geste de Julien (1 minute, sans risque) : Supabase → SQL Editor → coller ce fichier
--    entier → Run. Aucune ligne n'est lue, changée ni effacée (la table est vide : 0 ligne, mesuré le 28 déc.).
--
-- EN CLAIR. Il existe deux tables d'IBAN :
--   · `affiliation_iban` (072) — la BONNE : l'IBAN y est CHIFFRÉ par le serveur (AES-256-GCM, clé posée sur Vercel),
--     c'est elle que l'écran des virements utilise aujourd'hui ;
--   · `parrainage_iban` (049) — l'ANCIENNE : l'IBAN y serait écrit EN CLAIR. Sa route est retirée depuis le 22 déc.
--     (elle répond « retiré », 410, et n'écrit rien) ; la table est vide ; seul l'export RGPD la relit encore.
-- Mais la base laisse toujours le serveur (clé de service) y ÉCRIRE : un code d'un jour futur, une erreur de copie,
-- et un IBAN repartirait en clair. On retire ce droit d'écriture : la table ne peut plus que se lire (export RGPD)
-- et s'effacer. Rien d'autre ne change.
--
-- Prouvé sur un Postgres jetable : node scripts/audit-rls-base.cjs (B14 ; --prouve : une migration qui rend
-- l'écriture la fait passer au rouge). Avant cette migration, B14 est rouge.
--
-- ANNULER (rendre l'état d'avant) :
--   grant insert, update on public.parrainage_iban to service_role;
-- ════════════════════════════════════════════════════════════════════════════

set lock_timeout = '3s';

begin;

do $$
begin
  if to_regclass('public.parrainage_iban') is null then return; end if;
  revoke insert, update on public.parrainage_iban from service_role, authenticated, anon, public;
end $$;

commit;
