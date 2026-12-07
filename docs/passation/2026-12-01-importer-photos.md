# 1er déc. 2026 — « Importer des photos préparées » sur la page Vendre (ext. 5.566.0, `importerphotos`, branche `claude/importer-photos-vinted`)

## La demande (Julien, mot pour mot)
« je veux être sûr que l'app reconnaisse l'annonce. Quand on est sur Vinted et qu'on publie, je veux un onglet qui propose
d'importer les photos qu'on avait préparées dans VRM. » Puis : « après, quand on publie, l'app demande si on va mettre sur un
autre site, sinon elle supprime. Comme ça, théoriquement, on n'a même pas besoin de relier le même article entre plusieurs
plateformes. »

## Ce qui est livré
- **L'onglet** (`vinted-sync-extension/vrm-importer.js`, chargé après vrm-ui.js sur Vinted, Leboncoin, Vestiaire) : sur SA page
  « Vendre » (vinted.fr `/items/new`, Leboncoin `/deposer-une-annonce`, Vestiaire « vendre / smart-listing »), un bouton
  « VRM · Importer » en bas à droite ; un tiroir au gris foncé de l'app (feuille de bas au téléphone) : SES dossiers en attente
  (photo, modèle, nombre de photos, plaque N°). Vinted : ceux du COMPTE DE L'ONGLET (ou sans compte choisi) — jamais ceux d'un
  autre compte, ni un dossier prévu pour un autre site, ni un N° déjà en ligne. Leboncoin / Vestiaire : ceux gardés pour ce site.
