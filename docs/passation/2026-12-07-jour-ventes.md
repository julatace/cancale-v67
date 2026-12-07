# 7 déc. 2026 · lot « jour-ventes » (Ma journée, Ventes)

Branche `claude/fix-jour-ventes`. Chaque correctif a son contrôle, rouge sur le code d'avant (lancé avant le correctif), vert après.

## 1. Brut et net du jour « 0 € » quand un compte ou un site n'est pas lu (majeur)
- **Bug** : un compte Vinted (ou eBay, Leboncoin…) pas lu ⇒ ventes « au moins ». Une vente du jour n'est jamais finalisée le jour même
  (`vrm_benefice_jours` : n = 0, brut 0). Les gardes de `statsPeriodes` (`src/aujourdhui/modele.js`) exigeaient des ventes lues EN ENTIER :
  « Vendu ≥ 120 € · Ventes ≥ 2 · Brut 0 € · Net 0 € ». Même chose sur le graphique (`courbe30`).
- **Correctif** : `pasCouvertes(k)` — ventes en entier : k < ventes ; « au moins » ou pas sues : k = 0, ou moins de ventes comptées que connues.
  Le repli sur les ventes FAITES (`vendus`) prend aussi le relais (dit partiel) ; le net du jour/semaine sans aucune vente comptée ⇒ « — ».
  Le mois du net reste celui d'Argent (non touché).
- **Preuve** : `scripts/audit-journee-stats.cjs` U11–U13 (3 rouges sur le code d'avant, verts après).
