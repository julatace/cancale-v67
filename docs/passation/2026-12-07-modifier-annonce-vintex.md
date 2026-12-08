# 7 déc. 2026 — Éditer les annonces comme Vintex (extension 5.575.0 ; codée en 5.569, jamais servie, `modifannonce`)

## La demande

Julien, 7 déc. : « tu fais tout pareil », « je veux que tu l'intègres ainsi que les fonctionnalités », puis
« tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire, mais tu fais tout comme les fonctionnalités etc. ».
Modifier une annonce Vinted depuis VRM comme Vintex : par les requêtes de la PAGE vinted.fr, en place, jamais
supprimer ni créer.

## Ce que fait Vintex (capture de l'Observateur, 7 déc. 17:52–17:53 UTC, tout depuis la page)

1. GET `/api/v2/item_upload/items/{id}`
2. +0,3 s POST `/api/v2/item_upload/attributes` `{attributes:[{code:"category", value:[catalog_id]}]}` (la réponse porte
   la grille des tailles de la catégorie)
3. ~25 s plus tard (saisie) : GET `item_upload/items/{id}` (relu juste avant l'envoi)
4. +0,125 s PUT `/api/v2/item_upload/items/{id}` `{item:{id,title,description,price(texte),currency,brand,brand_id,
   catalog_id,color_ids,item_attributes,package_size_id,assigned_photos[{id,orientation}],shipment_prices:{domestic:null},
   temp_uuid,ai_photo,isbn:null,manufacturer:null,manufacturer_labelling:null,measurement_length:null,
   measurement_width:null},parcel:null,push_up:false,upload_session_id}`
5. +2 s GET wardrobe (relecture du dressing)

Sa feuille : « Éditer les annonces — N articles, modifiez titre, description, prix et taille » ; en haut Champ
(Titre / Description / Prix) + Action (Préfixe / Suffixe / Remplacer) + texte + « Appliquer à tout » ; par article
titre, description, prix, Taille (grille de Vinted) ; « Annuler » / « Enregistrer ». Ouverte depuis « Modifier les
articles » avec les lignes cochées.

## Ce qui est livré

**Extension (background.js)**
- `ECRITURES_MODIF` : la liste blanche de DEUX écritures (POST attributes, PUT item_upload/items/{id}), relue dans le
  fond ET dans la page (`vintedPageModif` : cookies et jeton csrf de la page, aucun `Authorization`). Toute autre
  écriture (supprimer, masquer, créer, brouillon, une autre méthode) ⇒ rien ne part. `vintedPage` reste en GET seul.
- `cheminModif()` : `requetes` par défaut ; `vrmModifChemin: 'interface'` ⇒ le formulaire (réserve, prix et titre).
- Bloc `<modif-vintex-regle>` : `corpsModifPage` bâtit le corps de Vintex (ses 20 clés dans son ordre) sur l'annonce
  RELUE juste avant l'envoi ; seuls SES champs changés (prix, titre, description, couleurs connues, taille de la
  grille servie par Vinted) ; tout le reste (marque, catégorie, état, colis, photos {id, orientation}, autres
  attributs) est celui de Vinted. Forme pas reconnue (pas de catégorie, pas de photos, autre devise) ⇒ rien ne part.
- `modifEnPlacePage` : la séquence 1→5 avec délais au hasard (220–480 ms, saisie 4–13 s, 90–250 ms, relecture
  1,2–2,5 s) ; prix changé chez Vinted depuis qu'il l'a vu ⇒ aucun PUT ; « fait » seulement si la relecture MONTRE le
  changement, sinon « écart » ; 403/429 ⇒ pause posée (requeteVinted).
