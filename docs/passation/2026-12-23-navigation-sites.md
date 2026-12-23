# 23 déc. 2026 — Navigation « comme Boursorama » : les espaces de site

Décision de Julien (23 déc., « Vas-y, c'est incroyable ») : spécification, table des cas et plan en 5 étapes dans
`docs/passation/2026-12-23-vinted-ebay-archi.md` §6 (branche `claude/vinted-ebay-archi-23dec`). Maquettes validées :
`.banc-archi/shots/bourso/` (source `maquettes/bourso.html`, jetons `--page #0B0B0D`, `--carte #17171A`, teal Vinted `#5EC8CF`,
eBay `#8FA8D6`, filet = dégradé 2 px, pastille 10 px).

Branche : `claude/navigation-sites-23dec` (worktree `/home/user/wt/navigation-sites`).

## ⚠️ Base de la branche (écart à la consigne « depuis origin/main »)
Les trois branches à fusionner (`vinted-ebay-archi`, `design-partout`, `messages-complet`) descendent de `claude/train-app-6-23dec`,
qui n'est pas encore dans `main` (extension 5.771 sur main, 5.772 sur le train ; ~40 conflits, dont des zips et un numéro
d'extension à inventer). La branche part donc de `origin/claude/vinted-ebay-archi-23dec` et fusionne les deux autres (vrais
`git merge`, conflits CLAUDE.md / nouveautes résolus par union). Elle porte le train 6 : c'est le train qui amènera `main`.

## Les 5 points « à trancher » (recommandations appliquées, le coordinateur les présente à Julien)
1. Barre personnalisée SÉPARÉMENT au téléphone et à l'ordinateur (`vrm_barres` : `tel` / `ordi`).
2. « + » au niveau 1 et en bas de la colonne ; dans un espace, prérempli sur ce site.
3. Messages au niveau 1 : pas par défaut, ajoutable (`N1_AJOUTABLES`).
4. Leboncoin et Vestiaire : un espace chacun dès qu'ils sont ouverts et prouvés.
5. eBay `#8FA8D6`.

## Les pièces
| fichier | rôle |
|---|---|
| `src/navigation/espaces.js` | règles pures : sites du niveau 1, barres par défaut, onglets et « Plus » de chaque espace, espace de l'écran courant (`espaceCourant`), barres personnalisées (`vrm_barres`, `barreDe`, `poserBarre`), remplacer/empiler l'historique (`entreeEspace`), rond Messages (`ongletMessagesVisible`), dernier onglet (`vrm_espaces_dernier`) |
| `src/navigation/reglagesSites.js` | les réglages PAR SITE (chaque rangée à un seul endroit, aucune clé perdue) + la demande « ouvrir les réglages de ce site » |
| `src/navigation/EspaceUI.jsx` | dessin : bandeau de l'espace (‹, pastille, autre site, ⋯), feuille « Plus », glisser du bord |
| `scripts/audit-reglages-sites.cjs` | R1–R5 + `--prouve` (5 mutations) |
| `src/i18n/langues/*/espaces.js` | textes `esp.*`, 5 langues |

## État
- Étape 1 (règles + réglages par site) : faite. `audit-reglages-sites --prouve` vert (R4 : `Reglages.jsx` filtre les rangées de site
  du général et les rend dans `site-<site>` ; Paramètres → Plateformes porte « Réglages Vinted › / Réglages eBay › »).
- Étape 2 (coque) : en cours.
