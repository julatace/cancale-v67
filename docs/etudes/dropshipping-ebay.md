# Le dropshipping sur eBay : étude pour VRM (22 déc. 2026)

Chantier `dropshipping-22dec`. Cette étude dit **ce que ces vendeurs font, ce qui leur fait mal, ce qu'eBay permet,
et ce que VRM construit — ou refuse**. L'étude de terrain complète (forums, avis, vidéos, toutes les sources
une à une) est celle de la session coordinatrice ; ce fichier en garde l'essentiel et y ajoute ce que le code
de VRM sait déjà faire. **Aucune marque d'outil concurrent n'apparaît dans l'app** : on n'en parle ici que pour
décrire des FONCTIONS.

Légende des sources : *(officiel)* = page d'aide ou annonce d'eBay ; *(forum)* / *(avis)* / *(blog)* = témoignage ;
**pas vérifié** = lu dans un seul témoignage, ou page officielle qu'on n'a pas pu lire en entier.

⚠️ **Limite de la vérification** : depuis le conteneur de cette session, `www.ebay.com`, `www.ebay.fr` et `www.ebay.de`
sont hors du réseau autorisé (ENOTFOUND). Les pages officielles ont été lues **par extraits de moteur de recherche**,
pas en entier. La page française de la politique (id=4176 sur ebay.fr) **n'a pas été trouvée : pas vérifié pour
ebay.fr**. Pour une lecture complète, il faut autoriser ces hôtes dans l'environnement.

---

## 1. Ce que dit eBay (la règle à afficher)

| site | ce qui est dit | source | état |
|---|---|---|---|
| ebay.com | Le dropshipping est **permis** si l'article est à vous avant la mise en vente, **ou** si vous avez un accord avec un **grossiste** qui livre l'acheteur. Mettre en vente puis **acheter chez un autre détaillant ou une autre place de marché** qui livre l'acheteur **n'est pas permis**. Le vendeur reste responsable du délai annoncé et de la satisfaction de l'acheteur. | `ebay.com/help/selling/posting-items/setting-postage-options/drop-shipping?id=4176` *(officiel, non daté)* | lu par extraits |
| ebay.de | Même texte : « Direktversand ist bei eBay zulässig … von einem Großhändler ». | même chemin sur ebay.de *(officiel)* | lu par extraits |
| ebay.com.au | Plus strict : stock « pré-acheté » et politique d'exécution par un tiers. | même chemin sur ebay.com.au *(officiel)* | lu par extraits |
| ebay.fr | — | page non trouvée | **pas vérifié** |

Ce qu'il faut en retenir pour VRM :
- **Permis** : un grossiste (contrat, compte revendeur) qui expédie pour le vendeur.
- **Interdit** : acheter chez Amazon, AliExpress au détail, un autre site marchand, une autre place de marché, et faire
  livrer l'acheteur. Les guides de 2026 disent que les deux places de marché l'interdisent clairement *(blog)*.
- Les conséquences d'une infraction : restriction, perte du niveau vendeur, suspension ; une restriction peut toucher
  les **comptes liés**, et ouvrir un compte pour la contourner est interdit (`?id=4232`, *officiel*).

**Ce que fait VRM** : un avertissement court, dit **une fois** à l'allumage de la section Dropshipping (ou au premier
fournisseur saisi), daté dans la ligne du vendeur (`avertiLe`) ; la route refuse d'allumer la section ou de ranger un
fournisseur sans lui (`audit-ebay-lots` L11). VRM **n'achète jamais** chez un fournisseur et ne propose **aucun**
connecteur vers un détaillant ou une place de marché.

## 2. Le niveau vendeur et les délais (ce qui casse un compte)

- Seuils pour ne pas tomber « en dessous du standard » : défauts ≤ 2 % ; cas clos sans solution ≤ 0,3 % ; on n'est
  jugé en dessous que si les défauts touchent plus de 4 acheteurs. Le retard d'expédition seul ne fait pas tomber, mais
  il compte pour « Top Rated » (`?id=4347`, *officiel, non daté ; les seuils varient selon le pays*).
- **BBE (« mauvaise expérience acheteur »)** : un colis arrivé **après la date estimée** entre dans les « non reçus »,
  fenêtre de 12 semaines (export.ebay.com, BBER 2025, *officiel*).
- eBay retire le retard quand le scan du transporteur prouve un envoi à l'heure (*officiel*). Été 2025 : « une chance
  de régler avant toute sanction », et depuis le **3 sept. 2025** une évaluation positive automatique pour un envoi
  suivi arrivé à l'heure (*officiel*).
