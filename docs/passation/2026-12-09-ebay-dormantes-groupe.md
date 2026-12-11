# 9 déc. 2026 — eBay : « Annonces qui dorment » et « Modifier plusieurs annonces » (lot `ebay-dormantes-groupe`)

Julien : « Vas-y fais tout » à deux fonctions vues chez les concurrents (Nifty, Vendoo, List Perfectly). Branche
`claude/ebay-dormantes-groupe`. Aucune 13e fonction `api/` (12/12), aucune modification de l'extension.

## 1. Ce qui est livré

| quoi | où |
|---|---|
| **Annonces qui dorment** : annonces eBay en ligne sans vente depuis 14/30/60/90 j (30 par défaut), N° (SKU), jours en ligne, observateurs, vues (30 j, Analytics, si eBay les rend) ; SES cases ⇒ « Recréer N » ⇒ confirmation (nouvelle annonce, observateurs perdus, frais d'insertion possibles) ⇒ chaque annonce **terminée puis remise en vente** telle quelle | `src/ebay/DormantesGroupeEbay.jsx` vue `dormantes` ; actions `dormantes`, `recreer` |
| **Modifier plusieurs annonces** : cocher jusqu'à 25 annonces ; prix (montant, ou % signé, −90 à +100), quantité disponible (1–999), délai d'envoi (1/2/3/5/10 j), texte ajouté en fin de description ; « Voir l'aperçu » (avant → après par annonce, lu chez eBay) ; « Appliquer » confirmé | vue `groupe` ; actions `groupelire`, `groupe` |
| Entrée | Paramètres → Automatismes eBay → groupe « Outils » (deux rangées) ⇒ page poussée (`vrm:ebay-dormantes`, `detail.vue`) |
| Règles pures (écran = serveur) | `src/ebay/dormantesGroupe.js` (`dormantesDe`, `etatDormant`, `recreable`, `ligneGroupe`, `prixApres`, `blocTexte`) |
| Serveur | `api/_lib/ebay-dormantes.js` (`creerDormantesEbay`), branché dans `api/ebay.js` (`recreer` dans `creeAnnonce` : marché exigé) |
| Textes | 89 clés `eauto.dorm.*`, `eauto.grp.*`, `eauto.j.recreer.*`, `eauto.j.groupe.*` dans `src/i18n/langues/{fr,en,es,it,de}/ebayauto.js` ; ligne `ebay-dormantes-groupe` dans `src/nouveautes.js` |

## 2. Les règles tenues

- **Jamais seul** : aucune recréation ni modification sans `confirme: true` (vérifié par la route AVANT eBay) et SA
  confirmation à l'écran. **Aucun automatisme** : la « remise en vente des invendus » (E4, éteinte par défaut) ne couvre
  que les annonces déjà TERMINÉES ; une annonce EN LIGNE qui dort n'est recréée que sur son toucher.
- **Une annonce par requête** : l'écran boucle, chaque annonce a son résultat sur SA ligne ; une erreur n'arrête pas les
  autres ; bilan « n sur N ».
- **Identité (§5)** : le N° = le SKU `VRM-{n°}` lu chez eBay (numérotation 013, `numDeAnnonce`). Une annonce sans SKU est
  montrée mais n'a pas de case « recréer » ; son prix ne se change pas en série (plancher inconnu). Recréer exige que le
  N° vu soit celui du SKU (`jugerRelance`, la règle de « Remettre en vente »), et la nouvelle annonce RELUE doit porter
  le même SKU (`verifie`).
- **Recréer** = `EndFixedPriceItem` (NotAvailable) puis `RelistFixedPriceItem` avec l'**identifiant seul**
  (`xmlRelance`) : eBay recopie fiche, photos, prix, livraison gérée par eBay, SKU. Le N° de rangement ne change jamais.
  §2.8 : aucun champ de livraison n'est envoyé ; une annonce en livraison gratuite est refusée.
  Marqué « en cours » au journal (`ebay_tokens_automatismes`) AVANT la fin (note ratée ⇒ rien) ; « en cours » ou
  « incertain » de moins de 24 h ⇒ refusé. Fin faite mais remise en vente refusée ⇒ « terminée » DIT (elle est dans
  Inactives, « Remettre en vente »).
- **Prix** : relu chez eBay (le prix VU au centime, sinon « refais l'aperçu ») ; `ligneGroupe` applique la garde
  (`src/gardePrix.js`, mode main) : **sous le plancher (prix mini, sinon achat + 10 %, majoration eBay comprise) ⇒
  refusé même confirmé** ; une chute (> seuil) ou un ×10 ⇒ « à confirmer » (dit dans la confirmation, `confirmeC` au
  centime exigé par la route) ; planchers pas relus ⇒ aucun prix changé. Le prix part par `handleRevise` (le chemin de
  son clic : prix vu relu, garde, règle d'offre). Pour que le plancher existe sans automatisme allumé, la page demande
  sa publication en s'ouvrant (`publierPlanchersEbay({ force })`).
- **Le reste** (quantité = disponible + vendues, `DispatchTimeMax`, description) en UNE `ReviseFixedPriceItem`. La
  description n'est jamais remplacée : texte échappé, ajouté À LA FIN, une fois (déjà présent ⇒ rien) ; description pas
  rendue par eBay ⇒ refusé (elle serait effacée). Une ligne avec un refus n'envoie rien (jamais à moitié modifiée).

## 3. Preuves

- `node scripts/audit-ebay-dormantes-groupe.cjs` : **46 ✅** — vraie route `api/ebay.js`, vraies lectures/écritures
  (`api/_lib/ebay.js`), faux eBay Trading, fausse base comparer-et-échanger. Sur `origin/main` (copie `git archive`,
  lancé depuis elle) : **rouge** (le module n'existe pas). Mutations toutes rouges : `confirme` (7), `plancher` (4),
  `bloque` (1), `dormant` (2), `description` (2), `identite` (7).
- `audit-ebay-route.cjs` [INA] : le Relist n'est admis dans `recreer` que si `confirme`, `jugerRelance`, « en cours »
  puis End puis Relist(`xmlRelance(id)`) y sont dans cet ordre — 550 verts.
- Verts aussi : `audit-ebay-automatismes` (64), `audit-ebay-relance` (35), `audit-garde-prix`, `audit-traduction`,
  `audit-quoi-de-neuf`, `audit-vendeur-generaliste`, `audit-fonctions-api`, `audit-tdz`, `audit-variables`,
  `audit-boutons`, `audit-icones`, `audit-style-vintex`.
- Banc `scripts/bancs/ebay-dormantes-groupe.cjs` (BANC_PORT 4891) : 390 tactile et 1512, sombre et clair ; captures
  regardées (voir §5).

## 4. Non mesuré — rien n'a été envoyé à eBay

- La forme de `GetMyeBaySelling` (QuantitySold dans ActiveList ; sinon « ventes pas lues », jamais « dort »), de
  `GetItem` (`DispatchTimeMax`, `Description`, `Quantity`) et le délai entre `EndFixedPriceItem` et un
  `RelistFixedPriceItem` accepté viennent de la documentation Trading 1149.
- Que `DispatchTimeMax` se change sur une annonce en livraison gérée par eBay ; sinon eBay refuse et la ligne le dit.
- Les frais d'insertion d'une recréation : eBay ne les dit pas à l'avance pour une annonce en ligne (pas de
  `VerifyRelist` possible avant la fin) ; la confirmation prévient.

## 5. Captures regardées

`/tmp/banc-ebay-dormantes-groupe/` (non versionnées) : liste sombre 390 et 1512, confirmation, résultat par ligne,
formulaire, aperçu avant/après.

## 6. Julien

Rien à installer. Paramètres → Automatismes eBay → Outils.
