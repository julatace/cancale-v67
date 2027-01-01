# 1er janvier 2027 — les rouges WebKit de l'iPhone (branche `claude/v21-webkit`)

Partie de `claude/v21-b`. WebKit ne peut pas être installé dans ce conteneur : chaque cause est reproduite et prouvée sous **Chromium** (390 px,
processeur ralenti), avec le même défaut et la même valeur que dans les journaux WebKit de la CI. La CI WebKit reste à relire. Aucun seuil changé.

| rouge de la CI | cause | correction | avant → après |
|---|---|---|---|
| compta · neuf : tout descend de 16 px | « +5 255 % vs 1–29 nov. » passait à la ligne : sa pastille verte perdait 12 px en marges intérieures, la lecture n'avait réservé qu'une ligne | la pastille déborde de ses propres marges (`src/argent/quatre.css`) : son texte s'aligne sur « 65 ventes » | +16 px → 0 |
| ventes · neuf : 5e rangée du squelette à 789 au lieu de 824 | la rangée était dessinée sous la barre du bas, invisible ; un en-tête de groupe la déplace et rien ne permet de le savoir avant la lecture | une rangée ajoutée au squelette commence au-dessus de la barre, d'après la hauteur de l'écran (`audit-demarrage-titres` → `public/demarrage-titres.js`) | rouge → vert |
| messages · retour : « Mise à jour… » saute de 12 px | la copie d'écran se montre deux fois (avant l'app, puis dans l'app) et chacune cherchait sa ligne | la ligne de la première est gardée pour cette copie (`src/CopieEcran.jsx`) | reproduit sur Achats : 274 → 501, puis 0 |
| achats · retour : « Saint Malo » et « Trajet » se recomposent | la copie était peinte sans la feuille de style de son écran : avant l'app, un délai dépassé comptait pour « prête » ; dans l'app, rien ne vérifiait | `peindreCopie` exige les feuilles ; l'app attend `feuillesPosees` (`src/copieEcran.js`), la forme de l'écran tient la place | 14 repères déplacés → 0 |

Nouveau profil du banc `reperes-fixes` : `retour-lent` (Achats rouvert, ses feuilles retenues 2,2 s). Rouge sur le code d'avant, vert ici.

## Position au retour : « vente-retour » 260 → 42
Deux défauts, tous deux sur une machine lente :
- **App** : la position de l'écran quitté n'était connue que par l'événement `scroll`. S'il n'est pas encore remis quand l'écran suivant arrive, elle
  passait pour un « aller à » : pas de remise en haut. Un écran arrivant de 832 px (790 visibles) la ramène à 42. `AvantDefilement` (`src/App.jsx`)
  lit la position juste avant que React remplace l'écran. Banc `defilement-navigation` **N8** : 266 avant, 0 après.
- **Banc** : `parcours-iphone` partait dès que l'onglet était allumé, avant l'écran : il défilait l'écran d'avant, puis comparait deux écrans. Il
  attend maintenant les vraies lignes de Ventes, et P10 compte ce temps. Seuil inchangé (40 px).

La liste elle-même ne perd pas sa place quand on ouvre une vente puis revient : 260 → 260, processeur ×1 et ×6, base et morceaux retenus 1,5 à 5 s.
Non prouvé sous WebKit : que le rouge de la CI suive exactement cette séquence (les valeurs concordent).

## « Relancer » introuvable au ralenti (`favoris-depuis-vrm`, processeur ×5)
Le défaut est dans le banc, pas dans l'app. Après Échap, la feuille « ⋯ » reste dans la page le temps de sa sortie (430 ms au ralenti) ; le banc la croyait
ouverte et ne touchait jamais « ⋯ » (aucun clic dans la trace). Il ignore maintenant une feuille en sortie. `BANC_CPU=5` : 1 rouge avant, 24 verts après.
La piste du retour d'historique en retard est écartée : vrai toucher sur « ⋯ » pendant la sortie, processeur ×1 et ×5, avec ou sans fil bloqué 1,5 s
juste après `history.back()` ⇒ la feuille s'ouvre et reste ouverte (4 cas sur 4, Chromium). L'app n'est donc pas changée.
Le premier passage attend aussi des rangées peintes (texte visible), plus seulement présentes.

## Pas corrigé
- **« arrière-plan » 300 → 354** : pas reproduit. Même départ trop tôt du banc, corrigé aussi ; si le rouge revient, le banc nomme le bloc de 54 px.
- Défiler pendant la demi-seconde où l'image d'attente d'un écran est montrée : ce défilement est perdu, l'écran s'ouvre en haut.

## Vus, hors de la zone
- `reperes-fixes` **plat_ebay · retour** : « Commandes » 61 → 54 (7 px) sous Chromium, identique avant cette branche.
- `audit-revue-argent-resume` **R2** : déjà rouge sur `claude/v21-b` (l'écriture de `recu = …` dans `ArgentMoisV2` a changé).
