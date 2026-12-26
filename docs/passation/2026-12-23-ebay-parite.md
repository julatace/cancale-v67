# 23 déc. — eBay au niveau de Vinted, suite (lot `ebay-parite`, branche `claude/ebay-parite-23dec`)

Demande (coordinateur, pour Julien) : « ce qui existe pour Vinted, refait pour eBay » — huit chantiers, inventaire d'abord.
Aucune écriture en base de production, aucun appel eBay réel. §2.8 tenu partout : VRM n'achète aucune étiquette, ne pose
jamais « livraison gratuite ». Aucune nouvelle fonction `api/` (12) : des actions de `api/ebay.js`.

## Par chantier

| # | chantier | état trouvé | fait |
|---|---|---|---|
| 1 | Bordereaux à la suite | l'étiquette arrivée par e-mail (`email_bordebay_`) part déjà dans « Imprimer N bordereaux » (un PDF) ; les autres : un bouton vers « à expédier » de Seller Hub | **Feuille « Bordereaux eBay »** (`src/ebay/BordereauxEbaySuite.jsx`, règle pure `src/ebay/bordereauxSuite.js`) ouverte par « N étiquettes eBay » (≥ 2) dans Ventes → À envoyer (téléphone et ordinateur) : le nombre déjà dans le PDF, puis « Ouvrir la suivante · k/n » (une page eBay par toucher, la rangée passe « Ouverte »), « Toutes sur eBay ». Dit honnêtement : **aucune API ne rend le PDF d'une étiquette de livraison gérée** (la seule, Logistics `download_label_file`, est réservée aux partenaires, États-Unis, USPS, et n'existe que pour une étiquette ACHETÉE par elle). Le bouton apparaît désormais aussi quand il y a des bordereaux Vinted à imprimer. |
| 2 | Messages aux observateurs | la feuille « Offre aux observateurs » en série existait (remise + message, `sendOfferToInterestedBuyers`) | **Rythme au hasard** entre deux envois (20–60 s à la seconde, jamais deux fois la même, aucune avant la 1re, « Tout arrêter » coupe pendant la pause ; `tirerPause`, `enSerie({ rythme })`), compte à rebours visible ; **plafond serveur 15/h par compte** (le défaut des favoris Vinted) : `offresDerniereHeure`, refus 429 `plafond-heure` avant tout envoi. |
| 3 | Évaluation de l'acheteur automatique | **existait** : CRM C4 `evalAuto` (`api/_lib/ebay-crm-regle.js`), éteint par défaut, une fois par commande (`faits`), seulement les commandes d'après l'allumage | rien (les réponses aux évaluations reçues : agent « eBay gestion »). |
| 4 | Relances | « merci » après paiement **existait** (C3 `apresVente`, éteint, une fois) ; « toujours intéressé ? » aux observateurs : **impossible tel quel** (eBay ne dit pas QUI observe) | l'équivalent officiel est le chantier 2 (offre + message aux observateurs). |
| 5 | Mode vacances relié | le délai d'envoi eBay s'allonge déjà avec le mode vacances de VRM (`api/_lib/ebay-vacances.js`) ; le bloc « Mode absence » appelait `GetStore`/`GetStorePreferences`/`SetStorePreferences` | **Ces appels sont DÉCOMMISSIONNÉS depuis le 30 sept. 2022** (newsletter officielle eBay Developers Program, Q3 2022 : « SetStoreCustomPage, GetStoreCustomPage, SetStore, GetStoreOptions, SetStorePreferences, and GetStorePreferences »), sans remplacement : le bloc échouait toujours. `absencelire` rend `{ api:false, retireLe, lien }` sans appel, `absenceregler` refuse 410 `api-retiree` sans rien envoyer ; l'écran : le lien « Time away » de Seller Hub + « Partir en vacances dans VRM » (ouvre Réglages → Mode vacances). Dans Mode vacances, chaque compte eBay a le lien Seller Hub et SON « C'est fait » (gardé par sens, comme Vestiaire). |
| 6 | Remettre en avant une vieille annonce | `recreer` (fin + remise en vente par l'identifiant) existait, sans frais lus | **Frais lus avant** (`VerifyRelistFixedPriceItem`, action `recreerfrais`, lecture seule) et montrés dans la confirmation ; `fraisMaxC` = ce qu'il a vu (0 par défaut, règle du 15 déc.) ; frais au-dessus ⇒ rien terminé ; frais pas lus avant la fin ⇒ relus après, toujours pas dits ⇒ l'annonce attend dans « Inactives », dit. N° gardé (même SKU, relu). |
| 13 | Retour remis en vente | retour → stock existait (`ControleRetourEbay`) | **`RevendreRetourEbay`** sous « Remettre en stock » : N° d'origine, prix et frais lus à blanc, SA case « Reçu et vérifié », un toucher confirmé. Serveur (`api/_lib/ebay-retour-revente.js`, actions `retourrevendreverif` / `retourrevendre`) : l'article doit être REVENU selon eBay (`ITEM_DELIVERED`… ; `CLOSED` exige un colis retour suivi ; `ITEM_KEPT` ⇒ non), l'annonce du retour vendue, son SKU VRM-n° = le N° demandé (013), prix vu, frais plafonnés, « en cours » noté avant, une fois par retour (24 h bloqué si incertain). Frais pas dits ⇒ aucun geste. |
| 14 | Ventes eBay sur l'écran verrouillé / widget | — | **Plus tard** (Julien : l'app n'est pas encore sur l'App Store). |

## Preuves
- `node scripts/audit-ebay-parite-23.cjs` : 33 verts ; 10 mutations rouges (`--mutation=pause-fixe|pause-avant|plafond-heure|clos-sans-colis|garde|sans-verifie|frais-ignores|note-apres|absence-appel|suite-pdf`) ; rouge sur `origin/claude/train-app-7-23dec` (`--src`, 9 rouges). Vrais modules, réponses eBay de forme officielle (FeesType, ReturnDetail).
- `audit-ebay-dormantes-groupe` (50, dont 5 nouveaux sur les frais), `audit-ebay-plus` (43, absence sans appel mort), `audit-ebay-series`, `audit-ebay-offre-prix`, `audit-mode-vacances`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-fonctions-api` : verts.
- Banc `scripts/bancs/ebay-parite-23.cjs` (page `outils/ebay-parite/`) : 390 iPhone, 360×780 Samsung, 1512, clair et sombre.

## Fichiers
`api/_lib/ebay-retour-revente.js` (neuf) · `api/_lib/ebay-dormantes.js` · `api/_lib/ebay-offre.js` · `api/_lib/ebay-plus.js` · `api/ebay.js` ·
`src/ebaySeries.js` · `src/ebay/{SeriesEbay,DormantesGroupeEbay,RevendreRetourEbay,ControleRetourEbay,BordereauxEbaySuite,EbayPlus}.jsx` ·
`src/ebay/{bordereauxSuite,ebayPlus}.js` · `src/natif/ecrans/{Ventes,VentesBureau}.jsx` · `src/vacances/VacancesPartout.jsx` ·
`src/i18n/langues/*/ebayParite23.js` · `src/nouveautes.js` · `src/nouveautesLangues.js`.
