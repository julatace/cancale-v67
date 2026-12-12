# 11 déc. 2026 — eBay › Publier : livraison choisie, récapitulatif avant « Publier », publication automatique relue

Branche `claude/ebay-publier-11dec` (depuis `main` 846f5cd31e). Julien, mot pour mot :

> « Je veux par exemple déjà que la livraison soit bien mise dans l'application pour que les acheteurs puissent
> parfaitement choisir ce qu'ils veulent, que l'on puisse bien valider ce que l'on veut au moment de poster l'article,
> que la publication automatique se fasse si on l'a activé. Et sinon on met absolument tout en ligne de ce que tu as
> proposé. »

Règle qui ne bouge pas (§2.8) : l'acheteur paie le port ; VRM ne pose jamais « livraison gratuite » et n'achète jamais
d'étiquette. Aucune IA, aucune clé, aucun prix conseillé, aucun rapprochement par ressemblance.

## 1. Ce qui existait (mesuré dans le code avant d'écrire)

| sujet | état trouvé | fichier |
|---|---|---|
| Livraison | Livraison GÉRÉE par eBay seulement : `itemXml` n'émet aucun `<ShippingDetails>` quand `ebayGere` (mesuré le 27 sept. : son compte refuse tout `ShippingDetails`). `livraisonDe` refuse un port nul. Le colis par défaut (`ShippingPackageDetails`) part. | `api/ebay.js`, `api/_lib/ebay-livraison.js` |
| Règles d'expédition du vendeur | Lues (nom, délai) par `lirePolitiques`, mais `optionsPublication` jette l'expédition quand `ebayGere` ; l'écran ne permettait pas d'en choisir une. Un vendeur hors livraison gérée n'avait donc que le tarif fixe à la main. | `api/_lib/ebay-parametres.js` |
| Valider avant de poster | Une fenêtre de TEXTE (`askConfirm`) après la vérification à blanc : titre, prix, critères, frais, livraison, réglages. Aucun blocage listé, rien à toucher pour corriger. | `src/ecrans/Ebay.jsx` |
| Publication automatique | Le moteur « Vinted → eBay » (VVE) existe : éteint par défaut, confirmation à l'allumage, plancher, jamais deux, vérification à blanc, journal. MAIS « fait » était écrit sur la seule réponse d'`AddFixedPriceItem`, **sans relecture chez eBay** ; il ignorait le mode de livraison du compte ; il ne couvre que Vinted (ni Leboncoin, ni Vestiaire, ni un article créé dans VRM). | `api/_lib/ebay-vinted-auto.js`, `src/ebay/vintedVersEbay.js`, `src/ebay/AutomatismesEbay.jsx` |
| En série | `publierLot` : une requête à la fois, **s'arrête au premier échec** (règle voulue, `audit-ebay-import-reussite` D1). | `src/ebay/importVinted.js` |
| « Mettre aussi sur eBay » | Existe (`DEMANDE_EBAY_PAIRE` + `signalerDemandeSite`). | `src/App.jsx` |
| Caractéristiques depuis la fiche | Existent (`autoRemplirAttributs`, `questionsEbay`, `validerAspects`). | `src/ecrans/Ebay.jsx` |
| Refus d'eBay | `traduireErreur` (codes + sens) ; code inconnu ⇒ `autre` avec le message brut gardé. Rien pour l'expédition. | `src/ebay/parametres.js` |
| Multi-sites DE/IT/ES | Dans la branche `claude/ebay-incroyable` (lot ebay-europe) — **pas touché ici**. | — |

## 2. Ce qui change

