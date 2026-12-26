-- ════════════════════════════════════════════════════════════════════════════
-- 079 — LA PREUVE DU CONSENTEMENT AU PAIEMENT (24 déc. 2026, claude/retractation-24dec) — ⚠️ APPLIQUÉE le 26 déc. 2026
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (24 déc.) : « on ne fait pas de remboursement ; on peut juste résilier l'abonnement, et il s'arrête à la fin de la
-- période ». Au paiement, la case de Stripe (api/compte.js `CASE_CGV_STRIPE`) fait accepter les CGV, demander l'accès
-- immédiat, et dit : rétractation dans les 14 jours ⇒ seule la part non écoulée remboursée ; ensuite résiliation en fin de
-- période, sans remboursement. La preuve est déjà gardée CHEZ STRIPE (métadonnées de l'abonnement : cgv_version,
-- cgv_acceptees_le, acces_immediat_demande_le, cgv_langue, cgv_case ; `consent.terms_of_service` de la session).
-- Cette colonne en garde une COPIE sur la ligne d'abonnement du vendeur, écrite par le webhook `checkout.session.completed`
-- (clé de service) : { session, case: 'acceptee'|'absente', texte, cgv_version, langue, le, acces_immediat_le, paye_le }.
-- Le vendeur la LIT (politique existante `abonnements_lecture_soi`), ne peut pas l'écrire (aucune politique d'écriture).
-- Sans cette migration, le webhook journalise « preuve non rangée en base » et ne bloque rien.
-- Annulation (à la main) :
--   alter table public.abonnements drop column if exists consentement_paiement;
-- ════════════════════════════════════════════════════════════════════════════
alter table public.abonnements add column if not exists consentement_paiement jsonb;

do $$
begin
  if not exists (select 1 from pg_catalog.pg_constraint where conname = 'abonnements_consentement_paiement_objet') then
    alter table public.abonnements add constraint abonnements_consentement_paiement_objet
      check (consentement_paiement is null or jsonb_typeof(consentement_paiement) = 'object');
  end if;
end $$;

-- PostgREST relit le schéma (sinon la colonne reste « inconnue » quelques minutes).
notify pgrst, 'reload schema';
