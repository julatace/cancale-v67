# 11 déc. 2026 — Colis déduits : « <acheteur> a reçu sa commande »

Demande de Julien (11 déc.) : « L'application doit deviner comme avant, en regardant chez le transporteur :
retirer des colis à retirer ceux qui ont été retirés ; retirer de « à expédier » ceux qui ont été expédiés. Ce
n'est pas mettre des ventes dont l'argent est finalisé à la place des ventes à expédier. On reçoit aussi des
e-mails du genre « machin a reçu sa commande ». Tu peux enregistrer le nom de l'utilisateur, l'associer
directement à la commande, et dire : telle commande a été reçue par la personne. »

Branche `claude/colis-deduits-11dec`. Aucune écriture en production : les mesures ci-dessous sont des
COMPTAGES en lecture seule (aucun pseudo, aucun titre, aucun n° réel dans ce dépôt public).

## 1. Mesures (vraie base, lecture seule, 11 déc.)

### « À expédier »
- Ventes « à expédier » des listes de ventes actuelles (`transaction_user_status = needs_action`, pas parties) :
  **4**, toutes au détail 230 (payée, pas expédiée), aucune finalisée, aucun e-mail « Transaction finalisée ».
- **Ventes finalisées trouvées dans « À expédier » : 0.** Le soupçon « des ventes dont l'argent est finalisé à la
  place des ventes à expédier » n'est pas observé dans la base.
- Détails de transaction de vente restés « avant l'envoi » (230, détail jamais relu depuis) : 23. Parmi eux
  15 ont l'e-mail de finalisation de LEUR n° (sortent déjà par `finalisee`), 13 une preuve du transporteur
  (e-mail de suivi ou prise en charge lue), 10 un e-mail « a reçu sa commande » relié par la conversation (tous
  aussi finalisés à cette date), **7 sans aucune preuve** (6 de plus de 10 jours, 1 récent) — ceux-là restent
  « à expédier » : « pas su » ne sort rien.
- Versement attribué à une autre vente : 41 e-mails de finalisation portent un n° de transaction ; tous datés
  après la lecture figée et ≥ 5 jours après le paiement ⇒ **0 contradiction**. La PR #1985 (`ventesAuVersement`,
  pas encore sur `main`) ne peut cacher une vente à envoyer que par un mauvais n° : aucun cas trouvé.

### « À retirer »
- Lignes `email_track_*` disponibles (entrantes) : 158 ont une lecture transporteur « retiré / livré, fini »
  (déjà sorties par `sortiParSuivis`), 3 retour à l'expéditeur, 3 « inconnu », 1 incident, 3 jamais lues chez le
  transporteur. 10 e-mails « colis a été retiré » côté VENTE (sortants) sont déjà des preuves de départ.
- La règle existante (`api/_lib/suivi-colis.js`, `src/retraitPreuves.js`) couvre déjà le cas : **aucun
  changement** de code pour « À retirer ».

### L'e-mail « a reçu sa commande »
- **149** e-mails Vinted côté vendeur. Sujet : « Commande mise à jour pour <titre de l'annonce> ». Corps :
  « <pseudo> a reçu sa commande. » (127) ou « <pseudo> a bien reçu sa commande. » (22), puis « Tu recevras le
  paiement avant … ». Rangés aujourd'hui comme `email_inconnu_*` (connu-sans-action), corps brut tronqué à 2 000
  caractères.
- Identités portées : **0** n° de transaction, **0** n° de suivi ; **149/149** un lien (links.vinted.com, à
  décoder) vers UNE conversation (`/inbox/<n°>`).
- Rapprochement : 124 par le `user_msg_thread_id` du détail de la vente (le pseudo = `buyer.login` dans 123/124),
  +12 par le `conversation_id` de la liste des ventes ⇒ **136/149 reliés par identité**, 13 non reliés (ventes
  jamais lues). Aucun e-mail équivalent observé pour Leboncoin, eBay ou Vestiaire.
