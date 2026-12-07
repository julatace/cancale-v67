# 3 déc. 2026 — Favoris : la page de la demande (extension 5.521.0, `favorisdemande`)

## Ce que Julien voyait (3 déc., 21:17)
La fenêtre « Messages aux favoris » de l'extension disait « avec offre · Page Vinted pas reconnue — rien n'est parti » et
« 0 sur 2 envoyés ». Le panneau donnait la raison « bouton ou champ introuvable sur la page de Vinted ». Le compte était
celui de l'onglet, avec l'extension 5.520.0. Julien : « c'est juste prendre la souris et le clavier et envoyer un message et
une offre ».

## Mesuré dans la vraie base (lecture seule, formes seulement)
Les jobs de SA file `favoris_file`, groupe de son compte VRM, classés par jour :
- **Derniers favoris partis** : le 1er déc. à 08:57, 08:58 et 09:00 UTC, avec offre. Avant : le 29 nov. (2), le 27 nov. (2),
  le 21 nov. (3), le 12 nov. (5) et du 26 au 29 oct.
- **Depuis le 2 déc., aucun envoi.** Chaque essai finit en `element_introuvable`, cause
  `element_absent:conversation-pas-ouverte` (4 essais le 2 déc.), puis `…-item-want-it` (le 3 déc. à 20:16 et 20:18 UTC).
- Les compteurs du navigateur (`panel_diag_capture`, 5.520.0) disent la même chose :
  - `formulaire_selecteur_conversation-pas-ouverte` : 21 ;
  - `interface_favoriLien_rien_conversation-pas-ouverte` : 6 ;
  - **aucune** clé `favori_piste_*` : la piste de la 5.501 (un uuid vu par la page) ne s'est jamais présentée.

## La cause
1. La **5.476.0** (1er déc., commits 98fb57d54 et 14a3a3222, « chemin des requêtes retiré ») a supprimé le seul chemin qui
   envoyait vraiment. Ce chemin passait par `POST …/messaging/main/inquiries`, puis l'offre et la réponse, depuis l'onglet
   vinted.fr (`favori_req_*`).
2. Il ne restait que le chemin par la page : ouvrir l'adresse native du favori
   (`/items/{article}/want_it/new?offering_id={personne}`), puis attendre que **la page** crée ou montre une conversation.
3. Aujourd'hui, Vinted laisse cette adresse sur la **page de la demande**. C'est un composeur (en-tête de l'article, champ,
   « Envoyer ») : la conversation n'est créée qu'au premier message envoyé. Aucune requête `POST inquiries` ne part, aucun
   `/inbox/{uuid}` n'apparaît.
4. `favoriOuvrir` attendait 25 s, puis rendait `conversation-pas-ouverte-item-want-it`, que l'écran affiche comme
   « Page Vinted pas reconnue ».

La 5.520.0 (#1694) n'a pas touché ce chemin.

## Ce qui est fait (5.521.0)
- **Côté page** (`vrm-formulaire.js`) :
  - `surDemande(article, personne)` reconnaît la page de la demande par **identité** seulement : l'article dans le chemin et
    la personne comme seule clé numérique de l'adresse.
  - `favoriOuvrir` signale `demande` avec son chemin quand le composeur est montré.
  - Nouvelle étape `messageDemande`, en deux temps comme `message` :
    1. `taper` : le texte est tapé lettre à lettre, rien n'est envoyé ;
    2. après les gardes, « Envoyer » est touché, et c'est la page qui crée la conversation.

    L'étape rend ensuite l'uuid montré, l'ancien n° lu par la page, la transaction rendue à la page et la preuve que le
    texte est affiché.
- **Côté fond** (`background.js`, `envoiParDemande`) :
  1. La personne et l'article de l'adresse sont revérifiés.
  2. Le prix vu (dressing frais, sinon la page de l'annonce) et l'offre de SA règle sont calculés, plancher compris. La
     garde du prix est jugée **avant** le message. Une offre impossible ⇒ rien ne part.
  3. Le texte de SES versions passe ses règles (texte interdit, répétition, variables). La demande ne montre pas le pseudo :
     une version qui exige `{pseudo}` ne part pas, et la raison est dite.
  4. Le temps d'écriture, la frappe, puis les gardes revues : « Tout arrêter », captcha, pause, compte de l'onglet.
  5. Le registre est écrit **avant** « Envoyer » (jamais deux fois), puis « Envoyer ».
  6. L'offre est faite dans la conversation créée, et doit être VUE. Si le message n'est pas vu, c'est « à vérifier » et
     aucune offre ne part.
- **L'ordre change pour ce cas seulement** : le message part avant l'offre, parce que la page ne crée la conversation qu'au
  message. Une offre refusée après le message est dite (« offre refusée » ou « à vérifier »), jamais rejouée.
- **Gardes inchangées** : compte de l'onglet, plafonds réservés au départ, une étape à la fois (file), pause 403/429, arrêt
  au captcha. Aucune requête fabriquée par VRM, aucun événement maquillé.
- **Bouton appris** : les étapes des favoris restent « sans geste » (décision du 23 nov. : plus de « touche le bouton »).
  Rien n'est ajouté ici.

## Preuves
`scripts/audit-favoris-demande.cjs` donne 14 verts.
- **Partie A**, sur le vrai `background.js` (`_fond-vm.cjs`, fausse page `messagerie:'demande'`) :
  - avec offre : taper → Envoyer → offre, envoyé, 0 requête de VRM ;
  - sans offre : envoyé ;
  - autre personne dans l'adresse : rien d'écrit ;
  - message pas vu : « à vérifier » sans offre ;
  - plancher au-dessus du prix : rien d'écrit.
- **Partie B**, sur les vrais `inject.js` et `vrm-formulaire.js` dans Chromium, avec une page de demande au format
  d'aujourd'hui :
  - `demande` est reconnue ;
  - le texte est tapé sans rien envoyer, puis « Envoyer » crée la conversation (uuid, ancien n°, transaction) ;
  - l'offre de 45 € est faite et vue ;
  - une autre personne dans l'adresse donne `identite`.
  - La capture a été regardée : le message puis « Offre : 45 € » apparaissent dans le fil.
- **Sur `origin/main`** (`--racine`) : 11 rouges, dont la cause exacte vue en production.
- **`--prouve`** : 6 mutations sur 6 rouges.
- **Autres audits** : les 35 audits favoris (`audit-favori*`, `audit-tout-interface`, `audit-ext-cloche-favoris`),
  `audit-extension-zip` et `audit-coherence` sont verts.

## Ce qui reste à voir dans SON navigateur
- Le banc ne connaît pas le vrai DOM de la page de la demande. Le champ est trouvé par les règles connues plus la couche de
  repérage (`champMessage`, `envoyer`). Si Vinted y met autre chose, la cause dira `message-champ` ou `message-envoyer`.
- Il reste à voir si la page relit la conversation créée (ancien n°). Sinon, la piste `trouverConv` est relue. Si la
  transaction n'est pas lue, l'offre n'est pas faite et le favori passe « à vérifier » (diag
  `favori_demande_offre_sans_tx`).
- Geste de Julien : installer 5.521.0 (remplacer le dossier, ⟳), puis relancer l'envoi des deux favoris en attente.
