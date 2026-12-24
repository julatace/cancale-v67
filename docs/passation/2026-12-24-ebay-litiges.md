# 24 déc. 2026 — eBay : litiges dans VRM, litige de paiement accepté, « en direct » à la connexion, transporteur et pays (lot ebay-litiges)

Branche `claude/ebay-litiges-24dec` (partie de `claude/train-app-7-23dec`). Aucune fonction `api/` ajoutée (12) : tout passe par `api/ebay.js`.

## Ce qui existait (vérifié dans le code avant de coder)
- eBay › Clients › « Avis et litiges » (`src/crm/ClientsEbay.jsx`, `api/_lib/ebay-crm.js`) : retours (accepter, refuser,
  rembourser), litiges de paiement et réclamations (contester). Mais « Répondre sur eBay » (Ce matin `FeuilleARepondreEbay`,
  écran Litiges `gesteDe`) ouvrait TOUJOURS la page d'eBay.
- « En direct » (notifications eBay) : allumé par défaut par le serveur depuis le 18 déc. (`audit-ebay-direct-defaut`), mais
  l'état et l'interrupteur ne se voyaient que dans Réglages → eBay.
- Règles d'expédition (`api/_lib/ebay-expedition.js`, `src/ebay/ReglesExpeditionEbay.jsx`) : nom, délai, prix des services
  EXISTANTS, copie. Ni ajout de transporteur, ni pays exclus.

## Ce qui est fait
1. **Répondre dans VRM** — `src/ebay/litigeCible.js` : une demande (sorte + n° chez eBay, jamais un titre), prise UNE fois par
   ClientsEbay pour SON compte, 60 s au plus ; onglet `ebay_litige` (App.jsx ⇒ eBay › Clients, le bon compte). Retour, litige
   de paiement, réclamation ⇒ VRM ; un « cas » eBay garde le lien eBay. Ce matin (`data-eav-ou`), écran Litiges
   (`gesteDe(...).vrm`, `src/ebay/gesteLitige.js`), Ma journée et la fiche de vente. Litige absent de la liste d'eBay ⇒ dit.
2. **Accepter un litige de paiement** — `crmlitige` (lecture : `detailLitigePaiement`, PUR) et `crmaccepter` (écriture) :
   SON clic confirmé ; relu juste avant : `ACTION_NEEDED`, `availableChoices` contient `ACCEPT`, AUCUNE pièce demandée
   (`evidenceRequests` absent ou vide), même montant que celui VU, `revision` donnée ; POST `/accept` `{ revision }` SANS
   adresse de retour ; « fait » seulement relu (`verifie`) ; réponse perdue ⇒ 504 « incertain ». La confirmation dit :
   remboursé de {montant} pris sur tes ventes eBay, plus de contestation, l'acheteur garde l'article.
3. **« Ventes eBay en direct » à la connexion** — la feuille de retour de connexion (`RetourEbay`) montre l'état RELU pour CE
   compte et SON interrupteur (`EnDirectEbay`, `titre`, `sansDerniers`). Serveur pas prêt ⇒ rien (règle du 11 déc.).
4. **Livraison** — `expeditionchoix` (Trading GeteBayDetails : `ShippingServiceDetails` valides à la vente et à tarif fixe,
   `ExcludeShippingLocationDetails` à deux lettres) ; `expeditionmodifier` accepte `ajouter` ({ 'D:code': centimes ≥ 1 }) et
   `exclure` / `inclure` (codes pays), vérifiés contre la liste d'eBay RELUE à l'écriture ; `regionExcluded` gardé et
   complété ; `avantVu.exclus` comparé ; « fait » relu. §2.8 : un service ajouté n'est JAMAIS offert (`freeShipping:false`,
   prix > 0), aucun appel `/sell/logistics/`.

## Preuves
- `node scripts/audit-ebay-litiges-24dec.cjs` : 25 contrôles, la VRAIE route exécutée ; `--prouve` 13/13 mutations rougies ;
  `--avant` (d4755cac0) 15 rouges.
- `audit-ebay-crm` (40), `audit-ebay-tout-dans-vrm` (45), `audit-litiges` (46), `audit-ebay-apres-vente-11dec` (36),
  `audit-fonctions-api`, `audit-quoi-de-neuf` : verts.
- Banc `scripts/bancs/ebay-litiges-24dec.cjs` (390/1512, clair/sombre) : voir l'état dans le rapport de session.

## ⚠️ Non mesuré
Formes de la doc d'eBay (developer.ebay.com injoignable) : `availableChoices` (ACCEPT/CONTEST), `evidenceRequests`,
`acceptPaymentDispute` (204), `shipToLocations.regionExcluded` `{ regionName, regionType:'COUNTRY' }`, un service
international neuf sans `shipToLocations` voisin reçoit `Worldwide`. Une forme inattendue rend « pas su », jamais un envoi.
