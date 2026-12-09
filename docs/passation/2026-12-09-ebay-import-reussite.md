# 9 déc. 2026 — eBay « très simple » : importer ses annonces Vinted, la première vente fêtée, la part eBay de la semaine

Branche `claude/ebay-import-reussite`. Demande : eBay doit être très simple et agréable. Trois morceaux.

## 1. « Importer mes annonces Vinted » (en un geste, MANUEL)

Où : Annonces › ⋯ › « Tout l'écran eBay » (l'écran `EbayAnnonces`, src/ecrans/Ebay.jsx), compte eBay relié seulement.
Un bouton « Importer mes annonces Vinted · N annonces prêtes pour eBay » ouvre une feuille : la liste à cocher (photo,
N°, titre, prix eBay), « Tout cocher », « Créer N brouillons ». Rien n'est publié : les brouillons arrivent dans
« Brouillons » (même écran), où chacun a maintenant **Publier**, et la sélection **Publier la sélection (n)**, derrière
UNE confirmation (« Publier N annonces sur eBay ? »).

Ce qui s'importe (`annoncesAImporter`, src/ebay/importVinted.js, règle pure) :
- EN LIGNE prouvée sur Vinted (`enLigne` de `useEbayPaires`) — « toujours chez moi » ne suffit pas ;
- un N° lisible porté par UNE seule annonce (un N° en double : aucune des deux, §5) ;
- pas vendue (le verdict `numerosDejaVendus`, toutes plateformes) ;
- pas déjà sur eBay **par identité** : SKU `VRM-{n°}` des annonces en ligne ET programmées, sur tous ses comptes
  (`carteDejaSurEbay`, jumelles par photo comprises) ; jamais par titre ;
- pas déjà en brouillon (même annonce Vinted OU même N° dans un brouillon pas encore parti) ;
- pas la jumelle par photo d'une autre annonce ; une photo ; un prix lisible ;
- prix eBay = prix Vinted (son « + x % sur eBay » s'il l'a réglé, 0 % par défaut), **jamais sous son plancher**
  (prix mini, sinon achat + 10 % — `gardePrixRegle` de src/gardePrix.js, sans confirmation possible) : sous le
  plancher ⇒ écartée et dite.
- Une source pas lue (annonces Vinted, en ligne, ventes, annonces eBay — un compte illisible suffit —, brouillons)
  ⇒ « Pas tout lu », RIEN proposé.

Création : `creerBrouillonImport` passe par `preparerBrouillonPartout` (le chemin de « Publier partout » : identité,
N°, la catégorie eBay qu'il a retenue pour cette catégorie Vinted — `vrm_correspondances` —, sinon le brouillon dit
« la catégorie » et se complète par Modifier). `preparerBrouillonPartout` refuse désormais aussi un second brouillon
pour le même N° (pas seulement la même annonce). Un après l'autre, au plus 20 par geste (`IMPORT_MAX_LOT` =
`AGENT_MAX_PAR_JOUR` de l'agent eBay, le seul plafond de publication eBay déjà tenu) ; le premier échec arrête et dit
le geste (`publierLot`).

