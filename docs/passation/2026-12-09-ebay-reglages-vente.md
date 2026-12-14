# 9 déc. 2026 — eBay › Réglages de vente (lot `ebay-reglages-vente`)

Julien : « fais tout ». Branche `claude/ebay-reglages-vente`. Quatre réglages eBay dans UNE page
(Réglages → eBay → « Réglages de vente », `src/ebay/ReglagesVenteEbay.jsx`), un compte eBay à la fois
(`EbayActionCompte`). Route : `api/ebay.js`, actions par paramètre (toujours 12 fonctions) :
`ventelire` · `venteexigences` · `venteretour` · `venteappliquer` · `encherefrais` · `encherelancer`.
Règles serveur : `api/_lib/ebay-reglages-vente.js` ; règles pures partagées : `src/ebay/reglagesVente.js`.

## 1. « Vente à l'étranger gérée par eBay » — n'existe pas pour eBay.fr
Vérifié le 9 décembre 2026 (developer.ebay.com et ebay.fr injoignables depuis la session : vérification par
la recherche web, extraits des pages officielles) :
- aide eBay.fr « Livraison internationale pour les vendeurs » (help id 4182) et « Achat et livraison à
  l'international » (help id 4057) : le **Service de livraison internationale** d'eBay n'est ouvert qu'aux
  vendeurs situés au **Royaume-Uni et aux États-Unis** ; ailleurs, « services de livraison internationale
  standard » (le vendeur choisit pays, service et frais) ;
- doc Account API (type `FulfillmentPolicy`, champ `globalShipping`) : ce champ dit l'ancien **Global Shipping
  Program** ; « eBay International Shipping is an account level setting; no field needs to be set in a
  Fulfillment business policy ».

Donc : rien n'est écrit dans sa politique d'expédition (il n'y a rien à y écrire). La page le DIT
(`data-evente-intl="absent"` pour EBAY_FR/DE/IT/ES ; « réglage de ton compte, sur eBay » pour GB/US ;
`pas-su` ailleurs). §2.8 rappelé : l'acheteur paie le port, VRM n'achète aucune étiquette. Table :
`INTERNATIONAL` (à revérifier si eBay ouvre le programme en France : changer la table, la date, ce récit).

## 2. « Filtrer les acheteurs à risque » — exigences OFFICIELLES d'eBay
Trading `GetUserPreferences` (`ShowBuyerRequirementPreferences`) / `SetUserPreferences`
(`BuyerRequirementPreferences`). Deux réglages : « Seulement mon pays de livraison »
(`ShipToRegistrationCountry`) et « Bloquer après des impayés » (`MaximumUnpaidItemStrikesInfo`, 2–5 sur
30 j / 6 mois / 12 mois ; l'interrupteur pose 2 sur 12 mois).
- Rien n'est écrit qu'eBay n'a pas d'abord RENDU : conteneur absent ⇒ `exigences: null`, « eBay ne les rend
  pas ici », aucun interrupteur, et la route refuse (409) d'écrire.
- On renvoie le conteneur LU, seuls les deux réglages remplacés (aucun enfant perdu) ; puis RELU : « fait »
  seulement si eBay rend la valeur posée, sinon « incertain ».
- ⚠️ **NON MESURÉ sur son compte** : la forme vient de la doc Trading, pas d'un appel réel (doc injoignable de
  la session). Si eBay ne rend pas ce conteneur, la page reste en « pas su » — c'est le comportement voulu.
- Aucune liste noire maison, aucun jugement par ressemblance.

## 3. « Règles de retour en un toucher »
Aucun / 14 / 30 jours, qui paie le renvoi (l'acheteur · moi). « Appliquer à mes annonces (N) » :
1. `venteretour` : la politique de retour du compte (Account API `return_policy`) trouvée À L'IDENTIQUE
   (aucune création), sinon créée (« VRM · retours 30 j · acheteur ») ; compte sans politiques de vente ⇒
   rien à créer (`sansPolitiques`) ;
2. `venteappliquer` par morceaux de 10 (`ReviseItem` : `SellerReturnProfile`, ou le bloc `ReturnPolicy` pour
   un compte sans politiques) — chaque appel relit TOUTES les pages des annonces en ligne et exige
   `nVu` = ce nombre (changé ⇒ 409, rien) ; une annonce plus en ligne ⇒ « refusé » pour elle.
Le nombre N est lu en entier (≤ 10 pages de 200) ; pas lu ⇒ « (—) », bouton éteint. Un vendeur pro ne peut
pas poser « aucun » (droit de rétractation). Scope : `sell.account`, déjà accordé — **pas de reconnexion**.

## 4. « Enchères »
Depuis une annonce à prix fixe EN LIGNE (une paire, sans variantes, SKU `VRM-{n°}`) :
- prix de départ ET réserve jamais sous le **plancher** (prix mini, sinon achat + 10 %, + majoration eBay —
  `plancherEbay`/`gardePlancher`) : le plus HAUT de celui publié par l'app (`vrm_planchers_ebay`) et de celui
  que l'app recalcule (`plancherC`) ; aucun ⇒ **refusé et dit** ; réserve > départ (règle d'eBay) ;
- durée 1/3/5/7/10 j ; **fin à SON heure** : l'app propose le soir (20 h, `finProposee`), il la change ; le
  début programmé = fin − durée (`ScheduleTime`, 15 min à 3 semaines) ;
- « Voir les frais » : `VerifyAddItem`, chaque frais par nom (dont `ReserveFee`) AVANT ; la feuille dit aussi
  « eBay facture la réserve » dès qu'une réserve est tapée ;
- « Mettre aux enchères » (confirmé) : frais revérifiés (plus chers ⇒ 409, rien), l'annonce fixe TERMINÉE
  (`EndFixedPriceItem`, le chemin de SON clic) PUIS `AddItem` avec UUID — jamais deux annonces de la paire ;
  le SKU est gardé : une vente sur eBay retire les autres sites comme avant ;
- le corps est recopié de l'annonce RELUE (titre, description, catégorie, état, photos, caractéristiques,
  politique de retour/paiement) ; **aucun bloc de livraison** ni politique d'expédition (§2.8).
- La même garde du plancher s'applique aux autres chemins (`publish`, `pubverify`, `programmer` avec
  `format: 'enchere'`) : une enchère sous le plancher, ou sans plancher, est refusée avant eBay.
- Si l'AddItem échoue APRÈS la fin de l'annonce fixe : dit (« remets-la en vente depuis tes invendus »).

## Preuves
- `node scripts/audit-ebay-reglages-vente.cjs` : la VRAIE route devant un faux eBay, 53 contrôles ; six
  mutations rouges (`plancher`, `livraison`, `confirmation`, `nombre`, `garde`, `exigences`).
- `audit-ebay-route` [INA] : `AddItem` permis aussi dans `enchereLancer`, seulement après le confirmé,
  `VerifyAddItem` et la fin de l'annonce fixe.
- Banc `scripts/bancs/ebay-reglages-vente.cjs` (390 tactile / 1512, clair / sombre).

## Gestes de Julien
Aucun obligatoire. Pour les exigences acheteurs : ouvrir la page une fois et dire si elle montre ses
réglages ou « eBay ne les rend pas ici » (première mesure réelle).
