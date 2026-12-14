# 9 déc. 2026 · Vinted vers eBay, seul (E8)

Julien : « que ça puisse être automatique, dès qu'on passe sur Vinted, ça poste sur eBay ».

## Ce qui est livré

Un moteur de plus dans **eBay › Automatismes** : « Publier sur eBay chaque nouvelle annonce Vinted »
(`vinted`, à côté de la baisse, des offres, des paliers, de la remise en vente et du seuil).

- **Éteint par défaut**, un réglage par compte eBay. L'allumer ouvre une confirmation qui dit ce qui va se
  passer. La route `autoregler` exige `confirme: true` (règle commune des automatismes). L'heure de l'allumage
  (`depuis`) est posée par le SERVEUR et n'est jamais lue d'un navigateur (`avecReglages` la garde).
- **Réglages** : prix « même prix » ou « + 5/10/15/20 % » (à l'euro supérieur) ; « sans frais seulement »
  (allumé par défaut, comme la remise en vente).
- **Où ça tourne** : sur le serveur, dans le passage horaire existant des automatismes
  (`api/ship-reminders.js?moment=ebayauto`, `.github/workflows/ebay-automatismes.yml`) et sur « Lancer
  maintenant ». C'est une étape de `passageCompte` (`api/_lib/ebay-automatismes.js` → `etapeVintedVersEbay`,
  `api/_lib/ebay-vinted-auto.js`). Aucune 13e fonction `api/` et aucune nouvelle version de l'extension :
  l'annonce Vinted se lit dans les lignes que l'extension range déjà.

## Ce qui déclenche une publication

Les règles sont pures et dans `src/ebay/vintedVersEbay.js`. Une publication part seulement si tout ce qui suit
est vrai :

1. **Nouvelle annonce.** Au premier passage après l'allumage, VRM photographie toutes les annonces connues
   de chaque compte Vinted (`vve.base`) et ne publie rien. Ensuite, n'est « nouvelle » qu'une annonce absente
   de cette photographie et pas créée avant l'allumage, quand Vinted donne sa date (`created_at_ts`). Un compte
   Vinted vu pour la première fois est photographié, rien n'en part. Les comptes retirés
   (`vinted_accounts_hidden`) ne sont pas lus.
2. **Prouvée en ligne.** VRM s'appuie sur la règle `<enligne-regle>`, dont le serveur a une copie
   (`api/_lib/enligne-regle.js`, `enLigneDesLignes`). La lecture complète la plus récente du dressing doit
   avoir moins de 24 h. L'annonce ne doit être ni fermée, ni masquée, ni supprimée.
3. **Un N°.** L'annonce doit avoir un N° dans sa fiche `vinted_annonce_numeros`, et ce N° ne doit être porté
   que par une seule annonce présente.
4. **Jamais deux.** VRM vérifie l'identifiant Vinted ET le N°, sur tous ses comptes eBay
   (`dejaTente`, bloc `vve.faits`). Une annonce déjà notée « en cours », « fait », « incertain », « refusé »
   ou « déjà là » n'est plus jamais publiée seule. Une même annonce republiée sur Vinted reçoit un nouvel
   identifiant mais garde son N° : elle ne repart pas.
5. **Pas déjà sur eBay.** VRM cherche le SKU `VRM-{n°}` sur tous ses comptes eBay, annonces en ligne et
   programmées (`presenceEbay`, la même lecture que la remise en vente E4). S'il le trouve, l'annonce eBay
   reste telle quelle et VRM note « déjà là ».
6. **Pas vendue depuis.** VRM regarde les ventes apprises par le serveur (`venduDepuis`).
7. **Le prix.** VRM part du prix Vinted, augmenté du pourcentage qu'il a choisi, en euros. Le plancher (prix
   mini, sinon achat + 10 %, publié par l'app dans `vrm_planchers_ebay`) n'est jamais franchi. C'est la garde
   commune `gardePrixRegle` qui juge (src/gardePrix.js). Sans plancher, ou si les planchers ont plus de 72 h,
   rien ne part.
