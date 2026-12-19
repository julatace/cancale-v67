# 17 déc. 2026 — Sécurité serveur (branche `claude/securite-serveur-17dec`, PR #2166)

Suite de la revue de sécurité du jour (`2026-12-17-securite.md`, PR #2151) et de l'audit serveur
(`docs/audits/2026-12-17-serveur.md`, branche `claude/audit-serveur-17dec`). Chaque correctif a un banc qui
EXÉCUTE le vrai code, rouge sur `origin/main` et en mutation. Toujours 12 fonctions `api/`.

## Ce qui est corrigé

| constat | correctif | banc |
|---|---|---|
| S3-1 lien « portail » des e-mails d'abonnement valable 45 j | 72 h ; un lien plus long est refusé ; facture et paiement retombent sur la page Abonnement | `audit-securite-liens-stripe` |
| S3-3 `/api/sante` (publique) relançait les sondes, frein en mémoire | bail en base `cron_bail_sondes` (4 min, sous les 10 min de GitHub) ; base muette ⇒ comme avant | `audit-securite-sondes-bail` |
| S3-10 lien de facture sans frein | `prendreDebitPublic('facture')`, une ouverture notée par heure | `audit-factures-acheteur` C5b–C5d |
| S3-7 `vinted-pris` sans frein | 10/min, 20/h par vendeur | `audit-abonnement` |
| S3-9 route Organisation (membre) | `x-vrm-equipe` = ce vendeur, exigé par la route ; l'écran de l'équipe l'envoie | `audit-equipe-ecriture-membre` |
| S3-8 `withOwner` estampillait l'installation | le vendeur du tour d'abord | `audit-securite-withowner` |
| S3-4 avis lus à 1 000 | pagination `Range` | `audit-securite-avis-pagines` |
| S3-2 clés dans l'adresse | transition : `?k=` ET l'en-tête acceptés (déjà le cas), l'en-tête compte dans le frein du SMS, et **« Nouvelle clé »** dans Réglages → Widget iPhone | `audit-securite-cles-widget` |

## S3-2 — le geste de Julien (sans terminal, rien à coller dans une conversation)

La clé du widget et celle des SMS sont dans l'adresse (`?k=`), donc dans les journaux de requêtes de Vercel
(lisibles par lui seul). Rien ne presse ; quand il le voudra :

1. **Widget** : VRM → Réglages → Widget iPhone → **Nouvelle clé** → confirmer. L'ancienne adresse cesse tout de suite.
   Puis **Copier l'adresse** et la recoller dans Scriptable, à la place de l'ancienne. Le widget repart au
   rafraîchissement suivant.
2. **SMS Mondial Relay** : Réglages → SMS → **Régénérer** → confirmer, puis recoller la nouvelle adresse dans
   l'automatisation Raccourcis.
3. (Facultatif, plus tard) Pour que la clé ne passe plus du tout dans l'adresse : dans Scriptable, appeler
   `https://vrm.center/api/widget` avec l'en-tête `x-vrm-key` (la clé) ; dans Raccourcis, « Obtenir le contenu de
   l'URL » → En-têtes → `x-vrm-sms`. Le serveur accepte les deux formes ; `?k=` sera refusé seulement quand une
   session l'aura décidé avec lui.

La clé de réception des e-mails (`EMAIL_INBOUND_SECRET`, en-tête `x-vrm-email-key`) est traitée par #2016 et ses
gestes (CLAUDE.md §9, « Recoller scripts/gmail-forwarder.gs »).

## Laissés, et pourquoi

- **S3-5** (le cron prend une page courte pour la fin) : sans effet tant que PostgREST plafonne à 1 000 lignes (son
  réglage d'aujourd'hui). Si quelqu'un baisse « Max rows » dans Supabase, `fetchPaginatedBrut`
  (`api/ship-reminders.js`) et `lireTout` (`api/_lib/prix-achat-demande.js`) tronqueraient sans le dire : il faudra
  alors les faire avancer comme `tousLesAvis` (arrêt sur page vide ou 416 seulement).
- **S3-6** (notifications eBay) : la signature d'eBay ne couvre que l'horodatage (leur conception). Rejouer un
  message suppose d'avoir capté une vraie notification dans les 10 min. Le mémo dédoublonne par objet, et une vente
  est relue chez eBay avant tout retrait. Le correctif complet (refuser une signature déjà vue, sonner « Vendu ! »
  après la relecture) change le moment de la notification : c'est une décision de Julien.
- **S2-1 / S2-2** (lectures de `my_orders` entiers) : PR à part, #2168 (`claude/securite-lectures-17dec`). L'envoi léger
  pose `resume.tx` et `resume.recentes` ; le widget et le cron les lisent, sinon la liste comme avant.
