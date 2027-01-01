# 1er janvier 2027 · Vérification du panneau de l'extension

Branche `claude/v20-extension`. Le vrai panneau et le vrai fond dans un vrai Chromium, face au faux Vinted des bancs,
données inventées. **Le code de l'extension a changé** : aucune version montée, aucun zip refait (à faire à l'intégration).

## Ce qui a été ouvert
- Les 14 écrans, 9 états (rempli, Starter, Gratuit, vide, pas lu, 1 000 annonces, panne, captcha, pause), 1512 et 390, sombre ;
  rempli et Gratuit en clair aussi : `ext-tour-complet`, 297 captures, **1 232 contrôles verts, 0 rouge** ; les 9 états en sombre rejoués à la fin (1 008 verts, 0 rouge). Les écrans marquants ont été
  regardés à l'œil, pas les 297 un par un.
- Les 18 sous-pages de Paramètres aux deux tailles, la connexion, le choix du compte, l'accord de session, la fenêtre du logo,
  l'arrêt, le captcha, la pause, la panne.
- Chaque bouton touché au pointeur (`ext-chaque-bouton`) : voir « Boutons ».

## Notes (sur 10, en client qui paie 20 €)

| écran | avant | après | ce qui a changé |
|---|---|---|---|
| Accueil | 7 | 9 | « pas lu » dit quoi ouvrir, bénéfice avec « Relier », graphique pleine largeur sans vide à droite |
| Annonces | 7 | 9 | contour du N° dans sa pastille, prix alignés au téléphone, « Passer » du prix plancher marche |
| Ventes | 7 | 9 | le nombre d'un groupe = celui de son onglet, plus de vide sous une vente |
| Achats | 7 | 9 | « Mondial Relay » et son logo, au lieu du code « MONDIAL » |
| Messages | 7,5 | 9 | l'en-tête ne se reprend plus et ne pousse plus la liste ; plus de volet vide sous la liste au téléphone |
| Automatisations | 7 | 9 | un seul nombre d'automatismes allumés partout ; plus aucun choix coupé (« Anti-… ») |
| Statistiques | 6 | 9 | plus de faux « 0 vente », « Voir 2026 » à un toucher |
| Comptabilité | 6,5 | 9 | l'année sur « Vendu » et « Reçu », plus jamais « au moins 0,00 € » |
| Stock | 7 | 9 | pas lu ⇒ « Lire maintenant », tuiles alignées |
| Paramètres | 7 | 9 | aucune tuile « — » inutile |
| Ses 18 sous-pages (390) | 4 | 9 | le titre était écrasé et « × » au milieu : titre entier, « × » à sa place, première ligne décollée du bord |
| Mon compte | 8 | 9 | textes d'au moins 12 px |
| Abonnement | 7 | 9 | quotas en une bande ; revu avec des prix servis |
| Parrainage | 9 | 9 | rempli et « pas lu » : rien à corriger |
| Accord, logo, arrêt | 7,5 | 9 | au téléphone la bulle du robot passait sous la question : il s'efface |

## Défauts trouvés et corrigés (rouge avant, vert après)
Banc `scripts/bancs/ext-verite-panneau.cjs`, V1 à V20 : **41 verts** ; sur l'extension d'avant, **29 rouges**.
1. **Faux zéro du Nouvel An** : Statistiques disait « 2027 · 0, aucune vente » à côté de « Vendu aujourd'hui 60 € ». Si VRM n'a rien
   envoyé depuis : « — », la date du dernier envoi, « Ouvrir VRM ». Même règle sur « Vendu » et « Reçu » en Comptabilité.
