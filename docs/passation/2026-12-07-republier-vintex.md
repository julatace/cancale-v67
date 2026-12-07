# 7 déc. 2026 — Republier « comme Vintex » (extension 5.569.0, `repubrequetes`)

## Sa décision, mot pour mot

- « tu fais tout pareil » (la republication de Vintex, capturée chez lui par VRM Observateur, tout depuis la page d'UN onglet vinted.fr) ;
- « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire, mais tu fais tout comme les fonctionnalités etc. » ;
- « Tu fais absolument tout pareil » (les délais mesurés, sans attente ni lecture en plus).

Elle remplace, là où elles la contredisent, les lignes de CLAUDE.md §3 « Republication » et « on ne fait plus les requêtes »
(21 nov., 5.414 `toutinterface`) pour la republication seulement — comme la 5.549 l'a fait pour les favoris le 5 déc.

## Ce que fait la 5.569 (par défaut)

La séquence capturée, depuis la PAGE de l'onglet de travail du compte de l'onglet (cookies et jeton de la page, jamais
d'`Authorization`), chaque délai tiré au hasard dans la plage mesurée (`PAUSES_VINTEX`) :

| étape | requête | délai avant (mesuré → tiré) |
|---|---|---|
| 1 | GET `/api/v2/item_upload/items/{ancienne}` (les champs de l'annonce) | — |
| 2 | POST `/api/v2/item_upload/attributes` `{attributes:[{code:"category",value:[catalog_id]}]}` | 0,15–0,26 s |
| 3 | POST `/api/v2/photos` multipart (`photo[type]`, `photo[file]`, `photo[temp_uuid]`), une par une | 0,4–0,65 s puis 0,9–1,4 s |
| 4 | POST `/api/v2/item_upload/drafts` `{draft:{id:null,…, assigned_photos longues, temp_uuid}, parcel:null, upload_session_id}` | 0,65–0,95 s |
| 5 | POST `/api/v2/items/{ancienne}/delete` (jamais pour « Dupliquer », jamais sans brouillon prouvé) | 0,2–0,34 s |
| 6 | après SON délai (15 min par défaut, tiré entre 80 et 120 %) GET `/api/v2/item_upload/items/{brouillon}` | planifié |
| 7 | POST `/api/v2/item_upload/drafts/{brouillon}/completion` `{draft:{id,…, assigned_photos [{id,orientation}]}, parcel:null, push_up:false, upload_session_id}` | 0,15–0,26 s |
| 8 | GET `/api/v2/wardrobe/{uid}/items?page=1&per_page=20&order=relevance` : « fait » seulement si la nouvelle y est VUE | 8,5–11,5 s |

La porte `vintedPageRepub` n'envoie que ces cinq écritures (`ECRITURES_REPUB`) ; toute autre écriture reste refusée
(`vintedPage` en GET seulement). Le formulaire (5.410.3–5.565) reste en réserve : Paramètres du panneau → « Republier »
(Comme Vintex / Par le formulaire), `vrmRepubChemin`.

Gardes gardées (silencieuses quand tout va bien) : SON clic ; `gardeStricte` et le compte de l'onglet revérifié dans la file ;
le coffre ÉCRIT avant toute écriture chez Vinted ; aucune suppression sans brouillon prouvé (refusé, flou ou sans identifiant ⇒
l'annonce reste en ligne) ; `REPUB_PAR_JOUR`, 50/h et les gestes réservés ; une requête à la fois (`requeteVinted`,
`avecVinted`) ; pause sur 403/429 et arrêt au captcha ; le N° suit par `recreeDe` ; le corps vient des champs LUS
(`recetteFidele`), jamais inventés. « Pas su » au dressing (8.) ⇒ « incertain », jamais « fait » ; « Reprendre » relit le
brouillon, rien n'est renvoyé.

## Les options de Vintex dans l'atelier (panneau → Annonces → Republier)

- Photos modifiées, ALLUMÉ par défaut, pour TOUTES les photos : retourner (horizontal / vertical), recadrer (Aucun, 1:1,
  4:5, 3:4, 16:9), cadre, incliner / luminosité (curseurs) — `photoReglee`, `reglagesPhotoSurs` ;
- Modifier le titre (préfixe, suffixe, remplacer) ; Modifier le prix (± %, le plancher tenu après) ;
- Sauvegarder dans le cloud (allumé) ; Publier automatiquement (allumé) + délai en minutes (15 ; 0 = 45–75 s) ;
  éteint ⇒ le brouillon reste ;
- « Tâches » : « N/M terminée », « Envoi de la photo 3/13… » ; le voile de l'onglet : « Cet onglet exécute vos tâches —
  Page verrouillée jusqu'à la fin de la tâche ».

Menu Articles (panneau, Vinted) : « Publier les brouillons » (1 à 10, SA confirmation, `publierBrouillon` avec toutes ses
gardes, la mise en ligne par la requête de la page) ; « Sauvegarder dans le cloud » (le coffre VRM depuis son dressing lu,
aucune requête chez Vinted, donc sans confirmation).

**Pas mis : « Dupliquer » dans le menu.** Deux annonces en ligne pour UNE paire portent le même N° : la règle des doublons
(§5, `doublonsAReattribuer`) redonnerait seule un nouveau numéro à l'une d'elles, à écrire sur un carton. À trancher par
Julien (le chemin existe déjà pour le Stock auto, l'annonce VENDUE restant). La recréation par requêtes le gère
(`dupliquee`, jamais de suppression, contrôlé par Q9).

## Preuves

- `scripts/audit-repub-requetes-vintex.cjs` (neuf, 32 contrôles Q1–Q10) EXÉCUTE le vrai `background.js` : ordre exact
  L A P P B S puis L M W, corps, pauses dans leur plage et différentes d'une fois à l'autre, délai 80–120 %, « fait » vu,
  aucune suppression sans brouillon prouvé, coffre d'abord, sans jeton / sans confirmation rien, porte à cinq écritures,
  403 ⇒ pause, Dupliquer sans suppression, formulaire en réserve. Rouge sur `origin/main` (22 rouges) ; `--prouve` :
  12 mutations, toutes rouges.
- `audit-tout-interface` T2b (neuf) : les écritures par la page n'existent que dans `vintedPageFavori` et `vintedPageRepub`,
  chacune gardée d'abord par sa liste blanche (rouge quand la garde de `vintedPageRepub` est retirée).
- `scripts/_fond-vm.cjs` : les audits d'avant jugent le formulaire, posé explicitement (`vrmRepubChemin: 'formulaire'`),
  sauf ceux qui demandent le défaut (`__repubRequetes`) — même règle que `__favorisRequetes`.

## Geste de Julien

Installer 5.569.0 (remplacer le dossier, ⟳ dans CHAQUE Chrome).
