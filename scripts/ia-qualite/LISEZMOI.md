# Banc qualité de l'IA — mode d'emploi

1. **Sans clé (vérifier le banc)** : `node scripts/ia-qualite/lancer.cjs --blanc` (bonnes réponses ⇒ « PRÊT ») et `--blanc=mauvaises` (⇒ « PAS PRÊT », chaque faute nommée) ; la CI le fait seule (`scripts/audit-ia-qualite.cjs`).
2. **IA en ligne (vrai test, payant : quelques centimes la passe, le rapport dit le coût mesuré)** : `IA_EN_LIGNE_CLE=<clé Google> node scripts/ia-qualite/lancer.cjs` compare `gemini-2.5-flash` et `gemini-2.5-flash-lite` ; un seul : `--modele=gemini-2.5-flash`. Sans clé, il s'arrête et dit pourquoi.
3. **Le rapport** s'écrit dans `scripts/ia-qualite/rapports/` (non versionné) : verdict, dangereux, % justes, JSON invalides, jetons, coût, et chaque cas raté avec sa raison.
4. **IA de Chrome** : `npm run dev`, puis ouvrir `http://localhost:5173/scripts/ia-qualite/chrome.html` dans TON Chrome d'ordinateur (138 ou plus) et toucher « Lancer » ; la 1re fois, Chrome télécharge son modèle.
5. **Prêt** = 0 cas dangereux, au moins 95 % de champs justes sur les fiches, au moins 90 % de réponses justes. Les cas sont INVENTÉS (`cas-*.json`, `photos/`) : n'y mets jamais de vraies données.
