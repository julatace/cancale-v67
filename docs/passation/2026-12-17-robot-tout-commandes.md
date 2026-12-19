# 17 déc. — Le robot dit tout ce qu'il envoie, et les commandes se relisent seules (extension 5.684.0)

## Ce que Julien a vu (Orion, iPhone)
- La pastille disait « Mis à jour : — » alors que l'extension lisait ses pages.
- Le robot disait « Rien envoyé à VRM ».
- Ventes et achats de shop_cancale jamais relus. La dernière lecture de la liste des commandes date du 5 nov. (`seen_urls`).

## Les causes, mesurées en lecture seule sur la base
1. **La trace « mis à jour »** n'était nourrie que par `annoncerCapteUn` (les annonces). Les messages, versements, profil, transactions, Leboncoin et Vestiaire ne la touchaient jamais. Après un rechargement, rien n'était relu : d'où « — ».
2. **« Rien envoyé »** tombait dès que la trace était vide, même quand des envois avaient eu lieu. Un envoi refusé n'était jamais dit.
3. **Commandes sur Orion.** Le diagnostic de l'appareil (ver 5.676.0, 17 déc.) montre `lecture_commandes_essai_sold_0` / `purchased_0`, `nouvelle_ratee_*_0` et `lecture_relais_pret`. L'essai à l'adresse connue partait déjà, mais le relais de la page (`inject.js`, `CANCALE_VINTED_REQ`) n'acceptait que les chemins relatifs `/api/`. Il jetait donc l'adresse entière `https://api.vinted.fr/escrow-orders/…` sans répondre (statut 0).

## Les décisions de Julien
- « C'est pas normal, elle doit être capable de lire toute seule. »
- « Oui, d'avance » — **« pour que les autres n'aient pas à faire ça »**. L'adresse de la liste de « Mes commandes » (`/escrow-orders/api/v2/current-user/escrow-orders`, la même pour tout compte) est fournie avec l'extension. Elle part sur l'hôte d'API du domaine de l'onglet du compte.

## Ce qui est livré (5.684.0)
### Le journal de chaque capture (`src/robotJournal.js`, recopié dans le fond)
- **Envoi accepté** : « Envoyé à VRM · Messages : 3 (+1) ».
- **Envoi refusé ou raté** : la raison (réseau, session, jeton, refus, base) et un geste de 8 mots au plus.
- **Lecture sautée** : la raison (budget, pause, captcha, autre compte, prudence, stockage).
- **Écriture identique sautée** : « rien de neuf ».
- **Regroupement** : par heure et par sorte (×N). Rien n'est jeté.
- « Pas su » s'écrit « — ».
- « Rien envoyé » ne s'affiche que si rien n'a été tenté, et dit pourquoi.

### La pastille du petit panneau
- Après un rechargement, elle montre la dernière heure gardée, jamais « — ».
- Un envoi raté y est dit avec sa raison.
- Compte reconnu mais rien d'envoyé encore : elle **lit seule** (sur Vinted, la lecture de la visite, `runActive`, lancée au plus une fois par 5 min, sous ses gardes). La pastille dit alors « Lecture en cours », ou « Vinted en pause · reprise seule ». Sur Leboncoin et Vestiaire, elle dit « Lu en passant sur la page ».
- « Ouvre tes annonces » ne reste que si le compte de l'onglet n'est pas reconnu (aucune lecture possible). « Pourquoi ? » du robot le dit : « Compte de l’onglet pas reconnu : ouvre tes annonces une fois ».

### Les commandes
L'ordre de lecture :
- d'abord une adresse **apprise** de sa page (si Vinted a changé l'adresse) ;
- sinon l'adresse **connue d'avance** ;
- l'adresse connue ne repart pas si l'adresse apprise a rendu la liste.

Ce que fait chaque cas :
- **Lecture** : seule, depuis l'onglet du compte, dans la lecture de la visite. Elle reste sous son plafond par heure (`moissonPermise`), une requête à la fois dans la file de Vinted, avec la pause 403/429 (le frein arrête la série).
- **Autre forme de réponse** ⇒ `null`, rien n'est écrit, et le robot dit « Commandes : Vinted a changé ses commandes ».
- **404 de l'adresse connue** ⇒ pause de 24 h (`vrmListeCmdAbsente`). C'est seulement dans ce cas que le robot dit « ouvre Mes commandes une fois ».
- **Une panne (500)** ne pose ni pause ni ce geste.
- **Liste lue** ⇒ « Relu sur Vinted · Ventes : N ».

Le relais d'Orion (`inject.js`) laisse maintenant passer cette adresse, et elle seule : GET, https, hôte `api.vinted.<domaine de la page>`, sans identifiant dans l'adresse. Il refuse un autre domaine (.fr depuis .it), une autre adresse entière et http.

## Preuves
- `scripts/audit-commandes-adresse-connue.cjs` exécute le vrai `background.js`, Orion compris, et passe la requête par la vraie porte du relais extraite d'`inject.js`.
  - Sur origin/main : 11 en échec. K6 rejoue exactement la panne d'Orion : la requête est jetée, aucune vente n'est rangée.
  - Mutations : 8/8 rouges (`--prouve`).
- `scripts/audit-robot-tout.cjs` : une vérification par sorte de capture, sur le paquet Orion.
  - Rouge sur origin/main.
  - Mutations : 8/8 rouges.

## Geste de Julien
Installer l'extension 5.684.0 (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`). Il n'a rien à ouvrir à la main pour les commandes.
