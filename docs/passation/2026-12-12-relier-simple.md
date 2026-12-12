# 12 déc. 2026 — « Relier » : une seule feuille, un toucher (lot relier-simple)

Julien : « Pour relier les articles c'est assez compliqué. » Branche `claude/relier-simple-12dec`.
**Design visible : PAS fusionné, en attente de son accord** (captures avant / après plus bas).

## 1. Inventaire — où on relie, avant ce lot (origin/main 073bcac172)

| geste | entrée | feuille ouverte | touchers pour relier | ce qu'il faut comprendre |
|---|---|---|---|---|
| vente → achat | Ventes : à l'ordinateur la cellule « Relier » de la colonne Achat ; au téléphone la vente ▸ « ⋯ » ▸ « Relier un achat » | depuis le 2 déc. `RelierGlisser` (« Relier achats et ventes » : deux colonnes, la vente choisie à droite, toucher l'achat à gauche, puis « Oui ») ; la série et l'ancienne cellule : `LierAchatGrille` (grille façon Bleam, « Glisser », « Plus de choix ») | ordinateur **3** (cellule · l'achat · « Oui ») ; téléphone **5** (vente · ⋯ · « Relier un achat » · l'achat · « Oui ») | qu'il faut choisir PUIS confirmer ; deux boutons d'en-tête vers deux autres outils |
| annonce → achat | Annonces « Relier » (pastille), fiche « Relier un achat », « Changer l'achat » d'une vente, « Autre… » d'une proposition, « autre achat » du prix | `RelierAchatCorps` (une AUTRE feuille : filtres, sections, déjà reliés, lots, longues phrases) | **2** (entrée · « Relier ») | une feuille différente de celle de Ventes pour le même geste |
| achat → vente / annonce | Achats « ⋯ » ▸ « Relier à une vente / annonce » | `LierArticleGrille` (grille / liste, « Glisser ») | **4** au téléphone (⋯ · entrée · « Relier » · « Oui ») | une troisième feuille |
| tout relier en masse | « Glisser » de chaque en-tête, Achats « Relier », Comptabilité | `RelierGlisser` (deux colonnes) | 3 par lien | un quatrième outil ; reste l'outil de masse (et la vente d'un autre site, dont le lien vit dans `vrm_articles_sites`) |
| en série | Ventes ⋯ « Relier en série », Achats « N arrivés sans vente » | la grille, « 1 sur N » | 3 par vente | — |
| file « Sans achat relié » / Compléter | Annonces filtre, Ma journée | proposition + « Relier » | 1–2 | — |
| annonce d'un autre site → article (N°) | Annonces Leboncoin / eBay / Vestiaire, `PropositionLiaison` | sur la rangée | **1** (« Relier ») | inchangé : identité / proposition, déjà simple |
| republiée garde son N° | automatique (`src/repriseNumero.js`, par identité) | — | 0 | inchangé |
| jumelles par photo | automatique (`jumellesParPhoto`, fichier exact) | — | 0 | inchangé |
| prix du reçu | automatique (`src/prixAchatRecu.js`, achat relié par identité) | — | 0 | inchangé |
| référence VRM / lien Leboncoin, SKU eBay | identité posée sur l'annonce | — | 0 | inchangé |

Captures avant : `scratchpad/captures-12dec/relier/avant/` (sombre, 390 et 1512, base de démonstration inventée).

## 2. Ce qui change

**UNE feuille, `src/relier/FeuilleRelier.jsx`**, pour toutes les entrées article → achat ET achat → article :
1. l'objet qu'on relie en haut (photo, titre, N°, prix) ;
2. **Relié** — ce qui est déjà relié par identité (`buyFromId` ; depuis un achat : `detenteursAchat`), montré, « Délier » à côté
   (un geste annulable `gesteVrm`, sans question) ;
3. **Suggestions** — la règle pondérée d'avant, inchangée (`propositionsArticle` / `pistesArticle` / `propositionsPourAchat`,
   rangées par `rangerPropositions`) : photo, titre, site · date, prix, sa raison ; la meilleure porte le seul bouton plein ;
   « × » = « Pas celui-ci » (le registre `vrm_liaison_refus`, comme avant) ; égalité ⇒ aucune meilleure, « À égalité : regarde la photo. » ;
4. **Tous mes achats / articles** — une recherche (titre, N°, n° de commande) et la liste, « Relier » sur chaque rangée ;
5. « Filtres et lots » en bas : la feuille complète d'avant (`RelierAchatCorps` : déjà reliés ailleurs, pas encore arrivés, filtres).