- Pseudo connu : 1 469 / 1 470 détails de vente portent `buyer.login` ; ventes en cours (230/430/440) : 51, toutes
  avec pseudo, **aucun acheteur avec deux ventes en cours**.

## 2. La règle (une seule, `api/_lib/commande-recue.js`)

1. La route e-mail (`api/email-inbound.js`, bloc 0a-bis) lit l'e-mail (`lireCommandeRecue`) : sujet « Commande
   mise à jour pour », phrase « <pseudo> a (bien) reçu sa commande. », conversation du lien (une seule, sinon
   aucune). Elle écrit une ligne `email_recu_conv-<conv>` (ou `tx-…`, `mid-…`) : pseudo, conv, transaction,
   date de l'e-mail, compte de réception. Écriture ratée ⇒ 503 (le service rejoue).
2. Relier (`relierRecues`) — jamais par le titre :
   1. n° de transaction de l'e-mail ;
   2. la conversation du lien = celle d'UNE vente (deux ventes ⇒ `conversation-ambigue`, rien) ;
   3. sinon le pseudo, s'il désigne UNE SEULE vente en cours (230/430/440) côté vendeur ; deux ventes au même
      acheteur ⇒ `pseudo-ambigu`, rien ; une vente à envoyer dont l'acheteur n'est pas connu ⇒ `acheteur-inconnu`,
      rien ; détails pas lus ⇒ `acheteurs-pas-lus`, rien.
   Chaque e-mail non relié garde SA raison (`nonRelies`).
3. Une vente reliée a une preuve de départ `recue` (`raisonDepartVente`, après `vinted`) : elle sort de « À
   envoyer » dans l'app (`partisVinted`), le widget et les rappels (`ventesPartiesParPreuve` reçoit
   `recuesLignes` et `acheteurs`, lus par `lirePreuvesDepart`). Un e-mail daté AVANT la vente ne compte pas.
4. La piste de la vente (`src/friseProuvee.js` → `api/_lib/suivi-envoi.js` → `src/SuiviEnvoi.jsx`) : l'étape
   « Retiré » devient **« Reçue par l'acheteur »**, à la date de l'e-mail, source « e-mail « a reçu sa
   commande » » (5 langues).
5. L'app relit aussi les e-mails déjà rangés en `email_inconnu_*` des 14 derniers jours (`src/recuesAcheteur.js`,
   80 au plus, colonnes projetées) : les e-mails reçus AVANT ce lot comptent sans migration ni écriture. Au-delà
   de 14 jours, Vinted a finalisé la vente (≈ 2 jours après la réception) : l'e-mail ne sort plus rien. Cette
   relecture s'éteint d'elle-même deux semaines après le déploiement (les nouveaux e-mails sont rangés en
   `email_recu_*`, quelques scalaires).
6. Poids : la liaison vit dans `api/_lib/recues-relier.js` (aucun import), la lecture de l'e-mail dans
   `api/_lib/commande-recue.js`, chargée par l'app SEULEMENT s'il y a un e-mail gardé à relire. Le banc de
   vitesse servait `in.(…)` et `ilike.` sans les appliquer (il rendait toutes les lignes : +72 Ko fictifs) :
   `scripts/bancs/_base-volume.cjs` les applique désormais comme PostgREST.

## 3. Décisions prises seul

- La preuve `recue` est une preuve SÛRE (identité : conversation ou pseudo unique). #1983 (« VRM a décidé ») étant arrivée
  sur `main` pendant ce lot, `recue` est ajouté à `TYPES_SURS` (src/colisPartis/regle.js), sa source dite « Vinted :
  reçue par l’acheteur » (`dec.src.recue`, 5 langues) ; audit-colis-deduits §DP et sa mutation.
- Extension 5.609.0 pour la seule règle Vestiaire ci-dessous (§7) ; rien d'autre ne change dans l'extension.

## 4. Preuves

