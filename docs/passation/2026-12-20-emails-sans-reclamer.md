# 20 déc. — E-mails : « C’est à moi » n’existe plus

## La décision (Julien, 20 déc.)

> « Sur e-mail, on ne dit plus "c'est à moi", ça n'existe plus. Chaque utilisateur a une
> adresse mail de transfert attribuée à lui ; comme ça on sait exactement à qui appartient
> chaque adresse mail. Le "c'est à moi", c'est plus possible. »

## Ce qui a changé

- **Serveur** (`api/email-rattacher.js`) : la réclamation (POST sans `mode`) répond **410
  `reclamation-fermee`** avant toute lecture, quel que soit le corps ou la session. Le rejeu,
  la lecture des pièces gardées et le vidage de la ligne mise de côté sont retirés.
  `GET ?mode=liste` rend toujours `emails: []` et `reclamation: false` ; au seul propriétaire
  de l'installation, il rend encore le NOMBRE d'e-mails sans vendeur. Un e-mail arrivé avant
  que son adresse soit reliée à un compte reste compté (cause `reliee`) : plus personne ne le
  récupère, il ne disparaît pas du nombre.
- **On ne jette rien** : un e-mail qu'aucune adresse n'attribue reste entier sous le
  propriétaire neutre (pièces jointes comprises) — simplement plus réclamable.
- **App** : retirés l'onglet « À rattacher » (E-mails → Relier ma boîte), la section
  « E-mails à rattacher » de la Boîte, le geste « dis s'il est à toi » de l'Aperçu, la ligne
  « E-mails mis de côté → Rattacher » de la Santé des données, le rattrapage automatique de
  Ma journée / Achats / Colis, « Réessayer les N e-mails » et les phrases qui promettaient
  « proposés une fois confirmée ». Clés `v2.mail.q.*` et associées retirées des 5 langues.
- **Le chemin qui attribue** : l'adresse de transfert unique de chaque vendeur
  (`mode=adresse-unique`, `api/_lib/adresse-reception.js`) — jeton aléatoire de 24 caractères,
  index au propriétaire neutre, un index déjà pris n'est jamais réécrit (adresse neuve).

## Preuves

- `scripts/audit-email-rattacher.cjs` EXÉCUTE la route : 225 réclamations fabriquées
  (5 jetons × 9 lignes × 5 corps) → toutes 410, aucune requête, rien écrit ni effacé ; la liste
  n'est jamais relue pour proposer ; le nombre reste dit au propriétaire. Rouge sur
  `origin/main` (23 rouges) et sur trois mutations (session lue avant le refus, liste qui
  propose, compte qui oublie les `reliee`).
- `audit-robustesse-serveur` (Q) : la quarantaine et sa pièce restent entières ; mutation
  « réclamation rouverte ».
- `audit-preuve-adresse`, `audit-sante-donnees`, bancs `emails-mis-de-cote`,
  `design-v2-messages`, `emails-stats-clairs`, `reception-emails`, `sante-donnees`,
  `revue-parfaite-c`, `scripts/tests/espace-emails-interface.cjs` : jugent l'ABSENCE (aucun
  onglet, aucun bouton, aucun POST), même face à une route d'avant qui rendrait des e-mails.

## À trancher par Julien

Les **adresses déclarées et prouvées** (`api/_lib/preuve-adresse.js`, Réglages → E-mails →
Adresses) restent en service : un vendeur y déclare SA propre adresse (Gmail…), un lien part
à cette adresse, son clic depuis SA session la prouve ; ensuite les e-mails que la boîte
collective reçoit pour elle lui sont attribués. Ce n'est pas un « c'est à moi » (rien ne se
réclame après coup, la preuve passe par la boîte elle-même), mais c'est un second chemin
d'attribution, à côté de l'adresse de transfert unique. Le retirer demande sa décision (les
vendeurs qui transfèrent encore vers la boîte collective verraient leurs e-mails partir en quarantaine).
