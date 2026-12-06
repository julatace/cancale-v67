# 29 nov. — offres-objectif rouge au hasard en CI : le service worker perdait ses réponses

## Le constat

Le job CI `ecrans (offres-objectif)` (`.github/workflows/reprise-chantiers.yml`) tombait au hasard sur des PR qui ne
touchaient pas ses écrans (jobs 141326524244, 141349346027, 141377896265), vert en local 3 fois sur 3 :

- « A. objectif — locator.waitFor: Timeout 30000ms » en attendant `[data-argent-vue="resume"]` (deux fois, une fois
  `[data-tache="achats"]`), puis l'assertion de Statistiques qui en dépend ;
- « C. questions eBay — locator.waitFor » en attendant `[data-fil="ebay:principal:q4"]`.

Toujours la PREMIÈRE attente après un `page.goto`, jamais la même : l'écran ne venait pas du tout (30 s), alors que
chaque ouverture prend 3 à 4 s en CI. Ce n'était donc pas de la lenteur.

## Reproduire

- Processeur freiné ×6 (CDP `Emulation.setCPUThrottlingRate`) : vert. 4 copies en parallèle, Chrome 158 (celui du
  conteneur) : 8/8 verts. Ni la charge ni la vitesse.
- Avec le Chrome de la CI (Playwright 1.61.1 ⇒ chromium-1228, Chrome 149) : 3 rouges sur 16, et un diagnostic posé
  au moment de l'échec : le service worker contrôlait la page, et soit « Ouverture de VRM… Ça prend plus de temps »
  (index / react pas chargés), soit « Mettre à jour VRM — une nouvelle version est en ligne » (aucune n'était sortie),
  pour un écran ou pour l'app ENTIÈRE (morceau `App` ou `AppInstallable`, la pilule de mise à jour).
- Dans la page : « Failed to fetch dynamically imported module » et, à la même milliseconde, l'événement `error` de
  dizaines de `<link rel=modulepreload>`.
- Dans le service worker (anneau en mémoire, lu par la page) : ces fichiers avaient tous été servis par la RÉSERVE
  (`cache.match` ⇒ `return hit`), sans aucune erreur côté service worker (ni `fetch` raté, ni lecture ratée, ni
  redémarrage, ni écrasement d'entrée au même moment).
- Écartés par mesure : naviguer pendant la mise en réserve de la page (`reserveMorceaux.js`) : 0/224 ; tenir l'objet
  `Cache` ouvert en variable du module : toujours rouge.

## La cause

Une réponse tirée de la réserve et rendue TELLE QUELLE à `respondWith` garde son corps dans la réserve. Qu'un
ramasse-miettes passe dans le service worker avant que la page l'ait lu, et la lecture échoue côté page — toutes les
réponses en vol d'un coup. Chrome garde ensuite le module raté pour toute la page : la relance de `chargerSur`
(src/chargementSur.js) n'y peut rien, l'écran dit « Mettre à jour VRM ».

Preuve directe : Chromium lancé avec `--js-flags=--expose-gc`, un `gc()` après chaque réponse de la réserve :
8 pages sur 14 tombaient (Chrome 149), 3 sur 14 avec Chrome 158 — ce n'est pas une version de Chrome. En CI, le
ramasse-miettes passe au hasard : d'où un rouge sur quelques exécutions.

C'est un défaut de l'APP, pas du banc : un vendeur qui ouvre VRM au moment où le service worker fait son ménage
mémoire voit « Mettre à jour VRM » (ou l'écran d'ouverture qui ne part plus) sans qu'aucune version soit sortie.

## Le correctif

`public/sw.js`, `copieSure(res)` : le corps est lu EN ENTIER dans le service worker, puis rendu en mémoire
(`new Response(arrayBuffer)`, sans `content-encoding` ni `content-length`). Une lecture qui échoue ⇒ `null`, l'appelant
passe au réseau. Appliqué partout où le service worker rend une réponse de la réserve : les morceaux `/assets/`
(et leur secours hors ligne), la coquille gardée (`/`) et son secours, les scripts de démarrage, les QR et les photos
du hors-ligne. Mesuré aussi : `new Response(await hit.blob())` ne suffit pas (les scripts de démarrage tombaient
encore) ; la copie en mémoire, si.

Rien d'autre ne change : mêmes règles de cache, même réseau, même purge. Le coût : le morceau est lu avant d'être
rendu (lecture disque locale, quelques ms ; `App` fait 3 Mo).

## La preuve

- `scripts/bancs/sw-reserve-gc.cjs` (nouveau) : la vraie app (`dist/`) rouverte sur huit écrans à 390 et 1512 px, le
  `sw.js` SERVI reçoit avant son code un `respondWith` qui appelle `gc()` dès la réponse rendue (le code du service
  worker n'est pas touché). Rouge sur le `sw.js` d'avant (S1 : 6 pages sur 16 perdent des modules), vert avec la copie,
  rouge sous mutation (`copieSure` qui rend `res` tel quel).
- `offres-objectif.cjs` lui-même, inchangé, sous le même `gc()` forcé (`--js-flags=--expose-gc`, `gc()` après chaque
  réponse `/assets/` de la réserve) : avant ⇒ 3 rouges sur 5 (les mêmes signatures que la CI : « A. objectif —
  locator.waitFor » suivi de « Statistiques : le MÊME objectif… », « C. questions eBay — locator.waitFor ») ;
  après ⇒ 6 verts sur 6, dont 5 de suite (144 verts chacun). Sans `gc()` forcé, sur le nouveau build : vert.

Le banc offres-objectif n'est pas modifié : il attendait déjà l'état réel (les marqueurs de chaque écran).

## Reste (non fait, hors de ce lot)

- La pilule « Mettre à jour » et l'aide d'installation (`src/main.jsx`, `PiluleMiseAJour`, `AideInstallation`) n'ont
  pas de garde-fou à elles : leur morceau raté remplace l'app ENTIÈRE par « Mettre à jour VRM » (`DernierFilet`).
- Un morceau raté alors que le serveur sert la MÊME version dit « une nouvelle version est en ligne » : faux. Chrome
  garde le module raté pour la page ; seul un rechargement le relit.
