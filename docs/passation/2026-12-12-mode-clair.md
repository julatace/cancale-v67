# 12 déc. 2026 — Mode clair (lot « mode-clair », branche `claude/mode-clair-12dec`)

## La demande
Le sombre est l'apparence par défaut et toute la v4 a été relue en sombre. « Clair » reste au choix (Paramètres →
Apparence) et des clients l'utiliseront : rendre CHAQUE écran en Clair, à 390 tactile et à 1512, et chercher
automatiquement ce qui casse (contraste < 4,5:1, élément invisible, bloc noir du sombre qui fuit, blanc sur blanc, icône
qui ne s'inverse pas, anneau de focus invisible). Corriger par les jetons, jamais en dur ; le sombre ne bouge pas.

## Le banc `scripts/bancs/mode-clair.cjs`
Clair CHOISI, base inventée de `design-passe` (3 comptes, 3 sites), garde réseau. Écrans : Aujourd'hui, Menu (390),
loupe et cloche (là où un bouton existe), Annonces (4 sites), fiche d'une annonce, Republier, Ventes (5 vues), fiche
d'une vente, aperçu d'impression, offres eBay, Messages (4 sites), Favoris, Achats (4 sites), Colis, Stock,
Statistiques, Argent, Factures, Communauté, Mes comptes, E-mails, Automatismes, Brancher VRM, Paramètres et CHACUN de
ses panneaux (`[data-sous-ouvrir]`), l'accueil public, la connexion, l'écran de panne (`BANC_PANNE`). Chaque écran est
jugé sur le premier écran PUIS en faisant défiler son conteneur (4 pas).
- **T** chaque texte visible ≥ 4,5:1 (3:1 en grand), y compris une seule lettre (jours d'un graphique, compteur « 9 »)
  et le texte d'aide d'un champ vide (placeholder) ; le fond est recomposé couche par couche (pile au point du texte) ;
  un texte posé sur une photo n'est pas jugé ;
- **I** chaque icône au trait d'une seule couleur (12–64 px, hors logos, graphiques, île) ≥ 3:1 (WCAG 1.4.11) ;
- **N** aucun bloc quasi noir VIDE (≥ 300 px², sans texte, icône, image, ni contenu en ::before/::after) posé sur du
  clair ; un interrupteur allumé, une barre de données, un logo ne sont pas des fuites ; l'île dynamique est gris foncé
  jour comme nuit (décision de Julien, `src/natif/ile.css`) ;
- **F** (1512) 14 pas de Tab : chaque élément atteint montre un anneau (outline ou ombre étalée) ≥ 3:1 ;
- **E** rien ne déborde, aucune erreur d'app.

Lancer : `npm run build && node scripts/bancs/mode-clair.cjs` (`ECRANS=annonces,parametres`, `LARGEURS=390`,
`BANC_DIST=<dist d'avant>`, `SHOTS=…`, `DSF=2`). Long (~1 h pour tout, seul) : par morceaux d'`ECRANS`.

## Ce qu'il a trouvé (sur `main` du 12 déc.)
La v4 en clair tient bien : sur ~160 rendus, aucun texte de corps sous 4,5:1, aucun bloc noir qui fuit, les anneaux de
focus se voient. Les défauts réels venaient d'UN jeton :
1. `--n-v3-faible` clair = #A2A2AA (2,53:1 sur blanc, 2,27:1 sur la page) servait de TEXTE : l'aide du champ de
   recherche d'Annonces (« N°, modèle, taille »), de Paramètres (« Chercher : papier, URSSAF… »), de Stock, d'Annonces
   v4 ; le compteur des segments (« Non lus 9 », « Brouillons 4 ») ; la pilule « Pas lu » ; les jours des graphiques ;
   le bas de la carte compte du Menu.
2. `--n-v3-gt` clair = #A2A2AA pour les chevrons « › » (icônes, 2,27:1 < 3:1).

## La correction (src/natif/v3.css, jetons du clair seulement)
- `--n-v3-faible` #A2A2AA → **#6E6E76** (4,52:1 sur la page #F2F2F4, 5,05:1 sur une carte blanche) ;
- `--n-v3-gt` #A2A2AA → **#85858C** (3,28:1 sur la page, 3,66:1 sur une carte).
Le compteur d'une pilule ACTIVE garde sa couleur propre (#B8B8BF sur l'encre, v4.css). Le sombre (`#5C5C63`) ne change pas.

## Preuves
- `mode-clair` : rouge sur le build d'avant (placeholders 2,53:1, « 9 » 2,53:1), vert après.
- En CI (bloquant, verifier.yml, part 3) : `mode-clair@ECRANS=annonces.vinted,messages.vinted,stock` (≈ 50 s, 390 et 1512) ; le jeu complet (~1 h) se lance à la main.
- `mode-clair-sombre-intact.cjs` (`AVANT=<dist d'avant>`) : 8 écrans × 390/1512 en SOMBRE, avant et après, pixel par
  pixel (animations coupées, île masquée ; un écart passager — « Enregistré » — est repris une fois) : identiques.
- Captures avant/après en clair : `docs/captures-revue/mode-clair/{avant,apres}/` (données inventées).
- audits verts : `audit-quoi-de-neuf`, `audit-couleurs-anciens-ecrans`, `audit-style-vintex`, `audit-article-pas-paire`.

## Ce qui reste (vu, pas dans ce lot)
- L'accueil public (`/`) reste sombre même en Clair choisi : conception de la page (lot premier-contact).
- Achats et Messages répètent leur titre (« Achats » en haut puis « Achats » sous le robot) en clair comme en sombre :
  pas propre au clair (lot onglets-principaux-justes).
- L'interrupteur éteint de la v4 a un rond GRIS (pas blanc) en clair : choix v4, lisible (contraste ≥ 3:1).

## Extension 5.625.0 (file de fusion)
Le panneau de l'extension recopie les jetons de l'app (`audit-couleurs-app`) : son gris faible en clair passe à #6E6E76 comme `--n-v3-faible` (`vinted-sync-extension/vrm-ui.js`), extension montée à 5.625.0.

## Geste de Julien
Installer l'extension 5.625.0.
