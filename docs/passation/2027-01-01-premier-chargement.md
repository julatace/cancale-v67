# 1er janvier 2027 — premier chargement : moins de fichiers, même contenu

Déjà réuni dans `claude/v21-b`. `scripts/_morceaux-reunis.cjs` regroupe les petits morceaux chargés ensemble en deux fichiers : `ouverture` (ce que tout
écran charge) et `listes` (ce que les écrans à listes partagent). La règle est décidée à la construction (0,24 s, pas de gros calcul) : un module n'entre
dans un groupe que si tout ce dont il dépend y est déjà, ou dans la page, ou dans React. Donc aucune boucle entre morceaux.

## Appareil neuf, avant → après
Écran utile, médiane de 3 passages (Chromium, 390 px, réseau bridé). D'autres bancs tournaient sur la machine pendant une partie des mesures.

| écran | réseau | avant | après | fichiers demandés à cet instant |
|---|---|---|---|---|
| Aujourd'hui | 3G lente | 36,6 s | 33,7 s | 311 → 230 |
| Achats | 3G lente | 39,5 s | 36,8 s | 337 → 260 |
| Aujourd'hui | 4G lente | 17,6 s | 16,9 s | 311 → 230 |
| Achats | 4G lente | 20,1 s | 19,2 s (18,4 à 21,4 : chevauche l'avant) | 333 → 253 |

La première image (le squelette) ne gagne rien : 6,2 → 6,3 s en 3G, 2,8 → 2,8 s en 4G.

Fichiers par écran (`budget-vitesse`, tous ≤ 275) : Annonces 259 · Achats 254 · Ventes 251 · Messages 233 · Aujourd'hui 228 · Stock 138 · E-mails 105 ·
Argent 82. Poids, tous sous le plafond, aucun plafond relevé : Annonces 2648/2680 · Ventes 2576/2690 · Achats 2659/2690 · Aujourd'hui 2533/2600 ·
Stock 2024/2130 · Messages 2487/2550 · Argent 1803/2300 · E-mails 1915/2050 Ko.

## Vérifié
- Aucun retard à la première ouverture d'un onglet préchargé : mêmes requêtes au toucher, à 0 à 4 petits fichiers près (≤ 1 Ko), et jamais `ouverture` ni `listes`.
- `audit-morceaux-reunis` vert ; une boucle ajoutée à la main dans le build le fait rougir (M4).

## Reste
- 34 à 37 s en 3G lente restent très longs : 2,3 à 2,4 Mo de code et de styles à télécharger. Le prochain gain est le poids, plus le nombre de fichiers.
- Annonces n'a que 32 Ko de marge sous son plafond, Achats 31.