Publication (`EbayBrouillons` › `publierBrouillons`) : confirmation ; pour chaque brouillon, d'abord la garde du
plancher (`gardePublication` : il a pu baisser le prix — sous le plancher ou 0 € ⇒ rien ne part, jamais confirmable),
puis brouillon incomplet ⇒ « à compléter » ; l'identifiant d'envoi (32 hex) est RANGÉ dans le brouillon avant l'appel
(protection 488 d'eBay, comme le planificateur) ; `appelEbay({ action: 'publish', item, confirme: true, uuid })` — la
route revérifie le N° sur TOUS ses comptes (`dejaChezEbay`), n'achète jamais d'étiquette, ne pose jamais « livraison
gratuite » (`livraisonDe`). Réponse incertaine (coupure, 504) ⇒ arrêt, « regarde sur eBay d'abord », le brouillon
n'est JAMAIS remis « à publier » en douce. Publié ⇒ brouillon « en ligne » + lien par identité
(`lienApresPublication`).

### Pourquoi des brouillons VRM et pas des « offres non publiées » de l'Inventory API

La demande parlait d'offres non publiées de l'Inventory API. Mesuré dans le code : TOUT ce que VRM fait d'une annonce
eBay passe par la Trading API (`AddFixedPriceItem`, `ReviseItem`, `EndItem`, la règle d'offre, le retrait automatique
quand la paire se vend sur Vinted). Une annonce créée par l'Inventory API ne se révise ni ne se termine par la Trading
API (eBay la verrouille sur l'API qui l'a créée) : le retrait automatique « vendue ailleurs ⇒ retirée d'eBay » ne
marcherait plus pour elle — le risque de double vente. Les brouillons de VRM (`ebay_brouillons`) sont le même
« pas encore publié », relisible et modifiable, et publiés par le chemin déjà prouvé. Aucune route `api/` ajoutée
(plafond de 12 fonctions).

## 2. L'écran de réussite à la première vente eBay

`premiereVenteEbay` (src/ebay/premiereVente.js, pur, sans import) dans la coque d'App.jsx : quand les commandes eBay
sont LUES (`ebayCommandes` tableau), le nuage arrivé (`isCloudReady`), hors mode exemple, et qu'il existe EXACTEMENT
une vente eBay (lignes de `ventesFaites` + `nonComptees` eBay) ⇒ une CARTE `PremiereVenteEbay.jsx` (chargée à la
demande) posée en tête d'Aujourd'hui, avant les alertes (`CarteFeteEbay`, exportée d'App.jsx, rendue dans
src/ecrans/Comptabilite.jsx ; magasin de module `poserFeteEbay`) —
jamais une feuille qui s'ouvre seule (règle de Julien du 4 déc., « aucune feuille ne s'ouvre seule » ; une première
version en feuille cachait la page et faisait rougir le banc `navigation-tache` en CI) : coche animée (respecte `prefers-reduced-motion`), « Ta première vente eBay ! », le montant reçu
(`montantRecuEbay` : dû au vendeur − frais eBay, port retiré ; frais pas lus ⇒ « — »), « Imprimer l'étiquette eBay »
(mène à Ventes, où vit l'étiquette prépayée d'eBay), « Plus tard ». Plusieurs ventes eBay déjà là ⇒ marquée en
silence (jamais fêtée en retard). Le marqueur `vrm_ebay_premiere_vente` ({ at, tx }) est écrit QUAND LA CARTE EST POSÉE et il est
dans SYNC_KEYS : vu sur un appareil, vu partout, jamais deux fois.

## 3. La part eBay du récap de la semaine

`partEbaySemaine` (src/ebay/recapSemaine.js) TRIE les lignes « vendu » (aucune seconde règle) : ventes eBay de la
fenêtre, net eBay, « au moins » quand des frais ne sont pas lus (nommés), eBay pas lu ⇒ aucun chiffre.
- Notification du dimanche (`api/_lib/bilan-semaine.js`, qui EXISTE déjà) : une ligne « eBay : N ventes · X € pour
  toi. » ajoutée DANS ce message (aucune seconde notification) quand il y a des ventes eBay.
- Écran « Ma semaine » : un widget eBay (montant, « N ventes · net eBay ») seulement s'il y a des ventes eBay (ou si
  eBay n'a pas été lu), et la phrase « Observateurs et offres : dans l'espace eBay. » — ces chiffres ne sont pas
  relevés par semaine dans la base : on ne les invente pas.

## Textes

Tous par `tr()` (`eimp.*`, src/i18n/langues/{fr,en,es,it,de}/ebayImport.js). Aucun « paire », « pointure »,
« encaissé ». « Quoi de neuf » : `ebay-import-reussite`.

## Preuves

- `node scripts/audit-ebay-import-reussite.cjs --mutations` : 44 contrôles, 18 mutations (chacune rougit). Rouge sur
  `origin/main` (règles absentes).
- Banc `scripts/bancs/ebay-import-reussite.cjs` : 390 et 1512 px, clair et sombre — import (3 sur 6 : déjà sur eBay,
  sous plancher, déjà en brouillon écartées), création sans aucun « publish », Publier (Annuler n'envoie rien ; Oui ⇒
  un publish confirmé avec identifiant), brouillon sous plancher ⇒ rien ne part, la fête (45,50 €) une fois puis plus
  jamais après rechargement, « Ma semaine ».

## Geste de Julien

Aucun. Pour essayer : Annonces › ⋯ › « Tout l'écran eBay » › « Importer mes annonces Vinted ».

## Banc

`scripts/bancs/ebay-import-reussite.cjs` (65 contrôles, 390 et 1512 px, clair et sombre). Sa fausse base sert la vraie
forme de l'écriture des brouillons : PATCH gardé par `data->>rev` (comparer-et-échanger) qui rend la ligne avec
`return=representation`, [] quand la garde ne tient pas. Le banc n'est pas dans la liste de la CI (lancé à la main).
