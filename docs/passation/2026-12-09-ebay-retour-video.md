# 9 déc. 2026 — eBay : retour contrôlé à l'arrivée, vidéo dans l'annonce

Lot `ebay-retour-video`, branche `claude/ebay-retour-video`. La demande de Julien : « le meilleur outil pour eBay ».
Aucune donnée réelle, aucune fonction `api/` nouvelle (toujours 12 : actions de `api/ebay.js`).

## 1. Retour eBay contrôlé

**Où** : Ventes → eBay → À traiter → un retour arrivé (en route ou livré, pas remboursé, pas fermé —
`retourAControler`) porte « Contrôler à l'arrivée ». Les gestes d'avant (accepter, refuser, rembourser)
restent à côté : rien n'est retiré.

**La feuille** (`src/ebay/ControleRetourEbay.jsx`) :
- « Ce que tu avais envoyé » : le N° (plaque) et les photos de SA fiche, retrouvée par IDENTITÉ seulement
  (SKU `VRM-{n°}` relu chez eBay par `GetItem`, ou le lien posé à la main — `numEbayLu`, §5) ; les photos
  de l'annonce eBay (i.ebayimg.com seulement) ; les photos du colis. Sans N° : la feuille le dit, rien
  n'est deviné.
- Photos du colis : `photosPreuveDe` de `src/preuveColis.js` (branche `claude/photo-preuve-colis`) est
  chargée par `import.meta.glob` — absente aujourd'hui de `main`, la feuille retombe sur `photoCartonDe`
  puis dit « pas encore pris en charge pour eBay » (état `non-gere`), jamais une case vide muette
  (`src/ebay/preuvesRetour.js`). Quand la branche sera fusionnée, rien à changer ici.
- « Ce que tu as reçu » : 4 cases Oui/Non (N° sur la paire, étiquette de taille, boîte, état). Aucune case
  remplie à sa place. Verdict : `pas-ma-paire` (N° ou taille = Non), `abimee` (état = Non), `ma-paire`,
  `a-finir`.
- « Ce n'est pas ma paire » : AUCUN remboursement proposé ; « Préparer le dossier » (PDF de
  `src/dossierLitige.js`, mêmes pièces que Litiges) et « Ouvrir l'assistant de litige » (onglet `litiges`).
- Remboursement : l'entier (`rembourserretour`, inchangé) ; ou avec une RETENUE qu'il TAPE (champ vide
  par défaut, aucune valeur proposée), confirmation qui dit prévu, retenue et ce qui part ; l'envoi est
  SON « Oui ».
- Remise en stock : sous le N° d'ORIGINE, sur confirmation, mêmes registres que « Remettre en stock » de
  Colis / Litiges (`vinted_retours_recus`, `vinted_retours_remis`, clé `ebay:{returnId}`). N° porté par
  une autre paire présente ⇒ « en stock sans N° » (rien choisi à sa place) ; ancien N° (013) ⇒ dit.

**La retenue : quand eBay la permet** (`src/ebay/retourControle.js`, règle unique app = serveur) :
1. le SITE : eBay.co.uk (aide « Handling return requests », id 4115) et eBay.com (Money Back Guarantee)
   documentent une déduction jusqu'à 50 % pour un article renvoyé usé ou abîmé. Pour eBay.fr/.de/.it/.es,
   aucune règle trouvée ⇒ « pas proposé par eBay pour ton site » ;
2. le COMPTE : `GET /post-order/v2/return/{id}` rend `sellerAvailableOptions[].actionType` ; la retenue
   n'est proposée que si eBay y nomme un remboursement partiel / une déduction (`OPTION_RETENUE`) ; liste
   sans lui ⇒ « pas proposé par eBay pour ton compte » ; pas rendue ⇒ « pas su » (jamais « oui »).

**Route `rembourserpartiel`** (`api/_lib/ebay-retour-controle.js`) : `confirme:true` AVANT le jeton ;
retenue = `b.retenue` seulement (absente ⇒ 400) ; plafond 50 % ; `montantAttendu` = prévu − retenue au
centime ; lecture FRAÎCHE chez eBay : déjà remboursé ⇒ rien ne repart, fermé ⇒ rien, site/compte relus
(409 `retenue-site|compte|pas-lu`), prévu inchangé (centimes + devise) ; puis `issue_refund`
(`itemizedRefundDetail` PURCHASE_PRICE + `totalAmount`, commentaire qui dit la retenue), signé pour l'UE ;
coupure / 5xx ⇒ `incertain` 504. Geste journalisé (« Ce que VRM a fait »).

