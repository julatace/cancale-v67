# 1er janv. 2027 — WebKit : le flou animé, et trois écrans qui bougeaient (`claude/v19-bancs-3`)

**WebKit s'installe ici** : `PLAYWRIGHT_BROWSERS_PATH=<dossier> npx playwright install webkit`, puis `npx playwright install-deps webkit`.

| quoi | cause | correction | preuve (WebKit) |
|---|---|---|---|
| L'onglet tombait | le flou ANIMÉ de l'île du haut (`src/natif/ile.css`) | plus aucun filtre animé (31 endroits), l'opacité et 4 px ; `audit-filtre-anime` | flou remis seul : 10 chutes en 4 passages ; sans : 0 |
| Aujourd'hui au retour, −42 px | quitter la page coupe une lecture, un compte devient « pas lu » une image, et `PlaceGardee` rangeait cette hauteur pour la fois d'après | hauteur rangée après 1,2 s sans changer | avant 2 rouges sur 3, après 0 sur 3 |
| Stock au retour, +68 puis −68 px | « Doublons pas vérifiés » dit pendant la lecture | dit une fois la lecture finie, ou après 20 s | avant rouge, après vert (base à 150 et 600 ms) |
| Argent neuf, +16 px | l'écart passait à deux lignes en arrivant | une ligne, coupée par « … » | texte élargi : avant rouge aux mêmes positions qu'en CI, après vert |
| tout-imprimer T | LE BANC : il lisait le dernier PDF préparé, parfois celui d'une seule rangée | il lit tous les PDF, et refuse une page muette | 51 sur 51 |
| Paramètres, 2,3 à 3,3 s | une soixantaine de panneaux cachés montés à l'arrivée | montés à l'ouverture (`src/parametres/monterPanneau.js`, `audit-parametres-demande`) | CI : 838 ms |

WebKit pour Linux n'est pas Safari d'iPhone : la chute n'a pas été vue sur un vrai appareil.

Reste rouge, contrôle gardé : Ventes neuf, 35 px (le squelette ne connaît pas la taille du premier groupe).