- `modifierAnnonceVinted` (commande `modifierAnnonceVinted`, écran plein) : SA confirmation (`confirme`), compte de
  l'onglet (`gardeStricte`, plafond 50/h, réserve), un à la fois (`avecVinted`), frein après refus. Sa décision du
  7 déc. retire le coffre exigé et la question de la garde de prix pour ce geste (le billet de la garde reste exigé,
  posé d'office).
- `baisserPrixVinted` (baisse en série) prend la même séquence par défaut ; le formulaire appris reste la réserve.
- La grille des tailles lue (`rangerGrilleTailles`) est publiée pour l'app : `app_data.vinted_tailles_{cat}`
  `{v:1, cat, options:[{id,t}], at}` (données publiques de Vinted).
- File « À distance » : geste `modifier` (Vinted seul, `ADIST_CONFIRMER`, prix vu exigé), exécuté par
  `distanceExecuter` → `modifierAnnonceVinted`.

**App**
- `src/agir/ModifierAnnonces.jsx` : la feuille de Vintex ; `src/modifierAnnonces.js` : règles pures (Appliquer à
  tout, ce qui part) + lectures projetées (`vinted_item_details` : description, catégorie, taille ; grilles).
- Annonces → Actions → « Modifier les articles » sur les lignes cochées ouvre la feuille quand `peutAgir` dit oui
  pour toutes, sinon le panneau (comme avant). Une commande `modifier` par article changé, au nom de SON compte.
- `GESTES_AGIR.vinted.modifier`, `EXT_CAPACITES.modifannonce = '5.575.0'`, `CMDS_PLATEFORME`, clés fr/en/es/it/de
  (`agir.js`, `aDistance.js`), « Quoi de neuf ».

## Preuves

- `scripts/audit-modifier-annonce-vintex.cjs` (M1–M13, 24 contrôles) exécute le VRAI background.js : ordre de
  Vintex, corps (clés, ordre, push_up false), bâti sur la relecture, fait/écart, prix changé, 403 + pause, liste
  blanche, réserve formulaire, sans onglet / sans jeton, sans confirmation, sans billet, baisse en série, taille
  (grille, publication, hors grille), forme inconnue, file à distance.
  Sur le background.js de `main` : 1 vert, 23 rouges. `--prouve` : 12 mutations, toutes rouges.
- Verts : audit-tout-interface (en-tête : exception nommée), audit-a-distance (73), audit-baisse-prix,
  audit-favoris-requetes-vintex, audit-actions-app, audit-coherence, audit-garde-prix, audit-traduction,
  audit-quoi-de-neuf, audit-annonces-coherence, audit-extension-porte-app, audit-actions-gardees, audit-republier,
  audit-prix-attente, audit-icones, audit-fonctions-api, audit-extension-zip ; `npm run build`.
- `scripts/_fond-vm.cjs` : par défaut `vrmModifChemin='interface'` (les anciens audits jugent toujours le
  formulaire) ; `__modifRequetes` pour le chemin de Vintex.

## Le banc de rendu (7 déc., demandé avant fusion)

`scripts/bancs/modifier-annonces.cjs` (vraie app, faux Supabase `_e2e-monde`, extension 5.569 sur le compte par la
présence ; 390 px tactile et 1512 px ; apparence SOMBRE PAR DÉFAUT, sans choix posé, et « Clair ») : Annonces → Actions →
Avancé → « Modifier les articles » (téléphone) ou la barre de sélection → « Plus » (ordinateur), 3 lignes cochées, la
feuille ; Champ / Action / Appliquer à tout (titre préfixé, prix remplacé), taille avec grille lue (choisie) et sans
grille (pas de menu) ; mise en page (défilement, débordement, chevauchements, libellés coupés, champs visibles contre leur
carte, 44 px au doigt) ; « Enregistrer » ⇒ 3 `cmd_dist_*` `modifier` justes ; bilan visible, champs figés. 74 verts.
Lancer : `npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/modifier-annonces.cjs` (`BANC_CAPTURE=<dossier>`).

Défauts trouvés par les captures et corrigés :
- **« Modifier les articles » n'existait pas dans l'écran Annonces natif** (menu Actions du téléphone, barre de
  l'ordinateur) : seule l'ancienne feuille l'offrait. Ajouté (`AnnoncesEgalite.jsx` `ACTIONS`, sous « Avancé » : le premier
  niveau est plein, `audit-menu-actions-annonces` R1) ; la porte du geste `modifier` (la file) suffit à l'allumer.
- **Champs invisibles la nuit** (fond `--n-carte` dans une carte `--n-carte`, filet à 18 %) : dessin des champs de VRM
  (`--g-champ-fond`, `--g-champ-ombre`, filet `--n-bord`), cartes au filet `--n-bord`.
- Champs à 40–42 px au doigt ⇒ 44 px.
- « Annuler » coupé en « Annu / ler » à 390 ⇒ pied en grille, jamais coupé ; « Appliquer à tout » coupé à 1512 ⇒ rangée
  souple, le bouton garde sa largeur.
- Le bilan « envoyé » était en HAUT de la feuille, hors de vue ⇒ dans le pied, à côté de « Terminé » ; champs figés après.
- « 3 modification envoyée » (accord faux) ⇒ libellés sans accord (« Envoyé à l'extension : 3 »), 5 langues.
Preuve §6.1 : le build d'avant ces corrections rend 6 rouges (champs invisibles, Annuler coupé, cibles < 44) ; le build
d'avant l'entrée natif, F1 rouge (feuille introuvable). `annonces-actions` (banc) reste vert.

## Ce qui reste

- Marque, état et taille de colis ne sont pas éditables (Vintex ne les montre pas dans sa feuille).
- La relecture du dressing (étape 5 de Vintex) n'est pas refaite : VRM relit l'ANNONCE, sa preuve de « fait ».
- La taille n'est proposée qu'une fois la grille de la catégorie servie par Vinted (une modification ou une baisse
  par la page) ; avant, « liste pas encore lue », rien n'est deviné.
- La republication n'est pas touchée (autre chantier, `claude/republier-vintex`).

**Geste de Julien** : installer 5.575.0 (remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`).

## Retouches de la CI (7 déc. soir, 5.575.0)

La CI de 7a942f715 était rouge (Audits, puis « App + vraie extension » scénario 4). Corrigé :

- Aucun nom de concurrent dans un texte montré ni dans un identifiant du code (`modifEnPlacePage`, `corpsModifPage`,
  `issueModifPage`, diagnostics `modif_page_*`, nouveauté `modifier-annonces-sur-place`) — `audit-sans-vintex`.
- Lecture des fiches : clé entre guillemets DANS l'expression, projection écrite dans le `select=` (`cleModif`, motif de
  `src/categoriesLecture.js`) — `audit-chemin-json-guillemets`, `audit-lectures-lourdes`.
- « Enregistrer » inventorié derrière la porte (`audit-agir-boutons`), clé React d'identité (`audit-stockage-sur`).
- Les deux écritures de la page (`vintedPageModif`) passent par LA file des gestes (`auPassageFile`, `vrmFile`) :
  la file en pause ⇒ rien ne part ; sa ligne porte le N° (M8c, M8d, mutation `hors-file`). §111 de
  `audit-messages-achats-plus` ne la retire du compte que si elle est dans la file.
- e2e-extension §4 (rouge déjà sur 7a942f715, AVANT la file) : la fausse page vinted.fr du banc n'a pas de jeton
  (`csrf-token`) ⇒ la baisse par requêtes ne partait pas (« jeton introuvable »). Désormais, la BAISSE sans jeton
  prend le formulaire de la page (rien n'était parti ; `repli: 'jeton'`, M12c, mutation `jeton-sans-repli`) ;
  une modification d'un autre champ sans jeton reste refusée et dite (M8b). Banc vert : 34/34 (`--seul 1,4`).
- Version : 5.569 jamais servie ⇒ **5.575.0** (5.570 à 5.574 prises).
