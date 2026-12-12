# 12 déc. 2026 · Les pop-up comme une notification d'iPhone (notifs-iphone)

Julien, 12 déc. au matin : « Et pour les pop-up, ce n'est pas du tout les mêmes que d'habitude. On n'avait pas du tout mis
ça en place, donc je ne suis pas content. Le robot, ce n'est pas du tout ce que je veux. Les pop-up ne sont pas comme ça
d'habitude. C'est un peu comme quand je reçois un message. »

Branche `claude/notifs-iphone-12dec`.

## Ce qu'il voyait (avant)

- **La ligne du robot** (`src/conseils/LigneConseil.jsx`, lot robot-conseiller, PR #1964, 11 déc.) : une barre sombre
  arrondie, RÉSERVÉE en tête de chaque écran (60 px au téléphone, 52 px à l'ordinateur), la tête du robot de l'extension
  (`src/robot/Robot.jsx`, dessin recopié de `vrm-capte.js`), un point, la phrase (« Le premier colis à envoyer part au plus
  tard demain. »), un chevron, « +1 », ✕. Elle restait là tant que le conseil était vrai.
- **Le retour d'une action** (`src/retourAction/RetoursAction.jsx`, ext. 5.599, 11 déc.) : le robot et une bulle de parole
  en bas de l'écran.
- **La demande de factures** (`src/facturePro/DemandeFactures.jsx`, 11 déc.) : le robot en tête du dialogue.
- « D'habitude » : les pop-up passagers de l'app passent depuis le 3 déc. par UNE file, l'île du haut (`src/natif/Ile.jsx`,
  `ile.js`, lot popups-beaux, puis decisions-expliquees du 11 déc. : « des petits pop-up en haut, comme les notifications
  d'iPhone »). Et l'aperçu des notifications de Réglages → Notifications (`vrm-notif-bulle`) dessinait déjà une notification
  d'iPhone : icône VRM, « VRM », « maintenant », titre, corps.

## Ce qui change

- **La file de l'île garde tout son comportement** (une à la fois, minuterie retenue sous le doigt/la souris/le focus,
  balayer vers le haut ou de côté, Échap, toucher = ouvrir, groupe dépliable, appui long, gestes éteints par `peutAgir`,
  `attendre` une feuille). **Son dessin devient celui d'une notification d'iPhone** : carte arrondie (22 px), translucide
  (sombre : `rgb(30 30 33 / .78)`, clair : `rgb(242 242 244 / .8)`, flou du dessous), qui DESCEND du haut ; l'icône de VRM
  (`/vrm-icon-v5-96.png`) à gauche — ou la photo de l'article / l'initiale avec l'icône de VRM en pastille ; « VRM » et
  « maintenant » en petit gris ; le titre en gras (`t0` s'il existe, sinon `t1`), une ligne (`t1`, sinon `t2`). Au
  téléphone : toute la largeur moins 8 px ; à l'ordinateur : 380 px en haut à droite (comme macOS). Plusieurs en file :
  les bords des suivantes dépassent sous la carte (la pile d'iOS). Plus de capsule ni de pilule. Mouvement réduit : un
  fondu, rien ne glisse. La petite carte d'un travail en cours (`compact`) n'a pas d'en-tête.
- **Le robot qui conseille ne dessine plus rien dans l'écran.** Le moteur, les règles, les sources, « une seule voix » avec la
  note de Ventes ne changent pas. Ce qu'il a à dire part comme UNE notification (un conseil) ou UN groupe
  (« 2 notifications », dépliable, une ligne par conseil), **une fois par fait** : dite = écartée dans la mémoire synchronisée
  `vrm_robot_conseils` (elle ne revient que si son fait change, jamais le jour même), plus une mémoire de session. 1,2 s de
  calme d'abord, pour grouper ce qui arrive ensemble. Toucher = le geste du conseil (`allerTrancher`). Titre par règle
  (`rc.titre.*`, cinq langues). Il ne reste dans l'écran qu'un repère invisible de hauteur 0 (`data-robot-ligne`,
  `data-robot-etat`, `data-robot-ids`, `data-robot-dit` pour la bulle d'accompagnement). « Tout est à jour » / « Pas encore
  tout lu » ne sont plus dits (une notification ne dit pas qu'il n'y a rien).
- **Retrouver un conseil après son départ** : chaque règle consomme ce qu'un écran ou la cloche dit déjà (colis à envoyer →
  Ventes « À envoyer », colis à retirer → Achats, N° en double / vendu en ligne / URSSAF → la cloche, « ventes pas relues »
  → la note de Ventes, extension → le dialogue « Mets ton extension à jour »). Aucune entrée neuve n'a été ajoutée à la cloche.
- **Le retour d'une action** : la même notification en haut (icône VRM, « VRM · maintenant », titre en gras, l'état réel) ;
  réussi : part seul ; échec : reste jusqu'à son geste ou ✕ (inchangé). L'humeur reste une donnée (`data-retour-humeur`).
- **La demande de factures** : l'icône de VRM à la place du robot.
- **Supprimés** : `src/robot/Robot.jsx`, `robot.css`, `dessin.js`, `scripts/recopier-robot-extension.cjs`. `src/robot/ici.jsx`
  garde `PlaceRobot` (repère de hauteur 0) et `reserveRc` (vide).
- **Non touché** : l'extension (son robot en bas à gauche sur vinted.fr, `vrm-capte.js`, et son île `VRM_UI.ile`). Julien
  parlait de l'app ; s'il parlait aussi de l'extension, c'est un autre lot.

## Preuves

- Nouveau banc `scripts/bancs/notifs-iphone.cjs` (vrai build, base inventée, 390 tactile et 1512, clair et sombre) :
  N1 carte en haut, icône VRM, « VRM » + « maintenant », titre gras + ligne, cibles ≥ 44 ; N2 translucide + flou, arrondie,
  largeur ; N3 aucune tête de robot (Ventes, Ma journée) ; N4 aucune place réservée ; N5 part seule ; N6 glisser vers le
  haut ; N7 toucher ⇒ l'écran du geste ; N8 dite une fois ; N9 mouvement réduit. **57/57** ; sur le build d'avant : 2 OK / 27 KO.
- `audit-robot-conseiller` : le contrôle « robot recopié de l'extension » est remplacé par « aucune tête de robot dans
  l'app » (+ sa mutation) ; 14/14 mutations rouges.
- `audit-decisions-expliquees` : A8 et la mutation « n° de suivi affiché d'emblée » suivent le nouveau rendu (`Textes`) ;
  58 verts, 26/26 mutations.
- Bancs portés honnêtement : `ile-dynamique` (I1, I2, I5, I6 jugent la carte translucide, sa place, l'icône VRM ; I7
  l'extension inchangé) 42/42 ; `retours-app` (place en haut, icône VRM et en-tête, humeur par la donnée).
- Retiré : `scripts/bancs/robot-conseiller.cjs` (jugeait la ligne, sa place réservée, « Pas maintenant », « Tout est à
  jour » — tout cela n'existe plus ; « dite une fois » et « aucune place » sont dans notifs-iphone).
- Inchangés et verts : `ventes-une-voix` (28), `decisions-expliquees` (92), `espace-demo`, `onglets-v3`.
- Captures : `captures-12dec/notifs/` (avant/après, 390 et 1512, sombre et clair).

## Pas vérifié

- Sur un vrai iPhone (Safari) : le flou du dessous (`backdrop-filter`) et le glisser au doigt réel.
- La notification d'un conseil SEUL touchée (le banc touche un groupe, puis une ligne) ; le geste de chaque règle.
- Un retour d'action et une notification du robot au même moment : ils peuvent se poser au même endroit (la notification
  de l'île passe au-dessus).
- La pastille de l'icône dans le banc `ile-dynamique` (page esbuild sans `public/`) : l'image n'y est pas servie.

## Revue des captures (12 déc., avant de montrer à Julien)

Trois défauts vus sur les captures de da5cb38, corrigés :

1. **On lisait à travers la carte** (l'icône de la tête derrière « maintenant », le fantôme de Ma journée sous le groupe) :
   fond à 96 % (clair `rgb(242 242 244 / .96)`, sombre `rgb(30 30 33 / .96)`) + flou 40 px, la pile et le retour d'action
   pareils. Mesuré sur la capture : 3 niveaux de gris d'écart entre le fond et ce qui est dessous (illisible).
2. **Le groupe redisait la 1re ligne** (« 2 notifications » · « Des colis attendent… ») : replié, sa ligne NOMME les articles
   (« Colis à envoyer · Prix d'achat manquants ») ; déplié, chaque article tient sur UNE ligne, « … » au besoin.
3. **À l'ordinateur, la carte couvrait la cloche** : elle se pose sous la ligne de titre (`top: var(--n-ile-sous-tete, 132px)`),
   le retour d'action aussi.

Banc `notifs-iphone` : N10 (fond ≥ 90 %, flou ≥ 30 px, la carte au-dessus de tout), N11 (groupe replié ≠ 1re ligne et nomme
chaque article ; déplié, une ligne chacun), N12 (pas sur la cloche à 1512) — sur da5cb38 : 7 rouges (N10 ×2, N11 ×4, N12) ;
après : 71/71.

La CI de da5cb38 a aussi trouvé, corrigé ici :
- `audit-style-vintex` S4 : « VRM » forcé en capitales (`text-transform`) — retiré (le mot est déjà en capitales) ;
- banc `accessibilite` à 1512 : `label-content-name-mismatch` sur le bouton de l'île — son nom reprend maintenant le texte VU
  (« VRM maintenant · titre · ligne… », `nomAccessible`) et les morceaux sont séparés par de vrais espaces (sinon
  « VRMmaintenantColis… ») ; contraste du gris secondaire en clair (4,45) : `.62` → `.68`.
- `ile-dynamique` I3/I4 à 1512 : la souris laissée après le balayage se trouvait là où se pose la suivante (sous la cloche) ;
  la souris dessus TIENT la carte (voulu, comme macOS) : le banc retire la souris. Une nouvelle île repart aussi sans tenue
  de souris héritée.

## Après l'accord de Julien : la fusion et les bancs de la CI (12 déc.)

- **À l'ordinateur, la carte se pose EN HAUT AU CENTRE de la zone de contenu** (la place de l'île depuis le 3 déc.), plus
  sous la cloche : à 132 px elle couvrait le filtre « Comptes » de Ventes (banc `comptes-securite` rouge). Ni la cloche ni
  les actions de droite ne sont couvertes (N12 vert). Le retour d'action aussi.
- **Les conseils en notification couvraient le haut de l'écran dans des bancs qui ne les jugent pas** (`studio-photo`,
  `statut-fiscal`, `iphone-reprise`, `comptes-securite`) : crochet de banc `window.__vrmBancSansConseils` (comme
  `__VRM_BANC_PLANTE`), posé par `_porte-banc.cjs` sauf `BANC_CONSEILS=1` (notifs-iphone, ventes-une-voix, espace-ebay le
  posent). Et `scripts/bancs/_ile-ecarter.cjs` : avant de toucher une cible qu'une carte couvre, le banc la renvoie d'un
  glisser (le geste de l'app) — utilisé par `_fsc.cjs`, `iphone-reprise`, `comptes-securite`.
- **`budget-vitesse`** : la ligne `vrm_robot_conseils` lue deux fois au démarrage (« dite une fois » écrit seul et relisait
  avant d'écrire) : la 1re tentative de comparer-et-échanger part de la ligne déjà lue (`MEM.ligne`, avec sa `rev`) ;
  périmée ⇒ la base refuse, la tentative suivante relit.
