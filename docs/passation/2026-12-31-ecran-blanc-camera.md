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

## Mesures

- **Bande de quinze photos de 12 Mpx** : 731,6 Mo décodés avant, 2,6 Mo après (banc `appareil-suite`, F ; Chromium et WebKit).
- **Le « petit carré »** reproduit : la caméra change de taille en s'allumant ⇒ trois boîtes vues avant (844 × 844, puis l'image étirée, puis la bonne),
  une seule après (banc `scanner-plein-ecran` D, vert sous WebKit, le moteur de l'iPhone).
- **Pas de fuite** sur quatre tours de huit écrans (base de volume inventée, CI, `memoire-parcours`, build de cette branche) : tas 98 → 102 → 102 → 102 Mo,
  nœuds 27 155 aux quatre tours, écouteurs 7 294. L'app garde environ 26 000 nœuds d'écrans déjà vus : un plafond, pas une fuite. Le tas passe
  de 39 à 98 Mo au premier tour. Essai sur la copie réelle : coupé par la machine au premier tour (57 → 137 Mo sur cinq écrans), pas conclu.
- Les images décodées ne sont pas mesurées de façon fiable (le banc sert des photos de 800 × 1060 partout, le vrai site des tailles variées).
- **Démarrage** : 211 lectures sur la copie réelle, 21 identiques ; 232 sur la base inventée, 49 identiques. Liste donnée au lot vitesse.

## Trouvé en passant le banc sous WebKit (1er janv.)

- **Des photos prises à la suite se perdaient** (12 touchers, 8 photos) : la liste était recopiée de l'état pendant un rendu, et un toucher rend
  l'écran avant la photo qui vient d'arriver. La référence fait foi (Studio, Rafale, Atelier). Après : 12 sur 12 sous WebKit.
- Les prises sont gardées en octets, plus en Blob : WebKit annule l'écriture d'un Blob en navigation privée (sonde hors de l'app).
- Une prise dont le capteur et l'image de la caméra ratent est refaite sur la vidéo ; l'attente de la première image passe de 6 à 10 s (précaution).
- Limite des bancs : leur WebKit ne rend plus d'image d'un 2e flux de canvas dans la même page, même hors de l'app. Rouvrir la caméra deux fois
  n'est donc prouvé que sous Chromium. À essayer sur l'iPhone.

## Reste

- À essayer sur l'iPhone de Julien : c'est la seule preuve qui manque.