- Délai de traitement conseillé : 2 jours au plus ; le dropshipper doit **promettre seulement ce que le fournisseur
  tient** (sellercenter handling-time, *officiel*).
- Un passage sous le standard peut couper les limites de mise en vente de 99 % *(forum, une anecdote)*.
- Paiements : un nouveau vendeur peut être retenu jusqu'à 30 jours ; le suivi accélère le versement (`?id=4816`,
  *officiel, varie selon le pays*). D'où le besoin de trésorerie : on paie le fournisseur **avant** d'être payé.
- Rupture : l'option « rester en ligne en rupture » (OutOfStockControl) cache l'annonce à quantité 0 au lieu de la
  terminer, et garde l'historique ; aux États-Unis, 180 jours en rupture (*officiel*).
- Doublons : une seule annonce à prix fixe par article identique, **comptes multiples compris** (`?id=4255`, *officiel*).
- **GPSR** (UE et Irlande du Nord) : une « personne responsable » établie dans l'UE et des informations de sécurité ;
  une annonce non conforme peut disparaître des recherches pour les acheteurs de l'UE (sellercenter GPSR, *officiel* ;
  page eBay Japon datée du 11 déc. 2025).

## 3. Leurs douleurs (classées)

1. **Vendre ce que le fournisseur n'a plus** ⇒ annulation ⇒ défaut. Les outils de surveillance ratent (*avis*).
2. **Le retard** (le fournisseur expédie tard, le suivi part tard) ⇒ « non reçu », BBE, perte du niveau.
3. **Des chiffres de bénéfice qui ne comptent pas tout** (publicité prise sur le total, port, retours). Exemple d'un
   vendeur : à 10 % de sponsorisation, il passe de 16,8 % à 8,4 % de bénéfice net *(forum)*.
4. **VeRO** : retraits en série pour des photos et textes de fournisseur qui citent des marques ; un article retiré ne
   se remet pas en vente (*officiel*). « Plusieurs plaintes en 90 jours ⇒ suspension » : **pas vérifié**.
5. **Les retours** que le fournisseur refuse ou facture ; la garantie eBay oblige pourtant le vendeur (*officiel*).
6. **Les limites de mise en vente** des comptes neufs (nombre ET montant), demande de hausse tous les 30 jours.
7. **L'empilement d'abonnements** (un pour la recherche, un pour la surveillance, un pour la messagerie) et des
   connexions à eBay qui cassent *(avis)*.

## 4. Les fonctions des outils existants (sans marque)

Ce qu'on retrouve presque partout : import en masse du catalogue ; surveillance du prix et du stock du fournisseur ;
règles de prix automatiques ; quantité 0 en rupture ; **commande automatique** chez le fournisseur ; envoi du suivi à
eBay ; liste de marques à éviter ; messages automatiques ; tableau de bénéfice ; recherche de produits « qui se vendent »
chez les autres vendeurs. Prix observés : de 13 à 150 $ par mois et par canal *(sites des éditeurs et comparateurs)*.

**Ce que VRM refuse de reprendre** (décisions de Julien) :
- la **commande automatique** chez un fournisseur (« aucun achat automatique ») ;
- tout listeur « depuis un détaillant / une autre place de marché » (interdit par eBay) ;
- la **recherche de produits chez les autres** et le **prix conseillé** (refusés le 11 oct., redits le 22 déc.) ;
- un connecteur API vers les grossistes (annulé le 22 déc. : la fiche fournisseur reste simple, saisie par le vendeur).

## 5. Les 20 fonctions, et où elles sont dans VRM

Ordre de l'étude de terrain. « Existait » = déjà dans le code avant ce chantier (vérifié par lecture).
Commun = écran eBay commun à tous les vendeurs ; DS = section Dropshipping.

