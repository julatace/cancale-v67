# 29 déc. — Alerte de vulnérabilité des dépendances (lot dependances)

## Ce qui est fait
- `.github/dependabot.yml` : npm à la racine, chaque lundi 06:17 (Paris), PR **groupées** :
  `securite` (mises à jour de sécurité, toutes), `production` et `developpement` (mineures et
  correctifs). Jamais une version majeure en PR automatique (`ignore semver-major`). Chaque PR
  passe par « Vérifier avant fusion » : rien ne se fusionne seul.
- `verifier.yml`, job **« Dépendances de production (npm audit) »** : `scripts/ci-npm-audit.cjs`
  lance `npm audit --omit=dev --audit-level=high --json` ; chaque avis high/critical d'un paquet
  LIVRÉ devient une annotation `::warning` sur la PR + un résumé du job. **Non bloquant**
  (`continue-on-error`) au début ; à rendre bloquant après plusieurs passages verts. Une sortie
  illisible (registre injoignable) = « pas su », dite, jamais « rien ».
- Garde : `scripts/audit-dependances.cjs` (D1 dependabot, D2 job, D3 la vraie `analyser`
  exécutée sur la forme réelle de `npm audit --json`), 5 mutations rouges.
- `ci-controles --diff origin/main` : rien de retiré, rien de rendu non bloquant ; + l'audit
  (bloquant) et le script (non bloquant).

## Mesure du 29 déc.
- `npm audit --omit=dev` : **0 avis** (73 paquets de production). Rien à corriger en production.
- Développement seulement (non livré) : `vite` 6.4.5 **critical** (serveur de dev exposé au
  réseau, GHSA-p4f5-76q4-ffq7, corrigé en 6.4.6, correctif dans `^6`), `terser` < 5.51.3 et
  `semver` 6.x moderate. Pas montés ici (les sessions partagent `node_modules`) : la première PR
  Dependabot `developpement` les apportera.

## Gestes de Julien
- GitHub → Settings → Code security : allumer **Dependabot alerts** et **Dependabot security
  updates** (sans eux, le groupe `securite` n'ouvre rien).
