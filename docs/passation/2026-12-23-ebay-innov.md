# 23 déc. 2026 — eBay innov (chantiers 7, 8, 9, 10, 12 ; le 11 est retiré)

Branche `claude/ebay-innov-23dec` (depuis `claude/train-app-7-23dec`). Aucune écriture en base, aucun appel eBay réel.
Tout est pour des ARTICLES de toute sorte (jamais « paire » dans un texte visible).

## 7 — Europe sur plusieurs sites : prix et port PAR PAYS, eBay.co.uk en livres
Avant : `src/ebay/europe.js` + `api/_lib/ebay-europe.js` publiaient sur eBay.de/.it/.es au MÊME prix, zone euro seule.
- `src/ebay/europePrix.js` (pur) : SA règle par pays — `meme`, `pourcent` (−50 à +100, ≠ 0), `montant` (± 100 €) ;
  une règle illisible vaut `meme`. eBay.co.uk : `saisi` seulement — SON prix en livres, **jamais converti** ; sans saisie,
  rien ne part (`a-saisir`). Plancher 1,00. Aucun prix conseillé (§3).
- La politique d'expédition : il CHOISIT parmi celles où l'acheteur paie (`politiqueDuPays`) ; une politique « port offert »
  choisie est refusée (`choix-port-offert`, §2.8). Les tarifs de port restent ceux de ses politiques (agent ebay-gestion).
- Serveur : le prix est RECALCULÉ (`prixSurSite`) et comparé au prix vu (409 `prix-change`) ; la règle et la politique
  sont rangées dans la ligne `ebay_europe{suffixe}` (`regles`, `politiques`), réutilisées la fois suivante.
- Une vente sur un site (GBP compris) retire les autres (inchangé, prouvé en section H). La compta d'une vente en GBP
  suit la règle existante : écartée et dite (`recuEbayEn`), jamais convertie.
- Écran : `VendreEurope.jsx` — trois modes + écart, ou un champ en £, le prix final, le choix de politique, « Pourquoi ? ».
- Preuves : `audit-ebay-europe.cjs` 67/67 (6 rouges sur l'ancien code ; mutations conversion, règle, prix, politique,
  euro : rouges) ; banc `ebay-europe-ecran.cjs` (+10 % ⇒ 132 €, écart illisible ⇒ « Publier » éteint, £ saisi tel quel,
  Samsung 360×780 ajouté).

## 8 — Annonce à variantes : déjà en place, gardée sur l'API Trading
Existant (`api/_lib/ebay-variations.js`, `src/ebayVariations.js`, `VariationsEbay.jsx`) : une variante = un N° (SKU
`VRM-{n°}`), quantité 1, SEUL lui coche ce qui se groupe, vendu ailleurs ⇒ la variante passe à 0 (ReviseInventoryStatus),
stock relu chez eBay. `audit-ebay-variations.cjs` 43/43, dont 50 articles identiques (V5 : la vente du N°37 ne désigne
que la variante du N°37).
**Décision : pas d'`inventory_item_group` (API Inventory).** Toute la chaîne de publication de VRM est Trading ; une annonce
créée par l'API Inventory ne se révise plus par Trading (eBay le refuse), il faudrait donc dédoubler publication, baisse,
remise en vente, retrait partout. Le résultat pour lui est le même (une annonce, plusieurs tailles, chaque taille son N°).

## 9 — Note de qualité avant de publier
`src/ebay/qualiteAnnonce.js` (pur) : titre (≤ 80, plein à 60), caractéristiques requises puis recommandées (Taxonomy,
lues par la vraie `lireAspects`), photos (6 conseillées), description. Note /100 sur ce qui est LU (aspects pas lus ⇒
« sur 3 » dit, pas zéro). Chaque point faible nommé, avec son geste en un toucher (`QualiteAnnonce.jsx`, inséré après le
bloc description d'`Ebay.jsx`).

## 10 — Titre pour la recherche, par règles
`src/ebay/titreRecherche.js` : marque, modèle, type, couleur, matière, taille, état, puis les mots des caractéristiques
remplies — rien d'autre ; ce qui ne tient pas dans 80 se retire dans un ordre fixe (dit dans `laisses`).
`motsDuTitre` = le CONTRÔLE après l'IA (mots absents des faits : « rare », « authentique »… signalés).
**Ouverture (décision de Julien, 22 h 40)** : note, titre et correction en un toucher à 19,99 ; en dessous visibles mais
éteints (`BoutonIaHorsOffre`), sauf pendant les 10 annonces IA offertes à 9,99 (`iaHorsOffre()`, compteur serveur).
Modules partagés avec les agents publier-ia et nouvel-article.
Preuves : `audit-ebay-titre-qualite.cjs` 19/19 (500 annonces au hasard ; mutations invente, requis, ordre, couverture,
porte : rouges).

## 11 — retiré (Julien : aucune suggestion « où / quand ça se vend »), et l'existant eBay retiré aussi
Sur demande du coordinateur : `src/ebay/meilleureHeure.js` SUPPRIMÉ, le groupe « Tes heures de vente eBay » (EspaceEbay)
et la case « Programmer à la meilleure heure » (Ebay.jsx) RETIRÉS. Ce qui servait ailleurs (`heureJourParis` pour les
statistiques, `commandesDuCompte` pour le modèle de frais) vit dans `src/ebay/commandesCompte.js`. La route `publish`
avec `scheduleTime` reste (la programmation choisie par LUI). Garde : `audit-sans-meilleure-heure-ebay.cjs` (11/11 ;
7 rouges sur l'ancien code ; mutations module, case, espace, import, classement : rouges). `audit-ebay-heure-delai`
ramené au délai d'envoi et à la route (32/32), banc `ebay-heure-delai` réécrit (absence + Samsung, pas encore lancé :
machine saturée). Les heures de Vinted (`src/meilleureHeure/`, Republier) ne sont PAS touchées : à trancher.

## 12 — Envoi hors Union européenne expliqué sur la vente
`src/ebay/horsUE.js` (pur), branché sur `destinationEbay` dans `colisEbay` (`api/_lib/ebay-a-expedier.js`, champ `envoi`) :
- programme international d'eBay ⇒ poster à l'adresse d'eBay, aucun papier ;
- UE ⇒ pas de douane ;
- hors UE en direct ⇒ CN22 jusqu'à 425 €, CN23 au-delà (valeur = `priceSubtotal`, sans le port ; une valeur dans une autre
  devise ne tranche rien, « vérifie la valeur »), facture, contenu, et le numéro de taxe d'eBay **seulement s'il est sur
  la commande** (`ebayCollectAndRemitTaxes[].ebayReference`), sinon « droits à l'acheteur » ; Royaume-Uni (135 £),
  États-Unis (règles changées en 2025) ; aucun délai chiffré ; jamais le nom ni l'adresse.
- Sources officielles (La Poste, douane.gouv.fr, aide eBay, GOV.UK, cbp.gov), « vérifié le 23 déc. 2026 » — pages
  d'accueil : le réseau de la session ne les a pas relues en ligne.
- Écran : `EnvoiHorsUE.jsx` (`LigneEnvoiEbay` remplace l'ancienne ligne en dur de Colis ; « Que faire ? » ouvre la feuille).
- Preuves : `audit-ebay-hors-ue.cjs` 13/13 (mutations seuil, numéro, programme, nom : rouges) ; banc `ebay-colis.cjs`
  (feuille ouverte, Samsung ajouté).

Textes : `src/i18n/langues/*/ebayInnov.js` (5 langues), chargés par chaque écran (`ajouterTextes`).
