# 1er déc. 2026 · Lot B — Parrainage mis en avant (`claude/parrainage-visible`)

Julien (validé le 1er déc.) : une carte claire « Invite un vendeur, gagne … » avec la VRAIE règle, le lien à partager en
un toucher (partage natif iPhone), le suivi « N invités · N payants · gains » ; aucune règle de gain changée.

## Ce qui est fait
- `src/parrainage/CarteParrainage.jsx` : « Invite un vendeur, gagne 20 % chaque mois » · « Il a −10 % sur son 1er mois »
  — les deux nombres viennent de `regle` rendue par `/api/compte?mode=parrainage` (jamais écrits dans l'app ni dans les
  textes : `{pct}`, `{remise}`) ; trois nombres « Invités · Payants · Gagné » (`suivi.inscrits`, `chiffres.filleulsPayants`,
  `chiffres.totalCentimes`) ; pas su ⇒ « — », jamais 0 ; « Partager mon lien » = `navigator.share` (iPhone), sinon le lien
  copié ; la tête ouvre l'écran Parrainage. La lecture (même route que l'écran) est partagée 60 s, sans charger l'écran.
- Règle pure `etatCarteParrainage` (`src/parrainage/parrainage.js`) : programme fermé / pas installé / pas de code /
  règle pas lue ⇒ aucune carte.
- **Aujourd'hui** : la carte en BAS (`bas`, nouveau slot de `src/natif/ecrans/Aujourdhui.jsx`, posé avec les cartes ⇒ rien
  ne saute), avec un « × » rangé dans `vrm_parrainage_carte` (SYNC_KEYS). **Paramètres → Abonnement** : la carte remplace la
  simple rangée « Parrainage » (programme fermé : la rangée reste pour le propriétaire seul).
- 5 langues (`parrain.carte.*`), Quoi de neuf `parrainage-carte`.

## Preuves
- `node scripts/audit-parrainage-carte.cjs` vert ; rouge sur `origin/main` ; `--prouve` 6/6 mutations rougissent.
- Banc `scripts/bancs/parrainage-carte.cjs` : **37 verts, 0 rouge** (Aujourd’hui peuplé, 390 clair/sombre et 1512 ; Abonnement 390/1512 sombre). Captures regardées. Voir
  l'ÉTAT ci-dessous.

## ÉTAT À LA REPRISE
- PR par REST, fusion selon la règle. Geste de Julien : aucun.
