# 11 déc. 2026 — eBay après la vente (lot `ebay-apres-vente`, branche `claude/ebay-apres-vente-11dec`)

Julien (11 déc.) : « on met absolument tout » — cinq sujets eBay acceptés (5, 8, 9, 10, 11). Méthode : MESURER ce qui
existe, ne pas refaire ce qui marche, construire seulement le manque. Interdits rappelés (§3, refus du 11 oct.) : alerte
« argent bloqué », rappel des évaluations, rappel des messages sans réponse, segments d'acheteurs, IA/clé, achat d'étiquette.

## État des lieux (mesuré dans le code avant de coder)

| sujet | ce qui existait | ce qui manquait |
|---|---|---|
| **5 · annonces qui dorment** | `src/ebay/DormantesGroupeEbay.jsx` + `dormantesGroupe.js` (Paramètres → Automatismes eBay → Outils) : sans vente depuis 14/30/60/90 j, observateurs (`WatchCount`), vues (`trafic` → Analytics `traffic_report`, 30 j), « Recréer » confirmé ; automatismes éteints par défaut (baisse par règle, offre aux observateurs, remise des invendus — `api/_lib/ebay-automatismes.js`, plancher prix mini / achat + 10 %). eBay DONNE vues et observateurs par annonce. | le critère « sans vue ni observateur depuis 30 jours » |
| **8 · bordereau eBay** | l'étiquette prépayée d'eBay arrive par e-mail (`email_bordebay_{commande}`, `api/email-inbound.js`, `api/_lib/ebay-livraison.js`) et s'imprime avec les autres (« Imprimer N », `imprimerEtiquetteEbay`, banc `ebay-seul-parcours`) ; sans e-mail : « Étiquette sur eBay ↗ » (Colis, fiche de la vente, `ebay.fr/sh/ord/details?orderid=`). La 5.538 « Récupérer le bordereau » a été RETIRÉE le 10 déc. : aucune API eBay ne rend le PDF d'une étiquette de la livraison gérée par eBay. | rien à construire : l'API ne rend pas l'étiquette ; le chemin réel (e-mail + lien direct) existe. L'impression elle-même appartient au lot `imprimer-retiree-11dec` (pas touchée ici). |
| **9 · retours et litiges** | lecture des retours (`api/_lib/ebay-apres-vente.js`, `retoursEbay`, `sellerResponseDue.respondByDate`), des litiges (`api/_lib/ebay-tableau.js` : paiement, réclamations, cas ; `repondreAvant`), écran Litiges filtré eBay, contrôle du retour puis retour au stock SUR SON CLIC (`ControleRetourEbay.jsx`, `retourStock.js`, par SKU), vente remboursée/annulée hors totaux (`src/ventesAnnulees.js`). | rien sur Ma journée : les retours n'étaient lus que sur Colis / Litiges |
| **10 · argent par vente** | Chiffres eBay → « Reçu par commande » (`recuParCommande`, `montantRecuEbay` = `totalDueSeller − totalMarketplaceFee`, date du versement, écartées dites) | le prix, le bénéfice ; et un défaut : le repli « par commande » écrivait `monnaie(c.frais ?? 0)` (0,00 € quand le frais n'était pas lu), les totaux de frais comptaient un frais inconnu pour 0 |
| **11 · vendue ailleurs, encore sur eBay** | retrait auto à l'ouverture (`passageRetraitEbayAuto`), route `retirer` (gardes SKU, réglage, numérotation, `StartTime` < vente), pause si « en rupture » lue (`api/_lib/ebay-pause.js`), retrait serveur sur e-mail, guide « Retirée partout » | (a) un contrôle qui RELIT eBay : le journal « en pause par VRM » était cru sur parole — une pause défaite chez eBay (quantité remise) laissait l'annonce achetable et la route répondait « déjà fait » sans relire ; (b) une liste visible avec le geste |

## Ce qui change

- **5** — Dormantes : un choix « Sans vente » / « Sans vue ni observateur » (`data-dorm-critere`). Une annonce n'y est que si les
  vues ET les observateurs sont LUS à 0, en ligne depuis 30 j au moins (`sansVueNiObservateur`, `sansVueDe`) ; un des deux pas
  lu ⇒ compté à part (« pas su », pied du groupe) ; rapport de vues absent ⇒ « Vues pas lues · — ». Gestes : ceux qui existent
  (Recréer, automatismes éteints par défaut) ; aucune relance récurrente, aucun prix conseillé.
- **9** — « Ce matin » (Ma journée) a deux lignes de plus, EN FIN de l'ordre de Julien, qui n'existent que s'il y a quelque
  chose (§2.10) : « À répondre sur eBay » (retours en demande ou avec une date due écrite par eBay, litiges « à toi » ;
  sous-titre « Avant le … » = la date LUE, sinon « Délai non lu ») et « Vendues ailleurs, encore sur eBay ». Chacune ouvre sa
  feuille (`src/ebay/ApresVenteFeuilles.jsx`) ; une ligne de la première ouvre LA page de ce retour / cette commande chez eBay
  (VRM ne répond à rien à sa place). Le retour au stock reste SON clic après contrôle (existant, inchangé).
- **10** — Chiffres eBay → Reçu par commande : « Prix · Frais · Bénéfice · versée le » par vente (`argentVenteEbay`). Le
  bénéfice est celui que publie l'écran Ventes (`vrm_sources_ventes`, règle `ventesAutresBenefice`) — jamais recalculé ;
  prix d'achat inconnu ⇒ « Bénéfice — · prix d'achat inconnu » ; frais pas lus ⇒ « Frais — » (plus jamais 0,00 €), et un
  total de frais avec un frais inconnu devient « — ».
- **11** — `encoreSurEbay` : la liste prouvée `vrm_retirer_partout` (identité seulement) × la DERNIÈRE lecture `ebay_listings`
  de chaque compte (`qty` = QuantityAvailable) × le journal. Quantité ≥ 1 ⇒ écart, même si le journal dit « en pause » (sauf
  un retrait de VRM PLUS RÉCENT que la lecture). Lecture > 24 h, incomplète, compte pas lu, quantité pas dite ⇒ « À vérifier »
  avec la raison, jamais « ok » ni un geste. « Pas sûr » ⇒ un lien seulement. Le geste : SON toucher ⇒ confirmation ⇒ route
  `retirer` `pause: true` (la règle du 9 déc. : quantité 0 si « en rupture » vérifiée, sinon fin).
- **Route** (`api/ebay.js` `handleRetirer`) : journal « en pause » ⇒ la quantité est RELUE (GetItem) ; ≥ 1 disponible ⇒ le
  retrait repart (mêmes gardes) ; 0 ⇒ « déjà fait » (`verifie: true`) ; pas relue ⇒ « déjà fait » dit non vérifié
  (`verifie: false`), aucun geste. Exécutée par `audit-ebay-route.cjs` `[RA-pause-defaite]` (rouge sur `main`).

## Ce que l'API eBay ne permet pas

- Le PDF de l'étiquette de la livraison gérée par eBay : aucune API ne le rend (mesuré le 10 déc.) — e-mail ou lien direct.
- Répondre à un retour / litige par VRM : pas fait exprès (son geste chez eBay, par le lien).

## Pas fait (dit)

- **Le contrôle 11 par le cron existant** (`api/ship-reminders.js`, 5:00) : pas branché. Il faudrait que le serveur relise
  `vrm_retirer_partout` + `ebay_listings` et pousse une notification dédupliquée ; la règle est pure et prête
  (`src/ebay/apresVente.js` `encoreSurEbay`) mais une copie serveur refabriquée par script (§5) reste à faire. Le contrôle
  tourne à l'ouverture de Ma journée (10 min de cache).
- `api/_lib/retrait-guide.js` (guide « Retirée partout ») croit encore le journal pour cocher « eBay fait » : feuille d'un
  autre lot (`imprimer-retiree-11dec`), pas touchée. La ligne « Vendues ailleurs, encore sur eBay » la contredit si eBay montre
  l'annonce achetable.

## Non vérifiable sans un vrai compte eBay

La forme exacte des retours sans `sellerResponseDue` (états intermédiaires), la quantité d'une annonce à variations, le
comportement d'eBay sur une pause défaite à la main. Les bancs servent la forme documentée (Post-Order, Trading GetItem).

## Preuves

- `node scripts/audit-ebay-apres-vente-11dec.cjs --prouve` : règles exécutées ; 12 mutations rouges (0,00 € au lieu de « — »,
  retour déduit sans preuve, date calculée, rapprochement par titre sur 50 annonces identiques, journal cru sans eBay, lecture
  ancienne / incomplète, « pas sûr » devenu écart, vues pas lues = 0, `?? 0` remis à l'écran, étiquette inventée, retrait sans
  confirmation). Rouge sur `origin/main` (module absent).
- `node scripts/audit-ebay-route.cjs` : `[RA-pause-defaite]` 6 contrôles, 5 rouges sur `main`.
- Captures : `scratchpad/captures-11dec/ebay-apres-vente/` (hors dépôt).
