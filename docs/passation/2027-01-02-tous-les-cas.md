# 2 janv. 2027 — Tous les cas de l'extension, joués par machine

Julien : « tu dois, pour l'extension, envisager tous les cas possibles… le fait que j'appuie sur favori et que ça coupe, c'est pas normal »,
« de base, elles devraient même pas couper, les republications ».

`scripts/audit-tous-les-cas.cjs` (+ `scripts/_tous-les-cas-petits.cjs`) croise, sur le VRAI `background.js`, le travail, l'étape et l'évènement :

- travaux : série de republications, favoris automatiques, envoi à la main, la série avec chacun, les deux favoris ensemble, baisse de prix,
  dépôt d'annonces, « Tout est conforme » ;
- une trentaine d'évènements : chaque bouton, panneau et onglets fermés, page rechargée, fond tué, Chrome fermé, veille, autre compte, session,
  vérification, 403, 429, réseau, base muette, mise à jour, double toucher.

Règles jugées : un geste ne change jamais l'autre travail · SON arrêt arrête et ne repart pas seul, tout autre arrêt repart seul (ou le bouton
relance vraiment) · jamais supprimée sans brouillon, jamais deux mises en ligne ni deux messages · l'état publié est vrai · compte de l'onglet,
pause de Vinted, une requête à la fois.

Lancer : sans rien = la part 1/20 (~30 s, les 9 travaux, la plupart des évènements) ; tout = `CAS_PART=1/20` … `20/20`, indépendantes ;
`--seul="série · photo"` ; `VOIR=1` ; mutations à part : `--prouve` (`CAS_PROUVE=1/3` … `3/3`).

## Trouvés rouges, corrigés

| cas | avant | maintenant |
|---|---|---|
| série, plus de 24 h sans session, compte ou réseau | terminée | attend 7 jours, repart à l'article où elle en était |
| série, base VRM muette au comptage du jour | article mis de côté | la série attend |
| ancienne supprimée, puis coupure avant la mise en ligne | 6 relectures ou 48 essais, puis article hors ligne | attend la cause, met en ligne une fois |
| « Arrêter » pendant un article | l'article allait au bout | arrêté tout de suite (sauf si l'ancienne est déjà supprimée) |
| série arrêtée par une cause passagère | attendait un toucher | réessaie seule (10 min à 1 h) |
| favori en main : session, réseau, Chrome fermé, veille, vérification | perdu ou « à vérifier » pour toujours | « rien n'est parti » rangé d'avance, le favori repart ; message peut-être parti = relu, jamais renvoyé |
| conversation ouverte par VRM juste avant la coupure | « déjà contacté » | relue ; vide, le message part |
| envoi à la main arrêté pendant la conversation | le message partait | rien ne part |
| favoris automatiques, réseau coupé ou envoi à la main en cours | état vieux de 25 min, « en marche » | le vrai état à chaque tour |
| baisse de prix : réseau, session, 403/429, vérification à la lecture | « refusée » | attend (24 h au plus, comme avant) |
| dépôt : vérification | « VRM reprend seul » mais lot arrêté | attend, sans rien tenter, puis reprend |
| dépôt : 403/429 sur une photo | « remplace ta photo » | attend la fin de la pause |
| « Tout est conforme » refusé par Vinted (4xx) | « peut-être partie », bouton mort 120 jours | « refusé, réessaie » ; réponse perdue = toujours jamais retouchée |
| « Tout arrêter » juste après « Tout est conforme » | la confirmation partait | rien n'est confirmé |

Serveur touché aussi : `api/_lib/favoris-file.js`, `favoris-auto.js` (un refus où rien n'est parti est remis en file, 6 essais au plus).
Aucun plafond changé, aucune garde retirée.

## Laissé comme décidé avant

- Onglet de travail fermé par lui : l'envoi à la main s'arrête, « Reprendre » relance.
- Baisse coupée en plein geste : jamais rejouée, dite. Baisse de plus de 24 h : expirée, dite.
- Dépôt : 24 h d'attente au plus, puis arrêt dit ; « Déposer » relance ce qui manque.

## Pas prouvé ici

La page de Vinted est un faux à son contrat (formulaire de dépôt, bouton « Tout est OK ») ; Leboncoin, eBay et Vestiaire ne sont pas dans la
matrice ; le rendu des boutons du panneau est jugé par ses propres bancs.

Trois audits suivent la règle neuve : `repub-automatismes` C4 (700 essais), `favoris-revue` V13 et `ext-publier-vrac` V4 (attend au lieu d'arrêter).
