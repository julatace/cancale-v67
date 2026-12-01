# 1er déc. 2026 — Codes et QR des colis à retirer, hors ligne et chiffrés (lot `claude/retraits-hors-ligne`)

Validé par Julien le 1er déc. : codes et QR des colis à retirer disponibles SANS réseau sur iPhone (service worker + copie
locale chiffrée par compte, effacée à la déconnexion, mêmes règles que `copieLignes`), avec « vu à hh:mm » ; banc en mode
avion simulé.

## Ce qui existait (et reste)

- Ma journée hors ligne (21 oct.) : la photo `vrm_hl_photo_{uid}` (colis à envoyer, à retirer avec codes et QR), écrite
  après une lecture COMPLÈTE seulement ; « dernier état du 6 nov. à 17:36 » ; plus de 12 h ⇒ « vérifie au comptoir ».
- Les QR hébergés gardés par le service worker (`/hl-qr`, réserve `vrm-hl-qr`), réchauffés en ligne.
- Les codes gardés (G9, `vrm_codes_hors_ligne`) montrés quand la base ou le réseau manquent ; le comptoir (`Guichet`).
- **Mais** ces deux copies étaient EN CLAIR dans le stockage de l'appareil.

## Ce qui change

- **Le coffre** (`src/coffreHorsLigne.js`) : les deux copies sont chiffrées AES-GCM 256 avec une clé PAR COMPTE, non
  extractible (le navigateur s'en sert, personne ne peut la lire), rangée dans IndexedDB `vrm-coffre` ; IV neuf à chaque
  écriture ; la valeur porte le compte (`u`) et elle est vérifiée. Ouvrir le coffre d'un compte efface les clés de tout
  autre. Les écrans gardent leur lecture synchrone (`stockageCoffre(uid)`, mémoire déchiffrée, `vrm:coffre` quand c'est
  prêt — quelques ms) ; d'ici là, rien n'est affirmé (ni « aucune copie »).
- **Déconnexion / changement de compte** : `wipeLocalData` retire les valeurs (`vrm_*`) ET appelle `effacerCoffre`
  (mémoire + base IndexedDB entière). La réserve des QR (`vrm-hl-qr`) partait déjà.
- **Une copie d'avant, en clair** : reprise une fois si elle est de CE compte (la liste des codes sans `uid` aussi, la
  règle d'avant), puis réécrite chiffrée ; celle d'un autre compte est retirée sans être lue.
- **Sans WebCrypto ou IndexedDB** : RIEN n'est gardé (jamais un repli en clair) ; en ligne tout marche.
- **Le bloc des codes gardés** (`BlocCodesHorsLigne`) : « Tes codes de retrait » · **« vus à 14:05 »** (ou « vus le 30 nov.
  à 14:05 »), « Gardés sur cet appareil, chiffrés » ; chaque code avec **son QR** quand la photo de Ma journée l'a gardé
  (même colis, par SON identité `id` ; image `data:` ou réserve `/hl-qr`), sinon « QR pas gardé ici — donne le code » ;
  textes par `tr()` (5 langues) ; plus d'emoji ni d'orange pour deux codes.

## Preuves

- `node scripts/audit-coffre-hors-ligne.cjs --prouve` (vraie WebCrypto de Node, IndexedDB simulée) : jamais en clair,
  relu à l'identique, autre compte refusé, effacé ⇒ « pas su », reprise d'une copie en clair, pas de repli en clair, les
  écrans passent par le coffre. 3 mutations ⇒ rouge (la vérification `u === uid` est une 2e barrière : sans elle la clé
  de l'autre compte refuse déjà — pas de mutation possible, dit dans l'audit).
- Banc `codes-hors-ligne.cjs` (390 et 1512) : phase 1 copie chiffrée (ni code ni lieu en clair), phase 2 base injoignable,
  phase 3 **mode avion** (`setOffline`, app rouverte par le service worker) : code lisible et « vus à hh:mm », phase 4
  changement de compte : ni la copie, ni sa clé, ni le code.
- Bancs portés sur la RÈGLE (ils lisaient la copie en clair) : `hors-ligne`, `hors-reseau`, `mode-depot`,
  `preparer-relais`, `retirer-nom-paire` — relecture par la clé du compte (`scripts/bancs/_coffre.cjs`).

## ÉTAT À LA REPRISE

Voir la PR du lot. Geste de Julien : aucun (la copie se rechiffre seule à la première ouverture). À essayer sur SON
iPhone : ouvrir VRM en ligne une fois, puis mode avion ⇒ Achats › À retirer.
