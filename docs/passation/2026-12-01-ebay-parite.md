# eBay comme Vinted — Annonces, Ventes, Messages, Aujourd'hui (1er déc. 2026, `claude/ebay-parite`)

Julien (1er déc.) : « pour eBay je veux un truc parfait, irréprochable. Par exemple les annonces : je dois pouvoir
voir celles d'eBay dans l'onglet Annonces aussi. Je veux vraiment que tout soit comme Vinted pour eBay. »

Périmètre de ce lot : ANNONCES, VENTES, MESSAGES/OFFRES, AUJOURD'HUI. Hors périmètre (un autre agent) : bordereaux eBay,
« Imprimer », suivi transporteur.

## 1. Mesuré sur la vraie base (lecture seule, scalaires seulement, 1er déc. ~15 h)

| ligne | forme | fraîcheur | contenu |
|---|---|---|---|
| `ebay_listings` | `{ items[], ack, status, complet, capturedAt: NOMBRE ms }` | relue le 1er déc. 14:56 UTC | 4 annonces ; 3 SKU `VRM-…` ; `price` en TEXTE ; `vues` lues sur les 4 ; observateurs sur 1 ; `fin` sur les 4 |
| `ebay_inactives` | `{ items[], jours: 60, complet, capturedAt: NOMBRE }` | 1er déc. 14:56 | 5 terminées sans vente, 5 SKU `VRM-…` |
| `ebay_orders` | `{ orders[], lues, total, pagination, capturedAt }` | 1er déc. 14:56 | **0 commande** (aucune vente eBay chez lui à ce jour) |
| `ebay_messages` | `{ ids[], nonLus, complet, capturedAt }` | 1er déc. | 0 message |
| `ebay_offres` | `{ items{}, capturedAt }` | 10 nov. | 4 entrées |
| `ebay_comptes` | `{ comptes[] }` | — | 1 compte (principal) |

