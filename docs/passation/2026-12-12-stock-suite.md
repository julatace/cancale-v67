# 12 déc. 2026 — Stock, la suite (lot `stock-suite`)

Suite de `2026-12-12-stock.md` (#2028). Approuvé comme correctif ; fusionné par la file de fusion.

## Ce qui change
- **Au téléphone, seuls les meubles proches de l'écran sont dessinés** (le reste au repos, `src/stockV2/StockV4.jsx`) :
  ouverture du Stock mesurée 6,2 → 5,4 s à 600 articles, 8,6 → 6,1 s à 1 200.
- **« 7 » / « B7 »** proposé quand la recherche d'un N° ne trouve rien (la série d'archive B, §5).
- **« T37 » reste « T37 »** (un N° à lettres n'est pas réécrit par la recherche).
- **Le meuble s'ouvre sur sa case en double** (`src/stockV2/casesV4.js`).
- Banc `stock-400` : N compté après défilement (les meubles hors écran ne sont plus dessinés) ;
  `stock-recherche-entiere` étendu.

## Vérifié à la fusion
- `npm run build`, `audit-traduction`, `audit-quoi-de-neuf`, `ci-controles --diff origin/main` (rien de retiré).
- `ECRANS=garage node scripts/bancs/rien-ne-bouge.cjs` (l'écran Stock) : 12 verts, 0 rouge (390 et 1512, bases vide/normal/mille, neuf et 2e ouverture).

## Geste de Julien
Aucun.
