# Audit A2 — Annonces, fiche article, studio photo, le « + », Achats (4 déc.)

Rapport du robot `scripts/bancs/chaque-bouton.cjs` (vendeur INVENTÉ de `_base-volume.cjs`, écritures interceptées, jamais la vraie base), lancé sur le build FINAL de la branche `claude/audit-site-2`, borné aux écrans du chantier (`BORNE=1`), au téléphone (390 px tactile) et à l'ordinateur (1512 px). Chaque ligne : un élément touché → l'effet constaté. « Admis » = un comportement voulu, avec sa raison (`scripts/bancs/_chaque-bouton-admis.cjs`).

> Ce passage a tourné sur le build de la branche AVANT le dernier correctif (« Publier ailleurs » caché sous la fiche) : les 4 « retour-ailleurs » de la fiche à l'ordinateur (état « N° # › Publier ailleurs ») venaient de cette feuille invisible ; le banc `fiche-publier-ailleurs` prouve le correctif. Le « Fermer » de l'île du « + » (3 lignes au téléphone) est admis depuis (bouton réservé aux lecteurs d'écran). Les corrections et leurs preuves : la PR #1723.


## Achats — ordinateur 1512


275 éléments touchés · 20 champs éprouvés · 39 états (écrans, sous-pages, feuilles) · 1173 rangées semblables non rejouées · 0 pas retrouvés · 0 défauts · 11 admis

### Défauts

| vue | état | élément | défaut | détail | capture |
|---|---|---|---|---|---|

### Admis (avec leur raison)

- [ordi] button « Photos — Rafale, puis mise en ordre » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Publier — Sur un autre site » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Scanner — Un colis, un code » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Mes N° en attente Aucun pour l’instant » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Écrire à VRM Réponse par e-mail » — retour-ailleurs : (4 déc., audit-site-2) « Une question ? » → « Écrire à VRM » remplace la feuille par celle du message (src/App.jsx, `ouvert.ecrire` : EcrireSupportFeuille) ; refermée, on revient à l'écran, comme « Signaler un problème » de l'aide d'écran.
- [ordi] button « Retrouver un colis » — retour-ailleurs : (4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »).
- [ordi] button « Scanner un colis arrivé » — retour-ailleurs : (4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »).
- [ordi] button « Aide : Achats » — retour-ailleurs : (4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »).
- [ordi] button « 7 jours » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [ordi] button « 30 jours » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [ordi] button « Tout » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.

### Tout ce qui a été touché

| vue | état | élément | effet |
|---|---|---|---|
| ordi | achats | Achats |  |  | button « Nouveau » | feuille ouverte : « Nouveau » |
| ordi | achats | Achats |  |  | button « Réduire la barre » | état changé (aria-pressed) |
| ordi | achats | Achats |  |  | button « Aujourd’hui » | navigation → journee |
| ordi | achats | Achats |  |  | button « Annonces » | navigation → annonces |
| ordi | achats | Achats |  |  | button « Ventes 70 » | navigation → ventes |
| ordi | achats | Achats |  |  | button « Achats » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  |  | button « Argent » | navigation → compta |
| ordi | achats | Achats |  |  | button « Stock » | navigation → garage |
| ordi | achats | Achats |  |  | button « Messages 21 » | navigation → messages |
| ordi | achats | Achats |  |  | button « Notifications » | écran mis à jour (childList:DIV.n-coque vrm-app-shell ; childList:DIV.n-coque vrm-app-shell ; childList:BODY. ; childList:DIV.n-place-bas) |
| ordi | achats | Achats |  |  | button « E-mails » | navigation → emails |
| ordi | achats | Achats |  |  | button « Messages aux favoris » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-zone@data-n-ile-feuille ; attributes:DIV.n-ile-contenu@style) |
| ordi | achats | Achats |  |  | button « Automatismes » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-zone@data-n-ile-feuille ; attributes:DIV.n-ile-contenu@style) |
| ordi | achats | Achats |  |  | button « Brancher VRM » | navigation → extension |
| ordi | achats | Achats |  |  | button « Mes comptes » | navigation → adistance |
| ordi | achats | Achats |  |  | button « État des actions » | feuille ouverte : « Ce que VRM peut faire depuis cette page » |
| ordi | achats | Achats |  |  | button « Communauté » | navigation → communaute |
| ordi | achats | Achats |  |  | button « Mon compte 7 comptes Vinted — Paramètres » | navigation → settings |
| ordi | achats | Achats |  |  | button « Cacher les montants » | état changé (aria-pressed) |
| ordi | achats | Achats |  |  | button « Présenter » | état changé (aria-pressed) |
| ordi | achats | Achats |  |  | button « Scanner » | feuille ouverte : « Retrouver un colis » |
| ordi | achats | Achats |  |  | button « Aide — Une question ? » | feuille ouverte : « Une question ? » |
| ordi | achats | Achats |  |  | button « Notifications » | écran mis à jour (childList:DIV.n-coque vrm-app-shell ; childList:DIV.n-coque vrm-app-shell ; childList:BODY. ; childList:DIV.n-place-bas) |
| ordi | achats | Achats |  |  | button « Plus d’actions » | feuille ouverte : « Achats » |
| ordi | achats | Achats |  |  | button « Calculette » | feuille ouverte : « Calculette d’achat » |
| ordi | achats | Achats |  |  | button « Relier achats et ventes » | feuille ouverte : « Relier achats et ventes » |
| ordi | achats | Achats |  |  | button « Modifier les chiffres de la carte » | feuille ouverte : « Achats » |
| ordi | achats | Achats |  |  | button « D’où viennent ces chiffres ? » | feuille ouverte : « D’où viennent ces chiffres » |
| ordi | achats | Achats |  |  | button « À retirer : 0 0 À retirer » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-zone@data-n-ile-feuille ; attributes:DIV.n-ile-contenu@style) |
| ordi | achats | Achats |  |  | button « Plus : fournisseurs, délai, lots » | état changé (aria-expanded) |
| ordi | achats | Achats |  |  | button « 280 achats arrivés sans vente Les relier en série, un par un » | feuille ouverte : « Relier cet achat » |
| ordi | achats | Achats |  |  | button « Relire maintenant » | requête partie (deux fois sur deux) |
| ordi | achats | Achats |  |  | input « Rechercher un achat, un N°, un code… » | focus dans un champ |
| ordi | achats | Achats |  |  | button « Dicter la recherche » | message : Micro refusé par le navigateur : autorise-le pour ce site (c |
| ordi | achats | Achats |  |  | button « Compte » | feuille ouverte : « Compte » |
| ordi | achats | Achats |  |  | button « Trier » | feuille ouverte : « Trier » |
| ordi | achats | Achats |  |  | button « Filtres » | feuille ouverte : « Filtres » |
| ordi | achats | Achats |  |  | button « Exporter » | téléchargement : achats-2026-12-04.csv |
| ordi | achats | Achats |  |  | button[tab] « Toutes 560 » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  |  | button[tab] « Préparation 0 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « En livraison 140 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « À retirer 140 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « À valider 0 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « Terminées 280 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « Litige 0 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button[tab] « Annulées 0 » | état changé (aria-selected) |
| ordi | achats | Achats |  |  | button « En liste » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  |  | button « En grille » | état changé (aria-pressed) |
| ordi | achats | Achats |  |  | button « Colonnes » | feuille ouverte : « Colonnes » |
| ordi | achats | Achats |  |  | input « Tout cocher » | état changé (checked) |
| ordi | achats | Achats |  |  | button « Statut ↕ » | écran mis à jour (characterData:SPAN.n-tt-bouton-libelle ; attributes:BUTTON.n-tt-bouton@data-tt-actif ; attributes:BUTTON.n-tt-bouton@data-tt-trier-menu ; attributes:SPAN.n-tt-tri-signe@data-tt-sens) |
| ordi | achats | Achats |  |  | button « Code de retrait ↕ » | écran mis à jour (characterData:SPAN.n-tt-bouton-libelle ; attributes:BUTTON.n-tt-bouton@data-tt-actif ; attributes:BUTTON.n-tt-bouton@data-tt-trier-menu ; attributes:SPAN.n-tt-tri-signe@data-tt-sens) |
| ordi | achats | Achats |  |  | button « Commandé le ↕ » | écran mis à jour (characterData:SPAN.n-tt-bouton-libelle ; attributes:BUTTON.n-tt-bouton@data-tt-actif ; attributes:BUTTON.n-tt-bouton@data-tt-trier-menu ; attributes:SPAN.n-tt-tri-signe@data-tt-sens) |
| ordi | achats | Achats |  |  | input « Cocher Adidas achat 1 » | état changé (checked) |
| ordi | achats | Achats |  |  | button « Suivi du colis » | feuille ouverte : « Suivi du colis » |
| ordi | achats | Achats |  |  | a « Écrire au vendeur » | lien externe : https://www.vinted.fr/inbox/18000000001 |
| ordi | achats | Achats |  |  | button « Ouvrir la fiche » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  | button « Actions pour Adidas achat 1 » | feuille ouverte : « Actions pour Adidas achat # » |
| ordi | achats | Achats |  |  | input « Cocher Adidas achat 1 » | état changé (checked) |
| ordi | achats | Achats |  |  | button « Suivi du colis » | feuille ouverte : « Suivi du colis » |
| ordi | achats | Achats |  |  | a « Écrire au vendeur » | lien externe : https://www.vinted.fr/inbox/18000000271 |
| ordi | achats | Achats |  |  | button « Actions pour Adidas achat 1 » | feuille ouverte : « Actions pour Adidas achat # » |
| ordi | achats | Achats |  |  | a « Écrire au vendeur » | lien externe : https://www.vinted.fr/inbox/18000000541 |
| ordi | achats | Achats |  |  | button « Actions pour Adidas achat 1 » | feuille ouverte : « Actions pour Adidas achat # » |
| ordi | achats | Achats |  |  | button « Voir les 100 suivants » | écran mis à jour (childList:TBODY. ; childList:TBODY. ; childList:TBODY. ; childList:TBODY.) |
| ordi | achats | Achats |  |  | button « Voir plus — 60 affichés sur 560 » | écran mis à jour (characterData:SPAN.n-bouton-libelle) |
| ordi | achats | Achats |  |  | button « Achats hors plateforme Brocante, fournisseur, main propre… » | écran mis à jour (childList:DIV.) |
| ordi | achats | Achats |  |  | button « Ajouter un achat hors plateforme » | écran mis à jour (childList:DIV.) |
| ordi | achats | Achats |  |  | button « Vinted · 560 articles pas encore revendus · depuis 40 jours en moyenne » | feuille ouverte : « Vinted » |
| ordi | achats | Achats |  |  | button « Carnet des vendeurs Chez qui tu achètes, ce que ça t’a rapporté » | feuille ouverte : « Carnet des vendeurs » |
| ordi | achats | Achats |  |  | button « Ta liste de recherche Modèles, tailles, prix maximum » | feuille ouverte : « Ta liste de recherche » |
| ordi | achats | Achats |  |  | summary « Reçus d’achat par e-mail · 0 » | écran mis à jour (attributes:DETAILS.vrm-recus-email@open) |
| ordi | achats | Achats |  |  | tr « Adidas achat 1 21,00 € · vendeur_1 À retirer — 3 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  | tr « Adidas achat 1 21,00 € · vendeur_2 À retirer — 3 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  | tr « Adidas achat 1 21,00 € · vendeur_3 À retirer — 3 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  | Nouveau | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Nouveau | button « Photos — Rafale, puis mise en ordre » | feuille ouverte : « Appareil photo » ❌ |
| ordi | achats | Achats |  | Nouveau | input « Depuis mes photos — Plusieurs d’un coup » | choix d’un fichier |
| ordi | achats | Achats |  | Nouveau | button « Publier — Sur un autre site » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | achats | Achats |  | Nouveau | button « Scanner — Un colis, un code » | feuille ouverte : « Retrouver un colis » ❌ |
| ordi | achats | Achats |  | Nouveau | button « Relier — Achats et ventes » | feuille fermée |
| ordi | achats | Achats |  | Nouveau | button « Mes N° en attente Aucun pour l’instant » | feuille ouverte : « En attente de publication » ❌ |
| ordi | achats | Achats |  | Ce que VRM peut faire depuis cette page | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Ce que VRM peut faire depuis cette page | summary « Ce qui manque » | feuille ouverte : « Ce qui manque » |
| ordi | achats | Achats |  | Ce que VRM peut faire depuis cette page | button « Installer l'extension (Réglages) » | navigation → settings |
| ordi | achats | Achats |  | Retrouver un colis | button « Fermer le scanner » | feuille fermée |
| ordi | achats | Achats |  | Retrouver un colis | button « Rafale : scanner plusieurs colis » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Retrouver un colis | input « N° de suivi » | focus dans un champ |
| ordi | achats | Achats |  | Retrouver un colis | button « OK » | grisé — raison dite |
| ordi | achats | Achats |  | Une question ? | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Une question ? | input « Ta question, en quelques mots » | focus dans un champ |
| ordi | achats | Achats |  | Une question ? | button « Combien coûte VRM ? » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | achats | Achats |  | Une question ? | button « Installer l’extension » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | achats | Achats |  | Une question ? | button « Relier mon compte Vinted » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | achats | Achats |  | Une question ? | button « Relier ma boîte e-mail » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | achats | Achats |  | Une question ? | button « Imprimer un bordereau » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@src) |
| ordi | achats | Achats |  | Une question ? | button « Écrire à VRM Réponse par e-mail » | feuille ouverte : « Écrire à VRM » ❌ |
| ordi | achats | Achats |  | Achats | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Achats | button « Ajouter un achat » | feuille fermée |
| ordi | achats | Achats |  | Achats | button « Retrouver un colis » | feuille ouverte : « Retrouver un colis » ❌ |
| ordi | achats | Achats |  | Achats | button « Scanner un colis arrivé » | feuille ouverte : « Arrivée d’un colis » ❌ |
| ordi | achats | Achats |  | Achats | button[radio] « Tous » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_1 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_2 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_3 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_4 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_5 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_6 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button[radio] « vendeur_7 » | feuille fermée |
| ordi | achats | Achats |  | Achats | button « Aide : Achats » | feuille ouverte : « Achats » ❌ |
| ordi | achats | Achats |  | Calculette d’achat | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Calculette d’achat | input « 60 » | focus dans un champ |
| ordi | achats | Achats |  | Calculette d’achat | input « 120 » | focus dans un champ |
| ordi | achats | Achats |  | Calculette d’achat | button[radio] « Vinted » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  | Calculette d’achat | button[radio] « Leboncoin » | état changé (aria-checked) |
| ordi | achats | Achats |  | Calculette d’achat | button[radio] « eBay » | état changé (aria-checked) |
| ordi | achats | Achats |  | Calculette d’achat | button[radio] « Vestiaire » | état changé (aria-checked) |
| ordi | achats | Achats |  | Calculette d’achat | input « 0,80 » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Relier achats et ventes | button « Libres 280 » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Déjà reliés 0 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | input « Chercher un achat : titre, taille, prix, date, vendeur… » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes | select « Compte » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes | select « Statut » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes | button « Filtres » | feuille ouverte : « Filtrer les achats » |
| ordi | achats | Achats |  | Relier achats et ventes | button « Nike achat 0 4 déc. vendeur_1 21,00 € » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Nike achat 0 4 déc. vendeur_2 21,00 € » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Nike achat 0 4 déc. vendeur_3 21,00 € » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Afficher plus · 220 restants » | message : Achat choisiVans achat 3521,00 €Changer |
| ordi | achats | Achats |  | Relier achats et ventes | button « Annonces 84 » | écran mis à jour (attributes:BUTTON.vrm-rg-filtre@aria-pressed ; childList:DIV.vrm-rg-filtres ; attributes:DIV.vrm-rg-filtres@data-glisser-filtre-cibles ; attributes:DIV.vrm-rg-filtres@data-rf-types) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Ventes 350 » | écran mis à jour (attributes:BUTTON.vrm-rg-filtre@aria-pressed ; childList:DIV.vrm-rg-filtres ; attributes:DIV.vrm-rg-filtres@data-glisser-filtre-cibles ; attributes:DIV.vrm-rg-filtres@data-rf-types) |
| ordi | achats | Achats |  | Relier achats et ventes | input « Chercher : N°, titre, taille, prix… » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes | select « Compte » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes | select « Statut » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes | button « Filtres » | feuille ouverte : « Filtrer les ventes et annonces » |
| ordi | achats | Achats |  | Relier achats et ventes | button « N°1Nike samba taille 37 Vendue · vendeur_5 · 25,00 € · vendu le 4 déc. » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « N°2Nike samba taille 37 Vendue · vendeur_7 · 25,00 € · vendu le 4 déc. » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « N°3Nike samba taille 37 Vendue · vendeur_4 · 25,00 € · vendu le 4 déc. » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes | button « Afficher plus · 374 restants » | message : Article choisiN°72Nike gazelle taille 40Annonce · Reliée ✓Ch |
| ordi | achats | Achats |  | D’où viennent ces chiffres | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Relier cet achat | button « Relier achats et ventes » | feuille fermée |
| ordi | achats | Achats |  | Relier cet achat | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Relier cet achat | button « Passer » | écran mis à jour (characterData:DIV. ; attributes:DIV.@data-relier-achat ; childList:DIV.vrm-relier-feuille-corps ; childList:DIV.vrm-relier-feuille-corps) |
| ordi | achats | Achats |  | Relier cet achat | input « Chercher une vente ou une annonce » | focus dans un champ |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « Tous les comptes ✓ » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_1 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_2 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_3 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_4 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_5 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_6 » | feuille fermée |
| ordi | achats | Achats |  | Compte | button[menuitemradio] « vendeur_7 » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Par point, puis par date ✓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Prix payé ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Prix payé ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Marque ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Marque ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Taille ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Taille ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Transporteur ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Transporteur ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Point relais ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Point relais ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Date limite ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Date limite ↑ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Commandé le ↓ » | feuille fermée |
| ordi | achats | Achats |  | Trier | button[menuitemradio] « Commandé le ↑ » | feuille fermée |
| ordi | achats | Achats |  | Filtres | button « Tout » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  | Filtres | button « 7 jours » | feuille ouverte : « Filtres · # » ❌ |
| ordi | achats | Achats |  | Filtres | button « 30 jours » | feuille ouverte : « Filtres · # » ❌ |
| ordi | achats | Achats |  |  > En livraison 140 | input « Cocher Salomon achat 2 » | état changé (checked) |
| ordi | achats | Achats |  |  > En livraison 140 | button « Actions pour Salomon achat 2 » | feuille ouverte : « Actions pour Salomon achat # » |
| ordi | achats | Achats |  |  > En livraison 140 | input « Cocher Salomon achat 2 » | état changé (checked) |
| ordi | achats | Achats |  |  > En livraison 140 | button « Actions pour Salomon achat 2 » | feuille ouverte : « Actions pour Salomon achat # » |
| ordi | achats | Achats |  |  > En livraison 140 | input « Cocher Salomon achat 2 » | état changé (checked) |
| ordi | achats | Achats |  |  > En livraison 140 | button « Actions pour Salomon achat 2 » | feuille ouverte : « Actions pour Salomon achat # » |
| ordi | achats | Achats |  |  > En livraison 140 | tr « Salomon achat 2 21,00 € · vendeur_1 En route 2 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  > En livraison 140 | tr « Salomon achat 2 21,00 € · vendeur_2 En route 2 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  > En livraison 140 | tr « Salomon achat 2 21,00 € · vendeur_3 En route 2 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  > Terminées 280 | tr « Nike achat 0 21,00 € · vendeur_1 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  > Terminées 280 | tr « Nike achat 0 21,00 € · vendeur_2 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  |  > Terminées 280 | tr « Nike achat 0 21,00 € · vendeur_3 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  | Colonnes | input « L’article reste toujours affiché » | grisé — raison dite |
| ordi | achats | Achats |  | Colonnes | input « N° » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Prix payé » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Marque » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Taille » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Transporteur · vide partout » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Point relais · vide partout » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Date limite » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Statut » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Délai de retrait · vide partout » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Code de retrait » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Commandé le » | état changé (checked) |
| ordi | achats | Achats |  | Colonnes | input « Gestes » | état changé (checked) |
| ordi | achats | Achats |  | Suivi du colis | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Suivi du colis | button « Relire maintenant » | requête partie (deux fois sur deux) |
| ordi | achats | Achats |  | Suivi du colis | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | achats | Achats |  | L’article | button « Retour vers Achat » | feuille fermée |
| ordi | achats | Achats |  | Actions pour Adidas achat # | button[menuitemradio] « Ouvrir la fiche » | feuille ouverte : « L’article » |
| ordi | achats | Achats |  | Actions pour Adidas achat # | button[menuitemradio] « Diviser cet achat » | feuille ouverte : « Diviser cet achat » |
| ordi | achats | Achats |  | Vinted | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Vinted | button « Voir 100 de plus » | écran mis à jour (childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats) |
| ordi | achats | Achats |  | Carnet des vendeurs | button « OK » | feuille fermée |
| ordi | achats | Achats |  | Ta liste de recherche | button « OK » | feuille fermée |
| ordi | achats | Achats |  | Ta liste de recherche | input « Nike » | focus dans un champ |
| ordi | achats | Achats |  | Ta liste de recherche | input « lampe vintage » | focus dans un champ |
| ordi | achats | Achats |  | Ta liste de recherche | input « 42,5 / 43 » | focus dans un champ |
| ordi | achats | Achats |  | Ta liste de recherche | input « 80 » | focus dans un champ |
| ordi | achats | Achats |  | Ta liste de recherche | button « Ajouter » | grisé — raison dite |
| ordi | achats | Achats |  | Préparer mes photos › Appareil photo | input « Choisir dans mes photos » | choix d’un fichier |
| ordi | achats | Achats |  | Préparer mes photos › Appareil photo | button « Fermer l’appareil » | feuille fermée |
| ordi | achats | Achats |  | Préparer mes photos › Appareil photo | button « Prendre la photo » | grisé — raison dite |
| ordi | achats | Achats |  | Préparer mes photos › Appareil photo | button « Terminer » | grisé — raison dite |
| ordi | achats | Achats |  | Publier ailleurs | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Publier ailleurs | input « Chercher un article par N° ou titre » | focus dans un champ |
| ordi | achats | Achats |  | Publier ailleurs | button « N°371 Nike gel-1130 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | achats | Achats |  | Publier ailleurs | button « N°370 Nike 550 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | achats | Achats |  | Publier ailleurs | button « N°369 Nike gazelle taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | achats | Achats |  | En attente de publication | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | En attente de publication | button « Nouvel article » | feuille ouverte : « Nouvel article » |
| ordi | achats | Achats |  | Ce que VRM peut faire depuis cette page › Ce qui manque | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Écrire à VRM | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Écrire à VRM | textarea « Ex. : comment relier mon deuxième compte Vinted ? » | focus dans un champ |
| ordi | achats | Achats |  | Écrire à VRM | button « Annuler » | feuille fermée |
| ordi | achats | Achats |  | Écrire à VRM | button « Envoyer » | grisé — raison dite |
| ordi | achats | Achats |  | Arrivée d’un colis | button « Fermer le scanner » | feuille fermée |
| ordi | achats | Achats |  | Arrivée d’un colis | input « N° de suivi » | focus dans un champ |
| ordi | achats | Achats |  | Arrivée d’un colis | button « OK » | grisé — raison dite |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | select « Marque » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 35 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 36 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 39 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 40 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 43 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 44 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 47 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 48 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 51 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « 52 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | input « 21 » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | input « 21 » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | input « Du » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | input « Au » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « Effacer les filtres » | grisé — raison dite |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les achats | button « Voir 280 » | feuille fermée |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « Fermer » | feuille fermée |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | select « Marque » | choix changé |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 36 14 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 37 14 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 38 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 39 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 40 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 41 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 42 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 43 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 44 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « 45 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | input « 25 » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | input « 107 » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | input « Du » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | input « Au » | focus dans un champ |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « Effacer les filtres » | grisé — raison dite |
| ordi | achats | Achats |  | Relier achats et ventes › Filtrer les ventes et annonces | button « Voir 434 » | feuille fermée |
| ordi | achats | Achats |  | Filtres · # | button « Tout » | feuille ouverte : « Filtres » ❌ |
| ordi | achats | Achats |  | Filtres · # | button « 7 jours » | déjà choisi (rien à changer) |
| ordi | achats | Achats |  | Filtres · # | button « 30 jours » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « Nike 14 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « Adidas 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « Asics 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « New Balance 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « Salomon 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « Vans 7 » | état changé (aria-pressed) |
| ordi | achats | Achats |  | Filtres · # | button « 20–50 € 49 » | état changé (aria-pressed) |

