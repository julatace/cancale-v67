# 9 déc. 2026 — eBay pas à pas : assistant, aperçu acheteur, bulles d'aide, mode simple

Demande : rendre eBay très simple pour Julien, « un vrai accompagnement avec des animations, des pop-ups, comme les autres
applications mais mieux ». Branche `claude/ebay-accompagnement`, partie de `claude/design-v4` (PR #1877) avec l'espace eBay
(`claude/espace-ebay`, PR #1888) fusionné dedans. Non touchés : l'écran de CONNEXION eBay et l'accueil après connexion
(autre agent, `claude/ebay-connexion-belle`).

## Ce qui est livré

| pièce | fichier | règle |
|---|---|---|
| règles pures | `src/ebay/accompagnement.js` | mode, bulles, étapes, item, aperçu, issue d'une publication |
| composants | `src/ebay/Accompagnement.jsx` | `BullesAide`, `ApercuAcheteur`, `AssistantPremierArticle` |
| espace eBay | `src/ecrans/EspaceEbay.jsx`, `src/ebay/EspaceEbay.jsx` | rangée « Publier un article », groupe « Affichage » (mode + « Revoir l'aide ») |
| formulaire existant | `src/ecrans/Ebay.jsx` | bouton « Aperçu acheteur » avant Vérifier/Publier |
| styles | `src/ebay/espace-ebay.css` (section accompagnement, étendue, pas de fichier neuf) | |
| textes | `src/i18n/langues/*/ebayAccompagnement.js` (5 langues), `src/nouveautes.js` | |
| preuves | `scripts/audit-ebay-accompagnement.cjs` (45 contrôles, `--mutations` 15/15), `scripts/bancs/ebay-accompagnement.cjs` | |

1. **Assistant « premier article »** (sous-écran `espace:publier`, pas une rubrique : l'audit de l'espace exige que chaque
   rubrique soit rendue) : photos → titre → état et détails → prix → livraison → aperçu. Chaque étape a son astuce en bulle.
   Les photos partent chez eBay une à une (`action: 'photo'`, URL `i.ebayimg.com` seulement). La catégorie est PROPOSÉE par
   eBay (`pubinfo`) ; aucune n'est choisie d'office, c'est SON toucher. Les états et détails requis viennent de la catégorie
   choisie. « Publier sur eBay » ⇒ `pubverify` (vérification à blanc) ⇒ feuille avec les frais ⇒ « Oui, publier » ⇒ UN
   `publish` (`confirme: true`, `uuid` de 32 hex, eBay refuse le doublon par 488). Une réponse douteuse (504, coupure,
   `ok` sans `itemId`) dit « peut-être publiée, vérifie dans Mes annonces » — jamais « publiée ».
2. **Aperçu « comme l'acheteur »** : construit par `apercuDe(item)` depuis l'item QUI SERA ENVOYÉ (le même objet), sans logo
   ni marque eBay. Galerie à défilement, titre, prix, état, caractéristiques, livraison (gérée par eBay, payée par
   l'acheteur — §2.8), retours (ses réglages, sinon 14 j à la charge de l'acheteur), description.
3. **Bulles d'aide la première fois** : 1 à 3 par écran (`AIDES`), une à la fois, projecteur sur la cible, un toucher
   n'importe où passe, Échap ferme. Notées vues dans la clé SYNCHRONISÉE `vrm_ebay_accompagnement` (`SYNC_KEYS`) et
   montrées seulement APRÈS `onCloudReady` (un autre appareil qui les a fermées ne les rouvre pas). « Revoir l'aide »
   dans le groupe « Affichage ». Mouvement réduit : fondu seul (`eba-fondu`).
4. **Mode simple / expert** : simple par défaut = Commandes, Offres, Messages, Argent + « Publier un article » ; le
   tableau du jour cache trafic et santé. Expert = tout (annonces, acheteurs, automatismes, promo, trafic, santé,
   retours). Retenu dans la même clé synchronisée.

## Pièges rencontrés
- `audit-traduction` F1 prend une propriété `titre:'pencil'` pour un texte : la table d'icônes est une `Map`.
- La v4 met ses règles dans `@layer vrm-v3` avec `!important` : les marges de `.n-v3-liste` / `.n-v4-plein` dans
  l'assistant se retouchent DANS ce calque.
- Le banc `espace-ebay.cjs` pose désormais `vrm_ebay_accompagnement` en expert, toutes bulles vues (sinon le voile
  intercepte ses touchers et le mode simple cache des rubriques).

## Preuves
- `node scripts/audit-ebay-accompagnement.cjs` : vert ; rouge sur `origin/main` (règles absentes) ; `--mutations` 15/15.
- Banc `scripts/bancs/ebay-accompagnement.cjs` : 390 tactile et 1512, clair et sombre, plus mouvement réduit ; captures
  `scripts/bancs/captures/ebay-accompagnement-*.png` (hors dépôt), regardées.

## Geste de Julien
Aucun. Ouvrir eBay : les bulles apparaissent une fois ; « Publier un article » lance l'assistant.
