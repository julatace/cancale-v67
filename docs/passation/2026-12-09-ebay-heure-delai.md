# 9 déc. 2026 — eBay : meilleure heure de mise en ligne et délai d'envoi

Branche `claude/ebay-heure-delai`. Deux gestes demandés pour « le meilleur outil eBay ».

## 1. Les heures de vente (faits comptés, jamais devinés)

- Règle pure : `src/ebay/meilleureHeure.js`.
  - `heuresDeVente(commandes)` compte SES commandes eBay déjà rangées (`ebay_orders*`, celles que l'écran lit déjà). Une vente compte si elle est payée ou remboursée après paiement, et pas annulée (`estVenteEbay`). Chaque commande compte une fois (`compte:orderId`).
  - L'heure et le jour sont pris à **Paris** (`Intl`, `Europe/Paris`), heure d'été comprise.
  - Rendu : le nombre de ventes, les ventes par heure et par jour, les 3 premières de chaque, la meilleure heure et le meilleur jour.
- **Moins de 20 ventes** (`VENTES_MIN`) : l'écran dit « N ventes eBay, il en faut 20. » et ne propose rien.
- **Égalité en tête** : pas de meilleure heure (ou pas de meilleur jour), et rien n'est proposé (« Aucune heure ne se détache encore. »).
- Écran : eBay → Tableau, groupe « Tes heures de vente eBay » (`HeuresVenteEbay`, `src/ebay/EspaceEbay.jsx`). Chaque ligne donne le créneau et son nombre de ventes. Le pied dit « Heure de Paris, sur N ventes eBay. »

## 2. « Programmer à la meilleure heure » (son choix, éteint par défaut)

- Dans « Vendre sur eBay » (`EbayPublier`, `src/ecrans/Ebay.jsx`), une case **décochée** à chaque ouverture et remise à zéro par `reset()`. Elle n'apparaît que s'il y a au moins 20 ventes et une heure seule en tête ; sinon, la raison est écrite à sa place.
- L'heure proposée est la prochaine occurrence de la meilleure heure, au moins 20 min plus tard (`prochaineMeilleureHeure`). Si un jour est seul en tête, elle tombe ce jour-là.
- Quand la case est cochée :
  - le N° est exigé ;
  - une vérification à blanc part **avec** l'heure, pour avoir les frais de CETTE heure ;
  - si les frais restent inconnus, rien ne part (« Frais d'eBay inconnus, rien n'est parti. ») ;
  - **SA confirmation** dit l'heure et les frais ;
  - enfin `publish` part avec `scheduleTime`, `uuid` et `fraisVus`.
- Route (pas de nouvelle fonction, `api/ebay.js` `handlePublish`) : `scheduleTime` se valide comme un lot programmé, dans cet ordre :
  1. heure entre 15 min et 3 semaines (`heureProgrammation`) ;
  2. état connu ;
  3. N° ;
  4. uuid ;
  5. `fraisVus`.

  Ensuite, la route **revérifie** chez eBay (`VerifyAddFixedPriceItem`). Si le total dépasse les frais vus ⇒ 409, rien ne part. Si les frais sont inconnus ⇒ 502. Un 488 passe par `confirmerDoublon`. Le résultat est `resultatProgramme` (même forme que les lots programmés).
- Sans `scheduleTime`, la publication est **inchangée**.

## 3. Délai d'envoi eBay (date lue, jamais estimée)

- La date vient de `limiteEnvoiEbay`, la règle qui existait déjà dans `api/_lib/ebay-a-expedier.js`. Elle lit `lineItems[].lineItemFulfillmentInstructions.shipByDate`, sinon `fulfillmentInstructions.shipByDate`, et garde la plus proche.
- `fulfillmentStartInstructions` ne porte pas de date limite dans la doc d'eBay : il ne sert qu'au type d'envoi (SHIP_TO).
- Nouveau, dans le même fichier :
  - `delaiEnvoiEbay(limite, maintenant)` rend `{ms, passe, j, h, m}`, ou `null` si la date n'a pas été lue ;
  - `texteDelaiEbay` rend « Reste 2 j 5 h », « Reste 3 h 0 min », « Reste 12 min » ou « Date limite eBay passée ». Pas su ⇒ « — ».
- Écrans, toujours par la règle propriétaire `colisEbay` (aucune copie) :
  - eBay → Tableau, groupe « Délai d'envoi eBay » (`DelaiEnvoiEbay`). Il suit l'ordre de `colisEbay` (la plus proche d'abord ; sans date, à la fin). Chaque rangée dit « Avant le … » ou « Date d'eBay pas lue ». Le compte à rebours se rafraîchit chaque minute.
  - Ventes → À envoyer / Commandes (`src/natif/ecrans/Ventes.jsx`). Le compte à rebours est sur la rangée eBay, et sur la fiche (« Délai d'envoi eBay »). Il passe par `rangsEnvoyerNatif` (`src/ecrans/Comptabilite.jsx`), puis par `rangeeEnvoyer` (`src/ventes/modeleVentes.js`).
- **Choix d'ordre** : Julien a décidé le 9 nov. que la liste « À envoyer » se range du plus récent au plus ancien. Elle n'a pas été retriée. La liste rangée par urgence est celle du Tableau eBay, et chaque rangée de Ventes porte son compte à rebours.
- Aucune carte de reproche : une date passée s'écrit « Date limite eBay passée », en gris comme le reste (pas de rouge, pas d'orange).

## Preuves

- `scripts/audit-ebay-heure-delai.cjs` : 51 contrôles verts, couvrant :
  - les heures et les seuils ;
  - le délai et la règle propriétaire ;
  - la vraie route `publish`, exécutée avec un faux eBay ;
  - les écrans et les 5 langues.

  Il échoue sur l'arbre d'origin/main (20 KO). Les 7 mutations qui affaiblissent la règle le font toutes passer au rouge : seuil, égalité, UTC au lieu de Paris, date estimée, route qui n'envoie pas l'heure, case cochée par défaut, liste retriée.
- `scripts/bancs/ebay-heure-delai.cjs` : couvre 390 px et 1512 px, en clair et en sombre (Tableau, Commandes, formulaire). Il vérifie :
  - la case décochée ;
  - « Annuler » n'envoie rien ;
  - `publish` part avec `scheduleTime` ;
  - sans la case, rien n'est programmé.

  Captures dans `scripts/bancs/captures/ebay-heure-delai-*.png`.

## Pas mesuré sur ses vraies données (à voir au premier usage)

- La présence réelle de `shipByDate` sur SES commandes eBay. eBay la documente ; si elle manque, l'écran dit « — », jamais une date inventée.
- Le montant de `SchedulingFee` sur eBay.fr. Il est lu à la vérification et montré dans la confirmation ; la route refuse s'il augmente entre-temps.

## Geste de Julien

Aucun n'est obligatoire. S'il veut essayer : dans « Vendre sur eBay », cocher « Programmer à la meilleure heure », puis lire les frais annoncés avant de dire « Oui, programmer ».