## Annonces — ordinateur 1512


273 éléments touchés · 17 champs éprouvés · 37 états (écrans, sous-pages, feuilles) · 382 rangées semblables non rejouées · 1 pas retrouvés · 4 défauts · 27 admis

### Défauts

| vue | état | élément | défaut | détail | capture |
|---|---|---|---|---|---|
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Agrandir la photo » | retour-ailleurs | feuille fermée, mais on n'est plus au même endroit : « annonces / Annonces /  / N° # › Nike samba taille # » au lieu de « annonces / Annonces /  / N° # › Publier ailleurs » |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Prix 30 € » | retour-ailleurs | feuille fermée, mais on n'est plus au même endroit : « annonces / Annonces /  / N° # › Changer le prix du N°# » au lieu de « annonces / Annonces /  / N° # › Publier ailleurs » |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Baisser le prix » | retour-ailleurs | feuille fermée, mais on n'est plus au même endroit : « annonces / Annonces /  / N° # › Changer le prix du N°# » au lieu de « annonces / Annonces /  / N° # › Publier ailleurs » |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Actions — Choisir une action » | retour-ailleurs | feuille fermée, mais on n'est plus au même endroit : « annonces / Annonces /  / N° # › Choisir une action » au lieu de « annonces / Annonces /  / N° # › Publier ailleurs » |

