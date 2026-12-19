# `vrm-factures` désactivée — 18 déc. 2026 (décision de Julien)

**À ne jamais réactiver.**

- Tâche pg_cron `vrm-factures` (`13,43 5-21 * * *`, appelait `/api/ship-reminders?moment=factures`) :
  **désactivée le 18 déc.** en base (`cron.alter_job(4, active := false)`), avec l'accord de Julien.
- Le workflow GitHub de garde `.github/workflows/factures-auto.yml` est désactivé aussi ; son `schedule` est retiré du fichier.
- `supabase/migrations/061-crons-supabase.sql` ne la planifie plus : rejouer la 061 la **retire** (elle commence par
  retirer toutes les tâches `vrm-…`) et ne la recrée pas. `scripts/audit-crons-supabase.cjs` (A12, C3) le vérifie.

## Pourquoi

Ce passage complet appelait `factureAutoVendeur(owner)` sans `seulement` : il relisait 30 jours de ventes notées
« pas prouvée » ou « repli » et les envoyait seules dès que la preuve revenait, plus les avoirs (60 jours). Le 17 déc.,
5 factures sont parties d'un coup ; le 18 déc. à 05:13, FA-0041 et FA-0042 (ventes du 29 nov. et du 2 déc.).

## La règle désormais

- Une facture part seule **uniquement** pour la vente dont l'e-mail vient d'arriver (`api/email-inbound.js` →
  `factureAutoVendeur(owner, { seulement: [tx] })`), dans les `AUTO_NOUVELLE_MS` (15 min) qui suivent sa réception.
- Ancienne vente, arriéré, lot, avoir : **son toucher** (Argent → Factures, « À envoyer », « Vente annulée »).
- Même rappelée à la main, la route `?moment=factures` n'envoie plus rien (elle note seulement les pauses).

Détail : `docs/passation/2026-12-18-factures-seulement-nouvelle.md`. Preuve : `scripts/audit-factures-seulement-nouvelle.cjs`.
