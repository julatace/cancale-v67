# La suite, pas à pas

## 1. Commandes Vinted (ventes, achats, argent d'un client neuf)
Contexte : `2026-12-01-commandes-panne.md`. Vinted répond 404 sur `GET /api/v2/my_orders` depuis le 23 nov.
La 5.485+ apprend la FORME de la nouvelle liste quand la page « Mes commandes » est ouverte.
1. Quand Julien dit « c'est fait », lire en LECTURE SEULE (outil SQL Supabase, projection, jamais `select=data` sur une
   ligne lourde) : la ligne `panel_formes_suivi` → `listecmd` / `listecmd2` (adresse, clés, types), et
   `harvest_{uid}_seen_urls` → `reponses` (statut vu par la page).
2. Écrire l'adaptateur dans l'extension : lire la nouvelle liste **par la page** (décision du 1er déc. : aucune
   requête directe de VRM à Vinted), la ramener à la forme attendue par `toutesCommandes`, ne jamais écraser une
   capture complète (`listePlusRiche`), « pas su » ≠ `[]`.
3. Banc qui sert la FORME lue (anonymisée, jamais de vraies valeurs dans le dépôt) et qui échoue sur 5.501.0.
4. Version > 5.501.0, zip un dossier, `EXT_ATTENDUE`, `EXT_CAPACITES`.
Si les lignes sont vides : la page n'a pas été ouverte avec la bonne version — redemander, ne rien deviner.

## 2. Favoris
Contexte : `2026-12-02-favoris-envoi.md` (0 envoi depuis 5.476 : Vinted ouvre la conversation à une adresse sans uuid ;
5.501 retrouve l'uuid dans les appels de la page, `trouverConv`).
- Si son premier envoi part : noter « confirmé » dans le récit, rien d'autre.
- S'il échoue : lui demander « Observer Vinted (10 min) » puis « Envoyer l'observation » depuis le panneau, et lire
  l'observation (lecture seule) avant de coder.
- Les PR #1596 (onglet de travail tenu) et #1622 (pause 429/403) de l'autre session touchent le même chemin : les
  rebaser au-dessus de 5.501 avant fusion.

## 3. Bordereaux A4
Contexte : `2026-12-02-bordereau-format.md`. Pas encore vu sur une vraie impression. S'il dit que c'est décalé :
demander une photo de la feuille, mesurer, ne pas toucher au chemin thermique.

## 4. Si Julien redemande du design
Charger les skills `vrm-design` et `references-design`. Peu de texte, icônes, graphiques ; captures montrées
(artifact) AVANT de fusionner un grand changement visuel.