### Admis (avec leur raison)

- [ordi] button « Photos — Rafale, puis mise en ordre » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Publier — Sur un autre site » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Mes N° en attente Aucun pour l’instant » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [ordi] button « Écrire à VRM Réponse par e-mail » — retour-ailleurs : (4 déc., audit-site-2) « Une question ? » → « Écrire à VRM » remplace la feuille par celle du message (src/App.jsx, `ouvert.ecrire` : EcrireSupportFeuille) ; refermée, on revient à l'écran, comme « Signaler un problème » de l'aide d'écran.
- [ordi] button « Tout afficher » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Non lue 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Lue 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « En ligne 84 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Masquée 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « En pause 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Pas revue récemment 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Compte bloqué 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « À corriger 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « En attente de validation 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Refusée par Vestiaire 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Brouillon 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Vendue 350 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] input « Retirée 217 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] button « Réserver le N° » — retour-ailleurs : (4 déc., audit-site-2) « Réserver le N° » crée l'article : la feuille « Nouvel article » se ferme et le dossier « En attente » montre l'article réservé (src/enAttente/EnAttente.jsx, `onCree`) — le parcours voulu.
- [ordi] button « Ailleurs » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] button « Autre taille » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] button « Photos » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] button « Note » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] button « Certificat » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] button « Son N° » — retour-ailleurs : (4 déc., audit-site-2) La fiche d'un article, « Choisir une action » (ordinateur, src/natif/ecrans/Fiche.jsx) : feuille d'actions — Photos, Note, Certificat, Ailleurs, Autre taille, Son N° la ferment et montrent leur contenu ; refermé, on revient à la fiche.
- [ordi] input « Non lue 0 » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).
- [ordi] button « Tout afficher » — retour-ailleurs : Rejoué à la main (sonde, 23 nov.) : cocher un statut dans le menu « Statut » des tableaux garde le menu ouvert (filtre à plusieurs choix) ; le robot compte la liste filtrée qui rétrécit comme une couche fermée. « Tout afficher » remet le filtre à zéro et referme le menu (voulu).

### Tout ce qui a été touché