- **L'import** (fond : `importerMessage`) : TOUTES les photos du dossier (ligne studio du N° ET ses pages `_s2`… de l'étagère),
  dans SON ordre (couverture d'abord, `GARDES_APP.photosDepot`), jusqu'au maximum du site (20 / 10 / 10), octets TELS QUELS
  (la marque invisible survit), posées dans le champ de photos de la page (la page les envoie, comme s'il les avait choisies).
  Les fichiers s'appellent `vrm-imp-{N°}-{i}.jpg`. Pause de Vinted / vérification / « Tout arrêter » ⇒ rien posé.
- **« Remplir titre, description et prix »** (SON OK) : posés dans la page ; la catégorie Vinted seulement si elle est CERTAINE
  (libellé exact du catalogue, étape `champ` existante de vrm-formulaire.js) ; le reste est nommé (« À choisir sur la page »).
  « Réf. VRM-N » en dernière ligne quand il numérote lui-même, et toujours sur Leboncoin / Vestiaire (l'identité là-bas).
- **Jamais « Publier »** : l'extension ne clique rien (audit S1). Plafonds, pauses, captcha : inchangés.
- **La reconnaissance (Vinted)** : l'import pose le N° du dossier sur l'ONGLET (la réservation de l'onglet, `par: 'import'`, la
  pastille à côté du bouton dit « N°217 — le N° de ton dossier »). La publication vue dans CET onglet (inject.js : l'identifiant
  rendu par Vinted) est reliée par `noterPublication` → `panel_num_reserves.items[annonce] = { numero, fiche, par: 'import' }`.
  Contrôle des photos : inject.js note l'identifiant que Vinted rend pour CHACUN de nos fichiers (`photoImport`), et le corps
  publié porte `assigned_photos` : aucune des nôtres ⇒ rien relié ; photos de deux dossiers ⇒ rien ; autre compte connecté
  au moment de publier ⇒ rien ; N° déjà relié à une autre annonce ⇒ rien. Rien relié ⇒ l'app PROPOSE (photo, marque,
  référence — chemins existants d'En attente) et c'est SON toucher. Jamais un titre.
- **L'app** (src/ecrans/Comptabilite.jsx, `numerosReserves` d'App.jsx) : `importParItem` ⇒ l'annonce prend le N° du dossier,
  AUSSI quand il numérote lui-même ; `enAttente: { fiche, par: 'import' }` (achat et prix mini hérités) ; le dossier dit
  « Reconnu par l'import » ; l'étagère passe « À poster » ⇒ « En ligne » seule (règle du lot étagère : un N° porté).
- **La question, une fois** (page suivante, même compte, 24 h) : « Publier aussi ailleurs ? Leboncoin · eBay · Vestiaire · Non ·
  Plus tard ». Un site ⇒ ligne `vrm_import_suite` (jamais `main`) ; le dossier apparaît sur la page « Déposer » de ce site, et
  dans l'app « À publier sur Leboncoin ». « Non » ⇒ décompte de 8 s avec « Annuler » (rien ne part pendant), puis SEULES les
  lignes studio du N° sont effacées : la fiche, son N°, sa place, son achat, les liens d'annonces restent.
- **inject.js** : la réponse de la publication est lue TOUT DE SUITE (une copie prise au tour suivant échouait quand la page
  avait déjà lu son corps — vu sur le banc : la publication était perdue).

## Preuves
- `node scripts/audit-importer-photos.cjs` (VRAI background.js, `_fond-vm.cjs`, base INVENTÉE) : 38 verts — dossiers du compte de
  l'onglet, toutes les photos (pages comprises) dans l'ordre et intactes, liaison par identité, refus (autres photos, deux
  dossiers, autre compte, N° déjà relié), **50 paires identiques ⇒ chacune la sienne**, onglets croisés, suite Leboncoin,
  « Non » sans délai ⇒ rien, « Non » ⇒ seules les photos. Rouge sur le background de main (27 rouges) ; mutations
  `--mutation=compte|photos|onglet` ⇒ rouges.
- `node scripts/audit-numeros-nouvelles.cjs` : 51 verts (dossier importé ⇒ son N° en mode VRM ET « je numérote moi-même » ;
  N° porté ailleurs ⇒ jamais). Mutation (`ecritOn` sans l'import) ⇒ rouge.
- `node scripts/bancs/importer-photos.cjs` (Chromium, page « Vendre » inventée servie à www.vinted.fr, VRAIS inject.js,
  content.js, vrm-ui.js, vinted-capture.js, vrm-importer.js + vrai fond) : 34 verts à 390 tactile et 1512 ; rouge sur
  l'extension de main ; mutation (ordre inversé) ⇒ rouge. Captures : `docs/design/avant-apres/importer-photos-*.png`.
- Verts : audit-coherence, -extension-zip, -extension-navigateurs, -paquets-boutiques, -extension-feuille, -numero-vinted,
  -identite, -traduction, -quoi-de-neuf, -fiche-modif, -recreer, -robustesse-extension, -comme-bleam, -marque-lue,
  -panneau-fiche-supprimer, -tout-interface, -icones, -tdz ; bancs verif-depot-vinted, en-attente (120) ; `npm run build`.
- `scripts/bancs/numero-vinted.cjs` : 2 rouges ICI, 3 sur main (déjà rouge avant ce lot, pas touché).

## Pas fait / à regarder sur son premier essai
- La vraie page « Vendre » de Vinted n'est pas mesurée ici : le champ de photos est trouvé par `input[type=file]` (images,
  multiple d'abord) ; si Vinted recompresse les fichiers AVANT l'envoi (nom perdu), le contrôle des photos est « pas su » et la
  liaison se fait par l'onglet seul (comme la fiche « Publier cette fiche » de la 5.395).
- Leboncoin / Vestiaire : l'import et « Remplir » marchent sur leur page ; la liaison là-bas passe par « Réf. VRM-N » et la marque
  invisible (chemins existants), pas par l'onglet.
- La question n'est posée que dans l'extension ; l'app montre la réponse (« À publier sur … »).

> 7 déc. : renuméroté 5.566.0 à la fusion de main (5.562.0 servie ; 5.563–5.565 prises par #1825, #1826, #1675).
