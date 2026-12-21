# 20 déc. — « Tes notifications » (branche `claude/notifications-reglages-20dec`)

## La demande
Julien (20 déc.) : des notifications choisies une par une, « bien paramétré, bien visuel, qu'on voit les messages qu'on va
recevoir ». Puis, en remplacement de la question « la prochaine fois ? » : « au début, quand tu acceptes les notifications,
tu es redirigé sur un onglet qui te montre les notifications que tu vas recevoir et après tu acceptes celles que tu voudras ».
**Aucune question après l'arrivée d'une notification** (refusée par lui ; §2.10 de toute façon).

## Ce qui est livré
- `api/_lib/notif-choix.js` (pur) : la liste montrée = les familles de `notif-textes.js` (celles que `sendPushToAll`
  lit avant d'envoyer, `decisionNotif`), sauf ce qui ne part plus : « Vinted cache ou limite » (retirée le 17 déc.,
  `ALERTE_MODERATION`). 15 types en 5 groupes (Ventes · Offres et messages · Colis · Compte et rappels · Achats et
  communauté). L'aperçu = le premier exemple de `notif-apercus.js` (les VRAIES fabriques, données inventées) passé par
  `embellir`. L'écriture de l'interrupteur : `familles[id] = oui/non` (`poserFamille`), la forme que l'ancien panneau
  écrivait déjà. Les défauts sont ceux du serveur (tout allumé, `def: true`).
- `src/notifications/ChoixNotifs.jsx` : la feuille pleine. Chaque rangée : nom, phrase courte, interrupteur, puis la
  notification telle qu'elle arrive sur l'écran verrouillé (pan ardoise, bulle givrée, icône VRM, « maintenant »), grisée
  si coupée ; « Tester ». Mode `accueil` : « Terminé » (le seul plein) ; mode `reglages` : « OK » en haut.
- Ouverture (`ouvrirChoixNotifs`, `src/notifications/ouvrir.js`) : juste après la permission ACCORDÉE et l'appareil abonné,
  aux trois endroits qui la demandent (Réglages → Notifications « Activer », la question de l'accueil des nouveaux,
  la carte « VRM installée ») ; et Réglages → Notifications → « Choisir mes notifications ». Chargée à sa première
  ouverture (hors démarrage).
- « Tester » : `POST /api/push { action: 'test', famille }`. Le serveur fabrique le texte (`essaiFamille`, corps
  « Exemple : … ») ; un type inconnu ou retiré ⇒ 400. Même débit que l'essai (3/min, 20/h), `cat: 'test'` (sonne même
  type coupé : c'est son toucher ; jamais rangé dans la cloche ni regroupé).

## Preuves
- `scripts/audit-notif-choix.cjs` (lancé par `lancer-audits`) EXÉCUTE `api/push.js` et `sendPushToAll` sur une fausse base :
  chaque interrupteur de l'écran, écrit par `poserFamille`, coupe son type (rallumé, il sonne) ; la route « retrait »
  coupée ne sonne pas ; un même code lu deux fois = une notification ; « Tester » n'envoie jamais le texte du navigateur.
  Mutations `porte`, `essai`, `moderation`, `retrait` : chacune rouge.
- `scripts/bancs/notif-choix.cjs` (390 tactile, 1512, clair, sombre) : la permission simulée accordée ⇒ l'écran s'ouvre,
  15 rangées avec aperçu, couper « Offres » écrit `familles.offres = false` seul, « Tester » envoie `{action, famille}`.

## Ce qui n'a pas changé
L'ancien panneau détaillé (Réglages → Notifications : « Ce que tu reçois », par site, heures calmes…) reste, avec ses
réglages fins (essoufflement, baisse, en ligne, ce que l'extension capte). Les mêmes familles y sont aussi : à décider
par Julien s'il faut retirer ce doublon (des bancs existants le lisent).

## 21 déc. — retours du coordinateur (après les captures)

- **Un seul état sous l'aperçu** : « Pas envoyée » retiré (l'aperçu grisé suffit) ; sous l'aperçu, rien avant un essai, puis
  le résultat du DERNIER essai seul (le Bouton, `data-n-resultat`). Un type coupé peut être essayé (son toucher) : « Essai
  envoyé · elle reste coupée » (`notifChoix.envoyeCoupee`).
