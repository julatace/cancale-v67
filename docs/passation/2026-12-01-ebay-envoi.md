# 1er déc. 2026 — L'envoi eBay « comme Vinted » (branche `claude/ebay-envoi`)

Julien (1er déc.) : eBay doit être « comme Vinted », « gérer les livraisons parfaitement, absolument tout »,
« les étiquettes doivent arriver dans Imprimer, dans les ventes ». Périmètre de ce lot : l'ENVOI eBay seulement
(étiquette prépayée, Imprimer, date limite, suivi, expédiée / livrée, retours). §2.8 tient partout : l'acheteur
paie le port à eBay, eBay fournit l'étiquette prépayée, **VRM n'achète jamais d'étiquette**.

## Mesuré avant de coder (lecture seule, sa base, projections scalaires)
- `ebay_orders` : la ligne existe, relue aujourd'hui, **0 commande** (comme au 28 nov.).
- Aucune ligne `email_bordebay_*` : **aucun e-mail d'étiquette eBay reçu**. Les e-mails d'expéditeur eBay en base sont
  de la publicité, des « mis en vente », « nouvel appareil ».
- Donc rien n'est mesuré sur une vraie commande : les formes viennent de la documentation d'eBay.

## Ce qu'eBay permet — et ne permet pas
- **API Logistics** (`/sell/logistics/…`) : elle ACHÈTE une étiquette (`createFromShippingQuote`) et ne sert
  (`downloadLabelFile`) que celles qu'elle a achetées ; diffusion restreinte, États-Unis / USPS seulement. **Interdite**
  (§2.8, `estAchatEtiquette` dans `fetch-delai.js`, inchangé).
