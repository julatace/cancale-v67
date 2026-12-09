# 9 déc. 2026 — eBay : paiements en attente, acheteurs qui reviennent, lien fournitures

Branche `claude/ebay-paiements-fideles`. Trois ajouts eBay, en lecture seule ou en lien simple.
Rien n'écrit chez eBay, rien n'est rangé en base, rien n'est acheté.

## 1. Paiements eBay en attente (Argent · eBay, en haut)

- **Route** : action `paiements` de `api/ebay.js` (aucune fonction de plus : 12 au plus), code dans
  `api/_lib/ebay-tableau.js` (`creerTableauEbay().paiements`), règles pures dans
  `api/_lib/ebay-paiements.js` (lues aussi par l'app).
- **Lectures** (Finances API, `apiz.ebay.com`, appels SIGNÉS comme `argent`) :
  `seller_funds_summary` (retenu, disponible, en cours), `payout` sur 90 jours,
  `transaction?filter=transactionStatus:{FUNDS_ON_HOLD}` (3 pages de 200 au plus).
- **Ce qui est montré** :
  - le montant **retenu** par eBay (`fundsOnHold`) ;
  - chaque retenue : sa commande, son montant, **la raison telle qu'eBay l'écrit** (`transactionMemo`,
    mot pour mot) et **la date de libération seulement si eBay l'écrit en date complète** (AAAA-MM-JJ dans
    son texte) — sinon « Date de libération non donnée » ; jamais une date devinée ;
  - le **prochain versement** = le versement LANCÉ (`INITIATED`) le plus ancien, avec sa date ; sans
    versement lancé, l'argent disponible avec « Date pas encore donnée par eBay » ;
  - les **5 derniers versements arrivés** (`SUCCEEDED`), le plus récent d'abord ;
  - une **autre devise** (GBP, USD…) dans un groupe « Autres devises, à part » — jamais convertie ni
    additionnée à la devise du compte ;
  - la **couverture** sous le retenu : « Détail lu pour tout le montant retenu. », « Détail lu : X sur Y. »,
    « Détail lu en partie seulement. » ou « Détail des retenues pas lu. ».
- **Pannes** : solde pas lu ⇒ `ok:false` sans aucun chiffre ; l'écran dit « — » et « Réessayer » (jamais 0).
  Détail des retenues ou versements pas lus ⇒ `null` + leur raison (jamais `[]`), le reste reste affiché,
  avec « Réessayer » à côté de la partie manquante. Jamais « encaissé ».
- ⚠️ **NON MESURÉ** : aucune réponse réelle de la Finances API n'a été vue (comme pour `argent`).
  La forme vient de la documentation d'eBay ; `developer.ebay.com` n'était pas joignable depuis la
  session. Si eBay écrit sa date de libération autrement (« Jun 1 » sans année), l'écran dit « non
  donnée » et montre la raison, qui contient le texte d'eBay — rien n'est inventé.

- **Pas de doublon** : dans Argent · eBay, « Paiements en attente » REMPLACE le calendrier des versements
  (en route, au prochain, arrivés : le même argent) ; l'historique des versements ne répète pas ceux déjà
  montrés (titre « Versements plus anciens »). La règle `calendrierVersements` reste pour Ma journée ; le banc
  `ebay-tableau` (G6) suit le changement.

## 2. Acheteurs qui reviennent (Clients · eBay) — information seule

- Règle `fideliteAcheteur` dans `api/_lib/ebay-crm-regle.js` (la même pour la route et l'app) ; l'annuaire
  (`crmacheteurs`) porte `achats`, `dates`, `aVerifier`, `revient` ; la fiche (`crmfiche`) porte `fidelite`.
- **Identité** : l'identifiant eBay seul (casse ignorée). Un pseudo masqué (« c***e ») n'est jamais regroupé ;
  deux comptes au même nom restent deux acheteurs.
- **Un achat** = une commande payée, pas annulée. Un paiement pas confirmé ou une annulation en cours n'est
  pas compté et est NOMMÉ (« 1 commande à vérifier, pas comptée »). Deux achats ou plus ⇒ « Revient ».
- **Écran** : dans la liste, « Revient » à droite et « 3 achats · 7 déc., 29 nov., 30 oct. » ; dans la
  fiche, « Acheteur qui revient », le nombre, toutes les dates, « Information seule. Rien n'est envoyé. »
- ⚠️ **Aucune action** (Julien a refusé les segments et les offres aux anciens acheteurs, §3) : aucun
  automatisme ne lit cette règle (contrôle F10 de l'audit).

## 3. Lien « Fournitures d'envoi » (Tableau · eBay, en bas)

- `src/ebay/fournitures.js` : eBay.com ⇒ la boutique officielle d'eBay
  `https://www.ebay.com/str/ebayshippingsupplies` ; les autres marchés (eBay.fr, .co.uk, .de, .it, .es) ⇒ la
  recherche « fournitures d'envoi » SUR ce marché (aucune boutique officielle connue là-bas) ; un marché
  inconnu ⇒ eBay.fr.
- Une rangée-lien (`<a target="_blank" rel="noopener noreferrer">`), « Cartons et enveloppes sur eBay »,
  « S'ouvre chez eBay. VRM n'achète rien. » Aucun appel, aucun paiement, aucune étiquette (§2.8).
- ⚠️ Les adresses n'ont pas pu être ouvertes depuis la session (réseau fermé) : à vérifier d'un toucher.
- ⚠️ Piège rencontré : la clé `ebf.titre` existait déjà (« Mes favoris eBay », `ebayLecture.js`) et
  `audit-traduction` ne voit pas une clé définie deux fois — la carte affichait le mauvais titre (vu sur la
  capture). Clés renommées `ebfo.*` ; l'audit du lot exige que chacune de ses clés n'existe qu'une fois (U8b).

## Preuves

- `node scripts/audit-ebay-paiements-fideles.cjs` : 38 contrôles verts (route EXÉCUTÉE contre un faux eBay
  qui vérifie la signature Ed25519). `--avant` (origin/main) : 31 rouges. `--prouve` : 18/18 mutations
  rougies (doublon de versements, clé déjà prise, libération devinée, raison oubliée, prochain = arrivé, devises mêlées, couverture toujours
  entière, retenues `[]`, solde à 0, non signé, regroupé par nom, annulée comptée, seuil 1, fiche sans
  fidélité, « 0 » à la place de « — », lien qui achète, autre pays, texte « paires »).
- `scripts/bancs/ebay-paiements-fideles.cjs` : 390 px et 1512 px, clair et sombre, plus la panne et
  « Réessayer ». Captures `scripts/bancs/captures/ebay-paiements-*.png`, regardées.
- Restés verts : `audit-ebay-tableau`, `audit-ebay-crm`, `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-vendeur-generaliste`, `audit-vocabulaire-article`.

## Geste de Julien

Aucun. Ouvrir Ventes · eBay → Argent pour voir l'argent retenu, Clients pour les acheteurs qui reviennent.