⚠️ **NON MESURÉ** : rien n'a été envoyé à eBay. Les noms exacts des `actionType` de retenue viennent de la
documentation Post-Order v2 ; s'ils diffèrent chez lui, la feuille dira « pas proposé pour ton compte »
(jamais un faux oui). À mesurer au premier retour reçu sur eBay.co.uk.

## 2. Vidéo dans l'annonce eBay

**Où** : Annonces → écran eBay → une annonce → « ⋯ » → « Vidéo » (`src/ebay/VideoAnnonce.jsx`).

**Les limites d'eBay, jugées AVANT tout envoi** (`src/ebay/videoEbay.js`, même règle navigateur et serveur) :
.mp4 (MPEG-4 AVC) seulement (spécification OpenAPI `commerce_media_v1_beta`, `uploadVideo`) ; 150 Mo au
plus et une minute au plus (aide « Adding a video to your listing », id 5272, renvoyée par la
spécification, erreur 190003) ; pas d'annonce à variantes. Marchés documentés : EBAY_US, EBAY_GB,
EBAY_MOTORS_US — ailleurs VRM le DIT avant l'envoi et c'est la réponse d'eBay qui tranche. Durée lue par
le navigateur (métadonnées) ; pas lue ⇒ rien ne part.

**Le parcours, sur SON toucher (une confirmation)** : `videocreer` (POST `apim.ebay.com/commerce/media/v1_beta/video`,
`{title,size,classification:['ITEM']}`, id lu dans `Location`) → `videomorceau` × N (morceaux de 2,5 Mio,
`Content-Range: bytes a-b/total`, octets bruts : une requête Vercel ne passe pas 4,5 Mo) → `videostatut`
toutes les 5 s, 6 min au plus (PENDING_UPLOAD · PROCESSING · LIVE · BLOCKED · PROCESSING_FAILED ; inconnu ⇒
illisible) → `videorattacher` (LIVE relu juste avant, annonce en ligne sans variantes, `ReviseItem`
`<VideoDetails><VideoID>`, puis `GetItem` doit montrer ce VideoID, sinon « pas relu »). Aucune livraison
touchée (§2.8). Un envoi interrompu reprend la lecture de l'état au retour sur l'annonce (`vrm_ebay_videos`,
cet appareil). Droit `sell.inventory` déjà accordé.

⚠️ **NON MESURÉ** : aucune vidéo envoyée. Réponses intermédiaires de l'envoi en morceaux (200 ou 308) non
vues ; une réponse inattendue ⇒ « incertain », jamais « fait ».

⚠️ **Sources** : `developer.ebay.com` et l'aide eBay sont bloqués par le proxy de la session ; la
spécification OpenAPI a été lue sur `raw.githubusercontent.com`, les limites par recherche web (pages
d'aide citées ci-dessus). À relire à la main si eBay change ses règles.

## 3. Preuves

- `node scripts/audit-ebay-retour-video.cjs` — EXÉCUTE la vraie route `api/ebay.js` contre un faux eBay
  (Post-Order, Media, Trading) : 46 contrôles verts ; `--prouve` : 14/14 mutations rougies (sans
  confirmation, retenue devinée, site ignoré, compte ignoré, plafond retiré, montant non relu, montant
  confirmé non vérifié, vidéo sans confirmation, poids, durée, pas prête, pas relue, retenue pré-remplie
  à l'écran, écran sans confirmation) ; `--avant` (arbre `b0342d6b3`) : 27 rouges.
- `node scripts/bancs/ebay-retour-video-ecran.cjs` — l'écran rendu, 390 tactile et 1512, clair et sombre :
  feuille, retenue vide, rien sans saisie, confirmation des trois montants, « Annuler » ⇒ rien, un envoi ;
  eBay.fr dit ; pas ma paire ; remise en stock ; vidéo : limites dites, 75 s refusée avant l'envoi,
  créer → 2 morceaux → état → rattacher ; cibles 44 px, aucun débordement. Captures regardées.
- Audits verts : traduction, quoi-de-neuf, icônes, boutons, fonctions-api, tous les `audit-ebay-*`,
  coherence, style-vintex, identite, ia-sans-cle, actions-app.

## 4. Fichiers

`src/ebay/{retourControle,retourStock,preuvesRetour,videoEbay}.js`, `src/ebay/{ControleRetourEbay,VideoAnnonce}.jsx`,
`api/_lib/{ebay-retour-controle,ebay-video}.js`, `api/ebay.js` (6 actions), `src/ebayGestion.jsx` (bouton +
feuille), `src/App.jsx` (dépendances injectées), `src/ecrans/Ebay.jsx` (bouton Vidéo),
`src/i18n/langues/*/ebayRetourVideo.js` (111 clés × 5 langues), `src/nouveautes.js`,
`src/sites/site-soigne.css`, `src/ebay-annonces.css`.

Geste de Julien : aucun.
