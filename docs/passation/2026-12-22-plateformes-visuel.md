# 22 déc. 2026 — Le choix de plateforme visuel, « Où sont mes articles », Mes comptes (`claude/plateformes-visuel-22dec`)

Julien (22 déc., 18 h) : « un seul jeu d'onglets avec un choix de plateforme » ; « il faut vraiment que ça soit bien
expliqué, bien montré, très visuel… avec les filtres et tout ça c'est un peu bordel » ; « on ne sait pas ce qui est posté
uniquement sur eBay, uniquement sur Leboncoin » ; « par où on connecte notre compte eBay » ; « une architecture parfaite » ;
« Mes comptes… c'est pas exceptionnel ».

Contrat écrit AVANT les écrans : `docs/design/architecture-multi-sites.md` (modèle article → annonces, qui possède quoi,
vocabulaire, fiche, listes, écarts E1–E7).

## Ce qui est livré

| quoi | où |
|---|---|
| Règles pures : présence par site, « Seulement X / X + Y / Partout », « Uniquement sur ce site », chiffres d'une ligne (prix jamais additionné, intérêt avec couverture), vocabulaire (favoris · observateurs · j'aime), tuiles (actif · connecter · bientôt), résumé du filtre | `src/plateformes/presence.js` |
| Sélecteur en tuiles (logo, nombre ou « — », « Tout » d'abord, enfoncé + diode, « Connecter », « Bientôt »), résumé en une ligne qui remet tout, « Filtres », « Pourquoi ? », « Où sont mes articles » | `src/plateformes/SelecteurPlateformes.jsx`, `SelecteurEcran.jsx`, `selecteur.css` |
| Pastilles-logo par article (vendu ici ⇒ « À retirer » / « Retiré » là-bas, « À relier ») | `src/plateformes/SitesArticle.jsx` (rangée du téléphone, colonne « Site » du tableau) |
| Scène de la 1re fois (≤ 3,6 s, une fois pour le compte : `vrm_sites_explique` dans `SYNC_KEYS`, jamais en mouvement réduit) | `src/plateformes/AnimationSites.jsx` |
| Annonces : tuiles à la place de la rangée de puces ; comptes dans la feuille Filtres ; section « Présence » (« Sur ce site, même ailleurs » / « Uniquement sur ce site ») ; un article = une ligne | `src/ecrans/AnnoncesEgalite.jsx`, `src/natif/ecrans/Annonces.jsx`, `AnnoncesFacettes.jsx`, `annoncesComptes.js` |
| Ventes : les mêmes tuiles, comptes dans « Filtres » | `src/natif/ecrans/Ventes.jsx` |
| Fiche : colonne « Intérêt » avec le mot du site, vues d'eBay / Vestiaire « — ce site ne le donne pas » | `src/natif/ecrans/Fiche.jsx` |
| eBay : `vues` (c'était `WatchCount`) n'est plus lu comme des vues ; observateurs = intérêt | `src/articles/sources.js`, `src/articles/modele.js` (PARITE, LIMITES) |
| Onglet eBay : « En ligne » et « Ventes » ouvrent l'écran commun filtré sur eBay (plus de copie de liste) | `src/ecrans/EspaceEbay.jsx` |
| Mes comptes : une carte par site (logo, « Réglages » du site), diode sur la photo (connecté · à reconnecter · jamais), compte hors des chiffres grisé + « Pourquoi ? » | `src/aDistance/EcranADistance.jsx`, `aDistance.css` |
| « Bientôt » : LA règle des plateformes ouvertes (`api/_lib/plateformes-ouvertes.js`, arrivée par `claude/ebay-fini-22dec`), importée telle quelle | `tuilesSelecteur` |

## Frictions du « regard revendeur » confiées ici (`claude/regard-revendeur-22dec`)

| n° | friction | fait |
|---|---|---|
| 3 | « Ce qui dort » : 5 touchers à 390 | « Dorment depuis N j » est une case de la rangée « Où sont mes articles » : 1 toucher (`raccourcis`, `AnnoncesEgalite.jsx` `nDormentRac`) |
| 10 | deux portes pour connecter un site | Paramètres → « État des connexions » : connecter un site ouvre **Mes sites** (Menu → Mes sites, 2 touchers) ; les réglages d'un eBay relié restent dans Paramètres |
| 11 | « eBay · Pas relié » avec des annonces eBay à l'écran | `etatSite('ebay', { donnees })` : données lues sans compte au registre ⇒ « connexion à refaire » ; l'onglet eBay montre ce qui est lu au lieu d'un écran vide |
| 12 | tableau : N° tapé en tête, la ligne ouvre la fiche | `src/natif/numeroEnTete.js` (identité `cleNum`), branché dans `TableauTravail` ; la ligne ouvrait déjà la fiche à l'ordinateur — le banc le vérifie |
| 13 | « 5 annonces à relier eBay · Vestiaire » | « 5 annonces sans leur N° · sur eBay, Vestiaire » (5 langues ; les noms des sites, jamais leurs clés) |
| 15 | iPad 820 : bas de la colonne coupé | colonne réduite : le voyant de l'extension ne garde que ses ronds (« Ex / ja » coupé, `natif.css`) ; banc R15 (820×1180 et 1180×820) |

Audit : `audit-architecture-sites` section R (8 règles, mutations `ebay-donnees-pasrelie`, `numero-pas-en-tete`,
`numero-ressemblance`, `dorment-sans-case`, `jargon-relier`, `deux-portes`) ; banc `scripts/bancs/regard-plateformes.cjs`.

## Preuves

- `node scripts/audit-architecture-sites.cjs` (23 règles exécutées) et `--prouve` (12 mutations : donnée absente à 0, prix
  additionné, vues d'eBay remises, article sur deux sites compté « seulement », deux lignes, défaut compté, site pas relu,
  logo manquant…).
- `audit-onglets-sites` : A6 (onglet eBay ⇒ écran commun filtré), A7 ; 21/21 mutations.
- `audit-parite-sites` : sa mutation « limite » ne mordait plus (ancre disparue) — elle vise maintenant les vues d'eBay ; 18/18.
- `audit-annonces-vendues`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-style-vintex`, `audit-boutons`, `audit-icones`,
  `audit-article-pas-paire` verts.

## Reste à faire (dit franchement)

- **Paramètres → [Site]** : une page par site bâtie pareil n'existe que pour eBay (`reglage=ebay`) ; « Réglages » d'une carte
  mène pour Vinted à Prudence (`securite-comptes`), pour Leboncoin / Vestiaire à « Mes plateformes ».
- Badge « Pro » dans Mes comptes : pas posé (le type de compte n'est pas relu par compte dans cet écran).
- Achats, Stock, Messages gardent la rangée de puces `BarreSitesComptes` (Achats : chantier `claude/achats-plateformes-22dec`).
- La scène de la 1re fois montre la vente sur un site et le retrait de l'autre ; le chemin « Connecter eBay » est la tuile elle-même.
- Fusions faites : `claude/achats-plateformes-22dec`, `claude/ebay-fini-22dec`. Pas fusionnées (trains trop larges ou
  introuvables) : `claude/ebay-stats-22dec`, `claude/concurrents-vinted-22dec`, `claude/stock-rapide-22dec`.

## Après le regard revendeur (23 déc.)
- Banc `scripts/bancs/regard-plateformes.cjs` : 8 verts (R3, R11, R12 ×2, R15 ×2).
- Tuiles des sites à l'ordinateur : la pilule commune des touches (`.vrm-main .sb-touche`, couche `vrm-v3`) les écrasait
  (47 px, nom sous le trait) ; la règle de la tuile vit maintenant dans la MÊME couche (`selecteur.css`, fin).
- Ventes au téléphone : le sélecteur n'est plus fondu dans la rangée des états (il cassait).
- Captures : `docs/design/avant-apres/plateformes-*`.

## 23 déc. · Écran réel, et le même sélecteur partout
- **Écran réel** : les bancs (dont `rendu-sites` et la 1re version de `regard-plateformes`) tournaient sous l'échafaudage
  `vrm_banc_dom_ancien` (posé au 1er chargement par la garde réseau, script de contexte joué avant celui de la page ; mesuré :
  `data-design` absent, échafaudage `1`). `regard-plateformes` retire l'échafaudage par un script de PAGE, recharge, et EXIGE
  `data-design="v2"` à chaque ouverture (sinon rouge). Les captures avant/après sont refaites dessus (`CAPTURES=1`).
- **Frictions vérifiées sur l'écran réel de `main`** : n° 3 (pas de « Dorment » en un toucher), n° 11 (« eBay · Pas relié »)
  et n° 15 (« Extension éteinte / jamais vue ici » coupé à 820 px) existaient ; n° 12 ne se reproduit pas sur la base du banc
  (le N° tapé y était déjà en tête : la règle est tenue par l'audit, « 3 » avant 36 et B3).
- **Achats, Stock, Messages** : `SelecteurSites` (src/plateformes/SelecteurEcran.jsx) remplace `BarreSitesComptes`. Achats :
  Kops / V-Tools / Souk = tuiles d'OUTIL hors de « Tout » ; eBay exclu ; au téléphone les tuiles en haut (plus dans la feuille),
  « Comptes » dans le « ⋯ ». Messages : fils toujours rangés par compte (§3). Fusion de `claude/achats-plateformes-22dec`.
- Audit `audit-architecture-sites` §S (25 mutations) ; banc `regard-plateformes` §S (390/1512, clair/sombre).
- Plus aucun écran ne rend `BarreSitesComptes` (le composant reste exporté pour les bancs d’avant).