- **« Terminé »** : reste le seul plein de l'écran ; son rayon N'EST PAS touché ici (audit-bouton-plein impose un rayon
  commun à tous les pleins, une autre PR le passe à 12 partout).
- **Aperçus en 5 langues** (CLAUDE.md §7) : clés `notifChoix.ex.<id>.t/.c` + `notifChoix.exemple` dans
  `src/i18n/langues/*/notifChoix.js`. L'app les lit par `tr()` ; le serveur (`api/_lib/notif-choix.js`, `essaiFamille(id,
  langue)`) prend la langue envoyée par l'app (`langueCourante()`, un CODE parmi fr·en·es·it·de, sinon fr — jamais un texte).
  Le français est le texte EXACT de la vraie fabrique (`apercuFabrique`) : `audit-notif-choix` rougit s'ils divergent
  (attention : la fabrique écrit « 65 € » avec une espace insécable).
- **L'ancien panneau « Ce que tu reçois » replié** : plus d'interrupteur par type ni d'aperçu à déplier ; une rangée
  (`data-notif-choix-ouvrir`) ouvre « Tes notifications », son nombre et celui du résumé viennent de `famillesChoix()` (15, la
  modération n'y est plus) et se relisent après une écriture de l'écran (`vrm:push-prefs-ecrites`). Restent dans le panneau :
  comptes muets, ce que l'extension capte, essoufflement, baisse, heures calmes. `LigneFamilleNotif`, `GROUPES_NOTIF` supprimés.
  ⚠️ La note URSSAF du type « Rappels » (sous « Pourquoi ? ») est partie avec l'ancienne ligne.
- **Bancs** : les assertions sur les interrupteurs retirés sont passées dans `notif-choix` (N7 écriture refusée ⇒
  l'interrupteur revient, ex-cible-evidence G ; N8 ≤ 8 mots par type, ex-revue-parfaite-c C15b ; N9 aperçu « Codes de
  retrait », ex-cible-evidence G ; N2/N10 chaque type réglable ici, ex-centre-notifs F1) ; les 4 bancs gardent leur ouverture.
  `studio-reste-inventaire` : les 11 `data-apercu-ouvrir` retirés (l'aperçu est montré directement). `audit-bilan-semaine` §6
  juge maintenant l'écran « Tes notifications » (module exécuté + import vérifié, rouge sous mutation).
- **CI** : `notif-choix` en part 2 (`DUREES_CI` 360 s) ; `ci-controles --diff origin/main` : deux contrôles ajoutés, rien retiré.

## 21 déc. — rouges de la CI (première vraie passe)
- `audit-vendeur-generaliste` S3 : les aperçus (src/i18n) disaient « Nike Air Max 90 », « Adidas Samba OG » — interdit hors Sneakers.
  L'article d'exemple est une veste en jean dans les 5 langues ; `audit-notif-choix` E garde le français mot pour mot
  celui de la fabrique, l'article excepté (table `NEUTRE_FR`).
- `audit-parametres` : la rangée `choix-notifs` est nommée dans la catégorie Notifications (`src/parametres/categories.js`),
  icône propre `apercuNotif` (un écran verrouillé et sa bulle ; une icône par rangée).
- `audit-pilotage-usage` C6 : `src/usage/boutons.js` régénéré (`node scripts/usage-boutons.cjs --ecrire`).
- `audit-colis-danger` / `audit-suivi-envoi` T4, `audit-avis-negatif` A6 : ils lisaient l'ancienne liste de groupes de
  Reglages.jsx (retirée) ; ils jugent maintenant `groupesChoix()` d'api/_lib/notif-choix.js, EXÉCUTÉ (mutation : rouge).
- Rouges vus sur ce commit et non liés (verts en local sur la même construction ou de minutage) : `espace-demo`
  (clé `vrm_copies_vu`), `scanner-filigrane` (« lecture » 956 ms) ; non bloquants : App + vraie extension (baisse de prix), WebKit, Vitesse.