**Un toucher relie, plus d'étape « Oui »** (§2.10 : pas de confirmation sans risque) : `relierAchat` / `relierDepuisArticle`,
l'écriture d'avant, avec sa pilule « Annuler » (5 s, bénéfice, reçu). Les cas à risque gardent LEUR question, posée par
l'écriture : un achat déjà relié ailleurs (« le détacher ? »), un lot (le prix de CET article, jamais divisé).
Au téléphone, la fiche d'une vente sans achat porte « Relier un achat » en tête de ses faits (`data-vn-v4-achat`, src/natif/ecrans/Ventes.jsx) :
plus besoin d'ouvrir « ⋯ » (la rangée de « ⋯ » reste, c'est le même geste).
Retirés des en-têtes : « Glisser » et « Plus de choix » (la grille Bleam n'est plus montée ; « Relier achats et ventes »
reste joignable depuis la feuille complète et Comptabilité).

**Identité inchangée (§5)** : le module `src/relier/feuilleRelier.js` ne fait que RANGER ; seul le toucher « Relier » d'une
rangée appelle `onRelier` avec CETTE rangée (sa clé = n° de transaction / clé d'article). Rien n'est relié par ressemblance.

## 3. Touchers, avant → après

| flux | avant | après |
|---|---|---|
| vente → achat, ordinateur (cellule de la colonne Achat) | 3 | **2** |
| vente → achat, téléphone (depuis la liste) | 5 | **3** (vente · « Relier un achat », désormais en tête de la fiche · « Relier ») |
| annonce / fiche → achat | 2 (autre feuille) | **2** (la même feuille) |
| achat → article, téléphone (Achats ▸ « N achats arrivés sans vente », en série) | 3 (ouvrir · « Relier » · « Oui ») | **2** |
| achat → article, ordinateur (⋯ de la rangée ▸ « Relier à une vente / annonce ») | 4 | **3** (dont 2 pour ouvrir le menu) |
| en série, par vente | 2 (« Relier » · « Oui ») | **1** |
| annuler un lien | « Annuler » (5 s) | « Annuler » (5 s) ou « Délier » dans « Relié » |

## 4. Preuves

- `node scripts/audit-relier-simple.cjs` (21 ✅) et `--mutation` (7 mutations tuées) : certains jamais re-proposés, 50 achats
  identiques ⇒ aucune meilleure, écartés, recherche (titre, N°, transaction), le module n'écrit rien, `onRelier` seulement par
  le toucher de la rangée, « Délier » annulable.
- `scripts/bancs/relier-simple.cjs` (390 et 1512, sombre ; `THEMES=clair,sombre`) : la feuille s'ouvre, ouvrir ne relie rien,
  2 touchers relient et le lien est enregistré, « Annuler » le défait, égalité, recherche, la même feuille depuis un achat.
  Mesuré le 12 déc. : **44 verts, 0 rouge** (390 + 1512, sombre). Rouge sur origin/main (`BANC_DIST=` le build de 073bcac172 :
  8 rouges — ni feuille unique, ni suggestion, ni feuille depuis un achat). Mutation sur le build (`await onRelier(el)` retiré du
  morceau `FeuilleRelier`) : 3 rouges (T : rien relié, rien enregistré, « Annuler » absent).
  Achats : au téléphone l'entrée est « N achats arrivés sans vente » (série, « Passer » si l'achat n'a aucun article vendu
  après lui) ; à l'ordinateur, onglet « Terminées » ▸ ⋯ ▸ « Relier à une vente / annonce ».
  Vu sur origin/main au téléphone (captures `avant/2b-…`) : après « ⋯ » ▸ « Relier un achat », la feuille « ⋯ » restait DEVANT
  « Relier achats et ventes » (il fallait la fermer) ; le chemin direct de ce lot ne passe plus par « ⋯ ».
- Machine chargée : `VRM_SANS_NOMS=1 NODE_OPTIONS=--max-old-space-size=4096 npx vite build --minify false` passe là où le build
  complet est tué (mémoire) ; le banc tourne sur ce build.
- Toujours verts : `audit-identite` (50 paires identiques), `audit-relier-facile`, `audit-relier-attente`, `audit-achats-relier`,
  `audit-achats-a-relier`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-style-vintex`, `audit-article-pas-paire`.
  `audit-relier-retires` (C16) et `audit-relier-glisser` (T4) acceptent la feuille unique (même règle `chezMoiDe`, même entrée).
  `audit-ventes-relier-achat` (R3 et sa mutation) suit « Relier un achat » qui ouvre la feuille unique (`choisirAchatVente({ o, idf })`).
  Son mode `--prouve` laisse 2 mutations vivantes (« ancre `const piedAchat` absente », « le panneau devine l'annonce ») :
  l'ancre manque déjà sur origin/main — antérieur à ce lot, non touché.
  `audit-coherence`, `audit-couleurs-anciens-ecrans`, `audit-identite` : verts.
- Bancs d'avant qui jugeaient la grille et son « Oui » (`relier-facile` T/B/S, `relier-retires`, `relier-taille`,
  `relier-achat-filtres`…) : hors CI ; ils décrivent l'ancienne feuille et restent rouges sur ces points tant que Julien n'a
  pas validé le nouveau dessin (à refaire après son accord).

## 5. Geste de Julien
Regarder les captures `captures-12dec/relier/apres/` et dire oui / non. Rien à installer (extension inchangée).
