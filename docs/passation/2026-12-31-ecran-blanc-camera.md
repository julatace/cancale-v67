# 31 déc. 2026 — l'écran blanc après l'appareil photo, et la caméra dans VRM (`claude/v19-blanc`)

Julien (iPhone, VRM sur l'écran d'accueil) : « ça me demande à chaque photo “Utiliser la photo”… j'ai essayé de revenir en arrière, ça m'a
amené sur un écran blanc ». Puis, le scanner : « ça fait un petit carré, après ça zoome, ça fait un gros carré dégueulasse ».

## Ce qui est prouvé, ce qui est supposé

- **Prouvé par le code** : au téléphone, chaque photo ouvrait l'appareil d'iOS (`<input capture>`, règle du 12 déc.). La page passait derrière à
  chaque prise, et rien ne chargeait à ce moment-là (41 s sans requête, relevé réseau).
- **Prouvé** : un écran ENTIÈREMENT blanc n'est pas dessiné par VRM. L'app et son document sont noirs dès le thème sombre ; une erreur de
  l'app laisse du noir ou l'écran d'erreur. Le blanc est celui d'une vue web sans page.
- **Supposé, pas prouvé** : iOS a vidé la page pendant que son appareil photo était ouvert. Cela colle (aucune erreur, aucune requête, puis deux
  relances), et des rapports publics décrivent des pages d'écran d'accueil qui reviennent vides de l'appareil photo (WebKit 202884, 206219,
  178123 ; forum Apple 11854). Aucun iPhone ici pour le reproduire. Aucune limite de mémoire officielle d'Apple n'a été trouvée.
- La correction ne dépend pas de cette supposition : l'appareil d'iOS n'est plus ouvert pour les photos d'un article.
- Les trois derniers démarrages (17:51:36, :44, :57) : « Voir comme » recharge bien l'app à chaque choix (`src/abonnement/voirComme.js`).

## Ce qui a changé

1. **La caméra est dans la page, téléphone compris** (`src/atelier/camera.js`, `Studio.jsx`, `enAttente/Rafale.jsx`, `StudioPhoto.jsx`) : un
   toucher = une photo, à la suite ; revoir, retirer, « Reprendre » une photo à sa place ; « Terminé » attend la dernière. Caméra refusée ou
   absente ⇒ dit, et « Choisir dans mes photos » (plusieurs). Plus aucun champ `capture` pour les photos d'un article.
   ⚠️ **Remplace la règle du 12 déc.** (« jamais de flux au téléphone », pastille rouge). iOS affiche son témoin pendant la prise : aucune page ne
   peut l'ôter. Il s'éteint en quittant.
   Les photos UNIQUES (ticket, dépense, carton, message, recherche par photo, rangement) passent aussi par ce viseur : une règle posée une fois
   (`src/atelier/appareilPartout.js`), une prise, rendue au même champ.
2. **Qualité** : la photo du capteur (`takePhoto`) quand le navigateur la donne, sinon l'image de l'aperçu (1440 × 1920 au moins demandés). VRM
   envoie une copie de 1200 px : rien n'est agrandi. (Vinted ne publie pas de taille minimale ; rien trouvé.)
3. **Rien de perdu** : chaque prise est rangée tout de suite sur l'appareil, une ligne par photo (`reprise.js` réécrivait toute la série à chaque
   prise) ; aussi depuis « Créer une annonce » et eBay (`ViseurGarde`). Une bande encore vide n'efface plus la séance d'avant.
4. **Mémoire** : les cases montraient la photo entière (4032 × 3024 = 48,8 Mo décodés chacune). Elles montrent une copie de 240 px
   (`miniature.jsx`). Chaque canvas de prise est vidé.
5. **Une seule taille à l'allumage** (`src/imageStable.js`) : scanner, scanner de bordereau, inventaire, dépôt, studio. L'image reste noire tant que sa
   taille n'est pas définitive ; l'attente du scanner est noire et plein écran (plus la petite pastille « Ouverture… »).
6. **Filet** : fond sombre avant le premier script ; « Recharger » revient après 15 s si le démarrage n'aboutit pas (il était caché sous la forme
   de la coque) ; **une page tuée se compte** au démarrage suivant (`src/pageMorte.js`, journal des plantages, origine `page-morte` : écran,
   durée, nombre d'éléments et de photos, appareil ouvert ou non ; aucun contenu personnel ; app installée seulement ; pas de notification).

## Reste

- À essayer sur l'iPhone de Julien : c'est la seule preuve qui manque.
