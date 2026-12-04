# 4 déc. 2026 · F3 `bordereau-ebay` — le bordereau eBay récupéré et imprimé dans Colis (extension 5.538)

## La demande
« L'étiquette prépayée fournie par eBay (livraison gérée par eBay) récupérée et imprimable dans Colis comme les autres.
Jamais achetée par VRM. » (§2.8 : « pour ebay on est d'accord c'est l'acheteur qui paye le bordereau ».)

## Ce qui est fait
1. **E-mail** (`api/email-inbound.js`, `api/_lib/ebay-livraison.js`) : l'e-mail d'eBay qui porte le PDF est rangé
   `email_bordebay_{n° de commande}` par le n° de commande, et AUSSI par le **n° de suivi** quand il désigne UNE commande lue
   chez eBay (`ebay_suivis`) ; désaccord commande / suivi ⇒ rien. Un lecteur de FORME silencieux (`ebay_email_formes`)
   note la forme des e-mails d'eBay (clés, types, tailles arrondies, mots fixes — jamais un contenu) : la vraie forme d'un
   e-mail d'étiquette n'a jamais été vue.
2. **Extension 5.538 (`etiquetteebay`)** : `etiquetteEbayCommande` (background.js) + `ebay-etiquette.js` (page). Sur SON
   toucher, la page d'expédition de CETTE commande (`/ship/single/{n°}`) est LUE, l'adresse du PDF EXISTANT prise, le PDF
   téléchargé (GET, « %PDF- » exigé), rangé `ebay_label_{n°}`. Garde d'achat EN DUR des deux côtés (adresse Logistics /
   checkout / paiement, mots « acheter / purchase / pay », prix sur un bouton, « montant à payer », champ de carte, cadre de
   paiement) ⇒ rien. Aucun clic, aucune saisie sur eBay. Forme du lien jamais mesurée chez lui ⇒ le PREMIER toucher ouvre la
   page au premier plan et lui demande de toucher le lien du PDF (retenu avant eBay) ; ensuite, en arrière-plan.
   Bornes : une à la fois, 6/heure, jamais deux fois (déjà rangée ⇒ « deja »), pause d'une heure au captcha.
3. **App** (`src/etiquetteEbay.js`, `src/ecrans/Comptabilite.jsx`, `src/lotSelection.js`, `src/natif/ecrans/Ventes.jsx`) :
   - les DEUX sources lues projetées (`meta->>_pdf`, jamais le PDF), par le seul n° de commande ; l'e-mail gagne ;
   - la vente eBay avec l'une ou l'autre est cochable et part avec « Imprimer N bordereaux », tamponnée de son N° ;
     l'impression lit LA ligne qui porte le PDF (`etiquetteId`) ;
   - « Récupérer le bordereau » (rangée et détail) seulement si l'extension de CE navigateur sait le faire
     (`extSait('etiquetteebay') === 'ok'`) et que l'étiquette manque ; sinon le lien « Bordereau eBay » reste.
     Fait ⇒ relu, la vente devient cochable sans recharger ; refus ⇒ la raison traduite (code de l'extension).
4. Textes en 5 langues (`eb9.*`, dans `ebayPublication.js`), ligne « Quoi de neuf » `bordereau-ebay-extension`.

## Les preuves
- `node scripts/audit-etiquette-ebay-app.cjs --mutations` : 21 contrôles + 7 mutations rouges (règle des deux sources
  dans les deux ordres, ligne du lot, bouton, geste).
- `node scripts/audit-etiquette-ebay-ext.cjs --mutations` : le vrai background.js et ebay-etiquette.js exécutés,
  21 contrôles + 7 mutations rouges (garde d'adresse, garde de page, « deja », lecture ratée, plafond).
- `node scripts/bancs/ebay-bordereau-extension.cjs` : 390 et 1512, sombre, extension 5.538 et 5.521 ; 11 rouges sur
  `origin/main` (arbre `git archive`), vert sur la branche.

## Ce qui reste
- La FORME réelle de la page d'expédition et du lien du PDF n'a jamais été mesurée chez Julien : le premier toucher
  l'apprend. Si eBay ne montre pas de lien (bouton sans adresse), l'extension le dit et le lien « Bordereau eBay » reste.
- eBay.fr et eBay.com seulement (hôtes du manifeste) ; un autre site eBay ⇒ dit, rien n'est fait.
- Le banc n'est pas dans le lot CI des bancs (`verifier.yml` non touché : 25 sessions en parallèle) ; les deux audits
  tournent avec tous les audits.

## Geste de Julien
Installer l'extension 5.538.0, puis sur une vente eBay à poster : « Récupérer le bordereau », et la première fois toucher
le lien du PDF de l'étiquette sur la page eBay qui s'ouvre.
