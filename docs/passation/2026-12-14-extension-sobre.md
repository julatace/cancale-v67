# 14 déc. — L'extension simple et sobre (ext. 5.646.0)

Julien : « fais ça aussi pour l'extension, elle doit être simple et sobre ». Présentation seulement : aucun garde-fou,
aucune logique d'action touchés (CLAUDE.md §3).

Mesuré d'abord (banc `scripts/bancs/extension-sobre.cjs`, vrai panneau + vrai fond, 390/1512, sombre/clair) : la palette
était déjà celle du v4 (page #0B0B0D, cartes #17171A ; clair #F2F2F4), aucune couleur vive, toutes les commandes à 44 px,
un plein par écran. Restaient des incohérences :

| | avant (5.645.0) | après (5.646.0) |
|---|---|---|
| Accueil, 1re visite | « Depuis ta dernière visite » sous-titré « Les dernières 24 heures » | titre « Les dernières 24 heures », sans sous-titre |
| Reste à capter | « Tes achats Vinted · jamais lues » | « jamais lus » (accord par famille, fr/es/it) |
| Accueil du panneau | second bloc « Capté depuis ta dernière visite » vide (« — ») sous le premier | caché quand il n'a rien |
| Ventes (table) | colonne Bordereau « Déjà parti / Commande finie / Annulée » = la colonne Statut | « — » (raison au survol) ; « Pas encore de bordereau » reste (bancs du 20 nov.) |
| Ventes | « 5 commande(s) » sous « Toutes 5 » | écrit seulement quand une recherche ou le menu Statut réduit la liste |
| Messages | « Fil pas encore lu par VRM : ouvre la conversation une fois » sur chaque rangée | « Pas encore lu par VRM » + le geste UNE fois en tête |
| Messages | « Touche une conversation dans la liste pour la voir ici. » (10 mots) | « Touche une conversation pour la lire ici. » |
| Paramètres | rangée « Garde du prix : bloquer une baisse de plus de 40 % » | « Garde du prix » ; dans sa page « Bloquer une baisse de plus de » + curseur, la note sous « Pourquoi ? » |
| Barre latérale (Leboncoin) | titre « Leboncoin » sans aucune page dessous | titre montré seulement s'il a une page |

Preuve : sur 5.645.0 (`BANC_EXT=<git archive>`), 38 rouges en sombre ; mutations (titre de la 1re visite, colonne
Bordereau) ⇒ rouges ; 5.646.0 vert.

Restent (pas changés, pourquoi) : le menu « Statut » des Ventes recoupe les filtres (il garde Livrée/Annulée/Pas su,
absents des filtres) ; « Rythme normal : 50/h » et « 0/50 cette heure » sur l'Accueil ; « Bordereau à créer » +
« Pas encore de bordereau » (exigé par `grand-panneau`/`panneau-persistant`).
