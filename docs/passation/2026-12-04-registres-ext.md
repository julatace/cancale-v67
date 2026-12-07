# 4 déc. 2026 · Correctifs des registres de l'extension (R5, extension 5.530.0)

Branche `claude/correctifs-registres-ext`. Source : `docs/lancement/bugs-ext-registres.md` (branche de revue).

## Ce qui est corrigé

1. **Retirer partout — réactivation Leboncoin ratée** (`background.js`, `retirerPartoutTickUn`, `rpPlan` ; même règle
   dans `src/retirerPartout.js`). Avant : un refus (429, bouton absent) ou un « incertain » passait la ligne en `refuse`,
   puis elle sortait du registre au passage suivant ; l'annonce restait en pause pour toujours, sans rien dire.
   Maintenant : la ligne reste `retiree`, avec la raison (`reprise-refuse:…`) et `repriseRateeAt` ; nouvel essai après
   `RP_REFUS_ATTENTE_MS` (24 h).
2. **Baisse par règle Vinted / Leboncoin** et 3. **Vestiaire** : la dernière baisse n'est plus cherchée dans les 400
   dernières commandes `cmd_prix_*` de tous les sites (jamais purgées). `cmdsPrixRegle(site, jours, t)` lit TOUTES les
   commandes du site depuis `jours + 1` jours (`sbGetTout`, pages `Range`), plus toutes celles en attente / prises.
   Lecture ratée ⇒ `null` ⇒ rien n'est déposé.
4. **REPUB_PAR_JOUR** : une republication par le formulaire n'est comptée qu'une fois (à la suppression de l'ancienne) ;
   seule une duplication (ancienne jamais supprimée) est comptée à la mise en ligne. Le plafond reste 50 paires, pas 25.
5. **Réponse périmée du formulaire** (`vrm-formulaire.js` 7.8) : la réponse rangée sous `vrm_form_<clé>` est effacée
   AVANT chaque geste ; une relecture rend celle de CE passage ou rien (« pas su »), jamais celle d'un autre essai.
6. **Règle éteinte après le dépôt** : `prixAttenteTickUn` relit la règle avant de prendre une commande `source:'regle'` ;
   éteinte, retirée ou changée (pct, jours) ⇒ commande annulée (`regle-changee`) ; règle illisible ⇒ elle attend.

## Preuves

- `scripts/audit-registres-ext.cjs` exécute le vrai `background.js` et `vrm-formulaire.js` (fausse base à la vraie forme :
  filtres `meta->>`, ordre, limite, pages `Range`). 25 verts ; sur un arbre `git archive origin/main` : 18 rouges ;
  mutations intégrées : toutes rougissent.
- Verts aussi : `audit-coherence`, `audit-extension-zip`, `audit-extension-navigateurs`, `audit-republication-parfaite`,
  `audit-retirer-partout`, `audit-prix-attente`, `audit-baisse-prix`, `audit-regles-auto`, `audit-traduction`,
  `audit-quoi-de-neuf` ; `npm run build`.

## Geste de Julien

Installer l'extension **5.530.0** (remplacer le dossier, ⟳ dans chaque Chrome). Rien d'autre.
