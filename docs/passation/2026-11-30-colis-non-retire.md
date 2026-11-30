# 30 nov. 2026 — lot « colis-non-retire » : un colis pas retiré n'est plus « disponible »

Julien : « quand on ne va pas chercher un colis, je veux que le statut soit mis à jour en temps réel pour ne pas qu'on
ait l'impression que le colis est toujours disponible. Il faut bien que ça soit marqué retourné à l'acheteur en attente
de remboursement… tu peux même regarder sur le statut du transporteur à chaque fois. »
Puis (Autry-Donna) : « Ce n'est pas normal qu'il y ait encore ça là. J'ai reçu le remboursement aujourd'hui. Même si je
n'ai pas réactualisé Vinted, ça doit être en automatique. C'est un numéro de suivi, donc tu es capable de le lire. »

## 1. Mesure (code et passations, AUCUNE lecture de la base de production dans ce lot)

Ce qui existait déjà (et reste) : la règle des retraits (`pickupUnion`, Comptabilite) sortait de « à retirer » un colis
que le transporteur, l'e-mail ou la commande disaient reparti (bloc « repartis », 30 jours) ; le widget et le rappel du
matin par `finDeCommandeAchat` / `sortiParSuivis` ; le serveur relit seul le transporteur d'un colis au point toutes les
15 min (`RYTHME_MS.disponible`, passage GitHub `colis-frais.yml` 6 h–23 h, api/_lib/colis-frequent.js), un retour en
cours toutes les 2 h, et les retours qu'IL poste (`depart_*`). Ce qui était FAUX :

| défaut | où | preuve (exécutée sur origin/main) |
|---|---|---|
| « Commande non réclamée - Retournée à l'expéditeur.rice » se lisait **« En route »** (le motif `expédi` attrapait « l'expéditeur ») | `etapeAchat` (App.jsx) — tableau et rangées d'Achats | audit E1 : `{"label":"En route","step":2}` |
| un achat que Vinted dit encore « au point relais » mais que le TRANSPORTEUR dit reparti (par SON n°) restait **« À retirer »** dans la liste d'Achats | `achatStage` ne recevait pas la preuve | audit E2 : `{"label":"À retirer","step":3}` |
| remboursé prouvé par e-mail ⇒ « Annulé » (rien ne disait « Remboursé ») | `etapeAchat` | audit E3 |
| le bloc des repartis disait « Remboursement à vérifier » même REMBOURSÉ, et le comptait dans le montant | Colis → À retirer / Achats | banc N4 |
| **Autry** : un retour REMBOURSÉ (e-mail « … a été remboursée », même n°) restait **30 jours** dans « À renvoyer » | `retoursAchat` | audit A1 : `{"c":["rembourse"],"a":[]}` |
| **Autry** : le litige d'un achat remboursé restait ouvert tant que l'extension n'avait pas relu « Mes commandes » (les litiges lisaient la liste BRUTE, pas `buysBase` qui porte les remboursements prouvés) | `litigesSuivis` | audit A4 |
| « Retournée à l'expéditeur » seul (sans « non réclamée ») n'était pas un retour pour le serveur | `finDeCommandeAchat` | audit S2, S3 |

Formes RÉELLES servies (aucune inventée) : le statut Vinted mesuré le 6 sept. (3 achats) et la transaction 430
« non réclamée – retournée » (21 nov.) ; `retour_expediteur` de Chronopost (codes R) et de Vinted Go (groupes `return*`
relevés le 29 oct., passés ici par le VRAI lecteur `lireReponseVintedGo`) ; l'e-mail « retourné à l'expéditeur » par la
vraie règle phrase par phrase. **Mondial Relay** : un retour n'a JAMAIS été vu (api/_lib/transporteurs.js) — un libellé
inconnu reste `inconnu` ⇒ « à vérifier », le texte montré tel quel ; « a quitté le point sans être retiré » ⇒ « à
vérifier » (ambigu, jamais « retourné »). Relais Colis et Colissimo : pas lus chez le transporteur (e-mails seulement).

## 2. La règle (une seule) — `api/_lib/colis-non-retire.js`

`etatColisNonRetire({ statut, etat, transporteur, emailRetour, retire, remboursement, limiteDepassee, prouve })` :
`retire` (un retiré gagne toujours) · `rembourse` (reparti ET remboursement prouvé — src/coutAchatNet.js) · `retourne`
(reparti, remboursement pas encore prouvé) · `a_verifier` (limite passée sans preuve, incident, libellé inconnu : la
raison et le texte) · `null` (la règle des retraits d'avant). `statutRetourneExpediteur` (la forme Vinted) est lue par
`finDeCommandeAchat` (serveur : widget, rappel du matin) et par l'app — une règle, un propriétaire.

Les mots (5 langues, `colisnr.*`) : « Retourné à l'expéditeur · remboursement en attente », « Remboursé ».

## 3. Le branchement

- Achats : `etapeAchat` lit la règle (`reparti` = la preuve trouvée par `pickupUnion` : `txRepartis`, par identité) ;
  le tableau a une case **« Retourné »** montrée par défaut (un remboursé va dans « Annulé », fini).
- Bloc des repartis (Colis → À retirer, « Argent à vérifier », et Achats) : puce « remboursement en attente » ou
  « Remboursé » (`data-non-retire`) ; un remboursé reste dit (30 j, même coupure) mais sort du montant.
- Autry : `retoursAchat` range un retour remboursé tout de suite sous « remboursés ou plus anciens » (plié, visible) ;
  `litigesSuivis` lit `buysBase` (remboursements prouvés) ; Ma journée ne refait pas une ligne de litige pour un achat
  qui a sa carte de retour.

## 4. Relecture du statut

Rien de neuf à payer ni de nouvelle fonction (12 max) : le serveur relit déjà un colis au point toutes les 15 min
(jusqu'à `fini` : après sa date limite aussi), un retour toutes les 2 h jusqu'à « rendu », les retours qu'il poste
(`depart_*`), par le passage GitHub toutes les 15 min de 6 h à 23 h — sans l'extension ni l'app ouverte. L'e-mail de
remboursement est rangé à l'arrivée (`email_rembachat_{tx}`). L'audit P1–P3 tient ces rythmes.

## 5. Preuves

- `scripts/audit-colis-non-retire.cjs` : **36 verts** ; sur origin/main (arbre archivé, audit copié dedans) **25 rouges**
  (dont E1 « En route », E2 « À retirer », A1 Autry, A4) ; `--prouve` **11/11** mutations attrapées.
- Banc `scripts/bancs/colis-non-retire.cjs` (1512 et 390, clair et sombre, formes mesurées) : voir le rapport de PR.
- Audits voisins relancés (colis, retrait, widget, retours, statuts, identité, cohérence, fonctions-api, traduction,
  quoi-de-neuf) — voir la PR.

## 6. Limites

- Mondial Relay ne dit jamais « retour » dans ce que VRM lit : un colis MR non retiré passe « à vérifier » à sa date
  limite (texte montré), « retourné » seulement quand Vinted (statut / transaction) ou un e-mail le dit.
- Le remboursement se prouve par l'e-mail « … a été remboursée » (même n°) ou la transaction annulée lue ; un
  remboursement vu seulement sur la banque n'est pas lu.
- Le cas réel d'Autry n'a pas été relu en base (pas d'accès) : si son e-mail de remboursement n'est pas arrivé à VRM
  (script Gmail, `EMAIL_INBOUND_SECRET`), la carte reste « livré au vendeur · remboursement en attente ».

Geste de Julien : aucun.