| vue | état | élément | effet |
|---|---|---|---|
| ordi | annonces | Annonces |  |  | button « Nouveau » | feuille ouverte : « Nouveau » |
| ordi | annonces | Annonces |  |  | button « Réduire la barre » | état changé (aria-pressed) |
| ordi | annonces | Annonces |  |  | button « Aujourd’hui » | navigation → journee |
| ordi | annonces | Annonces |  |  | button « Annonces » | déjà choisi (rien à changer) |
| ordi | annonces | Annonces |  |  | button « Ventes 70 » | navigation → ventes |
| ordi | annonces | Annonces |  |  | button « Achats » | navigation → achats |
| ordi | annonces | Annonces |  |  | button « Argent » | navigation → compta |
| ordi | annonces | Annonces |  |  | button « Stock » | navigation → garage |
| ordi | annonces | Annonces |  |  | button « Messages 21 » | navigation → messages |
| ordi | annonces | Annonces |  |  | button « Notifications » | feuille ouverte : « Notifications » |
| ordi | annonces | Annonces |  |  | button « E-mails » | navigation → emails |
| ordi | annonces | Annonces |  |  | button « Messages aux favoris » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-contenu@style ; attributes:DIV.n-ile-contenu@style) |
| ordi | annonces | Annonces |  |  | button « Automatismes » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-contenu@style ; attributes:DIV.n-ile-contenu@style) |
| ordi | annonces | Annonces |  |  | button « Brancher VRM » | navigation → extension |
| ordi | annonces | Annonces |  |  | button « Mes comptes » | navigation → adistance |
| ordi | annonces | Annonces |  |  | button « État des actions » | feuille ouverte : « Ce que VRM peut faire depuis cette page » |
| ordi | annonces | Annonces |  |  | button « Communauté » | navigation → communaute |
| ordi | annonces | Annonces |  |  | button « Mon compte 7 comptes Vinted — Paramètres » | navigation → settings |
| ordi | annonces | Annonces |  |  | button « Cacher les montants » | état changé (aria-pressed) |
| ordi | annonces | Annonces |  |  | button « Présenter » | état changé (aria-pressed) |
| ordi | annonces | Annonces |  |  | button « Scanner » | navigation → ventes |
| ordi | annonces | Annonces |  |  | button « Aide — Une question ? » | feuille ouverte : « Une question ? » |
| ordi | annonces | Annonces |  |  | button « Notifications » | feuille ouverte : « Notifications » |
| ordi | annonces | Annonces |  |  | button « Relire maintenant » | écran mis à jour (attributes:BUTTON.n-tt-bouton n-tt-bouton-icone@disabled ; attributes:BUTTON.n-tt-bouton n-tt-bouton-icone@aria-busy ; attributes:BUTTON.n-tt-bouton n-tt-bouton-icone@disabled ; attributes:BUTTON.n-tt-bouton n-tt-bouton-icone@aria-busy) |
| ordi | annonces | Annonces |  |  | input « Rechercher un article, un N°, un compte… » | focus dans un champ |
| ordi | annonces | Annonces |  |  | button « Dicter la recherche » | message : Micro refusé par le navigateur : autorise-le pour ce site (c |
| ordi | annonces | Annonces |  |  | button « Statut · 5 » | feuille ouverte : « Statut · # » |
| ordi | annonces | Annonces |  |  | button « Compte » | feuille ouverte : « Compte » |
| ordi | annonces | Annonces |  |  | button « Ancienneté » | feuille ouverte : « Ancienneté » |
| ordi | annonces | Annonces |  |  | button « Liaison » | feuille ouverte : « Liaison » |
| ordi | annonces | Annonces |  |  | button « Publier un article » | feuille ouverte : « Préparer mes photos » |
| ordi | annonces | Annonces |  |  | button « En liste » | déjà choisi (rien à changer) |
| ordi | annonces | Annonces |  |  | button « En grille » | état changé (aria-pressed) |
| ordi | annonces | Annonces |  |  | button « Colonnes » | feuille ouverte : « Colonnes » |
| ordi | annonces | Annonces |  |  | button « En attente de publication Crée l’article avant de le poster depuis ton » | feuille ouverte : « En attente de publication » |
| ordi | annonces | Annonces |  |  | input « Tout cocher » | état changé (checked) |
| ordi | annonces | Annonces |  |  | button « Site » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « N° ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « Prix ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « Date ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « Vues ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « Favoris ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | button « Statut ↕ » | écran mis à jour (attributes:SPAN.n-tt-tri-signe@data-tt-sens ; characterData:SPAN.n-tt-tri-signe ; attributes:TH.n-tt-th@aria-sort ; childList:TBODY.) |
| ordi | annonces | Annonces |  |  | input « Cocher Nike samba taille 36 » | état changé (checked) |
| ordi | annonces | Annonces |  |  | button « 30 € · Prix de « Nike samba taille 36 » » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  |  | button « Actions pour Nike samba taille 36 » | feuille ouverte : « Actions pour Nike samba taille # » |
| ordi | annonces | Annonces |  |  | input « Cocher Adidas spezial taille 37 » | état changé (checked) |
| ordi | annonces | Annonces |  |  | button « 37 € · Prix de « Adidas spezial taille 37 » » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  |  | button « Actions pour Adidas spezial taille 37 » | feuille ouverte : « Actions pour Adidas spezial taille # » |
| ordi | annonces | Annonces |  |  | button « 44 € · Prix de « Salomon air max 1 taille 38 » » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  |  | button « Actions pour Salomon air max 1 taille 38 » | feuille ouverte : « Actions pour Salomon air max # taille # » |
| ordi | annonces | Annonces |  |  | tr « Nike samba taille 36 T. 36 · Très bon état N° 365 30 € 02/12/2026 2 j  » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  |  | tr « Adidas spezial taille 37 T. 37 · Très bon état N° 358 37 € 30/11/2026  » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  |  | tr « Salomon air max 1 taille 38 T. 38 · Très bon état N° 351 44 € 28/11/20 » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Nouveau | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Nouveau | button « Photos — Rafale, puis mise en ordre » | feuille ouverte : « Appareil photo » ❌ |
| ordi | annonces | Annonces |  | Nouveau | input « Depuis mes photos — Plusieurs d’un coup » | choix d’un fichier |
| ordi | annonces | Annonces |  | Nouveau | button « Publier — Sur un autre site » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | Nouveau | button « Scanner — Un colis, un code » | navigation → ventes |
| ordi | annonces | Annonces |  | Nouveau | button « Relier — Achats et ventes » | navigation → achats |
| ordi | annonces | Annonces |  | Nouveau | button « Mes N° en attente Aucun pour l’instant » | feuille ouverte : « En attente de publication » ❌ |
| ordi | annonces | Annonces |  | Notifications | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications | button « Relire maintenant » | écran mis à jour (childList:DIV.n-page-contenu ; childList:DIV.n-tt-colle ; attributes:SPAN.n-tt-maj@data-tt-maj ; characterData:SPAN.n-tt-maj) |
| ordi | annonces | Annonces |  | Notifications | input « Rechercher dans les notifications » | focus dans un champ |
| ordi | annonces | Annonces |  | Notifications | button « Dicter la recherche » | message : Micro refusé par le navigateur : autorise-le pour ce site (c |
| ordi | annonces | Annonces |  | Notifications | button « Statut » | feuille ouverte : « Statut » |
| ordi | annonces | Annonces |  | Notifications | button « Tous les types » | feuille ouverte : « Tous les types » |
| ordi | annonces | Annonces |  | Notifications | button « Période » | feuille ouverte : « Période » |
| ordi | annonces | Annonces |  | Notifications | button « Colonnes » | feuille ouverte : « Colonnes » |
| ordi | annonces | Annonces |  | Notifications | button « Réglages des notifications » | navigation → settings |
| ordi | annonces | Annonces |  | Ce que VRM peut faire depuis cette page | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Ce que VRM peut faire depuis cette page | summary « Ce qui manque » | feuille ouverte : « Ce qui manque » |
| ordi | annonces | Annonces |  | Ce que VRM peut faire depuis cette page | button « Installer l'extension (Réglages) » | navigation → settings |
| ordi | annonces | Annonces |  | Une question ? | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Une question ? | input « Ta question, en quelques mots » | focus dans un champ |
| ordi | annonces | Annonces |  | Une question ? | button « Combien coûte VRM ? » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | annonces | Annonces |  | Une question ? | button « Installer l’extension » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | annonces | Annonces |  | Une question ? | button « Relier mon compte Vinted » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | annonces | Annonces |  | Une question ? | button « Relier ma boîte e-mail » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@data-vu) |
| ordi | annonces | Annonces |  | Une question ? | button « Imprimer un bordereau » | écran mis à jour (childList:DIV.vrm-question ; childList:DIV.n-groupe-carte ; attributes:IMG.@src ; attributes:IMG.@src) |
| ordi | annonces | Annonces |  | Une question ? | button « Écrire à VRM Réponse par e-mail » | feuille ouverte : « Écrire à VRM » ❌ |
| ordi | annonces | Annonces |  | Statut · # | input « En ligne 84 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Masquée 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « En pause 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Pas revue récemment 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Compte bloqué 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « À corriger 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « En attente de validation 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Refusée par Vestiaire 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Brouillon 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Vendue 350 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | input « Retirée 217 » | état changé (checked) |
| ordi | annonces | Annonces |  | Statut · # | button « Tout afficher » | feuille ouverte : « Statut » ❌ |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « Tous les comptes ✓ » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_1 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_2 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_3 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_4 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_5 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_6 » | feuille fermée |
| ordi | annonces | Annonces |  | Compte | button[menuitemradio] « vendeur_7 » | feuille fermée |
| ordi | annonces | Annonces |  | Ancienneté | button[menuitemradio] « Toutes les dates ✓ » | feuille fermée |
| ordi | annonces | Annonces |  | Ancienneté | button[menuitemradio] « Dorment depuis 30 j » | feuille fermée |
| ordi | annonces | Annonces |  | Ancienneté | button[menuitemradio] « Republier » | feuille fermée |
| ordi | annonces | Annonces |  | Liaison | button[menuitemradio] « Toutes ✓ » | feuille fermée |
| ordi | annonces | Annonces |  | Liaison | button[menuitemradio] « À relier » | feuille fermée |
| ordi | annonces | Annonces |  | Liaison | button[menuitemradio] « Reliées » | feuille fermée |
| ordi | annonces | Annonces |  | Liaison | button[menuitemradio] « Que sur ce site » | feuille fermée |
| ordi | annonces | Annonces |  | Préparer mes photos | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Préparer mes photos | button « Prendre » | feuille ouverte : « Appareil photo » |
| ordi | annonces | Annonces |  | Préparer mes photos | button « Choisir » | choix d’un fichier |
| ordi | annonces | Annonces |  | Préparer mes photos | input « Modèle, couleur, taille » | focus dans un champ |
| ordi | annonces | Annonces |  | Préparer mes photos | input « Sa marque » | focus dans un champ |
| ordi | annonces | Annonces |  | Préparer mes photos | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | Préparer mes photos | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | Préparer mes photos | button « Pas encore choisi » | écran mis à jour (childList:BUTTON.n-rangee-corps ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte) |
| ordi | annonces | Annonces |  | Préparer mes photos | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | Préparer mes photos | input[switch] « Marquer mes photos Reconnu tout seul sur tes annonces » | état changé (checked) |
| ordi | annonces | Annonces |  | Préparer mes photos | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | Préparer mes photos | button « Réserver le N° » | écran mis à jour (childList:DIV.n-feuille ; childList:DIV.n-feuille-corps ; childList:DIV.n-feuille-corps ; childList:DIV.n-feuille-corps) |
| ordi | annonces | Annonces |  | Colonnes | input « L’article reste toujours affiché » | grisé — raison dite |
| ordi | annonces | Annonces |  | Colonnes | input « Site » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « N° » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Prix » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Prix mini · vide partout » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Acheté · vide partout » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Bénéfice · vide partout » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Date » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Vues » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Favoris » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Place · vide partout » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Liaison · vide partout » | état changé (checked) |
| ordi | annonces | Annonces |  | Colonnes | input « Statut » | état changé (checked) |
| ordi | annonces | Annonces |  | En attente de publication | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | En attente de publication | button « Nouvel article » | feuille ouverte : « Nouvel article » |
| ordi | annonces | Annonces |  | Changer le prix du N°# | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Changer le prix du N°# | button « Vinted 30 € Format pas encore appris » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-zone@data-n-ile-feuille ; attributes:DIV.n-ile-contenu@style) |
| ordi | annonces | Annonces |  | Changer le prix du N°# | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | Actions pour Nike samba taille # | button[menuitemradio] « Relier un achat » | navigation → achats |
| ordi | annonces | Annonces |  | Actions pour Nike samba taille # | button[menuitemradio] « Ouvrir la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Actions pour Nike samba taille # | button[menuitemradio] « Prix mini accepté » | feuille ouverte : « Prix mini accepté » |
| ordi | annonces | Annonces |  | Actions pour Nike samba taille # | button[menuitemradio] « Prix d'achat » | feuille ouverte : « Prix d'achat » |
| ordi | annonces | Annonces |  | Actions pour Nike samba taille # | button[menuitemradio] « Toute la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Actions pour Adidas spezial taille # | button[menuitemradio] « Relier un achat » | navigation → achats |
| ordi | annonces | Annonces |  | Actions pour Adidas spezial taille # | button[menuitemradio] « Ouvrir la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Actions pour Adidas spezial taille # | button[menuitemradio] « Prix mini accepté » | feuille ouverte : « Prix mini accepté » |
| ordi | annonces | Annonces |  | Actions pour Adidas spezial taille # | button[menuitemradio] « Prix d'achat » | feuille ouverte : « Prix d'achat » |
| ordi | annonces | Annonces |  | Actions pour Adidas spezial taille # | button[menuitemradio] « Toute la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Actions pour Salomon air max # taille # | button[menuitemradio] « Relier un achat » | navigation → achats |
| ordi | annonces | Annonces |  | Actions pour Salomon air max # taille # | button[menuitemradio] « Ouvrir la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | Actions pour Salomon air max # taille # | button[menuitemradio] « Prix mini accepté » | feuille ouverte : « Prix mini accepté » |
| ordi | annonces | Annonces |  | Actions pour Salomon air max # taille # | button[menuitemradio] « Prix d'achat » | feuille ouverte : « Prix d'achat » |
| ordi | annonces | Annonces |  | Actions pour Salomon air max # taille # | button[menuitemradio] « Toute la fiche » | feuille ouverte : « N° # » |
| ordi | annonces | Annonces |  | N° # | button « Retour » | feuille fermée |
| ordi | annonces | Annonces |  | N° # | button « Agrandir la photo » | feuille ouverte : « Nike samba taille # » |
| ordi | annonces | Annonces |  | N° # | button « Prix 30 € » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  | N° # | button « Baisser le prix » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  | N° # | button « Actions — Choisir une action » | feuille ouverte : « Choisir une action » |
| ordi | annonces | Annonces |  | N° # | button « Prix d’achat Ajouter » | focus dans un champ |
| ordi | annonces | Annonces |  | N° # | button « Prix mini Ajouter » | focus dans un champ |
| ordi | annonces | Annonces |  | N° # | button « Place Ajouter » | navigation → garage |
| ordi | annonces | Annonces |  | N° # | a « Ouvrir Vinted » | lien externe : https://www.vinted.fr/ |
| ordi | annonces | Annonces |  | N° # | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | N° # | button « Prix · Vinted : pas disponible » | feuille ouverte : « Changer le prix du N°# » |
| ordi | annonces | Annonces |  | N° # | button « Écrire aux intéressés · Vinted : pas disponible » | feuille ouverte : « Écrire aux intéressés » |
| ordi | annonces | Annonces |  | N° # | button « Retirer ou mettre en pause · Vinted : pas disponible » | feuille ouverte : « Retirer ou mettre en pause » |
| ordi | annonces | Annonces |  | N° # | button « Republier · Vinted : pas disponible » | feuille ouverte : « Republier » |
| ordi | annonces | Annonces |  | N° # | button « Tout voir » | état changé (aria-expanded) |
| ordi | annonces | Annonces |  | Préparer mes photos › Appareil photo | input « Choisir dans mes photos » | choix d’un fichier |
| ordi | annonces | Annonces |  | Préparer mes photos › Appareil photo | button « Fermer l’appareil » | feuille fermée |
| ordi | annonces | Annonces |  | Préparer mes photos › Appareil photo | button « Prendre la photo » | grisé — raison dite |
| ordi | annonces | Annonces |  | Préparer mes photos › Appareil photo | button « Terminer » | grisé — raison dite |
| ordi | annonces | Annonces |  | Publier ailleurs | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Publier ailleurs | input « Chercher un article par N° ou titre » | focus dans un champ |
| ordi | annonces | Annonces |  | Publier ailleurs | button « N°371 Nike gel-1130 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | annonces | Annonces |  | Publier ailleurs | button « N°370 Nike 550 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | annonces | Annonces |  | Publier ailleurs | button « N°369 Nike gazelle taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| ordi | annonces | Annonces |  | Notifications › Statut | input « Non lue 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Notifications › Statut | input « Lue 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Tous les types ✓ » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Ventes » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Offres » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Messages » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Colis à poster » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Codes de retrait » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Double vente » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Tous les types | button[menuitemradio] « Rappels » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Période | button[menuitemradio] « 7 jours ✓ » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Période | button[menuitemradio] « 30 jours » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Période | button[menuitemradio] « Tout » | feuille fermée |
| ordi | annonces | Annonces |  | Notifications › Colonnes | input « L’article reste toujours affiché » | grisé — raison dite |
| ordi | annonces | Annonces |  | Notifications › Colonnes | input « Type » | état changé (checked) |
| ordi | annonces | Annonces |  | Notifications › Colonnes | input « Envoi » | état changé (checked) |
| ordi | annonces | Annonces |  | Notifications › Colonnes | input « Reçue le » | état changé (checked) |
| ordi | annonces | Annonces |  | Notifications › Colonnes | input « Statut » | état changé (checked) |
| ordi | annonces | Annonces |  | Ce que VRM peut faire depuis cette page › Ce qui manque | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Écrire à VRM | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Écrire à VRM | textarea « Ex. : comment relier mon deuxième compte Vinted ? » | focus dans un champ |
| ordi | annonces | Annonces |  | Écrire à VRM | button « Annuler » | feuille fermée |
| ordi | annonces | Annonces |  | Écrire à VRM | button « Envoyer » | grisé — raison dite |
| ordi | annonces | Annonces |  | Statut | input « En ligne 84 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Masquée 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « En pause 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Pas revue récemment 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Compte bloqué 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « À corriger 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « En attente de validation 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Refusée par Vestiaire 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Brouillon 0 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Vendue 350 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | Statut | input « Retirée 217 » | feuille ouverte : « Statut · # » ❌ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | button « Prendre » | feuille ouverte : « Appareil photo » |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | button « Choisir » | choix d’un fichier |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | input « Modèle, couleur, taille » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | input « Sa marque » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | button « Pas encore choisi » | écran mis à jour (childList:BUTTON.n-rangee-corps ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte) |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | input[switch] « Marquer mes photos Reconnu tout seul sur tes annonces » | état changé (checked) |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article | button « Réserver le N° » | feuille ouverte : « Article en attente » ❌ |
| ordi | annonces | Annonces |  | Prix mini accepté | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Prix mini accepté | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | Prix mini accepté | button « Enregistrer » | feuille fermée |
| ordi | annonces | Annonces |  | Prix d'achat | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | Prix d'achat | input « 0 » | focus dans un champ |
| ordi | annonces | Annonces |  | Prix d'achat | button « Enregistrer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Nike samba taille # | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Republier » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Ailleurs » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Dupliquer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Autre taille » | feuille ouverte : « Autre taille » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Photos » | feuille ouverte : « Photos » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Note » | feuille ouverte : « Note » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Certificat » | feuille ouverte : « Certificat » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Son N° » | feuille ouverte : « Son N° » ❌ |
| ordi | annonces | Annonces |  | N° # › Choisir une action | button « Vendu ailleurs » | focus dans un champ |
| ordi | annonces | Annonces |  | N° # › Écrire aux intéressés | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Écrire aux intéressés | summary « Pourquoi ? » | pas retrouvé |
| ordi | annonces | Annonces |  | N° # › Republier | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Republier | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | Notifications › Statut · # | input « Non lue 0 » | feuille ouverte : « Statut » ❌ |
| ordi | annonces | Annonces |  | Notifications › Statut · # | input « Lue 0 » | état changé (checked) |
| ordi | annonces | Annonces |  | Notifications › Statut · # | button « Tout afficher » | feuille ouverte : « Statut » ❌ |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article › Appareil photo | input « Choisir dans mes photos » | choix d’un fichier |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article › Appareil photo | button « Fermer l’appareil » | feuille fermée |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article › Appareil photo | button « Prendre la photo » | grisé — raison dite |
| ordi | annonces | Annonces |  | En attente de publication › Nouvel article › Appareil photo | button « Terminer » | grisé — raison dite |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Fermer » | feuille fermée |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Relier à un achat Aucun achat relié » | feuille ouverte : « Relier à un achat » |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | input « Rien d’automatique » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « OK » | écran mis à jour (childList:BUTTON.n-bouton ; attributes:BUTTON.n-bouton@aria-disabled ; attributes:BUTTON.n-bouton@aria-busy ; childList:BUTTON.n-bouton) |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Photos » | message : Aucune photo pour cet article |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Copier » | copié : Réf. VRM-372 |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « eBay » | message : Ajoute ton prix de vente : rien n’est parti |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Autres sites » | feuille ouverte : « N°# sur les autres sites » |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Créer sur Vinted dans l’extension » | grisé — raison dite |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | input « Prix de vente € » | focus dans un champ |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « Retirer de la liste » | écran mis à jour (characterData:SPAN.n-bouton-libelle ; attributes:BUTTON.n-bouton@data-n-arme) |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| ordi | annonces | Annonces |  | En attente de publication › Article en attente | button « J’ai posté » | écran mis à jour (childList:DIV.n-feuille-corps ; characterData:SPAN.n-rangee-sous-texte ; childList:DIV.n-feuille-corps ; childList:DIV.n-feuille-corps) |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Retour » | feuille fermée |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Agrandir la photo » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Prix 30 € » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Baisser le prix » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Actions — Choisir une action » | feuille ouverte : « Publier ailleurs » ❌ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Prix d’achat Ajouter » | focus dans un champ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Prix mini Ajouter » | focus dans un champ |
| ordi | annonces | Annonces |  | N° # › Publier ailleurs | button « Place Ajouter » | navigation → garage |

## Achats — téléphone 390


174 éléments touchés · 13 champs éprouvés · 27 états (écrans, sous-pages, feuilles) · 670 rangées semblables non rejouées · 0 pas retrouvés · 3 défauts · 11 admis

### Défauts

| vue | état | élément | défaut | détail | capture |
|---|---|---|---|---|---|
| tel | achats | Achats |  | Nouveau | button « Fermer » | petit | cible de 1 × 1 px au doigt (44 px attendus) |
| tel | achats | Achats |  | Nouveau | button « Fermer » | recouvert | recouvert par H2.nv-ile-titre «Nouveau» |
| tel | achats | Achats |  | Nouveau | button « Fermer » | aucun-effet | touché : rien ne change (ni écran, ni feuille, ni focus, ni requête, ni message) |

### Admis (avec leur raison)

- [tel] button « Retrouver un colis » — retour-ailleurs : (4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »).
- [tel] button « Scanner un colis arrivé » — retour-ailleurs : (4 déc., audit-site-2) La feuille « ⋯ » d'Achats au téléphone (titrée « Achats ») est une feuille d'actions : Retrouver un colis / Scanner un colis arrivé la ferment puis ouvrent le scanner ; refermé, on revient à l'écran (comme les feuilles « Actions » et « Colis »).
- [tel] button « 7 jours » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [tel] button « 30 jours » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [tel] button « Photos — Rafale, puis mise en ordre » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Publier — Sur un autre site » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Scanner — Un colis, un code » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Mes N° en attente — Aucun pour l’instant » — retour-ailleurs : (4 déc., audit-site-2) La feuille « Nouveau » (ordinateur) et l'île du « + » sont des feuilles d'actions (src/enAttente/Nouveau.jsx) : le geste choisi (Photos, Publier, En attente…) la ferme puis ouvre le sien ; refermé, on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Tout » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [tel] button « Effacer la recherche et le filtre » — retour-ailleurs : (4 déc., audit-site-2) Achats → Filtres : choisir une puce ou « Effacer » applique le filtre et referme le déroulant (la liste filtrée se voit tout de suite), comme le menu « Statut » des tableaux.
- [tel] button « Réserver le N° » — retour-ailleurs : (4 déc., audit-site-2) « Réserver le N° » crée l'article : la feuille « Nouvel article » se ferme et le dossier « En attente » montre l'article réservé (src/enAttente/EnAttente.jsx, `onCree`) — le parcours voulu.

### Tout ce qui a été touché

| vue | état | élément | effet |
|---|---|---|---|
| tel | achats | Achats |  |  | button « Scanner » | feuille ouverte : « Retrouver un colis » |
| tel | achats | Achats |  |  | button « Messages · 21 » | navigation → messages |
| tel | achats | Achats |  |  | button « Menu et compte » | navigation → menu |
| tel | achats | Achats |  |  | button « Plus d’actions » | feuille ouverte : « Achats » |
| tel | achats | Achats |  |  | button « Modifier les chiffres de la carte » | feuille ouverte : « Achats » |
| tel | achats | Achats |  |  | button « D’où viennent ces chiffres ? » | feuille ouverte : « D’où viennent ces chiffres » |
| tel | achats | Achats |  |  | button « À retirer : 0 0 À retirer » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-zone@data-n-ile-feuille ; attributes:DIV.n-ile-contenu@style) |
| tel | achats | Achats |  |  | button « Plus : fournisseurs, délai, lots » | état changé (aria-expanded) |
| tel | achats | Achats |  |  | button « 280 achats arrivés sans vente Les relier en série, un par un » | feuille ouverte : « Relier cet achat » |
| tel | achats | Achats |  |  | button « Relire maintenant » | requête partie (deux fois sur deux) |
| tel | achats | Achats |  |  | button « Choisir une action » | feuille ouverte : « Choisir une action » |
| tel | achats | Achats |  |  | input « Rechercher un achat, un N°, un code… » | focus dans un champ |
| tel | achats | Achats |  |  | button « Dicter la recherche » | message : Micro refusé par le navigateur : autorise-le pour ce site (c |
| tel | achats | Achats |  |  | button « Compte » | feuille ouverte : « Compte » |
| tel | achats | Achats |  |  | button « Trier » | feuille ouverte : « Trier » |
| tel | achats | Achats |  |  | button « Filtres » | feuille ouverte : « Filtres » |
| tel | achats | Achats |  |  | button[tab] « Toutes 560 » | déjà choisi (rien à changer) |
| tel | achats | Achats |  |  | button[tab] « Préparation 0 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « En livraison 140 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « À retirer 140 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « À valider 0 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « Terminées 280 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « Litige 0 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button[tab] « Annulées 0 » | état changé (aria-selected) |
| tel | achats | Achats |  |  | button « Adidas achat 1 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  | button « Adidas achat 1 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  | button « Adidas achat 1 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  | button « Voir les 100 suivants » | écran mis à jour (childList:DIV.n-tt-cartes-tel ; childList:DIV.n-tt-cartes-tel ; childList:DIV.n-tt-cartes-tel ; childList:DIV.n-tt-cartes-tel) |
| tel | achats | Achats |  |  | button « Voir plus — 60 affichés sur 560 » | écran mis à jour (characterData:SPAN.n-bouton-libelle) |
| tel | achats | Achats |  |  | button « Achats hors plateforme Brocante, fournisseur, main propre… » | écran mis à jour (childList:DIV. ; attributes:DIV.vrm-rangee vrm-ahp-lieux@data-defile) |
| tel | achats | Achats |  |  | button « Ajouter un achat hors plateforme » | écran mis à jour (childList:DIV. ; attributes:DIV.vrm-rangee vrm-ahp-lieux@data-defile) |
| tel | achats | Achats |  |  | button « Vinted · 560 articles pas encore revendus · depuis 40 jours en moyenne » | feuille ouverte : « Vinted » |
| tel | achats | Achats |  |  | button « Carnet des vendeurs Chez qui tu achètes, ce que ça t’a rapporté » | feuille ouverte : « Carnet des vendeurs » |
| tel | achats | Achats |  |  | button « Ta liste de recherche Modèles, tailles, prix maximum » | feuille ouverte : « Ta liste de recherche » |
| tel | achats | Achats |  |  | summary « Reçus d’achat par e-mail · 0 » | écran mis à jour (attributes:DETAILS.vrm-recus-email@open) |
| tel | achats | Achats |  |  | button « Aujourd’hui » | navigation → journee |
| tel | achats | Achats |  |  | button « Annonces » | navigation → annonces |
| tel | achats | Achats |  |  | button « Nouveau » | feuille ouverte : « Nouveau » |
| tel | achats | Achats |  |  | button « 70 Ventes 70 à faire » | navigation → ventes |
| tel | achats | Achats |  |  | button « Achats » | déjà choisi (rien à changer) |
| tel | achats | Achats |  |  | button « Argent » | navigation → compta |
| tel | achats | Achats |  |  | div « Adidas achat 1 21,00 € · vendeur_1 À retirer 3 déc. — » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  | div « Adidas achat 1 21,00 € · vendeur_2 À retirer 3 déc. — » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  | div « Adidas achat 1 21,00 € · vendeur_3 À retirer 3 déc. — » | feuille ouverte : « L’article » |
| tel | achats | Achats |  | Retrouver un colis | button « Fermer le scanner » | feuille fermée |
| tel | achats | Achats |  | Retrouver un colis | button « Rafale : scanner plusieurs colis » | état changé (aria-pressed) |
| tel | achats | Achats |  | Retrouver un colis | input « N° de suivi » | focus dans un champ |
| tel | achats | Achats |  | Retrouver un colis | button « OK » | grisé — raison dite |
| tel | achats | Achats |  | Achats | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Achats | button « Ajouter un achat » | feuille fermée |
| tel | achats | Achats |  | Achats | button « Retrouver un colis » | feuille ouverte : « Retrouver un colis » ❌ |
| tel | achats | Achats |  | Achats | button « Scanner un colis arrivé » | feuille ouverte : « Arrivée d’un colis » ❌ |
| tel | achats | Achats |  | Achats | button[radio] « Tous » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_1 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_2 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_3 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_4 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_5 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_6 » | feuille fermée |
| tel | achats | Achats |  | Achats | button[radio] « vendeur_7 » | feuille fermée |
| tel | achats | Achats |  | Achats | button « Aide : Achats » | feuille ouverte : « Achats » |
| tel | achats | Achats |  | D’où viennent ces chiffres | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Relier cet achat | button « Relier achats et ventes » | feuille fermée |
| tel | achats | Achats |  | Relier cet achat | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Relier cet achat | button « Passer » | écran mis à jour (characterData:DIV. ; attributes:DIV.@data-relier-achat ; childList:DIV.vrm-relier-feuille-corps ; childList:DIV.vrm-relier-feuille-corps) |
| tel | achats | Achats |  | Relier cet achat | input « Chercher une vente ou une annonce » | focus dans un champ |
| tel | achats | Achats |  | Choisir une action | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Relier » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Codes Aucun colis coché n’attend au point. » | grisé — raison dite |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Retiré » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Prix d’achat » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Vinted » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Exporter » | feuille fermée |
| tel | achats | Achats |  | Choisir une action | button[menuitemradio] « Masquer » | feuille fermée |
| tel | achats | Achats |  | Compte | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Compte | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « Tous les comptes ✓ » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_1 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_2 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_3 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_4 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_5 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_6 » | feuille fermée |
| tel | achats | Achats |  | Compte | button[menuitemradio] « vendeur_7 » | feuille fermée |
| tel | achats | Achats |  | Trier | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Trier | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Par point, puis par date ✓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Prix payé ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Prix payé ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Marque ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Marque ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Taille ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Taille ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Transporteur ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Transporteur ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Point relais ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Point relais ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Date limite ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Date limite ↑ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Commandé le ↓ » | feuille fermée |
| tel | achats | Achats |  | Trier | button[menuitemradio] « Commandé le ↑ » | feuille fermée |
| tel | achats | Achats |  | Filtres | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Filtres | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Filtres | button « Tout » | déjà choisi (rien à changer) |
| tel | achats | Achats |  | Filtres | button « 7 jours » | feuille ouverte : « Filtres · # » ❌ |
| tel | achats | Achats |  | Filtres | button « 30 jours » | feuille ouverte : « Filtres · # » ❌ |
| tel | achats | Achats |  |  > En livraison 140 | button « Salomon achat 2 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > En livraison 140 | button « Salomon achat 2 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > En livraison 140 | button « Salomon achat 2 » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > En livraison 140 | div « Salomon achat 2 21,00 € · vendeur_1 En route 2 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > En livraison 140 | div « Salomon achat 2 21,00 € · vendeur_2 En route 2 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > En livraison 140 | div « Salomon achat 2 21,00 € · vendeur_3 En route 2 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > Terminées 280 | div « Nike achat 0 21,00 € · vendeur_1 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > Terminées 280 | div « Nike achat 0 21,00 € · vendeur_2 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  |  > Terminées 280 | div « Nike achat 0 21,00 € · vendeur_3 Arrivé 4 déc. » | feuille ouverte : « L’article » |
| tel | achats | Achats |  | L’article | button « Retour vers Achat » | feuille fermée |
| tel | achats | Achats |  | Vinted | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Vinted | button « Voir 100 de plus » | écran mis à jour (childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats ; childList:OL.vrm-ms-achats) |
| tel | achats | Achats |  | Carnet des vendeurs | button « OK » | feuille fermée |
| tel | achats | Achats |  | Ta liste de recherche | button « OK » | feuille fermée |
| tel | achats | Achats |  | Ta liste de recherche | input « Nike » | focus dans un champ |
| tel | achats | Achats |  | Ta liste de recherche | input « lampe vintage » | focus dans un champ |
| tel | achats | Achats |  | Ta liste de recherche | input « 42,5 / 43 » | focus dans un champ |
| tel | achats | Achats |  | Ta liste de recherche | input « 80 » | focus dans un champ |
| tel | achats | Achats |  | Ta liste de recherche | button « Ajouter » | grisé — raison dite |
| tel | achats | Achats |  | Nouveau | button « Fermer » | AUCUN EFFET ❌ |
| tel | achats | Achats |  | Nouveau | button « Photos — Rafale, puis mise en ordre » | feuille ouverte : « Appareil photo » ❌ |
| tel | achats | Achats |  | Nouveau | input « Depuis mes photos — Plusieurs d’un coup » | choix d’un fichier |
| tel | achats | Achats |  | Nouveau | button « Publier — Sur un autre site » | feuille ouverte : « Publier ailleurs » ❌ |
| tel | achats | Achats |  | Nouveau | button « Scanner — Un colis, un code » | feuille ouverte : « Retrouver un colis » ❌ |
| tel | achats | Achats |  | Nouveau | button « Relier — Achats et ventes » | feuille fermée |
| tel | achats | Achats |  | Nouveau | button « Mes N° en attente — Aucun pour l’instant » | feuille ouverte : « En attente de publication » ❌ |
| tel | achats | Achats |  | Arrivée d’un colis | button « Fermer le scanner » | feuille fermée |
| tel | achats | Achats |  | Arrivée d’un colis | input « N° de suivi » | focus dans un champ |
| tel | achats | Achats |  | Arrivée d’un colis | button « OK » | grisé — raison dite |
| tel | achats | Achats |  | Filtres · # | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Filtres · # | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Filtres · # | button « Tout » | feuille ouverte : « Filtres » ❌ |
| tel | achats | Achats |  | Filtres · # | button « 7 jours » | déjà choisi (rien à changer) |
| tel | achats | Achats |  | Filtres · # | button « 30 jours » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Nike 14 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Adidas 7 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Asics 7 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « New Balance 7 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Salomon 7 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Vans 7 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « 20–50 € 49 » | état changé (aria-pressed) |
| tel | achats | Achats |  | Filtres · # | button « Effacer la recherche et le filtre » | feuille ouverte : « Filtres » ❌ |
| tel | achats | Achats |  | Préparer mes photos › Appareil photo | input « Choisir dans mes photos » | choix d’un fichier |
| tel | achats | Achats |  | Préparer mes photos › Appareil photo | button « Fermer l’appareil » | feuille fermée |
| tel | achats | Achats |  | Préparer mes photos › Appareil photo | button « Prendre la photo » | grisé — raison dite |
| tel | achats | Achats |  | Préparer mes photos › Appareil photo | button « Terminer » | grisé — raison dite |
| tel | achats | Achats |  | Publier ailleurs | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | Publier ailleurs | input « Chercher un article par N° ou titre » | focus dans un champ |
| tel | achats | Achats |  | Publier ailleurs | button « N°371 Nike gel-1130 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| tel | achats | Achats |  | Publier ailleurs | button « N°370 Nike 550 taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| tel | achats | Achats |  | Publier ailleurs | button « N°369 Nike gazelle taille 36 30 € » | écran mis à jour (childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:HEADER.vrm-ao-tete ; childList:DIV.vrm-ao-feuille vrm-pa-feuille ; childList:DIV.vrm-ao-feuille vrm-pa-feuille) |
| tel | achats | Achats |  | En attente de publication | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | En attente de publication | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | En attente de publication | button « Nouvel article » | feuille ouverte : « Nouvel article » |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Fermer » | feuille fermée |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Prendre » | feuille ouverte : « Appareil photo » |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Choisir » | choix d’un fichier |
| tel | achats | Achats |  | En attente de publication › Nouvel article | input « Modèle, couleur, taille » | focus dans un champ |
| tel | achats | Achats |  | En attente de publication › Nouvel article | input « Sa marque » | focus dans un champ |
| tel | achats | Achats |  | En attente de publication › Nouvel article | input « 0 » | focus dans un champ |
| tel | achats | Achats |  | En attente de publication › Nouvel article | input « 0 » | focus dans un champ |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Pas encore choisi » | écran mis à jour (childList:BUTTON.n-rangee-corps ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte ; childList:DIV.n-groupe-carte) |
| tel | achats | Achats |  | En attente de publication › Nouvel article | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| tel | achats | Achats |  | En attente de publication › Nouvel article | input[switch] « Marquer mes photos Reconnu tout seul sur tes annonces » | état changé (checked) |
| tel | achats | Achats |  | En attente de publication › Nouvel article | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| tel | achats | Achats |  | En attente de publication › Nouvel article | button « Réserver le N° » | feuille ouverte : « Article en attente » ❌ |

## Annonces — téléphone 390


303 éléments touchés · 1 champs éprouvés · 22 états (écrans, sous-pages, feuilles) · 0 rangées semblables non rejouées · 0 pas retrouvés · 0 défauts · 89 admis

### Défauts

| vue | état | élément | défaut | détail | capture |
|---|---|---|---|---|---|

### Admis (avec leur raison)

- [tel] button « Nouvel article » — retour-ailleurs : Les feuilles « Actions » d'Annonces et « Colis » de Ventes (menu « … ») sont des feuilles d'actions : le geste choisi les ferme et ouvre le sien ; on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Avancé 8 » — retour-ailleurs : Les feuilles « Actions » d'Annonces et « Colis » de Ventes (menu « … ») sont des feuilles d'actions : le geste choisi les ferme et ouvre le sien ; on revient à l'écran, pas au menu (comme sur iOS).
- [tel] button « Virgule » — aucun-effet : Pavé numérique de « Compléter » : un « 0 » en tête, une 2ᵉ virgule et « ⌫ » sur un montant vide ne changent rien, comme sur toute calculette (les autres touches écrivent).
- [tel] button « 0 » — aucun-effet : Pavé numérique de « Compléter » : un « 0 » en tête, une 2ᵉ virgule et « ⌫ » sur un montant vide ne changent rien, comme sur toute calculette (les autres touches écrivent).
- [tel] button « Effacer » — aucun-effet : Pavé numérique de « Compléter » : un « 0 » en tête, une 2ᵉ virgule et « ⌫ » sur un montant vide ne changent rien, comme sur toute calculette (les autres touches écrivent).
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Republier à la main » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier ailleurs… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Publier sur… » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Changer le prix (tous ses sites) » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix mini accepté » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Prix d'achat » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.
- [tel] button « Toute la fiche » — retour-ailleurs : La feuille « Gestes » d'une annonce ou d'une vente (« N°… · titre », ouverte par « … ») est une feuille d'actions : le geste choisi (Republier, Relier, Prix…) la ferme et ouvre le sien ; refermé, on revient à la liste.

### Tout ce qui a été touché

| vue | état | élément | effet |
|---|---|---|---|
| tel | annonces | Annonces |  |  | button « Scanner » | navigation → ventes |
| tel | annonces | Annonces |  |  | button « Messages · 21 » | navigation → messages |
| tel | annonces | Annonces |  |  | button « Menu et compte » | navigation → menu |
| tel | annonces | Annonces |  |  | input « Chercher une annonce » | focus dans un champ |
| tel | annonces | Annonces |  |  | button « Dicter la recherche » | message : Micro refusé par le navigateur : autorise-le pour ce site (c |
| tel | annonces | Annonces |  |  | button « Actions » | feuille ouverte : « Actions » |
| tel | annonces | Annonces |  |  | button[radio] « En ligne · 94 » | déjà choisi (rien à changer) |
| tel | annonces | Annonces |  |  | button[radio] « À publier · 0 » | état changé (aria-checked) |
| tel | annonces | Annonces |  |  | button[radio] « Dorment · 10 » | état changé (aria-checked) |
| tel | annonces | Annonces |  |  | button[radio] « Republier · 10 » | état changé (aria-checked) |
| tel | annonces | Annonces |  |  | button « Plus récentes » | feuille ouverte : « Trier » |
| tel | annonces | Annonces |  |  | button « V vendeur_2 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_3 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_1 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_4 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_5 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_6 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « V vendeur_7 » | état changé (aria-pressed) |
| tel | annonces | Annonces |  |  | button « 94 à régler · 94 prix d’achat à compléter » | feuille ouverte : « # sur # · Prix d’achat » |
| tel | annonces | Annonces |  |  | button « Relire maintenant » | écran mis à jour (attributes:BUTTON.n-bouton-icone-seule n-ad-rafr@aria-disabled ; attributes:BUTTON.n-bouton-icone-seule n-ad-rafr@aria-busy ; attributes:BUTTON.n-bouton-icone-seule n-ad-rafr@aria-disabled ; attributes:BUTTON.n-bouton-icone-seule n-ad-rafr@aria-busy) |
| tel | annonces | Annonces |  |  | button « En attente de publication Crée l’article avant de le poster depuis ton » | feuille ouverte : « En attente de publication » |
| tel | annonces | Annonces |  |  | button « V vendeur_2 · 17 · Vinted · 17 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike spezial taille 36 30 € N°376 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike spezial taille 36 » » | feuille ouverte : « N°# · Nike spezial taille # » |
| tel | annonces | Annonces |  |  | button « Adidas air max 1 taille 37 37 € N°369 1 11 4 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Adidas air max 1 taille 37 » » | feuille ouverte : « N°# · Adidas air max # taille # » |
| tel | annonces | Annonces |  |  | button « Salomon xt-6 taille 38 44 € N°362 2 12 6 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Salomon xt-6 taille 38 » » | feuille ouverte : « N°# · Salomon xt-# taille # » |
| tel | annonces | Annonces |  |  | button « New Balance gazelle taille 39 51 € N°355 3 13 8 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « New Balance gazelle taille 39 » » | feuille ouverte : « N°# · New Balance gazelle taille # » |
| tel | annonces | Annonces |  |  | button « Asics 550 taille 40 58 € N°348 4 14 10 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Asics 550 taille 40 » » | feuille ouverte : « N°# · Asics # taille # » |
| tel | annonces | Annonces |  |  | button « Vans gel-1130 taille 41 65 € N°341 0 15 12 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Vans gel-1130 taille 41 » » | feuille ouverte : « N°# · Vans gel-# taille # » |
| tel | annonces | Annonces |  |  | button « Nike old skool taille 42 72 € N°334 1 16 14 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike old skool taille 42 » » | feuille ouverte : « N°# · Nike old skool taille # » |
| tel | annonces | Annonces |  |  | button « Adidas samba taille 43 79 € N°327 2 17 16 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Adidas samba taille 43 » » | feuille ouverte : « N°# · Adidas samba taille # » |
| tel | annonces | Annonces |  |  | button « Salomon spezial taille 44 86 € N°320 3 18 18 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Salomon spezial taille 44 » » | feuille ouverte : « N°# · Salomon spezial taille # » |
| tel | annonces | Annonces |  |  | button « New Balance air max 1 taille 45 93 € N°313 4 19 20 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « New Balance air max 1 taille 45 » » | feuille ouverte : « N°# · New Balance air max # taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_3 · 17 · Vinted · 17 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike air max 1 taille 36 30 € N°377 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike air max 1 taille 36 » » | feuille ouverte : « N°# · Nike air max # taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_1 · 12 · Vinted · 12 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike samba taille 36 30 € N°375 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike samba taille 36 » » | feuille ouverte : « N°# · Nike samba taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_4 · 12 · Vinted · 12 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike xt-6 taille 36 30 € N°378 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike xt-6 taille 36 » » | feuille ouverte : « N°# · Nike xt-# taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_5 · 12 · Vinted · 12 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike gazelle taille 36 30 € N°379 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike gazelle taille 36 » » | feuille ouverte : « N°# · Nike gazelle taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_6 · 12 · Vinted · 12 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike 550 taille 36 30 € N°380 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike 550 taille 36 » » | feuille ouverte : « N°# · Nike # taille # » |
| tel | annonces | Annonces |  |  | button « V vendeur_7 · 12 · Vinted · 12 annonces Lecture seule » | état changé (aria-expanded) |
| tel | annonces | Annonces |  |  | button « Nike gel-1130 taille 36 30 € N°381 0 10 2 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  | button « Gestes de « Nike gel-1130 taille 36 » » | feuille ouverte : « N°# · Nike gel-# taille # » |
| tel | annonces | Annonces |  |  | button « Aujourd’hui » | navigation → journee |
| tel | annonces | Annonces |  |  | button « Annonces » | déjà choisi (rien à changer) |
| tel | annonces | Annonces |  |  | button « Nouveau » | feuille ouverte : « Nouveau » |
| tel | annonces | Annonces |  |  | button « 70 Ventes 70 à faire » | navigation → ventes |
| tel | annonces | Annonces |  |  | button « Achats » | navigation → achats |
| tel | annonces | Annonces |  |  | button « Argent » | navigation → compta |
| tel | annonces | Annonces |  | Actions | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | Actions | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | Actions | button « Nouvel article » | feuille ouverte : « Préparer mes photos » ❌ |
| tel | annonces | Annonces |  | Actions | button « Autre site » | feuille fermée |
| tel | annonces | Annonces |  | Actions | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | Actions | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | Actions | button « Avancé 8 » | feuille ouverte : « Avancé » ❌ |
| tel | annonces | Annonces |  | Actions | button « Affichage Liste » | feuille fermée |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Articles qui dorment — 24 articles · plus de 21 j » | feuille ouverte : « Articles qui dorment » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Adidas 550 taille 37 37 € N°294 1 11 41 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Gestes de « Adidas 550 taille 37 » » | feuille ouverte : « N°# · Adidas # taille # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Vans spezial taille 41 65 € N°292 0 15 45 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Gestes de « Vans spezial taille 41 » » | feuille ouverte : « N°# · Vans spezial taille # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Asics gel-1130 taille 36 100 € N°288 0 20 50 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Gestes de « Asics gel-1130 taille 36 » » | feuille ouverte : « N°# · Asics gel-# taille # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Adidas gel-1130 taille 37 37 € N°295 1 11 41 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Gestes de « Adidas gel-1130 taille 37 » » | feuille ouverte : « N°# · Adidas gel-# taille # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Vans air max 1 taille 41 65 € N°293 0 15 45 j » | feuille ouverte : « N° # » |
| tel | annonces | Annonces |  |  > Dorment · 10 | button « Gestes de « Vans air max 1 taille 41 » » | feuille ouverte : « N°# · Vans air max # taille # » |
| tel | annonces | Annonces |  |  > Republier · 10 | button « Les plus endormies d’abord · en ligne depuis 30 j ou plus · 10 par jou » | feuille ouverte : « À republier en priorité » |
| tel | annonces | Annonces |  |  > Republier · 10 | button « Tout sélectionner » | écran mis à jour (characterData:SPAN.n-bouton-libelle ; attributes:DIV.n-rangee@data-prio-coche ; attributes:DIV.n-rangee@data-prio-coche ; attributes:DIV.n-rangee@data-prio-coche) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Asics gel-1130 taille 36 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Vans spezial taille 41 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Nike gazelle taille 36 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Nike air max 1 taille 42 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Adidas 550 taille 37 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Asics old skool taille 36 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Vans air max 1 taille 41 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Nike 550 taille 36 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Nike xt-6 taille 42 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | input « Adidas gel-1130 taille 37 » | état changé (checked) |
| tel | annonces | Annonces |  |  > Republier · 10 | button « Republier 5 annonces » | écran mis à jour (childList:DIV.n-ile-zone ; attributes:DIV.n-ile-zone@data-n-ile-n ; attributes:DIV.n-ile-contenu@style ; attributes:DIV.n-ile-contenu@style) |
| tel | annonces | Annonces |  | Trier | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Plus récentes » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Prix décroissant » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Prix croissant » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Plus vues » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Plus de favoris » | feuille fermée |
| tel | annonces | Annonces |  | Trier | button « Les plus anciennes » | feuille fermée |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Retour » | feuille fermée |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Revoir la réponse précédente » | grisé — raison dite |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Ce qui reste » | feuille ouverte : « Ce qui reste » |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 1 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 2 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 3 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 4 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 5 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 6 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 7 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 8 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 9 » | écran mis à jour (characterData:SPAN.vrm-cp-affiche-n ; attributes:DIV.vrm-cp-affiche@data-cp-affiche ; childList:SPAN.n-bouton-bloc n-bouton-bloc-la ; attributes:BUTTON.n-bouton@aria-disabled) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Virgule » | AUCUN EFFET ❌ |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « 0 » | AUCUN EFFET ❌ |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Effacer » | AUCUN EFFET ❌ |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Autre achat » | feuille ouverte : « Relier un achat » |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Je ne sais plus » | écran mis à jour (characterData:H1.n-barre-centre ; attributes:BUTTON.n-bouton-icone-seule@aria-disabled ; attributes:PROGRESS.vrm-cp-avance@value ; childList:DIV.vrm-cp-scene) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « Plus tard » | écran mis à jour (characterData:H1.n-barre-centre ; attributes:PROGRESS.vrm-cp-avance@value ; childList:DIV.vrm-cp-scene ; attributes:DIV.vrm-cp-question@data-cp-question) |
| tel | annonces | Annonces |  | # sur # · Prix d’achat | button « OK » | grisé — raison dite |
| tel | annonces | Annonces |  | En attente de publication | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | En attente de publication | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | En attente de publication | button « Nouvel article » | feuille ouverte : « Nouvel article » |
| tel | annonces | Annonces |  | N° # | button « Retour » | feuille fermée |
| tel | annonces | Annonces |  | N° # | button « Agrandir la photo » | feuille ouverte : « Nike spezial taille # » |
| tel | annonces | Annonces |  | N° # | button « Prix 30 € » | feuille ouverte : « Changer le prix du N°# » |
| tel | annonces | Annonces |  | N° # | button « Baisser le prix » | feuille ouverte : « Changer le prix du N°# » |
| tel | annonces | Annonces |  | N° # | button « Actions — Choisir une action » | feuille ouverte : « Choisir une action » |
| tel | annonces | Annonces |  | N° # | button « Prix d’achat Ajouter » | focus dans un champ |
| tel | annonces | Annonces |  | N° # | button « Prix mini Ajouter » | focus dans un champ |
| tel | annonces | Annonces |  | N° # | button « Place Ajouter » | navigation → garage |
| tel | annonces | Annonces |  | N° # | a « Ouvrir Vinted » | lien externe : https://www.vinted.fr/ |
| tel | annonces | Annonces |  | N° # | summary « Pourquoi ? » | écran mis à jour (attributes:DETAILS.n-pourquoi@open) |
| tel | annonces | Annonces |  | N° # | button « Prix · Vinted : pas disponible » | feuille ouverte : « Changer le prix du N°# » |
| tel | annonces | Annonces |  | N° # | button « Écrire aux intéressés · Vinted : pas disponible » | feuille ouverte : « Écrire aux intéressés » |
| tel | annonces | Annonces |  | N° # | button « Retirer ou mettre en pause · Vinted : pas disponible » | feuille ouverte : « Retirer ou mettre en pause » |
| tel | annonces | Annonces |  | N° # | button « Republier · Vinted : pas disponible » | feuille ouverte : « Republier » |
| tel | annonces | Annonces |  | N° # | button « Tout voir » | état changé (aria-expanded) |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Nike spezial taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas air max # taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon xt-# taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance gazelle taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Asics # taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Vans gel-# taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Nike old skool taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Adidas samba taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Salomon spezial taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · New Balance air max # taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Nike air max # taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Republier » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Republier à la main » | feuille ouverte : « Republier à la main » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Mettre en brouillon » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Baisser le prix » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Publier ailleurs… » | feuille ouverte : « Publier partout » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Publier sur… » | feuille ouverte : « Publier sur… » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Changer le prix (tous ses sites) » | feuille ouverte : « Changer le prix du N°# » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Prix mini accepté » | feuille ouverte : « Prix mini accepté » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Prix d'achat » | feuille ouverte : « Prix d'achat » ❌ |
| tel | annonces | Annonces |  | N°# · Nike samba taille # | button « Toute la fiche » | feuille ouverte : « N° # » ❌ |
| tel | annonces | Annonces |  | N°# · Nike xt-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike xt-# taille # | button « Fermer » | feuille fermée |
| tel | annonces | Annonces |  | N°# · Nike xt-# taille # | button « Relier un achat » | navigation → achats |
| tel | annonces | Annonces |  | N°# · Nike xt-# taille # | button « Republier » | feuille fermée |