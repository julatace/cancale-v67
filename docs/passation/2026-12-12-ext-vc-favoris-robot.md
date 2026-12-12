# 12 déc. — Favoris Vestiaire qui disent le refus, pseudos, robot qui dit ce qu'il a lu (ext. 5.621.0)

Branche `claude/ext-vc-favoris-robot-12dec`. Capacités : `vcfavmessages` remontée à **5.621.0**, `robotlu` **5.621.0**.

## Ce que Julien a vu (12 déc., Mac Chrome, 5.620.0, panneau ouvert sur SA page Vestiaire)

1. « Envoi arrêté : 0 envoyés, 0 sautés, sur 3. Rien n'est parti (refus 400). » — sans dire quoi faire.
2. « Un acheteur » sur chaque rangée du tableau J'aime (des rangées qui semblent en double).
3. Le robot de la page ne dit rien de ce qu'il capte (il avait demandé le 11 déc. qu'il dise TOUT).

## A. Le refus 400

**Ce que dit le code.** La phrase vient de la branche générique de `deroulerVcFav` (`rep.erreur = 'refus'`, statut 400, étape
perdue). Le chemin d'envoi de la page (`vc-inject.js`, `envoyerAUnAime`) n'a pas changé depuis 5.562 (jamais confirmé dans
sa vraie session). Un 400 ne peut venir que de quatre étapes : `POST /chat/channel/`, `GET /chat/user/token`, Stream
`query(watch)`, `query(messages)` (un 400 sur `message` a sa propre branche, un 400 sur `read` est ignoré).

**Cause la plus probable (non confirmée sans sa session).** La lecture du fil (`query(watch:true)`) réutilise le
`connection_id` de la connexion Stream de LA PAGE. Quand le WebSocket de la page meurt sans se fermer (Mac en veille,
onglet en arrière-plan), Stream répond **400** « connection_id … not valid » ; c'est la seule étape qui dépend d'un état
que la page peut perdre en silence.

**Corrigé.**
- `requeteFav` rend un `motif` d'un mot (connexion, jeton, eligibilite, bloque, droits, introuvable, rythme, entree), lu
  sur la forme Stream `{code, message}` ou apiv2 `{errors:[{code,title,detail}]}` ; aucun texte du serveur n'est relayé.
- Watch 400 (sans défi) ⇒ VRM ouvre SA connexion Stream (le jeton que Vestiaire vient de donner) et relit le fil **une
  seule fois** ; encore 400 ⇒ arrêt.
- Conversation refusée (400–499) pour UNE personne ⇒ elle est sautée, sa rangée dit pourquoi, la suivante est tentée ;
  deux refus de suite ⇒ la série s'arrête (« Vestiaire a refusé d'ouvrir deux conversations de suite… »).
- Chaque refus dit son étape, son code et le geste en français simple (`raisonRefusVcFav`) ; la phrase générique finit
  par « recharge la page Vestiaire, puis réessaie ».
- Gardes inchangées : envoi sur SON clic et SA confirmation, plafonds, une requête à la fois, 403/429 ⇒ pause et arrêt,
  défi ⇒ arrêt. Une panne 5xx n'est pas un refus de la personne : arrêt (jamais « sautée »).

## B. « Un acheteur »

- #2002 (`c97c01fb6b`) n'a touché que `scripts/audit-vc-offres.cjs` (les offres et `vc_offres` ne nomment jamais
  l'acheteur ; l'annuaire `vc_personnes` exclu de ce jugement). **Aucun débordement** sur le tableau J'aime.
- Vraie cause : la cloche lue AU PASSAGE (`noteAimes`, depuis 5.392 — le cas ordinaire) ne portait pas le pseudo ;
  seul « Relire » le rangeait. Et l'ancienne lecture « premier mot » prenait « Quelqu'un » pour un pseudo.
- Corrigé : pseudo lu sur la carte de la cloche (`pseudoDeCarteAime` : le texte avant « vient d'aimer… », validé),
  sur la conversation que Vestiaire ouvre (`buyer.username` de CET identifiant), et par l'annuaire `vcPersonnes`.
  Rangé dans CE navigateur seulement (`vrmVcFavPseudos`, `garderPseudosVc`, 3 000 au plus, jamais son propre id) ;
  la base ne reçoit ni identifiant de personne ni pseudo (ce que l'audit protège).
- Sans pseudo lu : « Un acheteur · …1234 » (fin de SON identifiant Vestiaire) — deux rangées ne se ressemblent plus.

## C. Le robot

- Causes : un lot n'annonçait que des identités NOUVELLES et se taisait au « point de départ » ; le réglage par défaut
  « essentiel » filtrait annonces, offres… ; les j'aime Vestiaire n'étaient pas une sorte captée.
- Corrigé (`robotlu`) : après chaque écriture ACCEPTÉE (`annoncerCapteUn`, `rangerVcAimesMaintenant`), le fond pose
  une entrée `vrmRobotLus` (site, compte, sorte, lus, nouveaux ; `null` = pas su ⇒ « — ») ; `vrm-capte.js` les regroupe
  en une phrase « Lu, dans VRM : 12 annonces (+2), 3 j'aime (+—) » sur l'onglet du même site et du même compte, une
  fois ; la même lecture sans rien de neuf se tait 10 min. Écriture refusée ⇒ rien n'est dit. Défaut du réglage :
  « tout » (panneau et robot).
- Kops / V-tools : déjà dits par `phrasesOutil` (5.619), inchangés.

## Preuves

- `scripts/audit-vc-favoris-messages.cjs` (vrai `background.js` + vraie page `vc-inject.js` + relais `vc.js`, formes
  apiv2 et Stream servies avec des valeurs inventées) : V12 (a–g), V13, V14, V9. Vert sur la branche ; sur origin/main
  au moins 14 rouges et la phrase exacte de Julien reproduite. Mutations (`--prouve`, toutes rouges) : streamPasRepris,
  streamRepriseSansFin, canalJamaisSaute, canalToujoursSaute, refusSansEtape, refus5xxSaute, pseudoPassifPerdu,
  pseudoPremierMot, pseudoCanalIgnore, robotLuAimesMuet, robotLuSansEcriture, robotLuCapteMuet.
- Banc `scripts/bancs/vc-favoris-robot.cjs` (vrai panneau, vrai robot, vrai fond ; portes de rythme ouvertes, jugées par
  l'audit) : 22 verts ; `BANC_EXT=<origin/main>` ⇒ 13 rouges (« Un acheteur », « Rien n'est parti (refus 400). »).
- Audits relancés verts : coherence, robot-relie, vc-offres, vestiaire-tout, achats-outil-tiers.

## Pas vérifié (il faut SA session)

- Que la connexion Stream morte est bien SA cause : le 400 exact (étape, motif) se lira maintenant sur la rangée.
- Le texte réel des cartes de la cloche dans les autres langues (le motif « vient d'aimer » et ses traductions).
- Que Vestiaire accepte une 2e connexion WebSocket ouverte par la page pour le même utilisateur (forme servie par l'audit).
