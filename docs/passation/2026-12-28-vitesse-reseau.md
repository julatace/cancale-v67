# Vitesse réseau : moins de lectures à l'ouverture et à chaque écran (28 déc., lot `vitesse-reseau`)

Julien (28 déc.) : « l'application doit être beaucoup plus rapide, c'était beaucoup trop lent hier ». La base est tombée le 27 déc., en
partie à cause de nos propres lectures (`2026-12-27-base-saturee.md`). Ce lot compte ce que l'app demande VRAIMENT à la base, sur le
build servi, et retire les lectures en double.

## Le banc : `scripts/bancs/reseau-onglets.cjs`
Le vrai build, la base inventée au volume réel (`_base-volume`, forme PostgREST : `select=`, `meta->>`, `Range`), 1512 px. Il compte, par
étape : l'ouverture (jusqu'au calme), chaque onglet visité SANS recharger (un toucher `pointerdown` puis `vrm:aller`, le geste de la barre),
le retour sur un onglet déjà vu, puis 60 s de repos. Pour chaque étape : lectures, octets, écritures, appels `/api/` (avec leur `action`),
lectures identiques dans l'étape (« doubles ») et lectures d'une adresse déjà lue avant (« relues »).
Règles exigées hors `BANC_MESURE=1` : aucune ligne lourde en `select=data` (R1), retour sur un onglet ≤ 3 lectures (R2), repos ≤ 6 (R3),
aucune erreur (R4). `BANC_EMULER=1` : quand la machine n'a pas la mémoire d'un build, la règle de partage du dépôt est posée sur un
build servi (voir « Mesuré »).

⚠️ Machine de la session : 14 Go partagés par une quinzaine d'agents ; le navigateur du banc était tué par le manque de mémoire une fois
sur deux, et aucun `vite build` du code d'après n'a abouti (tué deux fois). À rejouer sur la CI ou une machine libre :
`npm run build && node scripts/bancs/reseau-onglets.cjs` (avant : `BANC_DIST=<build d'avant>`).

## Constaté (avant, build de `37c728d07a`)
- Ouverture : **172 lectures, 3,2 Mo**, dont **13 à 17 strictement identiques** (comptes, liste noire, sites Leboncoin/Vestiaire/eBay,
  transactions 220 Ko ×2, réservations de N° ×3…) : chaque module relisait la même adresse 2 à 12 s après le précédent, hors de la
  fenêtre de 2 s du partage (`src/lecturesPartagees.js`).
- Ventes (1er toucher après l'ouverture) : **45 lectures, dont 39 déjà lues** quelques secondes plus tôt. Achats : **50, dont 32**.
  Le toucher de la barre vidait le partage (`finFond`, prévu pour « ↻ Actualiser ») : l'écran ouvert relisait tout.
- Profils Pro : une lecture PAR compte Vinted (7 comptes = 7 requêtes) en plus de la lecture partagée de tous les profils.
- Extension (scénario `audit-v18-base --mesure`) : 542 requêtes en 10 min ; registre des retraits, masquées et journal eBay relus à
  chaque liste du panneau (19 fois chacun).
- `api/` : aucune ligne lourde lue en `select=data` hors `numeroter-serveur.js` (`main` entière, mais elle est RÉÉCRITE entière juste
  après par comparer-et-échanger : nécessaire).

## Fait
1. **L'ouverture partage ses lectures** (`ouverturePendant`, `OUVERTURE_MAX_MS` = 40 s, posé à l'installation) : une lecture identique
   RÉUSSIE de moins de 30 s sert, comme pour un moteur monté en coulisses. Un échec n'est jamais gardé ; une écriture, un signal de
   l'extension, la veille qui voit la ligne écrite la retirent ; `no-store` et `signal` passent ; SON premier toucher y met fin.
2. **Changer d'écran n'est pas « Actualiser »** (App.jsx, effet sur l'écran VALIDÉ) : 8 s après le changement, une lecture identique
   réussie de moins de 30 s sert (`fondPendant(8000)`) ; mêmes gardes ; « ↻ Actualiser » (un toucher sans changement d'écran) relit.
3. **La veille retire TOUTE lecture gardée de la ligne qu'elle voit écrite** (`neuf`), plus seulement les e-mails du serveur, et prévient
   ceux qui gardent plus longtemps (magasin, mémoire courte) : une ligne écrite par l'extension d'un AUTRE appareil n'arrive pas par
   `vrm:ext` ici, l'écran réveillé pouvait relire la copie d'avant. C'est ce qui rend 1 et 2 sûrs.
4. Profils Pro : la lecture partagée (`src/lectureProfils.js`), filtrée sur le compte ; ratée ⇒ `null`, comme avant.
5. L'offre lue (`lireAbonnement`) sert 60 s à la même session (10 s avant) ; chaque geste qui en dépend relit `{ frais: true }`.
6. Extension : le tableau « Vendue → retirée sur » du panneau garde registre, masquées et journal eBay 60 s (`sbGetGarde`, vidé par toute
   écriture d'ici) ; une DÉCISION (retirer, démasquer) relit toujours. 542 → 515 requêtes en 10 min (`audit-v18-base --mesure`).

Audit : `audit-lectures-partagees.cjs --prouve` (17a-e ouverture, 18a-c veille, 4 mutations neuves rouges ; le motif de `echec-garde`,
introuvable depuis le 27 déc., remis au code d'aujourd'hui : même règle).

## Mesuré
| étape (build d'avant, 1512 px) | lectures | octets | identiques dans l'étape | déjà lues avant |
|---|---|---|---|---|
| ouverture | 172 | 3,2 Mo | 13 | — |
| Ventes, 1er toucher | 45 | 90 Ko | 0 | 39 |
| Achats | 50 | 33 Ko | 2 | 32 |

Après : PAS mesuré sur le navigateur dans cette session (build tué par la mémoire de la machine, navigateur du banc tué aussi, même en
émulation). Attendu d'après la règle : ouverture − 13 à 17 lectures (les doubles), Ventes et Achats − la plupart des lectures « déjà
lues » de moins de 30 s. Prouvé par `audit-lectures-partagees` (règle exécutée) ; à confirmer par le banc ci-dessus sur une machine libre.
Extension : 542 → 515 requêtes en 10 min (mesuré).

## Reste
- Les `POST /api/ebay` du démarrage qui ne déclarent pas leurs lignes vident tout le partage (action à lire dans le banc, colonne `/api`).
- Extension : `harvest_*_conv_*` (89 en 10 min), coffre (38), `main` (31) restent les plus lus.
- Le service `/api/` du banc (vitesse.cjs) répond une forme générique : `mode=abonnement` et `mode=proprietaire` y sont relus plus qu'en
  vrai (la réponse n'est pas « lue »).