### A. La livraison (`src/ebay/livraisonEbay.js`, `src/ebay/ChoixLivraisonEbay.jsx`)
- Un bloc « Livraison » dans le formulaire, deux modes : **Gérée par eBay** (le défaut, son compte : rien de neuf
  n'est envoyé, l'item part au caractère près comme avant) ou **Mes règles eBay** : SES règles d'expédition LUES chez
  eBay (services, prix ou « offert », point relais si le CODE d'eBay le dit, étranger, délai). VRM **n'en choisit
  jamais une seule** (même s'il n'y en a qu'une : elle pourrait offrir le port).
- Une ligne dit ce que verra l'acheteur : « L'acheteur choisit : Mondial Relay (point relais) 4,90 € · Colissimo
  7,50 € — Envoi à l'étranger : oui ». En gérée : « L'acheteur choisit son envoi parmi ceux d'eBay, et paie le port »
  et « Tu ne paies jamais le port » (restée à l'écran, `audit-textes-courts` T2).
- Un défaut PAR compte eBay (`vrm_ebay_livraison`, synchronisé, lu par le serveur), repris seul ; changé pour un
  article ; « Garder pour ce compte ».
- Lecture ratée ⇒ « pas su », bloqué, geste « Relis-les, ou passe à Gérée par eBay » ; aucune règle ⇒ dit ; règle
  disparue chez eBay ⇒ « introuvable ».
- Route : `livraison: 'politique'` + `politiqueExpedition` (6–19 chiffres, sinon refus AVANT eBay) ⇒
  `<SellerProfiles><SellerShippingProfile>` ; aucun `<ShippingDetails>`, aucun port, jamais `FreeShipping` ; un port
  glissé par le navigateur est ignoré. `lirePolitiques` rend le détail (`lireExpedition`).
- Poids et format : le colis par défaut de « Tous les réglages eBay » est dit (gérée, ou règle à tarif calculé).
- Refus d'eBay sur l'expédition ⇒ clé `expedition` (« Vérifie ta règle d'expédition ou passe à Gérée par eBay »).

### B. Le récapitulatif avant « Publier » (`src/ebay/recapPublier.js`, `src/ebay/RecapPublierEbay.jsx`)
- « Publier sur eBay » (et « publier en un clic ») ouvre une feuille : les **blocages en haut** (chacun avec son
  geste ; le toucher mène au bloc du formulaire), puis chaque ligne : photos (la 1re est la principale), titre
  (/80, mots manquants parmi marque/modèle/taille, sans IA), prix (le sien, jamais conseillé), état, catégorie,
  caractéristiques (la liste), livraison, site/compte, offre et son seuil (« eBay accepte seul dès X : l'article se
  vend à ce prix »), N° et SKU `VRM-{n°}` (ou le lot), frais annoncés par eBay ; puis ce que verra l'acheteur, ses
  réglages eBay (offres, retours, coût de la sponsorisée), et ce qu'eBay ou VRM signale.
- La vérification à blanc d'eBay part à l'ouverture ; « Publier » (le seul bouton plein) reste **éteint** tant qu'un
  blocage reste (garde : vendu / déjà sur eBay / photos en envoi ; vérification en cours ; refus d'eBay, message
  gardé tel quel ; eBay muet ⇒ « Réessayer »), la raison dite. **Aucune confirmation en plus** : le récap remplace
  la fenêtre de texte (lot, offre, compte). La programmation à la meilleure heure garde SA confirmation (frais de
  CETTE heure).

### C. La publication automatique « si on l'a activé »
- Le réglage s'appelle « Publier seul sur eBay les nouveaux articles » (le moteur VVE, éteint par défaut, inchangé
  sinon).
- « Publiée » seulement **relue** : après `AddFixedPriceItem`, `GetItem` doit rendre le même SKU et le même prix ;
  sinon « incertain » (`pas-relu`, `annonce-changee`, `prix-change`), jamais « fait » (`relueApresAjout`).
- Un compte en « Mes règles eBay » : rien ne part seul (sauté, `livraison-politique`, dit au journal) ; choix de
  livraison pas lu ⇒ rien.
- « À compléter pour eBay · N » dans Réglages › eBay : les articles que le moteur a laissés faute d'un geste de lui
  (catégorie, description pas lue, photo, plancher, frais, refus d'eBay tel quel) ; la dernière ligne du journal de
  CHAQUE annonce fait foi (par identité) ; toucher ⇒ « Vendre sur eBay » sur cet article.

### D. Propositions
- 1 « Mettre aussi sur eBay » : existait, gardé.
- 2 En série : « Publier les brouillons » passe `suite: true` — un refus net (garde ou eBay) est noté sur sa ligne
  et la suite part ; un « incertain » arrête toujours (risque de double). L'import Vinted garde l'arrêt au premier
  échec (D1).
- 3 Caractéristiques depuis la fiche : existait ; le récap les liste.
- 4 Refus traduits : + l'expédition ; inconnu ⇒ message d'eBay tel quel.
- 6 Titre jugé : `jugerTitre`.
- 7 Multi-sites : lot ebay-europe (`claude/ebay-incroyable`), pas ici.

## 3. Preuves
- `node scripts/audit-ebay-publier.cjs` : règles, vraie route `api/ebay.js` (`pubverify`), refus traduits, câblage,
  série, publication automatique (exécute `audit-vinted-vers-ebay.cjs`) ; **10 mutations toutes rouges** (gratuite,
  choix-seul, offerte, refus, bloque, vendu, serie, deux, relecture, politique). Sur le code d'avant
  (`git archive 846f5cd31e`) : 11 rouges, dont X1/X3/X5 qui exécutent la route.
- `audit-vinted-vers-ebay.cjs` : section G (relecture injoignable, autre prix, « Mes règles ») + mutations
  `relecture`, `politique` ; son faux eBay sert désormais `GetItem`.
- Banc `scripts/bancs/ebay-publier.cjs` (390 tactile et 1512, clair et sombre) : livraison gérée, règles lues,
  règles « pas su », récap complet (publish unique, SA règle, aucun port), récap bloqué (blocages en haut, éteint,
  mène au bloc), réglage auto + « À compléter », série avec un refus.
- Bancs voisins passés au récap : `ebay-complet`, `ebay-heure-delai`, `ebay-un-clic`, `ebay-comptes`, `ebay-form`,
  `ebay-lot-boite-defauts`, `ebay-photos-agent-arret`.

## 4. Pas vérifiable sans un vrai compte eBay
- `<SellerShippingProfile>` mêlé à `ReturnPolicy`/`DispatchTimeMax` écrits par VRM : accepté par eBay ? (Seller Hub
  « politiques de vente » activées requises.)
- La forme réelle des `fulfillmentPolicies` (`freeShipping`, `costType`, codes de service) : servie ici d'après la
  documentation de l'Account API.
- `GetItem` juste après `AddFixedPriceItem` : délai de propagation ; un « incertain » trop fréquent serait à mesurer.
- Les codes d'erreur d'expédition (reconnus ici par le sens du message).

## 5. À demander à Julien
1. En « Mes règles eBay », la publication automatique ne publie rien seule (elle saute le compte). La laisser
   publier avec SA règle par défaut si elle n'offre pas le port (`livraisonAuto` est prête) ?
2. La publication automatique ne part que de Vinted. L'étendre aux articles Leboncoin, Vestiaire ou créés dans VRM ?
3. L'import Vinted (brouillons) s'arrête au premier échec ; « Publier les brouillons » continue désormais après un
   refus net. Même chose pour l'import ?
4. La programmation à la meilleure heure garde sa propre confirmation (frais de l'heure choisie) après le récap :
   la garder ?
