# 26 déc. (soir) — refonte appliquée, et « on remplace notre captation »

## Ses décisions (ses mots)
- Maquette de l'ordinateur VALIDÉE (« Vas-y applique tout c'est parfait », « on ne doit pas perdre de fonctionnalités ») ; Ma journée sur iPhone : « ne soit pas changer ».
- « Tu vois des écritures en vrac, je veux pas, tout doit être carré » : aucun texte ni bouton hors d'un cadre, une ligne par réglage.
- La surbrillance « Nouveau » reste (le nouveau style l'effaçait dans les tableaux : remise dans la couche `vrm-ordi` et dans le panneau).
- Statistiques et camemberts : TOUS gardés, seul le dessin change ; vraies couleurs, légende en petits carrés (couleur · nom · valeur · %).
- Comptes : vignettes carrées avec la vraie photo de profil, le compte connecté en lumière (panneau : `photocomptes`, `.cpt9-*`).
- Achats › À retirer : cartes photo côte à côte par point relais, avec la carte (maquette « Super U » du 25 déc.).
- **CAPTATION ET ACTIONS VINTED : « on va juste remplacer ce qu'on fait par » la méthode de l'outil de référence (Vintex)** — « à part tout ce qui est filigrane, tout ce qui est lecture ». Tout depuis **vinted.fr** ; Vinted allumé + panneau ouvert suffisent ; « toutes les choses qui font qu'on doit aller dans l'onglet […] tu dois l'enlever ». Messages classiques lus EN ENTIER (questions, offres), à part des messages aux favoris. Un changement d'adresse chez Vinted ne doit plus demander une nouvelle version (table de routes SIGNÉE : `configDistante`, `<reapprendre-regle>`).
- La source : le rapport de VRM Observateur (il rejoue tous les gestes ce soir). Limite connue : les requêtes parties du FOND d'une autre extension ne se voient pas.

## Mesuré en production (26 déc., 16 h 50 UTC)
- eBay : commandes, messages, annonces relus le jour même. IA de publication eBay codée (`src/ebay/publierIa/`), clé et palier payant posés ; `vrm_ia_banc` VIDE ⇒ fermée aux clients tant que le test de l'Administration n'a pas tourné. `EBAY_JETON_CLE` toujours absente de Vercel.
- Vinted : boîte et cloche lues pour la dernière fois le 21 déc., ventes le 24 — 5.805.0 pas encore vue à l'œuvre.
- Filigrane après une republication à la main : 5 audits verts (reconnu-filigrane 29, repub-reconnu 38, republier-main 64…). Reconnaît une photo SORTIE DE VRM, jamais une photo sans marque.

## Phrases du panneau à faire disparaître (elles demandent d'ouvrir une page)
`vrm-ui.js` : m_aucun, tc_pas_lu_note, rr_pas_lu, os_c_boite, md_c_*, vf_court_canal ; `vrm-badge.js` : favoris « ouvre la cloche », ventes « ouvre une fois la page de tes ventes », dressing_absent/ancien ;
`background.js` : PHRASE_BOITE_INCONNUE, 6079 (cloche), 25946 (brouillon), 29414 (catégories), 37533 (coffre), 51289 (bordereau), 56389 (fil), 62893/62980 (compte, commandes), 73544 (marques), 79608 (article). Chacune = une lecture que VRM doit faire seul.

## Vu sur sa capture de l'outil de référence (18 h 04)
- L'outil s'ouvre dans SA PROPRE FENÊTRE ; la page Vinted reste ouverte à côté et porte une pastille « connecté » (point vert).
- Un message envoyé depuis cette fenêtre devient une TÂCHE : la même liste « Tâches » s'affiche dans la fenêtre ET sur la page Vinted (photo, pseudo, « Message · compte », « Fait » en vert, filtre par statut, « Effacer N terminée »).
- Donc : la fenêtre COMMANDE, l'onglet vinted.fr EXÉCUTE. À reprendre pour VRM : une seule liste de tâches, la même aux deux endroits, avec le vrai résultat.
- Messages : « Non lus · N », avis et note de l'acheteur, article et total acheteur en tête, pièce jointe.
