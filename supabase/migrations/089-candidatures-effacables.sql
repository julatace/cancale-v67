-- ════════════════════════════════════════════════════════════════════════════
-- 089 — LES CANDIDATURES CRÉATEUR S'EFFACENT AU BOUT DE 12 MOIS (29 déc., revue sécurité v18 — RGPD art. 5.1.e)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️ PROPOSÉE, PAS APPLIQUÉE. Supabase → SQL Editor → coller ce fichier → Run (geste de Julien, à tout moment : un droit
--    de plus, aucune ligne touchée ici).
--
-- EN CLAIR. La 072 donne à la clé de service `select, insert, update` sur `affiliation_candidatures`, pas `delete` :
-- le cron du matin (api/_lib/purge-candidatures.js) ne peut donc pas effacer les candidatures refusées ou sans suite de
-- plus de 12 mois, comme la page des créateurs et la page de confidentialité le promettent. Tant que ce fichier n'est
-- pas appliqué, la purge répond `raison: 'droit'` dans le rapport du cron (rien n'est effacé, rien n'est dit « fait »).
-- Les candidatures ACCEPTÉES ne sont jamais visées par la purge (filtre `etat=in.(nouvelle,refusee)`).
--
-- ANNULER : revoke delete on public.affiliation_candidatures from service_role;
-- ════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regclass('public.affiliation_candidatures') is null then return; end if;
  execute 'grant delete on public.affiliation_candidatures to service_role';
end $$;
