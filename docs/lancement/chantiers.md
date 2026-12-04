# Chantiers du lancement (4 déc.)

Lis d'abord `docs/lancement/00-commun.md`. Ta section ci-dessous porte le nom de ta branche.
Branche déjà existante = du travail est déjà poussé : lis `git log origin/main..HEAD` et `git diff origin/main --stat`, garde ce qui est bon, termine, puis `git merge origin/main`.
Hors de ta section : ne touche pas (un autre chantier s'en occupe). Un bug trouvé hors de ta section : note-le dans le corps de ta PR, section « Vu ailleurs ».

## R1 · style-ile (PR existante #1698, extension 5.522)
Noir partout, finition meilleure. Les FORMES restent celles de main (rayons, tailles, espacements, mise en page) : seules les couleurs changent.
- page #000 ; cartes presque noires plus claires avec un filet, bien détachées de la page ; boutons dans une carte un cran plus clairs ;
- la pastille flottante « Imprimer » a une bande noire derrière elle ;
- puce et onglet actifs en blanc, jamais remplis de vert ; vert seulement pour l'argent, rouge seulement doublon de N° ;
- Ma journée : même allure que la prod, en noir ;
- l'extension (pop-up, panneau, écran plein, badges dans vinted.fr) en noir aussi ;
- un banc qui compare la GÉOMÉTRIE (boîtes) de main et de la branche sur chaque écran et sous-onglet : différence ⇒ rouge ; un banc de contraste carte/page.

## R2 · correctifs-chiffres
Tous les bugs de `bugs-chiffres.md`. Une règle par chiffre, « pas su » = « — », jamais 0.

## R3 · correctifs-favoris (extension 5.523)
Tous les bugs de `bugs-extension.md` (favoris d'abord).

## R4 · correctifs-gardes-ext (extension 5.529)
Tous les bugs de `bugs-ext-gardes.md`.

## R5 · correctifs-registres-ext (extension 5.530)
Tous les bugs de `bugs-ext-registres.md`.

## R6 · correctifs-emails (nouvelle branche)
Tous les bugs de `bugs-emails.md`. Les routes `api/` sont prouvées par un banc qui les EXÉCUTE.

## R7 · correctifs-ebay-abo
Tous les bugs de `bugs-ebay-abo.md`.

## R8 · erreurs-prod (extension 5.527)
Les erreurs réelles de la prod : `mcp__Vercel__get_runtime_errors` / `get_runtime_logs` (projet `cancale-v67`) sur 7 jours, et la console de chaque écran au banc. Chaque erreur : cause, correction, preuve.

## R9 · correctifs-restes (nouvelle branche)
- filtres PostgREST `like` : `_` est un joker (`email_bord_*` attrape `email_bordretour_` et `email_bordebay_`) ; échapper partout (app, extension, api) ;
- la requête lente sur `user_side` : la rendre indexée ou bornée ;
- `audit-numeros-masquees` : ses mutations doivent rendre rouge ;
- le test intermittent `scripts/tests/iphone.cjs` « cinq onglets tactiles dashboard 430 » : cause racine, jamais un saut du test.

## F1 · offres-auto-sites (extension 5.524)
Offre acceptée seule au prix mini, quand il l'a allumé, sur Vinted, Leboncoin, Vestiaire, eBay. UN seul écran de réglage, un interrupteur par site, tous éteints par défaut, confirmation « une offre acceptée vend la paire ». Pas de prix mini ⇒ rien. eBay : seuil natif `BestOfferAutoAcceptPrice` = prix mini. Garde-fous §3 gardés.

## F2 · ebay-complet
Tout gérer eBay dans VRM sans ouvrir eBay : annonces (modifier prix, quantité, photos, fin), offres, messages, commandes, envoi (numéro de suivi), retours, litiges, versements. Seuil d'acceptation natif (avec F1). Jamais d'étiquette achetée, jamais « livraison gratuite ».

## F3 · bordereau-ebay (extension 5.528)
L'étiquette prépayée fournie par eBay (livraison gérée par eBay) récupérée et imprimable dans Colis comme les autres. Jamais achetée par VRM.

## F4 · ebay-temps-reel
Notifications eBay (vente, offre, message) reçues tout de suite (notifications de plateforme), et à défaut une relecture rapprochée.

## F5 · parite-app
Leboncoin et Vestiaire au même niveau que Vinted dans l'app (onglets par plateforme, mêmes informations, mêmes gestes, §2.11). Ventes Vestiaire : le chemin existe (`vc_achats` et les ventes), les afficher partout où Vinted apparaît.

## F6 · parite-extension (extension 5.526)
Même parité côté extension (Leboncoin, Vestiaire).

## F7 · repub-lbc-suppr-vc (extension 5.525)
Republier sur Leboncoin ; supprimer une annonce Vestiaire sur SON clic confirmé.

## F8 · recettes-a-distance (nouvelle branche, extension 5.531)
Extension adaptable sans retéléchargement si Vinted change d'affichage : « recettes » de lecture (sélecteurs, chemins de champs) servies par vrm.center, SIGNÉES, données seulement (jamais de code exécuté), version minimale, retour à la recette intégrée si signature ou forme fausse. Les garde-fous (§3) restent écrits dans le code, jamais dans une recette.

## F9 · argent-visuel (nouvelle branche depuis style-ile)
Refaire Argent pour qu'il se comprenne : un onglet = une question (« Combien j'ai vendu ? », « Combien j'ai gagné ? », « Combien je déclare ? », « Combien j'attends ? »), un grand chiffre, un graphique simple, aucune contradiction entre onglets (une source par chiffre), le manque NOMMÉ (« — » ou « au moins … sur N »), jamais 0 pour « pas su ». Noir, comme R1.

## A1 · audit-boutons-1 (nouvelle branche)
Aujourd'hui, Ventes, Colis : chaque bouton, lien, puce, onglet, feuille, à 390 px et 1512 px, données de banc. Chaque bouton mort ou faux : corrigé et prouvé. Rapport complet dans la PR (bouton → ce qu'il fait → OK/corrigé).

## A2 · audit-boutons-2 (nouvelle branche)
Pareil pour Annonces, fiche article, studio photo, le disque « + », Achats.

## A3 · audit-boutons-3 (nouvelle branche)
Pareil pour Messages, Favoris, Offres, Argent (hors refonte F9 : corrige seulement les boutons morts).

## A4 · audit-boutons-4 (nouvelle branche, extension 5.532)
Pareil pour Menu, Réglages et chaque panneau, connexion, inscription, mot de passe oublié, abonnement, page d'accueil publique, pages légales, pop-up et panneau de l'extension.

## A5 · audit-vitesse (nouvelle branche)
Temps de premier affichage et de chaque écran (banc `budget-vitesse`), poids du paquet, requêtes Supabase en double ou lourdes (§4.4). Corriger ce qui est lent, prouver avant/après.
