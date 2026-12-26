# 24 déc. 2026 — eBay, finitions 19 à 50 (lot `ebay-finitions2`)

Julien a validé le 24 déc. toutes les finitions eBay de la lecture du jour (points 1 à 18 : branche `claude/ebay-p0-24dec`).
Audit : `node scripts/audit-ebay-finitions2.cjs` (rouge sur d4755ca : 38 ❌ ; mutations contrôlées : SellerResponse avec
Accepter, seuil 50, garde du prix mini retirée, puce sous l'offre ⇒ rouge).

## Fait
- **19, 21** `offresEbay` lit `Item.BuyItNowPrice` (sinon `SellingStatus.CurrentPrice`) et `Buyer.FeedbackScore` ; la carte dit
  « sur 120 €, −33 % » et « 12 évaluations » (`src/ebay/offreCarte.js`, règle pure). Autre devise ⇒ rien.
- **20** photo de l'offre par le LIEN de l'annonce (`REPERES_OFFRES_EBAY.photoDe`, App.jsx), à côté de la pastille N°.
- **22** la contre-offre passe par la même garde du prix mini que l'acceptation (dite dans la confirmation).
- **23** `repondreOffre` accepte `message` (≤ 250, refusé avant tout appel) ⇒ `<SellerResponse>` pour Counter et Decline, jamais Accept.
- **24** puces « Prix mini » et « Mi-chemin » (au-dessus de l'offre, sous le prix de l'annonce ; mini seulement en euros).
- **25** issue : « Offre acceptée… », « Refus envoyé. », « Contre-offre de X envoyée. ».
- **26** `phraseContreOffre({ devise })` : « £90 » en livres ; autre devise ⇒ aucune phrase ; le moteur passe `devise`.
- **27** « Tu recevras environ » sur la confirmation de Premier article (`ceQueTuRecevras`, marché rendu par `pubverify`).
- **29, 30** champ Défauts ⇒ `conditionDescription` (jamais en neuf) ; 24 photos.
- **31** étape « Importer de Vinted » dans Bien démarrer quand Vinted est relié (`etapesDe`).
- **32, 33, 34** « Relier dans VRM » ; relecture « à l'ouverture si plus de 6 h » ; jeton refusé : un toucher « Reconnecter ».
- **36, 37, 38** états vides avec un geste ; « Pas de boutique » expliqué.
- **39** une seule règle « ne se voit pas » : `SEUILS_ENTONNOIR.affichagesPeu` (100) côté serveur, « seuil de VRM » dit.
- **40** la signature d'eBay sort de « À faire » (reste sur la tuile Argent).
- **41** seuil d'Authenticité eBay.de (presse 2021, non vérifiable) retiré : « pas su » partout.
- **42** prix de l'offre lu de `PRIX_PRO_CENTIMES`.
- **43** port par pays : liste de pays nommés (`paysNommes`, Intl.DisplayNames).
- **45** eBay.fr en arrivée de « Vendre en Europe » depuis .de/.it/.es (la route saute le site d'origine).
- **46** « Herren/Damen », « Abteilung/Reparto/Departamento », types en de/it/es.
- **47** franchise de TVA (Ma facture) dite sur le champ TVA.
- **48** déjà en place : `QuestionGestes` (répondre en public) est rendu dans Messages depuis le 23 déc.
- **49** `buyerCheckoutNotes` montrée sur la commande à envoyer, lue à l'ouverture, jamais gardée.
- **50** « Un prix rond se lit plus vite » retiré (aucune astuce à l'étape prix).

## Pas fait
- **28** prix mini dans Premier article : le prix mini vit à côté du N° ; il dépend du point 1 (N° / SKU, branche p0).
- **35** eBay.be, .nl, .at, .ie : touche la table des marchés, partagée par toutes les branches eBay (à faire après le train).
- **44** remettre en vente à un autre prix : le plancher doit être relu côté serveur dans `handleRelance` (M).
