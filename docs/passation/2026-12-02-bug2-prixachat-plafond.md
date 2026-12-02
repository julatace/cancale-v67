# 2 déc. 2026 · Chasse aux bugs n°2 — la demande de prix d'achat ne lit plus une demi-liste

**ÉTAT À LA REPRISE** : correctif prêt sur `claude/bug2-prixachat-plafond`, PR ouverte, **pas fusionnée** (consigne de
Julien : attendre que « l'autre session ait fini »). Rien à faire de son côté.

## Le défaut
`api/_lib/prix-achat-demande.js`, `lireTout` (filet du cron « Vendu 80 € · N°124 : combien tu l'avais payée ? ») :
la boucle s'arrêtait au garde-fou de 50 pages (50 000 lignes) **et rendait les 50 000 premières lignes comme si
c'était la liste entière** — §4.5 et « une demi-liste n'est jamais une réponse ». Toutes les autres lectures paginées
(`lireTout` de l'app, `fetchPaginated` du cron, `etiquettes-vendeur`, `transporteurs-lecture`, `pilotage`) rendent
`null` (pas su) au plafond. Gravité faible aujourd'hui (1 454 transactions mesurées le 2 déc.), mais c'est la seule
lecture serveur qui ment au plafond.

## Le correctif
Un drapeau `complet` (page courte ou 416 à la frontière) ; au plafond ⇒ `null` ⇒ la route répond 503 « lecture ratée —
rien demandé ».

## Preuves
- `scripts/audit-saisie-rapide.cjs` **K7** (nouveau) : faux PostgREST qui sert des pages pleines à l'infini ⇒ rouge sur
  le code d'avant (`{"status":200,"raison":"aucune vente à demander"}` après 50 pages), vert après (503).
- Mutation `serveur_demi_liste` (remet `return out`) ⇒ rouge ; `--prouve` : 15/15 mutations vues.
