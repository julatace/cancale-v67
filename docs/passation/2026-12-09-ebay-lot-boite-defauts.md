# 9 déc. 2026 — eBay : vendre un lot, boîte et accessoires, défauts

Branche `claude/ebay-lot-boite-defauts`. Trois fonctions sur l'écran eBay → Publier.

## 1. Vendre un lot

- « Vendre un lot » (au-dessus de la recherche, dès deux articles) ouvre une liste : **SES touchers** choisissent
  les articles (2 à 12). Le choix se fait par la ligne (son N°), jamais par ressemblance : deux articles au même
  titre restent deux choix distincts (banc LB1 : 401 et 403 choisis, pas la 402 au même titre).
- « Préparer le lot (n) » : titre « Lot de n articles » (modifiable), photos de CHAQUE article en alternance
  (`photosDuLot`, 24 au plus), quantité 1.
- **Identité du lot = son SKU** `VRM-LOT-401-403-B7` (`skuLot`, `src/ebay/skuLot.js`, réexporté par `src/ebay/lotDetails.js` ; à part pour que le paquet du démarrage ne porte que la lecture du SKU — budget-vitesse dépassé de 1 Ko sinon) : eBay garde la liste,
  aucune ligne neuve en base. N° normalisés par `cleNum`, doublon ⇒ refus, 50 caractères au plus, 2 à 12 N°.
  `numerosDeSkuLot` est strict (un SKU qui n'est pas exactement de cette forme n'est pas un lot).
- **Prix = sa saisie.** Sous le prix : « Plancher : 55,00 € » = somme des prix mini connus, couverture dite
  (« 2 sur 3 connus » sinon) ; sous le plancher ⇒ dit, jamais bloqué ni corrigé.
- **Rien ne part sans SA confirmation** : « Publier ce lot de 2 articles ? » nomme chaque N° ; « Annuler » ⇒
  aucun appel `publish` (audit S, banc LB5).
- Côté serveur (`api/ebay.js`, mêmes routes, aucune fonction ajoutée) : `avecSku` refuse un lot avec un N° seul,
  un SKU de lot invalide, une quantité ≠ 1 ; `dejaChezEbay` compare chaque N° du lot à chaque annonce (un N° déjà
  en vente seul ou dans un autre lot ⇒ « déjà chez eBay »). `gardePublier` vérifie chaque N° (vendu, en cours,
  pas su, déjà sur eBay).
- **À la vente** : `numerosLigneEbay` (App.jsx) déplie le SKU de lot en N° ; il remplace `numLigneEbay` dans
  `numerosVendusEbay`, la pose « déjà vendue » et `aRetirerVinted`. Chaque N° du lot est donc vendu par les
  chemins existants (avec `numeroExterne` / coupure du 11 oct. comme pour un N° seul).

## 2. Boîte et accessoires

- Par article : cases « Boîte d'origine », « Étiquettes », « Accessoires », « Facture » rangées par N° dans
  `vrm_ebay_details` (synchronisée, `SYNC_KEYS`). Seul un `true` est gardé : **pas coché = rien dit**.
- Description : « Fourni avec : … » sur la ligne de l'article (lot) ou en une phrase (article seul).
- Caractéristique eBay : `aspectsAccessoires` cherche dans les caractéristiques DE LA CATÉGORIE un nom qui
  correspond (motifs fr/en/de/es/it) ET une valeur « oui » dans la liste d'eBay ; sinon rien. Dans un lot, la
  caractéristique n'est posée que si TOUS les articles l'ont cochée ; une valeur saisie par lui n'est jamais
  écrasée. ⚠️ Les noms de caractéristiques sont reconnus par motif, **pas mesurés sur son compte** : une catégorie
  qui l'appelle autrement ne reçoit rien (la description le dit quand même).

## 3. Défauts

- Par article : jusqu'à 10 défauts, texte libre (140 car.) + une photo choisie PARMI SES photos de l'article.
  Aucun défaut proposé, aucun texte suggéré : la liste est vide tant qu'il n'écrit rien.
- Description : bloc encadré « Défauts » **en tête**, chaque défaut avec son N° (lot) et « (photo n) » + la
  photo quand elle est dans l'annonce.
- `ConditionDescription` = « Défauts : … » (1 000 car.), seulement si l'état n'est pas « Neuf » (1000) ; nettoyé
  côté serveur (`conditionDescriptionPropre`).

## Preuves

- `scripts/audit-ebay-lot-boite-defauts.cjs` : 56 verts ; rouge sur `origin/main` (module absent) ; `--prouve` :
  9 mutations (doublon, inconnu, oui, tete, invente, cond, deja, vendu, confirmation), toutes rouges.
  Il exécute la vraie route `api/ebay.js` (fausse base avec projection `select=`, faux eBay Trading).
- Audits adaptés (ils extraient des fonctions d'App.jsx) : `audit-ebay-deja-vendue`, `audit-revue-argent`,
  `audit-numerotation-lecteurs` (`numerosLigneEbay` ajouté, lot neutralisé : les lots sont jugés par l'audit neuf).
- Banc `scripts/bancs/ebay-lot-boite-defauts.cjs` : 390 tactile et 1512, clair et sombre (LB1–LB6).

## Gestes de Julien

Aucun.