⚠️ **Le défaut trouvé à la mesure** : `capturedAt` est écrit en MILLISECONDES (`Date.now()`, api/ebay.js) ; projeté par
`data->>capturedAt`, PostgREST le rend en TEXTE (« 1796… »). Annonces lisait cette heure par `Date.parse(texte)` = **NaN** ⇒
**chaque annonce eBay était « à confirmer »** (hors des totaux d'annonces en ligne), même lue une minute avant. C'est très
probablement pourquoi Julien « ne voyait pas » ses annonces eBay comme les Vinted. Même défaut dans la ligne de fraîcheur
eBay (`App.jsx`, « lu il y a… » d'un compte eBay ⇒ jamais dit).

## 2. Les écarts, écran par écran (Vinted ⇒ eBay)

| écran | ce que Vinted montre / permet | eBay avant | état |
|---|---|---|---|
| Annonces · en ligne | « En ligne », compté | « À confirmer » partout (heure illisible) | ✅ **corrigé** (`tsCapture`) |
| Annonces · Retirées | une annonce retirée reste visible | les terminées eBay (`ebay_inactives`) absentes | ✅ **ajouté** (« Retirée ») |
| Annonces · Vendues | « Vendue », prouvée, datée | une annonce eBay vendue disparaissait (elle quitte la liste en ligne d'eBay) | ✅ **ajouté** (commande ENGAGÉE, par `legacyItemId`) |
| Annonces · N° | N° par identité | SKU `VRM-{n°}` déjà lu (`numEbayLu`) | ✅ déjà fait (vérifié, 2 annonces au même titre = 2 rangées) |
| Annonces · photo, prix, vues, observateurs, depuis | lus | déjà lus | ✅ déjà fait |
| Annonces · changer le prix | « Changer le prix » (tous les sites) | déjà par `prixSites` / prix partout (eBay compris) | ✅ déjà fait |
| Annonces · terminer | (Vinted : supprimer = SON clic, Republier) | seulement dans l'onglet eBay | ✅ **ajouté** « Terminer sur eBay » (SA confirmation, sans retour côté eBay) |
| Annonces · remettre en vente | Republier (atelier) | seulement dans l'onglet eBay → Inactives | ✅ **ajouté** « Remettre en vente » (règle `relanceProposable` : N° connu, vendue nulle part, pas déjà en ligne, toujours chez lui, lecture fraîche ; frais dits ; SA confirmation) |
| Ventes · Toutes · état | « À envoyer » / « En route » / « Vendue » | toute commande engagée disait « Payée » (une vente à poster ne portait pas le geste) | ✅ **corrigé** : « À envoyer », « Expédiée », sinon l'état d'`etatCommandeEbay` |
| Ventes · Toutes · montant | ce que la vente rapporte | le prix BRUT des articles (`priceSubtotal`) | ✅ **corrigé** : `montantRecuEbay` (dû − frais, port retiré §2.8) ; frais pas lus / autre devise ⇒ « — » et la raison sur la rangée ; la fiche garde « Vendu » (prix des articles) et « Pour toi » |
| Ventes · À envoyer / En route (onglets natifs) | état, N°, montant | déjà là (`colisEbay`, `prixVenteEbay`, `detailEbayNatif`) | ✅ déjà fait — ⚠️ l'onglet « À envoyer » montre le prix des articles (150 €) pour une vente eBay quand « Toutes » dit 130,50 € : **laissé à l'agent des envois eBay** (`src/ventes/modeleVentes.js`, son périmètre) |
| Messages | fils lus, répondre, offres | eBay dans « Tous » (lecture en direct, `convEbay`), répondre (`AddMemberMessageRTQ`), offres (accepter, refuser, contre-offre) | ✅ déjà fait (non retouché) |
| Aujourd'hui | colis à poster, cloche | vente eBay à poster comptée (`colisEbay`, 19 oct.), messages eBay non lus | ✅ déjà fait (non retouché) |
| Stock, Argent, Statistiques, « Tout sur le N° » | — | déjà par identité (`ventesAutresBenefice`, `rechercheEcran`, parité du 11 nov.) | ✅ déjà fait (`docs/passation/parite-plateformes.md`) |

Pas fait, et pourquoi :
- **Favoris : qui** — eBay ne donne que le NOMBRE d'observateurs (limite du site, déjà dite).
- **Annonce eBay « vendue » sans commande lue** — jamais déduite d'une absence (§5) : sans `ebay_orders`, elle n'apparaît pas.
- **Prix de l'onglet « À envoyer »** — périmètre de l'agent envois (ci-dessus).
- **Après « Terminer »** — la liste se relit, mais l'annonce reste « en ligne » jusqu'à la prochaine relecture eBay (≤ 10 min, `relireEbaySiVieux`).

## 3. Ce qui a changé (fichiers)

- `src/ebayParite.js` (neuf, pur) : `tsCapture`, `inactivesEnAnnonces`, `venduesEnAnnonces`, `etatVenteEbayLigne`,
  `argentVenteEbayLigne`, `relanceDansAnnonces`, `terminerSurEbay`, `remettreSurEbay` (les MÊMES routes que l'onglet eBay :
  `terminerannonce`, `relanceverif` puis `relancer` ; aucune route neuve, aucun fichier `api/` ajouté).
- `src/ecrans/AnnoncesEgalite.jsx` : lit `ebay_inactives` et `ebay_orders` (projetés), l'heure par `tsCapture`, les deux gestes.
- `src/articles/sources.js` · `src/articles/modele.js` : l'état posé par la source (`_etat`), `inactive`, `relancee`.
- `src/natif/ecrans/AnnoncesCartes.jsx` · `Annonces.jsx` · `AnnoncesTableau.jsx` : une terminée eBay « remettable » se coche et
  a SON geste (et rien d'autre).
- `src/App.jsx` (Ventes · Toutes, fraîcheur eBay) ; `src/i18n/langues/*/ebayParite.js` (5 langues) ; `src/nouveautes.js`.

§2.8 tenu : aucune étiquette, aucune livraison gratuite (audit W8). §3 tenu : rien ne part sans SON « Oui ».

## 4. Preuves

- `node scripts/audit-ebay-parite.cjs --prouve` : 41 contrôles verts ; **9/9 mutations rouges** ; rouge sur origin/main.
- `scripts/bancs/ebay-parite.cjs` (app construite, base inventée dans la VRAIE forme : `->>` rend du TEXTE) — 390 tactile et
  1512, clair et sombre : **52 verts** sur la branche ; **22 rouges sur le build d'origin/main** (eBay « aconfirmer », ni
  terminées ni vendues, pas de geste, « Payée 150 € »).
- Audits voisins verts : traduction, quoi-de-neuf, icones, tdz, parite-plateformes, benefice, identite, coherence,
  fonctions-api, tous les `audit-ebay-*`, `audit-annonces-*`, `audit-ventes*`.

## 5. Refait sur main (2 déc., `claude/ebay-parite-2`, remplace #1608)

- Rebâti sur origin/main sans le lot d'intégration (#1580 retiré) : seuls les deux commits de ce chantier, repris.
- Démarrage : aucune règle eBay neuve n'y entre. `src/ebayPariteVentes.js` (état et argent d'une vente) est chargé à la
  demande par Ventes · Toutes (avant son arrivée : l'état d'`etatCommandeEbay` et « — », jamais le brut) ; terminées,
  vendues et gestes d'Annonces vivent dans `src/ebayAnnonces.js`, chargé quand la liste se LIT (l'écran Annonces, préchargé
  au calme, ne s'alourdit que de ~0,4 Ko). Mesuré ici : Ma journée 2007 Ko (main, même machine : 2009), Ventes 1965, Annonces 1940.
- Banc achats-sourcing : il attendait 700 ms fixes après « Enregistrer » (rouge en CI à 1512) ; il attend maintenant
  l'écriture elle-même (§6.5). Aucun lien avec ce chantier dans le produit (vert ici, 108/108, trois fois).
- Annonces lit les terminées eBay UNE fois à l'ouverture (gardée 15 s, oubliée après un geste réussi) : plus de lecture en double.
- Les deux gestes eBay passent par l'API eBay, pas par l'extension : la porte `peutAgir` (#1569, pas encore sur main) ne s'y
  applique pas ; règles de l'onglet eBay (SA confirmation, une à la fois).
