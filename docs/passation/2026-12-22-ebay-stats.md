# 22 déc. 2026 — eBay › Statistiques (lot ebay-stats, branche `claude/ebay-stats-22dec`)

Julien : « des statistiques de ouf sur eBay … regarde tout ce que les concurrents font », puis « pareil, mais en mieux ».
Étude (sources, dates, ce qui rend chaque chiffre MEILLEUR chez VRM, liens de la doc eBay) : `docs/etudes/stats-ebay.md`.

## Ce qui est livré
- **Écran** `src/ebay/stats/StatsEbay.jsx` (+ `stats-ebay.css`), rubrique `stats` de l'onglet eBay (`src/ebay/espace.js`,
  rendu `sec==='stats'` dans App.jsx). Neuf vues : Ensemble · Trafic · Ventes · Argent · Stock · Acheteurs · Service ·
  Offres · Vinted et eBay. Filtres : période (7/30/90 j, 12 mois), compte, site eBay, catégorie (si eBay la rend dans la
  liste des annonces) ; export CSV (« ; », vide = pas su).
- **Règles pures** `src/ebay/stats/regles.js` : consomment `ventesDeclarables` (vendu = `ca`, reçu = `eur`, frais), la pub
  par commande (`ebay_versements.commandes[].autresFrais`), le prix d'achat relié par N° (`achatPubEbay`), les règles de
  `src/statsVentes.js` (stock qui dort, rotation, taux de vente, délais, marges) — aucun calcul refait ailleurs.
  **Bénéfice vrai** = reçu − pub de CETTE commande − achat ; remboursée, achat ou pub inconnus ⇒ hors bénéfice, « sur k / n ».
- **Route** `stats` (`api/_lib/ebay-stats.js`, dans `api/ebay.js`, pas de 13e fonction) : Analytics `traffic_report`
  (jour courant, jour précédent, par annonce) + Trading `GetBestOffers` (2 pages), rangé 3 h dans `ebay_stats{suffixe}`,
  relecture forcée pas avant 10 min ; une partie ratée ne remplace pas la partie rangée. Les autres vues lisent les routes
  existantes (`pubrapport`, `retours`, `sante`, `evaluationsrecues`, `litiges`).
- `api/ebay.js` `extraireItem` : `categorie`/`categorieNom` quand GetMyeBaySelling rend `PrimaryCategory` (sinon '' et le
  filtre se tait).
- **Porte de plan** : celle du serveur (`claude/gratuits-legers-22dec`, `decisionEbayPlan`) — `stats` n'est pas dans
  `ACTIONS_EBAY_EXTENSION`, donc fermée à 10 €, ouverte à 20 € ; l'écran lit le 402 `offre`/`offre-plateforme` et dit
  « Statistiques complètes à partir de 20 € » (l'Ensemble, calculé sur les commandes déjà rangées, reste).

## Preuves
- `node scripts/audit-ebay-stats.cjs --mutation` : 49 vérifications sur un jeu INVENTÉ recalculé à la main, 12 mutations rouges.
- Banc `scripts/bancs/ebay-stats.cjs` (390/1512, clair/sombre, porte de plan 402, panne 502) : **62 verts, 0 rouge** (22 déc.), captures regardées. Il ouvre l’onglet eBay puis « Statistiques » dans la feuille du « ⋯ » (pas de lien direct `?section=stats` : la section vit dans l’espace eBay).

## Pas fait / à savoir
- La doc developer.ebay.com a répondu 403 au client de la session : les noms de métriques sont ceux déjà en production
  (`ebay-analyse.js`, `ebay-tableau.js`) ; à recomparer aux pages citées dans l'étude §4.
- Sur `main`, tant que `claude/gratuits-legers-22dec` n'est pas fusionnée, la route `stats` n'a pas de porte de plan.