- `node scripts/audit-colis-deduits.cjs` : 55 contrôles verts ; `--prouve` : 17 mutations sur 17 attrapées ;
  sur `origin/main` d'avant : 18 rouges (règle absente).
- Audits voisins verts : identite, statuts, coherence, traduction, quoi-de-neuf, suivi-envoi, frise-source,
  colis-trois, colis-envoi, achat-attend-relais, retrait-preuves, retrait, colis-retrait, retraits-fiables,
  fonctions-api, colis-sortants, frise-transporteur, une-frise ; `npm run build`.
- Banc `scripts/bancs/colis-deduits.cjs` (390 tactile et 1512, clair et sombre, données inventées) : 44 verts ; captures regardées. « Déposé » d’une vente sortie par « reçue » est coché SANS date (l’e-mail date la réception, pas le dépôt).

## 5. Pas vérifié

- Un vrai e-mail entrant après le déploiement (la route est jouée par l'audit sur un faux PostgREST).
- Les 13 e-mails non reliés de la base restent non reliés tant que leurs ventes ne sont pas lues.
- Leboncoin, eBay, Vestiaire : aucun e-mail « reçu » observé, donc rien de fait.

## 7. Le sac Vestiaire (11 déc., « il en manque 2 et le sac »)

Mesuré en lecture seule (formes et nombres seulement) :
- La vente Vestiaire du 7 déc. EST lue (`vc_ventes`) : `etat` ACTION_NEEDED, `statutVc` shipmentInProgress, frise
  `sellerShipment: pending`, bordereau Chronopost capté le 11 déc. (`vc_label_{produit}`, PDF présent, même produit,
  même n° de suivi, même compte, `bordereau.id` de la vente = l'id du bordereau) — **mais `aExpedier: false`**.
- Cause : seule la liste Vestiaire « articles à expédier » posait `aExpedier: true` ; elle n'est plus relue depuis le
  28 nov. (la veille 5.590 lit « Mes ventes » et la frise). `aExpedierVc` rendait donc faux : le sac n'était dans
  aucun « À envoyer », ni Colis, ni « Imprimer N bordereaux » — d'où « pas de bordereau » : le bordereau était relié,
  mais aucun écran d'envoi ne montrait la vente.
- Règle, après fusion avec vestiaire-egalite (déjà sur `main`) : `aExpedierVc` sans `aExpedier: true` =
  aucune preuve d'expédition ET (`attendEnvoiLuVc` : le mot ACTION_NEEDED de « Mes ventes » — leur règle, qui couvre
  le sac — OU `envoiAttenduVc` : AUCUN mot de « Mes ventes » lu, vente connue par une liste de ventes ou un e-mail,
  frise « envoi en attente » ou statut « shipmentInProgress », rien de dit annulé/remboursé/retourné). Le mot relu
  (IN_PROGRESS, CANCELLED…) gagne toujours ; une frise seule ne conclut rien. Recopiée dans l'extension 5.609.0.
- Le bordereau du sac était relié par identité (même produit, même n° de suivi, même compte, `bordereau.id` = l'id
  du bordereau, PDF présent) : il ne manquait que le verdict « à envoyer », dont dépendent tous les boutons d'impression.
- Preuves : audit-colis-deduits §VC (VC1–VC8, 3 mutations), audit-statut-commandes 46 verts ; banc colis-deduits :
  le sac dans « À envoyer », « Imprimer le bordereau » allumé, une vente dite annulée par son statut absente.
- Ventes Vinted du compte principal : sa liste n'est plus relue depuis le 21 nov. ; ses ventes récentes vivent en
  lignes `email_sale_tx*`. Quatre n'ont aucune preuve de départ (suivi jamais lu chez le transporteur, ou bordereau
  sans n° de suivi) et restent « À envoyer » par la règle. « 1 qui n'est pas dans VRM » : probablement un compte dont
  ni la liste ni les e-mails n'arrivent — introuvable dans la base.
