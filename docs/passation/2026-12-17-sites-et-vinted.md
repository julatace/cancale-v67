# 17 déc. 2026 — « Mes sites » et l'onglet Vinted en cases carrées

Demande de Julien : « comment les utilisateurs vont savoir qu'il faut qu'ils se connectent à Le Bon Coin, eBay,
Vestiaire Collective … Pareil, sur l'onglet Vinted, c'est pas très bien rendu la liste … beaucoup plus carré. Fais
comme les apps d'iPhone et comme le style de VRM sur l'onglet Ma Journée, des choses simples, sans trop de mots. »

Deux lots, deux branches, deux PR (aucune fusionnée par la session).

## B. L'onglet d'un site en cases carrées — `claude/onglet-vinted-carre-17dec` (PR #2169)

**Fait**
- `src/ecrans/EspaceSite.jsx` réécrit : des cases CARRÉES (`aspect-ratio: 1`), comme les widgets d'iPhone — l'icône en haut,
  le gros chiffre (34 px), le libellé et son unité en bas. 2 colonnes au téléphone (173 × 173 à 390) ; à l'ordinateur des cases
  de ~190 px qui remplissent la colonne de la page (les 6 de Vinted sur une rangée à 1512), alignées sur le titre, 24 px d'air
  sous lui.
- Ordre de l'usage du jour. Vinted : Ventes · Messages · Achats · Annonces · Favoris · Republier. Leboncoin et Vestiaire :
  Ventes · Messages · Annonces. Favoris porte le CŒUR du menu (`coeur`, même tracé que `ICON_PATHS.heart`).
- Chaque nombre vient d'un propriétaire existant, jamais recalculé (`src/ecrans/espaceNombres.js`, pur) :
  Ventes = `vrm_colis_aposter[site]` (< 12 h, `publicationColisFraiche`) ; Achats (Vinted) = `vrm_colis_retirer.total` (< 12 h) ;
  Messages (Vinted) = non lus de la coque ; Annonces (Vinted) = `liveStats.online` ; Annonces Leboncoin/Vestiaire =
  `src/plateformes/nombresAnnonces.js` ; Favoris = `vrm_favoris_nouveaux.n` (« N nouveaux depuis hier » : les annonces de la
  carte de Ma journée, `useNouveauxFavoris`) ; Republier = `vrm_republier_proposees.n` (« N proposées » : LA règle
  `quoiRepublier`). Ces deux clés sont PUBLIÉES par Ma journée (`src/ecrans/Comptabilite.jsx`, `publierSiNeuf`), seulement
  quand la lecture a abouti.
- Trois états : squelette de la taille du chiffre (en cours, il finit) · « — » (pas su) · le nombre. Jamais 0 pour « pas su ».
  Chaque « — » dit sa raison sous « Pourquoi ? », sous les cases (rien ne bouge quand il apparaît). Leboncoin/Vestiaire :
  aucun propriétaire ne publie leurs non lus ⇒ « — » dit, plus une attente sans fin (défaut trouvé à la revue).
- Aucun accent, jetons de Ma journée v3/v4 ; la case entière est le bouton (≥ 44, « Ventes, 18 à envoyer ») ; `tr()` en 5 langues ;
  « Quoi de neuf » `espace-carre`.

**Preuves**
- `node scripts/audit-espace-carre.cjs` : 22 verts ; `--prouve` : 8 mutations, toutes rouges ; rouge sur un arbre d'origin/main.
- Banc `scripts/bancs/espace-site-carre.cjs` (390 et 1512, clair et sombre, `BANC_DESIGN_V2=defaut`) : scénarios lu, grand
  (123 456 / 987 654), passu (14 h), vide (0 compte), arrive (publications posées page ouverte), lbc. Le banc sert les lignes
  `harvest_*` (dressing, boîte, ventes) à la forme de `_base-volume.cjs` : sans elles la coque ne finit jamais sa lecture (c'était
  la « pastille grise éternelle » de la 1re capture). Contrôles : K1 ordre, K2 carrées et de même taille, K2b colonnes / une rangée,
  K3 aucun mouvement image par image + CLS 0, K4 nombres des propriétaires, K4b « — », K5 rien ne déborde, K5b marge, K6 cibles,
  K6b nombre lu, K7 aucune attente qui reste, K8 titre visible, K8b 20 px d'air sous lui, K9 raison de chaque « — », K10 cœur.
  Mutations `BANC_MUTATION=hauteur|coupe`.
- Corrigé grâce aux captures et à la revue : cases collées aux bords ; boîte du chiffre qui rétrécissait ; pas de titre à
  l'ordinateur ; cases pas carrées ; grille en haut à gauche avec un grand vide ; Favoris en étiquette ; Favoris et Republier sans
  nombre ; « aimées depuis hier » sans nom ; titre collé aux cases à l'ordinateur.

## A. « Mes sites » — `claude/brancher-sites-17dec` (basée sur #2134, `claude/onboarding-nouveaux`)

