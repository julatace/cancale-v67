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

## Pas corrigé
- **parcours-iphone P5, « arrière-plan » 300 → 354** : pas reproduit. Rouge dans 1 journal WebKit sur 4 ; stable sous Chromium, sur le parcours entier,
  hauteurs des blocs relevées à chaque image. Un bloc de 54 px arrive au-dessus de la liste de Ventes, on ne sait pas lequel. Le banc le nomme
  maintenant au prochain rouge (« arrivé : … · parti : … »).

## Vus, hors de la zone
- `reperes-fixes` **plat_ebay · retour** : « Commandes » 61 → 54 (7 px) sous Chromium, identique avant cette branche.
- `audit-revue-argent-resume` **R2** : déjà rouge sur `claude/v21-b` (l'écriture de `recu = …` dans `ArgentMoisV2` a changé).
