# 12 déc. — Favoris Vestiaire qui disent le refus, pseudos, robot qui dit ce qu'il a lu (ext. 5.627.0)

Branche `claude/ext-vc-favoris-robot-12dec`. Capacités : `vcfavmessages` remontée à **5.627.0**, `robotlu` **5.627.0**.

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

### A bis. Revue du coordinateur (12 déc.) : la cause, l'historique, ce qui part maintenant

**Historique (preuve par le dépôt).** Aucune version n'a jamais envoyé un message aux j'aime Vestiaire dans sa session :
`historique-vestiaire.md` (7 déc., 5.562) dit « aucun message n'était jamais parti » (5.459–5.561 : jeton Stream lu comme un
texte) et « Vestiaire jamais essayé chez lui » ; depuis 5.562 (`63ea2501bc`), `git log` sur `vc-inject.js` ne montre AUCUN
changement du chemin d'envoi (seulement des lectures : ventes, achats, profil). Ce n'est donc pas une régression : c'est le
premier vrai essai du chemin 5.562 chez lui.

**Hypothèses écartées par le code.** Jeton Stream périmé : non, il est redemandé à Vestiaire (`GET /chat/user/token`) pour
CHAQUE personne, juste avant usage — le relire « depuis la page » ne donnerait rien de plus. Corps d'ouverture de conversation
faux / identifiant d'acheteur manquant : le corps est exactement celui mesuré le 28 nov. (`{buyerId, sellerId, productId}`,
textes), l'identifiant vient de l'identité de la carte (`{acheteur}-{produit}`), jamais vide (sinon « invalide », pas un 400).
Adresse changée par Vestiaire : impossible à exclure sans sa session.

**Cause la plus probable (code).** Le fil est lu (`query(watch:true)`) sur la connexion Stream de LA PAGE, gardée en mémoire
(`streamPage`) sans vérifier qu'elle vit encore ; une connexion vivante reçoit un `health.check` toutes les ~30 s. Mac en
veille / onglet gelé : le WebSocket meurt chez Stream sans se fermer, la page garde l'ancien `connection_id`, Stream rend 400.

**Corrigé (sans rien demander à Julien).** Plus de 2 min sans signe de vie ⇒ VRM ouvre SA connexion Stream (le jeton que
Vestiaire vient de donner) AVANT de lire le fil (une seule lecture, aucun 400) ; s'il y a quand même un 400 au fil, une
reprise sur une connexion neuve (A ci-dessus).

**Si ce n'est pas ça : le diagnostic.** Chaque refus range le dernier (`vrmVcFavDiag`) : étape, adresse en MODÈLE
(`POST stream /channels/messaging/{conversation}/query (watch)`, `POST apiv2 /chat/channel/`…), code HTTP, code d'erreur du
serveur (forme vérifiée dans la page, le relais et le fond ; aucune suite de 4 chiffres), motif, étapes faites, version.
Montré dans Santé du panneau (« Vestiaire · dernier refus (j'aime) »). Aucun identifiant, pseudo, jeton ni connexion.

**Textes (règle « une phrase ≤ 8 mots »).** Rangée : « Pas parti · Vestiaire a refusé » + « Pourquoi ? » (la raison
entière, repliée). Bandeau : « Envoi arrêté · 0 envoyé sur 3 » + « Pourquoi ? » + « Recharger la page » (qui recharge) quand
la raison demande ce geste. Sans pseudo lu : « Pseudo non lu » en gris (au lieu de « Un acheteur · …1234 »).



- #2002 (`c97c01fb6b`) n'a touché que `scripts/audit-vc-offres.cjs` (les offres et `vc_offres` ne nomment jamais
  l'acheteur ; l'annuaire `vc_personnes` exclu de ce jugement). **Aucun débordement** sur le tableau J'aime.
- Vraie cause : la cloche lue AU PASSAGE (`noteAimes`, depuis 5.392 — le cas ordinaire) ne portait pas le pseudo ;
  seul « Relire » le rangeait. Et l'ancienne lecture « premier mot » prenait « Quelqu'un » pour un pseudo.
- Corrigé : pseudo lu sur la carte de la cloche (`pseudoDeCarteAime` : le texte avant « vient d'aimer… », validé),
  sur la conversation que Vestiaire ouvre (`buyer.username` de CET identifiant), et par l'annuaire `vcPersonnes`.
  Rangé dans CE navigateur seulement (`vrmVcFavPseudos`, `garderPseudosVc`, 3 000 au plus, jamais son propre id) ;
  la base ne reçoit ni identifiant de personne ni pseudo (ce que l'audit protège).
- Sans pseudo lu : « Pseudo non lu », en gris (revue du coordinateur ; « Un acheteur · …1234 » abandonné).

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
  pseudoPremierMot, pseudoCanalIgnore, robotLuAimesMuet, robotLuSansEcriture, robotLuCapteMuet, streamEndormiReutilise,
  streamToujoursNeuf, diagPasNote, diagCodePerduRelais, diagCheminBrut, gesteVcPerdu, courtRefusPerdu.
- `audit-favoris-sites` A1 mis à jour : le pseudo (libellé validé) accompagne désormais la carte vers l'extension ; le texte
  de la carte, jamais ; la base, jamais (V13).
- Banc `scripts/bancs/vc-favoris-robot.cjs` (vrai panneau, vrai robot, vrai fond ; portes de rythme ouvertes, jugées par
  l’audit) : 26 verts (W1–W5 : robot, pseudo ou « Pseudo non lu », rangée et bandeau courts + « Pourquoi ? », « Recharger la page »
  qui recharge, Santé) ; `BANC_EXT=<origin/main>` ⇒ 17 rouges (« Un acheteur », « Rien n'est parti (refus 400). »).
- Audits relancés verts : coherence, robot-relie, vc-offres, vestiaire-tout, achats-outil-tiers.

## Pas vérifié (il faut SA session)

- Que la connexion Stream morte est bien SA cause : si son prochain essai échoue encore, Santé du panneau dira l'étape,
  l'adresse, le code HTTP et le code d'erreur exacts.
- Le texte réel des cartes de la cloche dans les autres langues (le motif « vient d'aimer » et ses traductions).
- Que Vestiaire accepte une 2e connexion WebSocket ouverte par la page pour le même utilisateur (forme servie par l'audit).

**Version finale : 5.627.0** (pas 5.621.0) : `main` a servi 5.622.0 (republier clair, #2009) puis 5.624.0 (dates de versement, #2012) pendant la revue ; 5.625 et 5.626 sont pris par d’autres branches ouvertes. Vrai `git merge origin/main` chaque fois, puis montée strictement au-dessus : 5.627 = 5.624 + ce lot.