**Fait**
- `src/mesSites/regle.js` (pur) : état d'un site (en cours · pas su · pas relié · à relier · à rouvrir > 24 h ·
  relié · N comptes) depuis la vérité existante (comptes Vinted, `useComptesAutresSites`, dernières lectures,
  `A_RELIRE_MS`) ; état de l'extension (ok · retard · absente · pas su) ; le geste d'une rangée (eBay « Relier »
  = OAuth comme Réglages ; Leboncoin/Vestiaire/Vinted « Ouvrir leboncoin.fr » + une phrase ; extension absente ⇒
  « Installer l'extension » ; au téléphone ⇒ jamais « Ouvrir » ; relié ⇒ l'ESPACE du site).
- `src/mesSites/MesSites.jsx` : écran « Mes sites » (rangées à la Réglages d'iPhone : marque du site, état avec un
  point, un verbe à droite) ; carte discrète sur Aujourd'hui (seulement si un site choisi n'est pas relié et
  qu'un autre l'est, jamais avec la carte des premiers pas, « × » la range pour toujours, `vrm_mes_sites`) ;
  `SiteARelier` : l'onglet d'un site pas relié montre « Relier » au lieu d'un espace vide.
- Entrées : Menu (téléphone : tuile Outils ; ordinateur : menu latéral), premiers pas (rangée « Mes sites »),
  Réglages (en tête de « Plateformes et comptes »), route `?tab=messites`, icône `sites` (Lucide blocks).
- Audit UX du 17 déc. (coordinateur) — repris ici : « Relier un compte » des écrans vides (tableau d'ordinateur,
  Aujourd'hui, Argent, Ventes, Colis, Stock) ouvre « Mes sites » (le même geste partout) ; Extension : « aucun
  compte » nomme SES sites (« Ouvre Leboncoin », « Relie eBay »), plus « Ouvre Vinted » à qui ne vend pas sur Vinted
  (S1.4) ; parcours, étape Extension : « Elle lit tes sites » nomme les sites cochés qui en ont besoin, et « Plus
  tard » au lieu de « Passer cette étape » quand Leboncoin ou Vestiaire est coché (S1.1).

**Preuves** : `node scripts/audit-mes-sites.cjs` 51 verts, `--prouve` 9/9 mutations, rouge sur origin/main ;
banc `scripts/bancs/mes-sites.cjs` (S1–S7, voir l'en-tête ; `BANC_DESIGN_V2=defaut`). Corrigé grâce au banc : le verbe
de droite était collé en haut (S1f, centré comme le chevron) ; le titre de la carte d'Aujourd'hui décalé de la
marque (S5e : l'en-tête est désormais une rangée sans icône, alignée par construction) ; 24 px d'air sous le grand titre à
l'ordinateur (S1g) ; extension « pas su » ⇒ le geste reste « l'extension », jamais « Ouvrir » (règle).

**Retouches du soir (Julien renvoie la capture sans un mot, puis « le visuel est éteint »)** : plus d'en-tête « Tes
sites » (il répétait le grand titre) ; UNE ligne sous chaque nom (`sousTitreSite`, règle pure) : « 1 compte · à jour »
(lu il y a moins d'une heure ; date pas sue ⇒ « 1 compte », « à jour » jamais deviné), « 7 comptes · il y a 2 h »,
« À ouvrir sur l'ordinateur » (téléphone), « À rouvrir · il y a 30 h » (ordinateur), « Connexion à refaire » (eBay) ; plus
de point ni de « Relié », plus de « VRM le lit seul » ni de « Comment ? » : l'état se lit au geste de droite (chevron =
rien à faire, petite pilule claire = un geste : « Relier », « Ouvrir », « Installer ») ; au téléphone, le chevron d'un site
que l'extension lit ouvre une feuille qui dit quoi faire ; marques dans une tuile claire de 36 px (encre sur clair en
sombre ; les quatre la même taille, « ebay » lisible) ; nom blanc 17 px 600, ligne `--n-v3-gris-2` (≥ 4,5:1) ;
« Pourquoi ? » sur le bord de la carte. Banc S1h (aucune ligne coupée par « … »), S1i (une ligne), S1j (Pourquoi aligné),
S1k (nom, contraste, carte distincte de la page), S1l (tuiles 36 px), S1m (les phrases) ; audit M3l–M3r, 11/11 mutations.
La pilule est un `span` (la rangée ENTIÈRE est le bouton : pas de bouton dans un bouton), à la forme de `.sb-touche`.

Avec #2158 (accompagnement) : la branche fusionnée en second met la rangée « Mes sites » des premiers pas en dernière
rangée du groupe `data-pp-sites` (convenu entre les deux agents).

**Pas fait ici — repris par la pile `claude/sites-suite-17dec` (session distante, posée sur cette branche)** — de l'audit UX : Mes comptes groupé par site (S1.5 : Leboncoin « Moi », eBay et
Vestiaire absents, interrupteur sans libellé) ; espaces Leboncoin/Vestiaire au gabarit d'eBay (S1.6 : le lot B leur
donne des cases à nombres ; « Mes sites » sert d'entrée de navigation) ; les quatre noms du même lieu (S2 : « Brancher
VRM », « Extension », « Connexions de l'extension », « Plateformes ») — « Mes sites » est ajouté, les autres ne sont
pas renommés ; « Mon compte · 3 comptes Vinted » du menu latéral ; Connexions (« Aucun navigateur » contre « Tu as la
5.500 », versions brutes, « Lecture seule »).