8. **Les données.** Toutes ces données doivent être lues, sans rien deviner :
   - le titre, coupé à 80 caractères sur un mot (`titrePour`) ;
   - la description lue sur la fiche de la page Vinted (`vinted_item_details`, remplie par l'extension),
     suivie de « Réf. VRM-n° » ;
   - les photos de la fiche ;
   - l'état, traduit par la table ;
   - la catégorie eBay que SES réponses ont apprise dans « Publier » (`vrm_agent_publier`, par catégorie VRM,
     via `planSite` et `envoiPour` de `src/publier/agent.js`) ;
   - la marque, la taille et la couleur, en caractéristiques, quand elles sont lues ;
   - ses réglages de publication par défaut (Paramètres › eBay : politiques de paiement et de retour,
     délai, colis), toujours en prix fixe.

## Comment ça part

- D'abord une **vérification à blanc** (`VerifyAddFixedPriceItem`) :
  - si eBay refuserait, VRM note « refusé » avec le message d'eBay et ne retente jamais seul ;
  - si eBay demande des frais alors que « sans frais » est allumé, rien ne part ;
  - si eBay ne répond pas, VRM réessaie au passage suivant (une vérification ne crée rien).
- Puis le moteur est **marqué « en cours » AVANT** l'envoi. Si cette note ne s'écrit pas, rien ne part.
- Ensuite vient `AddFixedPriceItem`, avec un UUID. Le résultat est noté « fait » (avec l'ItemID),
  « incertain » ou « refusé », dans le journal de la page.
- **§2.8** : aucun bloc `ShippingDetails` ni politique d'expédition, jamais « livraison gratuite », aucune
  étiquette achetée. La livraison est gérée par eBay et l'acheteur paie le port.
- **Plafonds** : au plus 3 publications par compte eBay et par passage (`GESTES_MOTEUR.vinted`), 20 sur
  24 h, dans le temps du passage (45 s par compte).
- **eBay.fr seulement**, car la catégorie apprise est celle d'eBay.fr. Un autre site rend « seulement pour un
  compte eBay.fr ».
- **Après une vente ailleurs** : rien de neuf. L'annonce eBay porte le SKU `VRM-{n°}`, donc les chemins qui
  existent déjà s'appliquent :
  - le retrait eBay automatique quand l'article se vend sur Vinted (`api/_lib/ebay-retrait-serveur.js`) ;
  - « retirer partout » ;
  - le masquage de l'annonce Vinted quand l'article se vend sur eBay (`masquerAilleursTick`).

## « Pas su » ⇒ rien

Rien n'est publié si une seule de ces lectures échoue : dressings, fiches (`vinted_annonce_numeros`),
présence sur eBay (une page illisible sur un compte suffit), ventes du serveur, fiches des pages, mémoire de
publication, planchers, ou numérotation (013). L'étape est sautée et la raison est écrite dans le journal.

## Lectures (§4.4)

Une nouvelle lecture PROJETÉE, `lireProjection(owner, chemin)` dans `api/_lib/ebay.js`. Elle refuse
`select=data` et répond « pas su » au-delà de 1 000 lignes. Elle lit :
- `harvest_*_listings` (items projetés) ;
- `harvest_*_enligne` et `harvest_*_supprimees` ;
- les clés de `main` une à une ;
- `vinted_item_details` des seules annonces candidates, une clé chacune.

## Preuves

- `scripts/audit-vinted-vers-ebay.cjs` fait 26 contrôles devant une fausse base et un faux eBay, sur le VRAI
  `passerUnCompte` et la VRAIE route `regler` :
  - éteint par défaut ;
  - confirmation exigée ;
  - photographie au premier passage ;
  - publication unique (SKU, prix, catégorie, état, photos, description, aucun bloc de livraison) ;
  - jamais deux, y compris pour la même annonce republiée sur Vinted ;
  - note « en cours » ratée ⇒ rien ;
  - « pas su » ⇒ rien, pour la présence, les dressings, les fiches et les ventes ;
  - + 10 %.

  Il est **rouge sur origin/main** (le module n'existe pas) et **rouge sous les 5 mutations** : `deux`,
  `plancher`, `defaut`, `passu`, `confirmation`.
- Banc `scripts/bancs/vinted-vers-ebay.cjs`, à 390 et 1512 px, en clair et en sombre :
  - le réglage est éteint ;
  - la confirmation explique Vinted, eBay et le plancher, sans « paire » ;
  - Annuler n'envoie rien, Allumer envoie `confirme:true` sans l'heure, puis « + 10 % » ;
  - le journal se lit.

  Le banc `ebay-automatismes.cjs` compte désormais 5 moteurs.

## ⚠️ Non mesuré

Aucun appel réel à eBay n'a été fait d'ici. La forme du XML reprend `itemXml` (api/ebay.js) pour les champs
utiles, et une première publication réelle est à regarder dans le journal.

La catégorie eBay doit avoir été apprise une fois : il faut avoir publié un article de cette catégorie VRM
depuis « Publier » (agent), sinon le journal dit « catégorie eBay ou état à choisir une fois dans Publier ».

eBay peut aussi exiger des caractéristiques que VRM ne connaît pas (par catégorie). Dans ce cas, la
vérification à blanc le dit (« refusé », avec le message d'eBay), et on publie l'article une fois à la main.

## Geste de Julien

eBay › Automatismes › allumer « Publier sur eBay chaque nouvelle annonce Vinted » (et choisir le prix).