2. **« au moins 0,00 € »** (interdit, §5) en Comptabilité ⇒ « — ».
3. **Bouton mort** : « Passer » (prix plancher d'un article) était branché deux fois : il basculait puis revenait.
4. Sous-pages de Paramètres au téléphone : titre écrasé, croix déplacée.
5. N° : le contour entourait toute la liste ; nombre de groupe ≠ nombre d'onglet ; nombre d'automatismes différent selon l'écran.
6. Transporteur écrit par son code ; prix mal alignés ; « 0 ventes » ; textes sous 12 px ; cartes d'offre écrasées (Gratuit, 390).

7. **Messages se reprenait** : « 2 messages t'attendent » devenait « 2 non lus · ouvre-les pour savoir » dès le tri lu. Un auteur pas prouvé
   est maintenant « pas su » tout de suite (le repli ne sert que si le tri est refusé).
8. **Ça bougeait** (`extension-stable`) : boutons et cartes rétrécissaient à l'appui (jusqu'à 18 px), la liste de Messages sautait de 22 px,
   et l'Accueil à l'ouverture. Plus rien ne change de taille à l'appui ; les lignes et cases qui arrivent après gardent leur place.
9. **Textes coupés** : huit choix dans les réglages d'automatisation (« Anti-… », « Dést… »), même à l'ordinateur ; au téléphone, « Mis à jou… »
   sur Annonces et Achats, qui dit maintenant « il y a 20 min ».

10. **Statistiques « 0, aucune vente »** à côté de « Vendu aujourd'hui · 1 vente », quand VRM a envoyé ses chiffres le jour même AVANT la vente. Dit
   maintenant « — » et l'heure du dernier envoi (V19 : 2 rouges sur le code d'avant ; une vieille période sans vente reste « 0 »).

11. **« Tous tes comptes » dans le panneau d'UN compte** : les six chiffres (récupéré, à retirer, en route, argent qui arrive, stock, achats) sont dans
    l'app, en tête de Statistiques, même règle et même détail par compte (`audit-coup-doeil` R6). Le panneau garde UNE rangée tout en bas, « Tous tes
    comptes dans VRM » ; le fond ne lit plus `cg`. Mon compte : l'autre compte n'est qu'un choix (V20).
12. **L'Accueil bougeait à l'ouverture au téléphone** : ce qui suit « À faire » se montre d'un coup, à sa place, quand ventes et achats sont lus
    (4 s au plus pour les achats ; tout de suite si une lecture échoue).

### Dernière série (avant le dépôt), banc neuf `ext-largeurs` : 360, 390, 768, 940, 1012, 1280, 1512 × 5 langues × toutes les pages, avec une republication en cours
13. **Portée** : « Tous tes comptes VRM » en tête de Statistiques et de Comptabilité (V22). Aucun calcul changé.
14. **Favoris** : la colonne Prix tient l'offre la plus longue (« −10 % Angebot 1.124,96 € ») ; sous 1024 px, les colonnes passent sous l'article.
15. **Tête sous 1360 px** : la pastille de republication recouvrait « Relier » et « Mis à jour », sa fenêtre sortait de l'écran, la croix aussi à 768.
    Sous 1181 px, « Relier » et la relecture passent sur une seconde ligne (comme au téléphone) ; la fenêtre s'aligne à droite.
16. **Ventes sous 1360 px** : prix et date, transporteur et statut l'un sous l'autre, le bordereau au bout ; plus d'en-tête ni de bouton coupé.
17. **Accueil au téléphone** : « 7 jours / 30 jours » a 10 px au-dessus et au-dessous. **« Automatisations » est dans « Plus »** (V23).
18. **Achats lus en plus de 4 s** : leur rangée est déjà dans « À faire » (« Lecture en cours… »), puis dit le résultat à la même place, ou « Aucun colis à
    retirer » : rien ne bouge dessous (V21).
19. Trouvés par le balayage : explications des automatisations coupées même à 1512 ; titres d'annonces réduits à « N.. » à 768 ; « À faire » illisible à 768 ;
    onglets d'Achats hors du panneau ; « Verkauf storniert » coupé ; « 7 jours » sur deux lignes.

## Chiffres égaux à l'app
`audit-gestion-egalite` : mêmes centimes que `src/App.jsx` (à déclarer, cotisations, mois, année, seuils, export). Cet audit et le banc
`ext-gestion` tombaient depuis minuit : leur base s'arrête au 26 décembre. Ils vivent maintenant à cette date (`_horloge.cjs`) ;
aucun contrôle retiré.

