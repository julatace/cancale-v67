# 27 déc. 2026 — Les versements : l'année prouvée sans lire chaque vente (branche `claude/v18-releves`)

Demande : « aucune rigueur dans les calculs ». VRM affichait 434 ventes reçues en 2026 ; il en a 1 434.

## Mesuré (lecture seule, 27 déc., nombres seulement)
- **Le relevé du porte-monnaie ne donne rien** : `wallet/invoices/current` relu ce jour sur le grand compte, `invoice_lines: []`,
  `history: []` ; pareil sur tous les comptes actifs. Un seul mois passé a jamais été listé (petit compte, août), sans vente dedans.
  Aucune adresse d'un mois passé n'a jamais été vue ⇒ aucune n'est inventée (la recette apprise de la 5.378 reste en place).
- **La liste des ventes** (nouvelle adresse) : les huit mêmes clés, aucune date d'état.
- **La boîte** : `updated_at` d'une conversation n'est l'instant du versement qu'une fois sur deux (sinon exactement 4 jours après) ⇒ pas une date.
- **L'e-mail « finalisée » avec son n°** : 57 lignes, ventes récentes déjà datées. **Export, rapport de compte Pro** : jamais vu.
- **La conversation** porte la date juste, mais c'est aussi une lecture par vente.
- ⇒ Le JOUR ne se lit que vente par vente. Mais l'ANNÉE se prouve.

## La période prouvée (`src/versementPeriode.js`, pure, app et serveur)
Versement ≥ date de vente, et ≤ l'instant où la liste dit « finalisée ». Les deux dans la même période ⇒ il y est.
Vérifié : 0 contre-exemple sur 453 ventes de 2026 qui ont aussi leur date lue, 0 sur 1 453 comparaisons (années et trimestres).
**2026 : 1 434 ventes prouvées reçues, 60 247,90 €** (453 et 19 694,57 € par les dates lues seules). Reste à savoir : 141 ventes de
mi-novembre à fin décembre 2025 (6 600,40 €) qui ont pu être versées en 2025 ou en 2026. Le mois, lui, attend toujours la date lue.

## L'extension
- `harvest_{uid}_versement_vues` : la première fois où chaque vente a été vue finalisée, FIGÉE. ⚠️ Sans elle, la première relecture de
  janvier fait perdre la preuve « 2026 » : **la version qui porte ce lot doit tourner une fois sur le grand compte avant le 31 décembre.**
- Champ machine `completed` : 97 ventes d'un compte lu en anglais n'étaient jamais dans la file.
- Ordre : 62 derniers jours, ventes à cheval sur le 1er janvier, puis 2026 et 2025 en remontant.
- 10 places gardées devant les photos tant qu'il reste des dates (5 avant). Plafond inchangé : 20 lectures par heure.
- `ext_dates_{uid}` : `mois` { mois de vente : [finalisées, sans date] }, `parHeure` mesuré sur 7 jours (`null` = pas su).

## Durée (estimation, pas une mesure de la nouvelle version)
Avant : environ 4 dates par heure le 27 déc. À 10 à 18 par heure de Vinted ouvert : à cheval 8 à 14 h, 2026 en entier 50 à 90 h, tout 105 à 190 h.

## Pas fait
Le contrôle croisé « relevé du mois = Reçu du mois » : aucun relevé n'existe à comparer.

Preuve : `scripts/audit-v18-releves.cjs` (20 verts), `--prouve`.
