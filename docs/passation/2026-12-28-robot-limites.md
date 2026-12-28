# 28 déc. — Le robot dit chaque limite, au calme (robot-limites)

Julien (28 déc.) : « parle-moi des limites d'envoi des messages aux favoris… hier, ça s'est arrêté assez rapidement » ;
« les informations transmises par le robot ne sont vraiment pas claires et pas bonnes » ; « il faut vraiment pas faire peur
aux clients… il faut expliquer » ; « regarde aussi la cohérence des messages ».

**Aucun défaut ni aucune limite n'a changé** (sa règle : lui seul change un défaut). Ce qui a changé, c'est ce que le robot DIT.

## Ce qui était faux ou muet (avant)

1. L'attente de la limite des **actions** de l'heure (`quoi: 'heure'`, le nombre est un nombre d'actions) était dite
   « N messages cette heure, c'est ta limite ». C'était faux deux fois : ce ne sont pas des messages, et ce n'est pas son réglage.
2. La limite des messages **ralentie par la note du compte** (après des refus de Vinted) était dite « c'est ta limite »,
   alors que son réglage reste 15.
3. La prudence (24 h après un refus) et la montée d'un compte récent : même phrase « ta limite ».
4. Les courtes attentes de la discrétion (Vinted vient d'être ouvert, un autre compte vient d'agir, la même série
   ailleurs) ne disaient **rien** : la série restait « J'envoie le premier maintenant ».
5. « Maintenant » du robot ignorait l'arrêt des favoris. Il pouvait dire « Rien en cours · tout va bien » pendant
   que rien ne partait, ou pendant une cadence ralentie.
6. `arret_precieux` disait « Vinted restreint ce compte ». C'est SON réglage « compte précieux ».
7. Le panneau de l'extension portait une copie à la main des phrases de l'app, et elle avait divergé :
   « rien » disait « Rien en cours : aucun nouveau favori à écrire » dans le panneau et « Allumé : j'attends un nouveau
   favori » dans l'app. Le panneau disait aussi « allumé » d'un agent éteint.
8. Des mots qui font peur : « banni », « suspendu », « Attention » (santé du panneau), « bloqué », « Sperre »,
   et la notification « Vinted freine VRM ».

## La règle (une seule)

- `rfArretDeGarde(av, cadence, t)` (`src/robotFavoris.js`, recopiée dans `background.js`) transforme CHAQUE refus de
  `attenteAvantFavori` en arrêt de la série : `quota` (sa limite des messages), `reduite` (ralentie par la note),
  `actions`, `prudence`, `rodage`, `jour`, `attente` + `w` (`ouverture`, `autre`, `serie`, `pause`), `pause` (SA pause).
- `piloteFavorisTick` la pose pour tout `av.ms > 0`. Avant, seuls `jour`, `heure` et `sorte` étaient posés, et tous comme `quota`.
- `robotFaits` publie `favoris` (la série) et `cadence` (`cadencePourRobot` : la cadence appliquée, d'habitude
  combien, la sorte principale de la note, et l'heure de retour normal).
- L'heure de retour normal est le premier instant où le carnet, en vieillissant seul, rend la note à 100 %, sans
  supposer de nouvel incident. Les vues en baisse ne se prévoient pas : la phrase dit alors « retour normal seul », sans heure.
- `rjMaintenant` dit `m_favoris` (la MÊME phrase que la série) et `m_ralenti`. `rjDetails` dit `d_cadence*` sous « Pourquoi ? ».

## Une seule table de phrases

- `robotfav.*` vit dans `src/i18n/langues/*/robotFavoris15dec.js`.
- Le bloc `<robot-favoris-textes>` de `vinted-sync-extension/vrm-ui.js` est REFABRIQUÉ par
  `node scripts/recopier-robot-favoris-textes.cjs` (`--verifier` en CI via l'audit). Ne jamais l'éditer à la main.
- Le fond (« Maintenant ») lit les mêmes tables (`RF_FR`…`RF_DE` dans `GARDES_APP`, `rjTraduire`).
- Notification de frein (`api/_lib/notif-sortes.js`, `arret-extension-notif.js`) : « Pause de prudence — Vinted a
  demandé de ralentir : la suite part à HH:MM. Rien à faire ».

## La preuve

`node scripts/audit-robot-limites.cjs` exécute le vrai `background.js` et fait tourner le vrai tour de l'agent dans
chacun de ces états : 15/h, note, actions, prudence, compte récent, jour, ouverture, autre compte, même série, pause 403,
SA pause. Pour chacun, il vérifie la clé, le nombre et l'heure exacte. Il vérifie aussi que l'app, le panneau et
« Maintenant » disent la même phrase dans les 5 langues, que « Pourquoi ? » donne les bons nombres et la bonne heure
(une minute avant, la note n'est pas encore à 100 %), et qu'aucun mot de la liste `MOTS_INTERDITS` n'apparaît.

- Sur le code d'avant (`--arbre`) il est rouge.
- `--prouve` : 8/8 mutations passent au rouge.

## Ce qui reste à décider par Julien (options, rien n'est fait)

- La note de santé est tenue **par navigateur** (le carnet est local). Le 27 déc., le même compte a été ralenti sur
  un Chrome (note 40, 3 messages/h) et pas sur les deux autres (note 100). Options : partager le carnet entre ses
  navigateurs, ou lui laisser choisir si la note ralentit la cadence.
