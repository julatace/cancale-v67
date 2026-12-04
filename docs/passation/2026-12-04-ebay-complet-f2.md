# 4 déc. 2026 — Chantier F2 « eBay complet » (branche `claude/ebay-complet`)

Consigne (docs/lancement/chantiers.md, F2) : tout gérer eBay dans VRM sans ouvrir eBay — annonces (prix, quantité,
photos, fin), offres, messages, commandes, envoi (n° de suivi), retours, litiges, versements ; seuil d'acceptation natif
(avec F1) ; jamais d'étiquette achetée, jamais « livraison gratuite ».

## 1. L'état des lieux (lu avant de coder)

Tous les audits eBay étaient verts sur `main` (27 fichiers `audit-*ebay*`, `audit-offres-auto`, `audit-ebay-route` 548).
Chaque geste demandé existait déjà côté serveur ET était branché dans l'app :

| geste | serveur (`api/ebay.js`) | écran |
|---|---|---|
| prix, stock, titre, description | `modifierannonce` (prix vu relu, règle d'offre gardée) | fiche d'annonce › Modifier |
| fin d'annonce | `terminerannonce` | fiche › Supprimer d'eBay (confirmé) |
| **photos** | `ajouterphotos` (AJOUT seulement, depuis Santé) | **rien dans la fiche** ← manque |
| offres reçues | `offresrecues`, `repondreoffre` (accepter/refuser/contre-offre, relu) | Ventes · eBay › Offres |
| seuil natif | `regleoffre` (`BestOfferAutoAcceptPrice`) | fiche › Définir une règle |
| messages | `messages`, `repondre`, `messageacheteur` | Messages · eBay |
| commandes, n° de suivi | `commande`, `transporteurs`, `expedier` | Ventes · eBay › Commandes (EbayCommande) |
| retours, annulations | `retours`, `deciderretour`, `rembourserretour`, `decannulation` | Ventes · eBay › À traiter, Clients |
| litiges | `litiges`, `crmlitiges`, `crmcontester` | Santé, Clients |
| versements | `argent`, `finances` | Ventes · eBay › Argent, Ma journée |

## 2. Ce qui manquait, et ce qui est fait

1. **Les photos d'une annonce EN LIGNE** (`src/ebay/PhotosAnnonce.jsx`, action `photosannonce`,
   `api/_lib/ebay-gestes.js` `remplacerPhotos` + `jugerPhotosAnnonce`). Fiche › « Photos (n) » : la liste LUE chez eBay,
   la 1re « Couverture », « En premier », « Retirer » (jamais la dernière), « Ajouter une photo » (téléphone → réduite →
   hébergée chez eBay par l'action `photo` existante, `i.ebayimg.com` seulement). Rien ne part avant « Enregistrer les
   photos » + confirmation. Le serveur exige que la liste vue (ordre compris) soit encore celle d'eBay, refuse une adresse
   neuve hors de l'hébergement d'eBay, 0 ou > 24 photos, un doublon, « rien de changé » ; RELIT après (« fait » seulement si
   eBay montre exactement la liste voulue) ; journalisé (« Ce que VRM a fait »). La révision ne porte QUE les photos (§2.8).
2. **« Préparer sur eBay » n'ouvrait rien** quand Annonces était déjà filtré sur eBay (bug mesuré : banc `ebay-complet` P,
   rouge après l'étape F). La demande (`DEMANDE_EBAY_PAIRE`) n'était relue que si l'onglet ou le filtre CHANGEAIT ; et un
   formulaire eBay déjà monté ne la relisait pas. ⇒ qui pose la demande appelle `signalerDemandeSite()`, qui émet `vrm:demande-site`, que la
   coque et le formulaire écoutent.
3. **L'écran eBay injoignable sans annonce eBay** : un vendeur qui vient de relier eBay n'a pas de puce eBay (aucune
   annonce lue) ⇒ aucune porte vers « Vendre sur eBay », les inactives, les réglages, le retrait automatique. ⇒ Annonces ›
   ⋯ › Avancé (téléphone) et le tableau (ordinateur) proposent « Tout l'écran eBay » dès qu'eBay est RELIÉ (la règle de la
   coque `ebayRelie` : un compte au registre ou une ligne eBay lue). Rouge sur `origin/main` : bancs `ebay-inactives` A et
   `ebay-un-clic` A/B (aucun chemin).

## 3. Bancs remis sur la navigation d'aujourd'hui (ils étaient rouges sur `main`, sans rien juger)

Depuis Annonces natif (19 nov.) et Ventes natif (20 nov.), plusieurs bancs eBay visaient des adresses qui n'ouvrent plus
l'écran eBay : ils tombaient en « a levé ». Remis sur le chemin de Julien, SANS rien retirer de ce qu'ils jugent :
- `ebay-inactives` : 0 vert → **96 verts** (la phrase « Aucune vente eBay pour l'instant » n'existe plus depuis Ventes
  natif : la règle de fond — compte relié ⇒ ses sections eBay dans « ⋯ » de Ventes, jamais « Relie ton compte » — est
  jugée à la place) ;
- `ebay-tableau` : 22 OK / 5 rouges → **40 verts** (Commandes d'abord, + Clients, + Automatismes) ;
- `ebay-un-clic` : 4 rouges → **tout vert** ;
- `ebay-complet` : 76 OK / 2 rouges → **78/78** (correction 2) ;
- `ebay-annonces` : son chemin est remis (Annonces › ⋯ › Tout l'écran eBay), mais il reste **rouge** comme sur `main` : il
  ouvre toutes les fiches EN PLACE alors qu'elles s'ouvrent maintenant en feuille (« Annonce · N° … »), et ses scénarios
  (offre aux observateurs, à annuler, retirer, relier, pont d'extension 5.16x) visent l'ancienne carte. À réécrire.

## 4. Preuves

- `node scripts/audit-ebay-photos-annonce.cjs` : **17/17** (la VRAIE route contre un faux eBay) ; `--avant` (origin/main) :
  **15 rouges** ; `--prouve` : **6/6 mutations rouges** (liste vue ignorée, adresse libre, zéro photo, sans relecture, sans
  clic, dernière photo retirée).
- Banc `scripts/bancs/ebay-photos-annonce.cjs` : **24/24** (390 tactile et 1512, clair et sombre ; captures regardées) ;
  sur origin/main : 4 rouges ; mutation « sans confirmation » : rouge.
- Banc `ebay-complet` F puis P : 2 rouges avant la correction 2, vert après.
- `node --test scripts/tests/*.test.mjs` : 605/606 passent, 0 échec. Audits verts : traduction, quoi-de-neuf, boutons, icônes, fonctions-api (12), ebay-route, ebay-gestes, ebay-tableau(-app).
  `audit-coherence` : 1 rouge d'environnement (historique de git trop court ici), le même sur `main`.

## 5. À mesurer sur son vrai compte

- `ReviseItem` + `PictureDetails` : la documentation dit que la liste fournie REMPLACE celle de l'annonce. GetItem rend-il
  exactement les mêmes adresses (même ordre) ? Sinon l'écran dit « regarde-la sur eBay » (jamais « fait »).

## 6. Gestes de Julien

Aucun.
