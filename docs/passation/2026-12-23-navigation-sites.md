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
- Étape 2 (coque) : faite (à vérifier sur captures).
  - `App.jsx` : `NAV_ESPACE` (gestes partagés : entrer, revenir, Plus), `entreeNiveau1`, `BottomBar` (barre du niveau ou de l'espace :
    `data-barre-n1` / `data-barre-espace`, `data-barre-ids`), `LateraleNative` (tête = SA barre ordi + Messages ; dans un espace
    `data-lat-espace`, « ‹ · pastille · nom », onglets du site, son Plus), `TeteNative enEspace` (ni rond Menu ni grille ni retour
    vers le Menu dans un espace : le « ⋯ » de la tête de l'espace les porte), `AppCoeur` (espace calculé à chaque rendu,
    `poserEspacePage`, barres `useBarres(OUTILS_BARRES)`, page « Plus » collante, dernier écran du niveau 1, glisser du bord,
    `espace_<site>` ⇒ l'espace), historique (`vrmZone`, `vrmEspaceDepuis` : même espace ⇒ remplacer, niveau 1 → espace ⇒ empiler).
  - `ongletMessagesVisible()` d'App est la règle d'espaces.js (le rond Messages se retire dans un espace qui a l'onglet Messages).
  - Messages Vinted : la zone (conversations / favoris) est publiée par l'écran (`window.__vrmMsgZoneEspace`, `vrm:msg-zone`
    detail.espace) et posée par la barre (`vrm:msg-zone-poser`).
  - Liens profonds : rien à recâbler — l'espace se DÉDUIT de l'écran (`?tab=plat_ebay&section=offres` ⇒ eBay · Offres, banc E5).
  - Barre : `nav` + `aria-current` (le contrat de `BarreOnglets`, gardé ; la spec disait `tablist`).
  - CLAUDE.md §3 « Onglets de site » remplacée (l'ancienne ligne, telle quelle, à la fin de `historique-interface-stock.md`) ; la
    rangée « … » de §8 déplacée telle quelle dans `historique-vinted-extension.md` (CLAUDE.md 58,6 Ko).
  - Banc `scripts/bancs/navigation-sites.cjs` (N1, E1–E6, C1, Z ; 5 profils).
  - Rouges trouvés NON dus à ce lot (identiques sur la base f8c9f46) : `audit-onglets-d` C3 (rangée abonnement) ; doublons
    `offres-finales` / `kops-retour-a-faire` dans `src/nouveautesLangues.js` (avertissement du build, venus de la branche archi).
- Étape 3 : réglages par site faits en étape 1 ; restent pastilles + filtre « Seulement sur… » (composant `RangeeArticle`).
- Étape 4 : « Modifier la barre » (la feuille ; le « Plus » de l'espace n'a pas encore la rangée), « Publier aussi sur… » + arc.
- Étape 5 : un banc par ligne du tableau.

## Bancs d'avant qui jugent la règle du 19 déc. (à adapter, la décision a changé)
`barre-sites-prouves` (S1 « la barre est toujours Aujourd'hui · Annonces · Ventes · Achats · Argent »), `onglets-choix`, `onglets-v3`,
`messages-partout` (le rond sur les 5 écrans de la barre), `barre-onglets` : à relire un par un — ce qui jugeait l'ANCIENNE barre se
réécrit sur la nouvelle règle, jamais supprimé.
