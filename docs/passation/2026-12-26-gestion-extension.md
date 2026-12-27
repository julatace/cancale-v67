# 26 déc. — Comptabilité, Statistiques et Stock dans l'extension (branche `claude/ro-gestion`)

Julien : « Compta c'est que ça », puis, sur captures : « Voilà j'adore […] applique exactement ça ». Certains abonnés n'ont que l'extension.

- **Aucune seconde règle** : `scripts/gestion-extension.cjs --recopie` recopie les règles d'`App.jsx` (l'arbre Babel suit les dépendances) et
  `src/gestionExt/modele.js` dans `vinted-sync-extension/vrm-gestion-regles.js`. À relancer dès qu'une règle URSSAF, bénéfice, export ou
  `src/graphes/calculs.js` change. Égalité au centime : `scripts/audit-gestion-egalite.cjs` (`--mutation`).
- **Ligne `vrm_gestion`** (par vendeur, jamais `main`) : l'écran Ventes y publie le détail de chaque mois (les lignes de `ventesDeclarables`) et les
  statistiques serrées. Dans l'offre seulement, au plus toutes les 10 min, rien si rien n'a changé. Lue par le panneau un mois à la fois.
- **Ligne `vrm_gestion_ext`** : « J'ai déclaré », annuler, statut, rythme posés dans le panneau. L'app les reprend une fois
  (`vrm_gestion_ext_lu`) ; le rappel URSSAF du serveur les superpose déjà (`src/gestionExt/deltas.js`).
- Bancs : `ext-gestion.cjs` (panneau, 1440 / 1280 / 390 / neuf / Starter), `gestion-publication.cjs` (la vraie app publie et reprend).
