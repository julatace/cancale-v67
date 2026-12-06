# 1er déc. 2026 — Le chien de garde de la fraîcheur (`claude/garde-fraicheur`)

Julien : « je veux que toutes les données soient beaucoup plus fiables ».

## Ce qui s'est passé

Le 23 nov., `/api/v2/my_orders` a répondu 404 sur tous les comptes Vinted. Pendant
9 jours, VRM n'a lu ni ventes ni achats ; annonces et messages arrivaient. Personne
n'a été prévenu : la fraîcheur d'un compte était « la plus récente de ses lignes »
(`api/_lib/comptes-a-relire.js`, `garde-capture.js`) — le compte avait l'air à jour.

Mesuré le 1er déc. (lecture seule, comptes seulement) : 18 comptes Vinted ; la vente
la plus fraîche de la base date de 197 h (≈ 23 nov.) alors que les annonces, les
messages et le profil ont des lectures de moins d'une heure ; **5 comptes** portent
la signature (annonces ou messages < 24 h, ventes > 48 h). Les compteurs `diag` de
l'extension ne comptent PAS ce 404 aujourd'hui (aucune clé `…_404` sur 3 jours) :
la détection ne peut pas s'appuyer sur eux seuls — elle s'appuie sur les frères.

## La règle — `api/_lib/garde-fraicheur.js`

Chaque flux jugé à part, compte par compte. Une CASSURE, jamais un simple âge :

| flux | lu par | retard admis | cassé quand |
|---|---|---|---|
| Vinted ventes, achats, annonces, messages | extension, à chaque visite | 48 h | ses frères (annonces, messages, profil, notifications, porte-monnaie, ventes, achats) ont moins de 24 h, ou l'extension a VU le compte depuis 12 h ; et le flux a plus de 48 h ET 48 h de retard sur eux |
| Vinted avis | extension | 7 j | idem |
| idem, 404/410/forme inconnue | compteurs `diag` du jour et de la veille (≥ 3), ligne `harvest_{uid}_forme_inconnue` | 24 h | frères frais |
| Vestiaire ventes, annonces, messages | extension (lus ensemble) | 48 h | un des trois en retard de 48 h sur les deux autres, frais |
| eBay commandes | serveur, matin et soir | 48 h | un compte ACTIF du registre (jamais le principal sous-entendu) |
| e-mails reçus | serveur | 72 h | après au moins 10 reçus en 21 j |
| suivi transporteur | serveur, toutes les 15 min | rythme + 24 h | un colis au point relais ou en route, pas fini |

Ajouté après l'audit des données du 1er déc. :
- **annonces d'un compte actif** pas relues (ex. depuis le 11 août) alors que profil, messages ou ventes arrivent ⇒
  « Annonces de {compte} en retard » ; un compte inactif depuis août ne crie pas (le rappel « pas relu » en parle) ;
- **« en ligne » du widget** (`widget_stats.onlineAt`, figé au 17 nov. avec « annonces pas lues (2 comptes) ») :
  la route du widget sert le nombre ET sa date (`onlineAt`, `onlineAge`, `onlineRaison`) ; compté il y a plus
  de 2 jours, ou sans date ⇒ `online: null` (« — ») (`api/_lib/enligne-widget.js`) ; plus de 3 jours ⇒ incident
  « Nombre « en ligne » figé · Compté le 17 nov. : annonces pas lues sur 2 comptes », geste : Comptes liés.

Pas surveillés, exprès : offres et détail des transactions (captés au passage d'une
page, leur absence est normale), Leboncoin (lectures par compte : `garde-capture.js`).

Tout s'arrête parce que l'extension est fermée (aucun appareil depuis 48 h et aucune
lecture Vinted depuis 48 h) ⇒ UN incident doux « Extension pas ouverte depuis X »,
jamais « Vinted a changé ». Un seul compte cassé, sans compteur de l'extension ⇒
« Ventes de {compte} en retard » et le geste ; plusieurs comptes ou un compteur ⇒
« Vinted a changé ses pages : VRM ne les lit plus depuis le 23 nov. On corrige. »

## Une alerte par incident

`vrm_fraicheur` (écrite par le serveur seul, `ecrireDedup`) = les incidents EN COURS
(clé `casse:{site}:{flux}` ou `extension`, `depuis`, `ouvertLe`, `notifieLe`). Neuf ⇒
la ligne est écrite PUIS une notification (famille « capture », heures calmes de
`sendPushToAll`), les neufs d'un passage groupés. Déjà là ⇒ rien. Frais de nouveau ⇒
retiré (la ligne de Tout va bien ? et la date des écrans disparaissent au passage
suivant, au plus 12 h). Revenu ⇒ nouvel incident. Lecture ratée ⇒ rien écrit ni envoyé ;
ligne pas écrite ⇒ rien envoyé. Branché au passage du MATIN et du SOIR d'
`api/ship-reminders.js` (`gardeFraicheur`) : aucune 13e fonction.

## Côté app

- `src/fraicheurIncidents.js` (pur) lit la ligne ; `src/DonneesDu.jsx` la projette
  (`select=incidents:data->incidents`, une lecture partagée, 5 min).
- « Tout va bien ? » : une rangée par site et cause (`toutVaBienPoints.js`, type
  `fraicheur`, rang des pannes) ; « On corrige » est neutre (rien à faire) ; extension,
  compte seul, eBay, e-mails portent leur geste. Résumé « Des données sont en retard ».
- Ventes et Achats : « données du 23 nov. » neutre sous le titre (jamais un 0).

## Preuve

`node scripts/audit-garde-fraicheur.cjs` (47 contrôles) exécute le VRAI passage du cron
(`_banc.gardeFraicheur`) contre une fausse base PostgREST aux vraies formes ; rouge sur
le cron de `main` ; `--prouve` : 18/18 mutations rouges.

## Ce qui reste

- L'extension ne compte pas le 404 de `my_orders` (aucune clé `diag`) : la noter
  (`lecture_orders_sold_404`) rendrait le message « Vinted a changé » sûr dès un
  compte. Lot de l'agent du panneau.
- La lecture des ventes elle-même (404 depuis le 23 nov.) n'est pas réparée ici.

## 6 déc. — repris sur main (claude/fin-1577, remplace #1577)

Vraie fusion dans main. Conflits réglés en gardant main : `api/ship-reminders.js` (`_banc` = la sonde des captures du
1er déc. ET `gardeFraicheur` ; `fraicheur` ajouté aussi au retour « relance après 9 h » du 5 déc.), `api/widget.js` (les deux
imports), `audit-rappels-paire` (la sonde des captures exclue ET la date de lecture admise), Ventes (la barre « Plateformes ·
Comptes » du 5 déc. gardée, « données du … » posée dessous, `FiltrePlateformes` retiré par main non remis), i18n.
La sonde des captures (`api/_lib/sonde-captures.js`, propriétaire, tous comptes) et cette garde (vendeur, compte par compte,
« Tout va bien ? » et « données du … ») sont complémentaires.
Preuves : `audit-garde-fraicheur` 56 verts, `--prouve` 22/22 ; banc `garde-fraicheur` vert (casse + vide), 15 rouges sur le
build de main ; `audit-rappels-paire` 16/16.
