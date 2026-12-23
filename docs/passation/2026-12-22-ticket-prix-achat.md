# 22 déc. 2026 — « Photo du ticket » ⇒ prix d'achat proposés (lot `ticket-achat`)

Idée validée par Julien le 22 déc. : la photo d'un ticket de caisse (friperie, magasin, vide-grenier) propose
les prix d'achat. Branche `claude/ticket-achat-22dec`.

## Ce qui est livré

- **Point d'entrée** : la saisie en série des prix d'achat (« Coût d'achat · N/M renseigné » → « Prix d'achat
  à compléter »), un bouton **« Photo du ticket »** à côté de « Coller un tableau » (`data-ticket-ouvrir`).
- **Feuille** `src/composants/TicketPrixAchat.jsx` (chargée à la demande) : prendre la photo → lecture → une
  rangée par ligne lue (libellé, prix, « proposition : à relier »), l'article suggéré et **« Relier · N°x »**,
  « Autre article » (liste filtrable), « Relier le lot » (cases à cocher) ; total vérifié ou **« Le total ne
  correspond pas : vérifie. »** ; rien n'est écrit avant **« Enregistrer N lignes »**.
- **Règles pures** `src/ticketPrixAchat.js` (+ `src/ticketPrixRegles.js`, les deux gardes sans import que
  l'écran appelle) : relecture de la sortie de l'IA (`normaliserLecture`), lecture par règles du texte du
  détecteur (`lectureDepuisTexte`, total/date/enseigne par `src/depensesTicket.js`), lot (`lotDeLigne`),
  total (`comparerTotal`), suggestion (`suggestionsLigne`), écritures (`ecrituresTicket`,
  `ecritureEncorePermise`).
- **Lecture** `src/ticketLecture.js` : 1) l'IA de Chrome sur image (Prompt API, `src/iaNavigateur.js`, sortie
  contrainte `SCHEMA_TICKET`) ; 2) sinon `TextDetector` du navigateur ; 3) sinon « Lecture impossible ici, saisis
  les prix » + « Saisir les prix » (retour à la saisie en série). La photo est lue en mémoire (ImageBitmap),
  jamais envoyée, jamais gardée.

## Règles tenues

- Un ticket n'identifie aucun article : la suggestion use de la ressemblance (mots du libellé, date de
  numérotation proche, jamais un article numéroté plus d'un jour AVANT le ticket), c'est SON toucher qui relie,
  puis SON « Enregistrer ». Ligne non reliée ⇒ rien.
- Une saisie n'est jamais écrasée : article avec un prix (fiche OU table `vinted_buyprice_by_num`, la lecture de
  `prixAchatDe`) ⇒ ni proposé ni écrit ; relu au moment d'écrire (`enregistrerTicket` dans
  `src/ecrans/Comptabilite.jsx`, puis dans la mise à jour `setNumeros`). Article relié à un achat
  (`buyFromId`) ⇒ pas touché.
- Un lot n'est jamais divisé : « LOT 3 PIÈCES », « 2 x … », quantité ≥ 2 ⇒ ligne de lot ; reliée à ses articles
  elle ne pose QUE la trace `buyTicket { lot: true, centimesLot, nombre, relies }` (aucun `buyPrice`) ; ces
  articles restent dans la saisie en série avec « Lot du ticket du 12 déc. : 15,00 € au total, jamais divisé ».
- Source notée : `buyPriceSource: 'ticket'`, `buyTicket { date, magasin, libelle, centimes }` ; l'écran dit
  « ticket du 12 déc. ».
- Remise (montant négatif) : comptée dans la somme, jamais reliée.

## OCR téléchargé : écarté (mesuré)

Tesseract.js 5.1.1 à froid : `tesseract.min.js` 67 Ko + `worker.min.js` 124 Ko + cœur WASM
`tesseract-core-simd-lstm.wasm.js` 3,9 Mo + `fra.traineddata.gz` (4.0.0_best_int) 0,7 Mo ≈ **4,8 Mo** depuis
cdn.jsdelivr.net — un appel réseau, refusé pour ce geste (« aucun appel réseau pour la lecture »). La boîte à
dépenses (`depensesTicket.js`) garde son repli Tesseract ; ce geste ne l'appelle pas (`audit-ticket-prix-achat`
refuse `lireTexteTicket`/`Tesseract` dans ses fichiers).

## Preuves

- `node scripts/audit-ticket-prix-achat.cjs` : 56 contrôles qui EXÉCUTENT les règles et la lecture (fetch, XHR,
  sendBeacon piégés) ; `--prouve` : 13/13 mutations rouges (saisie écrasée, garde relue retirée, achat relié
  touché, lot divisé, lot pas vu, écart muet, « Relier » qui écrit, source muette, article antérieur proposé,
  appel réseau, Tesseract, écriture automatique de la feuille, app sans garde). Sur `origin/main` : rouge
  (modules absents).
