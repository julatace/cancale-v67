# 15 déc. — Argent reçu, pas « versement » (lot dates-argent)

Julien, 15 déc. : « Les dates de versement, ça ne veut absolument rien dire. Tu as la vente, donc la date à laquelle
la vente a eu lieu : c'est la date de vente. La date de réception d'argent, c'est quand la vente est finalisée et que
l'argent rentre dans le porte-monnaie. À partir de ça, tu ne fais plus rien : tu ne calcules pas l'argent transféré du
porte-monnaie vers un compte bancaire […]. Tu prends en compte les ventes finalisées durant le mois en cours. »

## La règle, vérifiée sur le code

- **Vinted** (`ventesDeclarables`, App.jsx = `api/_lib/ventes-regle.js` par `audit-bilan-semaine.cjs --recopie`) :
  datée par `datesDeVersement` — transaction 450 « Commande finalisée », relevé du porte-monnaie (CRÉDITS par n° de
  transaction ; les lignes `payout` vers la banque sont écartées, `src/versementReleve.js`), message « Ta vente est
  finalisée », e-mail « Transaction finalisée ». **Conforme** : rien ne lit un virement vers la banque.
- **Vestiaire** : `verseLe` = l'étape « sellerPayment » de la frise de la vente (le paiement au vendeur, la
  finalisation). Conforme.
- **Leboncoin** : date de vente (inchangé, §5).
- **eBay — CORRIGÉ** : depuis le 15 nov., une commande était datée au **versement d'eBay vers la banque** (Finances API,
  `getPayouts`, `_versementEbay`) quand il était lu. C'est exactement le virement que Julien exclut. Retiré : eBay est
  daté au jour de la **commande payée**, toujours (App.jsx, recopie serveur, `Comptabilite.jsx` `tsVers` du bénéfice).
  Les virements eBay restent AFFICHÉS (tableau eBay, « Virements »), ils ne datent ni ne somment plus aucune recette.
  Audits mis à jour : `audit-ebay-tableau-app` C1, `audit-ebay-chiffres` (E-001), `audit-finalise-jour-vente`.
- Le mois = les ventes finalisées dans ce mois : `ym` = mois de la date ci-dessus.
- La banque (`src/banque/rapprochement.js`) RAPPROCHE un relevé bancaire des recettes ; elle ne date rien.

## Les mots

- « versement », « versé(e)(s) », « date de versement », « au versement », « payout » ⇒ « Argent reçu (le) »,
  « Reçu », « date de réception », « au jour où l'argent est reçu » ; pas encore finalisée ⇒ « en attente » (sans
  alerte ni geste) ; un virement d'eBay vers la banque ⇒ « virement ». Parrainage et partenaires ⇒ « payé ».
- Gardé : « versement libératoire » (nom d'une option fiscale de l'URSSAF) et ses traductions.
- Aucune clé de calcul ni identifiant ne change (`versements`, `glo.versement.mot`, `data-*`…).
- 883 valeurs de dictionnaire (fr 184 · en 174 · es 165 · it 181 · de 179) et ~60 textes en dur (exports, PDF, aide,
  e-mails, notifications) ; nouvelles entrées `arq.declare.pourquoi` (« Pourquoi ? » de Combien je déclare, rendue
  dans l'aide « ? » d'ArgentMois.jsx) et la ligne Quoi de neuf `argent-recu-mots`.
- Les anciennes lignes de « Quoi de neuf » (historique daté) ne sont pas réécrites.

## Preuve

`scripts/audit-argent-recu.cjs` : T (dictionnaires des 5 langues + textes en dur), R (la règle ne lit aucun champ de
virement ; EXÉCUTÉE : eBay payée en novembre, virée en décembre ⇒ novembre ; Vinted vendue le 20 nov., finalisée le
2 déc. ⇒ décembre ; une ligne `payout` du relevé ne date rien), P (la phrase « Pourquoi ? »). **13 rouges sur
origin/main** (`--racine=`) ; mutations `texte` · `regle` · `releve` · `pourquoi` ⇒ 1 · 2 · 1 · 1 rouges.
