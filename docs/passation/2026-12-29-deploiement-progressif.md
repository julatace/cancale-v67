# Déploiement progressif sans Vercel payant (29 déc.)
- `src/drapeaux.js` : `drapeauActif(drapeaux, nom, idCompte)`, tirage stable (FNV-1a de « nom:id du compte VRM ») ; absent, « pas su », tué ou 0 % ⇒ ÉTEINT.
- Servi par `/api/compte?mode=drapeaux` (aucune nouvelle fonction, toujours 12) qui lit la variable Vercel `VRM_DRAPEAUX` (JSON).
- Appliqué à rien : seul le drapeau de démonstration `demo` dans `scripts/audit-drapeaux.cjs`.
## Livrer un changement risqué à 10 % d'abord
1. Dans le code : `if (drapeauActif(drapeaux, 'mon-lot', session.user.id)) { nouveau } else { ancien }` (l'ancien chemin reste).
2. Vercel → Settings → Environment Variables : `VRM_DRAPEAUX={"mon-lot":{"pourcent":10}}` puis redéployer (une variable ne s'applique qu'au déploiement suivant).
3. Monter 10 → 50 → 100. Les 10 % restent dans les 50 % (même seau).
4. TUER : `{"mon-lot":{"pourcent":0}}` (ou `"tue":true`) + redéploiement ; un JSON cassé ⇒ tout éteint.
5. À 100 % stable : retirer le drapeau et l'ancien chemin.
