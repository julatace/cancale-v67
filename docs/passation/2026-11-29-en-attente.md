# 29 nov. 2026 — « En attente de publication » (lot `en-attente`, branche `claude/en-attente`)

## La demande (Julien, 29 nov., mot pour mot)
« je veux que tu règles le pb de quand je poste sur mon tel et que je vends avant d'avoir chargé l'extension, je veux que
ça soit mieux fait, je veux que dans l'app on ait un dossier avec les annonces en attente où l'app attribue si on a choisi
un numéro, comme ça quand on poste on dit qu'on a posté et elle est capable de reconnaître l'article, le seul pb c'est que
les sites changent peut-être les photos quand on téléverse dessus ». Puis, au fil de la session : « et si je ne mets pas
de numéro dans la description ? » ; « une marque sur la photo, un filigrane pour la reconnaître » ; « la marque ne doit
pas être visible » ; « si on oublie d'appuyer sur J'ai posté, l'app doit reconnaître les photos et l'enlever de à
publier » ; « tu peux aussi faire Vestiaire et eBay ».

## Mesuré en base AVANT de coder (lecture seule, projections, nombres seulement)
- 3 549 ventes Vinted captées ; **58 sur les 30 derniers jours, 0 sans N°** — mais **13 portent un N° NEUF donné à la
  vente** (`autoShip` : vendue avant que le dressing ait montré l'annonce). C'est exactement le défaut décrit : si la
  paire avait déjà un carton numéroté, ce N° neuf est faux.
- Les commandes rangées (`harvest_*_orders_sold`, `my_orders`) ne portent **pas** l'`item_id` (0 sur 58) : le lien
  vente → annonce vient du détail de transaction (`txnItem`), lu ensuite.
- Aucune des 58 annonces vendues n'était (encore) dans un dressing rangé ⇒ aucune référence lisible aujourd'hui : rien
  n'a jamais été écrit en fin de description (réglage « je numérote moi-même » éteint chez lui).

## Ce qui existait et a été RÉUTILISÉ (rien dupliqué)
- Les fiches « À publier » `vrm_fiches_neuves` (Dupliquer, Rangé à l'arrivée) : l'article en attente EST une fiche
  (`origine: 'en-attente'`), donc son N° est déjà compté « servi » partout (`ajouterNumerosHorsEcran`,
  `numerosServisLus`) ; le N° est réservé comme `dupliquerNumero` (`prochainLibre` sur tous les N° servis, réservés relus,
  pool append-only d'abord).
- La lecture du N° écrit à la fin de la description par l'extension (`numEcrit`, 5.334, `src/numeroEcrit.js`) : la forme
  « Réf. VRM-217 » est lue **déjà aujourd'hui**, annonces en ligne ET fermées « vendue » (`vendusDressing`).
- Les photos de la fiche : la ligne studio du N° (`studio_photos_{N°}`, comparer-et-échanger, `modifierStudio`) — la
  même que « Préparer » (5.429) et que le dépôt par l'extension. Pas de base64 dans `main`. (Supabase Storage côté
  navigateur demanderait un compartiment + des règles : une migration, geste de Julien — non fait.)
- L'empreinte perceptuelle (`src/photoEmpreinte.js`) pour la PROPOSITION ; la cible de partage PWA (`share_target`)
  existante, étendue au lien ; la règle « vendue ailleurs ⇒ masquée » inchangée.

## Les quatre chemins (src/enAttente.js — la règle, JS pur, exécutée par les audits)
1. **Le lien** (identité) : dans l'app Vinted / Leboncoin, Partager → Copier le lien ; dans VRM, « J'ai posté » ⇒
   « Coller le lien copié » (presse-papiers sur SON toucher, sinon champ). Android installé : Partager → VRM
   (`share_target`, le service worker ne garde que l'identifiant). Vinted : `lien.itemId` sur la fiche ⇒ l'annonce de
   CET identifiant et sa vente (transaction → item_id) portent le N°. Leboncoin : `vrm_lbc_liens[adId] = N°` (le lien
   posé à la main, l'identité existante).
2. **La référence** (identité) : « Copier la description avec le N° » colle `Réf. VRM-217` en DERNIÈRE ligne ; lue par
   l'extension (aucune modification de l'extension). Un N° écrit dans deux annonces ⇒ aucune n'est prise.
3. **La marque invisible** (identité si LUE avec sa somme juste) : réglage « Marquer mes photos », éteint par défaut —
   voir plus bas.
4. **Sans rien** : PROPOSITION « C'est celle-ci ? » dans « À confirmer » (compte choisi, heure de « J'ai posté », empreinte
   de photo, marque d'article différente ⇒ écartée) ; plusieurs candidates ⇒ toutes, aucune pré-choisie ; SON toucher relie
   (`vrm_en_attente_reponses`, synchronisée) ; « Aucune de celles-ci » ⇒ la règle normale (N° neuf). **Tant qu'une
   proposition attend, aucun N° neuf n'est donné** à cette annonce / vente. « J'ai posté » oublié : seule une annonce
   apparue après la création de la fiche ET dont la photo ressemble (≤ 16) est proposée — jamais retirée seule.

Branché à deux endroits de `src/ecrans/Comptabilite.jsx` (le seul propriétaire de la numérotation, §11) :
`<en-attente-annonce>` dans la numérotation des annonces (après la vente et le N° réservé, avant la photo et le N° neuf ;
la décision est définie HORS du bloc `<numerotation-passage>` que les audits exécutent) et `<en-attente-vente>` dans
« AUTO-NUMÉRO des ventes orphelines » (juste avant le N° neuf `autoShip`). L'écran dit « reconnu par la référence
N°… / le lien / la marque / relié par toi ». Le dossier : `src/enAttente/EnAttente.jsx`, en tête d'Annonces.

## La marque invisible (src/enAttente/filigrane.js) — mesures
Étalement de spectre classique, sans IA ni clé : tuile 16 × 16 cases (4 px à l'échelle « petit côté = 512 ») répétée,
40 bits = N° (20) + somme de contrôle (20) sur 40 motifs orthonormés + un motif de synchronisation ; amplitude ±2,5
niveaux de gris modulée par le grain. Lecture : petit côté ramené à 512, passe-haut, repli des tuiles, recherche du
décalage. Un N° à lettres n'est pas marqué. C'est une RÉFÉRENCE posée par lui sur SES paires (§3 : aucun maquillage
anti-doublon ; la marque ne varie que parce qu'elle porte le N°).
Banc `scripts/bancs/en-attente-filigrane.cjs` (Chromium réel, 16 photos INVENTÉES, chaînes JPEG 60–85 % × 800/1200/1600,
carré, 4:5, « iPhone », double passage ; `scripts/bancs/en-attente-filigrane.resultat.json`) — **chiffres du 29 nov.** :
- lecture **189 / 192 = 98,4 %** : 100 % sur les 12 chaînes JPEG 60–85 % × 800/1200/1600, le recadrage carré, « iPhone puis
  site » et « site puis site » ; **75 % (9/12) sur le recadrage 4:5 d'une photo PAYSAGE** (le petit côté change : l'échelle
  est perdue) ;
- **faux positifs : 0 sur 192** photos sans marque passées par les mêmes chaînes (score max 0,315 < seuil 0,45, ET somme de
  contrôle de 20 bits) ; mutation (somme retirée) ⇒ faux positifs (le banc sait échouer) ;
- invisibilité : **PSNR ≥ 46,3 dB, SSIM ≥ 0,993** ; regardé : invisible à taille normale ; à 100 % sur un fond studio
  UNI, un très léger grain se devine (captures `docs/design/avant-apres/en-attente-filigrane-{avant,apres}.jpg`). Le JPEG
  marqué pèse plus lourd (≈ ×1,9 sur un fond uni).
- Pas mesuré (pas accessible ici) : la vraie chaîne de Vinted / Leboncoin / Vestiaire / eBay (recompression non publiée)
  et la conversion HEIC de l'iPhone réel. ⇒ **une marque lue est une identité ; non lue, rien n'est deviné** (lien /
  proposition + son toucher). À mesurer sur une vraie annonce de test qu'il publie lui-même, une fois l'extension capable
  de lire.

⚠️ **La page ne peut pas lire les pixels d'une photo vinted.net** (CORS) : c'est l'EXTENSION qui doit la lire. Contrat
attendu (non écrit au 29 nov., `vinted-sync-extension/` pas touché) : ligne `photo_marque_{uid}`,
`data.payload.marques = { [idAnnonce]: '217' }`, rempli par `lireFiligraneImage(pixels, w, h)` (deux échelles, PR 2) (le fichier
`src/enAttente/filigrane.js` recopié tel quel, comme `<empreinte-photo-regle>`) sur les 1re à 3e photos de chaque annonce
du dressing ET de chaque annonce vendue ; seulement un N° LU (somme juste). L'app le lit déjà (`src/enAttente/marquesLues.js`).
Tant que l'extension ne le fait pas : marque posée, pas encore lue — les chemins 1, 2, 4 marchent.

## Ce qui manque côté extension (pour l'agent de l'extension)
1. Lire la marque (contrat ci-dessus). 2. « Publier avec l'extension » ouvre `creerVinted` sur le N° de la fiche (la
fiche porte `depot.photos` = les id des photos de la ligne studio, `studio_photos_{N°}` `data.photos[{id,img}]`) : si le
panneau ne prend pas encore les photos de la ligne studio pour une fiche non « préparée », il faut l'y brancher.
3. Rien d'autre : la référence est déjà lue (`numEcrit`), annonces fermées comprises.

## Pas fait dans ce lot (dit à Julien)
- ~~Vestiaire et eBay dans le dossier~~ (fait, PR 2 ci-dessous) ; « Reprendre ses annonces » d'un compte bloqué : PR 3.
- ~~Le choix du compte à la création~~ (fait, PR 2).

## Preuves
- `node scripts/audit-identite.cjs` §19 : 50 articles en attente identiques × 50 annonces identiques sans lien / référence /
  marque ⇒ 0 reliée seule, 50 proposées ; oubli de « J'ai posté » + 2 identiques ⇒ les deux proposées ; lien, référence,
  marque, vente ⇒ CELLE-LÀ ; référence en double ⇒ rien ; autre marque ⇒ écartée ; filigrane : 8 photos identiques à 8 N°
  ⇒ chacune SON N°. Mutations : proposition changée en liaison ⇒ 5 rouges ; référence prise même en double ⇒ 1 rouge.
- `node scripts/audit-numeros-nouvelles.cjs` : le bloc exécuté — reconnu ⇒ son N° (pas « neuf ») ; proposition ⇒ aucun
  N° neuf ; sinon la règle normale.
- `BANC_PORT=8947 node scripts/bancs/en-attente.cjs` : 40 verts (390 tactile / 1512, clair / sombre) ; `--prouve` : deux
  mutations ⇒ rouges. Captures (données inventées) : `docs/design/avant-apres/en-attente-*.png`.


---

## PR 2 (29 nov., lot `en-attente-2`, branche `claude/en-attente-2`)

### Ce qui est livré
- **« Où le publier »** à la création (`Creer`, src/enAttente/EnAttente.jsx) : « Pas encore choisi », chacun de ses comptes
  Vinted (`vinted_accounts`, `lireComptesVintedEA`), Leboncoin, Vestiaire Collective, eBay — un menu replié, une rangée.
  La fiche porte `compte` (uid Vinted) et/ou `site` ; `candidatsEnAttente` ne propose plus une annonce Vinted à une fiche
  prévue pour un AUTRE site (le filtre `compte` existait). **Prix de vente** tapé (`prix`), modifiable sur la fiche.
- **L'état sur chaque site** (`etatsSitesFiche`, src/enAttente.js) : le logo du site (`LogoSite`) et « À publier » /
  « Posté, pas encore vu » / « En ligne, reconnu » / « À confirmer ». « En ligne » SEULEMENT par identité : Vinted = N° pris
  par une annonce / vente ; Leboncoin / Vestiaire = SON lien collé présent dans la dernière liste lue ; eBay = SKU `VRM-{N°}`
  dans les annonces eBay lues. Une liste pas lue ⇒ « Posté · liste du site pas lue » (pas su ≠ en ligne).
- **Vestiaire** : « Enregistrer les photos » (déjà commun) ; le lien du produit collé (`produitVcDuLien`, `…-41234567.shtml`)
  ⇒ `vrm_vc_liens[productId] = { numero, item: '', de, at, ecrit: null, enAttente }` (`lienVcEnAttente` : produit déjà relié à
  un autre N°, N° déjà relié à un autre produit, carte pas lue ⇒ refus ; le N° que VRM avait donné au produit reste servi en
  `de`, à barrer) — c'est la carte de src/lienVestiaire.js, lue par `numeroVcIdentite` / `numerosVcAvecLiens` (rien d'autre à
  brancher) ; la **proposition par la photo** (`propositionsAutresSites` : empreintes `photo_empreinte_vc` / `_lbc` écrites par
  l'extension 5.384, ≤ 16, seulement SES annonces lues, jamais une déjà reliée) — « C'est peut-être celle-ci » sur la fiche,
  SON toucher relie ; la référence « Réf. VRM-N » à coller (déjà lue en `ref` quand Vestiaire la rend) ; « Publier sur
  Vestiaire avec l'extension » (ordinateur : `BoutonExtension action="publier" site="vestiaire" ids=[N°]`, la même entrée que
  Publier partout). Leboncoin profite de la même proposition par la photo.
- **eBay** : « Préparer le brouillon eBay » ⇒ une confirmation qui montre LE prix envoyé ⇒ photos de SA ligne studio envoyées
  chez eBay (`appelEbay({ action: 'photo' })`, la route existante d'api/ebay.js — aucune fonction ajoutée) ⇒ brouillon par
  **`preparerBrouillonPartout`** (le chemin de « Publier partout ») : SKU `VRM-{N°}`, livraison gérée par eBay (§2.8), un
  BROUILLON (la mise en ligne reste celle des brouillons eBay : frais annoncés, sa confirmation). Catégorie non devinée : le
  brouillon dit « à compléter : la catégorie ». Noté sur la fiche (`ebay.brouillonId`).
- **La marque au recadrage 4:5 d'un paysage** : `lireFiligraneImage` (src/enAttente/filigrane.js) lit à l'échelle « petit côté =
  512 » PUIS « grand côté = 512 » (un paysage recadré en portrait : l'ancien petit côté est devenu le grand). Chaque essai garde
  son seuil et sa somme de contrôle de 20 bits.

### Mesures (banc `scripts/bancs/en-attente-filigrane.cjs`, Chromium réel, 12 photos INVENTÉES × 16 chaînes)
- lecture **192 / 192 = 100 %** (avant : 189 / 192) ; **recadrage 4:5 : 12 / 12** (avant : 9 / 12) ;
- **faux positifs : 0 sur 192** photos sans marque (score max 0,324 < 0,45) ; PSNR ≥ 46,3 dB, SSIM ≥ 0,993 (inchangés) ;
- `--une-echelle` (la lecture d'avant) ⇒ ROUGE (4:5 : 9/12) ; `--mutation` (somme retirée) ⇒ faux positifs ⇒ le banc sait échouer.

### Preuves
- `node scripts/audit-identite.cjs` §20 : 50 articles × 50 annonces Vestiaire + 50 Leboncoin à la même photo ⇒ rien relié
  seul, 100 proposées ; pas lu ⇒ rien ; lien Vestiaire = CE produit / CE N° (`de` gardé) ; refus produit déjà relié / N°
  ailleurs / carte pas lue / deux liens ; états par identité, « pas su » jamais « en ligne » ; un article prévu pour Leboncoin
  jamais proposé à Vinted ; marque d'un paysage recadré 4:5 = SON N°. Mutations (4) : état « en ligne » sans liste lue, refus
  « déjà relié » retiré, filtre de site retiré, lecture à une échelle ⇒ chacune 1 rouge.
- `BANC_PORT=8961 node scripts/bancs/en-attente.cjs` : 78 verts (390 tactile / 1512, clair / sombre) — « Où le publier »
  (comptes + sites, choix transmis), état par site, proposition Vestiaire sans rien écrire avant SON toucher puis lien posé
  (`de` = 230), confirmation eBay au prix vu (45 €) puis brouillon N°215 aux photos hébergées par eBay, N°220 « en ligne »
  sur Leboncoin et Vestiaire par ses liens. `--prouve` rougit. Captures (inventées) :
  `docs/design/avant-apres/en-attente-sites-390-dark.png`, `-sites-1512-light.png`, `-creer-390-light.png`.

### Ce qui manque côté extension (PR 2, en plus des deux points plus haut)
3. **Publier une fiche « En attente » sur Vestiaire** : le lien `?vrm=panneau&page=publier&action=publier&ids=<N°>` ouvre le
   panneau sur vestiairecollective.com avec le N° pré-coché, mais le panneau ne sait publier sur Vestiaire qu'une ANNONCE
   (« Publier aussi sur… », `publierCarte`). Il faut que la page « publier » du panneau reconnaisse un N° de fiche
   `vrm_fiches_neuves` (`origine: 'en-attente'`), lise ses photos dans `studio_photos_{N°}` (`data.photos[{id,img}]`, dataURL
   JPEG) et appelle `publierFicheSite` (catégorie Vestiaire univers/catégorie/sous demandée à lui — la fiche ne la porte pas ;
   marque cherchée dans la liste Vestiaire comme aujourd'hui). Tant que ce n'est pas fait : le panneau s'ouvre, rien ne part.
4. **Lire la marque sur les photos Leboncoin et Vestiaire** aussi (même contrat que Vinted, `lireFiligraneImage` recopié tel
   quel : il lit maintenant à deux échelles) — une ligne `photo_marque_lbc` / `photo_marque_vc` au même format ; l'app ne la
   lit pas encore pour ces sites (à brancher le jour où l'extension l'écrit).


---

## PR 3 (29 nov., lot `en-attente-3`, branche `claude/en-attente-3`)

### Ce qui est livré
- **« Reprendre ses annonces »** (dossier En attente, groupe « Compte bloqué ») pour chaque compte Vinted BLOQUÉ PROUVÉ
  (`is_account_banned` lu, `useComptesBloques` de src/compteBloqueEtat.js — pas su ⇒ rien). La feuille lit SA dernière lecture
  du dressing (`fetchVintedListings` en `harvestOnly` : en ligne + à confirmer + masquées, jamais une vendue ni une supprimée ;
  aucun appel à Vinted) et les fiches des pages (`lireFichesPage` : description, toutes les photos). Règle :
  src/enAttente/reprise.js (`presentesDuCompte`, `annoncesAReprendre`, `fichesDeReprise`).
  Chaque annonce ⇒ un article « En attente » : **N° INCHANGÉ** (celui de `vinted_annonce_numeros[id]`, par identité ; rien au
  pool, aucun N° réservé) ; **photos ORIGINALES** = leurs adresses (`photosOrigine`), telles quelles — **aucune modification,
  aucune marque** dans ce chemin (§3 ; l'audit refuse tout appel à filigrane / canvas / studio dans la règle et l'écran) ;
  titre, description, prix, marque, taille ; `reprise: { uid, itemId, at }`. Une annonce sans N° est DITE et pas reprise ;
  une déjà reprise (ou un N° déjà en attente) ne l'est pas deux fois. IL choisit où republier (« Où le publier », le compte
  bloqué n'y est pas). Écrit par `reprendreAnnoncesEnAttente` (src/App.jsx) sur SON toucher (le plein).
- **La numérotation** (src/ecrans/Comptabilite.jsx) : l'annonce d'ORIGINE (restée sur le compte bloqué) ne compte pas comme
  « ce N° est déjà porté ailleurs » pour SA fiche, et pour ce N° seulement (`originesReprise`) — la nouvelle annonce est reliée
  par les identités habituelles (lien collé, « Réf. VRM-N », son toucher), et reçoit `recreeDe` = l'annonce d'origine : la même
  paire, le même carton, jamais renumérotée par `doublonsAReattribuer`. L'écran En attente ne la dit pas « reconnue » par
  l'annonce d'origine.
- **« Annonces en double »** : un compte relu « actif » qui a des reprises ⇒ ses annonces (relues) dont la paire, même N° par
  identité, est en ligne ailleurs (autre annonce Vinted, lien Leboncoin, lien Vestiaire) — `annoncesEnDouble`. « Supprimer sur
  Vinted » : bouton destructif (2ᵉ toucher = la confirmation) qui ouvre le panneau de l'extension sur CETTE annonce
  (`ouvrirPanneau({ site: 'vinted', page: 'annonces', ids: [id], action: 'supprimer', compte })`, la porte « compte de l'onglet »
  comprise). Jamais automatique.
- Les photos d'une reprise servent aussi « Enregistrer les photos » (adresses d'origine) et le brouillon eBay (eBay les prend
  par adresse, comme « Publier partout » ; aucune copie retouchée).

### Preuves
- `node scripts/audit-identite.cjs` §21 : 50 annonces identiques ⇒ 50 articles, chacun le N° de SON annonce ; photos exactes
  (adresses, ordre), aucune marque, jamais republiée sur le compte bloqué ; la nouvelle annonce reliée par la référence SEULEMENT,
  l'origine n'exclut que SON N° (un autre porteur bloque encore) ; 50 sans identité ⇒ rien relié ; « en double » seulement à
  l'état « actif » et par identité ; lecture du code : aucun pixel touché. Mutations (4) : exclusion d'origine retirée, photos
  tronquées, état « actif » ignoré, annonce sans N° reprise ⇒ rouges.
- `BANC_PORT=8961 node scripts/bancs/en-attente.cjs` : 104 verts (390 / 1512, clair / sombre) — un compte bloqué à reprendre,
  une annonce en double ; « Supprimer » : rien au 1er toucher, le panneau sur CETTE annonce au 2e ; reprise : 2 avec N°, 1 sans
  N° dite, rien écrit avant son toucher ; le compte bloqué absent de « Où les republier » ; 2 articles aux N° 230 / 231, photos
  d'origine exactes, sans marque. Captures (inventées) : `docs/design/avant-apres/en-attente-bloque-390-light.png`,
  `-reprise-390-dark.png`, `-reprise-1512-light.png`.

### Ce qui manque côté extension (PR 3)
5. **Supprimer UNE annonce Vinted depuis le panneau** : le lien `?vrm=panneau&page=annonces&action=supprimer&ids=<id>` coche
   l'annonce, mais le menu « Choisir une action » de Vinted n'a pas « supprimer » (`gestes` de vrm-badge.js : seulement
   Leboncoin). Il faut, pour un compte de l'onglet = le compte de l'annonce, une suppression d'UNE annonce sur SA confirmation
   (comme `supprimerLbcCarte` : « sans retour » rendu d'abord, rien ne part avant). Tant que ce n'est pas fait : le panneau
   s'ouvre sur l'annonce, il la supprime sur vinted.fr lui-même.
6. Rien d'autre : la reprise ne demande aucune écriture de l'extension (la lecture du dressing existe ; les photos d'origine
   sont déjà captées).

## Design 2 (29 nov., lot `en-attente-design`, branche `claude/en-attente-design`)

Julien, sur les captures : « l'affichage est moche et c'est pas clair fait ça mieux ». Présentation et mots SEULEMENT :
aucune règle touchée (identité, N°, filigrane, preuves « en ligne », reprise sans toucher une photo — `audit-identite` §20/§21 verts).

### Ce qui était moche / pas clair (vu sur les captures d'avant)
- La fiche commençait par un N° flottant + 2 lignes d'explication ; la photo, le prix et le PROCHAIN geste n'étaient nulle part en haut.
- « Sur les sites » : 4 rangées de 2 lignes, tous les états du même gris ; rien ne disait lequel demandait un geste.
- « Pour le poster » : des gestes dessinés comme des pages (chevrons), avec des sous-titres techniques (SKU, Réf.).
- Un paragraphe gris sous presque chaque bloc (dossier, reprise, création, marque) ; « Supprimer sur Vinted », « Aucune de celles-ci », « Retirer » désalignés.
- « À confirmer » : la question coupée (« lequel de tes ar… ») et le même titre répété sur chaque candidate.
- Le toast d'un geste se posait SUR le bouton plein de la feuille (illisible) ; le résultat de « Photos », « Copier », « Coller » était perdu.
- Création : un libellé gris au-dessus de chaque case grise (lourd) ; reprise : un paragraphe avant même de dire où.

### Ce qui change (`src/enAttente/EnAttente.jsx`, `en-attente.css`, textes `ea.*` courts dans les 5 langues)
- Fiche : en-tête natif `EnteteArticle` (photo, N° en grand, titre, LE prochain geste : « Note ce N° sur l’article » / « Posté : colle le lien »), le plein dit le même geste.
- Une rangée par site : logo + état court à droite (« À publier », « Posté, pas encore vu », « En ligne » en gras, pastille « À confirmer »).
- Gestes en boutons `Actions` (Photos · Copier · eBay) ; leur résultat s'affiche sous le bouton ; à l'ordinateur « Publier avec l'extension » à droite de son site.
- Les explications sous « Pourquoi ? » (dans la carte) ; le résultat d'un geste au-dessus du bouton du bas (plus de toast caché).
- Dossier : rangées photo + N° + titre + prix + état court ; question « Annonce sans N° : laquelle ? », candidates « C'est celle-ci » (photo 56, N°), « Aucune » avec sa conséquence.
- Reprise : une phrase (« Elles reviennent en attente, N° et photos gardés. »), « Où les republier », prix à droite ; une annonce sans N° en retrait.
- Création : champs en ligne (libellé à gauche, saisie à droite, exemple en clair), « Marquer mes photos » en une ligne.

### Preuves
- `scripts/bancs/en-attente.cjs` : 104 verts (390 tactile et 1512, clair et sombre) ; `--prouve` : les deux mutations rougissent. Le banc charge aussi `styleClarte.js` (« Pourquoi ? » comme dans l'app).
- `audit-identite`, `audit-traduction`, `audit-icones`, `audit-quoi-de-neuf`, `audit-vocabulaire-article` verts ; `npm run build` vert.
- Captures après (regardées) : `docs/design/avant-apres/en-attente-{article,sites,dossier,liste,bloque,reprise,creer}-*.png`.

---

## PR 4 (30 nov., lot `marque-lue`, branche `claude/marque-lue`, extension **5.469.0** `marquelue`)

### La demande (Julien, 30 nov., mot pour mot)
« un onglet dans l'application où je prépare mes photos. Je mets toutes mes photos dedans et je les mets dans un dossier à part
à chaque fois et ça attribue à chaque fois un numéro. Ça modifie la photo pour que ça puisse reconnaître sur Vinted et sur toutes
les plateformes. Comme ça on peut attribuer un numéro avant même de l'avoir posté. » Puis : « mets un plus en plein milieu en bas
dans VRM, même sur téléphone, comme ça on peut préparer les photos et prendre les photos directement dans l'application ».
Il autorise la modification de `vinted-sync-extension/` (partie Vinted comprise).

### 1. L'extension LIT la marque (le trou principal des PR 1-3) — `marquesUnTour` (background.js)
- Le bloc `<filigrane-regle>` = `src/enAttente/filigrane.js` recopié TEL QUEL (sans `export` ; aucun de ses noms n'existait dans le
  fond — vérifié) par `node scripts/audit-marque-lue.cjs --recopie` ; l'audit (C1) refuse toute différence.
- Contexte choisi : le SERVICE WORKER, `createImageBitmap` + `OffscreenCanvas` à la taille de l'image (le même chemin que
  `empreinteDeBlob`, en service depuis la 5.358 : il marche en MV3 ; Orion le reçoit dans sa page de fond). Pas de document
  offscreen (aucun droit de plus).
- Ce qui est lu : les photos 1 à 3 (couverture d'abord, la plus récente d'abord ; puis 2e et 3e) de chaque annonce du dressing
  rangé (en ligne, masquée, **vendue** — `item_closing_action: sold` ; jamais un brouillon ni une annonce retirée), des annonces
  Leboncoin (règle d'image `ad-large`) et Vestiaire (`w=1024`) de SES comptes. ⚠️ Les tailles Leboncoin / Vestiaire réécrites
  ne sont PAS mesurées sur les vrais sites : une adresse refusée ⇒ rien, reprise 24 h après.
- **Rien n'est lu tant qu'aucune fiche marquée n'existe** (`vrm_fiches_neuves[*].marquees`, lu par `lireMain` projeté) ; seules
  les annonces dont la photo date d'après la plus ancienne fiche marquée − 2 jours (`photo.high_resolution.timestamp` :
  présente sur 690 / 693 annonces rangées, mesuré en base le 30 nov. ; `created_at_ts` n'est rangée sur AUCUNE). Date inconnue
  ⇒ pas lue (pas su ≠ récente).
- Bornes : celles des empreintes — budget de LECTURE (classe « photos », `gardeLecture`, les réserves de l'argent et des colis),
  compte CONNECTÉ dans l'onglet (Vinted) / compte ouvert dans un onglet de son site (Leboncoin, Vestiaire : 8 des 20), file
  Vinted `requeteVinted`, une image par tour, 45 s entre deux, sans cookie, 1,5 Mo au plus, 403/429 ⇒ 24 h sans marque sur
  CE site. Un tour sur deux la marque passe avant les empreintes (sinon après) : une seule image par tour.
- **Une photo déjà lue ne se relit jamais** (mémo par ADRESSE `vrmMarquesMemo`, borné à 4 000) ; une annonce dont la marque est
  lue n'est plus lue ; une image refusée est reprise après 24 h.
- Rangé : `photo_marque_{uid}` / `photo_marque_lbc` / `photo_marque_vc`, `data.payload.marques = { [idAnnonce]: '217' }` —
  SEULEMENT un N° lu avec sa somme juste ; lire-fusionner-réécrire (une lecture ratée de la ligne n'écrit rien, le N° reste en file).

### 2. L'app branche Leboncoin et Vestiaire
- `src/enAttente/marquesLues.js` : `lireMarquesLues` ne prend plus que les lignes VINTED (`photo_marque_\d+`) — les identifiants
  Leboncoin sont numériques eux aussi (un id LBC n'est jamais pris pour une annonce Vinted) ; `marquesSitesDe` lit les deux autres.
- `src/enAttente.js` `liaisonsParMarque` : une marque LUE sur SON annonce Leboncoin / Vestiaire relie SEULE la fiche (§2.10 : ce
  qui est certain se remplit seul) par les MÊMES cartes que le lien collé (`vrm_lbc_liens`, `lienVcEnAttente` et ses refus),
  `par: 'marque'` noté. Jamais deviné : fiche marquée par VRM, UNE annonce par site porte ce N° (deux ⇒ aucune), annonce dans SES
  annonces lues, ni annonce ni N° déjà reliés ailleurs. Appelée à l'ouverture d'Annonces et de chaque fiche (`relierParMarques`).

### 3. L'accès : le « + » et « Préparer mes photos »
- **Le rond « + »** au milieu de la barre du bas (`BarreOnglets` `centre`) : SA colonne (56 px, 48 sous 360), deux onglets à
  gauche, trois à droite ; les 5 onglets restent égaux ; 44 × 44 ; jamais « onglet actif » ; à l'ENCRE (noir le jour, blanc la
  nuit — ni vert, ni orange, ni violet). Avec lui l'onglet allumé garde le poids 500 (sinon « Aujourd'hui » était coupé à 390 en
  police de repli). L'ancien disque à éventail (`DisqueEventail`) n'est plus rendu depuis le 21 nov. : il n'y a qu'UN « + ».
- **Ordinateur** (pas de barre du bas) : le même rond « + » dans la TÊTE de la barre latérale (à droite du nom) — pas une rangée
  de plus (une rangée de plus poussait « Communauté » sous le bas de la colonne au zoom 125 %, banc iphone-reprise O) ; **Menu**
  (téléphone) : « Préparer mes photos » en tête de Gestion.
- **La feuille « Préparer mes photos »** (`Creer` en mode `global`, montée à la demande par `HotePreparerPhotos`, évènement
  `vrm:preparer-photos`) : « Prendre » (appareil : `capture="environment" multiple`) et « Choisir » (photothèque, plusieurs d'un
  coup) côte à côte ; chaque prise s'AJOUTE au même dossier (la feuille reste ouverte) ; « Réserver le N° » (la règle existante :
  `prochainLibre`, pool append-only, jamais un trou ni un N° redonné) ; le N° réservé reste affiché (plaque, « Note ce N° sur
  l'article », « Photos » = Enregistrer dans la photothèque pour publier depuis l'app Vinted) ; **« Article suivant »** ouvre un
  dossier neuf (N° suivant).
- **« Marquer mes photos » est désormais ALLUMÉ par défaut** (tant qu'il ne l'a pas éteint) : sa demande est explicite (« ça modifie
  la photo pour que ça puisse reconnaître »). Un réglage posé (allumé ou éteint) ne change jamais. Le texte « un petit code dans le
  coin » (faux depuis la marque invisible) est remplacé.

### Preuves
- `node scripts/audit-marque-lue.cjs` (EXÉCUTE le vrai background.js, `_fond-vm.cjs`, photos INVENTÉES marquées par la vraie règle,
  servies comme images1.vinted.net / img.leboncoin.fr / images.vestiairecollective.com) : 20 verts — N° lu = SON N° (en ligne et
  vendue), sans marque = rien, somme fausse = rien, brouillon / retirée / photo d'avant jamais lues, 2e-3e photos, jamais relue,
  budget de LECTURE, compte de l'onglet, lecture ratée ⇒ rien écrit, **50 photos identiques à 50 N° ⇒ chacune le sien**, Leboncoin
  et Vestiaire. `--mutation` (somme de contrôle retirée dans une copie) ⇒ 2 rouges.
- `node scripts/audit-identite.cjs` §22 : 50 + 50 annonces Leboncoin / Vestiaire identiques ⇒ chacune SA fiche ; deux au même N°,
  pas marquée, pas lu, absente, déjà reliée ⇒ rien.
- `BANC_PORT=8963 node scripts/bancs/preparer-photos.cjs` : 63 verts (390 tactile clair / sombre, 320 tactile, 1512) ; `--prouve`
  (le « + » sans sa colonne ; la marque éteinte par défaut) ⇒ rouge. `en-attente.cjs` 104 verts, `en-attente-filigrane.cjs` vert,
  `barre-achats.cjs` mis à jour (le « + » attendu, A1 / A10).
- `audit-coherence`, `audit-extension-zip`, `audit-photos-comptes`, `audit-meme-photo`, `audit-traduction`, `audit-quoi-de-neuf` verts.
- ⚠️ WebKit (iPhone) PAS lancé ici (navigateur absent, disque plein à ~300 Mo) : le parcours est mesuré dans Chromium en 390 tactile ;
  la CI WebKit (non bloquante) et SON iPhone restent à regarder (plusieurs prises d'affilée).

### Ce qui reste
- **La vraie recompression des sites n'a JAMAIS été mesurée** (Vinted, Leboncoin, Vestiaire, eBay ; HEIC de l'iPhone) : à mesurer
  sur une annonce de test qu'il publie lui-même avec l'extension 5.469.0 (la ligne `photo_marque_{uid}` doit porter son N°).
- **Publier une fiche « En attente » sur Vestiaire depuis le panneau** (point 3 de la PR 2) : PAS fait dans ce lot (lot suivant) ;
  « Supprimer UNE annonce Vinted depuis le panneau » (point 5) non plus.
- eBay : la marque n'est pas lue (le SKU `VRM-{N°}` est déjà l'identité).

---

## PR 5 (30 nov., lot `panneau-vc-supprimer`, branche `claude/panneau-vc-supprimer`, extension **5.471.0** `fichevc` + `supprimervinted`)

Les deux gestes que l'app ouvrait déjà dans le panneau, mais que le panneau ne savait pas faire (points 3 et 5 plus haut).

### 1. Publier une fiche « En attente » sur Vestiaire (`publierFicheCarte`, capacité `fichevc`)
- Le lien de l'app (`?vrm=panneau&page=publier&action=publier&ids=<N°>`, « Publier sur Vestiaire avec l'extension ») ouvre, sur
  vestiairecollective.com, « Publier le N°… sur Vestiaire » (la section « publier » du panneau, Vestiaire seul, sans prix mini) ;
  rien ne part avant SON toucher.
- Le fond relit la fiche (`vrm_fiches_neuves` par `lireMain` projeté : en attente, pas retirée, UN seul N° ; déjà reliée à
  Vestiaire ⇒ refus) et ses photos : la ligne studio du N° (`studio_photos_{N°}`) par des adresses INTERNES
  `vrm-studio:{N°}/{i}` (les octets relus par le fond au moment d'attacher : `photosEnOctets` ; rien n'est copié dans le stockage
  de l'extension) ; une reprise : ses photos d'origine (adresses vinted.net). Puis LE chemin de « Publier sur… » : l'agent recopié
  (`ficheArticle` complété des photos et de la description de la fiche, `planSite`, `envoiPour`) pose SES questions (catégorie
  Vestiaire, état, pointure, marque — réponses retenues dans `vrm_reglages_auto`), la vérification avant publication (`verifVu`),
  puis `publierFicheSite` (un dépôt à la fois, compte unique ouvert, anti-robot, plafond, marque dans la liste de Vestiaire,
  référence `VRM-{N°}` exigée dans la description).
- Le lien de l'annonce publiée est rangé comme avant (`vcPublie` ⇒ `vc_listings.liens`) ; la marque invisible (5.469.0) la
  reconnaîtra aussi.
- Détourage : la règle de Vestiaire ne change pas (les photos du studio ne partent pas chez Photoroom ; « Attacher mes photos sans
  détourage » reste SON choix dans le dépôt).

### 2. Supprimer UNE annonce Vinted depuis le panneau (`supprimerVintedCarte`, capacité `supprimervinted`) — §3
- « Supprimer de Vinted » dans « Choisir une action » (UNE annonce cochée) ; le lien de l'app (« Supprimer sur Vinted », son 2ᵉ
  toucher là-bas) ouvre directement la confirmation de CETTE annonce. JAMAIS automatique, jamais en série.
- Le fond rend d'abord SA confirmation « sans retour » (N°, titre, compte ; « L'article reste dans ton stock, avec son N° ») ;
  seul « Oui, supprimer de Vinted » (`sansRetour`) fait partir le geste.
- Gardes : panneau sur vinted.fr ; annonce relue EN BASE dans le dressing du compte CONNECTÉ dans l'onglet (en ligne ou masquée —
  vendue, retirée, brouillon, autre compte ⇒ refus) ; garde stricte (anti-robot, pause 403/429, compte de l'onglet, repos /
  prudence, plafond de 50 actions, réserve de 5) ; arrêt « Tout arrêter » ; 10 suppressions par heure ; une à la fois ; dans la
  file d'actions (`etapeFormulaire` 'supprimer', la même étape que la republication, par la PAGE de l'annonce dans l'onglet de
  travail). Réponse oui ⇒ notée supprimée (`noterSuppressionCompte`, journal, preuve) ; pas de réponse claire ⇒ « PEUT-ÊTRE
  supprimée, regarde ton dressing », jamais « fait » ; refus ⇒ « toujours en ligne ».

### Preuves
- `node scripts/audit-panneau-fiche-supprimer.cjs` (EXÉCUTE le vrai background.js, base et pages inventées ; les gestes de la page
  remplacés par des espions) : 19 verts — confirmation rendue sans rien envoyer, refus (vendue, retirée, brouillon, autre compte,
  pause, plafond, mauvais site), « peut-être » / « toujours en ligne », fiche inconnue / retirée / en double / déjà reliée,
  questions de l'agent avant tout dépôt, photos internes ⇒ octets de SA ligne studio. `--mutation` (confirmation retirée) ⇒ 5 rouges.
- `audit-coherence`, `audit-extension-zip`, `audit-actions-gardees`, `audit-marque-lue` verts.
- Pas joué ici : le vrai bouton « Supprimer » de Vinted (l'étape `supprimer` de la republication, déjà en service) ni le vrai
  dépôt Vestiaire d'une fiche — à regarder sur son premier essai (panneau : « Publier le N° », puis le dépôt Vestiaire).