## Boutons
`ext-chaque-bouton`, avec données et offre payée, aux deux tailles : un seul bouton mort trouvé (« Passer »), corrigé ; **0 restant**.
Trois signalements vérifiés à la main et écartés : des interrupteurs « sans effet » au second toucher (au vrai pointeur ils basculent à chaque
fois), des réglages du Filigrane « recouverts » (grisés exprès tant qu'il est éteint), et au téléphone une cinquantaine de réglages de
sous-feuilles que le banc ne retrouve pas par son chemin (ouverts et vus à la main pour « Cycle de vie » et « Détails », touchés à l'ordinateur).

## Bancs et audits
- **Audits** du panneau : 147 lancés, 144 verts, 3 rouges identiques sur l'ancien code (`coherence`, `note-acheteur`, `web-store` : le zip n'est pas refait).
- **Bancs** : 140 lancés. Une quarantaine sont rouges, **avec les mêmes rouges sur l'ancien code** : ils attendent Leboncoin et Vestiaire ouverts,
  plusieurs comptes, ou d'anciens écrans. À remettre à jour : `grand-panneau`, `grand-panneau-sites`, `ext-offres-panneau`, `offres-panneau`,
  `extension-surfaces`, `favoris-*`, `panneau-vestiaire-jaime`, `retirer-partout-panneau`, `verre-extension-site`, `popup*`, `repub-relie`…
- `extension-stable` : 15 rouges avant, **0 maintenant** (ouverture au téléphone : 0,1019 → 0,0002).
- `extension-gestes` (republication, file, messages) : 107 verts, lancé seul. Lancé à côté d'autres bancs, il a rougi une fois : la machine chargée
  déclenchait l'attente de discrétion après l'ouverture de Vinted.
- **Dernière série rejouée** : `ext-largeurs` 1 630 contrôles, 0 rouge (678 sur le code d'avant) ; `ext-verite-panneau` 55, 0 rouge (10 avant) ;
  `ext-tour-complet` (9 mondes, 2 thèmes, 2 tailles), `extension-stable` ×4, `extension-gestes` 107, `panneau-simple`, `panneau-a-la-demande`, `ext-gestion`,
  `ext-audit-31dec`, `extension-sobre`, `ext-pilule`, `favoris-liste-lue` : 0 rouge. `ext-repub-une-voix` : 4 rouges, les mêmes sur le code d'avant
  (il attend l'ancien texte de reprise de la republication).
- `favoris-envoi-direct`, `panneau-persistant`, `panneau-telephone` : mêmes rouges qu'avant.
- **Fusion de `claude/v19-livraison-3`** (suite arrivée pendant ce travail) : imports des deux côtés réunis, réception des e-mails avec sa règle
  unique ET l'heure `emailAt`, règles de gestion refabriquées par leur script. Les zips du dépôt viennent de cette branche : **ils ne contiennent
  pas le panneau d'ici**.
- Hors zone, déjà cassés dans `v19-reunion` : `audit-masquees-numeros` et `audit-recherche-numero` (un import `i18n` que leur copie ne trouve pas).

## Reste à faire ou à décider
- Statistiques et Comptabilité comptent TOUS ses comptes (ce que l'app publie) : c'est maintenant écrit sous le titre (13).
- Accord de session : texte long (obligation légale), pas raccourci.
- Annonces vides : « Créer une annonce » est proposé deux fois.
- Un code transporteur `pickup` seul devient « Chronopost » dans le panneau ; l'app le dit ambigu.
- Les jours du graphique de l'Accueil suivent le fuseau du navigateur, pas celui de Paris (identique en France).

## Pas prouvé
- Aucun essai sur le vrai Vinted ni sur un vrai téléphone. Les prix vus sur Abonnement sont ceux du banc.
- `audit-coherence` ne conclut pas ici (copie partielle du dépôt : l'historique des versions publiées manque).
- Au début, des bancs ont **tenté** de joindre `www.vinted.fr` (8 fois) et la base de production (5 fois) ; le réseau les a toutes
  refusées (403), rien n'est parti parmi celles relevées. La garde `_garde-reseau.cjs` les arrête maintenant avant la sortie.

Captures (données inventées) : `captures-2027-01-01-extension/`. Disposition figée le 1er janvier pour la fiche du Chrome Web Store.