- Banc `scripts/bancs/ticket-prix-achat.cjs` : 390 tactile et 1512, clair et sombre, + une vue sans lecteur ;
  faux ticket DESSINÉ par le navigateur du banc (image inventée, jamais dans le dépôt). Chromium sous Linux n'a ni
  l'IA de Chrome ni `TextDetector` : le banc pose un faux détecteur (390) et une fausse IA sur image (1512).

## Geste de Julien

Aucun. Sur son Chrome d'ordinateur, la lecture passe par l'IA de Chrome si elle est prête (sinon Chrome la
télécharge une fois, lui-même) ; sur iPhone (Safari) elle n'existe pas : « Lecture impossible ici, saisis les
prix ».

## Reprise du 22 déc. au soir (agent arrêté par erreur, chantier repris)

- `origin/main` fusionné (vraie fusion ; Quoi de neuf et ses traductions : les deux côtés gardés).
- **Aucune IA à l'offre Extension (10 €) ni au Gratuit** (Julien : « simulation 10 balles, il y a pas d'IA ») : une seule porte,
  `apiModele` (`src/iaNavigateur.js`, `PLANS_SANS_IA`, `poserPlanIA`, `iaPermiseParOffre`), posée par le plan que le SERVEUR publie
  (`publierAbonnement`, `src/abonnement/etatAbonnement.js`). Le propriétaire et « pas su » ne sont jamais bridés. Toute fonction qui
  parle à l'IA de Chrome passe par elle (les réponses rapides aussi). `node scripts/audit-ia-offre-extension.cjs --mutations` :
  7/7 mutations tuées, rouge sur origin/main. La même porte est posée, à l'identique, dans les quatre lots du 22 déc.
  (achats-ia, ia-trois-idees, ia-cinq-idees, ticket-achat) : leurs fusions ne se gênent pas.
  À savoir : le traducteur intégré de Chrome (`Translator`, messages et eBay) n'est pas derrière cette porte ; ces écrans sont de
  toute façon en aperçu flouté pour l'offre Extension et le Gratuit (`src/abonnement/offresApp.js`).
- Extension : pas touchée.

### Banc de rendu après la fusion de main (22 déc., tard)
- `scripts/bancs/ticket-prix-achat.cjs` : crée le dossier des captures ; si Ventes n'a plus le lien « Coût d'achat », passe par Paramètres → Prix d'achat.
- **Banc ROUGE (20 rouges, 19 verts), pour une raison qui ne vient pas du ticket** : depuis le train app 4, Ventes (`src/natif/ecrans/Ventes.jsx`) et Annonces (`src/ecrans/AnnoncesEgalite.jsx`) sont natifs ; ni l'un ni l'autre n'ouvre plus la saisie en série des prix d'achat (`fillBuyOpen`, `src/ecrans/Comptabilite.jsx`), et Paramètres → Prix d'achat pose `DEMANDE_SAISIE_PRIX` que seul l'ancien écran Annonces consomme (`curSub === 'annonces'`). Captures : Ventes 390 sans lien, Annonces 1512 sans feuille.
- Conséquence : « Photo du ticket », posé DANS cette feuille, n'est joignable par aucun écran tant que la saisie en série n'a pas de porte. **À brancher** (prochaine session) : une porte natif vers la saisie en série (ou « Photo du ticket » dans Achats), puis relancer le banc. Le code du ticket (lecture locale, propositions, lot jamais divisé, total qui ne colle pas) est vérifié par `audit-ticket-prix-achat` (vert, 13/13 mutations).

### Banc VERT (23 déc.) — la porte est rebranchée
- Fusion de `claude/saisie-serie-prix-22dec` (`docs/passation/2026-12-22-saisie-serie-prix.md`) : la saisie en série est portée vers
  `document.body` et rejoignable par « Coût d'achat · N/M » (Ventes), la fiche d'une vente, Argent et Paramètres → Prix d'achat.
- « Photo du ticket » aussi dans **Achats → ⋯** (`data-ticket-ouvrir="achats"`) ; la feuille du ticket s'ouvre au-dessus de la saisie.
- Défaut trouvé par le banc : une ligne de LOT portait un article proposé (`data-ticket-suggere`, sans bouton) ⇒ plus aucune
  proposition pour un lot (jamais divisé).
- Banc : une écriture compte quand elle CHANGE un prix (`prixDe` : `vinted_buyprice_by_num`, `buyPrice`, `buyTicket`) — l'app de main
  publie d'autres lignes dans `main` sans prix ; « aucune requête pendant la lecture » = ni photo (> 20 ko), ni IA, ni hôte tiers.
- `ticket-prix-achat` : **101 verts, 0 rouge** (390/1512, clair/sombre, sans lecteur) ; `audit-ticket-prix-achat` 58 verts, 13/13.
