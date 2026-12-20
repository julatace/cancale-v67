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
