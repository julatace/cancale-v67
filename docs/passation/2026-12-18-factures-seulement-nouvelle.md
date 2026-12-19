# 18 déc. 2026 — Factures Pro : seule la vente dont l'e-mail vient d'arriver part seule

Branche `claude/factures-seulement-nouvelle-18dec`. Aucune fonction `api/` de plus (toujours 12), aucune migration SQL
appliquée, rien dans `vinted-sync-extension/`.

## La décision de Julien (18 déc.)

En mode automatique, la facture d'une vente Pro **nouvelle** part seule dès que son e-mail de vente arrive
(`api/email-inbound.js` → `factureAutoVendeur(owner, { seulement: [tx] })`). Ça reste.
Une facture d'**ancienne** vente, d'un **arriéré** ou d'un **lot** ne part **jamais** seule. Il était en colère :
5 factures parties d'un coup le 17 déc., puis FA-0041 et FA-0042 (ventes du 29 nov. et du 2 déc.) à 05:13 le 18 déc.

## La cause (mesurée par la session coordinatrice)

La tâche pg_cron `vrm-factures` (`13,43 5-21 * * *`) appelait `/api/ship-reminders?moment=factures` →
`passageFacturesAuto` → `factureAutoVendeur(owner)` **sans** `seulement` :
- elle relisait chaque vente notée `pas-prouvee` / `repli` au journal, pendant 30 jours (`ventesEnAttente`,
  `AUTO_ATTENTE_MAX_MS`) ;
- `eligibleAuto` levait la fenêtre de 48 h pour ces ventes ;
- `avoirsAuto` envoyait aussi les avoirs seuls (fenêtre de 60 jours).

La tâche a été désactivée en base le 18 déc. avec son accord (`cron.alter_job(4, active := false)`), et le workflow
de garde `factures-auto.yml` aussi. Note : `supabase/NOTE-2026-12-18-vrm-factures-desactive.md`.

## Ce qui change dans le code

| fichier | changement |
|---|---|
| `src/facturePro/registre.js` | `AUTO_NOUVELLE_MS` (15 min) et `receptionFraiche` ; `eligibleAuto` exige `recuLe` (la réception de l'e-mail de CETTE vente, 15 min au plus) ; plus d'exception de 30 jours (`AUTO_ATTENTE_MAX_MS`, `ventesEnAttente` retirés) : plus de 48 h ⇒ jamais seule |
| `api/_lib/factures-auto.js` | sans `seulement` ⇒ **aucun envoi** (la pause seule est notée) ; avec `seulement`, `recuLe` = première réception gardée de l'e-mail de CE n° ; `emailAt` (date d'origine de l'e-mail, `sourceDate`) vieille ⇒ rien ; `avoirsAuto` **supprimé** |
| `api/email-inbound.js` | passe `emailAt: dateDeLEmail(corpsBrut)` : un vieil e-mail renvoyé aujourd'hui (script relancé) n'envoie rien |
| `api/ship-reminders.js`, `.github/workflows/factures-auto.yml` | en-têtes : le passage n'envoie plus rien ; le workflow n'a plus de `schedule` |
| `supabase/migrations/061-crons-supabase.sql` | ne planifie plus `vrm-factures` : la rejouer la retire, ne la recrée pas |
| `src/i18n/langues/*/facturesAcheteur.js` | `fa.partiraSeule` et `fa.attente.n` ne promettent plus « elle partira seule » (5 langues) |

Ce qui ne part plus seul attend **son toucher** : Argent → Factures, groupe « Prêtes à envoyer » (« À envoyer »),
un bouton facture par ligne (`data-fa-ligne-geste="envoyer"`) ; une vente annulée ⇒ l'avoir **proposé**
(`data-fp-proposer-avoir`, son toucher). Déjà dans l'app : rien d'ajouté à l'écran.

## Preuves

- `scripts/audit-factures-seulement-nouvelle.cjs` (EXÉCUTE la vraie route `email-inbound` et le vrai
  `factures-auto.js`, fausse base à état, faux serveur SMTP TLS ; on compte les messages reçus) : **13 verts**.
  S1 ancienne « pas prouvée », preuve revenue ⇒ 0 (passage complet, passage de la route, `seulement`) ;
  S2 arriéré de 5 ⇒ 0 ; S3 avoir à faire ⇒ 0, aucun avoir émis ; S4 nouvelle vente, `seulement`, dans la fenêtre ⇒ 1
  (route, puis appel direct) ; S5 la même à 20 min et 3 h ⇒ 0 ; S6 vieil e-mail renvoyé ⇒ 0.
- `--avant` (arbre de `d54d2a71da`, `git archive`) : **10 rouges** (S1a/b/c, S2 ×2, S3, S5 ×2, S6 ×2).
- `--prouve` : **3/3 mutations rouges** (garde `seulement` retirée ⇒ 3 rouges ; fenêtre retirée ⇒ 5 ; avoirs
  automatiques d'avant remis ⇒ 2).
- Audits mis à la règle : `audit-factures-acheteur` (H1, H3 inversés ; 2 mutations remplacées ; 73 verts, 22/22),
  `audit-factures-pro-2` (E avec `recuLe`, E8 ; S : le passage n'envoie rien, la vente part par `seulement` ;
  50 verts, 15/15), `audit-crons-supabase` (A12, C3 : `vrm-factures` jamais replanifiée ; 113 verts, 17/17).
  `audit-factures-pro-11dec` inchangé : 44 verts, 7/7.

## Geste de Julien

Aucun. Ne pas réactiver `vrm-factures` ni le `schedule` de `factures-auto.yml`.
