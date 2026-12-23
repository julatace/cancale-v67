# 23 déc. — Les pannes de l'extension, et aucune action en double (ext. 5.773.0, `pannesext`)

Demande de Julien : « tu dois être sûr que tout fonctionne, elle doit s'adapter si elle rencontre des problèmes », puis
« envisage tous les cas de figure possibles » et « aucune action en double, garanti ».

## Ce qui tient l'ensemble

`scripts/audit-pannes-extension.cjs` contient l'INVENTAIRE : 38 cas, chacun avec son risque (irréversible, données,
confort), son état (géré, corrigé, reste à faire) et les audits qui le jouent sur le vrai `background.js`. Le contrôle
vérifie que chaque audit nommé existe encore et exécute bien le fond. `--lancer` les lance tous ; `--prouve` joue les
8 mutations, et chacune doit faire passer l'audit au rouge.

Nouveaux essais (vrai fond, faux Vinted qui garde son état) sur la republication par les requêtes de la page, le chemin
par défaut, qu'aucun audit ne couvrait quand le worker est tué :
- R1 à R6 : le worker est tué pendant le brouillon, pendant la suppression (que Vinted l'ait faite ou non), pendant
  l'attente de 15 min, ou pendant la mise en ligne ; et « Reprendre » pendant l'attente. Résultat : aucun geste en double,
  et quand VRM ne sait pas, il le dit ;
- C1 et C2 : l'onglet est fermé, ou le compte change, entre le brouillon et la suppression ;
- S1 : le stockage est plein ;
- V1 à V4 : l'annonce est vendue entre-temps, Vinted est en maintenance (page HTML), une réponse arrive tronquée ;
- P1 : une photo est introuvable ;
- L1 à L4 : la relecture du dressing échoue sur un 5xx ;
- H1 : l'horloge de l'ordinateur a reculé.

`audit-relais` : le worker est tué entre l'envoi d'un message demandé par l'app et l'accusé de réception de Vinted. Un
seul message part (prouvé par mutation).

## Défauts corrigés (rouges sur la 5.764.0)

1. **Phrase fausse après un brouillon** : si l'onglet est fermé ou le compte changé entre le brouillon et la suppression,
   l'extension disait « Rien n'a été touché », alors que le brouillon existe. Elle dit maintenant : l'ancienne annonce n'a
   pas été supprimée, le brouillon attend « Reprendre » (`sansRienTouche`).
2. **Horloge reculée** : un geste daté « dans le futur » restait compté pendant des heures, voire des jours
   (« réessaie dans 1 440 min »). Il est ramené à maintenant : toujours compté, une heure au plus. Vaut aussi pour les
   gestes des autres Chrome (`horlogeRamenee`, dans le compteur des actions et dans celui des lectures).
3. **Relecture ratée de suite** : elle repartait toutes les 10 à 15 min, sans fin. L'attente double maintenant à chaque
   échec (10–15, puis 20–30, puis 40–60 min), plafonnée à 60 min. Elle revient à 10–15 min dès qu'une relecture réussit.
   Les pauses 429/403 gardent leur propre règle (`reculRelecture`).

## Reste à faire (rien d'irréversible)

Aucun cas irréversible n'est « reste à faire ». Pistes : le même essai « worker tué » pour la modification d'annonce
(aujourd'hui couverte par la relecture avant le PUT : M4 et K2), et pour les messages Vestiaire. Le chemin existe (état
`envoi` rangé avant l'envoi, puis `incertain` à la reprise) mais aucun essai ne le joue encore.

Geste de Julien : installer la 5.773.0 quand le train la sert.

## Suite (23 déc., soir) — les deux restes « aucune action en double »
- **Modification d'annonce** (défaut corrigé, 5.773.0) : « parti » rangé dans `vrmModifEnVol` AVANT le PUT (pas rangé ⇒ rien ne part), effacé dès la réponse. Worker tué entre le PUT et la relecture ⇒ au réveil suivant (toute alarme) c'est dit UNE fois (« regarde l'annonce sur Vinted, rien ne sera renvoyé sans toi », journal + app), jamais rejoué ; la même demande relit Vinted : déjà faite ⇒ « fait », aucun second PUT ; PUT jamais arrivé ⇒ part une fois. `audit-pannes-extension` M1–M6, mutations `modif-sans-marque`, `modif-marque-ignoree`, `modif-pas-dite`.
- **Messages Vestiaire** (déjà géré, maintenant prouvé) : tué entre l'envoi et l'accusé ⇒ un seul message, rangée « à vérifier » (`audit-vc-favoris-messages` V19, mutation `envolRejoue`).