| # | fonction | où | état au 22 déc. |
|---|---|---|---|
| 1 | Fiche fournisseur (nom, contact, lien, délai, marge minimale, règle de retours) ; article ↔ fournisseur par **SKU exact** | DS | **fait** (`src/ebay/dropshipping.js`, route `dslire`/`dsecrire`) |
| 2 | Stock fournisseur ⇒ quantité eBay, par fichier (SKU, quantité) ; rupture ⇒ 0 **seulement si l'option « rupture » est LUE activée** | Commun | **fait côté règles et serveur** (`stockLot.js`, action `stocklot`, 4 par appel ReviseInventoryStatus) ; écran à brancher |
| 3 | Marge sous le plancher : prix < coût + port (« à perte ») ou < SA marge minimale | DS | **fait** (règle `sousLePlancher`) ; jamais un prix proposé |
| 4 | Commandes à passer au fournisseur : une carte par ligne de vente payée, adresse lue chez eBay pour copie (jamais rangée), « commandé » sur SON toucher | DS | **fait** (règle `commandesFournisseur`, route `commandee`) |
| 5 | Compte à rebours du délai d'envoi | Commun | existait (`limiteEnvoiEbay`) ; repris par `protegerNiveau` (en retard / aujourd'hui) |
| 6 | Suivi envoyé à eBay, un par un ou **en lot par fichier** ; n° valide, pas déjà utilisé, transporteur de la liste d'eBay | Commun | unitaire existait (`expedier`) ; **lot fait** (`suivisLot.js`) ; **journal des n° envoyés** branché sur `expedier` (refus d'un n° déjà pris pour une autre commande) |
| 7 | Suivi face à la date estimée | Commun | à faire (lecture transporteur existe pour Vinted, pas reliée à eBay) |
| 8 | Santé du compte + **alerte avant le seuil**, avec le geste | Commun | niveau lu existait (`niveauvendeur`) ; **alerte faite** (`protegerNiveau.js` : marge en nombre de défauts avant le seuil, niveau prévu, colis en retard) |
| 9 | Bénéfice réel par vente = reçu − coût − port (frais et sponsorisation lus chez eBay, ajustements montrés) ; inconnu ⇒ « — » | Commun | **fait** (`beneficeVente.js`, sur `fraisParCommande` qui existait) |
| 10 | Délai promis face au délai réel du fournisseur | DS | partiel : délai moyen par fournisseur (`parFournisseur`) |
| 11 | Retours côté fournisseur | DS | à faire (la règle de retours est sur la fiche) |
| 12 | Jauge des limites de mise en vente | Commun | à faire (lecture `GetMyeBaySelling`/`SellingSummary` **à vérifier sur un vrai compte**) |
| 13 | VeRO et annonces signalées | Commun | existait (`lireSante` : conformité `listing_violation`) |
| 14 | Doublons | Commun | à faire (même SKU sur deux annonces : `stockLot` le dit déjà « ambigu ») |
| 15 | Import du catalogue grossiste | DS | coûts et stock par fichier **faits** (`coutsDuFichier`) ; brouillons d'annonces à faire |
| 16 | **GPSR** : champ à remplir, alerte s'il manque | Commun | à faire |
| 17 | Trésorerie | DS | à faire |
| 18 | Messages « où est mon colis » | Commun | à faire (messages existent ; l'IA à partir de 20 € par `iaPermise`) |
| 19 | Note des fournisseurs (ventes, bénéfice connu, délai moyen, retards, ruptures) | DS | **fait** (règle `parFournisseur`) |
| 20 | Annonces qui dorment, taux de vente | Commun | à vérifier dans `analyse` (trafic existait) |

## 6. Les limites techniques à connaître

- **Aucun plafond de quantité posé par VRM.** Les fichiers se lisent en entier (60 000 lignes jugées en moins de 5 s
  dans l'audit). Côté eBay : ReviseInventoryStatus prend **4 annonces ou variantes par appel** (limite lue de mémoire de
  la doc Trading, **pas relue en direct** : hôte bloqué) ; la route envoie par paquets dans un budget de 40 s et rend
  le `reste`, que l'app relance. Les quotas d'appels journaliers d'eBay s'appliquent (erreur 518 déjà gérée).
- La **quantité envoyée est la quantité disponible** (eBay retranche les ventes en cours) : **à vérifier** sur un vrai
  compte avant de l'annoncer comme sûre.
- Stockage : coûts par article et section Dropshipping vivent dans des lignes `app_data` (JSONB). C'est simple et
  suffisant jusqu'à quelques dizaines de milliers d'articles ; **au-delà d'environ 20 000 articles, une table dédiée
  sera nécessaire** (lecture et écriture complète de la ligne à chaque modification).
- L'adresse de l'acheteur n'est **jamais rangée** : lue chez eBay (route `commande`) au moment de passer commande.

## 7. Sources (date de lecture : 22 déc. 2026)

Officielles : eBay `?id=4176` (.com, .de, .com.au), `?id=4347`, `?id=4232`, `?id=4255`, `?id=4107` (.ca), `?id=4816`,
`?id=4115`, sellercenter handling-time, sellercenter GPSR, export.ebay.com BBER 2025 et « seller protections » été 2025,
annonce out-of-stock 180 jours (community.ebay.com, officiel), guide Trading « out-of-stock » (developer.ebay.com).
Témoignages : community.ebay.com/.co.uk/.ca, forum Que Choisir, Capterra, Trustpilot, boutique d'apps Shopify — liste
complète avec les liens dans l'étude de terrain de la session coordinatrice.
