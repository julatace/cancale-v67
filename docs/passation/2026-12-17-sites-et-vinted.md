# 17 déc. 2026 — « Mes sites » et l'onglet Vinted en cases carrées

Demande de Julien : « comment les utilisateurs vont savoir qu'il faut qu'ils se connectent à Le Bon Coin, eBay,
Vestiaire Collective … Pareil, sur l'onglet Vinted, c'est pas très bien rendu la liste … beaucoup plus carré. Fais
comme les apps d'iPhone et comme le style de VRM sur l'onglet Ma Journée, des choses simples, sans trop de mots. »

Deux lots, deux branches, deux PR (aucune fusionnée par la session).

## B. L'onglet d'un site en cases carrées — `claude/onglet-vinted-carre-17dec`

**Fait**
- `src/ecrans/EspaceSite.jsx` réécrit : une grille de cases carrées (2 colonnes au téléphone, 3 à l'ordinateur,
  max 760 px), hauteur FIXE (112 / 124 px), marge de l'écran `--n-marge`. Chaque case : icône, libellé court,
  UN nombre vivant, son unité (« à envoyer », « non lus », « à retirer », « en ligne »).
- Ordre de l'usage du jour. Vinted : Ventes · Messages · Achats · Annonces · Favoris · Republier.
  Leboncoin et Vestiaire : Ventes · Messages · Annonces.
- Les nombres viennent des propriétaires existants, jamais recalculés (`src/ecrans/espaceNombres.js`, pur) :
  Ventes = `vrm_colis_aposter[site]` (frais < 12 h, `publicationColisFraiche`) ; Achats (Vinted) =
  `vrm_colis_retirer.total` (< 12 h, la règle du badge) ; Messages (Vinted) = non lus de la coque ;
  Annonces (Vinted) = `liveStats.online` ; Annonces Leboncoin/Vestiaire = `src/plateformes/nombresAnnonces.js`.
  Trois états : squelette de la taille du chiffre (en cours) · « — » (pas su : publication absente une fois le
  nuage lu, trop vieille, base KO, aucun compte) · le nombre. Jamais 0 pour « pas su ».
- Rien ne bouge quand les nombres arrivent : la ligne du chiffre est réservée, un nombre de plus de 5 signes passe
  à 22 px (123 456 tient).
- Aucun accent : chiffres à l'encre, jetons de Ma journée v3/v4 ; 4 formes de bouton respectées (la case entière
  est le bouton) ; cibles ≥ 44 ; nom accessible « Ventes, 18 à envoyer ».
- `tr()` en 5 langues (`langues/*/espaceCarre.js`), ligne « Quoi de neuf » `espace-carre`.

**Preuves**
- `node scripts/audit-espace-carre.cjs` : 19 verts ; `--prouve` : 6 mutations de la règle, toutes rouges ;
  sur un arbre d'origin/main (`--arbre=`) : rouge (la règle n'existe pas).
- Banc `scripts/bancs/espace-site-carre.cjs` (390 et 1512, clair et sombre) : scénarios lu, grand
  (123 456 / 987 654), passu (14 h), vide (0 compte), arrive (publication posée page ouverte), lbc ; contrôles
  K1 ordre, K2 même taille, K2b colonnes, K3 aucun mouvement de la première image à « prêt » (suivi image par
  image + CLS), K4 nombres des propriétaires, K4b « — », K5 rien ne déborde, K5b marge de l'écran, K6 cibles,
  K6b nombre dit au lecteur d'écran, K8 le nom du site en titre visible (ordinateur compris). Mutations
  `BANC_MUTATION=hauteur|coupe`. Lancé avec `BANC_DESIGN_V2=defaut`.
- Corrigé grâce aux captures : cases collées aux bords (K5b, rouge avant) ; la boîte du chiffre rétrécissait
  quand « — » arrivait (K3, `flex: 1 1 0`) ; aucun titre à l'ordinateur (K8, `espace_*` dans
  `ECRANS_TITRE_PAGE_ORDI`). Un contrôle « K7 » (aucun squelette restant) a été retiré : le squelette de
  `liveStats` est légitime tant que la coque lit.

**Limites connues**
- Messages et Annonces de Vinted restent en squelette tant que la lecture de la coque (`liveStats`) n'a pas fini —
  la même attente que sur Aujourd'hui (même propriétaire). Dans le banc la coque ne finit pas sa lecture ;
  ces deux cases y restent donc en squelette (attendu).
- La machine de la session était saturée (plusieurs builds d'autres agents) : des onglets du banc ont été tués
  (« Target crashed »). Le banc rejoue une fois un onglet tué ; les scénarios non joués sont dits dans la PR.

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
marque (S5e) ; extension « pas su » ⇒ le geste reste « l'extension », jamais « Ouvrir » (règle).

**Pas fait ici — repris par la pile `claude/sites-suite-17dec` (session distante, posée sur cette branche)** — de l'audit UX : Mes comptes groupé par site (S1.5 : Leboncoin « Moi », eBay et
Vestiaire absents, interrupteur sans libellé) ; espaces Leboncoin/Vestiaire au gabarit d'eBay (S1.6 : le lot B leur
donne des cases à nombres ; « Mes sites » sert d'entrée de navigation) ; les quatre noms du même lieu (S2 : « Brancher
VRM », « Extension », « Connexions de l'extension », « Plateformes ») — « Mes sites » est ajouté, les autres ne sont
pas renommés ; « Mon compte · 3 comptes Vinted » du menu latéral ; Connexions (« Aucun navigateur » contre « Tu as la
5.500 », versions brutes, « Lecture seule »).