- **Aucune route publique ne rend l'étiquette prépayée** d'une commande en livraison gérée par eBay. Elle se prend dans
  eBay (page d'expédition de la commande, `lienEtiquette`) ou arrive par e-mail si eBay l'envoie (route existante, non
  mesurée).
- **L'API Fulfillment** donne la date limite (`shipByDate`), le transporteur choisi, les n° de suivi
  (`shipping_fulfillment`) — déjà lus depuis le 28 nov. Elle ne dit PAS la livraison.
- **L'API Trading `GetOrders`** (lecture) rend `ShippingServiceSelected.ShippingPackageInfo.ActualDeliveryTime` quand le
  transporteur a remonté la livraison à eBay (documentation ; non mesuré). C'est la preuve retenue pour « Livrée ».
- Le réseau de ce conteneur n'atteint ni ebay.fr ni developer.ebay.com : la doc a été lue par recherche.

## Ce qui est fait
1. **« Ajouter l'étiquette »** (Ventes › À expédier, sur la rangée — balayage — et dans le détail de la vente) pour une
   commande eBay sans étiquette : il télécharge le PDF dans eBay (« Bordereau eBay »), puis le dépose. SON toucher sur
   CETTE commande relie (§5). Règle pure `verdictEtiquetteDeposee` (`api/_lib/ebay-livraison.js`) : pas un PDF / vide /
   > 3 Mo ⇒ refusé ; le texte du PDF (lecteur sans IA `texteDuPdf`) porte le n° d'une AUTRE commande ⇒ refusé ; porte
   le sien ⇒ « vérifiée » ; le n° de suivi lu sur le PDF est déjà celui d'une autre étiquette ⇒ refusé ; une étiquette
   déjà rangée n'est jamais écrasée (`resolution=ignore-duplicates` après relecture) ; lecture de la base ratée ⇒ rien
   n'est écrit. Rangée sous l'identité de l'e-mail (`email_bordebay_{n° de commande}`) : la case s'allume, « Imprimer N
   bordereaux » (Ventes et Aujourd'hui) l'imprime avec Vinted, tamponnée de son N°.
2. **Étiquette imprimée** (lot ou « Imprimer ce bordereau ») : registre `vrm_ebay_imprimes` (par n° de commande, cet
   appareil, comme les retours) ⇒ plus recochée d'office, toujours choisissable pour réimprimer.
3. **« Livrée » dite par eBay** : la relecture eBay (ouverture, ~10 min, cron) fait UN `GetOrders` (≤ 20 commandes
   parties ≤ 45 j, pas encore livrées, chacune au plus une fois par heure) ; `ActualDeliveryTime` rangé dans
   `ebay_suivis{suffixe}.parCommande[id].livreLe` (comparer-et-échanger ; une date prouvée ne s'efface jamais ; eBay
   muet ⇒ rien écrit). L'app la pose en `_livreEbay` ; `etatEnvoiEbay` ⇒ « Livrée » (même frise que Vinted). Jamais
   déduite d'un délai ni d'une date estimée.
4. « Pourquoi ? » de la vente eBay dit le chemin (5 langues) ; Quoi de neuf `ebay-etiquette-vente`.
5. (Revu avec #1608, `claude/ebay-parite`) Le prix d'une vente eBay sur sa rangée (À expédier, En route) = l'ARGENT REÇU
   (`montantRecuEbay` : dû − frais, port retiré), comme « Toutes » et la compta — plus le prix brut des articles. Frais
   inconnus ou autre devise ⇒ « — », la raison en `title` / `data-vt-prix-raison`. Les dates `capturedAt` (ms, rendues en
   TEXTE par `data->>`) ne sont jamais relues ici par `Date.parse` : ce lot n'écrit que des ISO (`livreLe`, `livLusAt`).

## Démarrage (2 déc., refait sur #1649 — `claude/ebay-envoi-2`)
Le dépôt de l'étiquette et le registre des imprimées vivent dans `src/ebayEtiquetteDepot.js`, chargé au geste seulement
(`depotEbay()`), la règle dans `api/_lib/ebay-etiquette-deposee.js` (sans import : aucun morceau partagé au démarrage).
Ce qui reste au démarrage : la lecture de `livreLe`, le prix reçu de la rangée, le geste sur la rangée et dans le détail.
Rebâti sur #1659 (budget de démarrage, −65 Ko) : « Ajouter l'étiquette » sur le balayage ET dans le détail, avec son
sous-titre, et le « Pourquoi ? » entier sont remis (décision du coordinateur : ne pas couper une fonction pour 1 Ko).

## Pas fait, et pourquoi
- **Extension** : aucune capture du PDF dans le Seller Hub — la page d'expédition n'a jamais été vue (0 commande) ;
  écrire un capteur sur une forme inventée serait une fiction. À faire à la première vraie vente : observer la page
  `/ship/single/{id}` et la requête du PDF.
- **Date limite estimée** : eBay donne toujours `shipByDate` sur une commande payée ; sans elle, « délai non lu »
  (rien d'estimé, inchangé).
- **Retours** : Post-Order déjà lu (Colis › Retours) ; l'étiquette de retour eBay n'est pas touchée.

## Preuves
- `scripts/audit-ebay-envoi.cjs` : **29 verts** (vraie relecture `relireSuivisCompte`, faux eBay, 20 commandes au même
  titre ⇒ la date sur LA bonne ; eBay muet ⇒ rien écrit ; 50 commandes au même titre ⇒ l'étiquette d'une voisine
  refusée sur chacune ; aucun appel Logistics). Rouge sur origin/main ; mutations `delai`, `autre`, `efface`, `recoche`
  rouges.
- `scripts/bancs/ebay-envoi.cjs` : **45 verts** (dont le prix reçu 70 € au lieu de 80 € brut, frais inconnus « — ») à 390 tactile clair, 1512 clair, 1512 sombre (vrai PDF inventé lu par
  l'app, sélecteur de fichier joué) ; **27 rouges sur le build d'origin/main**. Captures regardées.
- Voisins : `audit-ebay-livraison` 40/40 (son faux eBay sert maintenant `GetOrders`), `audit-colis-trois` 31/31 (bloc eBay
  élargi), `audit-ebay-publication-complete` 61, `audit-selection-bordereaux`, `audit-ebay-lecture`, `audit-coherence`,
  `audit-identite`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-tdz`, `audit-fonctions-api` (12) verts ; banc
  `ebay-livraison` 25/25 (clic sur le titre, plus de retour à about:blank à 1512). Banc `selection-bordereaux` rouge,
  **identique sur origin/main** (il attend un bouton de l'ancien écran).

## Ce que Julien verra
Dans Ventes › À expédier, une vente eBay sans étiquette dit « Ajouter l'étiquette ». Il ouvre « Bordereau eBay »,
télécharge le PDF (sans rien payer), le dépose : la vente se coche et part avec « Imprimer N bordereaux », tamponnée.
Si ce n'est pas la bonne commande, VRM refuse et le dit. Une fois le colis livré, eBay le dit et la vente passe
« Livrée » dans En route.
