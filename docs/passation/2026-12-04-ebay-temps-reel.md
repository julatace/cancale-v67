# eBay en direct (4 déc. 2026, chantier F4, branche `claude/ebay-temps-reel`)

**Demande** (lancement, chantier F4) : les notifications eBay (vente, offre, message) reçues tout de suite (notifications
de plateforme), et à défaut une relecture rapprochée.

## Ce qui est fait

1. **eBay prévient VRM lui-même** — `api/_lib/ebay-temps-reel.js`, branché par `api/_lib/ebay-direct-route.js`,
   adresse publique `/api/ebay-direct` (`vercel.json` → `api/ebay.js?mode=direct`, aucune fonction de plus).
   - « Platform Notifications » de l'API Trading (et pas la Notification API REST : il faudrait un droit
     `commerce.notification.subscription` que les vendeurs n'ont pas accordé, et elle ne couvre ni l'offre ni la question).
   - Événements : `FixedPriceTransaction`, `AuctionCheckoutComplete` (vente), `BestOffer` (offre), `AskSellerQuestion`.
   - Signature exigée : Base64(MD5(Timestamp + DevID + AppID + CertID)), horodatage à 10 min ; sinon 412, rien lu.
   - Destinataire : l'EIASToken d'abord (clé `cleCompteDe`), le pseudo seulement à défaut ; table de routage chez le
     propriétaire NEUTRE, écrite par le serveur au clic ; puis le registre du vendeur (compte actif).
   - 200 seulement si l'écriture a abouti (sinon 503, eBay renvoie) ; doublons reconnus ; la notification au téléphone
     UNE fois (mêmes tags que « Vendu ! » et la veille : l'une se tait).
2. **Réglages → eBay → « eBay en direct »** (`src/ebay/EnDirectEbay.jsx`, un groupe par compte eBay relié) : l'état
   RELU chez eBay, SON toucher sur l'interrupteur (`directregler`, `confirme:true`, aucune feuille : rien ne se vend),
   « fait » seulement relu ; pas lu ⇒ « État chez eBay pas lu » + Réessayer ; serveur sans clé ⇒ « Pas encore prêt
   sur le serveur : relu toutes les 15 min », l'interrupteur n'envoie rien ; les 5 dernières nouvelles reçues.
3. **À défaut : relecture toutes les 15 min** — `?moment=ebayveille` (`api/ship-reminders.js`),
   `.github/workflows/ebay-veille-rapide.yml` aux minutes 8, 38, 53 (la 23 est la veille de l'heure, `ebayauto`).
   Seuls les comptes PAS en direct (`compteEnDirect`, `api/_lib/ebay-veille.js`) ; état du direct pas lu ⇒ relu ;
   60 comptes au plus par passage (appels Trading comptés par jour chez eBay) ; la veille de l'heure relit TOUT (filet).

## Preuves

- `node scripts/audit-ebay-temps-reel.cjs` : 47 verts, 8 mutations rouges (signature, 5xx, doublon, routage, horodatage,
  relecture qui saute tout, « pas su » pris pour « en direct », direct qui saute la veille de l'heure). Sur `origin/main` :
  24 rouges.
- Banc `scripts/bancs/ebay-direct.cjs` : 35 OK (390/1512, clair/sombre). Sur `origin/main` : 8 KO ; mutation « pas lu
  affiché allumé » : 1 KO.

## Gestes de Julien (rien ne marche en direct sans eux)

- Vercel : poser `EBAY_DEV_ID` (Dev ID du compte développeur eBay ; `EBAY_APP_ID`, `EBAY_CERT_ID` existent déjà).
  Sans lui, l'écran dit « Pas encore prêt » et la relecture des 15 min tourne.
- Puis Réglages → eBay → « eBay en direct » → allumer, sur chaque compte eBay.

## Pas mesuré

Aucune notification réelle n'a encore été reçue : formes et balises de la documentation officielle d'eBay. La première
vraie livraison est à regarder (journal Vercel de `/api/ebay-direct`) ; une forme inattendue répond 200 « ignore »,
rien n'est perdu (la relecture des 15 min / de l'heure la rattrape).

## Hors périmètre retiré

Le commit d3334cb5 (modifier toute l'annonce eBay, tailles en Variations) était du chantier F2 ; il est annulé ici par
un revert (il reste dans l'historique de la branche pour F2).
