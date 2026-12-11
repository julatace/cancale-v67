# 11 déc. — « Article », jamais « paire » (lot article-pas-paire)

Julien, mot pour mot : « Et dit article pas paires. » VRM s'ouvre à des vendeurs qui ne vendent pas
que des chaussures (§2.11 : l'objet central est l'ARTICLE). Partout où VRM parle au vendeur, il dit
« article(s) », Sneakers compris.

## Ce qui a changé (l'app et le serveur)

Le lot vocabulaire-article (11-26 nov.) avait déjà écrit chaque texte en deux formes : « paire » pour un
vendeur Sneakers, « article » sinon. Ce lot ne réécrit donc pas 300 phrases : il rend la forme
« article » pour TOUS, à la source :

- `src/profilVendeur.js` : `motsArticle()` rend toujours les formes « article » (la table garde les formes
  Sneakers, recopiées telles quelles dans l'extension) ; `phraseVendeur` toujours la phrase « article ».
  `vendCourant()` ne change pas : il choisit encore les FONCTIONS de Sneakers (cote, pointure…), plus le mot.
  Le serveur (`api/_lib/mots-vendeur.js` : notifications, e-mails, Ma semaine, erreurs eBay) suit seul.
- `src/i18n/index.js` : t() rend la variante `.art` d'une clé quand elle existe, quel que soit le vendeur ;
  une clé par profil `x.sneakers` rend sa sœur `x.autre`.
- `src/nouveautes.js` : `pourSonMot` rend `titreArt` / `phraseArt` pour tous ; une nouveauté Sneakers
  (« Ranger le stock, un article à la fois ») réécrite.
- `src/aideFiches.js` `pourVendeur` : les groupes « article » pour tous ; fiche Sneakers réécrite.
- Textes en dur réécrits : Bienvenue (cartes), ConfigurationDepart et Réglages (« Je vends » : plus « VRM
  dira « paire » »), recherche eBay, Stock hors ligne, accompagnement (« Des articles dorment »), aide
  « Même photo qu'un article Vinted », Organisation, alerte technique « Fiche d'un article », repli Vestiaire.
- Traductions : 72 valeurs en/es/it/de (doublons, erreurs et guide eBay, TVA sur marge, photos, numéro
  à poser) disaient « pair / par / paio / Paar » alors que le français disait déjà « article ».
  La clé `reglages.numeros.desc.paires` (plus lue) retirée des cinq langues.

## Gardé (et pourquoi)

- Les formes Sneakers des clés à deux formes (`cle` à côté de `cle.art`, 282 textes) et la table `MOTS.sneakers` :
  jamais rendues (L1 et M de l'audit), retirées par un lot de nettoyage plus tard si Julien le veut — les
  retirer maintenant toucherait 300 lignes que d'autres branches modifient.
- `ConfigurationDepart.jsx` `'paire'` : valeur de CODE (`data-configuration-mot`, lue par deux bancs), jamais affichée.
- Mots-clés cherchés dans le message d'un ACHETEUR (« vraie paire », réponses rapides) ; mots vides de la
  recherche ; confirmations d'`annulerCommandes.js` ; justification de `tempsGagne.js` ; diagnostic JSON
  du cron eBay : jamais affichés (liste PERMIS d'audit-vocabulaire-article).
- « Créé par vrm.center » dans les textes espagnols : la mention française imprimée telle quelle.

## L'extension (PAS dans ce lot : version livrée par le lot de la 5.599.0)

Changer le mot sans monter de version aurait créé deux contenus sous un numéro. À faire dans la 5.599 :

Indispensable (4 lignes, le mot de toutes les pages) :
- `vinted-sync-extension/vrm-mots.js:30` → `globalThis.VRM_MOTS = { mots: () => MOTS_ARTICLE.autre, vend: () => vend, MOTS_ARTICLE };`
- `vinted-sync-extension/vrm-ui.js:2603` → `const m = MOTS[cle + '_art'] || MOTS[cle];`
- `vinted-sync-extension/vrm-depot.js:98` → `const m = MOTS[cle + '_art'] || MOTS[cle];` (le `hors` devient inutile)
- `vinted-sync-extension/background.js:6575` → `function motsExt() { return MOTS_ARTICLE.autre; }`

Replis (affichés seulement si vrm-mots.js manquait) :
- `lbc.js:415` `'de la paire'` → `'de l’article'` · `lbc.js:555`, `lbc.js:1328`, `vc-depot.js:607`,
  `vinted-capture.js:383`, `:387`, `:402` `'cette paire'` → `'cet article'`
- `vinted-infos.js:321` `'Aucune paire'` → `'Aucun article'` · `vinted-infos.js:322` `'paires'` → `'articles'`,
  `'paire'` → `'article'`
- `vrm-badge.js:2379` `{ nom: 'paire', noms: 'paires' }` → `{ nom: 'article', noms: 'articles' }` ·
  `vrm-badge.js:7835` `'une paire'` → `'un article'`

Contrôlé : toutes les entrées des tables `MOTS` de vrm-ui.js et vrm-depot.js qui disent « paire / pair / par /
paio / Paar » ont leur sœur `_art` sans le mot, dans les cinq langues. audit-vocabulaire-article (X1-X10)
devra suivre (« article » aussi pour Sneakers).

## Preuves

`node scripts/audit-article-pas-paire.cjs` (t() exécuté sur toutes les clés des cinq langues, Sneakers et sans
source ; vocabulaire ; aide ; Quoi de neuf ; serveur ; textes en dur) et `--prouve` (4 mutations ⇒ rouge).
