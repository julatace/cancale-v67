# 18 déc. · Revue des experts, B4 et B5 (`claude/defauts-experts-b4b5-18dec`)

## B4 — l'accueil se contredisait sur le prix

Constat : l'accueil, /tarifs et /declarer disaient à la fois « Gratuit pour l'instant », « 3 jours
gratuits puis 16,99 € », Pro « bientôt » et « +X € par compte de plus » (Solo). Or les offres sont
fixées par Julien (CLAUDE.md §3 « Offres ») : **Solo 16,99 € = 1 compte vendeur par plateforme +
comptes d'achat illimités · Pro 19,99 € = comptes vendeurs illimités**.

Fait :
- `src/offrePublique.js` : UNE phrase de l'offre (`phraseEssaiPrix`), bâtie sur
  `src/accueil-reglages.js` (`PRIX_MOIS`, `ESSAI_JOURS`, `SANS_CARTE_BANCAIRE`) — « 3 jours gratuits,
  sans carte, puis 16,99 €/mois ». L'accueil, /tarifs et /declarer (copie de page) la lisent, marquée
  `data-offre-essai`.
- Retirés des pages publiques : « Gratuit pour l'instant », « bientôt », le supplément par compte, la
  ligne « Vinted en plus » du comparatif. Les clés mortes sont retirées des 5 langues ; clés neuves
  `accueil.offre.essaiPrix`, `accueil.offre.essaiPrixSansCarte`, `accueil.offre.achatsIllimites`,
  `tarifs.solo.pourQui`.
- `scripts/audit-offre-publique.cjs` (O1–O5, `--prouve` : 7 mutations rouges ; rouge sur le code d'avant).
  Règles mises à jour (pas affaiblies) : `audit-accueil-nouveaux`, `audit-comptes-sup`, bancs `accueil`,
  `accueil-nouveaux`, `comptes-sup`, `declare-aide`.
- /tarifs : les deux offres montent ENSEMBLE (le décalage de 80 ms de Pro retiré : src/CLAUDE.md,
  stagger ≤ 15 ms ; T2 « côte à côte » mesurait les cartes en pleine montée).
- Banc `accueil` : son petit serveur sert un FICHIER présent avant les réécritures, comme Vercel (la
  réécriture `/assets/(.*)` du 17 déc. renvoyait chaque morceau en HTML : la page restait à 12 %, rouge en masse,
  déjà sur `main`). Restent rouges, comme sur `main` : plateformes sous le titre, captures, poids d'entrée, FAQ…
  (hors B4) ; tout ce qui juge l'offre est vert. `accueil-nouveaux` T : 36/36 ; V6 et N rouges aussi sur `main`.
- Inchangés : `PRO_OUVERT` / `COMPTE_SUP_OUVERT` (la liste d'ouverture des paiements de l'admin) et le
  supplément dans Paramètres (`OFFRES.solo.supplement`, l'app).

## B5 — « le parcours iPhone n'a jamais été vert »

Constat mesuré : `scripts/bancs/parcours-iphone.cjs` jouait l'**échafaudage d'avant le 17 nov.**
(`vrm_banc_dom_ancien`, posé par défaut par `_garde-reseau.cjs` pour les vieux bancs), pas l'app que
Julien a sur son iPhone. D'où :
- « Achats : titre affiché deux fois, deux scanners » (relevé par deux experts) = l'en-tête
  `vrm-tache-tete` de l'ancien DOM. Dans le vrai design : UN titre (captures regardées, 390 clair et sombre).
- « La feuille du code en grand reste ouverte » : dans le vrai design, toucher une ligne « À retirer »
  ouvre « Au comptoir » (`[data-gc]`) et le retour la ferme (P4 vert, contrôlé).
- Les autres rouges visaient des boutons disparus (lignes de Ventes, `[data-argent-q]`, la bulle Messages
  hors d'Aujourd'hui, `[data-n-coque-plus]` comme menu, la loupe sur Aujourd'hui).

Fait (le banc joue la vraie app, ses règles P1–P11 gardées) :
- `BANC_DESIGN_V2=defaut` forcé dans le banc ; gestes v4 (lignes `[data-vn-rang]`, À retirer →
  `[data-gc]`, Argent par ses segments, Messages depuis Aujourd'hui, menu = la grille, Scanner + saisie
  quand la coque n'a pas de loupe — P11 jugé sur sa fiche).
- Trois faux rouges du DÉTECTEUR corrigés, chacun prouvé sur une page d'essai (le vrai défaut reste
  rouge, le faux ne l'est plus) : P2 une feuille modale plein écran avec sa saisie n'est pas « écran
  vide » ; P6 le contenu d'un `<details>` fermé n'est pas peint (`checkVisibility`) — l'interrupteur
  « Colis en danger » des Notifications ; P7 un nom tronqué (overflow + « … ») ne se peint pas sur
  son voisin (rectangles rognés par les boîtes qui rognent).
- Annonces : la liste attend la numérotation des annonces neuves (borne 8 s VOULUE le 8 déc.,
  `src/numerotationEtat.js`) : budget de 9 s pour cet écran, dit à part. Sur la machine chargée :
  9,5 s à la première visite, ~1 s ensuite — à regarder (lot vitesse, Jour 5 de la revue).
- `SAUTS_CONNUS` vidé : dans le vrai design, aucun saut (CLS 0, deux passages).
- `parcours-iphone` ajouté au CI des PR sous WebKit (non bloquant). Essayé en part Chromium bloquante : son P10
  strict (visible < 1 s) y mesure 1,5 à 2,2 s (Ventes, Paramètres, Messages ; Annonces 10,7 s) avec 3 bancs à la
  fois sur la machine de GitHub — le seuil n'est pas assoupli ; à rendre bloquant quand la vitesse (Jour 5) y est.

Résultat : 0 rouge, 390 clair et sombre (Chromium). Planche avant/après : scratchpad de la session.
