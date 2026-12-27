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

## Rapport de l'Observateur (26 déc., 17 h 03 – 17 h 44 UTC) : ce qui est prouvé, ce qui est changé (5.806)
- Sur vinted.com l'API est servie par `api.www.vinted.com` ; VRM appelait `api.vinted.com` ⇒ 403 ⇒ pause et 24 h de prudence : rien n'était plus lu. VRM suit désormais l'hôte et les en-têtes de la PAGE (`<hote-api-regle>`, `<hote-api-page-regle>`), sur chaque domaine.
- Commandes : la liste `escrow-orders` une fois, puis le détail. Boîte : `next_cursor`, 12 pages. Cloche : `/inbox-notifications/v1/notifications`, par requête.
- Les conversations de la nouvelle messagerie n'étaient JAMAIS gardées (seule leur forme) : ramenées à la forme de VRM (`<fil-messagerie-regle>`), non lues lues seules (5 par visite), un fil ouvert dans le panneau lu s'il manque.
- Panneau ouvert sur Vinted ⇒ même visite que charger une page (`<lecture-seule-regle>`).
- Absent du rapport : accepter ou refuser une offre, une photo dans une conversation.

## Ses captures de 18 h 14 – 18 h 44 (l'outil de référence) : à reprendre en noir
- « Tâches N » en bas à droite : deux ronds par article (brouillon, mise en ligne), l'étape en clair (« Envoi de la photo 14/15 », « Après 4 brouillons », « Après 2 publications », « Fait »), barre 11/19, filtre par statut avec son nombre, « Annuler les N en attente » puis « Effacer les N terminées ».
- « Modifier » : tiroir à droite, photos en grille avec × et « Ajouter », une ligne par champ (titre 70/100, description 467/2000, prix, catégorie, marque, taille, état, couleur), Annuler · Enregistrer.

## Ses demandes de 18 h 10 UTC (message)
- « Je veux que ça soit carré […] j'adore le design comme ça » (ses captures de l'outil de référence) : modèle pour toute l'app à l'ordinateur.
- Colonne de l'ordinateur : Messages et Favoris hors du groupe général (déjà sous chaque site) ; E-mails et Stock restent ; Leboncoin et Vestiaire retirés « sur l'ordi pour l'instant ».
- BUG : eBay › Commandes montrait les commandes Vinted. eBay entier à refondre dans le style de VRM (« des écritures moches »).
- L'outil de référence : environ 6 000 utilisateurs affichés sur le Chrome Web Store (recherche du 26 déc.).

## Rapports de 18 h 17 et 18 h 19 UTC : SES gestes sur sa page, puis les mêmes par l'outil de référence (identiques)
- Accepter / refuser : `PUT www…/api/v2/transactions/{tx}/offer_requests/{oid}/accept|reject`, sans corps, en-têtes `x-csrf-token, x-anon-id, locale`. Offre et contre-offre : `POST …/transactions/{tx}/offers {offer:{currency, price}}`.
- Photo : `POST www…/api/v2/photos` (`photo[type]`, `photo[file]`, PAS de `temp_uuid`), puis `replies {content:null, is_personal_data_sharing_check_skipped, photo_temp_uuids:[uuid rendu]}`.
- Ouvrir un fil : conversation, transaction, `user_feedbacks/summary`. Après un geste : la conversation et la boîte relues.
- Dans VRM (5.806) : `<message-requete-regle>` (`messageParRequete`, `offreParRequete`) ; uuid du fil pas su ⇒ l'ancien chemin par l'interface. Audit : `audit-hote-api-26dec`.
- « Abonnements » (comptes suivis) : Julien n'en veut pas.


## « Modifier » en tiroir et favoris en tableau (branche `claude/ro-modifier`, ordinateur seul)
- App : `src/agir/ModifierTiroir.jsx` (dessin) + `ModifierAnnonces.jsx` (valeurs, gardes, envoi inchangés) ; CSS `src/natif/refonte-modifier.css`. L'article reste entouré derrière (`data-vmo-ouverte`). Le téléphone garde sa feuille.
- Panneau : bouton « Modifier » (une annonce choisie) ⇒ `modifierLire` (la page « Modifier » lue chez Vinted) puis `modifierCarte` ⇒ `modifierAnnonceVinted`, toutes ses gardes. Aucune règle neuve (`audit-modifier-tiroir`, `--prouve`).
- Modifiable : titre, description, prix, taille, couleurs (liste lue), UNE photo retirée par enregistrement (jamais la première). Catégorie, marque, état : du texte. « Ajouter une photo » : l'extension ne sait pas le faire, donc pas montré.
- Favoris : `src/messages/FavorisTableau.jsx` (app), `favorisGrandHtml` (panneau) : phrase, statut, reçue le, « ⋯ », période, barre flottante. Les mots d'état restent « Pas encore écrit / contacté », « Envoyé 18:04 » : « Répondu » serait faux (c'est nous qui écrivons).
- Quota du Gratuit plus petit que le choix : avant, refus ENTIER (`refusSerieOffre`, choix de session du 21 déc., aucune phrase de Julien) ; le panneau demande « Continuer avec N ? », garde les N plus récents et rouvre la même confirmation ; le fond et le serveur comptent comme avant.
- ⚠️ Deux `function` du même nom dans `vrm-badge.js` : la dernière gagne sans erreur (`node --check` muet). Chercher le nom avant d'en créer un.
