# 11 déc. 2026 (soir) — Audit de cohérence des données (lecture seule) + inventaire Vestiaire

Julien : « je veux un audit vraiment parfait qui scrute chaque donnée de VRM pour voir si tout est cohérent » ;
« avant d'afficher une donnée, l'app doit se demander si elle est vraie et si elle n'est pas au mauvais endroit ».
Aucune écriture en base. Requêtes SQL en lecture seule, projections scalaires. Vendeur : 16 378 lignes, 53 Mo.

## A. Ce qui est GRAVE (données fausses possibles à l'écran)

| # | constat (mesuré) | effet | piste |
|---|---|---|---|
| A1 | **vendeurx_j** (2 013 ventes) : liste des ventes pas relue depuis le **21 nov.** ; vendeurx_h et vendeurx_f depuis le 23 nov. ; vendeurx_d depuis le 18 nov. | ses ventes à envoyer ne viennent que des e-mails (vente / bordereau) ; un départ, une annulation ne se voient que par d'autres preuves | `historique-colis-retraits.md` (7 déc. : « la liste des ventes ne répond plus (404) ») — à rouvrir : pourquoi la lecture de la liste échoue |
| A2 | Écran « 2 à envoyer » vs **5** dans la base (n° 300, 297, 280, 250, Spezial verte 39,5 de vendeurx_a). L'app elle-même a publié `widget_stats.aExpedier.n = 5` à 17 h 28 | l'écart vient de l'affichage (filtre, moment, onglet), pas du calcul de fond | en attente de la capture de Julien (n° des 2 paires) |
| A3 | Capture vendeurx_b de 17 h 31 : la vente 25090145006 n'a **plus** `transaction_user_status` (texte FR « Bordereau envoyé au vendeur ») ; 1 cas aussi chez vendeurx_e (« Transaction suspendue ») | la règle `aExpedier` retombe sur le TEXTE ; tient aujourd'hui, mais c'est une forme de liste différente (mélange de sources ?) | chercher quelle écriture de l'extension produit ces lignes sans champ machine |
| A4 | N° portés par deux articles DIFFÉRENTS dans les fiches : 60, 82, B1 (3), B2 (3), B3 (2). **Vérifié** : aucun de ces identifiants n'est dans la dernière lecture « en ligne » (`harvest_*_enligne`) — la liste `harvest_*_listings` garde aussi les vendus | pas de conflit de carton aujourd'hui ; fiches d'anciennes paires | rien à faire ; un contrôle « deux articles PRÉSENTS sous un N° » doit lire `enligne`, jamais `listings` |
| A5 | Ligne de test en production : `email_bord_99000000001` (vide, juillet) | règle §2.3 (aucune donnée de test) | à supprimer sur son accord (DELETE confirmé à la main) |

N° en double SANS gravité (même titre, même taille, deux identifiants = republication) : 2, 19, 22, 53, 72, 75, 79, 94, 191 — `repriseNumero` ; à confirmer pour 191 (les deux annonces lues en ligne).

## B. Ce qui MANQUE (preuves ignorées)

| # | constat | ce qu'on peut en faire |
|---|---|---|
| B1 | E-mails Vinted « **Commande mise à jour pour <article>** » classés « connu, sans action » : « X **a bien reçu** sa commande », « Ton colis est **en cours d'acheminement** », « Nous attendons que X **récupère** sa commande » | chaque e-mail porte le lien de la **conversation** (`links.vinted.com/t/<base64>` → `/inbox/<conversation_id>`) ; la vente porte `conversation_id` ⇒ identité exacte, jamais le titre. Étapes de la frise : en route / au point / reçue |
| B2 | 2 443 e-mails non reconnus (470 sur 30 j) : surtout « Laisse une évaluation » (66), « Le transfert bancaire est en cours » (25), « … a mis en ligne un nouvel article » | familles connues sans action : normal ; « VRM : Lectures de Vinted en panne » (7) et « Une adresse de Vinted a changé » (5) sont les alertes de VRM lui-même renvoyées dans sa boîte |
| B3 | 230 e-mails « arrivé au point relais » de plus de 14 j sans fin sur la même ligne | à recouper avec les fins par n° / commande / code (`retraitPreuves.js`) avant de conclure |
| B4 | 141 lignes en quarantaine (propriétaire neutre) | à réclamer (Réglages) |

## C. Vestiaire face à Vinted (inventaire)

Déjà là : N° par annonce (`vrm_vc_numeros`, 6 numérotées), bordereau tamponné N° + titre à l'impression
(`imprimerBordereauVc`, `vc_label_*`), offres lues et réponse sur son clic, J'aime avec offre bornée, ventes relues
aujourd'hui (`vc_ventes` 14 h 29), lecture de la marque prévue (`photo_marque_vc` dans `marquesLues.js`).

Manque :
- **prix mini par annonce** et **acceptation / refus automatique** des offres Vestiaire (Vinted : `autoAccepterOffres`, éteint par défaut, seuil `min` / `refuse` sur la fiche) ;
- **marque invisible lue sur Vestiaire** : aucune ligne `photo_marque_vc` en base ⇒ jamais lue ;
- **annonces Vestiaire** pas relues depuis le **28 nov.** (`vc_listings`) ;
- tampon **à la réception** (Vinted : tamponné par le serveur dès l'e-mail ; Vestiaire : au clic) ;
- une paire en vente sur Vinted ET Vestiaire sans référence reçoit deux N° (aucune identité commune — la marque lue la donnerait).
