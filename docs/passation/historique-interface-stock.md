# Historique — interface-stock

> Texte déplacé TEL QUEL depuis `CLAUDE.md` le 31 octobre 2026 (allègement du dossier : 1,36 Mo → moins de 60 Ko).
> Rien n'a été réécrit : les paragraphes gardent leur ordre d'origine. Le classement par thème est automatique (mots du titre) — en cas de doute, chercher par `grep` dans tous les `docs/passation/historique-*.md`.

> **28 octobre (nuit, fin) — « de brouillon à en ligne ça marche pas » (5.265) :** mesuré sur l'Air Max 1 refaite à 20:25 :
> brouillon rangé, puis la mise en ligne refusée pour les PHOTOS (`refaire_mise_en_ligne_refusee_400`,
> `vinted_refus_champs_photos`) — des photos neuves en JPEG, acceptées par le brouillon. Cause NON mesurée.
> `completionSecoursPhotos` (Republier, Refaire, Brouillons → en ligne) : attente, nouvel essai avec la forme courte des photos
> (`{id, orientation:0}`, celle des brouillons du navigateur) ; toujours refusé ⇒ photos renvoyées, dernier essai ; le texte exact
> du refus est gardé (`rates.vinted_refus_photos`) pour la passe suivante. Preuve : `audit-recreer.cjs` (110 ; 9 rouges sur la 5.264).

> **28 octobre (nuit, fin) — plus LENT et AU HASARD, et le brouillon disparu (5.263) :** Julien : « la création du
> brouillon a l'air très très rapide, va beaucoup plus doucement pour pas que je me fasse bannir » puis « il doit être
> aléatoire ton comportement ». C'est SA décision (atelier §3, il lance). `pauseRepub` : une pause TIRÉE AU HASARD
> entre deux photos (3–9 s), avant le brouillon ou la création (6–15 s), avant la mise en ligne (15–40 s, était 5 s
> fixe), avant de retenter (8–20 s). Garde-fous inchangés (20 actions/h, file, pause Vinted). L'app attend 8 min
> (republier, refaire) et 6 min (brouillon → en ligne). Et « Brouillons à refaire » disait « rien à refaire » : il avait
> cliqué « C'est réglé » sur la N°72 — une ligne réglée reste joignable (« Le remettre dans la liste »). Le brouillon
> 10574536209 n'est plus dans son dressing (lu complet à 19 h 22, après le passage) : `refaireBrouillon` en refait un
> NEUF depuis le coffre quand une lecture COMPLÈTE du dressing faite APRÈS le passage ne le montre plus (pas su ⇒ comme
> avant). Preuves : `audit-recreer.cjs` (103 ; 3 rouges sur la 5.262), banc `republier.cjs` (« Le remettre »).
> ⚠️ Le contrôle « Noir — publier » du banc `republier` est tombé deux fois sans se reproduire (instable, à surveiller).

> **28 octobre (nuit, fin) — « Erreur lors du chargement de la photo » (5.262) :** Julien, Jordan 3 (brouillon
> 10574927717) : « Vinted a refusé la mise en ligne (400 : Erreurs trouvées — les photos (Erreur lors du chargement de
> la photo…)) ». Cause : `photoReglee` rendait l'ORIGINAL quand les réglages étaient neutres — souvent un WEBP (forme
> `/f800/…webp` du coffre) envoyé sous le nom `photo-N.jpg` ; Vinted le prend puis refuse la mise en ligne. ⇒ un vrai
> JPEG part toujours (réencodé si besoin). Et `publierBrouillon`, sur un refus qui porte sur les PHOTOS d'un brouillon
> fait par VRM (`photosRefusees`), renvoie les photos du coffre de l'ancienne annonce (`photosNeuvesBrouillon`, une par
> photo, ses réglages), remplace celles du brouillon et réessaie UNE fois ; pas de photo dans VRM ⇒ dit, avec le geste
> Vinted. Les brouillons N°2 et N°72 se mettent donc en ligne par « Brouillons → en ligne ». Preuve :
> `audit-recreer.cjs` (99 ; 3 rouges sur la 5.261). ⚠️ Non mesuré : que Vinted accepte les photos renvoyées dans un
> brouillon existant (même `upload_session_id`).

> **28 octobre (nuit, fin) — le nombre max sur les ANCIENS MEUBLES :** « fais pareil pour les anciens meubles ».
> Grille de boîtes, commode, étagère d'avant, casiers, armoire (physique « colonne ») : une boîte par case
> (`capaciteCase`) ⇒ une plaque « max 1 » en façade, en haut de chaque case, taille dans la pièce. Sonde
> `maxCases`. Banc `stock-finitions.cjs` XV (+3 par taille ; plaques retirées ⇒ 6 rouges).

> **28 octobre (nuit, fin) — le nombre max sur les ÉTAGÈRES À BACS :** « fais pareil pour les étagères à bacs ».
> Une plaque « max 1 » en façade, en haut de chaque case (un bac par case), taille dans la pièce ; pas sur une case
> sans plateau dessous (son bac tomberait). Sonde `maxCases`. Banc `stock-finitions.cjs` XII (+2 par taille ; plaques
> retirées ⇒ 4 rouges).

> **28 octobre (nuit, fin) — le nombre max sur les PORTANTS :** « fais pareil pour les portants ». Un cintre porte UN
> vêtement : la plaque « max N » est par BARRE (N = ses cintres où la barre existe), au-dessus de la barre, en façade,
> taille dans la pièce ; barre raccourcie ⇒ N baisse ; barre absente partout ⇒ pas de plaque. Sonde `maxCases`
> (`barre_r`). Banc `stock-finitions.cjs` XI (+2 par taille ; plaques retirées ⇒ 5 rouges).

> **28 octobre (nuit, fin) — le nombre max sur les TABLES aussi :** « fais pareil pour les tables ». Dessus : la plaque
> flotte au-dessus de la plus haute pile possible (comme une pile au sol) ; sous la table : en façade, en haut de chaque
> niveau. Même règle que les étagères (`cap`, pas de plaque sans plateau dessous). Banc `stock-finitions.cjs` X (+3 par
> taille ; table exclue ⇒ 6 rouges).

> **28 octobre (nuit, fin) — le nombre max dans chaque case des ÉTAGÈRES :** Julien : « fais pareil pour les étagères ».
> Étagère métal et bois : une plaque « max N » en façade, en haut de chaque case (N = la capacité de la case, la règle du
> rangement), à taille DANS la pièce (une plaque par case : à taille fixe à l'écran elles couvriraient le meuble vu de
> loin — lisibles en s'approchant). Pas sur une case sans plateau dessous (elle ne tient rien), ni sur une table ou des
> bacs (1). Sonde `maxCases`. Banc `stock-finitions.cjs` IX et XIII (+3 par taille ; plaques retirées ⇒ 4 rouges).

> **28 octobre (nuit, fin) — le NOMBRE max au-dessus de chaque pile :** Julien : « affiche le nombre max au-dessus
> de chaque pile ». `buildPile` pose, au-dessus du couvercle, une plaque « max N » (`plaqueMaxPile`, sprite à taille
> FIXE à l'écran — `sizeAttenuation: false` —, encre sombre, décor seul, raycast vide). Sonde `hauteursMax` rend
> `texte` et `texteY`. Banc `stock-finitions.cjs` XIV (+2 par taille ; plaque retirée ⇒ rouge).

> **28 octobre (nuit, fin) — la HAUTEUR MAX de chaque pile en 3D :** Julien : « montre la hauteur max de chaque pile
> en 3D ». `buildPile` (Room3D) dessine, par pile, un cadre fin gris ardoise jusqu'à `hauteurPile(rows, hauteurs, c)` (la
> règle du réglage, §11) et un couvercle pâle au sommet — décor seul (raycast vide, aucune couleur d'accent). Sonde
> `hauteursMax`. Banc `stock-finitions.cjs` XIV (+4 ; cadre qui ignore `hauteurs` ⇒ 2 rouges).

> **28 octobre (nuit, fin) — l'étagère EN BOIS, et « fais pour tout » :** l'étagère bois (`build: 'metal'`, `bois`)
> avait déjà les plateaux réglables (IX) ; le banc `stock-finitions.cjs` XIII le prouve sur elle (plateau de bois
> dessiné en morceaux, la boîte descend). Tous les meubles à étages de la palette l'ont donc : métal, bois, bacs,
> portant, table. Pas les « Boîtes au sol » (aucun plateau) ni les anciens types cachés (grille, commode, étagère
> d'avant, casiers, armoire : physique « colonne », toute la colonne tombe déjà — y poser des plateaux changerait
> la physique de sa pièce réelle sans qu'il l'ait demandé).

> **28 octobre (nuit, fin) — les PLATEAUX de la pièce 3D, colonne par colonne :** Julien : « fais pareil pour les
> planches de la vue 3D ». Étagère métal ou bois (pas à bacs, pas la table) : `it.planches`, même forme que « Mes
> meubles » (règle déplacée dans `src/stockRegles.js` : `planchesCases`, `planchesRangees`, `plateauxMeuble`,
> `tasserPlateaux`). ABSENT ⇒ tous les plateaux (comme avant). Sans plateau sous une case, ses boîtes tombent dans la
> case du dessous tant qu'elle a de la place (`graviteCases(…, it)`, et `updateItem` tasse toute écriture) ; aucune
> boîte perdue, aucun numéro changé. Réglage : Aménager → toucher l'étagère → « Plateaux, colonne par colonne »
> (`ChoixPlanches plateau`, le même dessin que « Mes meubles »). La 3D dessine les morceaux (`buildMetal`, sonde
> `plateaux`) et ne montre plus de place libre au-dessus d'un plateau qui manque. Ajouter un niveau (en haut) décale
> les plateaux réglés. Banc `stock-finitions.cjs` IX (390/1512 ; `tasserPlateaux` neutralisé ⇒ 4 rouges).

> **28 octobre (nuit) — les PLANCHES et les articles EMPILÉS (Stock → Mes meubles) :** Julien : « quand on enlève un
> article, ceux du dessus descendent — il faut pouvoir faire des barres », puis « pas imaginaires justement ». Les
> planches sont celles de son vrai meuble, DESSINÉES (`data-planche`) : dans l'éditeur, toucher entre deux rangées pose
> ou enlève une planche (`m.planches` = rangées sous lesquelles il y en a une ; le bas du meuble en est une), « Une à
> chaque rangée » / « Aucune ». Case « Articles empilés » (`m.gravite`, éteinte par défaut) : `tasserMeuble` — dans
> chaque colonne, entre deux planches, les articles posent sur celui du dessous ; retirer, sortir, déplacer ou poser
> dans une case du haut passe par elle (`ecrireSlots`), le N° ne change jamais, seule la case. L'article qui descend
> glisse (`vrm-case-tombe`, rien si « réduire les animations »). Changer le nombre de colonnes garde rangée et colonne
> de chaque paire. Banc `stock-planches.cjs` (390/1512 ; mutation « planches ignorées » ⇒ 6 rouges).

> **28 octobre (soir) — Stock sans vendeurx_j, et vue « de loin » :** Julien : « je veux pas les annonces de shop
> cancale » et « la vue d'un peu plus loin ». `comptesStockEcartes` (Mes meubles ET En photos) écarte une fiche dont
> le compte (`accountId`) est masqué, retiré pour de bon, ou n'est plus LIÉ (`vinted_accounts` de l'appareil ; liste
> vide ⇒ seulement masqués/retirés ; fiche sans compte ⇒ gardée). Rien n'est effacé ; c'est dit une fois
> (`data-stock-ecartes`). Taille des cases « De loin » (64 px, défaut) · « Normale » (100) · « De près » (150),
> mémorisée sur l'appareil (`vrm_meubles_zoom`) ; de loin et normale, les meubles se rangent côte à côte. Banc
> `stock-retrouver.cjs` (compte supprimé jamais montré ; de loin par défaut, « De près » agrandit).

> **28 octobre (nuit) — UN bouton « Actions », et seulement les brouillons qui sont sur Vinted (5.252) :** Julien :
> « un bouton Actions dans lequel on a republier, mettre de brouillon à en ligne, de en ligne à brouillon… » puis
> « l'extension capte un ancien brouillon, je veux les brouillons qui sont sur Vinted ». Annonces → **Actions** (un
> seul bouton, `data-actions-ouvrir`, menu `data-actions-menu`) : **Republier** (supprimer et recréer, inchangé) ·
> **Modifier prix ou titre** sur place (`republierVinted`, PUT mesuré, favoris gardés) · **Brouillons → en ligne** à
> la suite, temps fixe ou aléatoire (`publierBrouillon`, seuls les brouillons PRÊTS se cochent) · **En ligne →
> brouillon** (`recreerVinted` + `versBrouillon` : brouillon rangé, son id lu, PUIS l'annonce supprimée ; jamais de
> mise en ligne ; suppression sans réponse ⇒ « peut-être encore en ligne ») · **Voir mes brouillons**. Les quatre files
> = UN composant (`RepublierVinted`, prop `action`, `ACTIONS_REPUB`). La liste des brouillons (`useBrouillonsVinted`,
> §11) : ceux du DRESSING de son compte, datés de cette lecture (« vu sur Vinted il y a 3 h » ; supprimé après la
> lecture ⇒ retiré), + ceux que l'extension a vu enregistrer APRÈS cette lecture ; « Plus sur Vinted » le retire de la
> liste (`vrm_brouillons_ecartes`, synchronisé) jusqu'à ce qu'une lecture PLUS RÉCENTE de son dressing le montre
> encore. Mesuré : le brouillon « Air Max 1 dark teal » (tomj, 3900000011) est bien `is_draft` dans le dressing lu le
> 28 à 11 h — s'il n'est plus sur Vinted, le geste est « Plus sur Vinted » ou rouvrir ce compte sur vinted.fr.
> Preuves : `audit-recreer.cjs` P (56 ; 6 rouges sur la 5.251), banc `republier.cjs` (menu, 3 gestes, « plus sur
> Vinted »). `audit-commandes.cjs` rouge déjà sur main (App.jsx, Stock), pas ce chantier.

> **28 octobre (après-midi) — Republier : photos PAR annonce, temps montrés avant, lettre en bas (5.250) :**
> Julien : « je sélectionne 3 annonces, je modifie toutes les photos des 3 pour qu'elles ne soient pas similaires,
> avec un visuel ; je choisis le temps (aléatoire, 1,23 puis 1,56…) » puis « la même description, absolument tout ;
> une lettre aléatoire tout en bas de chaque annonce ». Étape « 2. Modifier » — RECTIFIÉ le même jour par lui :
> « le réglage que j'applique s'applique à toutes celles que j'ai sélectionnées, toutes les photos de chaque annonce ;
> on ne voit qu'une photo pour éviter que ça encombre l'écran » ⇒ UN réglage pour toutes les photos de toutes les
> annonces choisies, une seule photo (la couverture) par annonce à l'écran, avec « N photos ». Plus de réglage par
> annonce ni de « Varier » (retirés — ne pas les remettre).
> Étape 3 : les temps aléatoires sont TIRÉS avant de lancer et écrits sur chaque ligne (« tout de suite », « +1 min
> 23 s »), « Tirer d'autres temps » ; le moteur suit le temps montré. Description : reprise mot pour mot ; option
> « lettre au hasard tout en bas » (extension 5.250, `msg.lettre`, `EXT_CAPACITES.lettre`) : « \n\n<lettre> » en fin,
> la lettre d'une recréation précédente (`coffre.lettreVRM`) retirée d'abord — jamais d'empilement. (Le brouillon puis
> publier : fait le 28 au soir, voir au-dessus.) Preuves : `audit-recreer.cjs` J (2 rouges sur la 5.249), banc
> `republier.cjs` (rouge sur le build de main).

> **28 octobre — « Republier » sur Vinted, un seul parcours (5.247) :** Julien : « les republications sont
> très bizarres… je veux un bouton républier, la liste de toutes mes paires en ligne, je sélectionne, j'applique
> les modifications et l'annonce se republie ». Cause : « Lots » rangeait des brouillons que la « File » ignorait
> (elle ne faisait qu'une baisse en %). Désormais Annonces → **Republier** (`RepublierVinted`) : choisir les
> paires en ligne → prix (%, fixe, commun, arrondi, terminaison, jamais sous le prix d'achat) et titre
> (préfixe/suffixe/remplacer/supprimer) avec aperçu par paire → case de confirmation → envoi une par une
> (espacement, pause, arrêt), chaque paire dit « republiée » ou « pas faite » + la raison de l'extension. Le prix
> et le titre EXACTS partent (`republierVinted` + `corpsAvecPrixBaisse(…, voulu)`), toujours un `PUT` EN PLACE
> (même annonce, même N°, rien supprimé — §3). « ✨ Préparer », « Lots », « File » ne sont plus proposés
> (composants gardés, injoignables). `EXT_CAPACITES.republiermodif = '5.247.0'`. Preuve : banc `republier.cjs`
> (8 rouges sur l'avant). ⚠️ Exige Chrome sur le bon compte, une sauvegarde coffre et le format de CETTE annonce
> appris (une modification à la main sur Vinted d'abord) ; sinon « pas faite » et la raison.

> **27 octobre (soir) — boutons et disposition revus, couleurs GARDÉES, animation de connexion :**
> Julien : « je veux juste que les boutons, les dispositions soient modifiés… j'aimais bien
> celle d'avant un peu vert » — une palette violette essayée puis REFUSÉE : ne pas la
> reproposer, la palette Perle (pétrole et sauge, `src/themeMineral.js`) reste. 
> `src/styles-disposition.css` (chargé en dernier, aucune teinte neuve, que des variables) :
> grands titres serrés, cartes à 18 px, boutons à 12 px qui s'enfoncent, les 4 compteurs de
> Ma journée en tuiles séparées, trait sur l'écran actif du rail ; et corrige « 0 vente »
> écrit une lettre par ligne sur téléphone quand les ventes sont illisibles. Connexion
> (`AuthScreen`) : aurore de trois halos qui dérivent, étiquettes flottantes décoratives
> (≥ 1200 px, aucun chiffre), entrée en cascade ; rien si « réduire les animations ».
> Verts : journee-widgets, journee-premium, coque-mobile, formes-communes, tdz, csp.

> **27 octobre (soir) — l'ARRIVÉE guidée et le MOUVEMENT :** Julien : « univers personnalisable en un clic,
> avec une voix, une démonstration » et « des effets entre les pages ». `src/Bienvenue.jsx` : pour un compte
> neuf (`premierJour`, après le nuage), une fois — univers Clair/Nuit en un clic (`vinted_dark`), cinq écrans
> de démonstration marqués « exemple », lus à voix haute sur demande (`speechSynthesis` du navigateur, fr-FR,
> gratuit ; la fin de la lecture passe à l'écran suivant ; pas de voix ⇒ pas de bouton), puis « Commencer »
> (Ma journée et ses premiers pas). Jamais le statut fiscal ni une plateforme imposés. Vue ⇒ `vrm_bienvenue_vue`
> (SYNC_KEYS) ; Réglages ne la propose plus (retirée le 27 oct., sa demande). `_porte-banc.cjs`
> la marque vue pour les autres bancs (sauf `vrm_banc_bienvenue`). Mouvement (`styles-mouvement.css`) : entrée
> en fondu de 220 ms à chaque écran (classe rejouée sur `<main>`, rien remonté, animation sans remplissage),
> boutons qui s'enfoncent, rien avec « réduire les animations ». Banc `bienvenue.cjs` (22 contrôles, 390/1512 ;
> rouge sur main ; mutation « sans styles-mouvement » ⇒ 2 rouges). ⚠️ Non mesuré : la voix réelle d'un iPhone.

> **27 octobre (soir) — les ANNONCES en fiches produit, la photo en grand :** Julien : « les annonces sont
> beaucoup trop petites, on ne voit même pas la première photo… on est obligé d'appuyer dessus — fais ça
> comme les pros ». Décision du 26 (« compacte ») RENVERSÉE : chaque annonce est une fiche (première photo
> 4:5 sur toute la largeur, « Boostée » posé dessus, titre, prix + N°, état + logos, achat · mini · refus ·
> Préparer, vues/favoris/âge, « Gérer l'annonce » en bas) ; grille de fiches sur ordinateur, deux par rangée
> au téléphone ; une fiche dépliée prend toute la largeur. `src/styles-annonces-pro.css` chargé EN DERNIER
> (aucun JSX touché, tous les `data-*` gardés) ; entrée en fondu décalé, soulèvement au survol (souris
> seule), rien si « réduire les animations ». Cibles 44 px gardées. Bancs : `annonces-carte` (fiches côte à
> côte, photo pleine largeur), `annonces-ventes-brouillon` (photo ≥ 180 px, 1ʳᵉ annonce ≤ 680 px : 4 rouges
> sur main — 84 px, 685/707 —, vert après), `plateformes-premium` vert.

> **26 octobre — Stock : un assistant, et tout au pavé numérique :** Julien : « le stock 3D n'est
> pas pratique, ne fait pas gagner de temps ; pas d'agent pour créer la pièce et gérer le
> rangement » et « la plupart utilisent un ordi avec un pavé numérique ». Assistant À RÈGLES
> (aucune IA, rien de payant), qui PROPOSE et attend un « oui », ne touche jamais un numéro :
> « Créer ma pièce en 3 questions » (taille, meuble, nombre d'articles → `proposerPiece`,
> src/stockRegles.js : rangées le dos aux murs, allée de 1 m, porte et passage libres ; ce qui
> ne tient pas est dit ; pièce déjà meublée ⇒ une NOUVELLE pièce) ; « Tout ranger » (Ma pièce et
> Liste des cases : `proposerToutRanger`, dans l'ordre des N°, la place la plus basse d'abord,
> les N° qui se suivent ensemble). Au clavier (ordinateur) : un chiffre tapé n'importe où sur
> le Stock ouvre la saisie, N° + Entrée ⇒ déjà rangé : montré ; à ranger : posé à la prochaine
> place libre ; hors stock : jamais rangé ; Échap le ressort. Verr Num éteint compris (le pavé
> envoie « Clear » : on lit `e.code` `Numpad5`). La carte « pièce vide » passe AU-DESSUS de la
> 3D (sur téléphone elle était hors écran) ; feuilles en portail. Banc `stock-assistant.cjs`,
> audit `audit-stock-plan.cjs` (+ 3 mutations).

> **26 octobre — Annonces et Ventes « trop brouillon » (avis d'un ami de Julien) :** dans
> l'espace Vinted, plus de second titre (« Ventes », « Vos ventes », « Annonces en ligne »), ni
> « Annonces de N comptes » sous le sélecteur (sauf connexion refusée) ; « À faire aujourd'hui »
> tient sur une ligne ; « Retirer mon argent » se tait sans argent ; « Bordereaux auto » et « Mes
> vues » dans « ⋯ Outils » à toutes les tailles. Une vente dit sa date et son compte
> (`LigneVenteCompacte sous`) et « À expédier » est en ambre (`data-ton="action"`). Une annonce :
> état + logos sur une ligne (taille seulement si absente du titre, `tailleDansTitre`), vues et âge
> à côté de l'achat, « ⋯ » dans la carte. Mise en page finale de ces deux listes :
> `src/styles-annonces-ventes.css`, chargé EN DERNIER. Banc `annonces-ventes-brouillon.cjs`
> (16 rouges sur main, vert après ; CSS et ton retirés ⇒ 5 rouges). Première vente 844 → 609 px
> (ordinateur), une annonce 159 → 105 px.

> **25 octobre — VRM Capture 1.0.0 indépendant :** source
> `vrm-capture-extension/`, bouton directement visible, sans connexion ni moteur
> VRM. Archives dédiées Chrome et Orion, stockage et indicateur distincts.
> Voir `docs/passation/2026-10-25-extension-capture-independante.md`.

> **25 octobre — Orion iPhone/iPad :** paquet d’import dédié MV2, fond non
> persistant, compat API et chargeur de page. XPI + ZIP identiques et notice
> dans public/. Aucun changement du moteur Chrome 5.222.
> Tests et validateur verts, mais installation Orion/iOS réelle non exécutée.
> Voir `docs/passation/2026-10-25-orion-iphone-ipad.md`.

### L'écran Ventes : 287 cartes, et la frappe qui saccade
**Mesuré le 7 septembre au banc `perfv.cjs`, sur ses vraies données** : l'écran
rend **287 cartes et 8 840 nœuds** d'un coup (page de 19 885 px sur ordinateur,
**46 209 px sur iPhone**). Chaque lettre tapée dans la recherche les refiltrait
toutes : **293 ms par frappe sur ordinateur, 179 sur téléphone** — taper
« salomon » coûtait deux secondes de saccade.
`React.useDeferredValue(ordSearch)` garde le champ instantané et laisse React
refiltrer juste après → **~150 ms**, et le changement de filtre passe de 334 à
~155 ms. Aucun changement de comportement.
- Les **286 photos sont déjà toutes en `loading="lazy"`** — vérifié, ce n'était
  pas là que ça coûtait.
- **La liste ne dessine plus que 60 cartes** (`ventesAffichees.slice(0, ventesMax)`),
  le reste s'ouvre au bouton **« Voir plus — 60 affichées sur 287 »** : le total
  est écrit dessus, rien n'est caché, et **les totaux du haut portent toujours
  sur l'ensemble** (vérifié au banc : 6 695 € / 224 ventes, identiques avant et
  après avoir déplié). Une recherche ou un changement de filtre remet la tranche
  à 60. Mesuré : **8 840 → 2 194 nœuds**, iPhone **46 209 → 11 577 px**, frappe
  ~150 → **~88 ms**.
- La chaîne de filtres vivait **en plein milieu du JSX** : impossible de savoir
  combien de ventes elle rendait sans la recopier. Elle est dans un `useMemo`
  (§11 : une seule règle, un seul propriétaire).
- `perfv.cjs` garde des planchers (frappe < 250 ms, filtre < 300 ms, zéro image
  non paresseuse) aux deux tailles, et vérifie que « Voir plus » ouvre bien la
  suite sans changer les totaux.
  ⚠️ **Piège du banc** : ses mesures de frappe tapent « salomon » et cliquent un
  filtre — la liste tombe à six cartes et le bouton disparaît légitimement. Il
  faut **remettre l'écran à zéro** avant de vérifier la pagination, sinon le
  banc mesure son absence comme un défaut.


### L'écran Achats : même tranche, et un piège TDZ payé cash
Onglet « Tous », mesuré au banc : **72 880 px de page sur iPhone** — quatre-vingt-six
écrans — pour **544 commandes rendues d'un coup**. Même traitement que les
ventes : `achatsAffiches` dans un `useMemo`, 60 cartes dessinées, bouton
**« Voir plus — 60 affichés sur 534 »**. Mesuré : **8 844 → 1 261 nœuds**,
**72 880 → 9 415 px**, recherche 227 → **69 ms**.
- Le prix s'écrivait **à l'anglaise** (« 21.0 € », « 6.73 € ») : le montant brut
  de Vinted recopié tel quel. Deux décimales et une virgule.
- ⚠️ **§4.6 payé cash** : posé trop haut, ce `useMemo` s'exécute avant
  `trackForBuy`/`achatStage` → **« Cannot access 'Xc' before initialization »**,
  écran Achats mort. Il vit après `achatStage`.
- ⚠️⚠️ **ET LE BANC N'A RIEN VU** : le garde-fou d'écran affiche un vrai texte,
  sans débordement et sans `pageerror` (React attrape l'exception) — donc
  « aucun écran vide », « aucune erreur d'app », **rendu conforme**. C'est la
  CAPTURE qui l'a vu. `verif_visuel.cjs` teste désormais la présence de
  « n'a pas pu s'afficher / Cannot access / is not defined ».


### Le mode sombre s'arrêtait aux composants
Mesuré le 9 septembre, app **en sombre** : les cartes étaient bien à
`rgb(26,31,39)` … et **`document.body` à `rgb(246,247,249)`**, le gris clair.
Cause : `index.html` ne gérait le sombre que par **`prefers-color-scheme`**,
c'est-à-dire la préférence du **système** — alors que le mode sombre de VRM est
un **choix** rangé dans `vinted_dark` (§7 : « mode sombre choisi, pas inversé
automatiquement »). `C` était bien remplacé pour React ; le **document**, lui,
restait clair. Téléphone en clair + app en sombre, et il obtenait :
- une **barre d'état blanc cassé** au-dessus d'une app noire (`theme-color`
  valait `#F6F7F9`) — sur l'iPhone où il l'a ajoutée à l'écran d'accueil ;
- un **éclair de gris clair au rebond de défilement** : iOS peint le fond du
  BODY quand on tire au-delà de la page ;
- des **champs natifs en clair** (`color-scheme` n'était posé nulle part) — la
  date d'« Import des emails » sortait en boîte blanche dans l'app sombre.

⇒ Le thème est **estampillé sur la racine** (`data-theme`), par un script de
démarrage d'`index.html` **avant le premier rendu** (sinon l'app s'affiche en
clair puis bascule) et tenu à jour par un effet au clic. Les deux lisent
`vinted_dark` : une seule source (§11).
⚠️ Le média utilisait `#0E1116` alors que `THEMES.dark.bg` vaut `#11151B` — une
**troisième** valeur de fond sombre traînait dans le projet. Une seule reste.
⚠️ Le banc `verif_dark.cjs` mesure la **luminance**, pas une chaîne : comparer à
« #11151B » serait vert le jour où la palette change de teinte. Ce qui doit
rester vrai : le fond du document est sombre, la barre d'état suit, les champs
natifs suivent, et la **hiérarchie rail < page < carte** tient (0,0029 <
0,0073 < 0,0135). **8 échecs** sur le code d'avant (4 contrôles × 2 tailles).


### « Les annonces que l'on sélectionne » — le cross-posting part d'un CHOIX
Demande de Julien, 11 septembre : « lorsqu'une annonce est publiée sur n'importe
quel compte associé à VRM, je veux que ça publie les annonces que l'on
**sélectionne** sur Leboncoin, eBay, etc. »
Mesuré avant de coder : le « peu importe le compte » **était déjà vrai**
(`buildLbcData` balaie `harvest_*_listings`, tous comptes confondus). Ce qui
manquait, c'est le **choix** : la file prenait TOUTE annonce numérotée en ligne.
- Le choix vit dans `vinted_annonce_numeros[id].mp` — **la même ligne** que le
  numéro, le prix d'achat et le prix plancher. L'app en est propriétaire,
  l'extension le LIT (§11, exactement comme `minPrice`).
- ⚠️ **`undefined` (jamais touché) ≠ `false` (retiré exprès)**, et le défaut de
  Leboncoin vaut **oui** : passer d'un coup à « rien n'est sélectionné » aurait
  vidé sa file du jour au lendemain. *Une nouveauté ne doit pas éteindre ce qui
  marchait.*
- ⚠️ `updatePair` **effaçait l'entrée** quand numéro et prix d'achat étaient
  vides : cocher une annonce sans numéro perdait le choix à la ligne suivante.
  `mp` compte maintenant comme une valeur.
- ⚠️ §7 : « Aussi sur » écrit sur 44 cartes est UNE phrase. Elle vit **au-dessus
  de la grille** (avec le compte, calculé dans `annStats` — même base que la
  grille, §11) ; sur la carte il ne reste que la **puce**, dont l'état change
  d'une carte à l'autre — c'est elle qui distingue, pas le libellé.
- ⚠️ **Une annonce retirée ne disparaît pas en silence** : l'écran Leboncoin dit
  combien et où ça se règle, et « Tout est publié 🎉 » ne s'affiche plus quand
  la file est vide **parce que tout a été décoché** (deux causes, deux phrases).
- ⚠️⚠️ **C'EST L'EXTENSION QUI FILTRE** : une version antérieure à la **5.54**
  enregistre bien le choix mais prépare TOUTES les annonces. D'où
  `EXT_CAPACITES.places = '5.54.0'` — sans quoi l'app promettrait « la puce
  décide » à une extension qui ne sait pas le faire, pour la **quatrième** fois.
  `audit-coherence.cjs` l'a d'ailleurs attrapé tout seul : j'avais déclaré la
  capacité sans l'inscrire dans `FONCTIONS`, il est sorti rouge.
- `scripts/audit-places.cjs` exécute le VRAI `buildLbcData()` dans un `vm` sur
  trois annonces de **deux comptes** : choisie → dans la file · retirée → pas
  dans la file · jamais touchée → dans la file. Il vérifie aussi que **l'app et
  l'extension appliquent la même règle** (elles calculent la file chacune de leur
  côté — le panneau tourne sur leboncoin.fr, où l'app n'est pas chargée).
  **6 échecs** sur le code d'avant.


### ⚠️⚠️ « TROUVE UN MOYEN DE LE FAIRE » — ET LE MUR QUE J'ANNONÇAIS N'EXISTAIT PAS
Julien, 13 septembre : « ça me fait télécharger des photos dans mon ordi, ça ne
met pas la catégorie ni le reste donc bon », puis « **trouve un moyen de le
faire** ».

J'avais refusé la publication automatique sur **deux** arguments. Le premier
était **faux**, et je l'avais écrit deux fois dans ce dossier sans jamais
l'essayer : « un navigateur interdit de remplir un champ fichier par
programme ». **Mesuré dans Chromium** : ce qui est interdit, c'est
`input.value = '/chemin/photo.jpg'`. **`input.files = dataTransfer.files`
marche** — la page reçoit un vrai `File` (nom, taille, type), l'événement
`change` part, et le glisser-déposer synthétique marche aussi.
⇒ *Une impossibilité qu'on n'a pas mesurée est une opinion.* Avant d'écrire
« c'est impossible », l'essayer — ça coûtait dix lignes et un banc.

**Ce qui est livré (mesuré au banc sur le VRAI `lbc.js`)** :
- **Les photos s'ATTACHENT au formulaire** — plus rien ne touche son disque. Le
  fond lit les octets (le CDN Vinted n'a pas d'en-tête CORS, la page seule ne
  peut pas), le panneau fabrique les `File` nommés `VRM-{n°}-{i}.jpg` et les
  attache. **3 photos attachées, 0 téléchargement** au banc ; **6 échecs** sur le
  code d'avant, dont « il a demandé 3 téléchargements » et « 0 fichier attaché ».
- **La catégorie et l'état sont choisis.** Les listes déroulantes ne sont pas des
  `input` : `findField` ne les voyait même pas — c'est *exactement* pourquoi « ça
  ne met pas la catégorie ». `choisirListe` ne retient une option que si son
  libellé **correspond vraiment** ; sinon elle laisse vide. *Une catégorie fausse
  fait plus de mal que pas de catégorie* (leçon eBay), et on ne prend jamais « le
  premier de la liste ».
- **Le bandeau écrit le CHIFFRE** : « 3 photos attachées », ou la raison quand il
  n'y en a aucune. Jamais « ton annonce est prête ».

⚠️ **CE QUI MANQUE ENCORE POUR PUBLIER TOUT SEUL, ET C'EST MESURABLE** : le dépôt
Leboncoin est un formulaire **en étapes**, et je n'en ai jamais vu qu'**une**
(`lbc_recon`, 2 août : un seul champ, `name="subject"`). L'extension enregistre
désormais **chaque étape distincte** (`lbc_recon.etapes` — noms de champs,
libellés d'options, présence d'un champ fichier ; **aucun contenu saisi**). Un
seul dépôt fait à la main suffit à me donner la carte complète. **Ne pas écrire
le clic « Publier » avant d'avoir ces étapes** : ce serait promettre ce qu'on n'a
pas mesuré, le défaut le plus coûteux du projet.


### ⚠️⚠️ « 64 EN LIGNE » ET « 63 » — LE COMPTE EXCLU N'ÉTAIT PAS ENCORE ARRIVÉ
Vu **au rendu, sur ses vraies données** : l'écran Annonces annonçait **64 en
ligne**, le Tableau de bord **63**. Une notion, deux nombres (§11) — et le
commentaire du tableau de bord affirmait pourtant, en toutes lettres, « compte
EXACTEMENT ce que montre l'onglet Annonces ».
⚠️ **Et ni l'un ni l'autre n'avait tort.** La cause n'était dans aucun des deux
calculs : le compte **`vendeurx_p`, exclu**, est déclaré **dans le nuage**, et
les deux écrans lisent cette liste **dans le navigateur, au MONTAGE**
(`useState(() => load('vinted_accounts_hidden'))`). Sur un **appareil neuf** elle
est vide — donc le compte exclu compte, jusqu'à ce qu'un second passage trouve
le `localStorage` rempli par `cloudLoad`. Mesuré : l'écran Annonces rendait
**64 au premier passage et 63 au second**, et le tableau de bord l'inverse.
C'est §5.49 mot pour mot (la carte des points relais), sur la donnée qui dit
**quels comptes il a mis de côté**.
⇒ Rattrapage par **`onCloudReady`** des deux côtés, et le calcul du tableau de
bord **attend le nuage** (ce sont des réglages synchronisés, pas des réglages
d'appareil). ⚠️ On ne remplace que ce qui est resté **VIDE** : sinon une
exclusion faite pendant le chargement serait écrasée. Mesuré après, sur la vraie
base : **63 / 63 dans les deux ordres** (avant : 64/63 et 64/63).
⚠️⚠️ **ET J'AI D'ABORD CORRIGÉ LE SYMPTÔME.** Premier jet : faire *publier* le
nombre par Annonces et le faire *consommer* par le tableau de bord (le motif de
`vrm_colis_prets`). Ça marchait dans **un** ordre et pas dans l'autre — et
surtout ça **figeait un 64 périmé**. *Un écart entre deux écrans n'est pas
toujours un problème de propriétaire : ici les deux lisaient la même chose, au
mauvais moment.* Retiré, et la cause corrigée.
⚠️⚠️ **ET LE CONTRÔLE NE PEUT SE DÉCLENCHER QUE SUR LE PREMIER ÉCRAN RENDU** :
dès le second, `cloudLoad` a rempli le navigateur et tout s'accorde. Mes deux
premiers jets enchaînaient les onglets dans la même page — **verts sur le
défaut**. `comptes.cjs` ouvre donc **deux contextes NEUFS**, un par écran, avec
l'exclusion déclarée **uniquement dans le nuage**. Sur le code d'avant :
**Annonces 48 · Tableau de bord 47** — rouge. *Un contrôle qui ne peut pas
échouer est pire qu'absent.*
⚠️ **Et j'ai avalé `projette()` en découpant un banc** (§4.11) : le bloc que je
remplaçais s'étendait jusqu'à la fonction suivante, et `verif_visuel.cjs` est
mort sur « projette is not defined ». *Une coupe se vérifie sur ce qui RESTE.*


### ⚠️⚠️ « BONJOUR JULIEN » — LE PREMIER ÉCRAN D'UNE NOUVELLE PERSONNE MENTAIT TROIS FOIS
Demande de Julien, 16 septembre : « continue à améliorer l'app pour qu'elle
accueille bientôt de nouvelles personnes. »

**Mesuré AU RENDU, pas dans le code** (§6.2), sur une installation neuve : base
**cloisonnée**, session valide, **zéro ligne**. Ce que voit la première vendeuse
qui ouvre VRM, en haut du tout premier écran :
> **Bonjour Julien**
> Rien d'urgent — ta boutique tourne. 👌
> 🎉 **Tout est à jour !** Rien à expédier, rien à retirer, aucun message en attente.
> *Profite — ou va sourcer de nouvelles paires.* 👟

Trois affirmations fausses d'affilée — **son prénom**, l'état de **sa boutique**,
l'état de **ses données** — et la seule ligne vraie (« Lie un compte Vinted »)
était en gris, 13 px, tout en bas. C'est « Tout est publié 🎉 » sur une file
jamais lue (écran Leboncoin), posé sur l'écran d'accueil de quelqu'un qui
découvre l'app.

- **Le prénom est un réglage synchronisé** (`vrm_prenom`, champ dans Réglages →
  Ton compte), **vide par défaut** : l'accueil dit alors « Bonjour » tout court.
  ⚠️ **On ne le déduit PAS de l'email** — « boite-d » n'est pas un prénom, et
  un prénom inventé est un faux : *mieux vaut un blanc qu'un faux* (§5). Lu au
  montage, donc rattrapé par `onCloudReady`, et seulement s'il est resté VIDE
  (§5.49). ⚠️ **Julien devra taper le sien une fois** — jusque-là son accueil dit
  « Bonjour ».
- **Une boutique jamais branchée ne se fête pas.** La liste vide a ici une
  **cause connue**, et une cause connue se dit : la carte des premiers pas
  nomme les quatre gestes dans l'ordre (dézipper · charger dans
  `chrome://extensions` · **se connecter à l'extension avec le même email que
  sur VRM** · ouvrir vinted.fr une fois), avec le **lien de téléchargement du
  zip**. Le geste, jamais la promesse : l'app ne sait pas si l'extension est
  installée sur cet appareil ni si la personne passera sur Vinted, elle ne
  promet donc aucun délai.
- ⚠️ **TROIS ÉTATS, JAMAIS DEUX** : `premierJour` exige `accountsReady` (la
  lecture est revenue) **et** `!baseKO` (elle a réussi). Sans ça une base qui
  hoquette accueille quelqu'un qui a **neuf comptes** par « installe
  l'extension » — le mensonge du 10 septembre, retourné. `journee` ne recevait
  d'ailleurs **pas** `accountsReady` (elle est montée à part, `tab==='journee'`,
  hors de la table `map` — exactement comme lors du premier correctif de
  `baseKO`).
- ⚠️ §7 : une fois la carte posée, la ligne grise « Lie un compte Vinted
  (⚙️ → Comptes liés) » disait la même chose en plus petit. Elle ne reste que
  pour le cas où la journée a **quand même** des actions sans aucun compte lié
  (des colis repérés par email) — là seulement elle apprend quelque chose.
- `scripts/bancs/premierjour.cjs` : **42 contrôles**, et 10 rouges de plus sur le build d'avant (§6.1). ⚠️ **Il n'a besoin d'AUCUNE fixture** — une installation
  neuve, c'est une base vide : rien de réel ne transite, il vit donc entièrement
  dans le dépôt.
  - Le contrôle du prénom ne cherche **pas le mot « Julien »** (ce serait posé
    sur l'orthographe, et vert le jour où quelqu'un met un autre prénom en dur) :
    il rend **deux fois, avec deux valeurs du réglage**, et exige que le bonjour
    **suive la donnée**.
  - Et il vérifie **les deux autres sens**, sans quoi *ne rien fêter du tout*
    passerait tous les contrôles : un compte lié et rien à faire ⇒ la fête
    revient ; base injoignable ⇒ ni fête, ni « installe l'extension ».
  - Le lien du zip est vérifié **par son `href`** (un geste qui se clique ne se
    voit pas dans `innerText`) **et** par l'existence du fichier pointé — un
    bouton qui mène à un 404 est le défaut du pipeline Factures.
- ⚠️ **VINGT-ET-UNIÈME fois qu'un de mes contrôles crie au loup**, et c'est mon
  balayage d'exploration : `/NaN/i` attrapait « mainte**nan**t ». `NaN` se
  cherche **sensible à la casse**.


### ⚠️⚠️ « CE N'EST PAS NATUREL » — L'ACCUEIL ÉTAIT UNE NOTICE DE MONTAGE
Julien, 16 septembre, en regardant le premier écran : « bien mais pas encore
parfait, **ce n'est pas naturel** ». Il avait raison, et c'est §2.7 mot pour
mot : quatre étapes numérotées d'un coup, « dézippe », « Mode développeur »,
« extension non empaquetée » — du vocabulaire d'informaticien sur la toute
première page, à quelqu'un qui n'en est pas un.
⇒ **UNE seule étape à la fois**, en gros et en français ; les autres restent
visibles **en sourdine** (on veut savoir ce qui reste, pas tout lire). Une barre
de progression à trois segments, et l'écran **avance tout seul** — le pont
prévient dès que l'extension répond, et **on le dit** : c'est ça qui fait qu'on
se sent accompagné plutôt que mis au travail. Quatre étapes sont devenues
**trois** : télécharger et installer, c'est UN geste vu de l'utilisateur.
- **Le prénom se demande à l'inscription**, pas dans Réglages : c'est la
  question la plus naturelle du monde à ce moment-là, et personne ne va la
  chercher dans un écran de réglages. **Facultatif** — un champ obligatoire de
  plus pour un bonjour serait un péage. Même réglage `vrm_prenom` que le champ
  de Réglages (§11).
- ⚠️⚠️ **IL Y AVAIT DEUX ONBOARDINGS, ET ILS NE DISAIENT PAS LA MÊME CHOSE.**
  Le tableau de bord récitait « 3 étapes » — **sans lien de téléchargement**,
  en nommant « Boutique Exemple – Vinted Sync » (**la boutique de quelqu'un
  d'autre**, pour un nouveau venu), et **sans l'étape qui sépare les vendeurs**
  (se connecter à l'extension avec le même email). Ma journée en disait quatre,
  mesurées. Deux écrans, deux consignes, sur les deux premières pages. §11.
  ⇒ `PremiersPas` porte la règle, les deux écrans la **rendent**. Le banc exige
  que **les trois gestes soient nommés sur les DEUX** — chacun identifié par ce
  qu'il DÉSIGNE (une adresse, une notion, un domaine), jamais par sa phrase.
- ⚠️⚠️ **ET LE TABLEAU DE BORD FÊTAIT « ✅ Tout est à jour » JUSTE SOUS LA CARTE
  QUI VENAIT D'EXPLIQUER QUE RIEN N'ÉTAIT BRANCHÉ** — un écran qui se contredit
  à deux centimètres d'écart. C'est le **troisième** « tout est à jour » du même
  écran (§ « ce banc ne rendait que les 4 écrans »), et le premier vu sur une
  installation neuve. La carte du dessus dit déjà quoi faire : ici on se tait
  (§7, une cause une phrase).
  ⇒ « c'est son premier jour » est UNE notion : elle est décidée **dans la
  coque** (`premierJour`) et consommée par les trois écrans.
- ⚠️ **Leboncoin fêtait « Tout est publié 🎉 (toutes tes paires numérotées en
  ligne sont sur Leboncoin) » sur une base à ZÉRO annonce.** Troisième cause
  d'une file vide, après « lecture ratée » et « tout décoché » : *il n'y a
  encore rien*. Une cause connue se dit. Quatrième cause au passage : des
  annonces en ligne mais **aucune numérotée**.
- ⚠️ **« Réception des emails · 3 transporteurs silencieux »**, en ambre, avec
  trois « aucun email reçu » en ROUGE — à quelqu'un qui vient de créer son
  compte. Rien ne se tait : **rien n'a commencé**. Trois états, jamais deux —
  et une fausse alerte est ce qui fait cesser de lire les vraies.
  ⚠️ **§4.6 PAYÉ CASH, ENCORE** : posé après `detail` (un élément JSX construit
  IMMÉDIATEMENT), `aucunEmailDeSuivi` a tué l'écran Achats sur « Cannot access
  before initialization ». **C'est le RENDU qui l'a vu**, pas le build.
- ⚠️ **VINGT-TROISIÈME fois qu'un de mes contrôles crie au loup**, et quatre
  d'un coup : ils cherchaient les PHRASES d'avant (« pas connectée à ton
  compte », « AUTRE compte », « n'a pas répondu »). Les états étaient tous
  corrects — seul le texte avait changé, et il devait changer, c'était la
  demande. ⇒ **La carte PORTE l'état décidé** (`data-etape`) et le banc juge
  **l'état et ses conséquences** (quel bouton, quelles adresses nommées) ; le
  texte reste libre. C'est la seule forme qui survive à une réécriture.
- ⚠️ **Et le banc MOURAIT sur un port déjà pris** (EADDRINUSE) au lieu de
  rapporter — septième fois. Il dit maintenant « le port est pris, relance-le
  seul ».
- **10 rouges** sur le build d'il y a une heure, 0 après.


### ⚠️⚠️ ET SUR SON IPHONE, L'ACCUEIL DEMANDAIT L'IMPOSSIBLE
Mesuré au rendu à **390 px avec `isMobile + hasTouch`**, juste après la passe
« naturel » : la carte des premiers pas déroulait quand même « va sur
`chrome://extensions` », « allume Mode développeur », « Charger l'extension non
empaquetée » — **et proposait de TÉLÉCHARGER un zip sur un téléphone**, où il
ne sert à rien. La seule ligne vraie (« fais-le une fois sur un ordinateur »)
était en tout petit, tout en bas, sous la barre de navigation.
C'est l'écran que Julien ouvre le plus souvent, et c'est du travail impossible.
⇒ **On ne devine PAS « c'est un téléphone » : on mesure l'ENTRÉE.**
`useSansSouris()` = `(pointer: coarse)` **ET** `(hover: none)` — aucune souris du
tout. C'est vrai des téléphones comme des tablettes, et ça reste vrai le jour
où la marque change ; un portable tactile, lui, déclare `pointer: fine` et **rien
ne change pour lui**. Vérifié dans le Chromium du banc : `coarse/nohover` valent
`true/true` en mobile et `false/false` en bureau.
⇒ Dans ce cas, **aucune marche à suivre Chrome, aucun bouton de téléchargement**,
et on dit **où** ça se passe (« ouvre vrm.center dans le Chrome de ton
ordinateur — tu y retrouveras exactement cet écran »). Un `matchMedia` qui lève
rend `false` : « pas su » garde le comportement d'avant.
- ⚠️ **Le banc vérifie L'AUTRE SENS** : *tout retirer partout* passerait le
  contrôle. Sur ordinateur, la marche à suivre **et** le zip doivent rester.
- ⚠️ **Et « Taux marge 0% » sur le premier tableau de bord** : sans aucune
  vente, c'est **0 ÷ 0** — un chiffre fabriqué présenté comme un fait. §7 : un
  zéro qui veut dire « on ne sait pas » s'écrit `—`, avec la raison (« dès ta
  première vente »).
  ⚠️ **VINGT-QUATRIÈME cri au loup, attrapé avant de partir** : mon premier jet
  interdisait « 0% » sur **toute la page** — il attrapait « Remplissage garage
  0% », qui est une **vraie** mesure (rien n'est rangé). On juge la carte
  concernée, pas la page.
- **3 rouges** de plus sur le build d'il y a une heure ; `premierjour.cjs` est à
  **48 contrôles**.


### ⚠️⚠️ LA PORTE D'ENTRÉE PROMETTAIT UNE PROTECTION QU'ELLE N'AVAIT PAS MESURÉE
Même passe, même écran d'accueil — mais **avant** la connexion. La dernière
phrase que lit quelqu'un juste avant de confier ses jetons Vinted disait :
> « Chaque vendeur ne voit que ses propres données.
> **L'isolation est appliquée par la base, pas par l'application.** »

Elle s'affichait dès que **`CLOISONNE`** était vrai — et `CLOISONNE` mesure une
seule chose : **la colonne `owner` EXISTE**. Or la migration autorise
explicitement de s'arrêter là (« *garde RLS désactivé, n'applique que l'étape
1* »). Dans cet état la porte promettait l'isolation pendant que le panneau de
Réglages disait, **sur la même base**, « la clé publique permet encore de tout
écrire et effacer ». **Deux verdicts sur une notion (§11)** — et le faux était
celui qu'une nouvelle personne lit en premier.
⇒ La porte **mesure** : `sondeLectureSansCompte()` (une lecture, zéro écriture,
§2.3) rend **trois états** — encore lisible · fermée · **pas su**. On n'affirme
rien tant qu'on ne sait pas, et on n'accuse pas non plus.
⇒ **La règle est extraite et PARTAGÉE** : le panneau de sécurité la consomme au
lieu de la réécrire. Une seule des deux corrigée, et les deux écrans divergent
de nouveau.
- ⚠️ **VINGT-DEUXIÈME fois qu'un de mes contrôles crie au loup**, et c'est la
  récidive exacte de `sbGetTout` : `audit-chiffres.cjs` exigeait le mot `null`
  **dans l'expression** de la sonde. Devenue un appel de fonction partagée, la
  règle était **mieux tenue qu'avant** et l'audit tombait au rouge. Il suit
  maintenant l'expression **jusqu'à sa définition** — et il reste rouge quand on
  réaffaiblit la fonction (prouvé).
- Le banc couvre les **trois** états, y compris « sonde muette : aucune promesse
  **et** aucune accusation ». Sur le build d'avant, c'est la sonde muette qui
  échouait aussi : elle promettait l'isolation sans avoir rien pu mesurer.


### ⚠️⚠️ « LE BOUTON TÉLÉCHARGER MES DONNÉES ME RENVOIE SUR "COMPTE BLOQUÉ" »
Demande de Julien, 19 septembre : son **compte pro Vinted est bloqué**, il a
besoin de l'export de ses données pour le récupérer, et le bouton des réglages
le renvoie sur la page « ton compte est bloqué ». Il a une **session** — c'est
l'interface qui refuse, pas la connexion.

⚠️ **CE QU'IL NE FAUT PAS FAIRE, ET LA RAISON EST UNE MESURE.** Sur les
**41 chemins d'API** que son extension a observés en tout (`harvest_*_seen_urls`,
11 lignes), **aucun** ne concerne un export. Cet endpoint n'a **jamais été vu**.
Écrire un appel vers une adresse devinée est exactement ce que ce dossier
interdit partout — et ici ça partirait depuis la session d'un compte **déjà
bloqué**, c'est-à-dire au pire endroit possible : du trafic inhabituel sur ce
compte-là est ce qui transforme un blocage contestable en blocage définitif.
⇒ **C'est son navigateur qui mesure et qui rapporte** — la méthode du formulaire
eBay et des étapes Leboncoin : *faire mesurer par ce qui y a accès.*

⚠️⚠️ **ET LA MESURE QUI MANQUAIT EST LE STATUT.** Deux situations
**indistinguables** de l'extérieur, et qui n'appellent pas du tout le même geste :
- la requête d'export **part** et le serveur la refuse (**403**) ⇒ aucun
  contournement côté navigateur ne servira jamais, la voie écrite est la seule ;
- la requête **ne part pas** parce que c'est seulement la page qui redirige ⇒ la
  donnée est peut-être atteignable.

Le mouchard notait le **chemin** et **pas le statut** ; et il ignorait tout ce
qui n'est pas `/api/`, donc une page de réglages ne laissait **aucune trace**.
⇒ `noteSeen(url, method, status)` relève `MÉTHODE chemin → statut` (dernier
statut vu + combien de fois : « 403 une fois » et « 403 à chaque essai » ne se
lisent pas pareil), et note aussi les **pages** qui parlent d'export, de données
ou de compte — pas les autres (§7 vaut aussi pour un diagnostic).
- **La promesse de confidentialité ne bouge pas** : chemin + méthode + statut,
  **jamais** le corps, **jamais** les paramètres d'URL, et les identifiants
  numériques deviennent `{id}`. Le banc tape un corps et une adresse email dans
  la requête et exige qu'ils **ne partent pas**.
- ⚠️⚠️ **ET `storeSeenUrls` ÉCRASAIT LA LIGNE À CHAQUE VISITE.** Une page ne fait
  qu'une poignée d'appels : le passage suivant remplaçait donc tout ce qui avait
  été appris ailleurs. C'est ce qui explique les **41 chemins seulement** sur
  11 comptes alors que chaque visite en voit une dizaine. Pour un diagnostic dont
  le but est d'attraper **UN endpoint vu UNE fois**, écraser était fatal. Il
  fusionne, et **ne réécrit pas sur une lecture ratée** — `audit-fusion.cjs`
  porte le cas (la quinzième ligne de cette famille).
- `scripts/audit-endpoints-vus.cjs` **charge le vrai `inject.js` dans une vraie
  page** (§4.10) et regarde ce qu'il ENVOIE : **13 contrôles**, dont **5 rouges** sur le
  code d'avant — dont « et avec son CODE DE RÉPONSE : `[]` ».
- **Aucune entrée d'`EXT_CAPACITES`** : l'app ne promet rien de neuf, c'est une
  mesure. Extension en **5.78.0**, zip régénéré, `EXT_ATTENDUE` suivie.
- ⚠️ **Ce qu'on détient DÉJÀ du compte bloqué**, mesuré : l'identifiant de
  moisson `3170782324` porte le login **`leax5723`** et sa capture s'arrête
  net le **11 août** — 2 annonces (dont une à 49 € encore en ligne), 1 vente,
  4 achats, 10 conversations, un porte-monnaie. **132 Ko que Vinted ne lui montre
  plus**, exportés et envoyés. Ne PAS mettre cet export dans le dépôt : vrais
  acheteurs, vrais messages, dépôt public.
- La voie écrite est prête et ne dépend pas de l'interface :
  `docs/demande-rgpd-vinted.md` (art. 15 · art. 15.1.h · **art. 22.3, droit à
  une intervention humaine** quand un automate a décidé · sommes retenues).
  ⚠️ **Ne pas demander l'effacement** : la CNIL dit que ce n'est pas un droit
  absolu après un blocage, et ça **contredit** une demande de récupération.
  ⚠️ **L'adresse du DPO n'est pas affirmée** : je n'ai pas pu la lire depuis une
  source primaire, le document renvoie donc à la page de la CNIL qui la porte
  (`cnil.fr/fr/cnil-direct/question/1991`). *Mieux vaut un blanc qu'un faux.*

⚠️⚠️⚠️ **IL A CLIQUÉ, ET LE RELEVÉ EST ARRIVÉ VIDE — DEUX DÉFAUTS, TOUS DEUX DE MOI.**
Mesuré dans la minute : `harvest_390000009_seen_urls` écrite par la **5.79.0**,
donc la liste noire ne bloquait bien rien (c'était juste). Mais **0 réponse**, et
les 5 chemins relevés étaient ceux de son **dressing**, pas de la page de
réglages.

1. ⚠️⚠️ **`content.js` RELAYAIT UNE LISTE DE CHAMPS FIXE.** `inject.js` envoyait
   bien `reponses` ; le relais recopiait `kind, type, id, url, method, body,
   csrf, b64, paths` — **et rien d'autre**. La donnée mourait **entre deux
   fichiers qui avaient tous les deux raison**. C'est `storeLbcRecon` (qui
   rangeait clé par clé et perdait `etapes`) **une couche plus tôt**.
   ⇒ Le relais recopie désormais **tout** ce que la page envoie, sauf son
   étiquette ; `from` et `domain` restent posés par NOUS (la page ne les dicte
   pas). *Un raccord qui énumère ne transporte que ce qu'on a pensé à écrire.*
   ⚠️ **ET MON BANC NE POUVAIT PAS LE VOIR** : il lisait le `postMessage` **dans
   la page**. Il prouvait donc que `inject.js` ENVOIE, jamais que ça ARRIVE.
   *Un contrôle qui s'arrête au message prouve le message, jamais la donnée* —
   le dossier l'écrivait déjà pour `storeLbcRecon`, et j'y suis retombé. Le banc
   charge maintenant le **VRAI `content.js`** et juge ce qui en sort.
2. ⚠️⚠️ **LE VIDAGE À 5 s NE LAISSE AUCUNE CHANCE À UNE PAGE QUI REBONDIT.** Il
   clique, Vinted le renvoie **aussitôt** sur « compte bloqué » : la page est
   déchargée bien avant les 5 s, et `pagehide` ne sauve rien (un `sendMessage`
   depuis une page qui se décharge part rarement). C'est **exactement** le cas
   qu'on cherche à mesurer, et c'était le seul qu'on ne pouvait pas voir.
   ⇒ Ce qui est intéressant part **sur-le-champ** : tout appel qui **échoue**
   (≥ 400) ou tout appel sur un chemin de compte/export déclenche le vidage
   immédiatement.
- `audit-endpoints-vus.cjs` est à **18 contrôles**, et les deux nouveaux défauts
  sortent **7 rouges** sur la 5.79.0 — dont « les codes de réponse survivent au
  relais : `[]` » et « rien relayé après 800 ms ».
- ⚠️ **Le même motif dort dans `lbc.js`** : son relais énumère aussi, kind par
  kind. Complet aujourd'hui, mais c'est la même fragilité — à recopier en entier
  le jour où on y touche.
- Extension en **5.80.0**, zip régénéré, `EXT_ATTENDUE` suivie.

⚠️⚠️ **ET C'EST LUI QUI A VU LE TROU : « le compte shop cancale devait être
ignoré par l'extension ».** Il avait raison de demander — `vendeurx_j`
(uid **390000009**) est dans `vrm_blocked_accounts`, la liste des comptes
supprimés DÉFINITIVEMENT, et c'est elle qui l'empêchait de « revenir tout le
temps ». **Mesuré, en exécutant le vrai `background.js`** : cette liste ne porte
que sur `captureDomain`, c'est-à-dire sur les **JETONS**. Ni `storeSeenUrls` ni
`storeHarvest` ne la consultent — ils ne lisent que le cookie de session
(`activeAccountId`). Donc le relevé partira, et **le compte ne réapparaît pas
dans l'app** : elle lit ses comptes dans la table `vinted_accounts`, jamais dans
`app_data`. Vérifié aussi : `content.js` tourne sur **toutes** les pages Vinted
quel que soit le compte connecté.
- `audit-endpoints-vus.cjs` porte les deux moitiés : le relevé **EST** écrit pour
  un compte de la liste noire, **et aucun jeton ne l'est**. Sans la seconde,
  « faire marcher le diagnostic » pourrait ressusciter le compte — exactement ce
  qu'il ne veut pas. Et sans la première, quelqu'un « compléterait » la liste
  noire un jour en l'étendant au diagnostic, rendant muet le seul compte qu'on
  cherche à documenter.
- ⚠️ **EFFET DE BORD À LUI ANNONCER, PAS À DÉCIDER POUR LUI** : comme
  `storeHarvest` n'est pas filtré non plus, passer sur `vendeurx_j` va aussi
  **remoissonner ses annonces, ventes et messages** dans `harvest_390000009_*`.
  C'est une LECTURE sur ses propres données (§3 l'autorise), et ça peut lui
  servir pour récupérer le compte — mais des annonces d'un compte écarté peuvent
  ressortir dans certaines listes, comme le fait déjà l'orphelin `3170782324`.
  *Je n'invente pas une règle de plus sans qu'il ait tranché.*

⚠️⚠️ **ET J'AI DÉTRUIT MON PROPRE TRAVAIL EN VOULANT REBASER.** La recette de
rebase de ce dossier (`git checkout -B branche origin/main && git checkout <sha>
-- .`) est écrite pour du travail **COMMITÉ**. Lancée sur un arbre qui portait
cinq fichiers **non commités**, elle les a remplacés par la version du commit :
`inject.js`, `background.js`, `manifest.json`, `EXT_ATTENDUE`, `CLAUDE.md` et
`audit-fusion.cjs` sont repartis en arrière d'un coup, sans un mot. Seul le
fichier **non suivi** (`audit-endpoints-vus.cjs`) a survécu — l'inverse de
l'intuition.
⇒ **On commite AVANT toute manipulation de branche**, jamais après. C'est §2.1
(« pousse à chaque modification ») qui protège aussi de ça, et c'est la seule
fois où l'avoir oublié a coûté du travail.


### ⚠️⚠️ « IL N'Y A QUE 5 PHOTOS » — ET MA « MESURE » DE COMPTE PRO ÉTAIT UN FRAGMENT D'URL
Julien, 19 sept. : « sur les comptes **particuliers** tu peux en mettre jusqu'à
**15** ; c'est sur les comptes **pro** où tu peux en mettre que **5** si tu
n'achètes pas le pack. Je veux toutes les photos de l'annonce Vinted sur
Leboncoin si c'est du compte particulier. » Puis, quand je lui ai répondu « ton
compte est pro » : **« non là c'est compte particulier »**. Il a raison, il
possède le compte.
⚠️⚠️ **MON PREMIER JET AFFIRMAIT « son compte Leboncoin est PRO
(`online_store_id`) » — c'était FAUX, et c'est le piège §6 mot pour mot.** En
remesurant : `lbc_accounts` est **vide** (`[]`) — le type de compte n'a **jamais
été capté** — et `online_store_id` n'était qu'un **bout de chemin d'URL** dans
`lbc_recon.paths` (`.../online_store_id"`), pas un champ de compte. J'ai lu le
mauvais champ et j'en ai tiré une affirmation, exactement ce que ce dossier
interdit. *Avant d'affirmer un fait sur ses données, vérifier le NOM et la FORME
du champ ; un fragment de chaîne n'est pas une mesure.*
**Ce qui EST mesuré, sur sa vraie base** : ses annonces Vinted captées portent
**au plus 6 photos** (`vinted_item_details`, 118 objets : `1→14 · 3→1 · 4→5 ·
5→38 · 6→60`, **aucune au-dessus de 6**). Et **ce n'est pas une troncature de
notre côté** : la capture garde jusqu'à **20** photos (`background.js:2610`,
`slice(0,20)`), le `slice(0,6)` de `lbc.js:489` ne concerne que les **vignettes
d'aperçu** du panneau. Donc ses paires ont réellement ≤ 6 photos — cohérent avec
« 5 en moyenne » mesuré le 12 sept.
⇒ **Le « 5 » qu'il voit = le nombre réel de photos de CETTE annonce-là** (38 de
ses annonces en ont exactement 5, 60 en ont 6). Ce n'est ni un plafond de
compte, ni un `slice` : l'extension envoie déjà **toutes** les photos qu'elle a.
- `attacherPhotos` **envoie jusqu'à 15** (`slice(0,15)`, `photoBytes … max:15`,
  contre 10 avant). C'est **correct pour un compte particulier** (15 autorisés),
  et sans risque : sur-fournir ne fait que laisser Leboncoin ignorer le surplus.
- ⚠️⚠️ **CE QUE JE CROYAIS ÊTRE LA VÉRITÉ ÉTAIT ENCORE FAUX** : j'avais écrit
  « ses annonces portent ≤ 6 photos ». C'était le compte **CAPTÉ**, pas le réel.
  Vinted DIT le vrai nombre dans `nPhotos` : **mesuré, ses annonces ont 7 à 16
  photos** (médiane ~12 ; distribution sur 784 : le gros entre 11 et 14). On n'en
  captait que **≤ 6** — il en manquait donc **la moitié**. Le « 15 » n'est PAS
  latent : c'est la **capture** qui plafonnait (voir la section suivante).
- **Aucune entrée d'`EXT_CAPACITES`** : le pont `photoBytes` respecte déjà `max`
  (`photosEnOctets(urls, max)`), rien de neuf n'est promis à l'app.


### ⚠️⚠️ ET C'ÉTAIT BIEN LA CAPTURE — LE CARROUSEL VINTED CHARGE SES IMAGES AU FUR ET À MESURE
Julien, 19 sept. : « c'est peut-être parce que la capture Vinted ne prend que
5 photos ». **Il avait raison.** `readListingDetailFromPage` (dans
`vinted-panel.js`) lisait les photos **du DOM**, et seulement `img[src*="vinted.net"]`.
Or le carrousel Vinted est **lazy** : les slides pas encore affichées n'ont pas
de `src` (leur URL vit dans `srcset`/`data-src`), donc elles étaient **perdues**.
D'où le plafond mesuré à 6 (les seules chargées d'emblée), qui n'a **rien** à
voir avec le type de compte.
⇒ `ajoute(u)` collecte désormais `src`, `srcset`, `data-srcset`, `data-src` des
`<img>` **et** les `<source srcset>`, toujours filtré au même domaine + grand
format (`f800|f1200|tc`). Et il **dédoublonne par IDENTITÉ de photo**
(`cle` = URL sans la query ni le segment de format) : une même photo vue en f800
**et** f1200 ne compte qu'une fois — sinon Leboncoin recevrait un doublon (défaut
que l'ancien code avait **aussi** : il ajoutait la photo principale deux fois).
- ⚠️ **§4.10 : cette fonction n'avait jamais tourné hors de Chrome.**
  `scripts/bancs/photos.cjs` extrait la VRAIE fonction (AVANT = `HEAD`, APRÈS =
  arbre) et les exécute sur **le même** carrousel synthétique où seules 5 images
  ont un `src` et le reste vit en lazy : **AVANT perd les 3 slides lazy et
  double la principale ; APRÈS capte les 9, sans doublon.** C'est un vrai
  avant/après (§6.1), pas « la fonction n'existait pas ».
- ⚠️⚠️ **CE QUE JE NE PEUX PAS PROUVER D'ICI, ET QUI RESTE À MESURER** : que le
  DOM réel de Vinted expose bien ses slides lazy dans `srcset`/`data-src`. Le
  banc prouve que **si** elles y sont, on les prend ; il ne prouve pas qu'elles
  y sont (je n'atteins pas Vinted, 403). *Le seul verdict : qu'il rouvre, avec
  la 5.87, une annonce qui a plus de 6 photos sur Vinted — puis on relit
  `vinted_item_details` et on compte.* Si ça reste à 6, les photos vivent dans
  la DONNÉE de la page (JSON embarqué), pas le DOM, et c'est la prochaine passe :
  faire mesurer par ce qui y a accès, comme le formulaire eBay.
- **Aucune entrée d'`EXT_CAPACITES`** : c'est une correction de capture, pas une
  promesse neuve. Extension en **5.87.0**, zip régénéré, `EXT_ATTENDUE` suivie.


### ⚠️⚠️ « ÇA NE CLIQUE PAS SUR LA CATÉGORIE » — VU AU RENDU : DES RADIOS + UN « CONTINUER »
Julien, 20 sept., capture d'écran de l'étape 1 du dépôt à l'appui : « ça ne clique
pas sur la bonne catégorie, et ça ne clique même pas ; je veux que ça fasse ça,
tout le reste, et que ça appuie sur Continuer ». **Mesuré au rendu (§6.2)** : la
catégorie n'est PAS une liste — c'est **trois boutons radio** (« Mode >
Chaussures », « Loisirs > Sport & Plein air », « Mode > Vêtements »), plus un
champ « Ou choisissez une autre catégorie », et un bouton **Continuer** dessous.
`choisirComposant` (combobox) et `choisirListe` (`<select>`) ne voyaient donc
**rien** ici.
⇒ **`choisirCategorie(ad)`** clique le RADIO dont le libellé contient sa
catégorie (`ad.category` = « Chaussures ») — une correspondance, jamais « le
premier ». **`cliquerContinuer()`** enchaîne l'étape : il clique un bouton
**« Continuer »/« Suivant »** et **JAMAIS** un bouton qui **publie/dépose/valide/
paye/finalise** (`BTN_PUBLIER` l'écarte, §3/§5). **`avancer()`** l'appelle une
fois par étape (signature), avec quelques essais puis abandon — si ça n'avance
pas, c'est qu'un champ **obligatoire non devinable** manque (ex. **Univers***),
et on le **DIT** (« un champ obligatoire reste à choisir ») au lieu de tourner en
rond. Câblé dans `fillNow` (passif), `prefill` et `fillNowForce`.
- ⚠️ **« Publier » reste À LUI**, toujours (aucune publication à l'aveugle). Ce
  qui part tout seul : titre, description, prix, référence, photos, pointure,
  état, **catégorie**, et l'enchaînement **Continuer**. Ce qui reste manuel :
  les attributs qu'on ne devine pas (Univers/Type/Couleur/Marque) et le clic
  final Publier.
- `bancs/leboncoin.cjs` sert l'étape catégorie (radios + Continuer + Publier) :
  **le radio « Mode > Chaussures » est coché, « Continuer » cliqué une fois,
  « Publier » JAMAIS** (0 clic). Extension en **5.92.0**, zip régénéré,
  `EXT_ATTENDUE` suivie. Aucune entrée d'`EXT_CAPACITES` (l'app ne promet rien
  de neuf : c'est le panneau qui agit, et le manifeste continue de dire « c'est
  toi qui cliques sur Publier »).


### ⚠️ « FLOUTER LES DÉJÀ PUBLIÉES » + « LE DESIGN FAIT SIMPLE » + « JUSTE UN BOUTON QUI PUBLIE »
Demande de Julien, 19 sept. Trois points, traités selon ce qui est HONNÊTE :
1. **Flouter les annonces déjà republiées** (« les Nike Sacai, on les a déjà mises
   sur Leboncoin »). `cardHtml` estompe (`.card.deja` : opacity .5 + grayscale) et
   **désactive « Tout préparer »** toute paire dont NOTRE `VRM-{n°}` est repéré sur
   la page Leboncoin (`pageRefs`, une IDENTITÉ, jamais un titre — §5), avec un
   badge « ✓ déjà en ligne ». ⚠️ Le signal PERSISTANT (ref trouvée dans ses
   annonces captées) ne s'allumera qu'une fois ses ads captées (5.88 + sa visite) ;
   d'ici là c'est le scan de page qui l'alimente.
2. **Design aligné sur la signature de VRM (§7)** : fini l'orange Leboncoin
   partout — encre ardoise `#10151B`, **UNE** couleur d'accent (bleu `#1E5FCC`,
   rare), fond gris froid `#F6F7F9`, ombres à deux couches, et **une seule forme
   de bouton** (hauteur/rayon/graisse). CSS only, aucune logique touchée ; le banc
   `leboncoin.cjs` reste vert.
3. ⚠️⚠️ **« juste appuyer sur un bouton et que ça publie » — PAS écrit, et c'est
   la règle du projet.** Le clic « Publier » et le remplissage des listes
   d'attributs (Univers/Type/Pointure/Marque/Couleur/État) sont des **composants
   React** dont je n'ai **jamais vu** le DOM de sélection (Leboncoin me renvoie
   403), et la valeur soumise est un **CODE**, pas le libellé. Un mauvais attribut
   sur une annonce **publiée** est le coût le plus élevé du projet (leçon eBay).
   *Écrire le clic « Publier » à l'aveugle serait le défaut le plus coûteux.* Ce
   que fait déjà « Tout préparer » (mesuré, sûr) : attache les photos, remplit
   titre + description + prix (en centimes) + référence, ouvre la page. **Ce qui
   débloque le bouton unique** : qu'il fasse UN dépôt à la main avec la 5.88+ (la
   capture `optcodes` + `lbc_recon.etapes` relève alors le DOM réel des listes) —
   ensuite on câble le remplissage des attributs code-certains (Pointure, État) et
   l'enchaînement des étapes, prouvé au banc sur la vraie forme. On ne promet pas
   avant d'avoir mesuré.
- Extension en **5.89.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : estompage + design, rien de neuf n'est promis.


### ⚠️ « CAPTE TOUTES LES PHOTOS EN PASSIF » — L'EXTENSION LIT LE DÉTAIL, SANS OUVRIR L'ANNONCE
Julien, 20 sept. : « je veux que ça capture toutes les photos en passif, dès que
j'ouvre Vinted, je veux pas aller sur l'annonce ». **Mesuré sur sa base** : la
liste du dressing (`harvest_{uid}_listings`, ce qui charge quand il ouvre Vinted)
ne porte, par annonce, que **la couverture** (`photo` = UN objet) + le **vrai
compte** (`nPhotos`, ex. 9). Le jeu complet ne vit **que** dans le détail de
l'annonce. Lire les photos « du DOM » (5.87) exige donc d'ouvrir chaque annonce —
exactement ce qu'il ne veut plus.
⇒ `capterPhotosAnnonces(uid)` (background) tourne à **chaque visite Vinted**,
après la moisson : il prend SES annonces **en ligne** (`harvest_{uid}_listings`)
dont `nPhotos > photos déjà captées`, et va lire `/api/v2/items/{id}` pour en
extraire **toutes** les photos (`saveItemDetail`). C'est une **lecture sur ses
propres annonces** (§3 l'autorise), la forme exacte de `capterRetraits` /
`capterReleves`, avec les **mêmes garde-fous** : compte connecté (`garde`),
**3 par visite**, une par une, pas de nouvel essai avant 24 h. En quelques
visites, tout se remplit **tout seul** — la pastille « X/Y photos » de l'écran
Annonces passe au vert sans qu'il ouvre rien.
- ⚠️ **L'endpoint de détail n'a jamais été observé d'ici (403).** `urlsPhotosDeItem`
  lit `item.photos[].full_size_url|url` **et**, si cette forme ne donne rien,
  balaie la réponse pour toute URL d'image `vinted.net` — puis note un diag
  (`photos_annonce_ecrit` / `_refuse_{status}` / `_vide`) + un échantillon des
  **clés** (jamais le corps). Si l'extraction rate, la prochaine visite me dira
  la vraie forme (*faire mesurer par ce qui y a accès*), sans deviner.
- **On n'écrit jamais moins qu'on a** (`saveItemDetail` ne remplace pas par du
  vide) ; une lecture ratée de `vinted_item_details` (`null`) ⇒ on ne rejoue pas.
- `scripts/audit-photos-passif.cjs` **exécute** le vrai `background.js` dans un
  `vm` : complète les annonces à qui il manque des photos (jeu **complet**, pas
  la couverture), **ignore** fermées / 1 photo / déjà complètes, **borne à 3**,
  s'arrête si `garde` refuse. **§6.1 prouvé en RÉAFFAIBLISSANT** (retirer le
  filtre « en ligne » ⇒ une annonce fermée est lue → le contrôle mord). **11
  contrôles.** ⚠️ §6.3 dans mon propre banc : le mock devait honorer la
  **projection** `items:data->payload->items` (sinon `rows[0].items` = undefined,
  0 photo sur un code intact) **et** la lecture-après-écriture.
- **Aucune entrée d'`EXT_CAPACITES`** : c'est de la CAPTURE (l'app ne promet rien
  de neuf, la pastille lit ce qui est là). Extension en **5.95.0**, zip régénéré,
  `EXT_ATTENDUE` suivie.


### ⚠️ « SUR QUELLE PLATEFORME EST CHAQUE PAIRE » + PAIRES QUI DORMENT (écran Annonces)
Julien, 20 sept. : « dans les annonces, dis sur quelle plateforme est chaque
paire » + « paires qui dorment ». **Le « paires qui dorment » existait déjà**
(`annStats.sleeping`, `SLEEP_DAYS=30`, tri « Qui dorment 😴 », bandeau,
assistant de baisse de prix) — on l'a **rendu visible par carte**, pas refait.
- **Sur quelle plateforme — ce qui est PROUVÉ seulement.** Pastille **« ✓ sur
  Leboncoin »** quand `vinted_lbc_posted.ids` contient `item.id` (l'id d'annonce
  Vinted, exactement ce que `markPosted` écrit → correspondance directe, §5,
  jamais par titre). Chargé comme `listingDates` ; **lecture ratée/vide ⇒ Set
  vide ⇒ aucune pastille** : on n'affirme JAMAIS « publiée » à tort (sous-affirmer
  ne trompe pas, une fausse pastille verte si). Rendu en pastille ardoise pleine
  (`C.text`/`C.card`) — **pas de nouvelle couleur** (§7 : une seule teinte
  d'accent ; pas de vert en dur).
- **Pastille « 😴 en ligne depuis X j »** sur les paires qui dorment (âge de
  `listedAgeDays`, la date de mise en ligne captée ; `null` ⇒ rien, on n'invente
  pas d'ancienneté, §5.34). Le chiffre, jamais la promesse.
- ⚠️⚠️ **« SUR QUEL COMPTE Leboncoin » RESTE MESURÉ IMPOSSIBLE** (§ « où est la
  paire »). `lbc_accounts` vide, `lbc_listings` = des annonces qui ne sont pas
  les siennes : tant que ses PROPRES annonces LBC ne sont pas captées (5.98 + une
  vraie visite « mes annonces » sur Leboncoin, forme à voir), l'app **n'affiche
  pas** le compte ni un « publiée » déduit d'une capture. La seule source
  honnête aujourd'hui est SA marque `vinted_lbc_posted`. *On collecte, on
  vérifie, PUIS on promet.* **Rien touché dans l'extension** cette passe (pas de
  bump, pas de zip) : ce serait du code spéculatif sur une donnée absente.
- `npm run build`, `verif_visuel` (annonces rendues aux deux tailles, aucun
  crash/blanc/débordement), `audit-chiffres/variables/boutons/icones` : verts.


### ⚠️ « CAPTE TOUTES MES PHOTOS » — TROIS VOIES, ZÉRO RAFALE (3 octobre, 5.144)
Julien : « tu peux pas tout capter d'un coup ? imagine 100 annonces ». **Non — un
envoi de 100 requêtes à Vinted en quelques secondes = signature de robot =
blocage** (`leax5723`, §3). On refuse « tout d'un coup » définitivement. Les
trois voies SÛRES, mesurées dans le code :
1. **À l'affichage (gratuit, illimité, déjà là)** — `vinted-capture.js` lit photos
   + description **de la page qu'il ouvre lui-même** : **zéro requête** à Vinted
   (c'est lui qui l'a chargée). `onPage()` tourne à la 1re page ET à chaque
   navigation, re-essais lazy. C'est le vrai levier de vitesse : parcourir ses
   annonces les capte en entier, instantanément. Rien à coder.
2. **Au clic « Publier » (1 lecture, sur son clic)** — `completerPhotosSiManque`
   dans `publierDepuisApp`, AVANT de construire l'ad : si la paire n'a aucune
   photo captée, on va la chercher tout de suite (`completerPhotos` → page de
   l'annonce, sous garde de LECTURE, dans la file Vinted). Il ne publie plus sans
   photos, sans attendre le fond. §4.10 : exécuté au banc (capte si manque, ne
   relit pas si déjà là).
3. ⚠️⚠️ **La capture de fond AFFAMAIT les vraies actions.** `capterPhotosAnnonces`
   passait par `garde` → **budget d'ACTIONS** (20/h, partagé avec accepter une
   offre, générer un bordereau). `tickPhotos` tourne chaque minute, 20/tour : elle
   **vidait le budget**, et les offres/bordereaux tombaient en « 20 actions dans
   l'heure ». Or lire la page de SES annonces est une **LECTURE** (§messagerie
   5.135 : « une lecture ne consomme pas le plafond d'actions »). ⇒ `gardeLecture`
   + `compterLecture` : un **budget de lecture séparé** (20/h aussi). Ça
   n'ACCÉLÈRE pas (monter le chiffre = deviner le seuil de Vinted, refusé §3) —
   ça **empêche la capture d'affamer les actions**.
- `audit-photos-passif.cjs` : **21 contrôles**. §6.1 prouvé — budget d'actions
  PLEIN : code d'avant **0 lecture** (2 rouges), après **lit quand même** et le
  budget d'actions reste intact. Extension **5.144.0**, zip régénéré,
  `EXT_ATTENDUE` suivie. Aucune entrée d'`EXT_CAPACITES` (pacing interne +
  lecture à la demande ; l'app ne promet rien de neuf gaté sur une version).


### Logo iPhone : icônes PWA régénérées (3 octobre)
`apple-touch-icon.png` + `icon-192/512/maskable` portaient encore l'ancien logo
orange ; régénérées depuis `logo-vrm.png` (VRM Noir), maskable avec marge sur
fond `#07090D`. iOS cache l'icône d'accueil : retirer le raccourci et le rajouter.


### Le stock 3D à la souris (4 octobre)
Julien : « améliore le stock en 3D pour que ce soit facile à la souris, mets-toi
à la place de l'utilisateur ». **Mesuré d'abord** : quatre réglages posés sur
OrbitControls, tout le reste aux défauts — sur sa pièce (17 × 10 m) un carton
faisait ~11 px, la molette avançait de 5 % par cran vers le CENTRE de la pièce
(le meuble visé sortait de l'écran), la vue traînait 9 images derrière la main.
- **Réglages** (`Room3D`) : amortissement 0,2, rotation 0,6 à la souris,
  `zoomToCursor` + `zoomSpeed 3` (≈ 14 %/cran vers le point visé), déplacement
  au sol, distance max = 1,35 × la vue d'ensemble (44 m → ~27 m chez lui), cible
  **bornée à la pièce** (on ne passe plus sous le plancher). Ce sont des valeurs
  de RESSENTI : à ajuster avec sa main, sans toucher à la logique.
- ⚠️⚠️ **UN CLIC DROIT POUVAIT RETIRER UN CARTON.** `pd`/`pu` ne regardaient pas
  le bouton : un clic droit sans bouger (le début d'un déplacement de vue) sur
  une pile choisie ouvrait la saisie « laisse VIDE pour la retirer ». Seul le
  bouton gauche « tape » désormais.
- ⚠️⚠️ **LE SURLIGNAGE NE TOUCHAIT JAMAIS LES CARTONS** : il teintait
  `material.emissive`, or un carton porte un TABLEAU de six matériaux — une pile
  n'était jamais surlignée, et dans une grille c'étaient les cases VIDES qui
  s'allumaient (matériaux partagés en prime). Remplacé par des **contours**
  posés sur la boîte englobante, couleur d'accent (§7 : plus de rouge, réservé
  au doublon de numéro). La recherche vise **le carton précis** (`pileIdx`/`num`),
  plus toute la pile.
- **Survol** (souris seulement) : curseur main / attraper, contour, et une bulle
  dont le texte vient **des données** (nom du meuble, N° du carton). Les
  étiquettes flottantes ne volent plus les clics (`raycast` vide).
- **Double-clic** : se mettre en face d'un meuble ou d'une case (vol de 420 ms,
  sortie douce, **interrompu dès qu'on attrape la vue**). ⚠️ Sur une case d'un
  meuble DÉJÀ choisi, le clic simple attend 280 ms : sans ça le 1er clic du
  double-clic ouvrait la saisie et le 2ᵉ tombait dessus (vu au banc). Choisir un
  meuble reste instantané.
- **Clavier** (la zone prend le focus) : ← → tourner, ↑ ↓ + − zoomer, Début
  toute la pièce, F de face, Échap désélectionner. **Mouvement réduit** respecté
  (pas de vol, pas d'inertie).
- ⚠️ **La carte de l'audit disait « ← → font quitter le Stock » : FAUX** — le
  Stock n'est pas dans les onglets du bas, `slideTab` l'ignore. Le contrôle que
  j'avais écrit pour ça ne pouvait pas échouer (prouvé en retirant la garde : il
  restait vert) : retiré. *Un contrôle qui ne peut pas échouer est pire
  qu'absent.*
- **Pas fait, et pourquoi** : le rendu à la demande (la boucle tourne en continu,
  ombres 2048 à chaque image) — c'est l'étape qui peut FIGER l'écran sans erreur
  si une mutation oublie de redemander une image ; à faire seule, avec son
  propre banc. Les étiquettes à taille constante à l'écran, l'aide au premier
  passage, un canvas plus haut sur ordinateur.
- Banc `garage3d.cjs` (pièce inventée, il vit dans le dépôt) : survol, clic
  droit, surlignage du carton cherché, molette, clavier, double-clic. Preuve par
  **réaffaiblissement** (la sonde n'existe pas sur le build d'avant, donc « rouge
  avant » n'y prouverait rien) : remettre le clic droit qui tape → **2 rouges** ;
  retirer l'attente du clic → le double-clic **rouge**.


### ⚠️⚠️ « ANNONCES = LES PAIRES EN LIGNE MAINTENANT » — LA RELECTURE PUBLIQUE DE SES AUTRES COMPTES (11 octobre, 5.167)
Julien : « j'avais supprimé mes annonces sur Vinted… il y avait encore toutes mes
annonces sur VRM… trois fois la même paire alors qu'il n'y a qu'une seule
annonce. Il faut que ce soit les paires qui sont en ligne actuellement. »
**Mesuré (lecture seule)** : le dressing d'un compte n'est relu que quand Chrome
est CONNECTÉ dessus (un seul jeton vivant à la fois). `vendeurx_e` (10 annonces
« en ligne ») et `vendeurx_b` (6) n'avaient pas été relus depuis le 8 octobre
22 h 30 : tout ce qu'il y avait supprimé ou republié depuis restait affiché.
- **L'extension relit ses AUTRES comptes à chaque visite** — la vue PUBLIQUE de
  leur dressing (`GET /api/v2/wardrobe/{profil}/items`, ce que voit n'importe
  quel visiteur), avec les cookies de l'onglet, **jamais** le jeton d'un autre
  compte (`activeFetchAll` reste retiré). `relireAnnoncesAutresComptes` :
  uniquement des comptes À LUI (`vinted_accounts`), jamais un masqué ni un
  supprimé (`vrm_blocked_accounts`, `hidden` — une de ces listes illisible ⇒
  personne ; « refusé par Vinted » est une liste PROPRE À L'APPAREIL, que
  l'extension ne voit pas — revue ci-dessous) ; 3 comptes par visite, pas un
  compte relu depuis moins de 30 min ; une requête à la fois dans
  `requeteVinted`, pause/frein respectés (un 403/429 écarte le compte 24 h —
  revue ci-dessous) ; budget de LECTURE (`gardeLecture`, classe `enligne` :
  après l'argent et les colis, AVANT les photos — revue) ; toutes les pages jusqu'à
  `total_entries`, un article d'un AUTRE membre ⇒ lecture rejetée, et une
  réponse **sans total annoncé** (forme inattendue, page vide sans pagination)
  ne décide RIEN — rangée, elle aurait fait « partir » toutes ses annonces.
  Incomplète ⇒ **rien n'est écrit**, nouvel essai dans 5 min. Complète ⇒
  `harvest_{uid}_enligne` `{ids, n, items, complet:true, capturedAt, source:'public'}`
  — une ligne À PART, jamais par-dessus `harvest_{uid}_listings` — puis
  `maj · annonces` à l'app.
- **UNE règle, la même texte pour texte dans l'app et l'extension**
  (`<enligne-regle>` : `enLigneDuCompte`, `enLigneDesLignes`) : la lecture
  COMPLÈTE la plus récente fait foi (son dressing ou la vue publique), datée par
  `dateLectureDressing` (`capturedAt`, jamais `updated_at` — la revue de la
  5.165, §11) ; une annonce absente de la vue publique plus récente **sort toute
  seule** (ce n'est pas une preuve de VENTE : elle ne devient pas « vendue ») ;
  une annonce republiée (seulement dans la vue publique) apparaît, avec ce que
  la vue publique en sait (titre, prix, photo) ; une suppression vue après la
  lecture la retire (`supprimeeApres`). Lecteurs : écran Annonces (`annBase`,
  via `dressingEnLigne`), tableau de bord, file et alertes Leboncoin de l'app,
  recherche, prix du marché, numérotation automatique (elle ne voit que
  `listings.items`), et côté extension `buildLbcData` / `buildEbayData`.
  `retirerSupprimees(Lignes)` n'existe plus : la règle les remplace partout.
- **Une lecture de plus de 24 h (ou sans date) ne compte plus « en ligne »** :
  ses annonces sont « à confirmer » — hors de la grille et des totaux, **rien
  n'est supprimé**, son numéro reste (pool append-only, §5). UNE ligne repliée
  au-dessus de la grille, dans `FraicheurAnnonces` (la même voix que les
  supprimées et les lectures anciennes, §7) : « ▸ N annonces de X à confirmer —
  dernière lecture il y a 3 j », qui s'ouvre au clic ; plusieurs comptes : TOUS
  nommés, chacun avec son nombre et son âge (revue de la 5.165). UN geste selon
  `extSait('enligne')` : à jour ⇒ « vérifiées à ta prochaine visite sur Vinted,
  sur n'importe lequel de tes comptes » ; en retard ⇒ mettre à jour, d'ici là
  ouvrir le compte ; téléphone ou sans extension ici ⇒ « avec l'extension VRM à
  jour, sur l'ordinateur où elle est installée ». La promesse « une suppression
  sort d'ici tout de suite » et l'avertissement « deux extensions » de la revue
  de la 5.165 restent, dans la même phrase. Pendant ce temps la file Leboncoin
  ne propose pas de les retirer (pas su) et l'anti double vente les compte
  encore. Lecture des lignes `enligne` ratée ⇒ la dernière connue (app : la
  session ; extension : le service worker), sinon « pas su » : seul un dressing
  de moins de 30 min décide, le reste est « à confirmer » et c'est DIT (revue
  ci-dessous — « on retombe sur le dressing seul » ressuscitait les supprimées).
- **Les bancs à fixtures** (`fx/`, une photo datée) recalent en mémoire la date
  de leurs dressings (`_instantane.cjs`, écarts entre comptes gardés) : sans ça
  une copie de la semaine passerait toute « à confirmer » et le banc mesurerait
  l'horloge.
- **Preuves** (méthode §6.1, sur la tête d'`integ-11oct`, ef03dc8) :
  `audit-enligne.cjs` (le VRAI `background.js` dans un `vm`, la vraie règle des
  deux fichiers, mêmes sorties) **62 contrôles, 16 rouges sur ef03dc8**, et
  **16 mutations sur 16** rouges (lecture la plus récente, « à confirmer »
  retiré, divergence app/extension, vendue, exclus, pas su, 3 par visite,
  30 min, total, sans total, page ratée, budget, file, écrasement de
  `listings`, autre membre, retrait sur une lecture partielle). Banc
  `enligne.cjs` (données inventées, 390 et 1512 px : 3 annonces d'une paire
  dont 2 supprimées ⇒ 1 seule, la republiée ; compte figé ⇒ « à confirmer »,
  hors grille et hors compteur ; republiée ⇒ affichée ; lecture ratée ⇒ rien
  ne disparaît ; téléphone) **25 rouges** sur le build d'ef03dc8 et rouge sous
  3 mutations (lecture publique ignorée 16, « à confirmer » retiré 14, ligne
  muette 14). `audit-supprimees` §7 compare les QUATRE lecteurs sur une ligne
  sans date (rien en ligne, la même liste « à confirmer ») ; banc `supprimees`
  2 rouges sur ef03dc8 (le geste).
- `EXT_CAPACITES.enligne` : **'5.170.0'** depuis la revue (`relireAnnoncesAutresComptes` — les 5.167 et 5.168 parties en production ne la portent pas). La 5.167 de cette branche
  porte aussi la numérotation (013), les suppressions et la revue de la 5.165.
- ⚠️ **Non mesuré** (aucun appel à Vinted d'ici) : la forme réelle de la vue
  publique (une annonce vendue y figure-t-elle, `total_entries` y est-il
  cohérent avec `items` ?) — si le total y compte des annonces que la liste ne
  rend pas, aucune lecture ne sera jamais « complète » et ses autres comptes
  resteront « à confirmer » (le sens sûr) ; la réaction de Vinted à 3 lectures
  publiques par visite ; le premier tour réel chez lui ; la copie de
  l'extension sans session (§ mesure du 11 oct.) qui lit vendeurx_e et vendeurx_b.
- **Geste de Julien** : installer la **5.170** (la revue ci-dessous — UN seul
  dossier, retirer toute autre copie de VRM dans `chrome://extensions`, dans
  chaque profil Chrome), puis ouvrir vinted.fr sur n'importe lequel de ses
  comptes — trois autres comptes sont relus à chaque visite.


### ⚠️⚠️ LA 5.170 DE PRODUCTION DITE « PÉRIMÉE », ET « RIEN D'AUTRE À FAIRE » SOUS « LECTURE SEULE » (11 octobre, 5.171)
Deux défauts de la revue du chantier ci-dessus, reproduits après la fusion
d'`integ-11oct` (annonces en ligne, photos) dans ce chantier.
- **Extension 5.171.0** : `main` a publié une **5.170** (PR #473) SANS ce
  chantier. Deux contenus ne portent jamais le même numéro.
- ⚠️⚠️ **Collision de numéros.** `CODE_DANS_ETAT`, `EXT_CAPACITES.liaison` et
  `jugeable` (pont, logo) étaient à 5.169 — en dessous de la 5.170 publiée, dont
  l'état n'a PAS `code` : sa 5.170 était dite « périmée » (« Lecture seule »,
  aucune commande ni session, « clique ⟳ » — faux : ⟳ recharge la même 5.170) et
  l'app lui promettait « je la connecte » sur un canal qu'elle n'ouvre pas.
  Les quatre frontières passent à **5.171.0**. **Invariant** : chaque frontière
  reste STRICTEMENT au-dessus de toute version publiée sans le champ.
  `scripts/audit-planchers-code.cjs` exécute `codePerime` et `extSait('liaison')`
  sur 5.168, 5.170 et ce que dit `origin/main` (sa version, `code:` dans son état,
  `demanderLiaison`) ⇒ **après un `git fetch`, il passe au rouge tout seul** si
  `main` publie encore une version sans ce code au niveau de la frontière : monter
  alors les quatre ensemble.
- **Le bandeau de liaison** disait « connectée ✓ — elle capte maintenant pour
  toi. Rien d'autre à faire. » AU-DESSUS de « Lecture seule » (une copie ancienne
  vivante : la session part adressée, les commandes restent coupées). Il lit
  l'état de l'extension (`raisonExtGlobale`, §11) et dit ce qui reste, avec le
  geste (`data-liaison-reste` : plusieurs · périmé · muette · absente · trop
  ancienne). La session VRM, elle, vient d'être posée : pas jugée ; une pause de
  Vinted n'appelle aucun geste.
- ⚠️⚠️ **TROUVÉ EN FUSIONNANT les deux chantiers** : l'écran Annonces
  (`FraicheurAnnonces`, chantier « en ligne ») promettait « elles seront
  vérifiées à ta prochaine visite » et « une suppression sort d'ici tout de
  suite » à une extension dont le CODE est périmé, pendant que la pastille disait
  « Lecture seule — clique ⟳ ». Un code d'avant ne fait pas ce que la version
  annoncée sait faire : périmé ⇒ aucune promesse, le même geste ⟳
  (`data-perime`). Et les bancs `enligne` et `supprimees` servaient un état
  « à jour » SANS `code` — une fiction depuis la frontière (§6.3) : ils servent
  la vraie forme (`code` à partir de `CODE_DANS_ETAT`, lu dans la source).
  `enligne.cjs` 13b : **2 rouges** sur le build de b4a7bc8, mutation rouge.
- Preuves : `audit-planchers-code.cjs` **6 rouges** sur 7187f88 et sur la fusion
  (7899211), 5 mutations rouges · `pont.cjs` (5.170 de production) **3 rouges**
  et `premierjour.cjs` **2** sur le build de 7899211 · `deux-extensions.cjs`
  (rendu COMBINÉ bandeau + pastille, Ma journée, 390 et 1512 px ; l'autre sens)
  **6 rouges** sur le build de 7899211, 3 mutations rouges.
- Vérifié après : 90 audits verts ; bancs rejoués un par un sur le build final —
  pont, premierjour, deux-extensions, badge, popup, publier, signal-annonces,
  tout-generer, filtre-compte, session, capacites, enligne, supprimees : verts.
  ⚠️ `publier` (3) et `signal-annonces` (1) sont sortis rouges UNE fois, sous une
  charge de 16 à 20 (d'autres sessions sur la machine) ; verts relancés seuls, et
  verts sur le build de la fusion : instables sous charge, pas un défaut.
- ⚠️ **Non mesuré** : la 5.170 réellement installée chez lui (les bancs simulent
  sa FORME : version sans `code`, pas de canal adressé — lue dans le code de
  `main`, jamais vue répondre).
- **Geste de Julien** : installer la **5.171** (pas la 5.169, jamais livrée) dans
  UN seul dossier, puis ⟳ dans CHAQUE Chrome.


### L'ATELIER DE REPUBLICATION — cinq tranches (27 octobre, « FAIS TOUT »)
Demande de Julien (dossier de 40 sections + clarifications) : préparer/éditer ses
annonces DANS VRM, en lots, et republier sur Vinted. Livré tranche par tranche,
chacune son banc §6.1. **Non destructif sauf la 5, qui ne fait que BAISSER un
prix en place.** Ouvre depuis **Annonces → ⋯ Outils**.
- **T1 — `AtelierBrouillon`** (bouton « ✨ Préparer » par carte) : brouillon VRM
  (titre, prix, photos) gardé dans `vinted_annonce_drafts`, **clé = N° VRM**
  (jamais recréé, §5). Rien n'est envoyé à Vinted.
- **T2 — réglages photo** (dans la modale) : rotation **fine ±15°** (le saut de
  90° était trop brutal, 27 oct.), luminosité/contraste/saturation/zoom, aperçu
  **CSS** (le CDN Vinted est *tainted*, pas d'export pixels — §15 : des VALEURS,
  pas des pixels ; la photo finale repart de l'original à la publication).
  Réglages communs à la sélection + exceptions, préréglages `vrm_photo_presets`.
- **T3 — `AtelierLots`** (« Lots — titres & prix ») : titre (préfixe/suffixe/
  remplacer/supprimer/insérer, pas de doublon, limite signalée **jamais coupée**)
  et prix (ordre explicite non cumulatif : ajustement %/€ ou commun → arrondi →
  terminaison → **plancher §19**), aperçu avant→après, écrit dans les brouillons.
- **T4 — `AtelierFile`** (« File de publication ») : ordre (monter/descendre/
  mélanger/trier), espacement fixe/variable **borné 1 h**, pause/reprise/arrêt,
  **reprise après interruption** (état gardé SYNCHRONEMENT dans `vrm_atelier_file`,
  jamais via `save` anti-rebondé, restauré EN PAUSE), éligibilité revérifiée
  **juste avant** chaque article (incomplet/vendu ⇒ sauté), verrou un-à-la-fois.
- **T5 — `republierVinted`** (extension) + mode réel de la file : **baisser le
  prix SUR VINTED, en place** (`PUT …/item_upload/items/{id}`), jamais supprimer
  ni créer. Double opt-in dans la file (case « Publier pour de vrai » + « Je
  confirme »). L'extension revérifie TOUT : confirmation · garde stricte · coffre
  vérifié · **modèle de CETTE annonce appris** (le corps que Vinted a accepté,
  capté dans `noterFicheVinted` → `vrm_vinted_modele`) — sinon refus, on ne
  devine pas. `EXT_CAPACITES.republier = '5.240.0'`.
  ✅ **Fait le 28 oct. (5.248, `recreerVinted`, voir la note en tête) — ce qui suit est l'historique** : le **delete+recreate** « brouillon→
  publier » (remonter une annonce en tête) demande de re-téléverser les photos
  (`POST /api/v2/photos`) et les champs EXACTS du `POST item_upload/items` — leur
  forme n'a jamais été mesurée d'ici (Vinted 403). **À câbler après qu'un dépôt
  manuel l'aura fait capter** (comme les formulaires eBay/Leboncoin) ; l'écrire
  à l'aveugle serait le défaut le plus coûteux du projet. La baisse de prix en
  place, elle, est sûre et livrée.
  ⚠️ **Et le modèle `PUT` n'est encore appris pour AUCUNE annonce** tant que
  Julien n'a pas modifié une annonce à la main avec la 5.240 : d'ici là la file
  réelle ressort « échec : format pas encore vu » (dit à l'écran), rien n'est
  touché. Premier geste : modifier une annonce à la main une fois.
- Preuves : `audit-republier.cjs` (vm, 13 contrôles, §6.1 `--prouve`),
  `bancs/atelier-file.cjs` (retiré le 28 oct., remplacé par `bancs/republier.cjs`),
  `bancs/annonces-carte.cjs` (T1/T2/T3). Extension **5.240.0**, zip régénéré.


### La pièce du Stock : vue du dessus, forme libre, meubles qui ne se traversent pas (17 octobre)
Julien : « la créer avec une vue du dessus… la forme que l'on veut… étagères métal,
bois, portants, tables… si on enlève celui du dessous, celui du dessus descend…
une petite animation vers une vue 2D du dessus… un bouton dans Colis qui met en
couleur les numéros vendus ». Les règles vivent dans **`src/stockRegles.js`**
(pur, exécuté par `audit-stock-plan.cjs`) ; l'écran, la 3D et l'audit les appellent.
- **Forme libre** : `room.poly` (coins en mètres, cadre 0..w × 0..h, normalisée au
  coin 0,0 — tout ce qui est posé suit le décalage). Absente = le rectangle d'avant,
  rendu à l'identique. `PlanDessus` (dans « Aménager la pièce ») : tirer un coin
  (calé à 25 cm), « + » au milieu d'un mur, retirer un coin, formes Rectangle / L /
  U / T, cotes des murs ; on glisse aussi les meubles. Une forme qui se recoupe ou
  de moins d'1 m² est refusée ; une forme qui laisserait un meuble dehors aussi.
  La 3D (`Room3D`) dessine sol, murs et plinthes de la forme ; « coller au mur »
  vise le mur DROIT le plus proche.
- **Meubles** : palette réduite à Étagère métal (montants, plateaux, croix), Étagère
  bois, Portant à cintres, Table, Cartons au sol, + Murs (porte, fenêtre) et Décor.
  Les anciens types (grille, commode, étagère d'avant, casiers…) sont `hidden` —
  **gardés** : sa pièce en porte (mesuré : 2 grilles, 1 étagère, 1 commode, 2 tables,
  1 pile) et ses numéros rangés ne bougent pas. Les onglets Grille et Photos du
  Stock sont retirés (mesuré vides chez lui) ; un choix mémorisé retombe sur la pièce.
  Une table d'avant VIDE reçoit des places sur son plateau (migration sans perte).
- **Deux physiques de case** (`modeCase`) : `colonne` (mur de boîtes : la colonne
  tombe, comme avant) et `pile` (plateau : les boîtes s'empilent DANS la case, 2
  par case sur une étagère métal, plusieurs sur une table ; rien ne tombe d'un
  plateau à l'autre) ; `cintre` = un numéro par cintre. L'assistant « Ranger » 2D
  suit les deux.
- **Non-traversée** (`placerSansTraverser`) : ajouter, déplacer (3D ou plan),
  dupliquer, pivoter, élargir — poussé jusqu'à la place libre la plus proche, ou
  refusé et dit (jamais posé en travers, jamais hors de la pièce, coin rentrant
  d'un L/U compris). Ce qui est POSÉ sur un meuble le suit ; meuble retiré ⇒ ce
  qui était dessus redescend au sol. Une pile glissée dans le plan se pose sur la
  table visée, sinon au sol.
- **Gravité vue** : la 3D note la hauteur de chaque boîte numérotée avant de se
  reconstruire ; une boîte du même meuble et du même numéro qui se retrouve plus
  bas TOMBE (300 ms, rien si « réduire les animations »).
- **Vue du dessus** : après un changement de disposition, la caméra monte à la
  verticale (~620 ms) ; « ↩ 3D » revient.
- **Aperçu** : la feuille « Ranger » montre le meuble vu de face, la case visée en
  accent (`ApercuMeuble`). Toucher une boîte : changer son N° ou la sortir.
- **Colis → Stock** : « Où sont ces N paires dans le stock » (N° des colis à faire,
  lus sur la ligne) ouvre le Stock, colore chaque carton (un contour par paire) et
  dit où est chacun — ou « rangée nulle part » (`DEMANDE_STOCK_CHERCHE`, module).
- Preuves : `audit-stock-plan.cjs` (32 contrôles, `--prouve` 5/5 mutations au
  rouge) ; banc `stock-piece.cjs` (port 6311, 1512 + 390 px) **11 rouges sur le
  build d'avant**, 0 après, et 6 réaffaiblissements de l'app chacun rouge (la pile
  ne suit plus la table · reste en l'air · pas de chute · Colis sans couleur · sans
  vue du dessus · meubles qui se traversent). `garage3d`, `rangement`,
  `compta-stock-ui` restent verts.
- **Non mesuré** : un vrai téléphone (le WebGL du banc est logiciel) ; la lisibilité
  de la vue du dessus sur une très grande pièce ; Julien n'a pas encore ouvert sa
  pièce réelle avec ce code (lecture seule de sa base : 2 pièces, 8 meubles).


### Revue de tous les écrans après les sept chantiers (17 octobre)
Banc `revue-ecrans.cjs` (fixtures, chaque écran et chaque section, 390 tactile
et 1512, clair · sombre · mode stream). **32 rouges sur a80f584, 0 après.**
- ⚠️⚠️ **Le mode sombre CHOISI repassait en clair** sur un appareil neuf, après
  une reconnexion ou un cache vidé : une « bascule Minéral » armée sur un drapeau
  du `localStorage` (`vrm_bascule_mineral_v1`) remettait `vinted_dark` à faux au
  premier écran — et le POUSSAIT dans le nuage (tous ses appareils en clair).
  Trois bancs posaient ce drapeau à la main pour ne pas le voir. Retirée (§5 :
  aucune migration ne s'arme sur le `localStorage`).
- **Leboncoin → Achats était un écran blanc** sans achat capté (`AchatsLeboncoin`
  rendait `null` sous une section toujours dans la navigation) : il dit
  maintenant « jamais lu » ou « lu, aucun achat » (`data-lbc-achats-vide`).
- **eBay → Ventes disait « 0 · 0 · 0,00 € »** sans aucune ligne de commandes
  rangée (jamais synchronisé) : rien lu ⇒ « — » et la phrase qui dit de relier
  le compte. Les brouillons ne disent plus « prépare une annonce ci-dessus »
  quand il n'y a rien au-dessus (compte pas relié).
- **Replis avec le triangle du navigateur** (Statistiques, Compta « Comment
  c'est calculé », Réglages, Comptes liés « Gérer ce compte », frais d'une
  vente) : même chevron partout — un filet CSS pour tout `<summary>` sans forme
  à lui (pas de classe, pas de `list-style`, pas d'icône étiquetée), les trois
  `listStyle:'revert'` retirés.
- §7 : « Retirer mon argent » ne redit plus le disponible écrit juste au-dessus
  (il dit où il est), et passe SOUS la navigation de Vinted ; la carte Résultat
  de Compta renvoie à « Ta déclaration URSSAF » au lieu de redire « 162 ventes
  sans date de versement (6983,57 €) ».
- **Constaté, laissé** : la scène 3D du Stock garde son ambiance (claire par
  défaut) en mode sombre — c'est un réglage à part (« Ambiance ») ; la fixture
  du 5 octobre n'a pas de pièce (« Ta pièce est vide » au banc).


### Le zoom mobile à 80 % : la compensation complétée (19 octobre)
Le 18 (« densifier le mobile »), `.vrm-main { zoom:.8 }` sur téléphone, avec une
compensation (55 px) posée seulement sur la règle générale des boutons. Mesuré
par les bancs le 19 : toute règle plus précise « 44 px » l'emportait et
retombait à **35 px affichés** (sous-onglets des plateformes, filtres, segments,
interrupteurs, champs, liens, `style={{minHeight:44}}` en ligne) — `coque-mobile`,
`plateformes-premium`, `reglages-premium`, `ventes-colis-premium` rouges. Et la
vue 3D du stock, réduite à 80 %, avait ses commandes (◀ + − ▶) PAR-DESSUS le bas
de l'étagère : toucher une boîte du bas touchait un bouton (`stock-finitions`,
bissecté jusqu'à a808208). ⇒ Bloc de fin de `styles-mineral.css` : 55 px (44
affichés) à tout ce qui se touche dans `.vrm-main`, la 3D à sa taille affichée
d'avant. La densité voulue ne change pas. ⚠️ **Toute nouvelle cible tactile ou
hauteur en `vh`/px dans `.vrm-main` se pense ×1,25 sur téléphone.**
- Écran **Organisation** (nouveau) : accepté par `?tab=`, rendu par
  `verif_visuel`/`verif_dark` ; une réponse non JSON (panne) est dite en
  français, et la lecture ratée UNE fois.


### Revue de tous les écrans après les fusions du 19 octobre
Rendu de chaque écran et section (390 tactile, 1512, clair, sombre), captures
hautes regardées. Corrigé, chacun prouvé par `scripts/bancs/revue-19oct.cjs`
(**15 rouges sur le build de 47e9249**, 0 après ; `EXPLORE=dossier` fait les
captures et liste les cibles < 44 px) :
- ⚠️ **Ma journée « En attente » comptait l'argent des comptes SUPPRIMÉS** (2 240 €,
  « 9 porte-monnaie », « lu il y a 69 j » ; le résumé Vinted disait 1 995,80 €) :
  la lecture partait au montage, avant les comptes (liste vide = aucun filtre),
  et n'était jamais refaite. Elle attend les comptes et suit leur liste (`_cle`).
- Annonces : « elle ne est pas comptée » ; et le bouton « N annonces à
  confirmer » trouait le paragraphe (`margin:0` en ligne battait la marge
  négative de compensation : il porte `vrm-lien-action`).
- Achats, colis jamais retirés : « Je l'ai eu » changeait de place d'une ligne à
  l'autre (groupe de gestes `vrm-oublie-gestes`, poussé à droite, sa ligne sur
  téléphone), l'âge était coupé (« il y a… »), « Vérifier » faisait 21 px, et le
  bloc était ROUGE (§7 : rouge = deux paires sous un N°) ⇒ ambre.
- Colis : « ✅ 15 colis partis » en vert menthe `#0F8A6A`, juste sous « Partis —
  Vinted suit le colis · 26 » (une autre notion) ⇒ « 15 bordereaux déjà
  traités », neutre. En lignes (1512), « Colis fait » glissait de la 3ᵉ à la 2ᵉ
  place quand « Imprimé ? » manquait ⇒ une colonne par geste (`data-geste`).
- Compta, prochaine échéance : « CA finalisé 0,00 € » sous un tableau qui dit
  « Finalisé 4 224,77 € » pour le même mois — le montant est le **reçu (versé)** ;
  libellé corrigé, et « au moins » quand la ligne publiée porte des ventes sans
  date de versement (`data-echeance-partiel`).
- Cibles au doigt : les valeurs éditables en place (« achat — » 10 px de large,
  « N°2 » 25 px), « Déclarer sur l'URSSAF » (26 px), le « voir » de Colis, le
  lien « Ouvrir la conversation ↗ » d'Achats (`.vrm-pickup-lien`, banc
  `achats-messages-premium`, rouge avant).
- **Laissés, avec la raison** : `stats-premium` rouge (3) depuis 866a90d (commit de
  Julien du 18 oct. : la courbe « Vendu » replie son explication sur téléphone,
  tailles 12/14 px) — son choix de design ; sur téléphone, les gestes secondaires
  d'un colis se partagent la ligne (décision du 16 oct.), donc « Colis fait » n'y
  a pas de place fixe ; `INV_STATUS.online.color` (le vert menthe) reste dans 60
  endroits (pastilles « Reçu », boutons à texte blanc : un neutre y rendrait du
  blanc sur blanc en sombre — à reprendre site par site) ; « 162 ventes sans
  date de versement » est dit trois fois sur Compta (trois cartes, trois
  chiffres) ; eBay « Réponse eBay incomplète » ×4 sur À traiter vient du banc
  (il sert `{pret:true}` à toute route `/api`, une forme que la route ne rend pas).


### Les photos de fond ne font plus freiner Vinted, et sa description enregistrée est gardée (22 octobre — propositions 3 et 13, extension non montée)
**Mesuré (lecture seule, `panel_diag_capture` de Julien, extension 5.211)** :
`vinted_frein_429` = 23 = `photos_page_refuse_429` = 23 — les 23 « trop de
demandes » venaient TOUS d'une page d'annonce lue pour ses photos ; paliers de
pause 1/2/3 : 24/2/1, soit **27 pauses = 23 (les 429, tous d'une page photo) + 4
(des 403, `vinted_frein_403` = 4, sur d'AUTRES requêtes : aucun
`photos_page_refuse_403`)** — rien n'est promis sur la disparition des pauses ;
`visite_en_pause` = 119 visites sautées ; dernière pause le
22 à 05:10 (`quoi: page`). Cause : `capterPhotosAnnonces` lisait jusqu'à 20 pages
d'affilée, sans écart, à chaque minute (`tickPhotos`) ET à la fin de chaque visite.
Et sur ses **49 annonces en ligne, 4** ont leur description dans
`vinted_item_details`, **0** leur catégorie ou leurs couleurs
(`fiche_codes_absents` = 804) — alors que ses modifications partent en
`PUT /api/v2/item_upload/items/{id}` avec `{item:{id, description, catalog_id,
brand_id, color_ids, item_attributes…}}` (6 modifications mesurées : l'`id` du
corps est toujours celui de l'adresse). `vinted_item_details` est bien la ligne
de la publication (`buildLbcData`, `buildEbayData`, l'app, le coffre) — pas le
coffre seul.
**Tranché (3)** : une page photo par tour d'alarme (`PHOTOS_PAR_TOUR` = 1), jamais
deux à moins de 45 s (écart FIXE, §3), aucune pendant qu'il navigue sur Vinted
(2 min de calme, vu par `chrome.tabs.onUpdated` et la visite, zéro requête), plus
aucune dans la visite ; un 429/403 sur une page photo pose la pause habituelle
(le reste de l'extension la suit) ET coupe les photos de fond 24 h
(`vrmPhotosFrein`). Le budget horaire n'a pas bougé (`gardeLecture`). Le clic
« Publier » (`completerPhotos`) ne subit ni l'écart, ni le calme, ni le frein
photos. La liste à compléter est calculée une fois par 15 min (`vrmPhotosPlan`)
et les fiches lues partent en UNE écriture pour 5 pages (`vrmFichesAttente`,
§4.4) — sinon la ligne de 283 Ko redescendait pour chaque page.
**Tranché (13)** : `inject.js` transmet la fiche après un 2xx de Vinted seulement,
sous l'identifiant de l'ADRESSE (modification) ou de la RÉPONSE (publication) ;
le fond n'en garde que la description et les codes (catégorie, marque, couleurs,
taille, état, format), jamais les photos envoyées ni la session de dépôt ; une
valeur vide ne remplace jamais une pleine ; un `id` de corps qui contredit
l'adresse ne range RIEN. Même file que les pages (`noterFicheVinted` →
`viderFiches`), rangée tout de suite ; base illisible ⇒ rien n'est écrit, la
fiche attend (et le rangement automatique attend 10 min après un échec).
La couleur AFFICHÉE (« Blanc ») n'est pas dans le corps : seuls ses codes sont
rangés, rien n'est inventé.
**Prouvé** : `audit-photos-etalees.cjs` (30 contrôles, horloge pilotée) — **17
rouges** sur `origin/main` (20 pages à la minute 0, 17 pages dans la visite,
19 pages pendant la « pause finie », versements affamés à 0) et 7 mutations qui
rougissent ; `audit-fiche-modif.cjs` (22) — **12 rouges** sur `origin/main`
(la file Leboncoin partait avec « Envoi rapide et soigné… ») et 4 mutations.
Adaptés à « une page par tour » sans affaiblir la règle : `audit-photos-passif`,
`audit-budget-lectures`, `audit-fiabilite-fond` (une relecture ratée ne fait
plus relire Vinted : la fiche attend). `_fond-vm.cjs` rejoue `tabs.onUpdated`.
**Non mesuré** : le rythme réel que tolère Vinted (aucun appel d'ici) ; la forme
du `PUT` hors des 6 modifications vues ; que la page de dépôt envoie la
publication en `fetch` ou XHR (les deux sont couverts). **Version et zip non
montés** (à l'intégration) : `audit-extension-zip` et le contrôle de version
d'`audit-preuve-vente` sont rouges tant que la 5.211 n'est pas montée et le zip
régénéré ; les 65 autres audits qui exécutent l'extension sont verts. **Geste de Julien**, une fois l'extension installée : ouvrir
« Modifier » puis « Enregistrer » sur ses annonces déjà en ligne.

## 7. Le visuel

Règle unique, posée après six passes ratées :

> **UNE SEULE couleur d'accent, et elle est RARE.** Tout le reste est neutre. Un
> chiffre ne porte une couleur que s'il y a **vraiment quelque chose à rattraper**.

Famille actuelle (30 septembre, **« VRM Noir » tirée du logo de Julien** —
`public/logo-vrm.png` : carré noir, « VRM » argent, liseré bleu) : sombre
`#07090D` / cartes `#10141B` / rail `#030406`, **un seul accent bleu
électrique `#3D7BFF`** (clair : fond `#F4F6FA`, accent `#2458E6`). Le logo
(image) est en petit en haut (en-tête téléphone, rail ordinateur) ; la pièce
3D de l'accueil est RETIRÉE (demande de Julien, elle chevauchait le titre sur
téléphone). La menthe est abandonnée. Mode sombre choisi, pas inversé
automatiquement.
Rayons **5 / 8 / 10 / 12** (plus de 2-3-4 px éparpillés), ombres à **deux
couches** (contact serré + diffusion large et pâle).


### Les boutons — une seule forme (`audit-boutons.cjs`)
Mesuré : **22 hauteurs, 22 paddings, 13 tailles de texte** sur 561 boutons, dont
47 à la police PAR DÉFAUT du navigateur. C'est la dispersion qui se lit « pas
fini », pas la couleur. Une règle de base dans `index.html` pose police, taille,
graisse, hauteur plancher et transition — et **rien d'autre** :
⚠️ **ne jamais y mettre `display:inline-flex`.** Un `<button>` centre déjà son
contenu ; le forcer a centré le rail de navigation et aplati le chiffre
cliquable « Coût d'achat » sur une seule ligne (vu en capture).
Les styles **en ligne** gagnent sur une classe : la règle ne pose donc que ce
qu'un bouton ne fixe pas lui-même.


### L'extension au doigt, et le bon geste selon le téléphone (19 octobre, 5.192)
Julien : « l'extension pour iPhone et Samsung ». **Mesuré** (détail et sources :
`docs/boutiques-extension.md`, section Téléphone ; `developer.samsung.com` et
`help.kagi.com` bloqués d'ici, lus par extraits indexés) : Samsung → **Firefox
pour Android** seulement (paquet 5.188, fiche AMO à publier) ; **Samsung
Internet impossible** (programme d'extensions fermé, Galaxy Store) ; Chrome
Android ❌ ; Edge Android : catalogue choisi par Microsoft ❌ ; Kiwi abandonné ;
Lemur/Quetta/Yandex non essayés (jamais proposés) ; iPhone : Safari exige une app
iOS (Xcode, programme Apple 99 $/an, revue) ❌ sans chantier ; **Orion** expérimental
(fiche publiée exigée) ; sinon **le relais** de l'ordinateur.
- **Badge au doigt** (`vrm-badge.js`) : `pointerType` du dernier geste (repli
  `hover: none`) — au doigt, toucher le logo OUVRE la carte (plus d'ouverture de
  VRM à l'aveugle), qui porte « Ouvrir VRM » / « Se connecter avec VRM » et une
  croix (≥ 44 px) ; toucher ailleurs la referme ; le survol reste à la souris
  (`pointerenter` filtré). Le retour sur un « Non » (« Capter ce compte ») se fait
  au toucher. Cartes `min(300px, 100vw − 32px)`, hauteur bornée à l'écran. À la
  souris, rien ne change.
- **Popup** : meta viewport, au doigt la largeur suit l'écran et les champs
  passent à 16 px (iOS ne zoome pas).
- **App** : `mobileIci()` (`ios · firefox-android · samsung · android · autre`,
  Samsung lu par « SamsungBrowser » AVANT Chrome) ; les premiers pas disent ce que
  CE navigateur accepte (`data-premiers-mobile`), « Installer Firefox pour
  Android » seulement quand `LIENS_BOUTIQUES.firefox` est rempli (aucun lien
  deviné), l'iPhone apprend le relais (`data-premiers-relais`) ; Orion seulement
  sur iPhone. Le panneau d'état (`raisonExtGlobale`, repli téléphone) ne propose
  la boutique Firefox que publiée.
- Preuves (§6.1, bancs copiés dans l'arbre de 65eec06, build refait là) :
  `badge.cjs` **4 rouges** avant (le premier toucher ouvrait VRM, aucun bouton
  dans la carte), `popup.cjs` **9 rouges** (300 px figés, champs 14 px, pas de
  viewport), `premierjour.cjs` rouges sur les attributs Samsung/Android/iPhone ;
  `pont.cjs` + Samsung Internet / Firefox Android / iPhone sans extension (aucune
  boutique promise). `web-ext lint` du paquet Firefox : 0 / 0 / 0.
- ⚠️ **Non mesuré** : un vrai Firefox Android, un vrai Orion, un vrai Samsung.
- **Gestes de Julien** : publier `VRM-firefox.zip` sur AMO (cocher Firefox pour
  Android) puis remplir `LIENS_BOUTIQUES.firefox` ; sur iPhone, rien (relais).


### Revue de tous les écrans après #596-#598 (20 octobre)
Rendu de chaque écran et section (390 tactile clair, 1512 sombre, fixtures), captures regardées, 115 audits et tous les bancs relancés un par un ; chaque rouge comparé au build d'avant #596 (ed066d3). Banc `revue-20oct.cjs` (port 7795) : **20 rouges sur le build d'avant, 0 après**.
- ⚠️ **La marge négative des liens-textes suivait encore l'ancien zoom** (-16 px pour 44 px de zone) : « Retirer mon argent » sortait de sa carte, « voir », « tout voir », « Compléter les prix d'achat » mordaient sur leurs voisins ⇒ -12 px (`styles-iphone.css`). « Retirer mon argent » n'est plus pris pour un lien-texte.
- **Statistiques** : « Ventes enregistrées ·aujourd'hui 0,00 €· ce mois » (un `<summary>` en flex avale les espaces de bord) ⇒ en bloc. La carte « Vendu · 12 derniers mois » écrivait le mois en cours deux fois (« 2 338 € » et « 2337,80 € », la légende de `CourbeMois` ajoutée le 18) ⇒ `legende={false}` là. L'anneau disait « 6984 € » au centre et « 6983,57 € » dans sa légende ⇒ le montant exact ; à 390 la légende tombait à « Vin… » ⇒ elle passe sous l'anneau.
- **Cibles au doigt** tombées à 28-32 px avec les listes compactes : « Gérer l'annonce », et dans une vente OUVERTE « Bordereau », « Saisir le prix », « Relier un achat », « Modifier », la facture (et les gestes d'une commande eBay ou d'un colis Leboncoin) ⇒ 44 px, marge négative pour garder la ligne fine (`styles-mobile-studio.css`).
- **eBay → Ventes** : la vente compacte cachait son statut (le point de couleur) et le compte eBay dans le détail replié ⇒ `etatNoeud` de `LigneVenteCompacte` : statut + point + pseudo (plusieurs comptes) sur la ligne repliée (ebay-comptes vert ; ebay-visuel, rouge avant #596, vert aussi). Les listes Ventes/Annonces eBay ne peignent plus une dalle de fond par-dessus la page.
- **Compta** : le tableau « par période » coupait sa 4ᵉ colonne à 390 ⇒ tient dans la carte (`.vrm-ca-table`) ; ses titres gardent la casse normale (`vrm-titre-compta` : les capitales espacées sont celles des groupes de Réglages).
- **Leboncoin → Colis** disait « Aucun colis » sans lecture de « Mes transactions » ⇒ « pas encore lu » (`data-lbc-colis-vide`). **Organisation** : la lecture ratée n'est plus rouge (§7) et dit que rien n'est perdu.
- Bancs mis à la forme « une ligne par vente » sans les affaiblir (ouvrir la vente comme lui, viser le bouton VISIBLE) : achats-hors-plateforme, deux-extensions (+ `BANC_PORT`), menu-range (le bouton caché « Tous les écrans » de l'en-tête), ventes-bordereau, revendeurs, perfv (logo renommé `/vrm-logo-*`, l'en-tête « Article · état » n'est pas une vente), journee-premium (le bonjour à 0 px sur téléphone est compact), prouve-regle-offre (5 ancres suivies jusqu'au code actuel).
- **Rouges AVANT #596, laissés (cause à part, notés)** : compact, dictee, lbc-publier-app (H : téléphone), mobile, numeros-lettres, numeros-remise-a-zero, photos-vinted, pont, sauvegarde, serie (la porte « Coût d'achat » introuvable sur Ventes), session, stats-premium (choix de Julien du 18 oct.), prouve-regle-offre (« base d'avant » : l'arbre `/tmp/avant-regle` n'existe que chez qui le fabrique).


### Une vente, une photo : la ligne et le détail montrent la même (20 octobre)
Julien : « quand je clique sur la vente d'une paire, il y a une AUTRE photo qui apparaît ».
- **Cause** : la ligne repliée de Ventes affichait la PREMIÈRE source (`PhotoVente src={photo}`), le détail déplié choisissait la sienne parmi plusieurs (`PhotoVenteSources` : la première qui CHARGE). Dès que la vignette de la commande ne chargeait pas, les deux images divergeaient ; et la ligne retombait sur `photoArticle(resolvedEntry(o))`, qui peut venir d'un ancien verrou `vinted_txn_link` posé par TITRE (§5).
- **Mesuré (lecture seule)** : sur 606 ventes, les sources par identité (commande, annonce par `txnItem`, coffre) portent toutes la MÊME photo (même dossier CDN : 0 écart) — c'est le CHOIX entre elles qui différait, pas les données. 8 fiches ont un achat relié, dont 5 avec sa photo (celle du vendeur à qui il a acheté).
- **Correctif** : une liste de sources pour la ligne ET le détail (`photosVenteVintedCandidates` + la fiche N° de CETTE annonce, par `txnItem` seulement) ; le choix et les échecs vivent dans un magasin partagé par vente (`cle` = [compte, transaction], `__choixPhotoVente`) : ce que l'un affiche, l'autre l'affiche. Plus de repli sur `resolvedEntry`. La photo de l'achat relié est dite « Photo de l'achat » / « Achat relié · … ».
- Preuves : banc `photo-vente.cjs` (données inventées, CDN servi par le banc, 390 tactile + 1512) — **7 rouges sur le build d'avant**, vert après ; mutations « ligne sur `PhotoVente` » ⇒ 2 rouges, « repli sur la fiche du verrou » ⇒ 2 rouges.
- ⚠️ Non mesuré : l'écran chez lui (aucun cas réel où les deux images diffèrent n'a pu être capté d'ici — le défaut vient d'un échec de chargement, propre à l'appareil).


### L'extension sur Orion iPhone, Safari et tous les navigateurs — capacités mesurées, vrais replis (20 octobre, 5.199)
Julien : « qu'elle marche sur Orion sur l'iPhone, pareil que sur Chrome », puis « tous les navigateurs ». Table des API par navigateur, sources et marche à suivre : **`docs/boutiques-extension.md`** (sections 1 à 7). Sources : copie publique des pages d'aide de Kagi (`kagisearch/kagi-docs`), notes de version d'Orion (`orion-updates-cdn`), extraits du forum d'Orion (bloqué d'ici), **MDN browser-compat-data** pour Safari et Firefox Android.
- **Le fond MESURE ses API** (`mesurerCapacites`, `CAP`), jamais l'agent utilisateur. Présente ⇒ le chemin de Chrome à l'identique. Absente ⇒ un vrai remplacement qui garde la fonction :
  · `cookies` → content.js lit `document.cookie` sur vinted.fr et donne les 3 cookies utiles (`vrm-cookies`, onglet Vinted et SON domaine seulement, rangés dans `vrmCookiesPage`) ; une session neuve relance la capture. Sur Chrome : un seul message `veux` → non ;
  · `alarms` → `PERIODES` (une liste pour les deux chemins), minuteries + `vrmMinuteries` daté dans `chrome.storage.local` ; au réveil (iOS a suspendu le fond) ce qui est en retard repart **une fois** (`rattraperMinuteries`) ;
  · `scripting` / monde MAIN → `executerMain` : la MÊME fonction, ses requêtes partent de la page par le relais (fond → content.js par `tabs.sendMessage`, sinon boîte aux lettres `vrmPageReq`/`vrmPageRep` → inject.js `CANCALE_VINTED_REQ`, GET `/api/` seulement, en-têtes `accept`/`x-csrf-token` seuls). Un refus ORDINAIRE d'`executeScript` (onglet fermé) reste un refus ;
  · scripts `world: MAIN` ignorés → `lbc-inject.js`/`vc-inject.js` se posent eux-mêmes par `<script>` (signe : `chrome.runtime.id` sans `document.currentScript`) ; `vc-inject.js` devient web-accessible ;
  · `externally_connectable` qui refuse (Orion, ticket 13767) → `versExtension` repasse par le pont sur un refus CERTAIN (`lastError`/levée), jamais sur un délai ;
  · `downloads` → les deux autres portes du bordereau ; `tabs` refusé dans la fenêtre → `window.open`.
- **L'extension le DIT** : `etatPourApp` porte `nav: {remplace, indispo}` (absent sur Chrome) ; le panneau d'état de l'app l'écrit en une phrase (`phraseNavigateur`, `data-etat-nav`). `indispo: ['cookies']` = la page n'a montré aucune session (déconnecté, ou cookies HttpOnly) — jamais une identité devinée.
- **Paquets** : `zip-extension.cjs --safari` (dossier `VRM-safari/` pour `xcrun safari-web-extension-converter` : fond non persistant, `downloads` retiré, Safari 16.4+). Orion : le paquet **Firefox** d'abord (`boutiqueOrion`, Orion préfère `background.scripts`). `web-ext lint` du paquet Firefox : 0 / 0 / 0.
- **App** : `navigateurIci` reconnaît DuckDuckGo, Yandex, Vivaldi (marqueurs UA) et Orion (`window.KAGI`, documenté par Kagi) ; `extensionIci` dit ce que chaque navigateur accepte ; premiers pas : DuckDuckGo « aucune extension », Orion iPhone sa consigne (`data-premiers-orion="dans-orion"`).
- **Au doigt** : le bandeau de dépôt Leboncoin tient à 390 px et ses boutons font 44 px (`pointer: coarse` + `hover: none` seulement — rien ne change à la souris). Banc `leboncoin.cjs` (`BANC_PORT`).
- Preuves : `audit-extension-navigateurs.cjs` sections G-I (profils `chromium`, `firefox-android`, `safari-ios`, `orion-ios`, `orion-ios-pire` dans `_fond-vm.cjs` — option `retirer`, `storage.onChanged` à état) : **30 rouges sur origin/main** (§6.1) ; `--mutation cookies|alarms|main` ⇒ 1 · 4 · 2 rouges ; parité : sans `scripting` ni `tabs.sendMessage`, exactement les mêmes requêtes Vinted que Chrome.
- ⚠️ **Non mesuré** : aucun vrai Orion, iPhone, Safari ni Firefox Android ; la liste officielle d'API d'Orion (feuille Google, bloquée) ; si les cookies de session de Vinted sont HttpOnly (déterminant sans API `cookies`) ; WebKit absent du conteneur. **Gestes de Julien** : publier `VRM-firefox.zip` sur AMO (kit prêt, section 3), puis essayer Orion sur l'iPhone (section 2) ; Safari : Mac + Xcode + compte Apple 99 $/an (section 4).


### Fiabilité laissée ouverte le 22 octobre : Ma journée relit moins, la barre des Ventes tient sur téléphone, les photos d'une extension muette (22 octobre)
Les trois points « reste ouvert » de `docs/passation/2026-10-22.md`.
- **Mesuré (bissection de `main`, une construction par fusion, banc `vitesse.cjs`)** :
  Ma journée à 390 px est passée de 54 à 64 lectures et de ~13 à 15-16 rendus
  entre le 21 et le 22 octobre. Cinq causes, toutes retirées (aucun plafond
  touché, 62 et 13) :
  1. #634 lisait les n° de suivi de **tous** les achats (560, six requêtes) pour
     n'en utiliser que ceux au point relais ⇒ sur Ma journée, seulement
     `vintedToPickup` (`demandesSuivis`, une clé stable) ;
  2. #635 lisait `vrm_blocked_accounts` à **deux** adresses (filtrée sur le
     vendeur et non) : le partage des lectures ne les réunit pas ⇒
     `purgerComptesSupprimes` lit à la même adresse que `fetchVintedAccounts` ;
  3. les brouillons eBay étaient lus pour « numéros à vérifier », qui ne vit que
     sur Annonces ⇒ lus sur Annonces seulement ;
  4. un signal `vrm:colis` re-rendait toute la coque (`colisTick`) puis la cloche
     reposait une liste identique ⇒ le signal relance la passe directement, et
     une liste, un index ou des réserves IDENTIQUES ne sont pas reposés ;
  5. `lireReceptionLeboncoin` passait `signal` et `cache:'no-store'` : la lecture
     sortait du partage (`lbc_ventes` lue trois fois) ⇒ attente bornée par une
     course, plus de signal.
  Mesuré après : **55 à 57 lectures (64 à 390 px et 63 à 1512 avant)** ;
  rendus médiane 13, de 12 à 14 (19/16/15 avant) ; texte de Ma journée
  **identique caractère pour caractère** à celui de `main` aux deux tailles
  (`VITESSE_REFERENCE`). ⚠️ Les deux textes se produisent à la MÊME heure : le
  bonjour suit l'heure (« Bon après-midi » contre « Bonsoir » a fait un faux
  écart au premier essai).
- ⚠️⚠️ **LE PLAFOND GLOBAL NE VOIT PAS LAQUELLE REVIENT** : les causes 1 à 4
  remises ensemble donnent **exactement 62 lectures et une médiane de 13
  rendus** — le banc était VERT sur la régression. D'où quatre contrôles, un par
  cause (n° de suivi ⊆ achats au relais, une seule adresse pour la liste noire,
  aucun brouillon eBay, 0 rendu sur le second signal) : **12 rouges** sur `main`
  (d198bca), 8 rouges sous les quatre mutations. La cinquième est prouvée par
  `scripts/tests/rafraichissement-leboncoin.test.mjs` (2 lectures pour 2
  demandes sur l'ancien code, 1 après).
- **Barre d'outils des Ventes, décidé** : sous 768 px, « Bordereaux auto » et
  « Mes vues » passent dans « ⋯ Outils » ; sur ordinateur rien ne bouge. Mesuré
  à 390 px : **273 → 113 px** de barre avant la première vente. Seuil du banc
  `revendeurs.cjs` revenu à 150.
  ⚠️ **Trouvé en le faisant, et c'était déjà cassé sur `main`** : sous 1024 px le
  menu « ⋯ Outils » s'ouvrait DANS la rangée qui défile (`.vrm-rangee`,
  `overflow-x:auto`) — coupé, Rapport comptable et Registre annuel
  intouchables au doigt. Il s'ouvre sous la barre ; le bouton reste collé à
  droite de la rangée. `revendeurs.cjs` : **8 rouges sur `main`**, 210 verts
  après ; menu remis dans la rangée ⇒ rouge, outils remis dans la barre ⇒ rouge.
- **`photos-vinted.cjs` : 40 rouges qui ne mesuraient aucune photo** — l'écran
  de connexion. La porte de banc (`_porte-banc.cjs`, chargée par `_meta.cjs`) se
  posait sur `require('playwright')` ; or le banc lance
  `/home/user/cancale-v67/node_modules/playwright`, et dans un **worktree dont
  `node_modules` est un lien vers un autre arbre** ce sont DEUX modules : la
  porte sur l'un, le navigateur de l'autre. Même cause pour `rapport.cjs` (7
  rouges) et `seuils-vinted.cjs` (13) — verts une fois la porte posée aussi sur
  le chemin absolu (dans la porte elle-même, pas banc par banc). ⚠️ Les
  workflows lancent leurs agents dans des worktrees : *un banc rouge en masse
  dans un worktree, regarder d'abord l'écran capturé*. Porte posée, 6 rouges :
  - ⚠️ **U, un vrai défaut d'app** (depuis e4a755f, 13 oct.) : avec une session,
    le secours des photos vaut « oui » en permanence (la route serveur). Serveur
    qui échoue + extension MUETTE ⇒ chaque photo partait en « délai », jamais
    comptée perdue : des pictogrammes **sans aucune phrase**. Une extension
    muette n'est plus interrogée (refus, jamais définitif), et son retour
    redemande les photos refusées même quand le secours ne change pas
    (`secoursChange`, contrôle ajouté à `audit-photos-vinted.cjs`, rouge sur
    l'ancien code et sous la mutation `ext-revenue`). U : 3 rouges sur `main`
    et sous mutation, verts après.
  - **O et N, le banc en retard** : hors ligne, la coque remplace TOUS les écrans
    par la copie de Ma journée (5588c02, 21 oct.) — plus de liste de photos ni de
    navigation de sections pendant la coupure. Les deux scénarios jugent
    maintenant ce qui existe : la coque dit « hors ligne », aucune phrase de
    photos fausse, et au retour du réseau tout s'affiche sans phrase.
- **« À envoyer 0 » avant la liste des comptes** (trouvé en relançant
  `statuts-colis.cjs`, rouge sur `main`) : la tuile de Ma journée n'était « pas
  su » que si les QUATRE lectures manquaient ET que des comptes étaient connus —
  avant le retour de la liste des comptes, elle disait « 0 », puis « 2 » une
  seconde plus tard. Un zéro inventé (§5) : « — » tant que les comptes, les
  ventes (ou, pour « À retirer », les achats) ne sont pas lus. Rouge sur `main`
  à 390 px (deux passages sur deux), et sur la mutation aux deux tailles ; vert
  deux fois après. `ebay-colis`, `ebay-messages-journee`, `journee-premium`
  (qui lisent la même tuile) restent verts.
- ⚠️ **Disque plein pendant la passe** (`/` à 20 Mo libres) : Chromium mourait
  (« No space left on device » dans ses journaux) et le banc disait seulement
  « Target page, context or browser has been closed ». Un banc qui meurt ainsi,
  c'est la machine : regarder `df -h /` avant d'accuser l'app.
- **Non mesuré** : les rendus varient de 12 à 14 sous la charge de la machine
  partagée (4 cœurs) — la médiane tient le plafond, un tirage isolé peut le
  dépasser ; la route serveur des photos en production (le défaut U ne se voit
  que si elle échoue) ; rien n'a été vu sur un vrai téléphone.
- **Revue du soir (22 octobre) — trois défauts de cette passe, reproduits, corrigés.**
  Chacun : rouge sur 204618c (copie `git archive`, contrôle lancé depuis elle),
  vert après, rouge sous mutation.
  1. ⚠️ **Une lecture PENDUE captait toutes les suivantes** (régression de la
     cause 5) : sans `signal`, `lbc_ventes` entre dans le partage, qui gardait
     une lecture EN COURS sans limite. Une requête perdue (réseau qui change,
     iPhone qui se réveille) : « ↻ Actualiser » de l'écran Leboncoin ne
     relançait plus rien, l'écran restait « — » jusqu'à une écriture. Une
     lecture en cours ne se partage plus que `VOL_MAX_MS` = **8 s** (plus court
     que les 12 s de `lireReceptionLeboncoin`) ; deux lectures simultanées
     restent UN appel. `audit-lectures-partagees.cjs` §10 (mutation
     `vol-sans-fin` rouge) ; `rafraichissement-leboncoin.test.mjs` 6/6 (« une
     lecture pendue ne capte pas Actualiser », rouge sur 204618c).
  2. **« 0 À retirer » sur un échec des achats** : la correction « — tant que
     les achats ne sont pas lus » ne couvrait que l'attente (`items:null`) ; un
     ÉCHEC rend `items:[]` + `error` + `failedUids`, et Achats disait
     « Impossible de charger » au même moment (§5, §11). La tuile vaut « pas
     su » si les achats sont en échec (`buys.error`, ou un compte non exclu
     dans `failedUids`), comme « À envoyer » pour les ventes.
     `statuts-colis.cjs` §3c (lecture groupée des commandes et relais en 503,
     ventes lues) : **2 rouges sur 204618c** (« lu 0 »), 2 sous la mutation
     « échec ignoré », vert après ; l'autre sens (achats lus ⇒ « 1 ») ajouté.
  3. **Extension qui alterne muette/présente** : son retour rouvrait toutes les
     photos refusées SANS le recul — chaque lien mort redemandé à chaque retour
     (16 demandes par lien en 10 min contre 3 sur `main`, la borne « quinze
     retours, quinze demandes » du 11 octobre contournée). `rouvrirTout(true)` :
     une photo jamais rouverte l'est tout de suite (U reste vert), un lien mort
     attend son recul ⇒ **4** demandes par lien. `audit-photos-vinted.cjs` :
     contrôle « extension qui alterne », rouge sur 204618c ([16,…]) et sous
     `ext-revenue-sans-recul` et `retour-sans-borne`.
  Bancs relancés un par un (ports 6431-6434) : statuts-colis, photos-vinted U,
  journee-premium (17 ✅), ebay-colis, ebay-messages-journee, vitesse (lectures
  inchangées, 57/55). ⚠️ vitesse a donné une fois une médiane de 14 rendus sur
  Ma journée 390 px (12/14/15) pendant le passage complet ; relancé seul deux
  fois : 13/14/12 et 13/13/14, contre 13/14/13 et 13/13/13 sur 204618c — le
  bruit de la machine partagée déjà noté, la tuile ne crée aucun état.
  **Non mesuré** : la durée réelle d'une lecture lente sur un vrai téléphone
  (une lecture de plus de 8 s n'est plus partagée : au pire une requête de
  plus, jamais une réponse fausse).
- **Revue du 22-23 octobre — deux défauts reproduits, corrigés** :
  1. ⚠️ **Une date ESTIMÉE (vente + 7 j, sans email) dépassée était « en retard »** : titre « ⏰ … du retard ! » du matin, « dont déjà en retard » du soir,
     `overdue` du widget, « 1 j de retard » sur la carte de Colis — alors que la vraie limite tombe jusqu'à 3 jours plus tard (62/202). Nouveau dans les
     notifications et le widget (ils ne lisaient que les emails), ancien dans l'app. ⇒ Le module : `retard` = dépassée **et lue dans l'email** ; une estimée
     dépassée a sa classe (`estimeeDepassee`), sa phrase (`TEXTE_ESTIMEE_DEPASSEE`, « date estimée dépassée — vérifie la vraie limite sur Vinted »), reste
     dans les totaux et se dit à part : matin « N à vérifier sur Vinted — date estimée dépassée » (`aVerifier`, jamais le titre ⏰), soir « N à vérifier sur
     Vinted (date estimée passée) » (les estimées d'aujourd'hui comprises), widget `estimeeDepassee` (hors `overdue`). L'app suit la même règle (§11) :
     tuile et notice de Ma journée, publication `vrm_colis_aposter.enRetard`, bandeau d'urgence de Colis, liste du soir hors ligne (`aVerifier`, la photo porte
     `estimee`). Un retard LU passe devant une estimée dépassée sur la ligne `colis-limite`.
  2. **La ligne `colis-limite` de Ma journée était ROUGE** (icône, sous-titre, « Voir › ») sur un retard — §7 : ambre, comme `data-colis-urgence`.
  - Preuves : `audit-colis-heure.cjs` section 8 (32 contrôles) — **9 rouges sur 8d164f1** (+ « l'autre sens », vacant avant : le champ `retard` n'existait
    pas) ; mutations « estimée = retard » (module) 7 rouges, « soir sans les estimées d'aujourd'hui » 2, « widget overdue + estimées » 1. Banc
    `colis-heure.cjs` (+ la vente 9205, estimée dépassée ; + la teinte de la ligne) — **6 rouges sur le build de 8d164f1** (« 1 j de retard », rgb(192,57,43)),
    vert après ; mutations « ligne rouge » 2, « estimée = retard » 4. Verts : tous les audits hors SQL, `rappel-soir`, `widget-colis`, `ship-multi`,
    `widget-multi`, `bilan-semaine`, `serveur`, `ebay-relecture-cron`, `hors-ligne`, `poste-sans-depart`, `ebay-colis`, `comptes-sans-email`,
    `tout-generer`. ⚠️ `statuts-colis` sort rouge (tuile « À envoyer » lue 0) — **déjà rouge sur le build d'origin/main et de 8d164f1**, pas ce lot.
  - ⚠️ Non mesuré : le texte réel sur l'iPhone (le script du widget lit-il `estimeeDepassee` ? rien ne l'y oblige).


## 31 octobre 2026 — Le style « Vitrine » (son choix), à l'échelle de l'app

**Sa demande** : « installe le skill taste afin que tu t'éloignes de ce que tu fais que je
n'aime pas trop », puis « lance le changement de style maintenant ». La compétence
`taste-skill` (`.claude/skills/taste-skill/`, références `app-screens.md` et `tells.md`)
a servi de grille. Une première direction (« Registre » : Perle gardée, achromatique) a
été montée puis **abandonnée** : Julien a vu quatre maquettes (Perle, Registre, Entrepôt,
Vitrine) et a choisi la quatrième — « j'aime énormément le 4, tu peux appliquer ça,
améliore simplement pour le téléphone ». **Vitrine remplace Perle** (CLAUDE.md §3 et §7).

**Ce qu'est Vitrine** : une boutique de sneakers — blanc franc, grandes photos,
typographie serrée, la paire avant tout. Bricolage Grotesque (texte et titres, 500–800,
axe optique) ; Geist Mono 500 pour les N° et les codes. Clair : fond `#FFFFFF`, surface
`#F5F5F3`, encre `#0F0F0E`, atténué `#56564F`, filets `#E4E4DF`, accent cobalt `#2442B8`
(texte blanc dessus), ambre `#8A5300`, photo vide `#ECECE8`. Sombre dérivé : fond
`#0E0E0D`, surface `#1A1A18`, encre `#F2F2EE`, cobalt éclairci `#6F86E8` (texte FONCÉ
dessus : 5,4:1 ; le blanc n'y tient que 3,5:1), ambre `#F0B44C`. Rayons 14 px (cartes,
photos, boutons pleins), 999 px (pastilles). Une couleur d'accent, rare ; ambre = geste ;
rouge = deux paires sous un N° ; le violet reste refusé (`blue` et `purple` du thème
retombent sur l'atténué).

**Comment c'est posé (pour pouvoir le relire ou le retirer d'un coup)**
- `src/themeMineral.js` : les jetons (noms d'exports inchangés, App.jsx n'a rien à
  changer pour les lire). `variablesTheme` publie en plus `--vrm-danger`, `--vrm-warn`,
  `--vrm-warn-soft`, `--vrm-photo`.
- `src/styles-vitrine.css`, **chargée en dernier** (`src/main.jsx`) : polices, coque,
  navigation, surfaces, titres, étiquettes, boutons, filtres, fiches d'annonce, sombre.
  Elle surpasse les couches d'avant (styles-iphone, -mobile-studio, -telephone,
  -disposition, -annonces-fiche…) sans les réécrire.
- Polices **auto-hébergées** dans `src/fonts/` (woff2 latin + licences OFL) : la CSP de
  `vercel.json` n'autorise que `font-src 'self' data:` — Google Fonts aurait été bloqué.
- Retouches ailleurs, toutes de forme : `index.html` (police, grain retiré, titres,
  `.vrm-label` en minuscules, bouton principal à plat, plus de carte qui se soulève, plus
  d'entrée en cascade, anneau de focus cobalt) ; `styles-mobile-studio.css` (14 aplats
  pétrole en dur → l'encre) ; `styles-epure.css`, `styles-gestion.css`,
  `styles-mineral.css` (restes pétrole/bleu en dur) ; `RepartitionAnneau.jsx` (sa
  palette sauge → neutres + l'accent).
- `src/App.jsx`, localisé : `SideBar` (chaque entrée porte son libellé, icônes 18 px, logo
  32 px, `NAV_LARGEUR` 160 → 200) ; `Notice` (voile en dégradé retiré) ; la légende
  « Vendu » de la courbe de la semaine (`#5d948b` en dur → `C.accent` : la pastille ne
  correspondait plus au trait).

**Les « tells » retirés** (relevés par `inspect.mjs --app` de la compétence sur une base
inventée — `_base-volume.cjs`) : rail pétrole en dégradé et bandeau pétrole à halo flou
du téléphone, Space Grotesk, ~80 étiquettes en capitales espacées (en ligne et par
classe), ombres molles des cartes et des boutons, grain de papier, cartes qui se
soulèvent au survol, entrée en cascade, pavés d'icônes teintés devant les tâches et les
réglages, voile en dégradé des notices, flou de verre sous les feuilles. Mesuré sur Ma
journée : 7 FAIL → 4 (restent : pas de `<h1>` — sémantique, `ScreenHead` rend un `h2` ;
un texte de 9 px caché au téléphone ; deux défauts de mise en page d'avant).

**Téléphone (sa demande d'amélioration)** : bonjour de Ma journée en titre 34 px (44 px
sur ordinateur) ; barre du bas blanche, icône cobalt + libellé encre 700 à l'onglet
actif, 52 px, zone sûre respectée ; Ventes et Colis en lignes aérées (filet, pas de
cartes) ; N° d'un colis en pastille NOIRE pleine, Geist Mono 16 px ; « Tout imprimer »
pleine largeur, 52 px, cobalt ; Annonces en 2 colonnes à photo de 190 px ; filtres et
rangée de comptes en pastilles, la choisie noire pleine (en sombre : marche claire cernée
d'encre — la règle du 16 oct. « pas de pastille blanche pleine », banc formes-communes).

**Défaut trouvé au passage (existait avant)** : dans une carte de Colis, le bouton
« Imprimer » était BLANC SUR BLANC (fond retiré par styles-gestion, texte « sur accent »
forcé par styles-boutons) — corrigé dans `styles-vitrine.css` §12.

**Pas fait (décision à lui)** : fixer « Tout imprimer » AU-DESSUS de la barre du bas
(la maquette v2) — un bouton fixe couvre la dernière ligne (banc coque-mobile) ; le N°
posé SUR la photo d'une fiche (il reste dans la ligne du prix : déplacer le champ
d'édition en place touchait le JSX de la fiche) ; la rétrospective « Wrapped » garde ses
dégradés multicolores ; la page d'accueil publique (`Accueil.jsx`) n'est pas touchée.

**Captures** (base inventée, aucune donnée réelle) : `docs/style-2026-10-31/avant/` et
`docs/style-2026-10-31/apres/` — Ma journée, Annonces, Ventes, Colis, Stock, Réglages, à
390 et 1512 px, clair et sombre.

## 31 octobre 2026 (soir) — Vitrine, les finitions ; Ventes et Annonces plus lisibles

Suite du premier passage « Vitrine » (ci-dessus). Tout est de la FORME : aucune règle
métier, aucune donnée, rien dans `vinted-sync-extension/` ni `api/`.

**Ce qui restait du premier passage**
- **Le N° sur la photo** (fiche d'annonce Vinted) : une pastille blanche à chasse fixe
  (Geist Mono) en haut à gauche de la photo, comme la maquette. Elle est HORS du lien de
  la photo (un bouton dans un lien ne se touche pas) et c'est la MÊME édition en place
  qu'avant (`EnLigne data="numero"` → `poserNumero`) : un tap sur la pastille, on tape,
  Entrée. Cible étendue à 44 px affichés (pseudo-élément). En sombre, la pastille reste
  claire (l'encre claire du thème) : sur une photo, c'est l'étiquette qui se lit.
  « Boostée » descend en bas à gauche de la photo. Le prix reste seul sur sa ligne —
  la pastille que `styles-annonces-pro` posait sur le DERNIER élément de la ligne (le
  N°) ne l'habille pas (`span[data-prix]` remis à plat, `styles-vitrine.css`).
- **Ventes au téléphone sans cadre** : le conteneur `.vrm-ventes-liste` gardait l'aplat
  « surface » et un cadre de 8 px de rayon ; il est retiré (à toutes les largeurs) — les
  lignes sont sur le blanc, séparées d'un filet, comme Colis. La vignette « photo vide »
  était BLANCHE (invisible sur le blanc) : elle prend `--vrm-photo`.
- **`ScreenHead` rend un `h1`** — sauf dans un espace de plateforme (Vinted, Leboncoin,
  eBay), où le `h1` est le nom de la plateforme (`EntetePlateforme`) et l'écran une
  section : `h2`. Un contexte (`DansEspacePlateforme`, posé par `EspacePlateforme`, qui
  remplace les trois `<section className="vrm-market-space">`) le dit. Les feuilles
  visent `.vrm-screen-head :is(h1, h2)` ; aucun banc ne cherchait `h2` comme titre
  d'écran (vérifié : `revendeurs.cjs` passe par `getByRole('heading')`, sans niveau).
- **Page d'accueil publique en Vitrine** : jetons de `src/accueil-jetons.js` (blanc,
  encre, cobalt sur le bouton principal SEUL), Bricolage Grotesque partout (plus de Space
  Grotesk ni d'Inter dans la page, la carte, les écrans dessinés et le film), plus de
  halos en dégradé, de reflet balayé sur le bouton, de verre dépoli sous la barre, de
  héros ardoise à grain, de pastilles de couleur devant « Vinted · Leboncoin · eBay ».
  Une feuille `src/styles-accueil-vitrine.css`, chargée APRÈS `styles-accueil-studio.css`,
  a le dernier mot (même principe que l'app). Le banc `accueil.cjs` compte désormais le
  cobalt dans son budget d'accent (`BLEUS`) : il est plus strict, pas moins.
- **Rétrospective « Wrapped »** : plus de dégradés multicolores ni de violet (la bascule
  Mois/Année écrivait en `#7a3cff`) — chaque carte est un aplat d'encre, l'ouverture et
  la fin en cobalt ; les grands emojis décoratifs sont retirés ; l'en-tête dit
  « Rétrospective · … ».
- **Passe de cohérence** : l'écran de connexion (ardoise pétrole en dégradé, halos
  sauge) passe sur l'encre — l'« aurore » qu'il a demandée le 27 oct. reste, ses halos
  en neutres + cobalt ; la barre de chargement est un aplat d'accent ; le vieux bloc
  « Matières mobiles » de `styles-iphone.css` (pétrole, grain, dégradés) et le bandeau
  pétrole de `styles-telephone.css` renvoient aux jetons ; le fil de conversation en
  sombre n'est plus vert pétrole (`styles-mobile-studio.css`) ; les replis de `var()`
  pétrole (`#244E54`, `#2b4548`, `#21343e`) deviennent cobalt/encre ; une constante de
  sept couleurs inutilisée (dont un violet) est retirée du Stock. Restent, assumés : les
  dégradés FONCTIONNELS (masque de défilement, fondu sous une barre collante, squelette
  de chargement, voile du film), la pièce 3D du Stock, et `styles-accueil-studio.css`
  (entièrement recouverte par la feuille Vitrine de l'accueil).

**Demande du soir (Julien)** : « il faut vraiment améliorer la mise en page des ventes…
les icônes devant sont beaucoup trop petites, on voit même pas ce que c'est, il n'y a
même pas le nom de la paire en entier avec la taille ; on est obligé d'appuyer sur les
points pour remplir le prix d'achat ou relier un achat — améliore ça, pour eBay aussi ;
les annonces sont moches ».
- **Une ligne de vente** (Vinted, Leboncoin, eBay, Vestiaire : la même
  `LigneVenteCompacte`) : photo 64 × 80 au téléphone, 80 × 100 sur ordinateur (elle
  faisait 28 × 36) ; le nom EN ENTIER sur autant de lignes qu'il faut (il était coupé à
  une ligne), date · compte dessous ; montant fort, état dessous (téléphone) ou en
  colonne (ordinateur) ; « ⋯ » à 24 px. Vinted : la taille de la fiche est ajoutée au
  nom quand le titre ne la dit pas (`tailleDansTitre`).
- **Prix d'achat et « Relier un achat » SUR la ligne** quand le coût manque : nouvelle
  prop `gestes` de `LigneVenteCompacte`, rendue sous le bouton de la ligne (un champ ne
  vit pas dans un bouton). Ce sont les MÊMES composants et les MÊMES écritures que dans
  le tiroir (`CoutAchatVente` → `setSaleOverride(tx,{buyPrice})` ; `openPicker` pour
  relier — c'est SON clic qui choisit l'achat, rien par ressemblance). Le tiroir n'est
  pas touché (un autre chantier le rend paresseux). eBay : le prix d'achat se tape sur la
  ligne quand `bilanCommandeEbay` dit « achat inconnu » (même écriture que « Bénéfice de
  l'article » : `costs.buyPrice` via `sauverCouts`) ; eBay n'a AUCUNE liaison à un achat
  dans VRM, donc seul le prix est proposé (`onRelier` devient facultatif).
- **Annonces** : Vinted — le titre en entier, la taille au bout (elle était perdue dans la
  ligne des statistiques), prix 22 px (18 au téléphone), N° sur la photo. Leboncoin
  (« Mes annonces ») — les lignes à vignette de 36 px deviennent des FICHES (grille, photo
  4:5, titre entier, prix fort, état discret, gestes dessous) ; eBay — photo 80 × 100,
  titre entier, prix 18 px (ses cartes gardent leurs réglages).

**Vérifié** : `npm run build` ; audits icones, tdz, variables, boutons, csp ; les bancs
et leur état sont dans le rapport de la session (journal `b1/`). Captures (base
INVENTÉE `_base-volume.cjs`, aucune donnée réelle) : `docs/style-2026-10-31/finitions/`.
### Statistiques détaillées, Tendances dans Ma journée, cartes rangées dans Ma journée (31 octobre)

**Demandes de Julien** : « je veux que tu proposes beaucoup plus de statistiques dans Ma
journée et même dans Statistiques, de la vraie data » ; et, de la carte « Bénéfice dans Ma
journée » : « pour cette case je ne pense pas qu'il soit nécessaire de faire un bouton de
validation dans les paramètres… pourquoi pas les autres ? ».

**Mesuré avant de coder** : la seule carte de Ma journée qui s'allumait par une case des
Paramètres était le bénéfice (`BeneficeJourneeSetting`, Réglages → Affichage,
`vrm_journee_benefice`, défaut éteint) ; les widgets, eux, se rangeaient déjà dans Ma journée
(« Modifier » : retirer, glisser, « + Ajouter », 21-22 oct.).

**Ce qui change pour les cartes** :
- L'interrupteur « Bénéfice dans Ma journée » est **retiré** de Réglages → Affichage.
  `vrm_journee_benefice` a trois états : absent = **par défaut**, la carte se montre dès
  qu'un bénéfice est publié avec au moins une vente du mois au prix d'achat connu (sinon
  rien — jamais une case de « — » non demandée) ; `false` = masqué par lui, bouton
  « Masquer le bénéfice » **en mode « Modifier » seulement** (touchable malgré le
  `pointer-events:none` du corps des widgets, ignoré par le glisser) ; `true` = remis par
  « + Ajouter » → « Ton bénéfice » (feuille des widgets). Le lien « + Afficher mon
  bénéfice » sous la grille est retiré. La règle de `styles-epure.css` qui cachait
  « Masquer » sur téléphone est retirée (il n'existe plus qu'en mode « Modifier »).
  La ligne « Aujourd'hui » du bénéfice n'est dessinée que s'il y a une vente aujourd'hui
  (vide, elle ajoutait un filet).
- **Une carte nouvelle arrive d'elle-même, une carte retirée ne revient pas** : la
  disposition enregistrée porte `connus` (le catalogue au moment du rangement,
  `dispoAEnregistrer`) ; un widget de la disposition d'origine absent de `connus` est ajouté
  à la fin (`normaliserDispoJournee`). Une disposition d'avant ce champ connaît
  `CATALOGUE_AVANT_31_OCT`.
- Nouveau widget **« Tendances »** (dans la disposition d'origine, pleine largeur, en
  dernier — le banc `journee-widgets` garde « toute la journée visible sans défiler » à
  1512 px) : 4 cases qui ouvrent Statistiques — aujourd'hui contre la moyenne des 28 jours
  d'avant (l'ÉCART, pas le montant : « +X € aujourd'hui » est déjà dans « Vendu », §7),
  7 jours contre les 7 d'avant, paires en ligne depuis 30 j et plus (« — » sans aucune date
  de mise en ligne), et « En attente » — remplacé par le panier moyen 30 j quand la carte
  « Argent en attente » est sur l'écran (le même nombre ne s'écrit pas deux fois).

**Statistiques** : nouvelle section (`StatsDetaillees`) entre « CA sur mesure » et « Ce qui
se vend » — rythme (aujourd'hui, moyenne, 7 j/7 j, panier, ventes/jour, 12 semaines en
barres), bénéfice et marge par marque/modèle/taille/plateforme/compte, temps de vente
(médiane/moyenne par marque, tranche de prix, compte), quand tu vends (jour, heure), paires
qui dorment 30/60/90 j avec valeur affichée et coût connu, rotation, taux de vente du mois,
annulations. Sources et règles : historique compta (même date). Graphiques en SVG maison,
une seule teinte d'accent, survol natif (`<title>`), échelle de texte 28/20/15/13/11 du
banc `stats-premium` (le 11,5 px de la couverture du boost ramené à 11).

**Preuves** : `scripts/audit-stats-ventes.cjs --prouve` (29 contrôles à la main, 10/10
mutations) ; `scripts/bancs/stats-detail.cjs` (44 verts, 1512 et 390 tactile ; chiffres
calculés à la main dans l'en-tête ; cas partiel « 3/4 », cas « pas su » ; mutation « prix
d'achat inconnu = 0 € » dans le relevé ⇒ 3 rouges) ; `benefice-journee` réécrit (A défaut
sans publication = rien, Réglages sans interrupteur ; B défaut avec publication = carte ;
D masquer/remettre dans Ma journée) 62 verts ; `journee-widgets` (K mis à jour, disposition
par défaut avec « tendances ») 167 verts ; `journee-premium`, `stats-premium`,
`stats-compta`, `benefice-brut-net`, `reglages-premium`, `chiffres-croises` verts.
Captures regardées (390/1512, clair/sombre).
## 31 octobre 2026 — Vitesse : le tiroir des ventes à l'ouverture, les lectures en double du démarrage

**1. Le tiroir d'une vente n'est monté qu'à sa première ouverture, puis gardé**
(`LigneVenteCompacte`). Depuis le 21 oct. chaque ligne (Vinted, Leboncoin, eBay)
montait d'avance son tiroir complet, caché (photo, coûts, bordereau, facture,
`EbayCommande`) : l'essentiel du rendu différé d'une lettre tapée dans Ventes.
Fermé, il n'existait que `hidden` : rien de visible ne change. Le montant de la
ligne porte aussi `data-prix-vente` (centimes) : il y était déjà affiché.
Banc `ventes-frappe` (lancé seul, machine partagée) : processeur « tout compris »
des 21 lettres 6,4 s → 4,8 s (−25 %), éléments `.vrm-sale-row` recréés par frappe
78/106/120 → 39/53/60 (deux par vente avant : la ligne et la copie du tiroir).
Le temps jusqu'à l'image de la frappe (rendu URGENT, plancher 90 ms) ne bouge pas
(60 → 58 ms) : depuis le 16 oct. le rendu urgent ne recrée aucune ligne ; le tiroir
pesait sur le rendu DIFFÉRÉ qui suit. Les « ~80 ms » vus avant venaient de la charge
de la machine (75 ms mesuré pendant qu'un autre banc tournait). Les bancs qui lisaient un tiroir FERMÉ l'ouvrent d'abord, comme une
personne : `scripts/bancs/_tiroirs.cjs` (`monterTiroirs` : clic, attente de l'état,
second clic) — `ventes-bordereau`, `deux-extensions`, `pont`, `statuts-colis`,
`double-vente`. Aucun contrôle affaibli : ce qui était jugé « absent d'un tiroir »
(pas de bordereau sur 9002, pas de bénéfice sur la vente non reliée) l'est sur un
tiroir réellement monté.

**2. Banc `vitesse` : ce que chaque lecture coûtait, et ce qui a été retiré.**
Mesuré lecture par lecture (pile d'appel sur un build non minifié) :
- `lecturesPartagees` : une écriture de LIGNES NOMMÉES de `app_data` (upsert avec
  `id`, PATCH/DELETE `id=eq.`/`in.`) ne vide plus que les lectures qui peuvent les
  porter (`idsEcrits`, `lecturePeutPorter`) ; `main`, un `like`, une autre table, un
  corps illisible vident tout comme avant. Les publications `widget_stats` et
  `lbc_a_retirer` du démarrage faisaient relire `lbc_ventes`, `ebay_*`…
- Un passage de FOND déclaré (`vrmFond: true` : la cloche, l'agent eBay en fond)
  accepte une réponse réussie de moins de 15 s (`FENETRE_FOND_MS`), jamais d'avant
  une écriture de la ligne ni un signal de l'extension. Un écran garde 2 s.
- `POST /api/compte?mode=photo` (lecture d'une photo du CDN, n'écrit rien) le déclare
  (`vrmInvalideSiChange`) : ses douze appels sur Ventes vidaient le partage.
- Une projection par ligne eBay (`SEL_EBAY_COMMANDES/ANNONCES/PROGRAMMEES`) :
  `ebay_orders` partait sous quatre projections, `ebay_listings` trois.
- `lbc_ventes` en `select=data` partout (la ligne ne porte que `ventes` et sa date).
- `harvest_*_orders_sold` : une orthographe (`*`), plus `%` d'un côté.
- « Comptes sans email » : UNE lecture `email_*` au lieu de sept à la suite.
- `panel_num_reserves` relue quand l'ENSEMBLE des annonces change (comme la table
  « qui remplace qui »), plus à chaque référence neuve de la liste.
- L'agent eBay en fond relit la fraîcheur de son résumé APRÈS le nuage.
- `lbc_listings` projetée (`items`, `lectures`) au lieu de `select=data` (§4.4) ;
  `api/email-inbound.js` la projetait déjà.
Contrôle : `audit-lectures-partagees.cjs` §11-12 (+5 mutations, rouge sur l'ancien
`lecturesPartagees.js`).

**Avant → après** (lectures de la base, 390 / 1512 px ; plafonds inchangés) :
Ma journée 73/71 → 63/61 (plafond 62) · Ventes 87/90 → 76/74 (82) · Colis 88/86 →
78/76 (82) · Annonces 75/72 → 68/65 (66) · Achats 89/85 → 75/73 (78) · Messages
77/75 → 69/67 (68) · Statistiques 71/70 → 65/63 (60) ; identiques refaites 3-8 → 0-1.
Restent rouges : Ma journée 390, Annonces 390, Messages 390, Statistiques (et ses
3 balayages), « brouillons eBay lus sur Ma journée » — tous par l'agent en fond
ci-dessous.

**Reste au-dessus, à trancher par Julien** : l'agent eBay en FOND
(`AgentEbayFond`, une fois toutes les 20 h, sur tout écran sauf l'agent ; son résumé
sert la cloche et la notification du matin) lit ~8 lignes que personne d'autre ne lit
à l'ouverture : `ebay_brouillons`, `ebay_programmees` (complet), la famille des
transactions une 2ᵉ fois (preuve de vente, 2 pages — le 3ᵉ balayage de Statistiques
avec le pays des acheteurs), `harvest_*_label_*`, `harvest_*_orders_sold` (216 Ko),
`vinted_item_details` (103 Ko), `coffre_*` (668 Ko). Sans lui (résumé de moins de
20 h, le cas courant), Ma journée, Annonces, Messages et Statistiques passent sous
leurs plafonds. Ses lectures sont utiles (anti double vente de la proposition) : on
ne les a pas retirées. `relais_ext` ×2 : le battement du relais (voulu).
## 31 octobre 2026 — Navigation par tâche (« A · par tâche, en améliorant encore »)

**Décision de Julien** (maquettes A validées : téléphone, ordinateur, Ventes · Vinted), puis « pour l'espace, il
faut totalement réorganiser les onglets différemment… tout peut être amélioré ». La barre ne range plus les
écrans par SITE (Accueil · Vinted · Leboncoin · eBay · Gestion) mais par CE QU'IL FAIT.

**La carte** (règle : `src/navigationTache.js` ; listes : `BOTTOM_TABS`, `NAV_TACHES`, `GROUPES_PLUS` dans `App.jsx`)
- Téléphone, barre du bas : **Journée · Annonces · Ventes · Colis · Plus** (icône cobalt + libellé encre à l'actif, 52 px).
- Ordinateur, colonne : **Ma journée · Annonces · Ventes · Messages · Colis**, puis les groupes, **Paramètres** en bas.
- « Plus » (feuille « Ton espace ») et colonne, groupés par tâche, rien en double avec la barre, aucun groupe vide,
  aucune entrée d'un site sans compte (pas su ⇒ montrée) :
  - **Vendre** : Messages (téléphone), Republier (ouvre Annonces · Vinted sur l'atelier), Favoris & offres (Messages · Vinted, zone favoris) ;
  - **Expédier** : Retraits (Achats sur « À retirer ») ;
  - **Gérer** : Stock, Achats (Achats sur « Tous ») ;
  - **Argent** : Statistiques, Comptabilité ;
  - **Plateformes** : eBay (à traiter, offres, promotion, achats, compte), Leboncoin (achats, colis), Vestiaire (sa page) ;
  - **Moi** : Communauté, Paramètres (en bas de la colonne sur ordinateur).
- **Annonces, Ventes, Messages** portent une rangée de filtres de site (pastilles `vrm-filtres`) : Toutes (Ventes
  seulement) · Vinted · Leboncoin · eBay · Vestiaire, seulement les sites où il a un compte, le dernier filtre retenu
  par écran (`vrm_filtre_site`, localStorage, commodité de l'appareil). Filtre « Vinted » = l'ancien écran Vinted
  (les MÊMES fonctions `rendreVinted/rendreLeboncoin/rendreEbay` rendent l'espace du site et la tâche filtrée :
  comptes, flou, états, période, bordereaux, tiroir). Sous la tâche filtrée, une porte « Aussi sur eBay : à traiter… ».
- **Liens profonds** : `ONGLETS_DEPLACES` + `redirigerOnglet` — `plat_vinted`/`cat_ventes` → Ventes · Vinted ;
  `cat_annonces`/`vinted_annonces` → Annonces · Vinted ; `plat_leboncoin` → Ventes · Leboncoin ; `leboncoin` →
  Annonces · Leboncoin ; `plat_ebay`/`ebay_ventes` → Ventes · eBay ; `ebay_annonces` → Annonces · eBay ;
  `cat_msg` → Messages · Vinted ; `ebay_messages` → Messages · eBay ; `ebay_agent` → espace eBay, À traiter ;
  `plat_vestiaire` → la page Vestiaire ; `?tab=ventes&site=leboncoin` accepté. La redirection est calculée HORS de la
  fonction de mise à jour (mode strict de React : rejouée deux fois).
- **Badges** : Colis = le nombre PUBLIÉ `vrm_colis_aposter` (< 12 h, sinon rien : pas su ≠ 0), ambre ; Messages =
  un POINT (trois règles de comptage des non-lus coexistent, un chiffre pourrait contredire l'écran) — et sur « Plus ».

**« Toutes » (Ventes) — mesuré avant de coder.** Sources déjà lues par la coque, avec leurs trois états :
Vinted `ventesCoque` (+ `ventesKO`, comptes écartés par `compteEcarte`), Leboncoin `lbcVentes`/`lbcCoqueLu`
(`isSeller===true`, annulées exclues), eBay `ebayCmdTous` (+ `illisibles`), Vestiaire `vc_ventes` (lu par la vue).
Chaque ligne = UNE vente sous SON identité (transaction Vinted, `txId` Leboncoin, `orderId` eBay, clé Vestiaire) :
rien n'est fusionné, deux paires au même titre sur deux sites = deux lignes. N° seulement par identité (SKU eBay,
lien/référence Leboncoin, référence Vestiaire) ; Vinted sans N° (il faudrait la transaction : un blanc plutôt qu'un
faux). Montants Vestiaire non écrits (prix ou versement : pas su). Un site illisible est nommé en tête. La ligne ouvre
SON site (eBay : sa commande, `DEMANDE_EBAY_CIBLE`).
**Pas de « Toutes » pour Annonces ni Messages** : chaque site a sa règle « en ligne » (Vinted <enligne-regle>,
Leboncoin listes complètes et disparues, eBay statut, Vestiaire lecture complète) — une liste mélangée devrait les
recopier hors de leur écran (§11) ou dire « en ligne » ce que l'écran du site dit « à confirmer ». Messages : pas de
boîte unique fiable (Vinted, Leboncoin, eBay par compte, Vestiaire n'ont ni la même forme ni le même « non lu »).

**Rien ne disparaît** : écrans montés `tab==='…'&&` 14 → 17 (+ `ventes`, `annonces`, `messages`), ceux de la table (`cat_achats`, `cat_bord`, `cat_expedition`…) inchangés ; `audit-bancs`
vert (verif_visuel/verif_dark rendent les 3 nouveaux). Les espaces de site restent montés (`plat_*`), leurs sections
propres derrière « Plateformes ». Décisions tenues : ni « Autres outils » ni « Dans Vinted », Organisation hors du
menu (Réglages), pas de « N° + Entrée ».

**Preuve** : `scripts/bancs/navigation-tache.cjs` (390 et 1512 px, données inventées). Bancs adaptés sans affaiblir la
règle : `menu-range` (« Plus », `?tab=plat_ebay` → Ventes · eBay, « eBay » écrit une fois), `coque-mobile` (onglets
attendus), `glisser-onglet` (voisins de la nouvelle barre, jamais Vestiaire), `retour-historique` (« retour » rend le
filtre de site d'avant).

## 31 octobre 2026 — Statistiques mises en page comme la maquette choisie (images/4.png)

**Demande de Julien** : il a choisi la maquette « Statistiques » (4 tuiles, « Vendu par
semaine » / « Ce qui part vite » / « Par compte », « Par taille » / « Boost rentable ? »,
sélecteur Semaine · Mois · Année à droite du titre) : « applique ça », puis « fais exactement
cette mise en page ». La barre de recherche et les filtres de site du haut de la maquette
sont l'en-tête commun (autre chantier) : pas touchés ici.

**Ce qui change** : un bloc `StatsVitrine` (App.jsx, avant `StatsDetaillees`, styles dans
`src/stats-vitrine.css`) monte juste sous le titre ; le reste de l'écran suit sous « Tout le
détail », inchangé. Le sélecteur de période passe par le slot `right` de `ScreenHead`
(`Segmente`, `data-sv-choix`). UNE règle de période pour tout le bloc
(`bornesPeriode`, src/statsVentes.js) : semaine du lundi, mois du 1er, année du 1er janvier,
minuit local ; la comparaison se fait avec la période d'avant **au même point** (même
nombre de jours écoulés, même heure — `prevCoupe`), le sous-titre le dit (« Octobre ·
comparé à septembre · au même jour »).

**D'où vient chaque chiffre (aucune règle neuve sur l'argent, §11)** :
- **Vendu** : `liveStats.venduLignes` (`ventesFaites`), montant, nombre, écart %. Un compte
  illisible ⇒ « au moins », écart retiré, le compte manquant nommé ; rien lu ⇒ « — ».
- **Bénéfice** : `vrm_benefice_jours` (`beneficeDesJours`) — brut des seules ventes au prix
  d'achat connu, « au moins X € » et « N ventes sur M avec prix d'achat » dès qu'il en manque
  un ; aucun prix ⇒ « — ».
- **Délai médian** : relevé `vrm_stats_ventes` + date de mise en ligne de l'annonce reliée par
  SA transaction (Vinted seulement), couverture « sur N ventes sur M ». Affiché à la
  demi-journée (médiane de 3 et 10 = « 6,5 jours », jamais « 7 »).
- **En ligne** : `texteEnLigne` (la coque) + « dont N qui dorment (30 j et plus) »
  (`vrm_stats_stock`). Le `data-dash-stat="online"` a quitté le résumé replié « Stock et
  volume de ventes » pour la tuile : le nombre n'est écrit qu'une fois sur l'écran (§7).
- **Barres** : semaine ⇒ ses 7 jours ; mois ⇒ les 8 dernières semaines (`s` + n° ISO, comme la
  maquette) ; année ⇒ ses 12 mois. Grises ; la barre en cours seule en cobalt ; un jour à
  venir n'a pas de barre (`barresPeriode`).
- **Ce qui part vite** : `delaisPar` par modèle sur la période, du plus court au plus long
  (`plusRapides`), barre pleine = rapide.
- **Par compte** : les MÊMES lignes que la tuile Vendu (`ventesPar`) ⇒ la somme des comptes =
  la tuile. `ventesFaites` porte maintenant `compte` (Vinted : login ; Leboncoin :
  `account` ; eBay : pseudo) — le miroir serveur `api/_lib/ventes-regle.js` est refabriqué
  par `audit-bilan-semaine.cjs --recopie` (jamais à la main). Site écrit pour Leboncoin et
  eBay ; délai médian par compte Vinted.
- **Par taille** : relevé de la période, 6 tailles les plus vendues rangées par pointure, la
  plus vendue en cobalt ; « N ventes · délai médian ».
- **Boost rentable ?** : `boostRentable` sur les ventes de la période ; nouveau champ
  `coutBoost` (somme des boosts SAISIS des paires vendues, couverture `avecMontant` sur
  `boostees`). « Vendues en X j vs Y j » seulement si `assez` (5 + 5, même tranche) ; sinon
  « — » et la phrase qui dit pourquoi. Aucune vente boostée connue ⇒ la carte dit pourquoi
  (Vinted ne dit « boostée » que pendant le boost ; saisir le boost payé).

Téléphone : même contenu empilé (tuiles 2 × 2) ; `styles-captures.css` range les cartes de
Statistiques par `order` sur téléphone — le bloc reçoit `order:0` pour rester sous le titre.
Grille 12 colonnes ≥ 1200 px (`styles-gestion.css`) : le bloc prend la rangée 2, le reste
descend d'une rangée.

**Preuves** : `scripts/audit-stats-ventes.cjs --prouve` (périodes, barres, semaines ISO,
comptes, « part vite » calculés à la main ; 14/14 mutations dont `periode_entiere`,
`semaine_dimanche`, `barre_en_cours_decalee`, `rapides_du_plus_lent`) ;
`audit-boost-rentable.cjs --prouve` (coût 18 €, 8/8 mutations) ; nouveau banc
`scripts/bancs/stats-vitrine.cjs` (horloge FIXÉE au jeudi 29 oct. 2026 15 h, chiffres de
chaque tuile et carte calculés à la main pour Mois, Semaine et Année, cas partiel, cas « pas
su » ; 112 verts à 1512 et 390 tactile ; 22 rouges sur `origin/main` ; mutation « période
d'avant entière » ⇒ 4 rouges). `stats-detail` 44, `stats-premium` 42, `stats-compta` 58,
`boost-rentable` 32, `chiffres-croises` 48, `journee-widgets` 167 (un rouge de placement à
4 px au 1ᵉʳ passage, vert au second : instable), `enligne`, `comptes` verts. Captures
1512/390, clair et sombre, regardées à côté de la maquette.

---

## 31 octobre — La recherche EN PLACE (plus d'écran blanc) et l'ergonomie autour

**Demande de Julien** : « Quand on appuie sur la barre de recherche, ça fait un grand écran
blanc ; je veux que ça reste sur la page et que ça permette juste d'écrire. »

**Avant** : la barre du haut (ordinateur) et la loupe (téléphone) ouvraient
`.vrm-global-search`, une couche `position:fixed; inset:0` au fond plein — un écran blanc
avec son propre champ. **Maintenant** :

- **Ordinateur** : la barre du haut porte un VRAI champ (`[data-recherche-champ]`, rôle
  combobox). Toucher la barre, ou « / » depuis n'importe où, met le focus dedans ; les
  résultats tombent dans un panneau déroulant sous le champ (`.vrm-recherche-panneau`,
  max 70 % de la hauteur, il défile seul, `overscroll-behavior: contain`). La page derrière
  reste visible et ne bouge pas. La barre du haut est désormais **collante** (`sticky`) :
  la recherche reste joignable quand on a descendu la page, et son panneau tombe toujours
  dans la fenêtre (avant, « / » en bas de page ouvrait un panneau hors de vue).
- **Téléphone** : la loupe ouvre le champ DANS l'en-tête (il recouvre le logo et le titre,
  avec « Fermer » à droite, 44 px) ; le focus est posé dans le même geste (`flushSync`)
  pour que le clavier d'iOS monte ; les résultats sont une liste sous l'en-tête (fixe,
  70 dvh au plus), pas une feuille plein écran. Champ à 16 px (pas de zoom d'iOS).
- **Fermer** : Échap, un toucher hors du champ et du panneau, « Fermer », ou « retour »
  (le panneau garde `FermeAuRetour` : le geste retour le ferme sans changer d'écran).
- Les **règles de recherche ne changent pas** : le N° par identité (`lireNumeroCherche`,
  `cleNum`, bloc « Tout sur le N° » de `src/rechercheNumero.js`), les modèles/marques par
  texte — c'est une recherche, rien n'y RELIE quoi que ce soit (§5).
- `WebkitOverflowScrolling:'touch'` qui traînait sur la liste de l'ancienne couche est parti
  avec elle (§7).

**Ergonomie corrigée sur le chemin** (changements localisés) :
1. Une **vente** trouvée par la recherche OUVRE cette vente (son tiroir), au lieu de laisser
   Ventes en haut de liste ; un **achat** trouvé mène à SA ligne dans Achats (vue complète).
2. Dans « Tout sur le N° », la vente Vinted ouvre SA vente, le bordereau mène à SA carte
   dans Colis (sauf un colis déjà posté).
3. « / » met le focus dans le champ sans faire défiler la page ; un deuxième « / » dans le
   champ s'écrit normalement.
4. Le double cadre de focus (champ + barre) est remplacé par un seul, sur la barre.

**Preuves** : `scripts/bancs/recherche-en-place.cjs` (390 tactile et 1512 : focus dans un
champ sans changer d'écran, aucune couche fixe ne couvre ≥ 85 % de la fenêtre, panneau
< 80 % de la hauteur, défilement de la page inchangé, résultats à la frappe, « Tout sur le
N° » dans le panneau, Échap, toucher dehors, lignes ≥ 44 px, aucun débordement) — 30 verts ;
**11 rouges sur `origin/main`**, **7 rouges sous mutation** (`BANC_MUTATION=plein` : le
panneau redevient un écran plein). `recherche-numero.cjs` (50 verts) et
`retour-historique.cjs` (18 verts) suivent le nouveau champ ; `colis-colonnes.cjs`,
`compte-supprime.cjs`, `scripts/tests/iphone.cjs` lisent le champ par `[data-recherche-champ]`.
Captures 390/1512 regardées : le contenu reste derrière le panneau.

Fichiers : `src/App.jsx` (coque : `champRechercheOrdi`, `champRechercheMobile`,
`panneauRecherche`, `BarreHaut({ champ })`), `src/styles-recherche.css` (nouveau).
## 31 octobre 2026 (soir) — Achats à côté de « Colis à retirer », deux écrans distincts, « Plateformes » réparti

**Ses trois demandes, mot pour mot** : « je veux qu'il y ait Achats à côté de À retirer » ; « et que dans les deux
onglets il n'y ait pas la même chose » ; « il faut que tu réfléchisses comment enlever Plateforme en bas des onglets
glissants, ils doivent être répartis avec les onglets du haut si possible ». Puis, sur ses maquettes ordinateur
(« fais exactement cette mise en page ») et une capture (« plus de mini-notifications jaunes comme le 10 »).

**1. « Expédier » = Colis à retirer + Achats, l'un sous l'autre** (colonne ET « Plus »). « Gérer » ne garde que Stock.

**2. Deux écrans** (mêmes lectures, aucune copie — `Comptabilite only="achats"` avec `vueAchats`) :
- **Colis à retirer** (`?tab=retraits`, `data-ecran-achats="retraits"`) : l'étape « À retirer » seule — codes de
  retrait, dates limites, points relais et carte (`CarteRelaisColis`/`regrouperRelais`), colis attendus, « à
  confirmer » (« Tout est OK » avant la date limite), « à vérifier », suivi Vinted, suivis manuels, réception des
  emails, colis repartis ; une phrase « Aucun colis à aller chercher » quand TOUT est lu (pas su ≠ rien). Ni onglets
  d'étapes, ni période, ni recherche, ni chiffres, ni liste, ni reçus, ni achats hors plateforme.
- **Achats** (`?tab=achats`) : une TÂCHE avec la rangée de filtres de site (Vinted · Leboncoin · eBay · Vestiaire, pas
  de « Toutes » : chaque site lit ses achats à sa façon). Vinted = En route · Reçus · Tous (Tous par défaut), période,
  recherche, chiffres, liste (prix, reçus, liaison au stock), litiges « à renvoyer » (en tête, Tous compris), achats
  hors plateforme, reçus d'achat par email, sélecteur de compte ; Leboncoin = `AchatsLeboncoin` ; eBay =
  `EbayAchatsOnglet` ; Vestiaire = `AchatsVestiaire`. Ni le résumé CA/argent (des montants de ventes), ni « À retirer ».
- `cat_achats` (notifications de code de retrait, colis livré, rappel du soir — toutes parlent d'un colis à aller
  chercher) ⇒ « Colis à retirer ». Ce qui parle d'un ACHAT vise `achats` : le litige de Ma journée, le reçu d'achat
  (journal des emails, retour de la page du reçu), la recherche. Les liens des `api/*.js` (`/?tab=cat_achats`) ne
  sont pas touchés : ils mènent à « Colis à retirer », ce dont ils parlent (un nouvel achat, `email-inbound` l.2206,
  y mène aussi — à trancher).

**3. « Plateformes » réparti dans les tâches** (src/navigationTache.js : `SOUS_SECTIONS`, `sectionDeTache`,
`redirigerOnglet`). La valeur d'écran s'écrit « site » ou « site.section » (« ebay.agent ») : un seul état, que
le retour rejoue. Aucun espace de site n'est plus monté (`plat_vinted/leboncoin/ebay/vestiaire` ⇒ redirections).

| section d'hier | nouveau chemin |
|---|---|
| eBay · Ventes | Ventes · eBay · **Commandes** |
| eBay · À traiter (agent, retours, évaluations) | Ventes · eBay · **À traiter** |
| eBay · Offres | Ventes · eBay · **Offres** (une offre acceptée VEND la paire : c'est la vente qui se négocie) |
| eBay · Annonces | Annonces · eBay · **Annonces** |
| eBay · Promotion | Annonces · eBay · **Promotion** |
| eBay · Messages | Messages · eBay |
| eBay · Achats | Achats · eBay |
| eBay · Compte | Paramètres → Réglages → Comptes Vinted → **Comptes eBay** (panneau, skin eBay) ; « Comptes eBay » de « État des connexions » l'ouvre |
| Leboncoin · Ventes / Annonces / Messages | Ventes / Annonces / Messages · Leboncoin |
| Leboncoin · Achats | Achats · Leboncoin |
| Leboncoin · Colis | Colis → pastille **Leboncoin** de la rangée de sites (barre du haut) : `LeboncoinColis` (bordereau, QR) ; les autres pastilles ramènent aux 4 colonnes filtrées |
| Vestiaire · Ventes / Messages | Ventes / Messages · Vestiaire |
| Vestiaire · Publier | Annonces · Vestiaire |
| Vestiaire · Achats | Achats · Vestiaire |
| Vestiaire · clé Photoroom, dernier passage de l'extension | Annonces · Vestiaire, sous Publier (⚠️ PAS dans Paramètres : sa décision du 17 oct., `detourage-reglage.cjs`) |
| Vinted · Achats | Achats · Vinted |

Liens profonds : `plat_ebay&section=agent|offres|promo|achats|compte`, `plat_leboncoin&section=colis|achats`,
`plat_vestiaire` (⇒ Annonces · Vestiaire), `ebay_agent` (⇒ Ventes · eBay · À traiter), `plat_*` sans section (⇒ Ventes
du site), `cat_achats` (⇒ Colis à retirer). Composants retirés parce que plus rendus nulle part (§4.11) : `Plateforme`
(la page Vestiaire, ses morceaux sont dans les tâches) et `EntetePlateforme`.

**Téléphone** : la feuille « Plus » n'a PLUS de groupe Plateformes (Vendre · Expédier · Gérer · Argent · Moi).
**Ordinateur** (sa maquette) : la colonne garde « Plateformes » (eBay ⇒ Ventes · eBay · À traiter, Leboncoin ⇒
Annonces · Leboncoin, Vestiaire ⇒ Annonces · Vestiaire) — les deux chemins coexistent. « VRM » écrit en haut,
Paramètres en dernier dans « Moi », 236 px, entrées de 38 px : tout tient sans défiler à 900 px (au-dessous, la zone
défile avec son fondu, rien ne se recouvre — le « Paramètres » collé en bas qui recouvrait « Comptabilité » n'existe
plus).

**Compteurs** (pastille ambre contour + chiffre, « comme le 10 », colonne, barre du bas, « Plus ») — seulement un
nombre PUBLIÉ par son propriétaire (§11, les mêmes que Ma journée), jamais un 0 : Ventes et Colis = `vrm_colis_aposter` ;
Colis à retirer = `vrm_colis_retirer` ; Annonces = lignes de la cloche qui visent une annonce (sans N°, N° porté deux
fois, à retirer de Vinted car vendue ailleurs, marquées `annonces`) ; eBay = résumé de l'agent ; Leboncoin = « à retirer
de Leboncoin » (`lbcRetirer`) ; Messages = un POINT (trois règles de non-lus coexistent). Favoris & offres, Republier,
Vestiaire : aucune source ne publie ce nombre hors de leur écran ⇒ pas de pastille (à construire si voulu).

**Écrans montés** (`{tab==='…'`) : 21 → 18 identifiants directs (− `plat_vinted`, `plat_leboncoin`, `plat_ebay`,
`plat_vestiaire` ; + `achats`) ; table `Comptabilite` : `cat_achats` → `retraits` (5 entrées des deux côtés) ; Colis
gagne la variante Leboncoin. Rien ne disparaît : chaque section ci-dessus a son chemin.

**Après fusion avec la branche Colis 4 colonnes / barre du haut** : les filtres de site passent dans la barre du
haut (ordinateur), les sous-onglets du site restent sous le titre de la tâche ; Colis · Leboncoin passe par la
pastille de la rangée de sites (plus de sous-rangée à part) ; un colis Vestiaire ouvre Ventes · Vestiaire
(`vestiaire_ventes`) ; « Leboncoin » (colonne) pose la cible « à retirer de Leboncoin » comme la cloche ; la
pastille N° des fiches Annonces fait 44 px de haut au téléphone (§7, `plateformes-premium` vert) ; la porte
« Compléter les prix d'achat » revient dans Paramètres → Stock et rangement (retirée par la refonte du 31 oct. ;
même destination, `compta-stock-ui`).

**Preuve** : `scripts/bancs/navigation-tache.cjs` (J : pas de Plateformes dans « Plus », Plateformes dans la colonne,
Expédier = retraits|achats, compteurs publiés, 900 px ; K : écrans distincts ; L : chaque section joignable depuis sa
tâche ; F : anciens liens). Rouge sur le code d'avant, vert après, rouge sous mutation (voir le rapport de la session).

**Décision suivante (31 oct., soir, Julien : « l'onglet Colis à retirer sert à rien si dans Colis on a les codes
de retrait ; en plus il y a les colis à retirer dans Achats, règle ce souci »)** — remplace « deux écrans
distincts » : plus d'entrée « Colis à retirer » ni de groupe « Expédier » ; **Achats** passe dans « Gérer »
(Stock, Achats). Les colis à retirer vivent dans **Colis** : la colonne « À retirer » (branche Colis 4 colonnes)
et, dessous, leur **détail** (`data-colis-retraits`) — l'ancienne vue « À retirer », mêmes composants et mêmes
lectures : codes et QR, dates limites, points relais et carte, « J'ai retiré », « Tout est OK » à confirmer,
à vérifier, suivi Vinted, n° de suivi à la main, réception des e-mails, colis repartis. Il se monte à la demande
(bouton « Codes, QR et points relais des colis à retirer », une carte « À retirer », un ancien lien
`cat_achats`/`retraits`, une notification, une ligne de Ma journée) et défile jusqu'à lui (`AncreDefilement`) :
la relecture des achats n'est payée que quand il sert. **Achats** ne montre plus aucun bloc « à retirer » : au
plus la ligne « N colis à retirer → Colis » (`data-achats-vers-colis`, `pickupUnion.total`, seulement e-mails
lus). Banc `navigation-tache.cjs` (K) mis à jour : 163 verts ; mutations (entrée remise, étape « À retirer »
remise dans Achats, `cat_achats` qui ne mène plus au détail) ⇒ rouges.

## 1er novembre 2026 — La fiche complète d'une paire (maquette « numero-B-fiche-paire » validée)

**Demande** : depuis « Tout sur le N° » (et donc la vente « Fiche N° », le journal des e-mails),
le mode emballage, une fiche qui raconte le PARCOURS de la paire par identité seulement : Achat →
Stock → Annonce(s) → Vente → Colis → Argent ; « pas su » dit « — » + la raison ; une étape absente
est grisée, jamais inventée.

**Ce qui est fait** :
- `rechercheParNumero(q, numData, comptes)` (App.jsx) : la lecture de `ToutSurLeNumero` sortie en
  fonction ; le bloc de la recherche ET la fiche la lisent (une règle, §11).
- `src/fichePaire.js` (pur) : `parcoursPaire(rn, …)` à partir du résultat de `toutSurLeNumero`
  (N° par `cleNum`, vente Vinted par transaction → `item_id`, eBay par SKU, Leboncoin par lien/réf.).
  La fiche de la paire = celle de l'annonce vendue (par la transaction), sinon une fiche portant
  ce N°. `fusionEntreeVente` = la fusion d'`effEntry` (fiche ← correction posée sur la vente ←
  prix par N°) : **`effEntry` l'appelle désormais**, plus de seconde copie. Bénéfice =
  `beneficePaire` (l'écran Ventes) ; frais pas confirmés ⇒ « frais pas tous confirmés » sous le
  montant (un bénéfice d'une paire aux frais inconnus est un PLAFOND, pas un plancher : on n'écrit
  pas « au moins »). eBay : `montantRecuEbay` ; autre devise ⇒ écartée et dite. Versement :
  transaction finalisée (450, `status_updated_at`), lu dans la MÊME réponse que le pont
  transaction → annonce (aucune requête de plus). Ventes illisibles ⇒ vente, colis, argent « pas
  su » (jamais « pas encore vendue »).
- La coque lit `numData` quand la recherche OU la fiche est ouverte (`besoinNumData`) ; elle y
  ajoute les vues/favoris des annonces lues (`stats`, un nombre seulement s'il est écrit), les
  dates de versement et le compte de chaque vente (`_uid`).
- `src/FichePaire.jsx` + `src/styles-fiche-paire.css` : portail plein écran, « ‹ Tout sur le N° »
  (retour au bloc de recherche), grand N° mono, trois tuiles Achat / Vente / Bénéfice (« — » quand
  pas su), frise (pastille pleine à l'encre = lue ; au trait, gris = pas su ou pas arrivée), et
  « Bordereau » / « Emballer » quand la vente est à poster. Rouge seulement pour deux paires sous
  ce N°. Ouverture : événement `vrm:fiche-paire` (bouton « Toute l'histoire du N° » de
  `ToutSurLeNumero`, lien du mode emballage).

**Preuves** : banc `scripts/bancs/fiche-paire.cjs` (390 + 1512, 48 contrôles) : N°117 complet
(achat 52 € relié, Meuble B, vendue 95 € par SA transaction, colis livré, versé, +43 € « frais pas
tous confirmés ») ; N°118 partiel (en ligne, 14 fav., 150 vues ; le reste grisé, « — ») ; 50 paires
au même titre : N°227 = 36 € + tx 9226, N°228 = 37 € sans vente, N°211 = tx 9210 ; ventes en panne
⇒ « pas su » ; recherche → fiche → retour. Sur `origin/main` : 9 rouges. Mutations rouges : fiche
choisie par titre (C), ventes inconnues prises pour « pas vendue » (D).
Non fait (pour ne pas croiser les chantiers parallèles du tiroir de vente et des cartes
d'annonce) : un bouton « parcours » direct sur la carte d'annonce et la carte de colis — on y
arrive par « Fiche N° » → « Toute l'histoire du N° ». Le reçu d'achat n'est pas relu ici (il vit
dans Achats) : l'étape dit seulement « achat relié par son n° de transaction ».

**Geste de Julien** : aucun. Taper un N° dans la recherche → « Toute l'histoire du N° ».
## 1er novembre 2026 — Ma journée « Tournée » ; Ventes : bénéfice sur la ligne et « Déposé » au glissé

Maquettes validées : `journee-A-tournee`, `journee-mode-tournee`, `ventes-B-journal`, `ventes-ordi`.

**La tournée (Ma journée, en tête, après les alertes qui coûtent de l'argent)** — `src/tournee.js` (règle pure),
`src/Tournee.jsx` (carte + plein écran), `src/styles-tournee.css`. Quatre étapes, AUCUNE règle de comptage neuve :
- ① **Imprimer** : les lignes de « Imprimer les N prêts » de Colis (`lignesLot`). Ma journée ne lit pas les
  bordereaux captés par l'extension (choix du 8 sept., coût) : comme la case « À envoyer », le nombre publié par
  Colis (`vrm_colis_prets`) s'il parle du même lot, sinon « au moins ». Toucher l'étape ouvre l'impression
  EXISTANTE (drapeau `_pendingBordPrint`, le même que `?print=bord`). Cochée quand tous les prêts sont imprimés
  par VRM (`vinted_bords_printed`) — jamais tant que le nombre est « au moins ».
- ② **Emballer** et ③ **Déposer** : `toShip` + ventes eBay à poster — le nombre de la case « À envoyer » =
  `vrm_colis_aposter`. Les N° des paires dans l'ordre de leur date limite (⛔ jamais par emplacement, refusé le
  11 oct.). Déposer regroupe par transporteur (lu sur la FORME du n° de suivi du bordereau,
  `transporteurDeForme`) ; le point de dépôt n'est relié à un colis par aucune identité : jamais deviné. Les
  deux se cochent quand plus rien n'est à poster ET qu'un colis a été marqué déposé aujourd'hui
  (`vinted_ship_done`) : rien ne garde la trace de l'emballage seul, c'est dit dans le code. ② ouvre le mode
  emballage s'il existe (il répond à l'événement `vrm:ouvrir-emballage` en posant `detail.pris = true` — contrat
  pour le chantier « mode emballage ») ; sinon Colis, colonne « Prêts ».
- ④ **Retirer** : les points de la colonne « À retirer » (`pointsARetirer`), nombre = `pickupUnion.total` =
  `vrm_colis_retirer`. Cochée quand plus rien à retirer ET un colis noté retiré aujourd'hui
  (`vrm_colis_collected_at`, `vinted_pickup_done`). Ouvre Colis → « À retirer ».
- « Pas su » ⇒ « — », jamais 0 ni coché. Rien à faire du tout ⇒ pas de carte.
- **Plein écran** (« Voir la tournée ») : `CarteRelaisColis` (compacte, nouvelles options `sansListe` et
  `etiquette`) avec les seuls points relais, épingle = numéro de l'arrêt ; la liste des arrêts (dépôts par
  transporteur + points relais) rangée par **date limite la plus proche, dit « pas un itinéraire »** ; aucune
  distance ni durée (les « 4,2 km · 22 min » de la maquette ne sont pas mesurables : retirés). « Ouvrir dans
  Plans » sur un point relais à adresse.

**Ventes (liste Vinted)** — `src/beneficeLigne.js`, `src/GlisserDepose.jsx`, `src/styles-ventes-ligne.css`.
- **Bénéfice sur la ligne** (`LigneVenteCompacte`, prop `benef`) : la règle du tiroir (`beneficePaire` = prix −
  achat − frais connus, celle de `vrm_benefice_jours`). Prix d'achat manquant ⇒ « — » (le geste « Prix d'achat »
  reste sur la ligne). Frais pas confirmés ⇒ **« au plus »** : ce qui manque ne peut que BAISSER le bénéfice
  (la demande disait « au moins » : ce serait faux dans ce sens — à trancher par Julien si besoin). Téléphone :
  le bénéfice sous le prix ; ordinateur : colonnes Prix · Achat · Bénéfice avec leur en-tête.
- **« Déposé »** sur une vente À EXPÉDIER seulement : glisser vers la gauche (doigt) OU le bouton « Déposé » de
  la ligne (jamais un geste caché seul). Rien n'est écrit pendant 5 s, barre « Annuler » (⇒ rien écrit). Puis LE
  geste « ✓ Colis fait » de Colis, factorisé en `marquerPoste(o, b)` (`vinted_ship_done` + `vinted_bords_shipped`),
  appelé désormais par Colis aussi. Écran quitté pendant le délai : la même écriture, faite hors état React.

**Mise en page et §7** : les étapes Emballer / Déposer / Retirer ne réécrivent PAS leur total (c'est le
nombre des cases « À envoyer » / « À retirer », déjà à l'écran) — seulement les détails (N°, par transporteur,
par point). Sur ordinateur (≥ 1024 px) la carte est UNE rangée de quatre étapes (une ligne de texte chacune,
le détail au survol) : sinon Ma journée ne tenait plus sans défiler (banc `journee-widgets`, 966 px > 950).

**Preuves** : bancs `scripts/bancs/tournee.cjs` et `scripts/bancs/ventes-benefice-glisser.cjs` (nombres calculés
à la main dans leur en-tête), rouges sur `origin/main`, rouges sous mutation (voir le rapport de session).

## 1er novembre 2026 — Quatre défauts : barre du haut, fiche d'annonce au téléphone, Colis sans nombres redits, tiroir de vente

**1. La barre du haut recouvrait un filtre (banc `revendeurs`, 1512 px).** Mesuré : ce n'était pas la
colonne de gauche mais le bouton « eBay » des filtres de site, au bout de la barre du haut, passé SOUS
l'île d'actions (x 1364-1405 contre une île à 1376-1496 ; trois écrans : Vinted, Leboncoin, eBay). Cause :
`--vrm-ile` était mesurée en pixels ZOOMÉS (`getBoundingClientRect`, réglage « Taille » à 0,65 sur
`<html>`) puis appliquée en `padding-right` avant le zoom (réserve à 65 %), et les 24 px entre l'île et le
bord n'étaient pas comptés. Désormais la réserve = du bord droit du contenu au bord gauche de l'île, divisée
par le zoom de `.vrm-main` (`currentCSSZoom`), remesurée au zoom (observateur sur l'attribut `style` de
`<html>`) et au redimensionnement. Collée, la barre gardait sa marge du haut : le contenu défilait dans
cette bande (marge de 8 px et rembourrage du haut de `.vrm-main`, que Chrome laisse au-dessus d'un élément collé) — la marge devient un rembourrage, la bande se couvre du fond (ombre pleine) ; une ancre visée s'arrête sous la barre
(`scroll-padding-top`). Banc : rouge sur `origin/main` (3 recouvrements), vert après. Le banc était aussi
en retard sur la navigation du 31 oct. (porte « Aussi sur eBay » disparue, Colis Leboncoin en pastille,
bulles avec l'heure dedans, trois volets de Messages) : ses chemins suivent l'app, aucune règle retirée ;
« Tab inverse » juge maintenant le DERNIER contrôle ACTIF du fil (le micro de dictée est arrivé après le
champ), jamais l'envoi désactivé. 213 contrôles.

**2. La fiche d'annonce au téléphone (maquette Vitrine).** Fermée : photo + N° sur la photo, nom + taille,
prix, une ligne discrète (état en clair · vues · favoris · âge), et le prix d'achat seulement s'il MANQUE
(ambre, §7). « Plus d'actions » (44 px au doigt, `data-fiche-plus-bouton`, `aria-expanded`) déplie l'état
en jauge, mini, refuse, boost, marge, l'achat relié, le stock, la file Leboncoin, Relier, Passeport,
Marquer vendue — les MÊMES éléments (repliés par CSS, `data-fiche-ouverte`), mêmes écritures, mêmes
`data-*`. L'ordinateur ne change pas (bouton caché). Bancs : `vinted-ui` juge la fiche fermée (4 contrôles,
rouges sur main) puis dépliée ; `annonces-carte` déplie au téléphone avant de lire. Restent rouges, déjà
rouges sur main : `vinted-ui` « achat à côté de l'état » à 390 (Vitrine empile la paire) et « Achats : le
même calendrier » ; `annonces-carte` « recherche et retour au stock » (la barre du bas se cache clavier
ouvert).

**3. Colis : plus de nombres redits sous les colonnes.** « 4 colis à envoyer · 3 bordereaux prêts · 1 en
attente », les intertitres « Prêts à imprimer · 3 », « Partis … · 3 » et « Où sont ces 4 articles »
redisaient les colonnes. Le récapitulatif (même règle, mêmes « au moins » / « pas su ») reste dit au
lecteur d'écran (`.vrm-lu-seulement`, `role=status`) — les bancs qui le lisent (colis, postes,
formes-communes…) gardent leur juge ; restent visibles l'urgence, la ligne eBay (sans nombre), « Tout
générer », l'imprimante, le lot, les retours, les conflits de N°. Le repli « Colis par colis » fermé sur
ordinateur n'a PAS été fait : les cartes des colonnes y conduisent (défilement vers la carte, ancre des
retraits) et l'impression par lot y vit.

**4. Le tiroir d'une vente se conduit comme une feuille (banc `compact`).** Au téléphone la feuille du bas
couvrait « À expédier » (le centre du bouton à 521 px, la feuille à 522). Ouvert, le tiroir : se referme sur
un toucher de la PAGE hors de lui (le toucher atteint sa cible ; jamais dans le tiroir, sur sa ligne, ni
dans une autre feuille ou confirmation) ; au téléphone, réserve sa hauteur au bas de la page et remonte la
ligne ouverte au-dessus de lui. Banc : rouge sur main (« intercepts pointer events »), vert après, avec un
contrôle neuf « un toucher hors du tiroir le referme et atteint sa cible ». Le banc jugeait aussi le repli
« Chiffres » sur Compte eBay, passé dans Paramètres : il le juge sur Ventes.

### Paramètres, arrivée guidée et communauté : « logique et simple » (1er novembre)

Demande de Julien : « continue à améliorer toute l'app, tout doit être parfait, logique et
simple d'utilisation ». Tournée de Paramètres (Réglages, Mon compte, Abonnement, chaque
sous-écran), de l'arrivée guidée et de la Communauté, à 390 et 1512 px. Aucune fonction ni
décision retirée (Photoroom reste sur l'écran Vestiaire ; « Compléter les prix d'achat » reste
dans Paramètres ; « Présentation de VRM » reste retirée des Réglages, sa demande du 27 oct.).

| avant | après | pourquoi |
|---|---|---|
| groupe « Comptes Vinted » (qui rangeait aussi eBay, emails, sécurité) | « Comptes et emails » | le titre dit ce que le groupe contient |
| « Import des emails Vinted » sous Comptabilité | à côté de « Réception des emails » | les deux réglages des emails ensemble |
| « Ventes et achats masqués » | « Achats masqués · Retirés de la compta, à réafficher » | une vente ne se masque plus depuis le 29 oct. |
| « Régime fiscal » sans valeur | le statut choisi à droite, « À choisir » sinon | savoir sans ouvrir ; jamais deviné (`vinted_regime`) |
| « Compléter les prix d'achat » sans phrase | « Saisie en série, pour un bénéfice juste » | dire à quoi sert le geste |
| « Mode stream » muet au téléphone (`vrm-aide` cachée) | sa phrase reste visible | le libellé seul ne dit rien |
| Notifications : « Serveur prêt à envoyer · appareil abonné » (nombre absent) au-dessus d'« Activer sur cet appareil » | le nombre seulement s'il est lu, « … en tout » | on lisait « cet appareil est abonné » |
| message d'essai : « Réglages → Ton abonnement » | « Paramètres → Abonnement » | chemin réel |
| « Réglages → Extension » (n'existe pas), « Réglages → Mon compte » | « Paramètres → État des connexions », « Paramètres → Mon compte » | chemins réels |
| État des connexions : « Dernière version observée dans ma boutique », « Données de l'extension », « Données des emails », « Aucune donnée enregistrée pour cette source », « Horodatage à vérifier », « Mise à jour observée » | « Version qui a lu en dernier », « Ce que l'extension a lu », « Emails reçus », « Rien reçu pour l'instant », « Date à vérifier », « Dernière arrivée » | vocabulaire de développeur (hors Sécurité des données, qui garde le sien) |
| Mon compte : « Photo de profil » (titre) + carte « Ta photo de profil » dans une seconde carte, lettre « V » quand l'en-tête dit « C » | une carte, la lettre de l'en-tête | double titre, double cadre, lettre venue de nulle part |
| deux lignes « Discord » (connexion rapide, profil) | « Discord » et « Profil Discord · ton pseudo et ton avatar Discord dans VRM » | deux fonctions, deux noms |
| Arrivée guidée : plateformes « Vinted, Leboncoin et eBay » | + Vestiaire Collective | VRM le gère depuis le 27 oct. |
| Arrivée guidée : « Terminer » au 5ᵉ écran, puis encore un écran | « Suivant » | « Terminer » ne terminait rien |
| Arrivée guidée sombre : texte blanc sur #6F86E8 (~3:1) | encre sombre (`onAccent` de Vitrine) | lisibilité |
| « changer quand tu veux dans Réglages » | « … dans Paramètres → Affichage » | chemin exact |
| Communauté : « Me retirer de la carte » sans demander | demande d'abord (sa place et « premier de ta ville » sont effacées) | comme bloquer, classement, groupe |

Bancs : `reglages-premium` (+ lignes masqués/régime/import, photo de profil, push sans nombre),
`communaute` (« Annuler » ne retire rien), `connexions-reglages`, `abonnement` (le groupe se
reconnaît par `data-groupe-reglages`, plus par son titre), `bienvenue` et `compta-simple`
remis sur la navigation par tâche (« Ventes », menu « Plus » : ils cherchaient « Vinted » et
« Gestion », disparus le 31 oct.). Détail compta : historique compta (même date).
Non fait, signalé : Communauté utilise encore les boîtes du navigateur (`window.confirm`) ;
Republier dit « Réglages → Rédaction d'annonces par l'IA », qui n'existe pas (écran d'un autre
chantier).

## 1er novembre — Stock, Republier, Annonces (ordinateur) : gestes fréquents plus courts, chaque geste se dit

Demande de Julien : « continue à améliorer toute l'app, tout doit être parfait, logique et simple
d'utilisation ». Périmètre de cette passe : Stock, l'atelier Republier, Favoris & offres, Achats,
Annonces sur ordinateur. Aucune règle neuve, aucune fonction retirée, aucun numéro touché.

| écran | avant | après | pourquoi |
|---|---|---|---|
| Stock → Cases | taper le N° d'une paire à ranger disait « Aucune case ne porte la N°2 » ; Entrée la rangeait, sans le dire (placeholder « (Entrée : la ranger) ») | « N°2 n'est pas encore rangée — prochaine case libre : … » + **Ranger ici** / **Autre case** ; un N° hors stock le dit (« … n'est pas parmi tes articles en stock ») ; placeholder « Où est la N° … ? » (Entrée marche toujours) | le geste le plus fréquent (ranger une paire qu'on a en main) se faisait par une touche cachée |
| Stock → Meubles, case vide | « Case 6 · choisis l'article » | « Rangée 2, colonne 3 · choisis l'article » (`data-placer-case`) | le reste de l'écran parle en rangée/colonne (règle du meuble, recherche, fiche) |
| Stock → Meubles, pose | rien ne se disait (la case clignote, parfois hors de l'écran sur téléphone) | message « N°31 rangée : Étagère salon · rangée 1, colonne 2. » | retour après un geste réussi |
| Stock → Meubles, fiche d'une paire PAS rangée | « Déplacer » et « Retirer de la case » (sans objet) | « Ranger dans une case » seul (`data-fiche-ranger`) | bouton ambigu |
| Stock → Meubles, « Retirer de la case » / « Je l'ai sorti du stock » | rien ne se disait | « N°… retirée de … : elle repasse dans « À ranger ». » / « N°… sortie du stock — son numéro reste pris, jamais redonné. » | retour ; rappelle la règle §5 (le numéro n'est jamais redonné). « Remettre en stock » reste le chemin de retour (Achats → retours) |
| Annonces (Vinted) | en tête : CA finalisé · Disponible · En attente (des « — » tant que rien n'est lu) + « À faire aujourd'hui » | rien de tout ça sur Annonces (la ligne de fraîcheur reste) ; Ventes · Vinted les garde | l'argent ne dit rien de la tâche « annonces », Ma journée est dans la barre ; les cartes remontent d'environ 100 px sur ordinateur |
| Annonces, astuce N° | « Chaque article a un numéro , jamais redonné. » (l'écart d'un conteneur flex posait une espace avant la virgule) | « … un numéro, jamais redonné. » | coquille visible |
| Republier (menu) | bouton « Republier… » ouvrait une feuille titrée « Actions sur Vinted » | feuille « Republier et brouillons » | le titre dit ce qu'on vient de toucher. Entrées, ordre (coffre → supprimer → brouillon → mise en ligne) et réglages inchangés ; rien n'est remis (« Varier », réglage photo par annonce, secours) |

**Contrôles** : banc neuf `scripts/bancs/stock-gestes.cjs` (390 tactile et 1512 px, données
inventées) — **18 rouges** sur le build d'avant (3b60a48d), vert après ; `republier.cjs` + 1 contrôle
(l'astuce N° ne passe pas par un conteneur flex) — 2 rouges avant, vert après. Rejoués verts :
`republier`, `stock-retrouver`, `rangement`, `stock-planches`, `stock-partis`, `navigation-tache`,
`messages-volets`, `lbc-comme-vinted`, `achats-messages-premium`. Rouges DÉJÀ là sur 3b60a48d, non
touchés : `stock-piece` B (« la paire choisie… rien d'autre ne bouge », `4_0:[401,402]`) et C
(instable), `garage3d` (molette, 2 rouges). Audits tdz, variables, icones, boutons, identite,
moteur-offres, offres-auto, republier, stock-plan : verts.

**Geste de Julien** : aucun.
## 1er novembre 2026 — Finition « premium » (sans nouvelle palette ni dégradé)

Demande de Julien : « améliore le rendu visuel surtout, le site doit être beaucoup plus
premium ». Il avait refusé 25 directions de style et toutes les variantes de dégradé :
Vitrine reste (blanc, encre, cobalt rare, ambre = geste). Le gain vient de la finition,
dans une feuille dédiée chargée en dernier, `src/styles-finition.css` (une seule à
retirer pour revenir en arrière), plus trois retouches de JSX sans règle métier.

Défauts corrigés (vus sur captures, avant/après) :
1. **Envoyer** (fil de Messages) : champ vide, il était cobalt à 45 % d'opacité — on le
   croyait cassé. Désactivé : fond neutre, icône grise, opacité pleine, et l'infobulle
   dit pourquoi (`ComposeConv` : « Écris d'abord ta réponse », « Envoi en cours… », ou
   « la raison est écrite au-dessus ») ; `aria-label` inchangé (« Envoyer »). Actif :
   cobalt plein ; en sombre l'icône passe en `--vrm-on-accent` (blanc sur #6F86E8 = 3,4:1).
2. **Paramètres coupé** en bas de la colonne (16 entrées + 6 groupes dépassent 720–800 px) :
   le groupe « Moi » (Communauté, Paramètres) est rendu dans `.vrm-rail-pied`, hors de la
   zone qui défile (même ordre, mêmes entrées, mêmes `data-nav-groupe`) ; un filet le
   sépare quand la zone défile ; le fondu `data-rail-suite` reste l'indice (edge-tailles).
3. **Fil** : filet sous l'en-tête, bulles 15/1.45 à coin « queue », heure discrète,
   séparateur de jour centré, encart d'offre à filet (le dégradé vert de « acceptée »
   retiré), pied à filet, champ arrondi qui s'allume en cobalt au focus, pastilles 36 px.
   Au téléphone, la pastille d'icône générique de l'en-tête s'efface : le titre de la
   paire n'est plus coupé en « Sal… ».
4. **Liste des conversations** : la ligne choisie touchait le bord et portait barre + fond ;
   une seule marque (fond arrondi), marge de 12 px ; filtres en pastilles comme ailleurs.
5. **« Traduire »** : plus d'emoji 🌐, lien gris souligné au lieu d'un cobalt sous chaque
   message (§7 : l'accent reste rare).
6. **États vides** : plus d'emoji (🛍️, 🔌, 🟢) ni de pavé teinté d'accent — icône au trait
   dans un disque neutre (`EmptyState` accepte un nom d'`ICON_PATHS`).
7. **Boutons désactivés** (`:disabled` ou `aria-disabled`) : à 40–55 % d'opacité ils
   tombaient sous 2:1 (« Générer le bordereau », « Corriger ») ; ils restent lisibles,
   texte gris sur l'aplat neutre. Interrupteurs, onglets et choix segmentés exclus.
8. **Choix segmentés** : « Semaine » débordait de sa pastille (Statistiques, 390 px).
9. **Typographie** : étiquettes de chiffres à 10,5–11 px (bande « CA finalisé », N° de la
   tournée, barre de Ma journée) portées à 12 px ; chiffres en tabulaire.
10. **Focus clavier** : un seul anneau cobalt de 2 px partout.

Piège : le système de boutons (`styles-boutons.css`) passe par `:is(…, body > :not(#root))`,
donc porte une spécificité d'ID ; une règle de finition sur un bouton sans classe doit
ajouter `:not(#_)` pour l'emporter.

Banc neuf : `scripts/bancs/finition-premium.cjs` (données inventées) — A. colonne à
1512×950, 1440×800, 1280×720 (Paramètres et Communauté visibles sans défiler, chaque
entrée atteignable) ; B. Envoyer vide/saisi, 390 et 1512, clair et sombre (fond neutre et
`title` ; cobalt plein, contraste ≥ 4,5) ; C. bulles ≥ 12 px de marge, pied dans le fil ;
D. huit écrans × 2 tailles × 2 thèmes, captures `SHOTS=`. **7 rouges sur le build
d'avant (f7437534), 0 après.** Sonde : `SONDE='<expr>' SONDE_TAB= SONDE_VP=`.
Bancs relancés : messages-volets, navigation-tache, colis-colonnes, stats-vitrine, tournee,
ventes-benefice-glisser, coque-mobile, formes-communes, plateformes-premium,
ventes-colis-premium, traduire-messages verts ; `messages-sites` (1 rouge : un POST
`app_data` à l'ouverture) et `edge-tailles` (6 rouges « île d'actions » à 1024/960 px)
étaient déjà rouges avant, identiques après. Non touché : la barre du haut
(`styles-barre-haut.css`, un autre chantier).

## 1er novembre — Chiffres de Ma journée : la semaine en barres, moins d'écritures

**Demande de Julien** : « je n'aime pas le graphique, il n'est pas beau, je veux que tu le
changes ; pareil pour le CA, le bénéfice : il y a des écritures partout qui gâchent tout, je
veux que tout soit parfait ». Référence : la maquette A « Semaine en barres », simplifiée.
Style Vitrine inchangé.

**Ce qui change (forme seulement, aucune règle de calcul)** :
- `CourbeSemaine` (cubique monotone, aire en dégradé, série « reçu » en pointillé, légende,
  graduations) et `DayWeekNote` (« Vendu : jour de la vente · Reçu : jour du versement… »)
  sont RETIRÉS. `BarresSemaine` : une barre par jour PASSÉ (montant vendu, angles droits,
  cobalt), la valeur au-dessus seulement si elle tient dans sa colonne, un « 0 » discret pour
  un jour sans vente, rien après aujourd'hui, aujourd'hui = libellé en encre + trait cobalt.
  Le « reçu » du jour reste porté (`data-recu`, infobulle) mais ne se dessine plus. La
  hauteur suit celle que la carte laisse (148–240 px ordinateur, 136 px téléphone).
  `src/courbeMonotone.js` reste (test `syntheses`), App ne l'importe plus.
- Carte « Vendu en … » : UN grand chiffre (le vendu du mois, `data-vendu-mois` — ce que
  l'écran publie déjà), une ligne « 7 ventes · 2 aujourd'hui » (le nombre, pas le montant du
  jour : il est déjà sur la barre « auj. »), puis une rangée de cases de même forme partagée
  par des filets : **Bénéfice · Reçu en … · À mettre de côté (micro) · CA {année}**. Chaque
  case : libellé, montant (Geist Mono tabulaire, « € » plus petit, `Montant`), au plus une
  ligne : « au moins · 1 à dater », « au moins », « 2 sur 4 · 2 prix d'achat › » (ambre, ouvre
  la saisie), « avant tes dépenses », « pas lu ». Les explications longues passent en `title`.
  Deux colonnes en étroit, une colonne par case dès 560 px de carte (requête de conteneur).
- Bénéfice (`BeneficeJournee`) : le net quand il se calcule, sinon le BRUT des ventes au prix
  d'achat connu avec sa couverture et la porte ; montants arrondis à l'euro (les data-* gardent
  les centimes, Comptabilité le détail). La ligne « Aujourd'hui : … brut · … net » est retirée
  (dans l'infobulle et les data-*). « Masquer le bénéfice » reste en mode « Modifier » ; le
  choix « Pas de dépenses · Ajouter une dépense » reste (une fois, caché au téléphone).
- « Cette semaine » : le total à droite du titre (tu, si c'est le même nombre que le grand
  chiffre : jamais deux fois, §7), `data-total-semaine` porté par la carte.
- Tendances : 4 cases sans cadres, base nommée en une ligne courte (« contre 29 €/j »,
  « contre 153 € »), le reste en infobulle. La carte « En attente » voisine prend les mêmes
  montants en chasse fixe.
- Styles : `src/styles-journee-chiffres.css`, chargée après Vitrine ; les cartes portent
  `.vrm-jc` (les couches d'avant posaient grille, dégradé et notes cachées au téléphone).

**Preuve** : banc neuf `scripts/bancs/journee-chiffres.cjs` (390 et 1512 px, clair et
sombre) — 7 jours, aucune `path` (ni lissée ni seconde série), une barre par jour passé dont
la hauteur suit le montant, aucun texte hors de sa boîte, lignes de texte du bloc ≤ 30 (390)
/ ≤ 34 (1512), un seul chiffre ≥ 30 px, data-* publiés présents, jamais « encaissé ». Sur
l'arbre d'avant (68c9fe12, copié et lancé depuis cet arbre) : 18 rouges (tracés `C`, 3 séries,
aucune barre, 35 et 45 lignes). Après : 52 verts. `benefice-journee` adapté sans l'affaiblir
(« en barres » au lieu de « monotones » ; la couleur du net lue sur le montant, et rouge si
le montant est absent) ; `scripts/tests/iphone.cjs` vise `.vrm-jc-rangee` au lieu de
`.vrm-day-recu`.

**Geste de Julien** : regarder Ma journée (téléphone et ordinateur).

## Récapitulatif d'une vente — 1er novembre 2026

**Demande** : « je n'aime pas trop le récapitulatif de la vente », puis, devant
quatre maquettes (0 actuel, A « fiche en lignes nettes », B « photo en vitrine »,
C « deux colonnes, cascade ») : « applique tout, je veux que ce soit clair ».
Appliqué : **A**, style Vitrine inchangé.

**Où** : le tiroir qui s'ouvre quand on touche une vente dans Ventes · Vinted
(feuille du bas au téléphone, panneau de droite sur ordinateur). La coque
(`LigneVenteCompacte`) prend une prop `recap` (fonction qui rend tout le contenu) ;
sans elle, le tiroir d'avant (Leboncoin, eBay — non touchés). « Tous les sites »
n'a pas de tiroir : une ligne y mène à l'écran de son site.

**De haut en bas** :
1. photo carrée de taille constante (84 px téléphone, 96 px ordinateur), pastille
   `N°…` seulement si l'identité donne le N° (`effEntry`), sinon « Sans N° VRM » ;
   nom complet ; taille si elle n'est pas déjà dans le titre ; état de l'article
   seulement si SON annonce est trouvée par identité (`txnItem`) ;
2. UNE phrase d'état (`phraseVente`) et la frise Vendue → Bordereau → Déposée →
   Livrée → Argent reçu (`friseVente`, `src/recapVente.js`, sans React). Preuves :
   bordereau = PDF relié par n° de transaction (`bordParTx`, `labelsCaptes`) ;
   déposée = « Colis fait » (`vinted_ship_done`) ou un statut qui dit que le colis a
   bougé (`COLIS_DEJA_BOUGE`, `waiting`, au relais) ; livrée = « livré / remis /
   réceptionné » ou finalisée ; argent = finalisée (450, texte ou champ machine),
   date = `fetchVersementsVinted`. Une étape plus loin prouvée coche les
   précédentes (`preuve: 'deduite'`, sans date) ; sinon « à venir ». La frise
   REMPLACE la pastille de statut (retirée le 28 sept. parce qu'elle redisait la
   pastille) : jamais les deux. Annulée / remboursée / retour / suspendue : pas
   de frise, la phrase dit l'état (avec l'issue du N° qui existait déjà) ;
3. l'argent en lignes, chiffres Geist Mono à droite : Prix · Frais (si saisis) ·
   Prix d'achat (sinon le geste ambre « Saisir le prix d'achat » = `CoutAchatVente
   recap`, « ou relier un achat » à côté) · trait · Bénéfice (règle de la ligne,
   `beneficeLigneVente` : « — » sans achat, « au plus » frais pas confirmés) ·
   Versé (date, « oui — date pas lue », ou « — pas encore »). Aucune règle de
   calcul changée ; `data-benef-vente` garde son sens ;
4. détails : acheteur (si lu), compte, date de vente (seulement sans frise : la
   frise la porte), n° de suivi du bordereau, rangement, achat relié ;
5. gestes : un seul principal (le bordereau, tant que le colis doit partir), puis
   Conversation (cible `conv` → Messages, le chemin des notifications), Fiche de
   la paire, Voir sur Vinted ↗, Voir au stock, Voir le lot, Article perdu / Il est
   revenu, la facture, et « N° et frais » replié (mêmes champs et écritures :
   `CoutsVente`, N°, correction du prix, reçu d'achat, changer l'achat relié).

**Redites retirées** : la date de vente n'est plus écrite deux fois (frise), le
prix d'achat n'est plus redit dans « Achat relié » (montant dans l'argent), la
date du versement n'est que dans « Versé », le N° une fois (« Fiche de la paire »
porte `aria-label="Fiche N°…"`). « 🖨 » retiré du libellé du grand bouton
bordereau (l'icône le dit déjà).

**Contrôles** : banc `scripts/bancs/recap-vente.cjs` (390 clair, 390 sombre,
1512) — frise cochée seulement sur preuve (payée seule / bordereau / livrée +
colis fait / finalisée versée le 25), jamais pastille + frise, « — » sans prix
d'achat, « au plus 42,05 € », un nombre une fois, ni « encaissé » ni « n/d »,
aucun débordement, montants entiers, cibles 44 px, toucher à côté qui referme,
annulée sans frise. **Rouge avant** (dist d'avant : 30 rouges) et **rouge par
mutation** (frise qui coche « Déposée » sans preuve). Bancs adaptés sans
affaiblir : `compact` (photo du récapitulatif 84 × 84 à gauche, en-tête < 200 px),
`revendeurs` (« estimé » → `data-recap-benef-etat` partiel/ok, mêmes montants),
`mobile` (photo du récapitulatif 84 × 84 à toutes les largeurs). Verts : compact,
revendeurs, ventes-colis-premium, double-vente, ventes-benefice-glisser,
ventes-frappe, coque-mobile, photo-vente, ventes-bordereau, notifs-destination,
pont, deux-extensions, lbc-comme-vinted. Rouges DÉJÀ rouges avant (mêmes lignes
sur le dist d'avant) : `feuilles-coque` (27), `achats-hors-plateforme` (4),
`annonces-ventes-brouillon` (15, clics de navigation), `mobile` (« navigation
hors du contenu » à 320 px, avant d'arriver au tiroir).

**Geste de Julien** : regarder une vente (téléphone et ordinateur).
## 1er novembre — Ma journée calme : une colonne, une hiérarchie, des listes à filets

**Demande de Julien**, après la refonte des chiffres : « pour Ma journée tu peux faire mieux
encore », puis sur sa capture à 1512 px : « tu ne trouves pas que ça fait bordel ? », « c'est
pas pro », « tu peux faire 15 fois mieux, là ça fait bâclé ». Ce qu'on voyait : le même nombre
trois fois (Tournée « Imprimer 10 b… », case « 10 À envoyer », carte « Emballer les colis
prêts — 10 bordereaux »), tous les sous-titres de la Tournée coupés au milieu d'un mot, « À
faire » en mosaïque (cartes de largeurs et hauteurs différentes, textes de 3-4 lignes), les
chiffres sur la moitié gauche de l'écran, « Tendances » qui écrivait « — aucune date » comme un
chiffre, et « eBay » grisé dans la colonne de gauche.

**Méthode** : un croquis HTML de l'écran entier (390 et 1512) avant de coder
(`taste-skill`, `references/app-screens.md` : une colonne tenue, couleur sur les données, des
filets plutôt que des aplats, une hiérarchie de lecture) ; puis boucle capture → correction.

**Ce qui change (forme seulement ; aucune règle de calcul, aucune alerte ni cible retirée)** :
- **La colonne** : sur ordinateur, Ma journée tient dans 1120 px centrés (plus de cartes
  étirées sur 1 300 px). Ordre : le bonjour (titre de page 32 px, 28 au téléphone ; date et
  « N choses à faire » sur une ligne ; « Modifier » à droite) → **Urgent** (les alertes qui
  coûtent, toujours en tête, maintenant sous un titre) → **Ta tournée** → les gestes restants
  → **À faire** → les chiffres. Chaque section : un titre de 15 px, 8 px au-dessus de sa
  boîte, 32 px entre deux sections (24 au téléphone).
- **« À faire » et l'urgent en liste** : une boîte blanche à filet d'1 px, une ligne de 64 px
  par alerte (icône 20 px · titre · une ligne de détail · « Voir › »). Le titre est la partie
  de la phrase AVANT « — » (« 3 colis pressés »), le détail le reste + le sous-titre
  (« Le plus urgent à poster aujourd'hui · N°60 · … »). `src/UneLigne.jsx` coupe une ligne trop
  longue à la fin du dernier MOT entier (« … »), jamais au milieu ; le texte entier est dans
  l'infobulle et le nom du bouton. Au téléphone (`lignesTel`), titre et détail peuvent
  prendre DEUX lignes avant d'être coupés : un N°, une heure limite (« c'était avant 7 h »),
  un nom de paire ou de compte ne disparaissent pas (bancs `colis-heure`, `double-vente`,
  `ebay-messages-journee`) ; toutes les lignes y ont la hauteur de deux (84 px). « Voir »
  devient « › ». Le rappel URSSAF
  garde son bouton « Noter ma déclaration » à droite (dessous au téléphone).
- **La Tournée porte « à envoyer » et « à retirer »** (§7, le même nombre jamais deux fois) :
  quand elle est affichée (`tournee.utile`), les cases « À envoyer » / « À retirer » se taisent
  (rendues `hidden`, leurs `data-tuile`/`data-n` restent pour les bancs) ; ce que disait leur
  couleur (colis en retard, dernier jour de retrait) est dit par l'étape elle-même : sa ligne
  « le plus pressé » passe en AMBRE quand c'est aujourd'hui, demain ou dépassé
  (`data-tournee-presse`) — pas de ligne d'alerte en plus (les actions de « À faire » restent
  exactement celles d'avant, banc `journee-widgets`). La ligne « Emballer les colis prêts »
  n'est plus redite (l'étape Emballer ouvre le même mode). Une PETITE case « À envoyer » qu'il
  a ajoutée lui-même (Modifier → Ajouter) reste : c'est son choix. Restent dans la barre
  « Messages » et « Prix à baisser », en une rangée à filets.
- ⚠️ **Décision à confirmer par Julien — « tout visible sans défiler »** : la règle d'avant
  (banc `revendeurs`, `journee-widgets` : photos et stock visibles sans défiler à 1512×900) ne
  tient plus avec un écran aéré en sections (≈ 1 300 px de haut). Elle reste exigée en densité
  resserrée (0,65, Réglages) ; en densité normale, les gestes (Tournée, À faire) et le haut des
  chiffres se voient sans défiler, les photos et le stock suivent. S'il préfère tout voir d'un
  coup, la densité 0,65 le fait.
- **Tournée** : titres courts (« 10 à imprimer », « 7 à emballer », « 3 à déposer », « 13 à
  retirer · 5 relais »), deux lignes au plus (deux noms et « +N », le plus pressé), une ligne
  ne se coupe qu'après « · » ou « : » (`morceaux`) ; la phrase longue d'avant
  (`texteEtapeLong`) reste en infobulle. « Voir la tournée · N arrêts » est un lien dans
  l'en-tête de la section (il ne mange plus la rangée). Une boîte à filets : 4 colonnes sur
  ordinateur, une liste au téléphone (les N° en pastilles).
- **Aucune rangée à moitié vide** : `GrilleJournee` élargit les widgets AFFICHÉS d'une rangée
  que la disposition ne remplit pas (une carte retirée ou muette) — 6 colonnes dès 1280 px,
  2 de 1024 à 1279 (`data-etire6`/`--etire6`). Pas en mode « Modifier » (la vraie taille s'y
  voit). La disposition par défaut et `connus` ne changent pas.
- **Chiffres** : cartes blanches à filet d'1 px (plus d'aplats gris empilés), barres de la
  semaine plus larges (jusqu'à 44 px, la moitié de la colonne) ; « En attente » à côté de
  cartes plus hautes : son montant en haut, sa phrase au pied. **Tendances** : une case sans
  base (« — aucune date », « pas de moyenne ») n'est plus posée comme un chiffre ; la carte mène
  à Statistiques qui le dit avec sa raison. Les cases gardent leurs `data-tendance`/`data-v`.
- **Dernières ventes** : le titre de la paire coupé au mot (`UneLigne`). « Vendus ailleurs » au
  pied : même boîte à filet.
- **Colonne de gauche** : le fondu (`mask-image`, `data-rail-suite`) pâlissait la dernière
  entrée visible (« eBay » avait l'air désactivé) : retiré, un filet d'1 px dit la suite.
- Styles : `src/styles-journee-mieux.css`, chargée en tout dernier ; `src/styles-tournee.css`
  (carte) réécrite.

**Preuve** : banc neuf `scripts/bancs/journee-mieux.cjs` (390 clair/sombre, 1512 clair/sombre,
1440×600, 1280, et 1512 avec une disposition sans « En attente ») : en-tête visible ; titre et
détail d'UNE ligne (deux au plus au téléphone), hauteurs égales, coupe au mot avec le texte
entier en infobulle ;
Tournée sans rien de coupé ; pas de case « à envoyer/à retirer » visible à côté de la Tournée ni
de ligne « Emballer » ; chiffres ≥ 90 % de la largeur et même hauteur par rangée ; aucune case
Tendances « — » ; aucune entrée de la colonne fondue ; contraste ≥ 4,5. Sur `origin/main`
(001983fa, arbre copié, banc lancé depuis lui) : 38 rouges (dont 1512 sans « En attente » : 66 % de la largeur ; 1440×600 : la
colonne masquée). Après : 118 verts. Rouges laissés, identiques sur `origin/main` (même
arbre copié) : `transporteurs` (13), `statuts-colis` (2), `poste-sans-depart` (2). Bancs adaptés sans affaiblir la règle : `emballage`
(H : la séance s'ouvre par l'étape Emballer de la Tournée quand elle est là, et pas deux
fois), `ebay-colis`, `vestiaire-colis`, `tournee`, `colis-fiables`, `transporteurs` (la case
porteuse est attendue « attachée », plus « visible ») ; `revendeurs` et `journee-widgets` : la
vue globale sans défiler exigée en densité 0,65, les gestes et le haut des chiffres en densité
normale (voir la décision ci-dessus).

**Geste de Julien** : regarder Ma journée (téléphone et ordinateur).

## 1er novembre 2026 — Cohérence de tous les onglets et de chaque bouton (banc `tous-boutons`)

Julien : « continue à regarder la cohérence de tous les onglets, de chaque bouton ».
Au lieu de regarder écran par écran, un banc les visite TOUS et clique tout :
`scripts/bancs/tous-boutons.cjs` (données inventées, mêmes formes que
`navigation-tache.cjs` ; aucune écriture n'a d'effet, aucune confirmation n'est
acceptée — une feuille ouverte est seulement refermée). À 390 px tactile et
1512 px : la coque (colonne, barre du bas, « Plus »), Ma journée et sa Tournée,
chaque filtre de site et sous-onglet d'Annonces, Ventes, Messages, Achats et
Colis, Republier, Favoris & offres, Stock, Statistiques (+ Prix qui marche),
Comptabilité (+ Factures), Communauté, Comptes liés, Achats masqués,
Organisation, Paramètres et CHACUN de ses panneaux — 99 écrans, ~820 éléments
cliqués un par un. Il juge : erreur JS, écran tombé/blanc, onglet inconnu,
bouton mort, lien sans adresse, feuille qui ne se ferme pas (et Échap sur
ordinateur), texte qui nomme un écran et en ouvre un autre, « Réglages »/« Stats »
au lieu du nom de la colonne, cible < 44 px au doigt, désactivé sans raison ;
et (demande du coordinateur, capture de Julien) aucune entrée de la colonne à
moitié visible à 1512×1000, 1512×880, 1440×800, 1280×720, 1280×650, et Vestiaire
dans les filtres de Colis quand le compte existe. Exceptions commentées dans le
banc (onglet « Réglages » DANS Paramètres, barres du graphique des mois…).

Sur `origin/main` (66ad4d3, arbre `git archive`, même banc) : 29 défauts + 5
feuilles ciblées ; après : 0. Corrigé :
- **Échap ferme la feuille du dessus** sur ordinateur (`_installerRetourFeuilles`,
  App.jsx) : Republier, prix d'achat à compléter, Relier un achat, Passeport,
  Marquer vendue, offres automatiques, Nouvelle facture, Comptes liés… ne se
  fermaient qu'à la souris. Un écran qui gère déjà Échap a refermé SA feuille
  avant ce tour : rien de plus (jamais deux feuilles pour un Échap). Le panneau
  « Synchronisation » (pas une feuille) se ferme aussi à Échap.
- **« Ouvrir l'annonce sur Vinted »** (photo d'une fiche d'annonce) n'avait
  aucune adresse quand `url` n'était pas lue : l'adresse se refait par
  l'identité (id + domaine du compte) ; sans id, la photo n'est plus un lien.
- **Un nom par destination** : « Réglages » désignait l'écran Paramètres dans
  ~25 phrases et boutons (« Mets-la à jour depuis Réglages », « ‹ Réglages »,
  le bouton du panneau de synchronisation…) ⇒ « Paramètres », et pour
  l'extension « Paramètres → État des connexions » (là où sont les liens de mise
  à jour). Chemins qui n'existaient pas : « Réglages → Rédaction d'annonces par
  l'IA » (aucun réglage ne pose la clé IA — la phrase le dit), « Réglages → Mes
  adresses de réception » (⇒ « Paramètres → Réception des emails »), « Paramètres
  → Facturation Pro » (le bouton est sur l'écran Factures), « Réglages →
  Restaurer » (⇒ « Paramètres → Restaurer une sauvegarde »). Le bouton
  « Réglages » des Factures (réglages locaux) devient « Réglages des factures ».
  Inchangés : l'onglet « Réglages » DANS Paramètres (à côté de « Mon compte »),
  « Réglages » de l'iPhone.
- **Désactivés qui disent pourquoi** : « Voir ce que je comprends » (agent
  eBay), « Afficher les favoris », « Actualiser » (Organisation), « Chercher »
  des Factures (était un bouton MORT champ vide : désactivé, avec la raison).
  Les zones « En attente / Comptabilisées » portent `aria-pressed`.
- **Cibles au doigt** : le « ⓘ » des explications passe de 32 à 44 px au doigt
  (sans rien pousser) ; « ↻ Actualiser » de Leboncoin ne rétrécit plus à 35 px
  pendant la lecture.
- **La colonne ne coupe jamais une entrée** (capture de Julien : « Vestiaire »
  coupé par le filet du pied) : SideBar mesure et pose `data-rail-densite` 1-4
  (espaces resserrés d'abord, entrées à 34 px gardées ; 30 puis 28 px seulement
  quand sinon une ligne serait coupée) ; si même serrée elle ne tient pas
  (< ~640 px de haut), TOUTE la colonne défile (`data-rail-defile`), pied compris.
- **Colis : les filtres de site suivent la règle d'Annonces/Ventes** — un site
  où il a un compte (`sitesPresents`, « pas su » ⇒ montré) a sa pastille, même
  sans colis ce jour-là (Vestiaire manquait).

Laissé (et pourquoi) : la rangée de filtres de Colis défile à l'horizontale à
1280 px (la 4ᵉ pastille est sous le bord, comme toute rangée défilante) ; le
banc ne clique jamais un lien externe (il vérifie seulement son adresse) ; les
écrans qui dépendent de l'extension (Messages Vinted) sont visités dans leur
état « non lu ». Lancer : `BANC_PORT=9150 node scripts/bancs/tous-boutons.cjs`
(≈ 1 h en série ; `BANC_TAILLE`, `BANC_ECRANS` pour une partie ; 4 processus
en parallèle ≈ 30 min).

## 1er novembre — Ma journée sans redite (« je trouve cet endroit très répétitif »)

Capture de Julien (iPhone 390 px, sa vraie base) : « 10 À envoy… · 13 À retirer ·
35 Messag… · 2 Prix à b… » (libellés COUPÉS), puis dans « À faire » : « 3 colis
pressés — Le plus urgent… », « 2 colis à vérifier — Délai de retrait dépassé… »,
« 2 achats au point relais en cours de vérification — Vinted les dit… », « Emballer
les colis prêts — 10 bordereaux prêts à imprimer… », « Nouveau mois : déclaration
URSSAF octobre 2026 à faire avant le 30… — Au moins 2670,97 € reçus · à payer ≈ au
moins 331,20 € ». Le même nombre deux fois (10), la même famille trois fois.

**Ce qui change (aucune règle de calcul, mêmes sources : `toShip`, `colisEb`,
`pickupUnion`, `vrm_colis_aposter`, `vrm_colis_retirer`, `rappelUrssaf`)** :
- **Les cases** : grille 2 × 2 au téléphone, quatre colonnes sur ordinateur ;
  libellés ENTIERS (« À envoyer », « À retirer », « Messages », « Prix à baisser »),
  plus d'ellipse CSS, un libellé long passe à la ligne. Chaque case est un
  `div.vrm-day-case[data-case]` qui contient le bouton `[data-tuile]` (data-* gardés,
  plus `data-presses`, `data-limite-heure`, `data-a-verifier`) et son geste.
- **Envoyer** : la case porte une sous-ligne « dont N aujourd'hui » (ambre ; « dont N
  demain » en neutre) quand les colis pressés ne sont PAS en retard, et le bouton
  secondaire **« Emballer »** (`data-job="emballer"`, même `DEMANDE_EMBALLAGE` que
  l'ancienne ligne ; « Emballer les N prêts » si tous ne le sont pas). Les lignes
  « N colis pressés » (non urgente) et « Emballer les colis prêts » ne sont plus
  dans « À faire » tant qu'une case « À envoyer » se voit (barre ou petite case). Un
  colis EN RETARD reste une alerte de tête (Urgent, jamais retirable) et la case se
  tait alors sur les pressés. Sans case, les deux lignes reviennent (rien d'injoignable).
- **Retirer** : « + N à vérifier » (ambre) sous « À retirer » — **« + » et pas
  « dont »** (demandé « dont 4 à vérifier ») : ces colis ne sont PAS comptés dans
  « à retirer » (règle du 23 oct.), « dont » aurait été faux (§5). « À vérifier » et
  « en cours de vérification » tiennent en UNE ligne : « Colis à vérifier » + « 2
  délais dépassés · 2 pas encore reliés » (+ « N incidents » quand le transporteur
  signale un problème) ; `data-job="retrait-a-verifier"` (`data-n` = délais dépassés,
  `data-n-relier` = achats pas encore reliés), ou `retrait-en-verification` s'il n'y a
  qu'eux. Sans case « À retirer », le titre reprend le nombre (« 4 colis à vérifier »).
- **Lignes d'« À faire »** : titre et détail sur UNE ligne chacun, téléphone compris
  (`UneLigne lignesTel={1}` pour le détail ; un titre peut encore passer à deux
  lignes à 320 px). La phrase longue va dans l'infobulle et le nom du bouton
  (`plein`). URSSAF : « Déclarer l'URSSAF d'octobre » + « Avant le 30 nov. · ≈ 331 € à
  payer (au moins) » (« Dans 3 jours · … » quand l'échéance est proche) ; le reçu de
  la période n'est plus redit ici (écran URSSAF) — `urssafCourt`, mêmes valeurs que
  `rappelUrssaf`, `data-urssaf-*` inchangés.
- **Stock actuel** : « 0 sur 6 avec un prix d'achat · 6 à compléter » écrivait 6 deux
  fois (le total est juste au-dessus) ⇒ « Aucune avec un prix d'achat · Compléter › »,
  « N avec un prix d'achat · M à compléter › », « Toutes avec un prix d'achat ».

**Banc `journee-mieux`** (jeu au 2 novembre, rythme URSSAF mensuel, quantités toutes
différentes : 3 choses, 4 à envoyer dont 1 aujourd'hui, 5 à retirer, 7 délais
dépassés + 1 pas relié = 8 à vérifier, 2 ventes, 6 en cours, 9 annonces) : I. aucun
libellé ni sous-ligne de case coupé à 320/375/390/430 (scrollWidth, « … », ellipse
CSS) ; J. aucun nombre de comptage ≥ 2 écrit deux fois (montants, %, dates, heures,
N°, tailles, « 30 j », « 7 derniers jours », semaine et dernières ventes à part) ;
K. pas de ligne « Emballer » ni « colis pressés » à côté de la case, une ligne « à
vérifier » au plus, « Emballer » joignable (≥ 44 px) dans la case, sous-lignes
présentes ; B. une ligne de détail au plus, téléphone compris. Sur `origin/main` :
67 rouges (I, J « 2, 4, 9 », K, B) ; après : 224 verts. Mutation (dédoublonnage
coupé + ellipse remise) : 5 rouges. `transporteurs.cjs` lit la ligne fusionnée
(`data-n-relier`, phrase dans l'infobulle). Planche AVANT/APRÈS 390 clair :
capture de session.

## 2 novembre — Visite en bulles, onglets nus, une phrase par écran

Julien : « une démo visuelle un peu comme Vinteer : des petits nuages qui montrent les
fonctionnalités quand tu crées ton compte, mais il ne doit pas y avoir des écritures
partout à côté des onglets ». Fait par un agent (branche `claude/demo-bulles`),
intégré sur `claude/demo-bulles-integ`.
- `src/visiteBulles.js` (la règle, sans React) + `src/VisiteBulles.jsx` : une bulle à la
  fois, posée sur l'onglet RÉEL (barre du bas / colonne), Suivant · Passer · points ;
  Échap, « Passer », un toucher dehors la ferment et la notent vue ; onglet absent ⇒
  bulle sautée (jamais dans le vide) ; focus gardé, `aria-live`, 44 px, mouvement réduit.
- Ouverte une fois, après Bienvenue, pour une personne neuve, quand le nuage est arrivé ;
  « vue » = `vrm_visite_vue` (SYNC_KEYS). Rejouable : Paramètres → Aide → « Revoir la visite ».
- Onglets nus : plus de `desc` sous les entrées de « Plus », plus de `title` explicatif
  dans la colonne.
- `src/phrasesEcran.js` : une phrase (≤ 10 mots, sans jargon) sous le titre de Journée,
  Annonces, Ventes, Colis, Messages, Paramètres.
- Banc `scripts/bancs/demo-bulles.cjs` (390 px tactile, 1512 px) : vert le 2 nov. dans
  un bac à sable Vercel (Chromium installé là). Les captures n'ont pas pu être regardées
  depuis la session (le proxy refuse l'adresse du bac à sable) : Julien la regarde.

## 2 nov. — tournée de tous les bancs

Demande de Julien : « continue à tout auditer ». Branche `claude/tournee-bancs`
(partie de `origin/main` à ea3c7ca4). Les bancs tournent dans des bacs à sable
Vercel (4 vCPU, 3 bancs à la fois) ; ici, ni vite ni les dépendances de l'app.

**Ce qui a tourné : 128 bancs sur 257** (lots 0 et 1, répartis en tourniquet sur
la liste triée). **94 verts, 34 rouges.** Les 129 autres (lots 2 et 3, dont
`tous-boutons`) n'ont PAS tourné : le quota Sandbox du plan Hobby est épuisé
(« Hobby plan usage limit exceeded », remis à zéro le 1er déc.) — geste de Julien
s'il veut la suite avant (passer le projet en Pro, ou attendre). Aucune
classification « rouge avant tel commit » n'a pu être faite pour la même raison.

### Rouges corrigés : bancs périmés, revérifiés VERTS dans le bac
- `achats-hors-plateforme` — `main` s'écrit par PATCH conditionnel sur `data.rev`
  (« Données sûres », 1er nov.) et SEULEMENT sur une base cloisonnée : le banc ne
  gardait que les POST et sa sonde de schéma répondait « pas migrée ».
- `nuage`, `numeros-panne` — même cause (PATCH `id=eq.main`).
- `cartes-vivantes` — Vitrine (31 oct., son choix) a retiré l'élévation au
  survol et l'entrée en cascade : on juge que la carte d'accueil publique
  RÉPOND (fond), et que dans l'app rien ne se soulève ni n'entre en cascade
  (réafficher la cascade ⇒ rouge).
- `compta-simple` — « Paramètres » partout (1er nov.).
- `audit-reel-20oct`, `fluidite`, `ebay-annonces`, `pave-vinted` — navigation par
  tâche (31 oct.) : lien profond `?tab=plat_…&section=…`, Achats =
  `?tab=cat_achats&vue=achats`.

### Corrigés mais PAS revérifiés (quota épuisé avant la relance)
`ebay-comptes` (aide `sousOnglet` reprise d'`ebay-regle-offre`), `feuilles-coque`
(sections Vinted par lien profond), `panne` (mode d'emploi Supabase réservé au
propriétaire depuis le 1er nov. : jugé pour lui, et l'autre sens ajouté pour un
autre vendeur ; écran Achats ajouté), `photos-vinted` (Achats par `vrm:aller`),
`verif_visuel` (Vestiaire dit « pas encore de vente finalisée » depuis E0c).
`reglages` : à moitié — les panneaux sont des sous-écrans (1er nov.), le banc les
ouvre et lit leur texte, mais il reste 6 rouges (le bloc « réglages pas lus »
n'apparaît plus) : à sonder, la cause n'est pas trouvée.

### Rouges NON corrigés
- Domaine colis (branche `claude/colis-clair`, pas touchés) : `colis-fiables`,
  `emballage` (attend Geist Mono, police système depuis le style Apple),
  `postes`, `retrait-carte`, `transporteurs`, `suivi-colis`, `vendeur-neuf`,
  `oublies` (`cat_achats` mène à Colis → À retirer), et `panne` sur `cat_achats`
  (Colis → À retirer dit la panne deux fois).
- Environnement : `capacites` (exige `fx/`), `pont` (exige l'historique git, le
  bac clone en profondeur 1).
- À examiner (défaut possible de l'app, non tranché) : `vitesse` (lectures au-dessus
  du plafond : Ma journée 70 > 62 à 390 px, Achats 97 > 78, brouillons eBay lus sur
  Ma journée, famille des transactions balayée 3 fois) ; `verif_dark` (rail plus
  clair que la page en sombre : 0,8855 vs 0,0044) ; `mobile` (320 px, Ma journée :
  `main` passe sous la barre du bas) ; `recherche-en-place` (1512 : « / » remet la
  page en haut, 120 → 0) ; `journee-mieux` (titres sur 2 lignes au téléphone) ;
  `lbc-pause` (Ma journée : « 1 à retirer de Leboncoin » sans « N°18 » sur la
  même ligne) ; `imprimante` (aperçus Chronopost, lecteur PDF injoignable) ;
  `annonces-carte` (390 : le bouton « Annonces » de la barre introuvable après
  Stock ; 1512 : deux fiches décalées de 6 px, une fois sur deux).
- Décision de Julien contre le banc : `finition-premium` — Envoyer en bleu Apple
  sombre `#0A84FF` sous une icône blanche = contraste 3,65, le banc exige 4,5
  (la norme pour une icône seule est 3). À lui de dire.

## 2 novembre (nuit) — Le parcours d'un nouveau vendeur, et la carte qui ne bouge plus

Julien : « mets-toi à la place d'une personne qui crée son compte […] les points relais bougent un tout
petit peu dès qu'on bouge la caméra : pour moi c'est important ».
- **Carte** : deux causes, toutes deux nécessaires — une `transition: transform .12s` sur tous les boutons
  (`src/styles-mouvement.css`) faisait traîner l'épingle (un bouton que MapLibre déplace à chaque image) ;
  et l'arrondi au pixel de MapLibre à l'arrêt (0,5 px CSS). Corrigé : aucune transition sur
  `.maplibregl-marker`, `subpixelPositioning: true` (`CarteRelais.jsx`, `communaute/Communaute.jsx`).
  Écart mesuré image par image : 0,33 à 1,71 px avant, 0,00 px après. Banc `carte-stable` (13 rouges sur
  l'avant ; mutations : une seule des deux corrections laisse du rouge).
- **Nouveau vendeur** (banc `nouveau-vendeur`, compte vide puis petit jeu inventé, 390/1512, clair/sombre,
  aucune écriture en base) : 13 défauts corrigés — « 0 € au moins » / « au moins 0,00 € » remplacés par
  « — », fautes et majuscules, puces orphelines, cibles de 40 px, carte collée au sélecteur, « 0 à relire »
  sans compte, emoji, décalages d'Annonces, impasse « ouvre Ventes » sans compte (maintenant « Relier mon
  compte »), « Marquer imprimé » sur deux lignes.
- À trancher par Julien : Vestiaire visible pour qui ne l'utilise pas ; « Vérifications » sans compte
  Vinted ; chiffres d'un vendeur sans Vinted. Relevés non corrigés : onglets de Stock coupés à 390 px,
  barres de mois de 25 px, traits d'union insécables espacés (police du banc ?).

### 2 nov. (soir) — E-mails et Statistiques plus clairs (branche `claude/emails-stats`)
Julien, 20 h 41 : « beaucoup d'incompréhension quand je vais dans les emails ou dans les
statistiques […] ça doit être beaucoup plus intuitif ». Présentation, mots, ordre et
regroupement seulement : **aucune règle ne change** (mêmes routes `reception`/`liste`/`preuves`/
`journal`, `etatCollecteur`, `resumeReceptionComptes`, mêmes sources des chiffres).
- **E-mails** (Paramètres → « E-mails », ex-« Réception des emails ») : onglets NUS Aperçu · E-mails ·
  Adresses · À rattacher (plus de nombre ni d'explication ; le nom accessible garde l'ancien mot).
  L'**Aperçu** (`src/emailsApercu.js`, `ApercuEmails` dans `src/ReceptionEmails.jsx`) répond dans
  l'ordre : « Oui, tes e-mails arrivent dans VRM » / « à vérifier » / « pas pu lire » + le dernier
  arrivé ; « À faire » (une ligne par cause et SON geste en ambre : mis de côté, à vérifier, adresse
  à confirmer ou sans compte, aucune adresse) ou « Rien à faire » seulement si tout a été LU ;
  « Ce que VRM en a fait » (rangés par famille, une ligne ouvre le journal filtré sur ce type) ;
  « Par adresse » (dès 2 adresses). L'ancienne liste (recherche, filtre par adresse) est repliée
  sous « Chercher un e-mail précis » ; ses compteurs par état, son bandeau « Service de réception »
  et l'aide en double sont retirés ; la synthèse par adresse a quitté l'onglet Adresses. Mots :
  « Intégré » → « Rangé », « À réessayer » → « En attente », plus de « collecteur »/« suivis ».
  Journal : titre « Tes e-mails, un par un », couverture sans recompter les états (ils sont sur les
  filtres). « À rattacher » : « Réessayer cet e-mail » au singulier.
- **Statistiques** : tuiles en phrases (« +213 % par rapport à septembre », « il manque le prix
  d'achat des autres », « Temps pour vendre : la moitié de tes paires partent plus vite »),
  « Quel compte vend le mieux » (phrase sans chiffre, avant le graphique au téléphone), « Les modèles
  qui partent vite », « Les tailles qui se vendent », semaines dites par leur lundi (« 26/10 », plus
  « s44 »). Tout le reste est rangé en **deux volets repliés** (`RepliStats`) : « L'argent depuis le
  début » et « Ce qui se vend, ton rythme, le stock qui dort » — montés seulement ouverts, état gardé
  sur l'appareil (`vrm_stats_replis`, commodité). Le montant vendu de la période n'est plus écrit
  3 fois. « × moyen » → « Multiplicateur moyen (vente ÷ achat) », « Détails » → « Moyennes ».
- Preuves : banc `emails-stats-clairs` (390 tactile clair + 1512 sombre, 53 verts ; **17 rouges sur
  origin/main** ; mutation « tout compter comme rangé » ⇒ rouge). Remis à la nouvelle présentation,
  en le disant dans le banc : `reception-emails` (ouvre la liste repliée ; les compteurs par état
  sont jugés sur l'Aperçu), `stats-detail`, `stats-premium`, `stats-compta` (ouvrent les volets),
  `stats-vitrine` (semaines datées), `scripts/tests/espace-emails-interface.cjs` (liste attachée
  mais repliée ; bouchons manquants `useStateCle`… — il échouait déjà sur `main`).
- À trancher par Julien : retirer la liste technique repliée (doublon du journal, mais seule
  recherche plein texte) ; les deux « Boost rentable ? » (période en haut, tout le temps dans le
  volet) ; « Articles ajoutés par jour » et les deux courbes mensuelles du volet « argent ».

## 2 nov. (nuit) — Le style « Fusion » (branche `claude/design-fusion`)

Julien a choisi « Fusion » sur les maquettes (FusionJournee, FusionVentes, FusionColis,
FusionCompta) : « j'aime la barre de progression pour le suivi », « la première photo avec
les stats novembre », puis « sans trop de couleur non plus, ça doit être premium ». Base
neutre (fond #f2f2f7, cartes blanches rayon 20, ombre très douce), UNE carte sombre par
écran (dégradé #1f3a5f → #1d1d1f), le bleu d'Apple seulement pour le bouton principal et
les segments franchis, l'ambre seulement pour un geste urgent.

**Composants partagés** (`src/design/`) :
- `CarteMois.jsx` — la carte sombre : surtitre, UN grand chiffre (« — » si `null`), sous-ligne,
  cases translucides, courbe monotone (`courbeMonotone.js`) quand c'est une tendance. Elle
  n'invente rien : chaque valeur lui est passée par l'écran, qui la tient de SA règle.
- `Frise.jsx` + `friseFusion.js` — la frise à 4 segments. AUCUNE règle neuve : pour une vente,
  projection des cinq étapes de `friseVente` (src/recapVente.js) en Vendue · Postée
  (= Déposée) · Livrée · Payée (= Argent reçu) ; pour un colis, Imprimé · Déposé · En route ·
  Livré avec la même loi (faite si SA preuve est lue ou si une étape plus loin l'est ; « pas
  su » jamais coché). Chaque segment porte `data-fu-etape`, `data-fait`, `data-preuve`,
  `data-cours`.
- `fusion.css` — jetons (`--fu-*`, clair et sombre CHOISI), chargée en tout dernier.

**Ma journée** : la tête devient la carte sombre (date, bonjour, la semaine avec un point sous
un jour qui a vendu, « Vendu aujourd'hui » = `bilanVentes` et le bénéfice du mois =
`BeneficeJournee` sur `vrm_benefice_jours`). Le bénéfice n'est plus redit dans « Vendu en … »
ni en carte de secours (§7). « À faire » en cartes : pastille chiffrée NEUTRE (encre ; ambre
pâle seulement si urgent), le geste en pilule. Les cases du jour en cartes blanches.

**Ventes** : carte du mois (vendu du mois toutes plateformes = `bilanVentes` sur `vendus`,
« au moins » si un compte n'est pas lu ; courbe = cumul jour par jour ; cases « à poster »
= `aExpedier` pas encore déposée, « en route » / « argent à venir » = la frise de chaque
vente). Les preuves de la frise sont lues UNE fois (`preuvesFriseDe`, au niveau de
l'écran) pour le tiroir (cinq étapes), la ligne (quatre segments) et la carte.

**Colis** : carte « Aujourd'hui » (`vrm_colis_aposter`, `lignesLot`, `gestesDepuis(shipDone)`,
`vrm_colis_retirer` — aucun nombre recalculé), frise par colis, cartes blanches.

**La puce transporteur** (Julien, 21 h 36, « laide ») : `PastilleTransporteur` (non `seul`)
devient une puce de 44 px, fond #f2f2f7 (sombre #2c2c2e), rayon 12, tuile du logo 20 px
(rayon 5, blanche), nom 13 px 600 ; « Transporteur pas lu » = même puce sans tuile, en gris.
Elle vit dans `.vrm-rangee-bord`, À GAUCHE du bouton bordereau, même rangée, jamais à la
ligne : le libellé passe de « Imprimer le bordereau » à « Imprimer » par une requête de
conteneur sur le bouton (≤ 236 px). Partout : Colis (Vinted, Vestiaire, en lignes sur
ordinateur), ligne de vente, récapitulatif (Vinted et Vestiaire), Leboncoin, achats.

**Compta** (structure « trois questions » de `claude/compta-simple`, gardée) : la carte de
« Combien j'ai gagné ? » devient la carte sombre (CSS seulement) ; dessous, `ComptaFusion` :
l'anneau (parts EN %, jamais un montant redit) seulement quand le net du mois se calcule,
et les six derniers mois en barres (bénéfice sur les ventes, `beneficeDesJours`, montant en
infobulle, « pas su » en pointillé). `compta-claire` 98/98.

**Preuves** : banc `scripts/bancs/design-fusion.cjs` (Ma journée, Ventes, Colis, Compta ×
390/1512 × clair/sombre) : frise = prouvé seulement (mutation `FUSION_MUTATION=1` ⇒ rouge),
rangée puce + bordereau (même ligne, 44 px, rayon 12, une ligne), débordement, violet,
« encaissé », erreurs. Bancs voisins : `recap-vente`, `compta-claire`, `vestiaire-parite`.
Revue de contraste (ui-ux-pro-max §1) : aucun texte gris sous 4,5:1.

**Reste** : la frise sur les lignes Leboncoin, eBay et Vestiaire (il leur faut leurs preuves
propres, pas de règle à inventer) ; Annonces, Achats, Messages, Paramètres dans le même esprit.

### 2 nov., 22 h — « recopie à l'identique, sans textes explicatifs » (Julien)

Julien : « j'aime beaucoup la Fusion carte sombre mais le problème c'est que tu ne recopies pas
à l'identique et que tout le temps tu ajoutes des textes explicatifs partout, ce qui est
horrible ». Les quatre écrans suivent maintenant les maquettes (valeurs relevées dans les
`.dc.html`), comparées côte à côte à 390 × 844 (`compare-*.png`) :

- **Ma journée** : la tête sombre bord à bord (rayon 30 en bas), « Bonsoir … » puis « Ma
  journée » 34/800, les sept derniers jours (aujourd'hui à droite, cercle blanc), « Vendu
  aujourd'hui » et « Bénéfice du mois » (`BeneficeJournee fusion`). Puis « À faire · N gestes » :
  une carte par geste — les cases du jour (Colis à poster / à retirer, Messages, Prix à baisser,
  mêmes compteurs, mêmes `data-tuile`), les alertes, le rappel URSSAF ; pastille 42 px encre
  (ambre si pressé), pilule d'action bleue. **La grille des widgets (Vendu du mois, semaine,
  attente, dernières ventes, stock, tendances) n'est plus rendue** : drapeau
  `JOURNEE_AVEC_WIDGETS = false` (src/App.jsx), un mot pour la remettre. Les bancs de ces
  widgets (`journee-chiffres`, `journee-mieux`, `journee-premium`, `journee-widgets`,
  `vendu-recu`, une partie de `chiffres-croises` et `benefice-journee`) sont rouges tant que
  le drapeau est éteint : à trancher.
- **Ventes** : la date au-dessus du titre, plus de phrase, ni « Chiffres », ni « À faire
  aujourd'hui », ni recherche, ni période, ni raison commune ; la carte du mois (« N ventes ·
  bénéfice X € » quand le net se calcule ; cases à poster · en route · à payer, qui filtrent la
  liste d'un toucher) ; chaque vente a la forme de la maquette (`LigneVenteCompacte fusion`) —
  les filtres et « Outils » restent (des boutons).
- **Colis** : la date et le titre, la carte « Aujourd'hui », « J'envoie · N / Je reçois · N »,
  les colis **rangés par transporteur** (en-tête : tuile du logo, nom, « N colis »), le bouton
  rond en haut à droite = le bouton bordereau lui-même ; ni « Emballer », ni « Tout générer »,
  ni imprimante, ni intertitres, ni aide. La carte Vestiaire garde sa rangée puce + bordereau.
- **Compta** : « Novembre 2026 » / « Compta » ; la carte sombre « Ce que tu as gagné » (une
  ligne courte, trois cases : à déclarer · URSSAF · ventes) ; l'anneau (parts en %) ; les six
  mois (mois courant en bleu) ; l'encart ambre « Déclaration URSSAF » + « J'ai déclaré »
  (`rappelUrssaf`). Les intitulés des trois questions, la carte URSSAF du mois et le détail du
  calcul ne s'affichent plus ; « Le détail » (replis) reste dessous.
- Phrases d'écran retirées pour journee/ventes/colis (`src/phrasesEcran.js`).
- Bancs mis à jour (note « retiré à la demande de Julien, 2 nov. 22 h ») : `compta-claire`,
  `demo-bulles`, `design-fusion`.

### 2-3 nov. — Revue du coordinateur, cas extrêmes, Ma journée sur ordinateur (`claude/design-fusion`)

**Revue (6 points)** : aucune fonction perdue — recherche et période dans le menu
« Outils » de Ventes ; Factures dans « Documents et réglages » ; « Déclaration URSSAF »
en lien sur l'encart de Compta ; sur chaque carte Colis, « … » ouvre « Marquer imprimé /
Suivre / Colis fait » ; « … » de l'en-tête Colis ouvre Emballer, Tout générer, imprimante.
Relier / Poser N° en pilule seulement quand il le faut. Ventes « à expédier » : puce
transporteur + Imprimer (ou Générer) sur une rangée, « Déposé » après ; titre court + taille
sur la ligne N°/site. « Vendus ailleurs » en carte À faire.

**Publications vérifiées** (retrait de la grille de Ma journée, `JOURNEE_AVEC_WIDGETS =
false`) : `vrm_benefice_jours` et `vinted_urssaf_mois` sont écrites par les effets de
Comptabilité, `widget_stats` par la coque — aucune ne vivait dans la grille.

**Bancs Ma journée réalignés** (journee-chiffres, benefice-journee, chiffres-croises,
journee-mieux, vendu-recu, journee-premium, journee-widgets, demo-bulles) : l'affichage
retiré est noté « retiré à la demande de Julien, 2 nov. 22 h » ; les CHIFFRES restent jugés
(vendu du jour sur la tête, vendu du mois sur la carte de Ventes, bénéfice = Comptabilité,
reçu et cotisations sur Compta).
⚠️ `chiffres-croises` garde UN rouge, **déjà rouge sur `main`** (mesuré sur
`git archive origin/main`, banc de main) : Statistiques (`data-dash-stat="caMois"`) ne pose
pas de montant dans ce jeu de données (`liveStatsVus.caMois` = null) alors que Ventes et
Comptabilité disent 228,30 €. Hors du chantier de style — à regarder à part.

**Cas extrêmes** (Julien, 3 nov. : « tout doit être parfait, regarde tous les cas de figure
du monde ») : `design-fusion` prend `FUSION_JEU` = base · vide (0 vente) · une · deux-cents
· longs (titres de 120 caractères) · gros (montants à 5 chiffres) · passu (ventes,
transactions et bordereaux en 503). Sur chaque jeu, 4 écrans × 390/1512 × clair/sombre :
pas de débordement, gestes 44 px, jamais « encaissé », pas de violet, **aucun montant
rogné**, et en « passu » aucune carte ne dit « 0 € ». Corrigé en route :
- « 35 211,9… » sur la carte du mois : `CarteMois` réduit la taille du grand chiffre pixel
  par pixel jusqu'à ce qu'il tienne (plancher 22 px), mesuré, recalculé au redimensionnement ;
- « Vérifications » sous la liste des ventes (4 composants, 3 retraits, 3 hauteurs de
  chevron) : une liste groupée façon Réglages ; « 1 comptes » → « 1 compte » ;
- « Outils » de Ventes : la pilule des filtres voisins (était un carré gris décalé) ;
- bénéfice du mois sur une partie des ventes : plus de « ≥ » (une vente au prix d'achat
  inconnu peut être à perte, ce n'est pas un plancher) — « Bénéfice brut du mois » et la
  couverture « · 1 sur 3 » à côté ;
- sombre : la page était #0e0e0d entourée de bandes #000 (règle Vitrine plus forte) — un
  seul fond.

**Ma journée sur ordinateur** (Julien, 3 nov. 07 h 47, capture : « j'aime pas trop cet
endroit » — ligne coupée sous la barre collée, bloc Urgent + 4 tuiles vides + longue liste,
« paires », jargon) : la maquette FusionJournee à 720 px, centrée ; pas de bloc Urgent ni
de tuiles (l'urgent = pastille ambre dans la liste) ; mots courts par
`src/design/tacheCourte.js` (« 2 annonces à retirer de Leboncoin · N°18, N°23 · vendus sur
Vinted », « Vente Vestiaire à envoyer », « 5 articles pour eBay », « 3 e-mails à trier »,
« paire(s) » → « article(s) ») — la phrase entière reste dans l'infobulle et le nom du
bouton, aucun compteur ni cible ne change (`scripts/audit-journee-court.cjs`, 47 contrôles,
rouge sur main et par mutation). La barre de recherche collée prend le fond de la page,
voilée et floutée, avec un filet : le texte qui défile dessous n'est plus tranché sur une
bande blanche (partout sur ordinateur). Banc : `design-fusion` vérifie à 1512 clair et
sombre une colonne ≤ 760 px centrée, aucune tuile ni bloc Urgent, jamais « paire », la
barre au fond de la page.
⚠️ Le jeu du banc ne fabrique pas encore les sources de la capture de Julien (Leboncoin à
retirer, Vestiaire, agent eBay, e-mails mis de côté) : la forme courte est prouvée par
l'audit, la mise en page par le banc avec les gestes du jeu de base.

### 3 nov. — Critique complète (coordinateur), points traités sur les 4 écrans Fusion

Rapport : `scratchpad/critique/RAPPORT.md` (hors dépôt). Traités ici :
- **#2** Téléphone : sur Ma journée, Ventes, Colis et Compta, la barre du haut ne redit plus le
  titre (ni tuile logo, ni titre centré) ; icônes seules, sur le fond de l'écran (le noir de la
  tête sur Ma journée). **« Compta » partout** (colonne, menu Plus, titre) ; `tous-boutons`,
  `compta-simple`, `menu-range`, `mobile`, `revendeurs`, `annonces-ventes-brouillon` suivent.
- **#3** Leboncoin et eBay : `KpiVentes` rend la carte sombre (`CarteMois`) avec les MÊMES valeurs
  et attributs (`data-kpi`), « — » quand ce n'est pas lu ; les ventes Leboncoin portent la frise
  (`friseVenteLue` : « Postée » = expédiée, « Livrée »/« Payée » = finalisée, lu par l'extension).
  Reste : la frise sur les lignes eBay et Vestiaire (statuts à projeter un par un).
- **#5** Une carte de vente = deux commandes (puce + bordereau) ; « Prix d'achat », « Relier un
  achat », « Déposé », « sur Vinted » derrière « … » (comme Colis) ; l'état sous le titre ne redit
  plus la frise (seule l'urgence « À expédier ») ; transporteur pas lu ⇒ pas de puce, le bouton
  prend la rangée.
- **#6** Le récapitulatif porte LA frise de la ligne (`RecapFrise` → `Frise.jsx`, 4 étapes, mêmes
  mots) ; « Bordereau reçu le … » devient une ligne de détail. `recap-vente` relit les 4 segments
  sous les noms de `friseVente` (même règle jugée).
- **#10** Sombre : fond #000 (la règle Vitrine `:root[data-theme=dark] .vrm-main` gagnait), cartes
  #1C1C1E, filet clair autour des cartes sombres, pastilles #3A3A3C (plus de carré blanc pur).
- **#11** Ma journée : pastilles 42/13/800 17 — ambre = dû aujourd'hui, encre, gris #c7c7cc pour
  « à saisir » ; le titre ne redit plus le nombre de la pastille (`titreSansNombre`, audité) ;
  URSSAF au même gabarit (« Noter » en pilule, la phrase en infobulle) ; « Vendus ailleurs » 600.
- **#12** Courbe : rien sous 3 points (2 points faisaient un trait plat sur un bloc).
- **#13** Ordinateur : les 4 écrans dans une colonne de 760 px centrée ; plus d'en-têtes de
  colonnes sur Ventes ; étiquettes 13 px, frise 12 px (11 au téléphone).
- **#15** (Colis seulement) le groupe « Transporteur pas lu » s'appelle « Autres ».

Non faits ici (annoncés pour le chantier suivant) : palette globale (#1), phrases des autres
écrans (#4), pastilles de site (#8), échelle typographique globale (#9), autres écrans.

**Fin du 3 nov. (fusion de main « bénéfice unique » comprise)** : la tête de Ma journée, la carte
Compta et la ligne de Ventes suivent `chiffreBenefice` (« — » si pas su ; « Bénéfice brut du mois »
retiré) ; les barres des 6 mois de Compta disent « bénéfice brut ». Trouvé en route : au téléphone, le
menu « Outils » de Ventes (recherche, période) tombait sous la règle qui range la barre — corrigé.
Rouges connus, **déjà rouges sur `main`** (mesurés sur `git archive origin/main`) : `chiffres-croises`
(1) et `vendu-recu` (10) — Statistiques ne pose pas son montant du mois dans ces jeux ;
`demo-bulles` (boutons de la visite à 43 px) ; `mobile` (s'arrête plus loin sur main, au menu Colis).
Restent rouges ici : `mobile` à l'étape « 7 jours » de la période dans « Outils », `compta-simple` E
(saisie de dépense pendant que le nuage est retenu, 2), `annonces-ventes-brouillon` (16 rouges sur main,
quelques-uns de plus ici, écrans Annonces/Messages surtout).

### 3 nov. — « À faire » en photos, Colis en trois onglets, « À retirer » propre (`claude/journee-photos`)

Julien (09 h 49, capture de Ma journée) : « les couleurs… j'aime pas trop ; il faut que ce soit les PHOTOS en
tout petit — s'il y en a plusieurs, des photos SUPERPOSÉES » ; « je veux des colis ENVOYÉS, et dans un autre
onglet ; Vestiaire : tout va être ensemble » ; puis (10 h 19 / 10 h 23 / 10 h 27) sur Colis → À retirer :
« beaucoup trop brouillon », « tout doit être parfait », « sélectionner une ville ».

- **Ma journée** : la pastille chiffrée colorée devient une vignette (`src/design/PileVignettes.jsx`, 44 px,
  rayon 10) ; plusieurs articles ⇒ pile de 2-3 décalées + « +k » neutre ; sans photo, tuile neutre + icône.
  Les photos sont posées par l'écran, PAR IDENTITÉ (`photosCase` : la vente/achat/conversation/annonce
  elle-même, `cmdParColis` pour un colis d'e-mail, txId Leboncoin, vente Vestiaire ; jobs : `photos` des
  mêmes listes ; « à retirer de Leboncoin » : l'annonce `lbcId`, sinon la fiche N° de l'annonce Vinted). Le
  titre reprend le nombre (« 5 colis à poster ») ; urgence = sous-ligne ambre ou point ambre ; un seul fond de
  carte ; pilules neutres, bleu seulement sur « Imprimer » ; « Vendus ailleurs » au même gabarit. La carte
  « Vente Vestiaire à envoyer » n'est plus redite (déjà dans « N colis à poster »). `titreSansNombre` reste
  exporté mais n'est plus appelé (audit-journee-court §6 à réaligner si besoin).
- **Colis** : « À envoyer · N / Envoyés · N / À retirer · N ». À envoyer : Vinted, Vestiaire (`CarteColisVc`,
  même rond, « … », frise), eBay et Leboncoin (`CarteColisSite`) dans UNE liste rangée par transporteur ; plus
  de bloc eBay ni « Ventes Vestiaire à envoyer » séparé. Envoyés (`listeEnvoyes`) : l'ancien « Partis » (Vinted,
  45 j) + cochés « Colis fait » + Vestiaire faits + Leboncoin en livraison, frise ne cochant que le prouvé ;
  attributs `data-colis-partis`/`data-parti`/`data-annuler-poste` gardés. eBay expédiés : pas de liste lue.
- **À retirer** (`ColonneRetirer fusion`, src/CarteRelais.jsx) : carte sombre « N colis à retirer » (dernier
  jour · avec code · à vérifier) ; puces « N en route » (liste au toucher, `groupesRelais.sansRelais`) et
  « N comptes à relire » ; sélecteur de ville (CP + ville LUS dans l'adresse, `villesDesPoints`, choix mémorisé
  `vrm_retirer_ville`, la carte sombre suit) ; une carte par point, une ligne par colis (vignette, titre,
  échéance en puce : « dernier jour » ambre / « jusqu'au jj/mm » / rien si inconnue, « Code » ou « Code à
  venir », « J'ai retiré ») ; détail au toucher ; « Lieu à confirmer » gris à la fin ; « À vérifier · N » replié,
  statut en puce (« Fin d'instance » ⇒ « Retour à l'expéditeur ? ») ; repartis = « Remboursement à vérifier ·
  19,64 € » + « Ouvrir » ; plus de bandeaux (fraîcheur, achats relus, suivi Vinted, réception e-mails) ;
  « Suivre un colis par son n° » dans le « … » de Colis ; attribution de carte en tout petit DANS la carte.
- **Preuves** : bancs `journee-photos` (Ma journée + Colis, jeux base · zero · un · trente · sansphoto, mutation
  `JP_MUTATION=titre` ⇒ rouge, rouge sur origin/main) et `colis-retirer-propre` (le cas de Julien inventé, jeux
  base · zero · un · neuf · trente, rouge sur origin/main 14/25).
### 3 nov. — La carte sombre réglable PAR PAGE (branche `claude/carte-stats`)

Julien, 3 nov. 09 h 54 : « je veux l'onglet avec les statistiques, mais qu'il soit réglable sur
chaque page comme il est déjà là, mais modifiable en fonction de ce qu'on a sélectionné » ;
« je veux juste le CA, le bénéfice etc. dans cette case sombre sur chaque onglet ».

**Fait** :
- `src/design/carteChiffres.js` (pur) : le CATALOGUE (CA vendu, nombre de ventes, panier moyen 30 j,
  reçu, bénéfice, bénéfice brut, à déclarer, URSSAF, ventes finalisées, à poster, à retirer, argent en
  attente, disponible, annonces en ligne, qui dorment), ce que chacun SUIT (site, compte, période), le
  DÉFAUT de chaque page (maquettes Fusion), le réglage rangé `vrm_carte_stats` (`{v:1, pages:{page:{g,c}}}`,
  synchronisé dans `main`, rattrapé par `onCloudReady`), le PÉRIMÈTRE (« Novembre · Vinted · Bruno »),
  et `valeursCarte` : chaque valeur TIRÉE DE SA RÈGLE, passée par l'app (`REGLES_CARTE`) —
  `bilanLignes` (sortie de `bilanVentes` de Ventes, la même fonction) sur les lignes de `ventesFaites`
  de la coque (`liveStatsVus.venduLignes`), `rythmeVendu` (panier), `beneficeDe` (sortie de
  `useBeneficeCalcul` : la lecture de Compta) + `chiffreBenefice`/`chiffreBrut`, `beneficeDesJours`,
  les publications `vrm_colis_aposter` (par site), `vrm_colis_retirer`, `vinted_urssaf_mois` (le reçu,
  lu comme le widget `recuDuMoisPublie`), `vrm_paires_dorment`, le porte-monnaie et les annonces de
  liveStats. Trois états : `null` = « — » ; `partiel` = « au moins » + manque NOMMÉ (jamais « au moins
  0 ») ; `hors` = pas de sens pour la sélection (bénéfice, URSSAF, reçu par site ; un compte Vinted sur
  eBay) ⇒ « — » et pas proposé dans la feuille.
- `src/design/CarteStats.jsx` : la carte (`CarteMois`, + `action`, `nu`, `grandAttrs`), « Modifier »
  (44 px, en haut à droite) ⇒ feuille en portail (`FermeAuRetour`) : 4 places (grand, cases 1-3), la
  liste des chiffres proposés avec leur valeur, la période du chiffre quand la page n'a pas de filtre
  de période, « Par défaut », « OK ». Chaque choix est rangé tout de suite. Le même chiffre à la même
  période n'est jamais deux fois sur la carte (échange des places).
- Branchement (App.jsx, `CarteStatsApp`, contexte `LiveStatsCarte`) : Ma journée (dans la tête, nue :
  vendu aujourd'hui · bénéfice du mois · vendu du mois · reçu du mois), Ventes Vinted (vendu du mois
  Vinted · à poster · en route · à payer ; la plage du calendrier « Outils » l'emporte), Ventes tous les
  sites, Leboncoin et eBay (`KpiVentes` : ses trois cases deviennent les cases PROPRES de la page,
  mêmes `data-kpi` ; périmètre « Depuis le début »), Vestiaire, Colis (le site choisi en tête),
  Compta (dans la carte « Ce que tu as gagné », la période du segment l'emporte), Annonces et Achats
  (Vinted). La bande « CA finalisé · Disponible · En attente » de l'espace Vinted ne redit plus ces
  montants (§7) : ils se choisissent dans la carte. Attributs gardés sur LEUR chiffre :
  `data-fu-vendu-mois`, `data-fu-vendu-jour`, `data-journee-benef…`, `data-compta-chiffre="gagne"`.
- Statistiques : PAS de carte (l'écran EST les statistiques, ses tuiles et sa période ; une carte
  redirait ses nombres).

**Écarts dits** : « Vendu » de la carte de Ventes · Vinted est maintenant VINTED seul (avant : toutes
plateformes sous l'onglet Vinted) — c'est la sélection. Les bancs qui lisent `data-fu-vendu-mois` sur
un jeu multi-sites liront le vendu Vinted. Messages et Favoris ne sont pas au catalogue : aucune
source publiée hors de leur écran (trois règles de non-lus coexistent, un chiffre ici pourrait
contredire Messages).

**Preuves** : `scripts/audit-carte-chiffres.cjs` (203 contrôles : chaque chiffre × site × compte ×
période = la règle propriétaire ET le calcul à la main ; « — » sans source ; réglage ; branchement
lu dans le code). Mutations rouges : `site` 44, `recalc` 73, `zero` 3, `benef` 5, `recu` 1, `compte` 18,
`aumoins` 1. Sur `origin/main` : rouge (module et `bilanLignes`/`beneficeDe` absents). Banc
`scripts/bancs/carte-stats.cjs` (390 tactile clair/sombre, 1512) : Vinted 257 € → tous les sites 297 €
→ Leboncoin 40 €, périmètre qui suit, feuille (portail, 44 px, pas de bénéfice sur Vinted seul),
réglage gardé au rechargement, Colis au défaut.

### 3 nov. — Fusion sur TOUTE l'app (`claude/fusion-app`, critique #1, #2, #4, #7, #8, #9, #14, #15)

Julien a choisi « Fusion carte sombre » ; seuls quatre écrans la portaient (rapport de critique du
3 nov., hors dépôt). Ce chantier l'étend à toute l'app, SANS changer une règle (chiffres, identité,
numéros, e-mails) et sans ajouter un mot.

- **#1 Une palette** : `src/themeMineral.js` = les valeurs Fusion (fond #F2F2F7, cartes #FFF, encre
  #1D1D1F, gris #6E6E73 ; sombre #000/#1C1C1E/#2C2C2E). Accent du TEXTE #0066CC en clair (5,3:1 sur le
  fond gris ; #0071E3 reste l'aplat `--fu-bleu`), #409CFF en sombre avec texte NOIR dessus (le blanc sur
  #0A84FF tombait à 3,6:1). Deux passes de remplacement (gris chauds Vitrine, gris « pétrole », ambres
  #A15C00/#9A4A00/#C25400 → #B25000, anciens bleus) dans `src/` — sauf facture PDF, Stock 3D, Studio
  photo, carte des relais, logos des transporteurs. Bouton secondaire = remplissage d'iOS
  `rgba(118,118,128,.12)`, lisible sur blanc ET sur le gris.
- **#2 Un nom par écran** : au téléphone la barre du haut n'a plus ni logo ni titre centré, sur TOUS les
  écrans ; le grand titre reste partout (il était caché quand il « doublait » la barre) ; Stock et
  Communauté reçoivent un titre ; « Paramètres » est un titre 34/800.
- **#4 Textes** : phrases d'écran (Annonces, Messages, Paramètres) retirées (`src/phrasesEcran.js`) ;
  Vestiaire (Photoroom : coût/usages derrière « Coût et aide », « Mettre en vente » sans paragraphe),
  eBay (états vides = une ligne + « Relier eBay »), Statistiques (définitions retirées, manques gardés),
  Paramètres (2ᵉ ligne des réglages retirée, une alerte reste), Stock, Messages Vestiaire, Colis eBay,
  Leboncoin, Communauté, états vides « Aucun compte Vinted lié » + « Relier un compte ». Raisons
  d'extension raccourcies (« Depuis ton ordinateur », « Extension VRM pas détectée dans ce navigateur »).
- **#7** Annonces : « Offres automatiques » et « Annonces à compléter » dans « Outils » (…), astuce
  retirée, « Stock et ajustements » / « Publier aussi ailleurs » SOUS la grille, une rangée recherche ·
  tri · Republier (icône) · … ; Messages : ni « Chiffres », ni « À faire aujourd'hui », « Comptes
  Vinted » sous la liste.
- **#8** Le sélecteur de site = contrôle segmenté iOS (une rangée, 44 px, actif blanc / #636366 en
  sombre, « Tous » au lieu de « Tous les sites », nom complet en `aria-label`).
- **#9** `src/design/jetons.css` (chargé en dernier) : échelle fermée 11·12·13·15·17·20·22·28·34
  (+38/44), graisses 400–800, rayons 6·12·14·20·24·999, cartes blanches r20, segmentés, filtres,
  menus, colonne 760 px pour les écrans de lecture sur ordinateur (`data-ecran` sur `<main>`).
  `scripts/fusion-echelle.mjs` ramène les valeurs écrites sur l'échelle (`--verifier` en contrôle).
- **#14/#15** « paire » → « article » (Stock, Statistiques, eBay agent + notification, Republier,
  Vestiaire, Messages) ; « Transporteur inconnu », « Comptes Vinted · N à vérifier », « Données ·
  À vérifier », « N à vérifier sur Vinted », « Leboncoin (Leboncoin) » → « Leboncoin », « Pas lu »
  pour les lectures eBay ratées.
- **Finitions (coordinateur)** : « Modifier » de la tête de Ma journée en haut à droite (ligne du
  titre) ; cases de la carte en capitale initiale, « CA finalisé » → « Finalisé », libellé de case
  court (le détail en infobulle) ; plus de « Aucune vente finalisée ce mois-ci » sous la carte de Compta.
- **Laissés** : Messages → Favoris (chantier `claude/favoris-fusion`) ; Ma journée hors du bouton
  Modifier (autre chantier) ; textes réglementaires de Compta « Le détail » ; page publique ;
  « sans suivi Vinted relevé » de Colis → À retirer.

**Preuves** : banc `scripts/bancs/fusion-app.cjs` (F1 palette calculée ∈ jetons, F2 aucun texte de
l'inventaire, F3 un nom, F4 premier élément y < 300 — Annonces < 600 depuis la carte réglable —,
F5 cibles 44, F6 contraste, F7 débordement, F8 échelle, F9 segmenté, F10 erreurs ; 390 clair, 390
sombre, 1512) : **652 verts** ; rouge sur l'arbre d'avant et par mutation (`FUSION_MUTATION=1`,
jetons.css retiré : 21 rouges à 390 clair). Bancs suivis (note « retiré à la demande de Julien,
3 nov. ») : demo-bulles, photoroom-carte, vinted-ui, tout-generer, vendeur-neuf, transporteurs-logos,
ebay-agent, agent-ebay-push, audit-agent-ebay, brouillons-avancee, garage3d, vestiaire,
glisser-onglet, compta-claire, tests synchronisation-vinted.
### 3 nov. — Trois outils choisis par Julien (13 h 02) : « Ce qui rapporte le plus », « Articles qui dorment », recherche par la voix (branche `claude/stats-outils`)

**1. Statistiques → « Ce qui rapporte le plus »** (`src/ceQuiRapporte.js`, carte `src/design/CeQuiRapporte.jsx`,
style Fusion `src/design/outils-stats.css`) : classement segmenté Modèle · Marque · Taille · Compte · Site, sur les ventes
finalisées de la PÉRIODE choisie (`lp` de `StatsVitrine`) : bénéfice brut total (tri), moyen par article, marge, nombre
vendu, médiane du temps pour vendre dite en mots (« la moitié part en moins de 6 j » : `floor(médiane)+1`), couverture
« prix d'achat connus N/M » en tête et « n/N » sur la ligne ; toucher une ligne ⇒ ses articles (titre, date, compte, prix,
brut). Jamais « au moins » sur un brut ; groupe sans prix d'achat ⇒ « — ». Le **modèle** n'est qu'une statistique
(`modeleSur`) : catalogue fermé où chaque modèle porte ses marques ; marque lue sur l'annonce (Vinted `brand`, reliée par
la transaction) qui contredit ⇒ « Autres » ; numéro seul (« 550 ») sans New Balance lue ⇒ « Autres » ; mots entiers
(« air max 1 » n'est pas dans « air max 180 »). Mesuré en lecture seule sur la vraie base : `brand` et `size` sont des
chaînes sur 532/536 annonces, tailles variées (« XL », « M / 38 / 10 ») ; tout n'est pas chaussure ⇒ « article ».
Le relevé `vrm_stats_ventes` est désormais construit par `releveVentes` (déplacé tel quel du `useEffect` de Ventes, pour
être EXÉCUTÉ par l'audit) ; seul changement : le prix Vinted lu par `montantCommandeLu` (un prix illisible était 0 €,
il est `null` et le classement l'écarte, `ecartees`).
**2. Annonces → « Articles qui dorment »** (`src/quiDorment.js`, `src/design/QuiDorment.jsx`) : unifié avec la vue
existante « À relancer » / tri « En ligne depuis longtemps » (`annSort==='sleeping'`) — la liste remplace la grille dans
cette vue ; base `annBase` (règle « en ligne ») ; seuil 30/60/90 j (localStorage `vrm_qd_seuil`), mêmes bornes que
`stockQuiDort` de Statistiques ; le plus ancien d'abord ; vues/favoris s'ils sont lus ; « Agir » ⇒ Baisser le prix
(atelier Republier « modifier », article pré-choisi), Republier (« recréer »), Mettre sur Leboncoin (file + fiche
`FicheLbc` ouverte par `DEMANDE_LBC_FICHE`), Mettre sur eBay (`EbayPublier` ouvert sur l'article, `DEMANDE_EBAY_PAIRE`) ;
grisés avec la raison quand l'extension ne sait pas. Rien ne part tout seul. Statistiques → « Les articles qui dorment »
porte « Voir la liste » (`demanderVue('dorment')`). ⚠️ Trouvé : fermer une feuille PUIS changer de section dans le même
onglet faisait `history.back()` avant le rendu du nouvel écran ⇒ retour à Vinted 1 fois sur 2 ; ici on navigue d'abord
(la feuille se démonte avec l'écran). Le même motif existe ailleurs (ex. « Conversation » du récapitulatif de vente) : pas touché.
« Prix à baisser » de Ma journée reste une autre notion (vues sans favori), pas fusionnée.
**3. Recherche par la voix** (`src/rechercheVocale.js`) : le micro existant (`MicDictee`, Web Speech du navigateur,
`fr-FR`, aucun son envoyé par VRM) est posé dans la barre (ordinateur et téléphone, 44 px, `nu`) ; « numéro 124 »,
« N 124 », « cent vingt-quatre », « quatre-vingt-dix-sept » ⇒ 124/97 ; « B 125 », « bé 125 » ⇒ B125 ; sinon le texte.
Le bouton n'apparaît que si `SpeechRecognition` est une fonction, et disparaît si le micro est refusé (`not-allowed` ou
permission `denied`). La recherche du Stock passe aussi par `requeteDeLaVoix`.

**Preuves** : `audit-ce-qui-rapporte` (84 contrôles ; jeu fabriqué : deux comptes, 50 articles au même titre, achats
manquants, annulée, masquée, prix illisible, eBay en livres écarté par `ventesAutresBenefice` extraite d'App.jsx ;
12/12 mutations rouges ; rouge sur `origin/main`), `audit-qui-dorment` (4/4 mutations, 5 rouges sur main),
`audit-recherche-vocale` (37 cas, 6/6 mutations, 3 rouges sur main). Banc `scripts/bancs/outils-stats.cjs` (390 tactile
clair/sombre, 1512, fausse `SpeechRecognition`) : 109 verts, 12 rouges sur main. Non régressés : stats-vitrine,
carte-stats (81), audits stats-ventes, benefice-unique, carte-chiffres, coherence, icones, identite ; rouges identiques
à main : stats-detail (14), audit-chiffres, lectures, politique-hotes, vc-recon ; absents ici : `@babel/parser`,
`fast-xml-parser`, Postgres.
**Reste** : « Les modèles qui partent vite » groupe encore par `extractModel` (pas le modèle sûr) ; le catalogue de
modèles est court (à enrichir sur ses ventes réelles).
**3 nov., après revue (13 h)** — fusion de main (carte sombre réglable `CarteStatsApp` gardée sur Colis/Ma journée ;
sur « À retirer » la carte dit les colis à retirer) ; « Bénéfice du mois 0 € » venait d'une base d'avant
`benefice-urssaf` : la fusion rend « — » (`chiffreBenefice`). **« À retirer » en SECTIONS** (Julien, 13 h 02 :
« tu dois mieux SÉPARER ») : « À retirer aujourd'hui » (jours ≤ 0, ambre discret) · « Prêts à retirer » (code ou
QR, par point) · « Code à venir » · « Lieu à confirmer » · « À vérifier » (replié) · « En route » (replié, à la fin)
· « Argent à vérifier » (repartis) ; 28 px d'air ; chaque colis une fois (`sectionDuColis`, priorité aujourd'hui >
prêts > code à venir > lieu > à vérifier) ; la carte (plan) au-dessus du sélecteur de ville. Titre d'une ligne :
l'achat relié par identité, sinon `artTitle` (« Ton achat t'attend… », `source:'vinted-commande'`), sinon le n°
court « n°…8456 ». Bancs réécrits pour la nouvelle mise en page (règles et compteurs gardés) : `colis-colonnes`,
`postes`, `poste-sans-depart`, `fluidite`, `vestiaire-parite`, `retrait-autre-ville`, `transporteurs-logos` ;
`audit-journee-court` §6 : le titre GARDE son nombre (`titreSansNombre` n'est plus appelé).
### LE CYCLE D'UN ARTICLE : « N°x SUPPRIMÉ DE VINTED », PROPOSITIONS eBAY/LEBONCOIN, RETRAIT eBAY APRÈS UNE VENTE AILLEURS (3 novembre, branche `claude/cycle-article`)
Julien, 3 nov. 9 h 40 : il craint « plein de cas où il peut y avoir une ambiguïté et des erreurs
avec les articles ». Décisions (rapportées par la session qui pilote) et ce qui est fait :
- **Mesuré (lecture seule, sa base)** : 505 fiches numérotées, **263 absentes** de tout dressing
  lu, dont **211 au N° d'archive (B…)** sans transaction rangée (vendues avant les captures) ;
  10 suppressions vues en 2xx par l'extension, **toutes faites par Republier** (coffre
  `versBrouillon`) ; **0** supprimée hors VRM sans vente aujourd'hui. Lectures : 47 annonces
  en ligne, 7 masquées, 8 comptes. Retrait eBay automatique : **ALLUMÉ**. Ventes Leboncoin :
  16, liste relue le **22 oct.** (périmée pour le retrait automatique, 48 h). Ventes Vestiaire : 1.
  ⇒ Une règle « absente et pas vendue ⇒ question » aurait posé ~230 questions fausses le premier
  matin : une absence ne compte que si VRM a **VU** l'annonce en ligne avant (registre synchronisé
  `vrm_vus_en_ligne`, tenu sur les lectures COMPLÈTES et fraîches, `majVusEnLigne`) ou si
  l'extension a vu la suppression (2xx). Le registre démarre vide : les suppressions passées ne
  sont jamais demandées.
- **1. Supprimé de Vinted sans preuve de vente** (`src/cycleArticle.js`, `etatCycle`, PUR) :
  vendu prouvé (toutes plateformes, par identité) AVANT « en ligne » (Vinted ne ferme pas
  toujours une annonce vendue) → en ligne / masquée / à confirmer → republié (même N°, même
  fichier photo, table de recréation, sur n'importe quel compte : le N° suit, aucune question) →
  retour remis en stock / retour en cours → « Toujours chez moi » → retiré par VRM (Republier,
  coffre `versBrouillon` : jamais de question) → lecture COMPLÈTE de moins de 24 h exigée → vu en
  ligne puis absent ⇒ **« à demander »**. Toute lecture ratée ⇒ « pas su », aucune carte.
  Sans réponse l'article reste **chez lui** (`chezLui`). Ma journée : une carte par article
  (`data-job="supprime-vinted"`, photo, « N°x supprimé de Vinted », titre de l'article, trois
  pilules 44 px **Toujours chez moi · Vendu en main propre · Je m'en sépare**, aucun texte
  explicatif). Calcul dans la coque (`setCycleCartes`) : d'abord sur les lectures en mémoire ;
  les lectures lourdes (preuves, recréations, coffre, ventes eBay/Leboncoin/Vestiaire) ne partent
  que s'il reste une question. Réponses (son clic seul) : `vrm_cycle_decisions[id]` ;
  « Vendu en main propre » demande le montant (`montantSaisi`, jamais deviné) et marque l'annonce
  « vendue à la main » (`vinted_annonces_vendues`, le mécanisme existant) ; « Je m'en sépare »
  confirme puis déclare l'article parti (`vinted_pairs_lost`, par identité, `cleDeclarationPartie`).
  ⚠️ **Le montant d'une vente en main propre N'ENTRE PAS dans le CA ni l'URSSAF** : aucune règle
  existante de vente manuelle chiffrée (mesuré : `ventesFaites`/`ventesDeclarables` ne lisent que
  Vinted, Leboncoin, eBay, Vestiaire) — il est gardé dans la décision, à brancher quand Julien
  aura dit comment il la déclare (c'est une recette).
- **2. Ce que VRM propose pour eBay / Leboncoin** (`src/propositionsSites.js`, corrigé par
  Julien à 9 h 45 : « je ne vois pas comment tu peux me proposer des paires en stock mais pas en
  ligne si je n'ai pas fait de photo sur Vinted ») : (a) EN LIGNE sur Vinted + (b) supprimé et
  « Toujours chez moi » (photos et fiche de sa dernière annonce lue). Exclus : déjà sur ce site,
  vendu, « Je m'en sépare », « Vendu en main propre », lecture incertaine ; sans photo ni fiche :
  jamais. Branché sur l'**agent eBay** (`propositionAgent` reçoit `chezMoi`) et la liste des
  paires eBay (`useEbayPaires` ajoute les « chez moi » depuis la fiche, `vinted_item_details`,
  le coffre). ⚠️ **Leboncoin (b) n'est PAS branché** : la file Leboncoin est calculée par
  l'extension (`buildLbcData`, annonces en ligne seulement) et la publication part de cette file
  — il faut une version d'extension (lire `vrm_cycle_decisions`, construire l'annonce depuis le
  coffre). (a) est déjà la règle de Leboncoin.
- **3. Vendu sur un site ⇒ annonces des autres sites** : le retrait automatique d'eBay ne
  couvrait QUE les ventes Vinted. `src/retraitAilleurs.js` (`retraitsEbayAutoAilleursPermis`,
  la même rigueur) : vente Leboncoin (vendeur, pas annulée, annonce reliée par identité) ou
  Vestiaire (N° de l'annonce Vestiaire), aucune vente annulée de ce N°, jamais revenue, liste
  relue < 48 h, N° porté par un seul article, eBay publiée AVANT la vente, pas déjà terminée.
  Branché dans le passage de la coque (`passageRetraitEbayAuto({ ventes, ailleurs })`) ; la route
  `api/ebay.js` range le site dans le journal (`ou`), l'écran eBay dit « vendue sur Leboncoin ».
  Leboncoin et Vinted restent sur SON clic (§3) : la carte « à retirer de Leboncoin » de Ma
  journée porte maintenant **« Supprimer »** (= « Supprimer de Leboncoin », confirmé, une annonce
  à la fois, arrêt au premier doute) quand l'extension de ce Chrome sait (`lbcSupprime`) et que
  l'annonce est désignée par identité (vendue sur Vinted, eBay ou Vestiaire).
- **Cas ambigus et règle** (tous exécutés par `audit-cycle-article.cjs`) : C1 republiée avec
  d'autres photos ⇒ le N° suit (reprise / table de recréation), illisible ⇒ pas su ; C2 republiée
  sur un autre compte ⇒ republiée si même fichier photo ou même N°, **sinon on demande** (aucune
  identité, jamais le titre — limite connue : le nouvel article prendra un N° neuf) ; C3 masquée ⇒
  jamais « supprimée » ; C4 lecture partielle, de plus de 24 h, absente, « à confirmer », ventes
  illisibles ⇒ pas su ; C5 vendue Vinted + Leboncoin ⇒ « vendue » (l'alerte rouge de double vente
  existante n'est pas touchée) ; C6 vente annulée/retour ⇒ « revenue », remis en stock ⇒ chez lui ;
  C7 50 articles identiques, un supprimé ⇒ UNE carte, la sienne ; C8 vente Vestiaire sans N°
  commun ⇒ on demande (et aucun retrait eBay automatique) ; C9 sur eBay puis supprimé de Vinted
  ⇒ on demande, « chez moi » ⇒ pas reproposé à eBay ; C10 achat retourné après mise en ligne ⇒
  on demande, « Je m'en sépare ».
- **Preuves** : `audit-cycle-article.cjs` **56 contrôles**, `--prouve` : **56 rouges sur
  origin/main**, **16/16 mutations** attrapées. Banc `cycle-supprime.cjs` (390 tactile clair +
  1512 sombre) : une carte (N°12) parmi 9 cas, 3 pilules 44 px, « Toujours chez moi » range la
  réponse sans vendre ni sortir l'article ; **18 verts** ; `CYCLE_MUTATION=1` (vente de 7004 non
  servie) ⇒ rouge. Captures regardées. Voisins verts : identite, numeros-vestiaire,
  vestiaire-partout, benefice-unique, agent-ebay (77), coherence, places, supprimees, enligne,
  journee-court, masquees-numeros, fusion-nuage, ebay-deja-vendue, preuve-vente, donnees-ecrans,
  icones ; banc design-fusion (Ma journée) 40 verts. **Pas lancés ici** : `audit-ebay-retrait-auto`
  (@babel/parser absent) et `audit-ebay-route` (fast-xml-parser absent). Le bouton « Supprimer »
  de la carte Leboncoin n'a pas de banc (il faut simuler l'extension).
- **Geste de Julien** : confirmer (1) l'interprétation des propositions (corrigée à 9 h 45),
  (2) comment déclarer une vente en main propre (CA/URSSAF), (3) s'il veut (b) sur Leboncoin
  (version d'extension), (4) garder le retrait eBay automatique ALLUMÉ maintenant qu'il couvre
  Leboncoin et Vestiaire ; ouvrir « Mes transactions » Leboncoin pour rafraîchir la liste.

### 3 nov. (après-midi) — Le calendrier de la carte (Julien : « fais un calendrier »)

Sur la feuille « Modifier » de la carte sombre, la rangée « Aujourd'hui · Semaine · Mois · Trimestre ·
Année » était coupée en hauteur et défilait de côté. Pour un chiffre qui se calcule sur des dates
libres (`PLAGE_IDS` : CA vendu, nombre de ventes, bénéfice brut, ventes finalisées), la période se
choisit maintenant dans LE calendrier de l'app (`ChoixPeriode`, celui de Ventes/Achats/Statistiques,
nouvelle option `raccourcis` = `raccourcisCarte` : Aujourd'hui · Cette semaine · Ce mois · Mois dernier ·
Ce trimestre · Cette année, + plage libre) ; un bouton pleine largeur « Novembre ▾ ». Un raccourci qui
est une période nommée redevient ce mot (calculé par `debutPeriode`) ; sinon la place garde
`{ de, a, label }` (bornes [de, a) en jours entiers, `etiquettePlage` : « 30 oct.–1 nov. »), qui se lit
en tête de carte. Un chiffre qui ne se calcule pas sur une plage (bénéfice, à déclarer, URSSAF…) garde
ses seules périodes en contrôle segmenté, et une plage posée sur lui rend « — » (`valeurChiffre`),
jamais un faux total ; `reglageDePage` ne la garde pas. Le calendrier passe au-dessus de la feuille
(portail, z-index). Finitions : « Modifier » de la tête de Ma journée en haut à droite ; cases en
capitale initiale ; « CA finalisé » → « Finalisé » ; détail des cases en infobulle ; plus de « Aucune
vente finalisée ce mois-ci » sous la carte de Compta.
Preuves : `carte-stats` D (plage du 30 oct. au 1er nov. = 3 ventes à la main, étiquette, rangement,
retour à « Ce mois ») ; `audit-carte-chiffres` +5 (rouges sur main : bénéfice sur plage de la place,
plage gardée au réglage).
### LES QUATRE OUTILS DES ANNONCES : PRIX PARTOUT, DUPLIQUER, HISTOIRE, MODÈLES (3 novembre, branche `claude/annonces-outils`)
Choix de Julien (3 nov.), dans cet ordre, style Fusion, sans texte explicatif.
- **Mesuré (lecture seule)** : fiches `vinted_annonce_numeros` = 505, toutes avec `numberedAt` ;
  `recreeAt/recreeDe` 7, `repriseAt` 17, `min` (prix mini des offres) 13, `buyFromId` 8 ; coffres
  (`coffre_{uid}_{id}`, 762) portent `firstSavedAt`, `brand`, `etat`, `desc` ; 927 conversations portent
  `transaction.item_id`, les offres sont des messages `offer_request_message` (`entity.price`,
  `status_title`, `user_id`, `created_at_ts`) ; reçus d'achat `email_invoice_tx{n°}` ; `lbc_listings`
  (184 actives, prix en euros, `ref`, `url`) ; `vc_listings` (statut `published`, `prix.valeur`) ;
  `vinted_prix_historique` (prix changés par Republier, par annonce). Aucune date de publication
  Vinted dans les annonces lues : la mise en ligne est datée par la PREMIÈRE sauvegarde coffre
  (« Vue en ligne »), sinon sans date.
- **1. Prix partout** (`src/prixPartout.js`, `src/PrixPartout.jsx`) : fiche d'un N° (ou carte d'annonce
  → « Changer le prix », événement `vrm:prix-partout`) ⇒ feuille : nouveau prix (`prixTape`, la règle
  de `prixLu`), une case par site où CE N° est en ligne PAR IDENTITÉ (Vinted : la fiche en ligne de
  `toutSurLeNumero`, jamais masquée ni « à confirmer » ; eBay : SKU `VRM-{n°}` ; Leboncoin : lien posé
  ou référence VRM — jamais le « nXX » d'un titre ; Vestiaire : lien, `ref` VRM ou N° du produit, deux
  qui se contredisent ⇒ personne), état après envoi (Fait · Refusé + raison · Pas sûr · À faire sur le
  site + « Ouvrir »). Envois (`envoisPrix`, appelés seulement par « Appliquer », sites cochés, un par
  un) : eBay = route `revise` avec `confirme:true` et `prixVu` (trois issues, `resultatReviseEbay`) ;
  Vinted = commande existante `republierVinted` (PUT en place, confirmée, capacité `republiermodif`
  5.247.0 ; sinon « À faire sur le site »). **Leboncoin et Vestiaire : aucune capacité prouvée pour
  changer un prix ⇒ toujours « À faire sur le site »** (Vestiaire : pas d'URL d'article lue, le lien
  ouvre Vestiaire). Aucune version d'extension neuve : la forme d'une modification Leboncoin/Vestiaire
  n'a jamais été mesurée — à mesurer sur SON geste avant de proposer `lbcprix`/`vcprix` (5.318+).
  Le prix mini (`min`) n'est jamais changé : s'il dépasse le nouveau prix, une ligne ambre le dit.
  Journal `vrm_prix_journal` (synchronisé, sites FAITS seulement) pour l'histoire.
- **2. Dupliquer** (`src/dupliquerFiche.js`, `dupliquerNumero` dans App.jsx) : N° neuf par le VRAI
  `prochainLibre` sur tous les numéros servis (pool, fiches, ventes corrigées, liens Leboncoin,
  Vestiaire, fiches neuves, **réservations `panel_num_reserves` — illisibles ⇒ rien**), version de
  numérotation vérifiée, pool écrit AVANT la fiche ; copie en LISTE BLANCHE (titre, marque, taille,
  état, description, prix ; aucune photo, aucun identifiant d'annonce/transaction/SKU, ni compte, ni
  prix d'achat, ni prix mini). Rangée dans `vrm_fiches_neuves` (synchronisée) ; Annonces → « À
  publier » (N°, titre, « photos à prendre », Copier le texte, Retirer — le N° reste servi) ; sort de
  la liste quand une annonce porte son N°. ⚠️ Limite : la page de dépôt Vinted réserve SON numéro
  (5.201) ; pour garder celui de la copie, il faut le poser à la main sur l'annonce publiée.
- **3. Histoire** (`src/histoireArticle.js`, rendue par `FichePaire`) : achat (+ reçu rangé / pas de
  reçu / pas lu) → numéroté (`numberedAt`) → rangée → mises en ligne (coffre, republication
  `recreeAt`, eBay `depuis`, Leboncoin/Vestiaire par identité) → prix (journal + Republier) → offres
  (par `item_id`, sens par l'auteur, inconnu ⇒ « Offre ») → favoris et vues → vente (preuve :
  transaction et état) → colis → versement (450) → retour/annulation. Chaque ligne : date LUE (sinon
  « — »), preuve, lien. Source pas lue ⇒ « passu » ; lue et vide ⇒ « absent ». Lectures en plus
  (`lireExtraFiche`, projetées, à l'ouverture seulement).
- **4. Mes modèles** (`src/modelesDescription.js`, `src/ModelesDescription.jsx`) : Paramètres →
  Annonces → Mes modèles (`vrm_modeles_desc`, synchronisée) ; variables `{taille}` `{marque}` `{N°}`
  `{titre}` `{prix}` ; une variable sans valeur RESTE écrite. Chips insérées au curseur dans 4
  descriptions : fiche Leboncoin, eBay Publier, eBay Modifier, brouillon de Republier. Vestiaire :
  la description n'est pas éditable dans VRM (l'extension reprend celle de Vinted) — pas de chips.
- **Preuves** : `scripts/audit-annonces-outils.cjs` 45 contrôles (P1-P14, D0-D7, H1-H10, M1-M3, A1-A5),
  `--prouve` : **43 rouges sur origin/main, 17/17 mutations**. Banc `scripts/bancs/annonces-outils.cjs`
  (390 tactile clair + sombre, 1512) : feuille du N°118 (Vinted sans extension ⇒ « À faire sur le site »
  + lien, eBay confirmé au prix vu ⇒ Fait, rien à l'ouverture, 44 px), Dupliquer N°227 ⇒ N°251 sans
  photo ni identité, histoire datée — vert ; **rouge sur origin/main**. `fiche-paire` remis à l'ordre de
  l'histoire (vert). Le retour « Tout sur le N° » ne se coupe plus mot à mot (`nowrap`, défaut de main).
- **Geste de Julien** : essayer « Changer le prix » sur un N° en ligne sur Vinted + eBay ; créer un modèle.


### Vérifier une annonce avant de la publier (3 novembre)
Choisie par Julien parmi trois améliorations. Au moment de « Publier sur Leboncoin » (la
fiche), « Publier sur eBay » (les deux chemins, dont « en un clic »), « Préparer / Publier sur
Vestiaire » et « Republier » (le lancement du lot), une feuille courte : une ligne par problème
+ le geste qui le corrige ; **« Corriger »** (ferme, rien n'est envoyé) ou **« Publier quand
même »**. Rien à dire ⇒ aucune feuille, l'envoi part comme avant.
- Règle pure `src/verifAnnonce.js` (`problemesAnnonce`, `problemesLot`) : moins de 3 photos ;
  taille absente (pas pour sacs/accessoires/bijoux, `familleArticle`) ; prix sous le prix
  d'achat CONNU (`prixAchatDe`, jamais deviné) ; titre trop long — limites MESURÉES dans le
  code : Leboncoin 50 (`LBC_TITRE_MAX`), eBay 80 (champ de mise en vente, `EBAY_TITRE_MAX`),
  Vinted 100 (refus de `recreerVinted`) ; Vestiaire : aucune limite connue ⇒ pas jugé ;
  marque absente ; catégorie absente (Leboncoin `categorieLbcDe`, eBay catégorie choisie ;
  Vestiaire et Vinted : pas lue ⇒ pas jugée). Un champ non lu (`undefined`) n'est jamais jugé.
  **Aucun prix conseillé** (refusé le 11 oct.) : seuls le prix et SON prix d'achat s'écrivent.
- La feuille vit dans `ConfirmHost` (`kind: 'verif'`, portail `Z_CONFIRMATION`),
  `verifierAvantPublication(lignes)`. Republier juge le titre et le prix QUI PARTIRONT
  (l'aperçu), le nombre de photos du dressing (`photoCount`), taille et marque lues.
- La file Leboncoin porte maintenant `achat` (le prix d'achat de la fiche du N°).
- **Preuves** : `audit-verif-annonce.cjs` (règle exécutée + les 4 points d'entrée vérifient
  AVANT l'envoi) — 12 rouges sur origin/main, `--prouve` 11/11 mutations ; banc
  `bancs/verif-publication.cjs` (390 et 1512 sombre, données inventées) : 5 problèmes une
  ligne chacun, rien n'est envoyé avant la réponse, aucun montant autre que 30 € / 45 €,
  « Corriger » n'envoie rien, « Publier quand même » envoie `lbcPublier` une fois, un article
  propre part sans feuille — 12 rouges sur le build de main. Bancs `publier`, `vc-publier`,
  `republier` : la feuille (photos) est passée par « Publier quand même », verts ;
  `lbc-publier-app` vert sans changement (fiche propre).
- Geste de Julien : publier un article à une seule photo pour voir la feuille.

> **3–4 novembre — STATISTIQUES : ANNULATIONS PAR COMPTE ET NOTES REÇUES** (branche `claude/seuils-notes`) — deux cartes en bas
> de `StatsVitrine` (`AnnulationsEtNotes`), suivent la période choisie.
> **Annulations** (`src/annulationsCompte.js`) : « annulée » = `classifyOrderStatus(status) === 'cancelled'` (la règle de
> `PAS_UNE_VENTE`), passée par l'app ; jamais déduite d'une absence ; population = ventes Vinted de la coque datées à la vente
> dans la période ; compte en panne ⇒ aucun chiffre, NOMMÉ, et pas de taux global (un taux partiel ne se donne pas) ; compte
> exclu nulle part ; vente sans date à part ; Leboncoin, eBay, Vestiaire « pas comptés » (aucune règle d'annulation lue pour
> eux — à faire : eBay `cancelStatus.cancelState`). Toucher un compte déplie ses annulations ; chacune ouvre SA vente
> (conversation, sinon transaction — jamais un titre). Avant : un seul taux Vinted global, toutes périodes (`tauxAnnulation`).
> **Notes** (`src/notesRecues.js`) : MESURÉ en base (lecture seule) — le profil `harvest_{uid}_profile` porte
> `feedback_reputation` (0…1), `feedback_count`, `positive/neutral/negative_feedback_count` ; `feedback_reputation` n'est PAS
> une moyenne (0,98 pour 7 avis tous positifs) : affiché ×5 comme « note Vinted ». La LISTE des avis n'est PAS captée (la seule
> ligne `user_feedbacks` est un ENVOI `wreq`) ⇒ « Avis détaillés : pas encore lus » ; à capter par l'extension :
> `GET /api/v2/user_feedbacks?user_id={uid}&page=1&per_page=20&by=all`, rangé `harvest_{uid}_feedbacks`
> (`payload.user_feedbacks[]`, forme non mesurée — `lireAvis` ne garde qu'une note entière 1–5 et une date). Moyenne
> pondérée par le nombre d'avis ; profil > 7 j ⇒ « lu le … » ; compte jamais capté ⇒ « pas lu » (jamais 0). Aucun rappel
> d'évaluation (refusé le 11 oct. ; l'audit le vérifie). eBay et Leboncoin : rien de capté.
> **Preuves** : `audit-annulations-compte` 10 (exécute la vraie `classifyOrderStatus` extraite d'App.jsx ; 5 mutations rouges),
> `audit-notes-recues` 10 (5 mutations rouges) ; banc `annulations-notes` 30 verts (390/1512, clair/sombre regardés), 22 rouges
> sur origin/main ; `stats-vitrine` 112 verts après. Geste de Julien : Statistiques → bas de page.


### Recherche unique (3-4 novembre, branche `claude/litiges-recherche`)
Une seule loupe (là où sont « Tout sur le N° » et le micro) qui trouve : N° (bloc existant, `cleNum`), **pseudo de l'acheteur** (`email_sale_*` : pseudo + n° de transaction du MÊME e-mail), **n° de suivi** (bordereau de la vente `email_bord_*`, e-mails transporteur `email_track_*`), **code de retrait** (exact), **n° de transaction** (≥ 5 chiffres), **titre** (mots, sans accents, tout ordre). Règle pure `src/rechercheUnique.js` (`indexRecherche`, `indexMemo`, `chercherPartout`, `destinationResultat`) : le titre ne fait que CHERCHER (deux jumelles = deux lignes, chacune ouvre SA transaction) ; un pseudo/suivi ne s'attache à une vente que par le n° de transaction écrit à côté. Résultats groupés Ventes · Achats · Colis, chaque ligne dit par quoi elle est trouvée (pastille) et ouvre l'écran existant (`poserCible` vente / achat / retrait). Lectures en scalaires (`lireTout`). Un nombre ≥ 5 chiffres qui est une identité exacte n'affiche plus « Tout sur le N°… jamais servi ». Plus de texte d'aide dans le panneau vide. **Téléphone : plein écran dès la frappe** (demande du 3 nov. ; champ vide ⇒ rien ne s'ouvre, le « grand écran blanc » du 31 oct. reste évité) ; `recherche-en-place.cjs` juge B et E à cette règle au téléphone, ordinateur inchangé.
- Preuves : `audit-recherche-unique.cjs` 24 contrôles (dont 10 500 entrées : index ≈ 350 ms une fois, ≈ 14 ms par frappe), rouge sur main, `--prouve` 8/8 ; banc `litiges-recherche.cjs` (pseudo, suivi, titre, code, ouverture de Colis, ≥ 44 px, 390/1512 clair/sombre).
- Reste : eBay (n° de commande, acheteur), Leboncoin et Vestiaire pas encore dans l'index.

## 3 novembre (soir) — Frise Vendue → Postée → Livrée → Payée sur les ventes eBay et Vestiaire

La frise de Vinted (`friseVente` → `friseVenteFusion`, `src/design/Frise.jsx`) sur la LIGNE des ventes eBay et
Vestiaire (Vestiaire : aussi le récapitulatif, mêmes preuves). Les preuves : `src/friseSites.js`.
eBay — `ebay_orders*` était VIDE chez lui (mesuré en lecture seule le 3 nov.) : forme de l'API `getOrders`.
Postée = `orderFulfillmentStatus` FULFILLED/SHIPPED ; Payée = argent LIBÉRÉ (`paymentSummary.payments[].
paymentHolds[]` toutes RELEASED/RELEASE_CONFIRMED, date `releaseDate`) ; ⚠️ `orderPaymentStatus: PAID` = l'acheteur a
payé AVANT l'envoi, ce n'est pas « Payée » (sinon tout serait coché dès la vente) ; Livrée : l'API ne le dit pas,
jamais cochée seule. Annulée/remboursée : pas de frise. L'étape en cours passe en ambre quand un geste est à faire
(« À expédier »). Vestiaire : `etapesVc` « done », « Colis fait », mot de Vestiaire. Feuille « Relier » (Vinted ↔
Vestiaire) au style Fusion (`src/lien-vestiaire.css`, réutilise `.vrm-ao-*`, voile plus sombre pour se détacher en
mode sombre). Audit `audit-frise-sites`, banc `lien-vc-frise` (captures 390/1512 regardées). Détail :
`historique-vestiaire.md`.

---

## 4 novembre — Ma journée : le journal de la semaine (branche `claude/argent-mois`)

Julien : le lundi (et jusqu'au dimanche), en tête de Ma journée, « Semaine du 27 oct. » — quatre
chiffres de la semaine passée. AUCUNE notification (il a refusé les rappels ; le bilan du dimanche
soir existant n'est pas touché).
- `src/journalSemaine.js` : la semaine = `semainePassee` (api/_lib/bilan-semaine.js, lundi 00:00 →
  lundi 00:00 à Paris, 169 h au passage à l'heure d'hiver) ; ventes et CA vendu = `bilanLignes` sur
  les lignes de `ventesFaites` ; « Bénéfice brut » (`beneficeDesJours` + `chiffreBrut` : une semaine
  n'a ni dépenses ni URSSAF à elle, décision du 3 nov.) avec sa couverture « N sur M prix
  d'achat » ; colis envoyés = ses gestes « Colis fait » datés dans la semaine (Vinted, Leboncoin,
  Vestiaire — eBay ne garde aucune date d'envoi : une vente eBay dans la semaine rend le nombre
  « au moins », eBay nommé).
- `JournalSemaineCarte`, juste sous la tête sombre ; repliable (44 px), replié pour CETTE semaine
  seulement (`vrm_journal_replie`, préférence de l'appareil) : la semaine suivante se montre ouverte.
- Preuves : `audit-journal-semaine` (16 verts, 4 rouges sur origin/main ; mutations semaine 4,
  colis 2, brut 2, ebay 2, repli 2) ; banc `argent-mois` (B : en tête, valeurs, replié gardé au
  rechargement, 44 px, pas de débordement).
- Le même jour : la case « En attente » de Ma journée devient « À venir » (toutes plateformes,
  `liveStats.aVenir`) — récit dans l'historique compta.
### 4 nov. — OBJECTIF DU MOIS DANS LA CARTE SOMBRE ; MESSAGES SORT DE LA COLONNE DE 760 PX (`claude/offres-objectif`)
- Objectif : UN réglage `vrm_objectif_mois` (synchronisé, `onCloudReady`) — `{ type: 'ca' |
  'ventes', valeur, cache: { page: bool } }` — et UNE règle (`src/objectifMois.js`) : la
  valeur est celle du chiffre « vendu » / « ventes » du MOIS, tous sites et comptes, lue par
  `valeurObjectif` → `valeurChiffre` (VENDU = `ventesFaites`) ; pourcentage jamais arrondi
  vers le haut ; pas su ⇒ « — » ; partiel ⇒ « au moins » dans le titre. Une barre FINE (4 px)
  sous les cases (`BarreObjectif`), « Objectif · 297 € / 500 € » ; aucun objectif ⇒ rien.
  Se fixe dans « Modifier » → « Objectif » (CA vendu | Nombre de ventes, montant, OK ;
  « Masquer/Montrer sur cette carte », « Retirer ») ; absente par défaut sur Achats et Colis.
  Mesuré : les deux anciens objectifs (`vrm_ca_objectif` de Statistiques, `vinted_goal` de
  Ventes, avec sa proposition « Viser X € » calculée sur l'archive Vinted seule) n'étaient
  posés NULLE PART en base ; Statistiques lit désormais le même réglage et la même valeur
  (`ObjectifDuMois`), le bloc de Ventes (doublon de la barre sur le même écran) est retiré.
  Preuves : `audit-objectif-mois.cjs` 33 (rouge sur main, 7/7 mutations) ; banc
  `offres-objectif` A.
- Messages : `jetons.css` §9 rangeait l'écran Messages dans la colonne de lecture de 760 px ;
  les trois volets (maquette du 31 oct.) n'y tenaient pas — le fil tombait à ~100 px, un mot
  par ligne, à 1512 px sur Vinted, eBay, Vestiaire et Leboncoin (déjà vu, non corrigé, dans
  « Proposer X € » du 3 nov.). Une autre session a corrigé la même chose en parallèle
  sur `main` (`:not(:has(.vrm-message-workspace))`) : c'est SA règle qui est gardée à la
  fusion ; `messages-volets` et `messages-sites` (1512) verts, le banc neuf exige un fil
  ≥ 380 px. Reste rouge, AVANT ce
  chantier aussi : `messages-sites` « vestiaire · 390 px — la liste prend toute la largeur ».
- Geste de Julien : « Modifier » sur une carte → « Objectif ».
**4 nov. — Achats : trois entrées « Fournisseurs · Délai · Lots »** sous la carte sombre d'Achats (pilules
Fusion, 44 px, une ligne au téléphone), chacune une feuille en portail (`src/AchatsOutils.jsx`,
`src/styles-achats-outils.css`, réutilise `.vrm-ao-*`) : tableau des fournisseurs triable, médiane du
délai réception → mise en ligne avec la liste « Reçus, pas encore en ligne » (Relier · Mettre en ligne),
« Répartir » un lot (« Reste X € » en ambre). Aucun texte explicatif. Banc `achats-sourcing` (120, 390/1512
clair/sombre). Règles et mesures : `historique-compta-urssaf-abonnement.md` (« 4 nov. — Achats »).

### 5 nov. — Achats « En route » : le plus récent en haut
Julien : « je veux que dans achat en route c'est le plus récent qui s'affiche en haut
peu importe le compte et le filtre ». Avant : sous « En route », l'étape du colis
d'abord, puis le plus ANCIEN, puis le compte choisi passé en tête. Maintenant
(`achatsAffiches`, src/App.jsx) : sous « En route », seul compte la date de commande,
la plus récente en haut ; ni l'étape ni le compte choisi ne passent devant. Les
autres onglets sont inchangés. Banc `scripts/bancs/achats-en-route-ordre.cjs`
(données inventées, deux comptes, 390 tactile et 1512, avec et sans compte choisi) :
4 verts ; 4 rouges sur le build d'avant (ordre 9301,9303,9302,9304).

## Ligne déplacée de CLAUDE.md §9 (11 nov., tel quel)

- **11 nov. · VRM installable (lot app-installable)** : 2e ouverture instantanée (coquille servie du cache, relue derrière ; seules `/` et `/index.html`, une page statique ne remplace plus l'app) ; nouvelle version ⇒ « Mettre à jour » discret une fois (jamais de rechargement pendant une saisie, `src/miseAJour.js`) ; aide d'installation une fois (iPhone 2 gestes, Android « Installer », `src/aideInstallation.js`) ; écrans de démarrage iPhone clair/sombre, icônes toutes tailles, raccourcis, plus de rechargement au tirer ; clic de notification vers la fenêtre de l'app. `docs/passation/2026-11-11-app-installable.md`. Geste : aucun (reposer l'icône pour le nouvel écran de démarrage).

## Lignes déplacées de CLAUDE.md §9 (14 nov., telles quelles — place pour le Studio bleu clair)

- **14 nov. · Listes : phrase, glisser, épingles, comparer (92–95)** : « nike 42 pas vendue depuis 2 mois » ⇒ capsules modifiables sans IA (5 langues, Annonces + ⌘K, `src/recherchePhrase.js`) ; cocher en glissant depuis la case ; 20 épingles par identité (`vrm_epingles`, synchronisées) ; comparer deux cochées. `docs/passation/2026-11-14-listes-recherche.md`. Geste : aucun.
- **14 nov. · Refonte des listes** : Annonces et Ventes « la liste d'abord » (bande de chiffres au lieu de la carte sombre, compte en menu, barre + petites capsules, alertes dans « • À faire · N », phrase sous le titre retirée), Annonces en liste groupée de 70 px, colis en rangées, Ma journée : héros atelier ; briques communes `src/ui/` ; banc `refonte-listes`. `docs/passation/2026-11-14-refonte-listes.md`. Geste : aucun.
- **14 nov. · Ergonomie des gestes (mesurée)** : banc `ergonomie-gestes` joue 15 gestes au pouce (390 tactile) depuis l'ouverture ; ⌘K « Republier N°x à la main » (kit, 5 → 3 touchers) et « Publier N°x partout » (4 → 3) ; les 15 dans leur plafond. `docs/passation/2026-11-14-ergonomie-gestes.md`. Geste : aucun.
- **14 nov. · Accompagnement des gestes** : chaque action dit avant (ce qui va se passer ET ce qui ne se passera pas), pendant (« 3 / 8 », Tout arrêter), après (résultat + « Ensuite › »), échec (raison en mots + geste) — brique `src/ui/Accompagne.jsx` + `src/accompagnement.js` §9 ; listes vides et premières fois ; aucun « Annuler »/confirmation/« ? » ajouté (sa décision). `docs/passation/2026-11-14-accompagnement.md`. Geste : aucun.


## Ligne déplacée de CLAUDE.md §9 (16 nov.)

- **15 nov. · Police Inter, moins d'écritures, Annonces refait** : Julien (« je veux que ça soit pro », « enlève les écritures ») — Inter partout (chiffres 500, titres 600, Urbanist retirée), aides « première fois » retirées, phrase du jour lue seulement par les lecteurs d'écran, « 1 vente » seul sous le chiffre du jour ; Annonces : plateformes sur leur ligne (plus de chevauchement), logos `src/plateformes/Marque.jsx` (Vinted/eBay Simple Icons CC0 ; Leboncoin/Vestiaire dessinés, pas officiels), nombre par site, « Relier à Vinted » en lien, « Paires » ⇒ « Annonces » (texte seulement). `docs/passation/2026-11-15-annonces-propre.md`. Geste : aucun.

## 25 nov. soir — Sombre par défaut (`claude/sombre-par-defaut`)

Julien, après avoir vu Aujourd'hui en clair puis en sombre : « La deuxième couleur est pas mal, mets en mode sombre. »
Et : « laisse le design de l'app actuel » — aucune couleur ne change, seul le DÉFAUT bascule.

- **Règle** : `src/apparence.js` — `APPARENCE_PAR_DEFAUT = 'sombre'` ; `apparenceDe(mode, ancien)` : `vrm_apparence` valable ⇒ lui ;
  sinon `vinted_dark` true ⇒ sombre, **false ⇒ clair** (un ancien choix est gardé) ; ni l'un ni l'autre ⇒ sombre.
- **Copie avant le premier rendu** : `public/demarrage-theme.js` (`ancien === false ? 'clair' : 'sombre'`, et `dark` en cas d'erreur).
  `audit-apparence` exécute les deux sur 864 entrées (dont « rien de posé ») et exige le même verdict.
- **Aucun éclair clair** : `index.html` part de `<html lang="fr" data-theme="dark">` et `theme-color` #1C1C20 ; le manifeste PWA
  (`background_color`, `theme_color`) passe à #1C1C20 (le fond de nuit de `--n-fond`). Le script remet le clair pour qui l'a choisi.
- **Paramètres → Apparence** : la liste coche « Sombre » pour quelqu'un sans choix (mesuré : `sombre:1`, rien n'est écrit tant qu'il ne touche pas).
- **Pas touché** : les pages publiques à part (`public/aide/aide.js`, `statut.js`, `etat.js`, `confiance.js`, `formateur.js`,
  `VuePartenaire.jsx`) suivent toujours `vinted_dark`, sinon le système — ce ne sont pas l'app.
- ⚠️ Un appareil où un ancien code a écrit `vinted_dark = false` sans qu'il choisisse (la « bascule Minéral » retirée le 17 oct.)
  reste en clair : on ne peut pas le distinguer d'un vrai choix, et un choix posé ne change jamais.
- **Contrôles** : `audit-apparence --prouve` (3 rouges sur le code d'avant ; mutations « défaut redevenu clair » dans la règle et
  dans le démarrage, « vinted_dark=false ignoré »), `audit-ouverture` (2 rouges avant : theme-color et manifeste), banc
  `contraste-clair` : `DEFAUT=1` retire tout choix et exige le sombre #1C1C20 (rouge sur le build d'avant : `light/#878B92`) ;
  sans variable il juge désormais « Clair choisi » (gris moyen #878B92), toujours vert.

## 27 nov. · Aujourd'hui à l'ordinateur : chaque texte tient dans sa colonne (1008 × 633 et 1512)

Deux défauts vus sur les captures du 27 nov., qu'aucun banc ne jugeait :

1. **1008 × 633** (une fenêtre d'Edge à 150 %, coque d'ordinateur ; `iphone-reprise` O, `colonne-1008x633-clair.png`) : la
   grille n'avait que ~676 px pour ses trois colonnes (258 / 198 / 188 px). Le grand chiffre du jour était écrasé à 2 px
   (le « S » de la semaine rogné à gauche), « 2 146 € » coupé, le compte passait SOUS le prix d'« À envoyer »
   (« boutique_c 44 € »), « À faire » cassait les mots (« nouvea / ux »). Au zoom 125 % de l'app (1512 px), le compte
   passait aussi sous le prix.
   **Correctif** (`src/design/verre-journee.css` §4 bis) : le nombre de colonnes suit la largeur de LA GRILLE, pas celle
   de la fenêtre (la colonne de gauche, réduite ou non, et le zoom changent la place) : `.sj-journee[data-sj-ordi="1"]`
   est un conteneur (`container: sj-journee / inline-size`). ≥ 860 px : trois colonnes (1512 : 1180 px ; 1280 : ~900 px,
   inchangé) ; de 560 à 859 px : la 1re colonne (chiffre du jour, semaine, mois) en pleine largeur, puis « À envoyer » et
   « À retirer / Messages / À faire » côte à côte (~330 px, la largeur de 1512) ; sous 560 px : une colonne. Et
   `.sj-v-cpt` se tasse (`min-width: 0`, « … », le nom entier en `title`).
2. **1512** (`journee-coherence`, `e1-plein-1512-clair.png`) : la raison (« Pas d'extension ici… ») posée À CÔTÉ de
   « Écrire aux favoris dans l'extension » sortait de la carte « Relancer au bon moment » et y était coupée. Déjà corrigé
   le matin même par c0db7aed (le geste passe à la ligne, la raison SOUS le verbe) ; il manquait le contrôle dans le banc
   où le défaut avait été vu.

**Contrôle** : `scripts/bancs/_journee-tient.cjs`, sur chaque nœud de texte visible de `.sj-grille-colonnes` (rectangles
de `Range`) : T1 rien ne sort de sa colonne ; T2 rien n'est rogné par un ancêtre qui cache (sauf « … » voulu) ; T3 aucun
mot cassé sur deux lignes (coupe permise après - / ·) ; T4 dans « À envoyer », aucun texte sous le prix. Branché dans
`iphone-reprise` (O3, chaque fenêtre de O) et `journee-coherence` (E12, à l'ordinateur).

**Preuves** : O3 rouge sur le code d'avant (1008 : T1–T4 ; zoom 125 % : T4), vert après (35 OK). E12 rouge sur
`c0db7aed^` (T1, T2 : la raison à 1403–1667 px pour une colonne 1132–1468), vert aujourd'hui (16 OK). Mutations dans le
CSS servi : conteneur retiré ⇒ O3 1008 rouge (T1, T2, T3) ; compte sans `min-width: 0` ⇒ O3 zoom T4 rouge ; `nowrap`
remis sur `.sb-touche.vrm-rf-geste` ⇒ E12 rouge. `journee-1280` 12/12 vert. Captures regardées : 1008 clair, zoom 125 %,
390 et 1512 clair/sombre.

### « Tout va bien ? » — ce qui tourne, morceau par morceau (27 nov., branche `claude/tout-va-bien`)
Retenu le 11 oct. (« page tout va bien ? »). La page existait (Paramètres → Aide et « Tout va bien ? », `src/ToutVaBien.jsx` :
résumé, « À régler » par ordre d'importance, « Détails ») : elle est ÉTENDUE d'un groupe « Ce qui tourne », en tête, une
rangée par morceau — l'extension de ce navigateur (version contre `EXT_ATTENDUE`, branchée à CE compte VRM, dernier
contact), chaque site relié (Vinted, Leboncoin, Vestiaire, eBay : dernière lecture COMPLÈTE, règle des 24 h de
`lignesFraicheur`), les e-mails (relevé de la boîte VRM et dernier e-mail rangé pour lui, `/api/email-rattacher?mode=reception`,
plus `etat.emails` de `/api/sante`), la dernière capture (dernier envoi ACCEPTÉ d'une extension, lignes `ext_appareil_*`),
la file des favoris de chaque compte Vinted (`/api/compte?mode=favoris&carte=1` : la décision GET de la file n'écrit rien,
`api/_lib/neutre-cas.js`) et le serveur (`/api/sante`). La règle : `src/toutVaBienSondes.js` (pure) ; les lectures et la
forme : `src/SondesToutVaBien.jsx` ; textes `src/i18n/langues/*/toutVaBienSondes.js` (5 langues).
Chaque rangée : point VERT (`--n-vert`) quand ça marche ; bloquée : une phrase de 8 mots au plus et LE geste (Ouvrir le site,
Voir, Brancher, Installer, Voir l'état), le reste sous « Pourquoi ? » ; une sonde qui n'a pas répondu : cercle creux, valeur
« — » et la raison (jamais vert, jamais un geste inventé) ; un seul compte de favoris pas lu suffit à dire « — » pour la file.
Une rangée verte n'a pas de « Pourquoi ? », sauf l'extension (version attendue, dernier contact).
L'extension et les comptes portent LEUR geste dans « Ce qui tourne » : « À régler » ne les répète plus (l'attribut
`data-tvb-point="extension:ici"` reste sur la rangée de l'extension). Le résumé compte aussi les e-mails, la capture, les
favoris et le serveur ; une sonde « — » ⇒ « Je n'ai pas pu tout vérifier », jamais « Tout va bien ».
La ligne « X pas relu depuis… » d'Aujourd'hui (`LigneConnexionsJournee`, code `relu`) : « Voir » mène à « Tout va bien ? »
(les autres codes mènent toujours à Connexions).
**Preuves** : `scripts/bancs/tout-va-bien-sondes.cjs` (CI, part 3) — rouge sur `origin/main` (41 rouges : règle absente, aucune
rangée), vert après (124 verts) ; ses quatre mutations de la règle (un serveur muet rendu vert, un compte de favoris pas lu
oublié, la borne des 24 h retirée, une réception pas lue rendue verte) rougissent chacune, à chaque passage. Captures
regardées : 390 et 1512, clair et sombre (tout vert ; bloqué ; Aujourd'hui). `scripts/bancs/tout-va-bien.cjs` et la partie T de
`demarrage-parcours.cjs` étaient déjà rouges sur `origin/main` (clic « Voir » de la ligne de fraîcheur, clic « Détails ») :
hors de ce lot, non touchés (ni l'un ni l'autre n'est en CI).

## 27 nov. — « Paires qui dorment », le plan (choix de Julien ; retenu le 11 oct. : « plan des paires qui dorment »)

**Ce qui existait, gardé tel quel** : le segment « Dorment » d'Annonces (`filtrerArticles` etat 'dorment', seuil réglable =
l'âge mini d'« À republier »), « À republier en priorité » (`src/republierPriorite.js`), la liste « Qui dorment » de l'écran
Annonces Vinted d'hier (`src/quiDorment.js`, `src/dormantes.js`, monté caché), le filtre « Ancienneté » du tableau.

**Ajouté** :
- `src/pairesDorment.js` (règle pure) : un ARTICLE (tous sites) dont une annonce est EN LIGNE depuis PLUS DE 21 jours (date lue ;
  inconnue ⇒ hors plan, comptée à part) ; masquée, à confirmer, vendue, bloquée, compte « achats » : jamais. Rangé par l'argent qui
  dort = le prix d'achat CONNU (§2.5), du plus grand au plus petit ; inconnu ⇒ après, « — » et « Saisir l'achat » (la MÊME feuille
  `FeuilleFait` qu'Annonces, exportée). Total = somme des achats connus, « au moins » + « achat connu : k sur n ».
  Vues et favoris : le DERNIER jour LU de la courbe (`courbes_annonces_{uid}_{nav}`, ext. 5.428) — lignes de SON compte seulement,
  un point sans vues ni favoris ne compte pas, jamais interpolé ; sinon le dressing ; sinon « — ». Lecture PROJETÉE
  (`p0:data->a->"ID"`, 60 annonces au plus), seulement à l'ouverture de la feuille.
- Gestes (`gestesLignePlan`), chacun par LA porte (`agirMaintenant`) : Republier (Vinted, `republierDansApp` + `confirmerRepub`),
  « Baisser à X € » (X = SON plancher, `gardePlancher` : prix mini sinon achat + 10 %, à l'euro au-dessus ; sans plancher ⇒
  « Pose un prix mini » ; la file `prix` APRÈS `askConfirm` avant → après · plancher, grosse chute dite — Vinted, Leboncoin,
  Vestiaire), Favoris (Vinted, la page favoris du panneau sur CETTE annonce, porte `panneau` ; 0 lu ⇒ « Aucun favori », pas lus ⇒
  éteint). La porte dit non ⇒ bouton éteint (gris clair comme sombre), la raison UNE fois : en tête si tout le plan est en
  lecture seule, sinon sur la ligne du compte.
- Vue `src/natif/ecrans/PairesDorment.jsx` (entrée sur « Dorment », téléphone et tableau de l'ordinateur, + feuille) ; styles
  ajoutés à `republierPriorite.css` ; textes `pdo.*` en 5 langues (`src/i18n/langues/*/pairesDorment.js`) ; Quoi de neuf
  `paires-qui-dorment`.

**Preuves** : `scripts/audit-paires-dorment.cjs` (34 contrôles, dont 50 paires au même titre sur deux comptes et une courbe d'un
autre compte au même identifiant ; `--prouve` : 11/11 mutations rougissent). Banc `scripts/bancs/paires-dorment.cjs` (88 verts,
390/1512, clair/sombre, polices de la CI) : rouge sur `origin/main` (la vue n'existe pas), rouge par mutation (porte retirée ⇒ G et
R rouges ; tri par âge ⇒ L rouge). Ajouté à la CI (part 2 ; `ci-controles --diff` : seulement deux ajouts). Captures regardées :
entrée, plan, lecture seule à 390 et 1512, clair et sombre — « Baisser à 61 € » prend toute la largeur au téléphone (le prix
coupé à trois colonnes), et un bouton éteint se voit enfin en clair (la règle de `finitions.css` le redessinait comme allumé :
corrigé ici seulement, à regarder pour toute l'app).

### 1er déc. · K2 « 1 arrêt hors de la feuille » sur « À trancher » : la cause (feuille, focus)
Rouge par intermittence en CI (`accessibilite-clavier`, « À trancher » clair, #1545 et #1551 job 142295975912). Pas
un « hasard » : sous charge, le morceau de Ma journée arrive tard ; la feuille « Tout va bien ? » s'ouvre avec la carte
« À trancher » (`vrm-at-journee`), Tab la focalise, puis les données arrivent et la carte SORT de la feuille. L'élément
focalisé retiré, le navigateur pose le focus sur `<body>`, derrière le voile, sans aucun Tab. Le piège de `SheetShell`
n'agissait qu'au Tab suivant. Reproduit en local (sonde : morceau `Comptabilite-*.js` servi 5–6,5 s plus tard, CPU ×6) :
3 rouges sur 12 sur origin/main, 0 sur 36 après. Correction (`src/composants/SheetShell.jsx`) : un `MutationObserver` sur
la feuille rend le focus à la feuille (`tabIndex=-1`) quand il est perdu ; tout (focus d'entrée, piège, observateur) est
armé en `useLayoutEffect` (plus d'instant où la feuille est là et le piège pas armé). Banc : un arrêt sur `<body>` avec
une feuille ouverte compte HORS de la feuille (il était sauté) ; K4 joue le cas sans course (bouton du banc retiré sous le
focus). Preuves : K4 rouge sur origin/main et sous mutation « observateur sans `focus` » ; K2/K3 rouges (37 arrêts) sous
mutation « piège Tab retiré ».
### 1er déc. — Français du démarrage : les gabarits lus en paire (intégration #1559)
`audit-francais-differe` rougissait à 80,6 Ko (limite 80) sur l'intégration du 1er déc. Cause : les gabarits du démarrage
(`nouveaux.parcours.${k}.titre`, `'acc.' + cle + '.titre'`, `vide.${cle}.geste`…) étaient lus comme un SUFFIXE seul :
toute clé de l'app finissant par `.titre`, `.geste`, `.pourquoi` restait au démarrage. `scripts/_francais-differe.cjs` lit
maintenant un début ET une fin connus comme une PAIRE (la clé doit avoir les deux). Mesuré : 80,6 → 64,8 Ko ; le reste
190 Ko. Témoins `zzpaire.k.zzfin` / `zzgab.k.zzfin2` (restent) et `zzautre.k.zzfin` (part) ; mutations « les paires
oubliées » et « une paire lue comme un suffixe seul » rouges (10/10). Banc `francais-differe` vert (aucune clé brute sur
14 écrans, fr-reste pas téléchargé sur Ma journée). La limite ne bouge pas.
## 1er déc. 2026 · « À trancher » n'apparaît plus pour disparaître au chargement (branche `claude/a-trancher-stable`)
**Le défaut** (vu en réparant le banc clavier K2, PR #1558) : sous charge, la feuille « Tout va bien ? » (`?tab=trancher`)
montrait « Au moins 2 choses à trancher » (`.vrm-at-journee`), puis la RETIRAIT ~1,3 s plus tard. Une carte qui apparaît puis
disparaît montre un état AVANT que les données soient sues (§5 « pas su ne vaut pas oui »), et elle emportait le focus clavier.
**Reproduit d'abord** (sonde : morceau principal `Comptabilite-<hash>.js` servi 5,5 s plus tard, CPU ×6 par CDP, un
`MutationObserver` posé avant l'app) : 3 essais sur 3 sur origin/main — `AJOUT « Au moins 2 choses à trancher — Annonces »`
puis `RETIRE` 0,8 à 1,5 s après. Les publications (`vrm_a_trancher`) et les cartes présentes, notées à chaque mutation, ont
donné la cause.
**Cause** : la ligne de Ma journée ne compte que ce qu'aucune autre carte ne dit (`sansSourcesDites`, 16 nov.). La source
« annonces sans prix d'achat » (`achats-sans-prix` = 2, publiée par Ma journée elle-même) est dite par l'entrée « N infos à
compléter » (`JOB_SOURCE.completer`). Or les compteurs de cette entrée (src/completer/porte.js) arrivent APRÈS : `undefined`
600 ms puis un import, puis posés une première fois sur une lecture PARTIELLE (`questions: null` tant que les annonces ou les
ventes se lisent). Pendant ce temps l'entrée est absente ⇒ la source n'est « dite » par personne ⇒ « À trancher » se montre ;
quand `questions` devient 2, l'entrée arrive et la carte s'en va. Le banc a montré une seconde forme : avec une vraie chose à
trancher (1 colis Pickup), le nombre passait 1 → 3 → 1 sous les yeux, et une première correction qui n'attendait que les
sources COMPTÉES cachait puis remontrait la carte quand la source se comptait.
**Correction** :
- `src/aTrancher.js` `attendSesCartes(etat, enAttente)` (pur) : vrai si une source qu'une carte pas encore décidée peut dire
  est comptée (n > 0) ou pas encore comptée (pas un entier) ; une source à 0 ne fait rien attendre.
- `src/ecrans/Comptabilite.jsx` : `nCplDecide` = le nombre de l'entrée « Compléter » à trois états (`undefined` tant que les
  compteurs manquent ou ne sont posés que sur une lecture partielle ; `null` lecture ratée ; sinon le nombre), borné à 8 s par
  `useLectureBornee` (src/attenteBornee.js) : au-delà la carte se montre, rien ne disparaît en silence (§4.11). La carte
  « À trancher » n'est posée que si `!aTrAttend`. Rien d'autre ne lit `nCplBorne`. Import des règles raté ⇒ compteurs `null`
  (plus d'« en cours » sans fin).
- **Trouvé par le banc, corrigé aussi** : le lien `?tab=trancher` (SMS, notifications) n'ouvrait parfois PAS la feuille
  (5 essais sur 24 sous charge, et sur origin/main) : `vrm_trancher_ouvrir` était retiré dans l'initialiseur de `useState`, et
  un rendu jeté (Ma journée qui attend un morceau) le consommait sans rien monter ; l'événement était déjà parti. Il est
  maintenant lu au rendu et retiré après le montage (effet), et seulement par l'instance `only="journee"`. 0 sur 12 après.
**Preuves** :
- Banc `scripts/bancs/a-trancher-stable.cjs` (nouveau, hors CI — aucun workflow touché), 390 et 1512 px, S1 « dite ailleurs »
  (jamais ajoutée puis retirée ; l'entrée « Compléter » bien arrivée, sinon le contrôle ne prouve rien) et S2 « vraie »
  (`sms-pickup` = 1 semé : montrée, jamais retirée, nombre bon dès la première image) : **66 ✅ · 0 ❌** (3 essais par largeur).
- Sur origin/main (`git archive` + le banc copié dedans, lancé depuis cet arbre) : **10 ❌** — S1 « ajout 2 … │ retrait 2 »,
  S2 « nombre 3 (avant 1) │ nombre 1 (avant 3) », et la feuille pas ouverte 3 fois.
- Mutations : `attendSesCartes` → `return false` ⇒ 4 ❌ (S1 et S2 aux deux largeurs) ; sans l'attente des sources pas encore
  comptées ⇒ 2 ❌ (S2 « retrait 1 … ajout 1 »). `audit-a-trancher` §10 (7 contrôles purs) rougit sur la seconde mutation.
- Captures regardées (390 et 1512) : S2 montre « Au moins 1 chose à trancher — Colis » ouverte dans la feuille, S1 une feuille
  sans carte (rien à trancher que Ma journée ne dise déjà).
**Suite, même PR (les deux points vus, traités par la même méthode)** :
1. **« N annonces sans numéro » (`sans-numero`, liste À faire) clignotait aussi** : elle ne se taisait que si l'entrée
   « Compléter » était là (`questions > 0`), donc se montrait tant que les compteurs n'étaient pas sus, puis disparaissait.
   Mesuré sur origin/main (banc S1, nouvelle assertion sur la PRÉSENCE de `[data-job="sans-numero"]` après chaque lot de
   mutations) : « sn-present » à 6,9–8,5 s, « sn-absent » 1,4–3,2 s plus tard, aux deux largeurs. Correction : la même borne
   à trois états, `nCplBorne` — `undefined` ⇒ la carte attend ; un nombre > 0 ⇒ l'entrée la dit, elle se tait ; 0 ou `null`
   (pas su, ou 8 s passées) ⇒ elle se montre.
2. **Deux nombres sur la même carte (§7)** : l'en-tête comptait l'état RÉDUIT (`sansSourcesDites` : « Au moins 1 chose »), le
   corps ouvert recevait l'état COMPLET (`ATrancher etat={aTrancher}` : « Annonces 2 » en plus). Mesuré sur origin/main (S2) :
   en-tête 1, corps `data-a-trancher` 3 (colis 1 + paires 2, ligne `achats-sans-prix`). Correction : le job « a-trancher »
   porte son état (`etat: aTrJ`) et le corps reçoit `j.etat` — une seule source pour l'en-tête et le corps. Les annonces sans
   prix d'achat restent dans « N infos à compléter » (dites une fois) et dans Paramètres → Tout va bien. `audit-stock-juste`
   D3 suit ce corps réduit (il exigeait `etat={aTrancher}`).
- Banc : S1 juge aussi « sans numéro » (présente puis absente = rouge) ; S2 juge en-tête = total du corps = somme des
  groupes, et le corps sans `achats-sans-prix`. Après : **56 ✅ · 0 ❌** (2 essais par largeur). origin/main : 12 ❌ dont les
  nouvelles (sn 2×, en-tête 1 / corps 3). Mutations : ancienne condition `sans-numero` ⇒ 2 ❌ ; corps `etat={aTrancher}` ⇒ 4 ❌.
  `audit-a-trancher` §10 : 2 contrôles de plus. Captures regardées (390, 1512) : « Au moins 1 chose à trancher — Colis »,
  corps « Colis 1 » + « Pas encore compté » (ce qui fait le « au moins ») ; derrière, « 4 infos à compléter », pas de
  « sans numéro ».
- Reste : l'ouverture d'office de la carte (≤ 3 choses, `trancherOuvert`) se décide encore sur l'état complet — ce n'est
  pas un nombre affiché.

### Statistiques plus visuelles — le panorama (1er déc. 2026, branche `claude/stats-visuelles`)
Julien : « améliore l'onglet stat, fais de meilleures stats, je veux que tout soit plus visuel ».

**Ce qu'on voyait** (banc stats-vitrine, 390 et 1512) : cinq tuiles de texte (Vendu, Bénéfice, Temps pour vendre, En ligne,
CA depuis le début) avec l'écart noyé dans une phrase (« +213 % par rapport à septembre »), puis une longue suite de cartes.
Aucun graphique en tête, aucune vue « d'où vient l'argent ».

**Ce qui change** (Argent → Statistiques, en tête de la vitrine, `src/natif/ecrans/StatsPanorama.jsx`, `stats-panorama.css`) :
- **Le héros** : Vendu et Bénéfice en grand (28 px au téléphone, 36 px à l'ordinateur). L'écart avec la période d'avant AU
  MÊME JOUR devient une **puce** (flèche + %, VERTE seulement pour une hausse, neutre sinon, jamais rouge — §7). La couverture
  du bénéfice (« 3 prix d'achat sur 4 ») devient une **jauge** fine. Écart du bénéfice : semaine = le brut des jours publiés
  (`beneficeDesJours` + `chiffreBrut`, la règle de la tuile) ; mois = `beneficeDuMoisPub` (la règle de « Comparer deux mois »),
  montré SEULEMENT si elle redonne exactement le chiffre de la tuile ; année : aucun écart (aucune règle publiée) ; un côté
  « — » ou partiel ⇒ aucun écart.
- **Évolution** : vendu (barre forte), reçu (barre claire) et bénéfice brut (LA ligne verte, `--n-graphe-ligne`) par
  **Jour (30 j) · Semaine (12) · Mois (12)**, un seul axe en euros. Toucher / survol / clavier ⇒ la valeur exacte de la
  barre ; rien n'est choisi au départ (la barre en cours redirait la tuile : un nombre, une fois). Reçu pas su = filet
  pointillé ; bénéfice pas su = la ligne se COUPE (jamais tirée vers 0) ; « Voir le tableau » pour les lecteurs d'écran.
  Le grain est retenu sur l'appareil (`vrm_pano_grain`, confort).
- **D'où vient le vendu** : barre empilée par site (ordre FIXE Vinted, Leboncoin, eBay, Vestiaire ; gris étagés + logo + nom),
  montant et part ; un site illisible a sa ligne « — pas lu » (jamais 0) ; un total incomplet ne donne aucune part en %.
  « Comptes {site} » seulement pour un site à plusieurs comptes (un compte seul redirait la ligne du site).
- **En ligne** se touche ⇒ Annonces, vue « Paires qui dorment » (`demanderVue('dorment')`).
- Les tuiles restent LES MÊMES éléments (`data-sv-*` inchangés, ordre vendu, benefice, delai, enligne, total) : les bancs
  d'avant les lisent toujours. Grille : téléphone Vendu | Bénéfice, l'évolution, puis les trois autres et la répartition ;
  ordinateur (≥ 1100 px) les cinq tuiles sur une ligne, l'évolution (3/5) et la répartition (2/5) dessous.

**Aucun chiffre neuf** (`src/statsPanorama.js`, pur) : vendu par grain = `barresGrain` (nouvelle, src/statsVentes.js, la MÊME
`somme` que `barresPeriode`, sur `ventesFaites`) ; reçu = `venduEtRecu` + `recuPublieEntre` (`vinted_urssaf_mois`, date de
VERSEMENT) ; brut = `chiffreBrut(beneficeDesJours(...))` (`vrm_benefice_jours`) ; répartition = `ventesPar` sur les lignes
de la tuile (la somme = la tuile) ; un site dont des ventes ne sont pas comptées (`venduNonComptees`) ⇒ « au moins » (et « — »
s'il n'a rien d'autre : jamais « au moins 0 € »). Les marges par marque, ce qui part vite, les favoris → ventes restaient déjà
dans leurs cartes (Ce qui rapporte le plus, Ce qui part vite, Pilotage) : rien n'est redit.

**Deux pièges trouvés en regardant les captures** : (1) la règle globale « 44 px » des boutons (`styles-mineral.css`
`button[aria-label]`) élargissait chaque colonne du graphique à 44 px — à 30 jours, les barres se chevauchaient et les points
débordaient sur l'axe ; forcé à `min-width: 0` (le doigt vise le graphique ENTIER, `onPointerDown` choisit la colonne) ;
(2) un `-0` possible dans les graduations (`+ 0`, §4.12).
**Retouches de CI (#1564)** : clés React par identité (début de la barre, site, compte — `audit-stockage-sur`, aucune clé
d'index) ; les colonnes ne sont plus des boutons de 23 px (banc accessibilite, 44 px) : le graphique ENTIER est UNE cible
(`role="slider"`, focusable ; le doigt / la souris choisit la barre la plus proche, ← → Début Fin au clavier, `aria-valuetext`
et la ligne `aria-live` disent la valeur ; le tableau reste).

**Preuve** : banc `scripts/bancs/stats-visuelles.cjs` (232 verts, 390 tactile et 1512, clair et sombre) — A tout lu avec une
vente Leboncoin (vendu par barre et par grain calculé à la main ; reçu re-sommé depuis la ligne publiée ; brut à la main avec
« — » ; tableau = graphique ; toucher / survol / Tab ; sites et comptes, somme = tuile ; chaque montant écrit une fois ;
colonnes dans le graphique, aucun point sur l'axe) · B tous les prix connus (écart du bénéfice semaine +63 % à la main, mois =
« Comparer deux mois ») · P un compte illisible (« au moins », aucune puce, aucune part) · L Leboncoin illisible (« — »,
jamais 0) · C ventes illisibles (« pas su », aucun montant). Rouge sur `origin/main` (32 rouges, `git archive`), rouge par
mutation (bénéfice pas su ⇒ 0 : 4 rouges ; site illisible omis + écart faussé : 6 rouges). `npm run build`, audits
traduction, quoi-de-neuf, icônes, carte-chiffres, bénéfice, données-écrans, style-vintex, studio, cohérence : verts.
Bancs voisins (stats-vitrine, stats-plus, stats-premium, stats-detail, stats-categories, stats-compta, gains-reels,
emails-stats-clairs, benefice-*, vendu-recu, outils-stats, stats-pilotage-place) : MÊMES rouges que `origin/main` le
1er déc. (rouges d'avant, liés au changement de mois — voir `2026-12-01-bancs-mois.md`), aucun nouveau. budget-vitesse
(journée, Argent) : vert ; morceau Stats +15 Ko JS / +12 Ko CSS non compressés, `index` inchangé.
Captures : `livraison/stats-*.png` (hors dépôt).
À faire plus tard (pas fait, bancs d'avant liés) : « Vendu par semaine » et « Vendu et reçu », plus bas, redisent une partie de
l'évolution ; les replier demanderait de réécrire stats-vitrine et vendu-recu.

## 6 déc. 2026 · Le job « Bancs sous WebKit » rendu vert, cause par cause (branche `claude/webkit-vert`, PR #1786)
Le job WebKit (Safari, non bloquant) tombait sur ~15 % des passages (18 rouges sur ~130 le 5 déc.), jamais le même banc.
Relevé des journaux CI (runs du 4 et 5 déc.) puis reproduit en local sous WebKit 26.5 (`npx playwright install webkit`).
« Intermittent » n'était une cause pour aucun : cinq défauts, un seul dans l'app.
1. **ventes-ligne-propre « des lignes de vente sont là (0) » (9 rouges) — VRAI DÉFAUT DE L'APP.** Le banc ouvre
   `?tab=cat_ventes`, pose la taille du texte et recharge. `goto` (App.jsx) nettoie l'adresse tout de suite, mais l'écran du
   lien n'arrive qu'après (transition, morceau chargé à la demande) et la reprise montée avait rangé l'écran de DÉPART (Ma
   journée) : un rechargement dans cet intervalle (1 à 3 s sous WebKit chargé, autant sur un iPhone lent) rouvrait Ma journée
   et perdait le lien — contraire à la règle du 4 déc. (« l'actualisation doit être parfaite »). Mesuré : à +1 s l'adresse est
   déjà `/` et la reprise dit `journee`. Correction : `setTab` note où il mène vraiment (`cibleOngletRef`, après Paires, Colis
   et redirection) et `goto` range CETTE place pour la reprise au moment où il nettoie l'adresse. ⚠️ Un premier essai rangeait
   l'identifiant brut `cat_ventes` : la reprise (qui ne redirige pas) rouvrait alors l'ancien écran de Comptabilité — d'où la
   place résolue. Avant : 4/4 rouges en local (capture : Aujourd'hui) ; après : 4 lignes, vert. Le banc n'a pas changé.
2. **iphone-reprise B7 « avant: journee » (9 rouges) — banc.** `toucher` n'attendait que 0,8 s et l'absence de
   `data-en-cours` ; l'onglet s'allume au toucher mais l'écran suit en tâche interruptible : le balayage était joué sur Ma
   journée. Correction : `allerOnglet` attend `.vrm-main[data-ecran]` = l'écran de l'onglet (20 s au plus) ; même règle jugée.
3. **iphone-reprise R1 « segment: "" » (5 rouges) — banc.** Après le rechargement, la rangée du filtre (Leboncoin) était là,
   le segmenté pas encore monté. On attend les deux (15 s) ; un segment repris sur « À envoyer » reste rouge.
4. **iphone-reprise O3 « le grand chiffre passe sous la semaine » x [474,580] (3 rouges) — banc.** Pendant une lecture,
   « versé : lecture… » / « colis : lecture… » sont rangés hors écran (studio-journee.css : absolus, 32 px, overflow caché,
   `clip`) : RIEN n'est peint sur la semaine (capture), mais le banc jugeait la boîte du TEXTE entier. Sous WebKit la lecture
   dure plus longtemps, donc la mesure tombait dedans. Correction : boîtes coupées par chaque ancêtre qui cache, texte
   « lecteur d'écran » ignoré. Preuve en état forcé (lecture posée à la main) : rouge avant, vert après ; mutation (le même
   texte rendu VISIBLE, `clip/overflow/width` levés) ⇒ rouge.
5. **tout-imprimer C « le N° à vérifier DEMANDE » (1 rouge) — banc.** 60 tours de 250 ms (15 s) pour voir la question ;
   sous WebKit à 3 bancs elle venait après (la boucle suivante touchait « J'ai vérifié »). Désormais 90 s d'horloge.
   ⚠️ Un premier essai s'arrêtait au premier PDF (`window.__pdfs`) : l'aperçu avant impression fabrique DÉJÀ un PDF, le banc ne
   touchait plus « Imprimer » et rougissait toujours (vu en CI sur la PR). Mutation (N°23 pas « à vérifier ») ⇒ rouge.
Non retenus : `ventes-e2` V0 (toutes les parties, run du 5 déc. 10 h) venait de la branche `claude/argent-visuel` alors en
travail (réparée au commit suivant) ; « V9 Relier un achat 36 px » (4 déc.) corrigé depuis sur `main`. Les rouges en masse
d'un lot local (goto 30 s, about:blank) venaient d'une machine à charge 60 sur 4 cœurs (autres sessions) : relancés au calme.
Proposition (décision de Julien ou de l'orchestrateur) : rendre le job BLOQUANT après quelques passages verts d'affilée.
### Statistiques sans doublon — un graphique pour le vendu et le reçu (5 déc. 2026, branche `claude/stats-sans-doublon`)
Suite du panorama (#1564), §7 « un nombre s'écrit une fois ». **Ce qu'on a trouvé en regardant les deux écrans** : depuis le
5 déc. (« Argent lisible », `sansPanorama`), l'écran que Julien voit (VRM natif, sous l'Aperçu) n'a PLUS le panorama ; le panorama
ne vit que dans l'écran d'avant (celui des bancs). Sous l'Aperçu, « Vendu par semaine » était dessiné DEUX fois (la carte des barres
de la période, 8 semaines, et la carte façon Santé, 12 semaines) en plus de « Vendu et reçu » (8 semaines, vendu + reçu) ; dans
l'écran d'avant, les trois redisaient l'Évolution du panorama.
**Ce qui part** (src/ecrans/Stats.jsx) : `VenduParSemaineSante` (src/GraphiqueSemaines.jsx et src/graphiqueSemaines.js supprimés),
la carte `sv-barres` (« Vendu par jour / semaine / mois » de la période) et la carte `sp-vr` « Vendu et reçu »
(`GraphiqueVenduRecu`), leurs styles et six clés `stats.*` devenues inutiles.
**Ce qui n'existait QUE dans elles, et passe dans l'Évolution** (src/natif/ecrans/StatsPanorama.jsx, aucune règle de calcul neuve) :
- un site pas lu ou des ventes non comptées ⇒ le vendu de chaque barre est un MINIMUM (« au moins » dans le détail et le tableau,
  « Sans Leboncoin : vendu au moins » — la carte Santé le disait, l'Évolution l'ignorait) ;
- les ventes finalisées sans date de versement, « dans aucune barre » (la note de « Vendu et reçu », `vinted_urssaf_mois.aDater`) ;
- la RAISON d'un reçu pas lu (absent, trop ancien, illisible, en cours — `RAISON_RECU` d'avant, clés `pano.recuRaison.*`) ;
- l'écart d'une barre FINIE avec la précédente (carte Santé ; même règle `ecartSur` que les puces : rien après une barre à 0 €,
  rien sur un minimum, rien sur la barre en cours — elle n'est pas finie) ;
- les ventes de chaque barre dans le tableau « Voir le tableau » (colonne Ventes, dernière : le tableau de la carte Santé l'avait).
Les définitions Vendu (date de vente) / Reçu (date du versement) étaient déjà dans la légende ; le nombre de ventes de la barre
choisie, déjà dans le détail. Rien d'autre n'était propre aux trois cartes (l'année calendaire de `sv-barres` = des mois que les
12 derniers mois couvrent).
**Sous l'Aperçu natif** l'Évolution prend la place de « Vendu et reçu » dans « Plus de chiffres » (`StatsPlus evolution=…`,
enveloppe `.vrm-pano.vrm-pano-seul`), grains **Jour et Semaine seulement** : « Mois » redirait « Chiffre d'affaires » mois par
mois de l'Aperçu (un « Mois » retenu sur l'appareil se lit « Semaine »). L'écran d'avant garde l'Évolution dans le panorama, les
trois grains. Jamais les deux à la fois.
**Bancs et audits réécrits sur l'Évolution (mêmes règles, chacune rouge par mutation)** : `audit-graphique-semaines` (réécrit :
branchement `venduLignes`, « au moins » nommé, écart pas sur la barre en cours, ventes à dater, raison du reçu, tableau avec ventes,
aucune autre carte, pas de « Mois » sous l'Aperçu — 8 mutations, 8 rouges) ; `audit-stats-plus` (le reçu de chaque barre =
`recuPublieEntre` de la ligne de Ventes, lu dans `serieEvolution` ; rouge si on le remplace) ; banc `stats-vitrine` (barres de la
période ⇒ Évolution au grain qui la couvre, calculé à la main, ventes par barre, la barre en cours seule marquée, semaines dites par
leur lundi, aucune ancienne carte) ; `stats-plus` (B : une colonne par semaine, clavier vendu + reçu, 44 px, reçu pas su = « — »,
ventes à dater = la ligne publiée) ; `beaute` (S : 12 semaines, cette semaine à la main, somme = 295 €, toucher / ← au clavier,
« Vendu par semaine » plus redessiné) ; `studio-reste` (les colonnes `data-sante-semaine` / `data-sp-vr-col` sont devenues UN geste,
le graphique). `vendu-recu` ne lisait aucune des deux cartes (il juge Ma journée, Ventes, Comptabilité, la tuile Vendu) : inchangé.
Preuves chiffrées et captures : voir la PR et `livraison/stats-sans-doublon/` (hors dépôt).
## 5 déc. — La rangée Plateformes · Comptes partout : Stock, Colis, Commandes (branche `claude/ligne-plateforme-partout`)
**Demande** (Julien, après Messages #1770) : la ligne « Toutes · logo de chaque site · Comptes » sur le Stock, les Colis et les
Commandes, la même partout. Achats est traité par une autre session (A2) : rien n'y est touché ici.
**Ce qui était là** (mesuré sur un build d'`origin/main`, base inventée de quatre sites, 390 et 1512) : Colis (Ventes · À envoyer,
En route) et Commandes (Ventes · Toutes, Annulées) portent DÉJÀ la rangée depuis #1755 (`BarreSitesComptes`, `useFiltreSites('ventes')`) ;
il n'y avait donc rien à y changer. Le Stock, lui, n'avait que ses deux capsules d'avant (« Toutes · Vinted · Leboncoin », un seul
site ; « Tous », un seul compte VINTED : un compte Leboncoin ne s'y choisissait pas), sans logo.
**Ce qui change (Stock seulement)** :
- `src/ecrans/Stock.jsx` : les capsules (`Filtres`, `MenuCompte`, clés `vrm_stock_filtre_plat` / `vrm_stock_filtre_compte`, plus lues)
  sont remplacées par LA rangée (`BarreSitesComptes ecran="stock"`), posée par `src/stockV2/StockV2.jsx` juste sous le titre (à la
  place du menu « Toutes · Tous », `MenuPlateforme`) ; dans le DOM d'avant des bancs, à la place des capsules. Le choix est retenu comme
  sur les autres écrans (`vrm_filtre_plateformes`, `stock` ajouté à `ECRANS_FILTRE`) ; les comptes, par vendeur.
- Le site et le compte d'un article = ceux de SES annonces lues (`src/stockAnnonces.js` `sitesDe`, qui garde maintenant l'IDENTIFIANT
  du compte : uid Vinted, `compteLbc` Leboncoin ; `compteId` posé par la lecture). Un compte = `vinted:{uid}`, `leboncoin:{id}`, sinon
  le site et le nom lu (eBay). Deux comptes Leboncoin au même nom « Moi » sont DEUX entrées. Un article sans annonce lue (fiche « à
  poster », rangé plus en ligne) n'a aucun site : il n'est montré que sous « Toutes » (§5, jamais deviné).
- La règle est celle d'Annonces (un article est gardé si UNE de ses annonces passe les sites ET les comptes cochés), écrite une fois
  dans `src/filtrePlateforme.js` : `optionsComptesArticles`, `gardeSitesComptes` (une ligne sans `annonces` se lit comme avant).
- Les nombres : chaque puce = les articles EN LIGNE de ce site (un article sur trois sites compte dans les trois) ; « Toutes » = le
  nombre « En ligne » du Stock. Le filtre suit partout où l'ancien suivait (liste, « À ranger », cases estompées, « Ranger N »).
- Repères pour les bancs : `data-sr-sites` / `data-sr-comptes` sur chaque rangée (rien quand rien n'est lu).
- `scripts/bancs/stock-annonces.cjs` (F, V1) passe par la nouvelle rangée.
**Preuves** — banc `scripts/bancs/ligne-plateforme-partout.cjs` (vrai `dist/`, base inventée : Vinted 3 comptes, Leboncoin DEUX comptes
« Moi », eBay, Vestiaire, une fiche « à poster » sans annonce ; 390 sombre tactile et 1512 clair) :
- sur la branche : 57 verts, 0 rouge ;
- sur un build d'`origin/main` : 23 rouges, tous sur le Stock (S1–S5 : aucune rangée) ; V1–V3 (Colis, Commandes) VERTS — la rangée y est
  depuis #1755, le banc garde qu'elle y reste ;
- mutation `gardeSitesComptes` sans effet : S2, S3, S4 rougissent ; mutation `cleCompteLigne` par le nom seul : S3 rougit (les deux
  « Moi » n'en font qu'un).
Captures avant / après : `livraison/ligne-plateforme/` (hors dépôt).
## 5 déc. · « État des comptes » : la santé de chaque compte, sur tous les sites (lot sante-comptes, branche `claude/sante-comptes`)
**Demande** : UN endroit visuel qui dit, par compte (Vinted, Leboncoin, Vestiaire, eBay) : branché ou non et dans quel
navigateur ; lu quand ; pause ou vérification Vinted en cours (heure de reprise, requête refusée si connue) ; les envois du
jour face aux plafonds ; le geste évident qui répare. Ajout du coordinateur (même jour, capture de Julien « Compte restreint
jusqu'au 09 12 2026 ») : l'état du compte chez Vinted — « Restreint jusqu'au … », « Suspendu », « pas su » — et « Voir sur Vinted ».
**Ce qui existait, et ce qui a été étendu (rien reconstruit)** :
- la santé du panneau (ext. 5.420 `santecomptes`, `sante.comptes` de `etatPourApp` : actions h/j, favoris, pause, arrêt) était
  déjà montrée dans « Brancher VRM » (`?tab=extension`), mais repliée sous « Détails » et pour Vinted seul : **c'est elle qui
  est étendue** en « État des comptes », montée en clair sous la progression, et le groupe replié est retiré (même source) ;
- `useBrancher` / `etatBrancher` (1er déc.) donnent déjà branché · à ouvrir · vérification · délié · pas su et LE geste, pour
  les quatre sites : le tableau les range, il ne recalcule rien ; `pageExtension` donne l'ouverture et la dernière lecture ;
  la jauge `actions_compte_*` (tous navigateurs) donne actions/h, jour, prudence, vérification ;
- « Tout va bien ? » (sondes de la base et des envois) et « Ordinateur serveur » (profils) parlent d'autre chose : non touchés ;
  « En direct » reste sous « Détails ». `peutAgir` n'est pas modifié (le tableau ne fait que lire).
**Règle** : `src/brancher/tableauComptes.js` (pure). Sources, toutes déjà là : l'extension de CE navigateur (`pause`,
`sante.comptes`), `actions_compte_*`, `harvest_*` (dates), `ext_appareil_*` (nom du navigateur), `ebay_comptes` /
`ebay_orders*`, `panel_comptes_etat` (état du compte chez Vinted, lu par `useComptesBloques`), et une seule projection
nouvelle d'une ligne déjà écrite : `panel_diag_capture` → `rates.vinted_pause` (code, famille, minutes, heure) — elle sert
la pause quand l'appareil n'a pas d'extension (téléphone). Aucune requête vers Vinted.
- Trois états partout : `undefined` « … », `null` « — · la raison » (compteur pas publié, pas d'extension ici, dates pas
  lues, liste pas lue, requête pas publiée), valeur. Un compte sans jauge n'est JAMAIS « 0/50 ».
- **Requête refusée** : l'extension (5.475) range `req` {m, h, c} dans `vrmPauseVinted`, mais ne la transmet pas à l'app
  (`etatPourApp.pause` = `{ jusqua }`, `sante.comptes[].pauseStatut` seulement, diagnostic sans `req`). Le tableau lit `req`
  s'il arrive un jour sous cette forme (exigé par l'audit), sinon « — · pas publiée par l'extension ». Pour l'avoir : une
  ligne dans l'extension (`pause: { jusqua, req }` dans `etatPourApp`) — **pas faite ici** (l'extension appartient à
  d'autres sessions).
- **Restreint / suspendu** : lu dans `panel_comptes_etat.comptes[uid]`, forme de PR #1785 (pas encore fusionnée au moment
  du lot) : `restriction = { sorte: 'restreint' | 'suspendu', jusqua: 'AAAA-MM-JJ' | null, depuis, vu, preuve, fin? }`, plus
  `etat: 'banni'` (profil lu). Sans `fin` = EN COURS, même après sa date (seule une lecture fraîche la lève, règle de #1785) ;
  `fin` posée = levée ⇒ « Aucune restriction ». Champ absent (extension d'avant), sorte inconnue ⇒ « — · état pas encore
  lu », jamais « aucune restriction ». Un jour se range à midi UTC (le même jour à Paris : un 23 h 59 UTC affichait le
  lendemain).
- **Gestes** (un toucher) : Ouvrir Vinted / Leboncoin / Vestiaire (lu il y a plus de 24 h, pas ouvert), Reprendre
  (vérification), Relier eBay (mène à l'espace eBay, où est « Reconnecter »), Voir sur Vinted (restreint, suspendu :
  `vinted.fr/member/{id}`), Relire (pas su). Une pause ou une prudence repart seule : aucun bouton, l'heure.
- Visuel : une carte par compte (logo, nom, étiquette OK · À faire · En pause · Pas su), une bande d'encre pour restreint /
  suspendu, trois faits courts, trois jauges ; aucune teinte (ni vert, ni orange, ni accent) ; « Pourquoi ? » unique.
**Preuves** : `scripts/audit-tableau-comptes.cjs` (38 contrôles sur les vraies règles, `--prouve` 15/15 mutations) ;
`scripts/bancs/tableau-comptes.cjs` (trois scènes `tableau`, `pause`, `inconnu` × 390 tactile / 1512 × clair / sombre,
données inventées, pont d'extension simulé ; data-*, débordements, 44 px, aucune teinte, gestes en un toucher) — rouge sur
`origin/main` (aucun tableau). Captures : `livraison/sante-comptes/` (hors dépôt).
Geste de Julien : aucun.
### 6 déc. — Vitesse d'ouverture hors CSS (branche `claude/vitesse-ouverture-5dec`)
Demande : le job CI « Vitesse d'ouverture (Ventes, non bloquant) » est rouge partout ; rendre l'ouverture plus rapide SANS
toucher la feuille de style (chantier A3 à part), Ma journée intacte.
**Pourquoi le job est rouge** (`scripts/bancs/ouverture.cjs` scénario 11, iPhone 390 tactile, CPU ×4, 4G lente 150 ms /
1,6 Mbit/s, base `_base-volume`). Cibles `SEUILS_11` : copie ≤ 1 s, Ventes prêt ≤ 3 s à chaud ET à froid. Journal CI du 5 déc.
(job 145809178493) : **à froid 16,6 s**, à chaud 6,9 s et 6,8 s, copie 1,06 s puis 0,78 s — 4 rouges. Ce n'est pas un réglage
manqué : à froid, 1,6 Mo de JS + ~0,4 Mo de CSS à 1,6 Mbit/s font déjà ~10 s de transfert ; à chaud, le fil principal est
occupé ~6 s (style recalculé sur ~28 900 règles, rendu de Comptabilite).
**Profil (2e ouverture à chaud, ×4, échantillons CDP — `PROFIL=`, `PROFIL_QUOI='à froid'`), les 5 plus gros coûts hors CSS** :
1. le TRANSFERT à froid : ~60 petits morceaux « ensuite » et Comptabilite (≈ 600 Ko) posés en `modulepreload` basse priorité
   DÈS index.html partageaient la bande avec le morceau App (970 Ko) — App arrivait à 11,1 s (`JS_11=1` : chaque fichier et
   l'heure de sa fin) ; « basse priorité » ne suffit pas (HTTP/1.1 du banc, serveur qui ne l'honore pas) ;
2. le rendu de Comptabilite (`UR`) : ~0,9 s, dont un bloc « bordereaux » recalculé à chaque rendu sans mémo (~0,35 s) et les
   calculs `useCalcul` (~0,45 s) — pas touché : il touche des règles de colis/impression, à mémoriser avec ses propres bancs ;
3. l'effet de mise en page de la barre de Ventes (`--n-fsc-h`) SANS liste de dépendances : hauteur relue (mise en page forcée) et
   ResizeObserver recréé à CHAQUE rendu de Ventes : ~0,6–0,8 s ;
4. `document.getAnimations()` des entrées calmes (src/entreesCalmes.js) : ~0,7 s, mais dans un rAF juste avant le recalcul de
   l'image — coût déplacé, pas doublé (même constat que le 5 déc. pour les lectures de mise en page différées) : pas touché ;
5. ~85–100 lectures à l'ouverture (`fetch` natif ~0,5 s de processeur à lui seul) ; lectures en double : voir ci-dessous.
Rendus de la coque : AppCoeur ~0,2–0,3 s au total (pas un sujet). localStorage : `getItem`/`setItem` < 0,1 s. Images : rien
de lourd avant l'écran prêt.
**Corrigé** :
- `public/demarrage-app.js` : les préchargements en basse priorité (`data-js-ensuite`, `data-js-ouverture`) partent quand les
  morceaux de `data-js` sont arrivés (ou en échec) ; navigateur sans `modulepreload` : comme avant. Mêmes fichiers, même ordre.
- `src/natif/ecrans/Ventes.jsx` : la barre collée est mesurée quand son élément change (ref par état, `[elHaut]`), puis par
  le ResizeObserver — plus à chaque rendu.
- `src/lecturesPartagees.js` (PR #1804 à part) : jamais deux lectures identiques en vol — une lecture retirée du partage par
  une écriture est attendue (≤ 1,5 s) avant que l'identique reparte (banc charge-navigateur « coupe », `ebay_programmees` ×2).
**Mesure** (scénario 11, 4 passages en alternance avant / boot seul / tout, même machine, médianes) :
| | à froid | chaud | chaud (2e) | JS reçu avant prêt (froid) |
|---|---|---|---|---|
| `main` | 16,75 s (16,6–17,3) | 9,2 s | 9,0 s | 1 585 Ko |
| + préchargements après App | **14,8 s** (14,3–15,3) | 10,9 s | 8,9 s | 1 130 Ko |
| + barre de Ventes (tout) | **15,1 s** (14,4–15,4) | 9,4 s | 9,2 s | 1 131 Ko |
À froid : −1,7 à −2 s, hors du bruit (les plages ne se recouvrent pas). À chaud : dans le bruit (±2 s d'un passage à l'autre
sur cette machine partagée) ; l'effet de la barre se voit au profil (590 → 187 ms échantillonnés) mais pas à l'horloge — le
fil principal reste tenu par le style.
**La cible 3 s n'est pas tenue et ne le sera pas sans** (1) la feuille de style découpée par écran (A3), (2) le morceau App
découpé (R7 : 970 Ko compressés avant le moindre écran ; à 1,6 Mbit/s, ~5 s de transfert à lui seul). Le budget n'a PAS été
relevé : la PR propose à Julien de choisir (cible « 4G lente » réaliste, ou autre profil de réseau pour le froid).
Diagnostic ajouté au banc (facultatif) : `JS_11=1`, `RENDUS_11=1` (copie instrumentée de la dist), `PROFIL_QUOI`.
## Ligne déplacée de CLAUDE.md §9 (6 déc.)
- **6 déc. · WebKit vert** : 5 rouges intermittents (1 vrai : reprise d'un lien) · `historique-interface-stock.md` · geste : aucun.
## 3 déc. — Chasse aux défauts visibles (branche `claude/chasse-3dec`)

Julien veut l'app « prête ce week-end » : rien de cassé, rien de laid. Parcours de 29 écrans et sous-écrans (Aujourd'hui,
Annonces et ses sites, Ventes, Colis, Achats, Messages, Stock, Argent, Compta, Paramètres, Menu, Brancher VRM, Litiges,
Ma semaine, Communauté, Ordinateur serveur, Automatisations, Mes comptes, E-mails, Masqués, Parrainage, Connexions, la
loupe, la fiche d'une paire) à 390 px tactile et 1512 px, sombre, base INVENTÉE (`design-passe.cjs` / `_base-volume`),
chaque capture regardée, plus une sonde (débordement horizontal, « undefined/NaN/n/d », clé de traduction brute, couleurs,
erreurs JS). Aucun débordement horizontal, aucune erreur JS, aucune clé brute, aucune valeur « undefined/NaN » trouvés.

Corrigé (CSS ou affichage seulement ; aucune règle, aucun chiffre, aucun geste changés) — chaque correction a son banc,
rouge sur le build d'avant, vert après :
- **Petit titre sous les icônes** (390, Aujourd'hui, Mes comptes défilés : « Aujourd’[icône]hui ») : la colonne de droite
  de `.n-barre-titre` passe de `minmax(0, 1fr)` à `minmax(min-content, 1fr)` ; page en haut, le petit titre invisible ne
  prend plus de place (il coupait le retour en « Par… » sur Connexions de l'extension). Banc `barre-titre-chevauche`.
- **Bouton plein serré** (fiche à 390 : « Choisir l’achat ou saisir le prix » sur deux lignes touchait le haut et le bas
  du fond) : `padding-block: 5px` sur `.n-bouton[data-n-variante="plein"]` (une ligne : rien ne change). Banc
  `bouton-plein-respire`.
- **Outils de la barre latérale coupés** (1512, chaque écran : « Monta… », « Présen… » ; « Vorfüh… », « Scansi… » en
  allemand et italien) : chaque case prend la largeur de son mot (`flex: 1 1 auto`, `width: auto`). Banc
  `outils-laterale-mots` (5 langues).
- **Code de retrait pas lu muet** (Achats, carte du téléphone : un « — » seul sous un trait) : la carte écrit « Code pas
  encore lu » (clé existante `ak.codePasLu`, en légende) ; le tableau de l'ordinateur garde son « — » sous le titre de
  colonne. Banc `achats-carte-code`.
- **Indices de recherche coupés net** (390 : « Chercher : papier, URSSAF, numé », « Rechercher un achat, un N°, un ») :
  `text-overflow: ellipsis` sur les trois champs de recherche. Un champ qui a le focus (la loupe) reste coupé : Chromium
  n'y dessine pas les « … ». Banc `champs-indice-coupe`.

Vu et laissé (pas sûr ou pas local) : à 390 la tête collante d'Achats (compte, recherche, action, compte, trier, filtres,
onglets) prend ~290 px quand on défile ; Ventes ouvert par Colis (`cat_bord`) arrive défilé, son grand titre à moitié
sous la barre ; la case « Bénéfice · mois » d'Aujourd'hui (390) écrit « prix / d’achat / manquants » sur trois lignes ;
« À retirer · 0 / Rien à retirer » dit deux fois la même chose ; les libellés des tuiles du Menu portent
`hyphens: auto` (rien de coupé en français) ; l'avatar « A » des conversations est en partie couvert par la vignette de
l'article.

## 7 déc. 2026 — Ventes au chargement : l'instantané à part est retiré

Photo de Julien au téléphone (« Regarde quand ça charge ça peut pas être comme ça ») : « Vu à 16:44 » posé sur
« 453 € vendu », tuiles coupées (« 1 », « 4 », « Ve », « À en »), objectif qui sortait à droite, rangées « Vinted » vides.
Ce n'était pas la COPIE de l'écran (`src/CopieEcran.jsx`) mais l'ancien instantané de Ventes du 9 nov.
(`VentesInstantanee`, `src/ColisVentesInstantanes.jsx`), montré quand aucune copie n'était prête : une mise en page à part,
restée celle d'avant VRM natif. Reproduit au banc (390 px, sombre, lectures tenues, copie effacée).
Retiré comme celui d'Annonces le 23 nov. : ni montré ni rangé (`CaptureVentes` retiré). Sans copie, Ventes montre son
squelette ordinaire, à la forme de l'écran. `audit-ecrans-restes` D5 (rouge sur le code d'avant). Le banc
`colis-ventes-instantanes.cjs` (hors CI) part avec le composant ; `src/colisVentesInstantanes.js` reste (tests unitaires).

## 7 déc. — Ventes « À envoyer » : expédiée encore listée, glisser à moitié, N° absent (capture iPhone de Julien, sombre, 390 px)

Ce que montrait sa capture : l'Adidas Handball Spezial, expédiée depuis longtemps, encore « À envoyer · Attente Vinted ·
4 j de retard » ; la rangée restée à moitié glissée, le bouton révélé en bloc blanc rectangulaire, « Imprimer » coupé par
le bas, « Relié » qui ne suivait pas la carte ; deux cartes sans plaque N°.

**A. La vente partie restait « à envoyer » (cause prouvée par le code et par le banc).** Depuis le 23 nov., la liste des
ventes répond 404 : `orders_sold` reste figé à son dernier état (« à expédier »). L'extension relit le DÉTAIL de chaque
vente (`harvest_{uid}_txn_{n°}`), mais `aExpedier` ne regardait que la liste et les états bloquants (`txnBloqueEnvoi` :
finalisée, annulée…) ; un colis PARTI dans le détail ne la faisait sortir que si la vente avait un e-mail de bordereau
récent (`lireEnvoisVinted` ne lit que ces n°). Correction : `txnPartiPlusFrais(tx, o)` (src/App.jsx) — l'état de la
livraison de SA transaction (`ship_status_title` : déposé, expédié, acheminement, transit, livré, réceptionné, remis)
lu PLUS TARD que la liste de SON compte (`_harvestSeen[uid_orders_sold]`) ⇒ partie ; par le n° de transaction
seulement, l'état le plus frais gagne (§5). Branché dans `aExpedier` et, pour les ventes connues par e-mail ou par leur
seul bordereau, dans `venteEmailPartie` (Comptabilite.jsx), UNE règle pour À envoyer, Colis et Ma journée.
Le cas « détail relu 400 d'une vente au bordereau récent » était déjà juste sur main (mesuré : le banc le montre vert
avant) ; le cas rouge avant est la vente de la liste périmée sans e-mail de bordereau. ⚠️ Pas mesuré sur SA base
(aucun accès à son projet depuis cette session) : si l'Adidas reste listée après déploiement, lire sa ligne
`harvest_*_txn_{n°}` (côté, `shipment.status`, `capturedAt`) avant de toucher la règle.

**« 4 j de retard »** : la règle était juste (`echeanceCourteColis` ne dit « retard » que sur une limite LUE dans l'e-mail
du bordereau ; une estimation dit « à vérifier »). Le faux retard venait de A.

**B. Sans plaque N°** : une vente connue par e-mail ou bordereau seul n'a pas encore d'identité d'annonce, donc aucun N°
(jamais deviné par le titre). La rangée dit « N° à poser » (`data-vn-num-a-poser`, `vn.numAPoser`), la fiche dit pourquoi
(`vn.numAPoserPourquoi`, sous « Pourquoi ? ») et offre le geste : « Choisir la vente de ce bordereau » (avec bordereau)
ou « Poser le N° ».

**Glisser (src/natif/Rangee.jsx, natif.css).** Causes : le pied (`.n-rangee-pied`, opaque, au-dessus) recouvrait le bas
des actions, qui prenaient toute la hauteur de la rangée ⇒ « Imprimer » coupé ; le pied ne glissait pas avec le corps ;
en sombre l'action prenait `--n-plein` (#C9D6E3, presque blanc) ; un relâcher hors de la rangée (pointerup perdu)
laissait la position intermédiaire. Corrections : corps ET pied translatés ensemble ; filet `pointerup`/`pointercancel`
sur window pendant le geste ; à chaque rendu hors geste, la rangée est recalée (0 ou −largeur exactement, jamais entre) ;
actions en tuiles aux jetons (`--n-appui`, `--n-encre`, contour `--n-bord`, rayon carte, 44 px mini, libellé sans
coupure). « Relié » devient une information discrète dans la méta (texte vert, sans pilule), plus un gros bouton centré.

**Preuve** : banc `scripts/bancs/ventes-glisser.cjs` (390 px tactile, sombre et clair, `_base-volume`, glissements par
touch CDP à 40 % ⇒ fermée, 70 % ⇒ ouverte exactement ; libellé visible par `elementFromPoint`, 44 px, luminance la nuit,
pied qui suit, défilement et toucher ailleurs referment). origin/main : 30 OK · 11 KO ; après : 43 OK · 0 KO. Audits
verts : statuts (nouveau test k), ventes-relier-achat, traduction, quoi-de-neuf, boutons, style-vintex, icônes,
glisser-colis, relier-glisser, coherence, couleurs-anciens-ecrans.

## 7 déc. · Téléphone : moins de texte (branche `claude/telephone-moins-texte`, ext. 5.574.0)

Julien, sur ses captures iPhone : « ok bien mais pour le téléphone trop de texte ». Règle (CLAUDE.md §7) : une phrase visible
par bloc (≤ 8 mots), le reste sous « Pourquoi ? » ; une même phrase sur chaque ligne est UNE phrase (en tête du groupe).
Aucune règle métier ni aucun chiffre ne change : on déplace ou on raccourcit des mots.

**Mesuré d'abord** (banc neuf `scripts/bancs/telephone-moins-texte.cjs`, 390 px tactile, base de `design-passe.cjs`) — mots vus
avant → après : Aujourd'hui 106 → 106 · Annonces 145 → 135 · Ventes/Colis 415 → 245 · Achats 84 → 81 · Argent 67 → 67 ·
Messages 525 → 525 (presque tout des messages : données) · Stock 54 → 50 · Réglages 66 → 66. Le banc juge M (plafond de mots
par écran, `_telephone-mots-plafonds.cjs`, ne fait que descendre), L (aucun bloc > 8 mots), R (aucun libellé sur > 2 lignes
rendues), D (aucune phrase DE L'INTERFACE — une valeur de `src/i18n/langues/fr` — sur 3 rangées ou plus ; titres et messages
sont des données). Rouge sur le dist d'avant (7 rouges : « Relier un achat » ×30, « à vérifier » ×27, « sans bordereau » ×15,
« Lecture seule » ×3, quatre phrases de 9–10 mots), vert après ; `MUTATION=long` rougit L et R.

**App** :
- `src/natif/texteCommun.jsx` (`texteCommun`, `PointDit`) : une échéance qui n'est pas une date (« date limite à lire »,
  « à vérifier ») partagée par les lignes s'écrit une fois — sous le titre de « À envoyer » (Aujourd'hui) et au-dessus de la
  liste de Ventes (« Date limite : à vérifier », `data-vn-limite-commune`) ; la ligne garde un point (mot entier au lecteur
  d'écran et au survol, `data-vt-limite-point`). Deux états différents restent écrits sur leur ligne.
- Ventes au téléphone : « sans bordereau » se tait sur la rangée quand la ligne « À faire · N sans bordereau » le dit (lu au
  lecteur d'écran) ; « Relier un achat » devient son icône dans un rond (`data-vl-court`, nom en `aria-label`/`title`).
- Relancer au bon moment : « 20 j sans vente » sur la ligne, « Offres pas encore lues » une fois sous la liste.
- Annonces : le cadenas seul par compte (comme Messages, 1er déc.) au lieu de « Lecture seule » répété.
- L'état d'une lecture (`EtatLecture`) : la raison en titre, le geste dessous (mêmes mots, deux blocs) ; phrases raccourcies :
  `ea.rangee.vide`, `plus.carnet.sous`, `uxr.vide.stockDetail` (5 langues).

**Panneau (ext. 5.574.0)**, mesuré dans `panneau-telephone.cjs` (texte vu ≤ 8 mots, ≤ 2 lignes, mots par page avec `MOTS=1`) —
avant → après : Accueil 75 → 65 · Messagerie 108 → 44 · Favoris 142 → 125 · Automatisations 141 → 23 · Paramètres 358 → 205 ·
File d'actions 75 (c'était l'Accueil) → 12 :
- Automatisations : la description coupée (« … ») de chaque ligne se tait au téléphone (entière en tête de sa page).
- Paramètres : notes (vacances, sauvegarde, compte précieux, gestes appris, ordinateur serveur, outil tiers, logo) sous
  « Pourquoi ? » (`pq7`) ; « Plus vite = plus de risque. » visible, la phrase entière dessous ; fourchettes « 8–15 s, au hasard ».
- Messagerie : « lu il y a … » se tait au téléphone (« Mis à jour … » le dit) ; Favoris : l'offre en ligne, message et plancher
  repliés au téléphone (au survol) ; Commandes : le filtre « Sans bordereau ».
- **Défaut corrigé** : `file` manquait à `ONGLETS5` — le bouton « File d'actions » ramenait à l'Accueil.
- `grand-panneau.cjs` : les fourchettes jugées au format « 8–15 s, au hasard » ; `compte-neuf-lectures.cjs` : « Ouvre Vinted »
  accepté en début de ligne.

Geste de Julien : installer l'extension 5.574.0 (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).

## 7 déc. 2026 — Revue des boutons et des textes (branche `claude/revue-textes-boutons`)

Une revue contradictoire avait confirmé 33 défauts (boutons et textes). Chacun a été relu sur `origin/main` avant d'être touché.

**Priorité 1 — Vestiaire · J'aime (`src/AimesVestiaire.jsx`).** Une pastille « −10 % · 90 € » envoyait l'offre à toutes les
personnes d'un coup, sans question, et restait touchable pendant l'envoi. Désormais : la pastille passe par
`agirOuPanneau` (la porte de l'app) avec `confirmer` = la feuille commune, titre `aimesVc.envoyer` (le PRIX et le NOMBRE de
personnes, au plus `PAR_TOUCHER`) ; « Annuler » ⇒ rien ne part. Pendant l'envoi, toutes les pastilles sont éteintes
(`BoutonAgir bloque`, `data-agir-bloque`). Les deux explications empilées (dont une qui contredisait les pastilles) sont
devenues une phrase courte, le reste sous « Pourquoi ? ». Preuve : `scripts/audit-aimes-vc-confirmer.cjs` rend le vrai
composant dans Chromium (porte simulée) — vert ; rouge sur l'arbre d'`origin/main` (`--avant`) ; rouge sous 4 mutations
(`--prouve` : confirmation retirée, nombre de personnes retiré, pastilles non bloquées, envoi direct).
`audit-agir-boutons` suit la nouvelle porte de `BoutonAgir` (`v.ok && !bloque`).

**Textes restés en français, passés par `tr()`** (clés `rt.*`, fichier `src/i18n/langues/<l>/revueTextes.js`, fr puis
en/es/it/de) : alerte « déjà relié », alerte de forme Vinted, alertes de modération (y compris la phrase tronquée d'une
annonce masquée), annonces masquées / à compléter, écran Leboncoin, double vérification (nom d'appareil daté dans la
locale), changement de mot de passe (plus jamais le message anglais brut de GoTrue : `erreurAuthLisible`), retours
Google/Discord (le nom du fournisseur lu dans `OAUTH_PROVIDERS` : Apple n'est plus appelé « Discord »), déconnexion
(les mots de `TEXTES_DECONNEXION`, module pur, sont traduits dans l'app), « ce que l'extension ne sait pas encore »
(liste dans la langue, le détail sous « Pourquoi ? »), feuilles de saisie / confirmation / choix / vérification,
panneau de synchronisation (heure dans la locale, raison reconnue à l'affichage seulement : `natureEchec` lit toujours
la phrase française émise), rappels (« aujourd'hui / demain / hier » par la règle en heure de Paris, sinon la locale),
note d'une paire, corbeille, point de restauration (phrase raccourcie), lettre d'archive (≤ 8 mots), réponses rapides
par défaut (celles qu'il a écrites ne changent jamais ; « disponible » reconnu dans les 5 langues pour la règle A13),
fraîcheur des annonces (phrases entières au pluriel, plus de « s » collé), statut fiscal (`regimesFiscaux()`, les `id`
inchangés). Le texte français affiché est resté mot pour mot là où un banc le lit.
`audit-traduction` couvre 8 fichiers de plus et 18 fonctions d'`App.jsx` (mutation : un texte remis en dur ⇒ rouge).

**Boutons.** « Réessayer » des alertes eBay : `sb-lien`, 44 px. « Masquer » de l'alerte « déjà relié » : `BoutonBase`.
La feuille « vérifier avant de publier » dont toutes les alertes ont été coupées ne dit plus « Corriger / Publier
quand même » mais un seul « Continuer » (même `data-verif-publier`).

**Sautés.** Défaut 10 (« Infos cachées » dit « paires ») : déjà juste — `tr()` prend la variante `.art` hors Sneakers.
Restent en français, hors de cette revue : les phrases de `NAV` (noms du navigateur) glissées dans la fraîcheur, les
lignes de `src/verifAnnonce.js` / `src/messageSur.js`, `src/auth/erreursOAuth.js` (recopié dans l'extension).

**Suite (même soir).** La CI « comptes-et-reception » était rouge : `scripts/tests/lbc-annonces-interface.cjs` rend
`src/AnnoncesLeboncoin.jsx` SEUL, sans le français de l'app, et l'écran migré affichait ses clés (« rt.lbc.f.pause »
au lieu de « En pause »). Rouge sur la tête de la branche, vert sur `origin/main` : la faute était la nôtre. Corrigé dans
le code, pas dans le test : les clés `rt.lbc.*` vivent dans `src/i18n/langues/<l>/revueLbc.js`, que l'écran pose lui-même
(`ajouterTextes`, comme `AppInstallable`) et que `<l>.js` étale aussi. Vert après.
Banc `textes-visibles` : « Crée l'article… » (Annonces) tient en 7 mots ; la ligne d'état « jamais lu »
(`src/EtatLecture.jsx`, Messages, Ventes, Achats, Argent) dit le fait en une phrase courte (`lecture.court.*`) et le
geste — le compte à ouvrir — sous « Pourquoi ? » (`lecture.geste`).
**Fusion de main (8 déc.)** : `src/EtatLecture.jsx` avait été réécrit en même temps par `claude/telephone-moins-texte`
(la raison en titre, le geste dessous, les deux visibles). La version de main est gardée telle quelle (son comportement
gagne) ; les clés `lecture.court.*` et `lecture.geste` de cette branche, devenues inutiles, sont retirées des 5 langues.
`ea.rangee.vide` : la phrase plus courte de main est gardée.

## 8 déc. 2026 — Moins de phrases, plus de boutons (branche `claude/moins-de-phrases`)

Julien (8 déc.) : « le moins de phrases possible stp, au pire tu fais des phrases explicatives », puis « du coup que des
boutons sinon ». Règle appliquée : un nombre, un libellé, une icône ou un bouton parle ; une phrase qui demande un geste
devient un BOUTON (icône + verbe, `Actions`) ; ce qui explique va sous « Pourquoi ? » (`Pourquoi`) ; rien n'est retiré
de ce qui dit la vérité (« — », « au moins », couverture). Ventes (et Colis, `?tab=cat_bord` ouvre Ventes) laissé à la
PR #1837 ; l'extension laissée à son chantier (5.579.0).

- `src/EtatLecture.jsx` (Ventes, Achats, Argent, Messages) : la raison seule (« Favoris en cours de lecture »), le bouton
  « Ouvrir Vinted » (jamais pour une panne « on s'en occupe »), la phrase entière — les comptes nommés — sous « Pourquoi ? »
  (`compte-neuf-lectures` lit `textContent`, la phrase y est toujours). Glyphe `link` ajouté à `GLYPHES`.
- Aujourd'hui : porte-monnaie pas lu ⇒ « — » + bouton « Ouvrir » (avant « Ouvre ton porte-monnaie Vinted ») ; « 7 prochains
  jours » sans sous-titre ; « Fixer un objectif ».
- Annonces : « En attente de publication » sans le sous-titre vide ; « À l'instant » (`tableau.maj.instant`).
- Achats : titre « Pour mieux acheter » (gardé en `aria-label`) et sous-titres explicatifs retirés ; « Achats hors plateforme »
  sans « Brocante, fournisseur… » quand la liste est vide.
- Argent · Vendu : « En décembre » (la règle « au jour de la vente » sous « Pourquoi ? »), « −16 % vs novembre » ;
  « Toutes mes statistiques » retiré (l'onglet « Statistiques » est juste au-dessus).
- Stock vide : « Aucun meuble », sans détail ; « Créer un meuble » avec son icône.
- Paramètres : « 1 chose à régler » (les mots d'Aujourd'hui) au lieu de « Tout va bien ? Pas tout à fait » ; la phrase de
  la déconnexion sous « Pourquoi ? ».

Mots vus à 390 px (sombre, `telephone-moins-texte`, main → après) : journee 118 → 106 · annonces 135 → 127–130 ·
achats 81 → 64 · argent 67 → 55 · stock 50 → 42 · reglages 66 → 63 · messages 565 → 562 (données). Plafonds baissés
(`_telephone-mots-plafonds.cjs`) ; le banc rougit sur le build de main pour les six écrans (`BANC_DIST`). `textes-visibles` :
0 texte long partout sauf Ventes ⇒ plafonds à 0. Banc ajouté en CI, part 1, `ECRANS=journee,annonces,achats,argent,stock,reglages`.
Messages dépassait déjà son plafond sur main (565 > 525 : des conversations, données) — à revoir avec son chantier.
`DETAIL=1` sur le banc imprime chaque texte vu avec son nombre de mots.

### 8 déc. 2026 (suite) — pilules « Contour actif » (même branche `claude/moins-de-phrases`)

Julien a choisi le 8 déc., parmi les essais, le style « Contour actif » pour les boutons et les pilules. UNE définition :
`src/natif/contour.css` (classe `n-contour`), posée par `Puce` (`src/natif/Puce.jsx`, toutes les rangées de pilules :
Annonces, plateformes et comptes, Stock, idées, fiche sneakers, tableau de travail), par `Actions` (les actions secondaires ;
le plein reste LE geste) et par `ChoixCompte` (le choix de compte d'une rangée). Le dessin : rond 999 px ; 34 px DESSINÉS
(`--n-h-pilule`, dans `::before`) dans une zone de toucher de 44 px (le bouton) ; filet neutre de 1 px (`--n-bord`), fond
transparent ; texte 13 px normal (`--n-encre`) ; icône au trait de 16 px (prop `icone`) ; chevron de menu 12 px à 55 % (prop
`menu`, ou la classe `n-contour-menu` sur un chevron existant) ; choisie (`aria-pressed`, `.is-actif`) : pleine,
`--n-pilule-actif` / `--n-sur-pilule-actif` en 600 (#F2F2F5 / #16181D en sombre, l'inverse en clair). Les pilules intérieures
que dessinaient les écrans (`n-ad-puce-pilule`, `n-i29-pilule`) ne dessinent plus rien. Le style « pilule calme » posé plus tôt
le même jour dans `actions.css` est remplacé par celui-ci.
Banc `scripts/bancs/pilules-contour.cjs` (390 px tactile, sombre et clair ; juge le rendu : zone, hauteur dessinée, rayon,
filet, neutralité, fond, police, poids, plein choisi, chevron) : rouge sur le build de main, vert après.
Nom : la branche parallèle `claude/achats-entete-propre` n'avait rien poussé ; `Pastille` existait déjà (un compte ou un état
court, non cliquable) — d'où `Puce` pour la pilule qu'on touche.
## 8 déc. — Scanner plein écran (capture iPhone de Julien : « Regarde c'est pas ouf et ne mets pas le logo en haut de la caméra »)

**Ce qu'il voyait** (`src/ScannerRetrouver.jsx`, ouvert par le disque « + », la barre du haut, Colis) : la vidéo dans une
boîte étroite (~64 % de la largeur) entourée de noir, des coins bien plus larges que la vidéo, le titre « Scanner » sur la
caméra, une phrase « Vise le code-barres du colis ou du bordereau. », un « 2× » en bulle blanche pleine.

**Ce qui mentait** : la zone lue par le lecteur WebAssembly / ZXing était fixée en fractions de l'IMAGE (`{x .15, y .3, l .7,
h .4}`), sans lien avec l'écran : caméra paysage sur un téléphone en portrait, la zone lue allait de −330 à +720 px (hors de
l'écran), haute de 338 px pour des coins de 250 px. Et l'affichage plein écran ne reposait que sur `object-fit: cover`.

- La boîte de la vidéo est CALCULÉE (`couvertureDe` : l'image agrandie au plus petit facteur qui couvre l'écran, centrée,
  posée en style ; `object-fit` reste le filet) — mesurée sur `loadedmetadata`/`resize` de la vidéo et de la fenêtre.
- UNE fenêtre en paysage (`fenetreDe` : largeur écran − 56 px, ≤ 520 px, hauteur 0,46 × largeur, centre à 46 % ; plus haut
  quand une fiche est montrée). La zone lue est recalculée À CHAQUE lecture (`zonesDe`, getter `opts.zone`) : la fenêtre,
  son milieu agrandi ×2 (code tenu loin, banc scan-instantane), puis l'écran entier — jamais hors de l'écran.
  `BarcodeDetector` (Android, Chrome) lit toujours l'image entière (inchangé).
- Voile = l'ombre de la fenêtre (dehors sombre, dedans net) ; coins 3,5 px ; ligne qui balaie, discrète.
- Tête : la croix seule (titre retiré, le dialogue garde son `aria-label`). Aide : « Code-barres du colis » (5 langues ;
  l'arrivée : « Étiquette ou code de retrait »).
- Bas : pilules CALMES (consigne du 8 déc. : « simples et beaux », le style du bouton « compacter la session » de Claude) —
  fond à 10 %, filet fin, texte adouci, sans ombre ; actif = enfoncé + diode, plus de bulle blanche. Lampe et zoom
  seulement si la caméra les a (inchangé). Pas de bouton « changer de caméra » : le rond à deux carrés est la RAFALE.
- Code trouvé (fiche, choix, ou ligne de rafale) : la fenêtre s'allume à l'ardoise claire 650 ms (`data-scan-r-flash`),
  avec la vibration courte (`vibrer(40)`, là où l'appareil sait) et le bip d'avant. Règles d'identité intactes.

**Preuve** : banc `scripts/bancs/scanner-plein-ecran.cjs` (caméra de test Chromium nourrie d'un Y4M portrait 720 × 1280 et
paysage 1280 × 720, `createImageBitmap`/`drawImage` sur la vidéo espionnés) : rouge sur origin/main, vert après.

**Suite du 8 déc. (reprise de la branche interrompue)** — consigne : les pilules dans le style « Contour actif » de Julien.
- Pilules (croix, rafale, lampe, 2×, « Taper le n° ») : un CONTOUR (filet 1,5 px blanc à 62 %, fond `rgb(0 0 0 / .16)`
  pour rester lisible sur une image claire, toujours rondes : `border-radius: 999px !important`, la croix sortait en carré
  arrondi sous une règle globale) ; l'ACTIVE remplie à l'encre du mode sombre (`#F4F4F5`, texte `#15171A`) — la diode et
  le creux sont retirés.
- Le banc ne dépend plus de la caméra de test de Chromium : `getUserMedia` rend le flux d'un canvas (même image), le même
  chemin sous WebKit (l'iPhone) ; ajouté au job « Bancs sous WebKit » de `verifier.yml` (390 px). Contrôles en plus :
  P9 « Contour actif » (inactive = fond ≤ 25 %, filet ≥ 1 px à ≥ 40 % ; active = fond opaque), P10 la croix (en haut à
  droite, entière, rien par-dessus, la toucher ferme), P11 les zones sûres (règles `.vrm-rtv-tete` haut + droite,
  `.vrm-rtv-bas` bas, lues dans le CSSOM). Ce conteneur ne peut pas télécharger WebKit : rouge/vert mesurés ici sous
  Chromium, WebKit par la CI de la PR.

**Suite du 8 déc. (2ᵉ reprise) — pilules exactement comme la maquette v3 validée (`boutons10/v3.html`, « Contour actif »).**
- Le BOUTON est la zone de toucher (44 × 44 px, transparent, sans bord) ; la pilule visible `.vrm-rtv-pil` est dessinée
  dedans : 34 px, `border-radius: 999px`, filet 1 px `rgb(255 255 255 / .30)` (discret), voile `rgb(18 18 20 / .24)` +
  flou pour rester lisible sur une image claire, texte 13 px graisse 600, icônes 15–16 px. Active : `#F4F4F6`, texte
  `#141416` (les valeurs de la maquette). Croix, rafale, lampe, 2× et « Taper le n° » : la même pilule. Rien ne bouge
  quand une pilule s'allume (seules les couleurs changent).
- Tête et bas de l'ordinateur (≥ 900 px) gardent `env(safe-area-inset-*)` (la règle d'avant les écrasait).
- Banc : P9 resserré (filet = 1 px, opacité 20–50 %), P9b (pilule visible 34 px, ronde, 13 px, croix comprise), P12
  aucun décalage (vidéo, fenêtre, croix, pilules : mêmes boîtes 1,5 s après, et lampe + 2× allumés ; mesuré à la main,
  WebKit n'a pas l'API layout-shift). WebKit ne se télécharge toujours pas ici : la CI de la PR le lance.
- La croix sortait de 2 px au-dessus de l'écran : la règle globale des croix « Fermer » (`src/styles-boutons.css` §3,
  `margin: -8px !important`, spécificité d'id par `:not(#root)`) la touchait ; la croix du scanner (`.vrm-rtv-rond`) en
  est exclue. Banc P10 rouge avant (t = −2), vert après. Mesures (Chromium, build `--minify false` faute de mémoire dans
  le conteneur) : origin/main 22 ✅ 18 ❌ ; branche 40 ✅ 0 ❌.
- CI de la PR #1862 (job « Bancs sous WebKit », 390 px) : `scanner-plein-ecran` **40 ✅ 0 ❌ sous WebKit** (commit b560308).
  Sous WebKit le banc prend la caméra factice du moteur quand le flux de canvas manque (`captureStream`) ; une
  permission « camera » posée sur le contexte fait échouer l'ouverture de page sous WebKit : ne pas la remettre.
## 8 déc. — « Relier achats et ventes » au téléphone : deux colonnes compactes (lot relier-colonnes)

**Demande** (capture iPhone de Julien, 09:01) : « c'est pas clair c'est moche », puis « Non faut juste des colonnes plus
petites c'est bien », « avoir les deux c'est bien ». On GARDE les deux colonnes côte à côte (2 déc.), on les rend compactes.

**Ce que la capture montrait** : la recherche dans un DOUBLE cadre (le cadre du champ + l'anneau global de la couche
`vrm-a11y`, `:root[data-theme="dark"] :focus-visible` posé sur l'`<input>` lui-même) ; des pastilles coupées
(« …s statuts », « Tou… ») parce que trois rangées de pastilles (Libres · Déjà reliés, Compte · Statut · Filtres,
Annonces · Ventes · Pas encore en ligne) défilaient de côté dans 175 px ; un signe parasite dans « Déjà reliés · 36 »
(la pastille débordait sous le fondu de la rangée) ; le paragraphe « 1 940 achats sans taille lue… » en tête de la liste,
coupé par la barre ⌃⌄✓ du clavier ; et la feuille en `position: fixed; inset: 0` : Safari réduit le visualViewport, pas la
fenêtre, le bas de la feuille passait SOUS le clavier.

**Ce qui est fait** (`src/RelierGlisser.jsx`, `src/styles-relier-glisser.css`, 5 langues) :
- au téléphone (`cote`), UNE pilule par colonne (`PiluleColonne`, la pilule de `boutons10/v3.html` : 32 px dessinés dans une
  rangée de 44 px au doigt, contour #3A3A42, encre pleine #F4F4F6 / #141416 quand un filtre est posé, nombre à .55) :
  « Libres 1 869 ⌄ » / « Tout 2 460 ⌄ ». Elle ouvre la feuille de CE côté, où vivent en haut « Afficher » (Libres · Déjà
  reliés ; Annonces · Ventes · Pas encore en ligne), Compte, Statut, « Effacer les filtres », puis les filtres d'avant.
  À l'ordinateur, rien ne change (rangées sur la ligne du titre). La pilule a toute la largeur de sa colonne : son nombre
  qui change ne décale rien ;
- la liste groupée de v3 : un bloc arrondi (18), fond #25252A→#212125, filet #2F2F35 qui part après la vignette ;
  vignette 32 px, titre 13 px sur 2 lignes (« … »), UNE ligne de détails (11,5 px, « … ») ; sombre = les gris de v3
  (#18181B, #8E8E96), clair = les couleurs du thème clair de l'app (`--rg-*`), mêmes formes ;
- la recherche : la forme de la grande pilule de v3 (44 px, ronde), UN cadre ; l'anneau de la couche a11y retiré de
  l'`<input>` dans la MÊME couche (`src/design/accessibilite.css`, comme `.pp-champ`) — le cadre du champ passe à l'encre
  au focus ; placeholder court au téléphone (« Chercher ») ;
- en haut, une phrase de 8 mots au plus (`glisser.aideCourt`) ; le mode d'emploi entier et « N achats sans taille lue »
  derrière « Pourquoi ? » (`data-glisser-pourquoi`) ;
- le clavier : la feuille écoute `visualViewport` (resize, scroll) et prend sa hauteur et son haut (`data-glisser-clavier`) ;
  clavier fermé ⇒ plein écran. Rien n'est relié autrement : relier reste SON toucher, par identité (§5).

**Banc** `scripts/bancs/relier-colonnes.cjs` (390 sombre/clair tactile, 1512 sombre/clair ; `NAVIGATEUR=webkit` pour
Safari ; ~2 100 achats dont ~1 870 reçus, 2 460 ventes/annonces, titres longs, base inventée) : A deux colonnes, aucun
débordement ; B aucune pastille coupée ni couverte ; C un seul cadre (champ actif, texte tapé) ; D vignette ≤ 40,
titre ≤ 2 lignes, une ligne de détails ; E aucun bloc de plus de 8 mots, la phrase derrière « Pourquoi ? » ; F clavier
(visualViewport réduit à 464 px, comme Safari) : rien dessous, la fin de la liste atteignable ; G aucun décalage (repères
fixes, CLS < 0,01 ; seul le bouton « N de plus » quand on SAUTE au bout de la liste est écarté) ; H 44 px au doigt.
Sur `origin/main` : 30 rouges ; après : vert (Chromium ; WebKit en CI, job « Bancs sous WebKit » et `iphone-webkit.yml`,
le conteneur ne peut pas télécharger WebKit). Ce conteneur fait tomber Chromium faute de mémoire : le banc rejoue une vue
une fois dans un moteur neuf. `relier-filtres` est adapté (au téléphone : la pilule ouvre la feuille de son côté).
Captures avant/après : scratchpad de la session (`relier/`).

### 8 déc. (suite) — « c'est marqué relié alors que non » (lot relier-colonnes)

Julien (capture iPhone) : la carte « Article choisi » disait « N°300 … **Annonce · Reliée ✓** » en vert, alors que N°300 était
dans « Sans achat relié » et qu'aucun achat ne lui était relié. Cause : ce libellé (2 déc.) disait le lien **vente ↔ annonce**
(`annonce: x.idf ? 'reliee' : 'attente'`, `ciblesGlisser` dans `src/ecrans/Comptabilite.jsx`), lu « achat relié ».
Décision : dans ce panneau, le SEUL lien dit est celui de l'ACHAT. Toute cible vient d'une liste « sans achat relié »,
donc la carte dit « Pas d'achat relié » (`glisser.pasAchatRelie`, neutre, `data-glisser-achat-etat="aucun"`) ; le lien
vente ↔ annonce n'est plus dit ici (il reste sur la fiche de la vente, `LiensVente`, « Annonce · Reliée »). Rangées : à gauche
« Déjà reliés » garde « ✓ Relié » ; les libres et les cibles ne disent rien (l'en-tête « Sans achat relié » le dit une fois).
Aucune cible ne pouvant porter d'achat ici, il n'y a pas de « Délier » sur la carte choisie (délier reste dans la fiche, « Relié » touché).
Preuve : `relier-colonnes.cjs` §I (ventes reliées à leur annonce, aucun achat) — rouge sur `origin/main` (« Annonce · Reliée ✓ »,
vert), vert après ; `audit-ventes-relier-achat` R5 et `ventes-relier-achat.cjs` suivent l'attribut neuf.


## Déplacé de CLAUDE.md §9 le 11 déc. (tel quel)

- **10 déc. · Bugs du téléphone (bugs-iphone-10dec)** : 6 + 2ᵉ passe (chaque vente dans une case, prix « 28,00 € » partout, états vides v4, Toutes et feuille d'une vente en v4, 44 px). `2026-12-10-bugs-iphone.md`. Geste : aucun.
- **11 déc. · Démarrage léger (demarrage-leger)** : Ma journée ne charge plus « Tout va bien ? », Stock ni FacturePro pour trois lectures ; onglets préchargés après le 1er geste ; mesure honnête 2 730 → 2 500 Ko (plafond 2 033). `2026-12-11-demarrage-leger.md`. Geste : aucun.


## 7 déc. — Fenêtres et messages de l'app (lot fix-popups-app, revue nos 46-54, 60, 61 ; PR #1848)

Revue des fenêtres, bandeaux et messages de la coque. Le n° 59 était déjà corrigé par #1836. L'extension n'est pas touchée :
aucun correctif ne l'exige (le n° 51 se règle côté app, avec la règle recopiée telle quelle dans `background.js`).

- **51 — une offre acceptée depuis l'app ne partait jamais** quand le vendeur avait réglé un seuil de garde (20 %) ou rangé
  un achat sous le N°. L'app jugeait avec le seuil par défaut (40 %) et un plancher sans `vinted_buyprice_by_num`, ne demandait
  rien ; l'extension refusait « confirme ce prix », et la même feuille revenait, sans moyen de confirmer. Correctif :
  `src/agir/gardeApp.js` — la même règle (`gardePrixRegle`) avec les mêmes entrées que l'extension (`vrm_seuil_prix`,
  `plancherBaisse(fiche, vinted_buyprice_by_num)`), utilisée par Accepter (Vinted, Leboncoin), la contre-offre, Vestiaire, la
  baisse en série et le plancher de Messages. Aucun plancher abaissé. Filet : si l'extension refuse quand même
  (`garde-confirmer`, un seuil changé sur un autre appareil), « Confirmer N € » rouvre LA feuille « Accepter » ; son « Oui »
  repart avec `confirmeC` = ce prix exact (`audit-actions-app` garde une seule porte vers `accepter`). Preuve :
  `audit-popups-app` G — 270 cas, verdict identique à la règle lue dans `background.js` ; rouge sur origin/main (gestes sans
  seuil, plancher sans achats, aucun filet).
- **52 — « Oui, c'est écrit » / « J'ai vérifié » à l'impression étaient oubliés** : la question revenait à chaque bordereau.
  La réponse se retient sur la fiche par le geste annulable de « C'est écrit » (`reattribue.ecrit`, `cartonVerifie`), jamais
  le N°. `audit-impression-carton` (exécute la vraie fonction) : 4 rouges sur origin/main.
- **53 — favoris pilotés : un dépôt refusé (extension partie, base, déjà en file) ne disait rien.** La raison et le geste se
  disent sous les boutons (`data-fp-refus`, `issueTexte`) ; « déjà en file » suit CETTE commande.
- **60, 61 — l'anglais du navigateur et de pdf-lib** (« Failed to fetch », « Load failed », « No PDF header found »,
  « is encrypted… ignoreEncryption ») dans les toasts et messages : `src/erreurLisible.js` (`messageErreur`,
  `messageErreurPdf`). Un PDF chiffré n'est PAS chargé en ignorant le chiffrement (ses pages copiées sortiraient illisibles) :
  la phrase dit de le retélécharger. Audit sur de VRAIES erreurs pdf-lib (fichier illisible, PDF au `/Encrypt`).
- **46, 47 — Quoi de neuf** : 109 nouveautés pour un compte neuf, des nouveautés Vestiaire chez un vendeur Leboncoin, du
  français dans l'app anglaise. Chaque nouveauté depuis le 6 déc. porte `sites` (`['tous']`, vinted, leboncoin, ebay, vestiaire,
  extension) et ses quatre traductions (`src/nouveautesLangues.js`) ; hors français, une nouveauté non traduite ne se montre
  pas ; la carte et la feuille : 7 jours, 10 au plus (Paramètres garde tout). `audit-quoi-de-neuf` l'exige (9 rouges sur main).
- **48 — rappel d'essai** : la date et le prix venaient en français du serveur (« 12 décembre », « 16,99 € par mois ») au
  milieu d'une phrase anglaise. Date formatée depuis `finIso`, prix depuis `prixDetail` (montant, devise, rythme) ; illisible
  hors français ⇒ phrase sans prix (jamais deviné).
- **49, 54 — textes en dur** : visionneuse du bordereau (et l'émoji 🖨 retiré), bandeaux d'incident et de suppression, note
  « VRM t'aide-t-il ? », questions d'impression (doublon de N°, N° pas écrit, N° pas vérifié) : tout par `tr()`, clés
  `popups.*` dans `src/i18n/langues/*/popupsApp.js` (5 langues).
- **50 — panne longue chez un vendeur** : « réessaie dans quelques minutes » au troisième jour. Elle dit sa durée réelle
  (« VRM est indisponible depuis 3 jours »), « VRM s'en occupe », le lien `/statut`, et que ses codes de retrait restent
  lisibles en dessous. Banc `panne.cjs` mis à jour (vert).

Reste hors de ce lot : `pairesDorment.js`, `ebayGestion.jsx`, `PrixPartout.jsx` appellent encore `gardePrixRegle` sans le
seuil du vendeur (même défaut que le n° 51, autres écrans). Les mutations « titre de 9 mots », « phrase de 13 mots »,
« carte retirée de Ma journée », « feuille hors SheetShell » d'`audit-quoi-de-neuf --prouve` étaient déjà introuvables sur
origin/main (textes changés par d'autres lots).
## 8 déc. 2026 — Stock pour 400 paires : les rangements en liste, un rangement ouvert par dizaines (branche `claude/stock-400`)

**Demande (Julien)** : « Dans stock tu peux faire mieux, plus visuel », « ça bug juste », « imagine une personne qui a
400 articles ». Maquette `stock-400.png` (style v3) : il a VALIDÉ l'écran de gauche (la liste des rangements) et REFUSÉ
celui de droite (grille à 4 colonnes, « libre » en pointillés, ascenseur). Pour le rangement ouvert, deux variantes
dessinées (`portant-alternatives.png` : A liste dense par dizaines, B cintres par dizaines) ; il a choisi **B** : « à
droite le numéro groupé par dizaine, mais au pire tu mets un déroulant pour tout faire dérouler ».

**Ce qui est livré.**
- `src/stockV2/Rangements.jsx` + `rangements.css` (jetons `--n-*`, primitives `src/natif`, aucun orange) :
  - `Tuiles400` : Paires · Places libres (capacité − cases occupées) · Dorment (la publication `vrm_paires_dorment`
    d'Annonces, CONSOMMÉE, jamais recalculée ; « au moins » si des dates manquent).
  - `ListeRangements` : une rangée par meuble — nom · pièce, occupé/capacité, la plaque de la plage de SES N° (plus
    petit et plus grand RANGÉS : une description, jamais un N° déduit), 7 photos à taille fixe 30×30 (`loading=lazy`,
    width/height posés : rien ne bouge quand elles arrivent ; sans photo ⇒ tuile neutre) + « +N », barre fine, chevron.
    `content-visibility: auto` + `contain-intrinsic-size` : les rangées loin de l'écran ne sont pas dessinées.
  - `RangementOuvert` (B) : les places dans l'ordre du meuble, barre par barre, par paquets de dix ; en-tête
    « 69–78 · barre 1 · 9/10 » (bouton 44 px, chevron, `aria-expanded`) ; « Tout déplier / Tout replier ». État de
    départ posé AVANT le premier dessin (aucun décalage) : tout ouvert jusqu'à 60 places, sinon les 3 premiers paquets.
    Une place libre = cintre vide « libre », SANS N° (§5).
- `src/ecrans/Stock.jsx` : `resumeMeuble(m)` (mémorisé par meuble) ; `sV2` porte `dorment` et `triNum`.
- `src/stockV2/StockV2.jsx` : vue par défaut « Rangements » (`vrm_stock_vue` ; l'ancienne clé `vrm_stock_v2_vue`
  relue : « meubles » ⇒ meubles, « articles » ⇒ Liste, le reste ⇒ Rangements) ; pilules Rangements · Grille · Liste +
  entonnoir (les statuts) ; le scan est un bouton rond à côté du champ ; « À ranger » devient la pastille du « + » du titre
  dans la vue Rangements (la liste reste dans Liste) ; la recherche (Entrée, ou un toucher sur un résultat) ouvre le
  rangement de LA paire, déplie SA dizaine et la centre (`vise`, identité = la case, jamais un titre).
- `src/App.jsx` `NumerosAEcrire` : « N° à réécrire sur les cartons » = UNE ligne d'alerte (`data-s4-a-reecrire`),
  « Voir » déplie la liste existante. La carte d'Aujourd'hui est retirée par la branche `claude/cases-fixes`.
- Textes : `src/i18n/langues/<l>/stock400.js` (5 langues) ; « Quoi de neuf » : `stock-400`.
- Les bancs qui jugeaient la Grille par défaut posent maintenant `vrm_stock_vue = 'etagere'`.

**Banc `scripts/bancs/stock-400.cjs`** (données INVENTÉES : 400 / 656 / 2 000 paires, portants 24×3 et étagères 10×6,
4 % de places libres, une paire sur 9 sans photo, photos 600×800 servies avec 200–900 ms de retard) : C1 aucun décalage
(CLS + position de chaque rangée image par image), C2/C3 défilement sans tâche longue > 200 ms (CPU ×4), R la rangée,
T les tuiles, C4 cibles 44 px, C5 places libres sans N°, C6 recherche ⇒ SA dizaine dépliée, SA case à l'écran, C7
l'alerte en une ligne, C8 replier / déplier / tout, Q aucune erreur, ni case ni N° changés. `REPRO=1` mesure sans juger.
⚠️ WebKit ne se télécharge pas dans le conteneur (proxy 403) : mesuré sous Chromium émulant l'iPhone 13 (390 px, DPR 3,
tactile, CPU ×4) ; `NAVIGATEUR=webkit` pour la CI.

**Suite (même jour) — deux retours de Julien sur le Stock en production.**
1. Capture : « Ici j'ai sélectionné Leboncoin et j'ai des articles de Vinted » (les meubles dessinés de #1834, filtre
   Leboncoin). Cause : le filtre des sites (`BarreSitesComptes`) ne filtrait que la LISTE (`lignesV2`) ; les meubles
   (`caseInfo`), la Grille et le rangement ouvert montraient tout. Règle posée UNE fois dans `src/ecrans/Stock.jsx`
   (`garderCle`) : un N° rangé est gardé si SON article — par identité, `aa.articles` de `src/stockAnnonces.js` (son N°
   ou l'autre N° de la même paire) — a une annonce sur le site choisi (`correspondFiltre`, le même que la liste et les
   pilules). Sans annonce lue ⇒ seulement sous « Toutes ». `caseInfo` rend alors la place PRISE mais muette
   (`hors` : ni N° ni photo, estompée, rien à toucher) — jamais « libre » ; une place libre reste libre. La liste
   des rangements ne garde que les meubles qui ont une paire du site (photos et plage de CES paires). Mêmes défauts sur sa
   capture : la Grille débordait à droite (places de 76 px en défilement de côté ⇒ jusqu'à 5 places la planche se
   partage, au-delà les places passent à la ligne sous la même tringle, `auto-fill`) ; la pilule « Leboncoin » coupée
   par le bouton des comptes (le site choisi est ramené entier dans sa rangée, le bord droit s'estompe) ; « ‹ Menu » seul
   en haut une fois descendu (la barre montre « Stock », posé au-dessus de la grille de la barre : `titreReduit`). Une
   paire VENDUE encore rangée reste (elle est physiquement là, à sortir, §5) et porte « Vendu · à sortir » ; sous un
   site, elle n'a plus d'annonce ⇒ muette.
2. « ça se restructure aussi au chargement » : la barre des sites arrivait après la lecture (50 px poussés vers le bas)
   ⇒ sa place est gardée pendant la lecture (et si elle rate) ; une rangée de rangement a sa hauteur EXACTE avant d'être
   dessinée (119 px, la bande de photos toujours là) ; les photos ont leur boîte. Le banc C9 TIENT la base, relève
   chaque bloc, lâche la base, relève encore : rien ne bouge, somme des décalages = 0 (comptée depuis l'apparition de
   l'écran Stock — le lien `?tab=garage` passe d'abord par l'accueil, dont les décalages ne sont pas ceux du Stock).

**Mesures « ça bug » (main 7be5d419c, 656 paires, iPhone 13 émulé, CPU ×4)** : prêt en 19 s, 562 images dans la page
(205 mégapixels décodables, ~0,8 Go une fois décodées), 5 446 nœuds, 6 images/s au défilement, 35 tâches longues
(jusqu'à 762 ms), une image toutes les 1 083 ms au pire ; à 2 000 paires 1 709 images (597 Mpx), 4 images/s. Après :
37 images (18 Mpx), ~690 nœuds, 50+ images/s. ⚠️ Le conteneur est partagé (charge 15 sur 4 cœurs, mémoire plafonnée) :
le défilement est joué jusqu'à 3 fois et le meilleur passage compte (le bruit d'à côté n'ajoute que du temps) ; un
« Target crashed » vient du plafond mémoire du conteneur (noyau : `Memory cgroup out of memory: Killed process … chrome`),
pas de la page.
3. Mesure au profileur (2 000 paires, 390 px, CPU ×4) : la tâche longue restante au défilement (200–280 ms) était un
   re-rendu de TOUTE l'app au passage du seuil de 44 px — un état `defile` de l'app (`App.jsx`, « grand titre façon iOS »)
   posé à chaque passage et lu nulle part. Retiré (la barre suit déjà le défilement par `Natif.TetePage`). Le banc ne
   compte plus dans un passage les tâches d'un passage précédent, et sa sonde de la barre (lecture de taille à chaque
   image) est retirée.
4. Le petit titre « Stock » centré sur l'écran passait sous le scanner (« Stocl », capture du banc à 390 px) : il vit
   maintenant dans la place LIBRE entre le retour et les gestes (`[data-n-titre-reduit]`, colonne `minmax(0, 1fr)`), ne
   pousse personne quand il paraît ; C11 exige le mot entier, ni coupé ni sous un geste.
5. Retour du coordinateur (le réel comparé à `boutons10/stock400.html`) — l'écran suit la maquette :
   - UNE tête : le grand titre et trois ronds au trait (inventaire, « + » avec le nombre à ranger, Messages avec SA pastille —
     le nombre que l'app publie, `vrm:msg-non-lus`). La barre de la coque se SUPERPOSE au Stock (`TetePage superpose`, aucune
     place prise, ni « ‹ Menu » ni icônes) et ne paraît, opaque avec le petit titre, qu'une fois le grand titre sorti par le
     haut. ⚠️ Conséquence assumée : depuis le Stock au téléphone, le Menu se rejoint par un onglet du bas (Julien a validé la
     maquette sans « ‹ Menu »). « ⋯ » passe dans la rangée des vues.
   - Rangement ouvert : SA tête (« ‹ Stock », son nom en grand titre, les trois ronds) ; la recherche, les tuiles et l'alerte
     n'y sont plus ; la rangée des sites seulement si un site est choisi (elle dit pourquoi des places sont muettes).
   - Ordre : tête, « N° à réécrire », recherche au trait (« N°, modèle, taille » — la taille est bien cherchée, un nombre seul
     est aussi un mot du titre), tuiles, vues, sites.
   - Pilule choisie à l'ENCRE (`--n-encre` / `--n-fond`) dans les vues et les filtres du rangement — plus la teinte pâle du
     « plein » sombre (#C9D6E3).
   - Sites à 390 px : les sites non choisis gardent logo + nombre (le nom est dans l'étiquette d'accès) ⇒ aucune pilule coupée.
   - « Paires » EXACT ou « — » (un site pas lu ⇒ le total n'est pas su ; jamais « 400+ »). Même règle pour « Dorment ».
   - Paire rangée sans photo : tuile neutre au trait plein avec une basket (`chaussure`, nouvelle icône) ET sa plaque de N° ;
     une place libre reste en pointillés, sans N°.
   Banc : C12 (une tête), C13 (encre), C14 (sites entiers), C15 (ordre), C16 (rangement ouvert), T exige le nombre exact.
6. **Les rangements DESSINÉS selon leur type** (Julien : « mais fais quand même les portants », « ne mets pas en vrac les
   articles, trie-les dans le portant », « tu fais étagères et portants bien sûr »). La carte d'un rangement montre son DÉBUT :
   les 7 premières places de sa première barre (planche), DANS LEUR ORDRE (`apercuDe`, src/stockV2/Rangements.jsx ; une case
   qui tient plusieurs paires les range par N° croissant, `placesBarre`), une place libre en pointillés à SA place, sans N°,
   un petit N° (plaque sans « N° ») sous chaque paire, « +N » = les autres places du meuble. La forme vient de `m.type`
   (`formeDe` : portant ⇒ tringle + crochets ; carton ⇒ une boîte ; tout le reste ⇒ paires posées sur la planche), jamais du
   nom. La barre de remplissage de la carte est retirée (« n/t » reste). Rangée 124 px exacts (`contain-intrinsic-size`).
   Sous un filtre de site, la fenêtre commence à la première paire de CE site (les autres places muettes).
   Rangement ouvert : étagère = une planche sous chaque photo ; carton = une boîte, sans « étage ». La Grille ne coupe plus
   une case de plus de 4 places (`data-et-ligne` : la planche entière, les places à la ligne) — trouvée par le banc.
   Banc stock-400 : R refait (ordre exact des places, N° croissants, N° sous chaque paire, libres en pointillés, forme par
   type, +N), C17 (étagère et carton ouverts : ordre, planche, boîte) ; la base du banc a un carton (17 paires sur 20).

## 11 déc. 2026 — Le Stock v4 tenu à 400 et 1 000 paires : reprise de #1866 (branche `claude/stock-400-v4`)

**Demande** : reprendre la PR #1866 `claude/stock-400` (31 commits du 8 déc., jamais fusionnée) sur le Stock de main, qui
a été redessiné entre-temps (v4 du 9 déc. : étagères et portants vus de face, la loupe qui ouvre le meuble de LA paire ;
Stock à l'ordinateur ; « Créer une étagère » ; plus de sélecteur de plateforme). Intégrer aussi #1942
(`claude/v4-suite-stock-ordi`).

**Ce que #1866 apportait, et ce que main fait déjà autrement.**
- La liste des rangements (une rangée par meuble, plage de N°, 7 photos) et le rangement ouvert par dizaines : REMPLACÉS
  par la vue d'ensemble v4 (chaque meuble vu de face, chaque case dessinée) et le meuble ouvert v4 (maquettes 17a–17c
  validées le 9 déc. : « fais exactement ça »). Non repris.
- La tête superposée du Stock (Page.jsx `superpose`/`titreReduit`, natif.css, TeteNative `stockSeul`) : remplacée par la
  tête v3 des onglets. Non reprise. « N° à réécrire » en une ligne d'alerte : main le range dans « Tout le stock ». Non repris.
- Les tuiles Places libres · Dorment : main a validé « Paires · À ranger ». Non reprises.
- La recherche qui saute à la paire (SA case allumée) : main la fait déjà (StockV4 `montrerPaire`, par `vrm_slots`).
- Le filtre des sites appliqué aux meubles (Stock.jsx `garderCle`, places « hors » muettes) : NON repris — au téléphone la
  vue v4 n'a pas de rangée des sites (une case muette sans dire pourquoi) ; à décider à part (voir « Suite »).
- La Grille sans défilement de côté (stock-v2.css `auto-fill`, carton > 4 places) : non reprise, la Grille de main garde
  son défilement interne par meuble (rien d'absent, rien ne déborde de la page).
- La vitesse au défilement : l'état `defile` d'App.jsx (lu nulle part) re-rendait TOUTE l'app au passage du seuil de 44 px
  — toujours présent sur main : REPRIS (commit 338f6dbcfa de #1866).

**Merge.** Vrai `git merge origin/claude/stock-400` : pour chaque fichier de code, la version de main est gardée ; les
fichiers ajoutés par la branche (Rangements.jsx, rangements.css, `stock400.js` ×5, l'ancien banc) sont retirés ; son récit
(ci-dessus, 8 déc.) est gardé. Puis `git merge origin/main`, puis `git merge origin/claude/v4-suite-stock-ordi` (#1942 :
case de statut choisie pleine, cases sans bordure, « Aucun meuble » `justify-self: center` ; Quoi de neuf : les deux lignes).

**Ce qui manquait réellement, mesuré par le banc (rouge sur main) et livré.**
1. **Le N° en double au téléphone** : la vue v4 ne lisait pas `double` (`vrm_num_doublons`) — deux paires sous un N° ne se
   voyaient nulle part dans le Stock du téléphone. La case (ou le crochet) est maintenant cerclée de `--n-doublon` (le seul
   rouge, §5/§7 ; `audit-rouge-doublon` R7), `aria-label` « deux articles sous ce N° », `data-v4st-doublon`, `data-v4st-nums`.
2. **La loupe à volume** : elle s'arrêtait à 30 résultats sans le dire (un modèle = 50 paires à 400, 125 à 1 000 : 20 à 95
   paires introuvables). Le nombre est dit (« 50 résultats », `v4st.resultats` en 5 langues) et « Voir N de plus »
   (`sr.liste.plus`) ouvre les suivants.
3. **Le re-rendu de l'app au défilement** (`defile`, ci-dessus).

**Banc `scripts/bancs/stock-400.cjs`** (refait pour v4 ; données INVENTÉES : 400 et 1 000 paires, portants 24 × 3 et
étagères 10 × 6, ~4 % de places libres, 1 sur 25 à ranger, 8 modèles, photos en retard ; N° 58 porté par deux annonces) —
390 tactile CPU ×4 et 1512, clair et sombre : O ouverture, N aucune paire absente (cases et paires dites = servies ;
ordinateur : chaque N° rangé rendu), R le doublon en rouge et lui seul (couleur PEINTE lue, pas un libellé), L CLS = 0
(chargement et défilement), D défilement (RAPPORTÉ : la tâche la plus longue varie de 0 à 700 ms sur le MÊME build dans ce
conteneur partagé ; `JUGER_VITESSE=1` la juge ≤ 200 ms), C la loupe (nombre dit, tous rejoints ; un N° ⇒
SON meuble, SA case), Q aucune erreur, aucun N° ni place changés. Une page tuée par la mémoire du conteneur est rejouée.
Sur main (c8cbaaed5d) : R et C rouges au téléphone à 400 et 1 000 (clair et sombre), L 0,0004 à l'ordinateur
(`.sr-cherche-ligne`, 2 fois sur 3, cause non établie, jamais vu après en 4 passages) ; D jusqu'à 1 102 ms (après : ≤ 183 ms,
mais sans valeur de preuve vu le bruit). Après : tout vert, 8 configurations. Mutations dans le build
(`.is-doublon` renommé ⇒ R rouge ; « Voir N de plus » retiré ⇒ C rouge).

**Suite (pas faite).** (a) Un portant de 24 crochets défile de côté au téléphone (`is-large`) : un doublon hors de l'écran à
droite ne se voit qu'en glissant — dire le doublon sur la ligne du meuble ? (b) Le filtre des sites sur les meubles de
l'ordinateur (capture de Julien du 8 déc.) reste à décider pour la v4. (c) Temps d'ouverture : mesurés sous une charge de
conteneur de 20 à 50 (8 agents), à ne lire qu'en ordre de grandeur.

## 12 déc. — Ventes : plus de trou sous « Imprimer » (ventes-ligne-etat-12dec)

**Le défaut.** Au téléphone (390 px), une bande vide de 56 px entre « Imprimer N bordereaux » et « À envoyer · N ». C'était la
ligne d'état de Ventes (`LigneEtatVentes`, src/natif/ecrans/Ventes.jsx, 10 déc.) : 44 + 12 px réservés dès la 1re image pour
« données du … » (lecture partagée `vrm_fraicheur`) ou la note « à confirmer », même quand elle n'avait rien à dire — le cas
courant. Une place vide réservée ressemble à une panne (même leçon que le robot « ailleurs », `is-vide`, 11 déc.).

**Le geste.** `data-vn-ligne-etat="vide"` ⇒ hauteur 0, aucune marge (src/natif/v3.css). La note « à confirmer » se décide sur
les rangées elles-mêmes (elle arrive avec la liste : rien ne bouge). « données du … » arrive avec `vrm_fraicheur` (souvent déjà
en mémoire) : si elle arrive après la liste, la liste descend UNE fois — accepté plutôt qu'un trou permanent. Le squelette v4 de
Ventes (src/Squelette.jsx) revient à sa forme sans réserve (titre de section à 303, comme avant le 10 déc.).
À l'ordinateur (1512), Ventes est le tableau de travail : la ligne d'état n'y est pas rendue (rien à refermer).

**La preuve.** Banc `scripts/bancs/ventes-ligne-etat.cjs` (part 2 de la CI) : L1 vide = 0 px, L2 écart « Imprimer » → 1er titre
≤ l'espacement normal entre deux groupes du même écran (28 px), L3 un incident « ventes » fait toujours parler la ligne (44 px,
la date). Sur origin/main : 4 rouges (56 px contre 28, à 390 sombre et clair) ; MUTATION=1 (la réserve remise dans la page) : rouge.
onglets-v3 (ventes) et rien-ne-bouge (ventes) rejoués.

## 14 déc. — Stock : une paire vendue ET expédiée sort toute seule (N° 213, branche `claude/stock-sortie-auto-14dec`)

**La demande.** Julien, Stock à l'ordinateur, feuille « Aller chercher » ouverte sur le N° 213 (vendue, colis déjà parti) :
« VRM doit voir que j'ai expédié le colis et que l'article n'est plus dans le stock, elle doit l'enlever toute seule si ce
n'est pas fait par nous ».

**Ce qui existait.** La sortie automatique (27 oct. `sortirPartisDuStock`, 5 nov. cases `vrm_slots`, 16 nov. `partieDuStock`)
tourne dans l'effet de l'écran Ventes (`Comptabilite`, monté aussi par Aujourd'hui et Colis), quand ventes, annonces et
nuage sont lus. « Aller chercher » liste `vrm_stock_vendus` ∩ `vrm_slots` : une paire vendue, partie mais pas sortie y reste.

**Pourquoi elle ne sortait pas (lu dans le code ; la base n'a pas pu être lue depuis cette session).**
1. *La vente se bloquait elle-même.* Garde « N° encore porté » (`porteursNum`) : une vente dont le statut de la LISTE dit
   encore « à expédier » (`needsBordereau`, ex. « Bordereau envoyé au vendeur » non rafraîchi) EST un porteur. C'est
   précisément le cas où la preuve du transporteur (`partisVinted` : e-mail de dépôt, prise en charge) devait la sortir :
   `continue` systématique, la preuve du 16 nov. ne servait jamais.
2. *« Colis fait » masquait la preuve.* `raisonDepartVente` rend la première raison ; « Colis fait » coché ⇒ 'colis-fait'
   (refusé pour le stock, 27 oct.) et l'e-mail de dépôt de SON n° n'était jamais regardé.
3. *Le statut.* « Le colis est prêt à être retiré au point relais » (chez l'acheteur), « en route », le champ machine
   `transaction_user_status` (completed, waiting) : partis partout ailleurs, pas dans `COLIS_PARTI_VINTED` ; et le relais
   faisait en plus de la vente un porteur (`needsBordereau` vrai).
4. Les preuves par n° de transaction ajoutées après le 16 nov. ('email-tx', 'finalisee', 'recue') n'étaient pas admises.

**La règle livrée.** `src/sortieExpedition.js` (pur) : `candidatsVinted` (vente prouvée, pas annulée/retour/non réclamée,
N° de SA fiche — jamais le titre ; un porteur qui EST cette vente ou SON annonce lue avant la vente — « à confirmer »,
masquée — ne bloque plus ; toute autre annonce/vente au même N°, ou SON annonce lue en ligne fraîchement, bloque),
`statutDitParti`, `preuvesDepartStock` (la même preuve rejouée sans « Colis fait », « expédié à la main », « panneau »),
`sortiesSeulesDuJour`. `PREUVES_DEPART_STOCK` + 'email-tx', 'finalisee', 'recue'. Journal `vrm_stock_sortis` : `auto: true`,
`depotAt`. Stock : la ligne « Sortie seule · colis déposé (e-mail du transporteur) · 12 déc. » et « Annuler »
(`annulerSortieSeule` : SA case, même vendue, puis `vrm_stock_garder` ⇒ plus jamais sortie seule) ; pied du groupe
« N paires sorties seules aujourd'hui » (aucune carte). Le N° n'est jamais touché ; la case se libère (pile tassée,
règle du 15 nov.). Leboncoin, eBay, Vestiaire : la règle du 27 oct./1er nov. inchangée, marquée `auto`.

**Preuves.** `scripts/audit-sortie-seule.cjs` (50 paires au même titre, annulée, pas su, retour, double exécution,
relais, autres porteurs, Annuler, câblage) et `--prouve` (10 mutations, dont l'ancien comportement : vente qui se bloque,
« Colis fait » qui masque, l'écran sur `partisVinted`). `audit-sortie-expedition` E6 suivi. Banc `stock-partis` : N°55
au point relais sort, « Annuler » le rend et le garde, « 5 paires sorties seules aujourd'hui ».

**Incertain.** Sans lecture de la base, la cause exacte pour le N° 213 n'est pas mesurée (1, 2 ou 3) ; la sortie ne joue
qu'à l'ouverture d'un écran qui monte `Comptabilite` (Aujourd'hui, Ventes, Colis) avec toutes les lectures de comptes
réussies (`listings.incomplet` ⇒ rien, voulu).

## Déplacé de CLAUDE.md §9 le 14 déc. 2026 (tel quel)
- **13 déc. · Pop-up en île, aux couleurs du thème (ile-retour-13dec)** : SA décision (« c'est des pop-up comme ça. Parfait ») : la capsule fine d'avant le 12 déc. revient pour TOUTES les notifications (une file, `src/natif/ile.js`), fond = carte du thème, texte = son encre ; remplace la carte d'iPhone du 12 déc. `2026-12-13-ile-retour.md`. Geste : aucun.

## 14 déc. 2026 · L'ordinateur, simple et sobre comme l'iPhone (branche `claude/ordi-sobre-14dec`)
Julien, photo d'Argent → Statistiques sur son MacBook : « ça pue la merde » ; « regarde les finitions de merde des boutons, je veux
que ce soit pareil que l'iPhone ». Trois tours, validés par lui. Tout est dans `src/natif/ordi-sobre.css` (importé en dernier par
`src/natif/index.js`), sections numérotées ; aucun chiffre ni aucune règle métier ne change.
- **Boutons** : à 1512 chaque famille (bouton blanc, pilule, segmenté, case chiffrée, rangée v4, rond) a le dessin du téléphone
  (hauteur peinte, rayon, police, fond, encre). Les retouches d'ordinateur de `v4-ordinateur.css` qui les redessinaient sont retirées ;
  `--n-encre` de l'ordinateur sombre = celle du téléphone (#F1F4F2). Le segmenté : la pastille DANS son rail (`background-color` +
  `background-clip: padding-box` — le raccourci `background:` remettait le clip à zéro).
- **Colonne centrée** (§9) : ≥ 1024 px, le contenu de chaque écran principal dans une colonne de 880 px au CENTRE de la zone,
  1 180 pour Messages, Ventes et Annonces (tableaux) ; Aujourd'hui garde ses deux colonnes de 1 180. Les ronds de la tête suivent
  le bord droit de la colonne. Le contenu vit sous `.vrm-ecrans-gardes > .vrm-ecran-vivant > *` (deux `display: contents`).
- **Argent** : Bénéfice et Vendu/Reçu en deux tuiles égales ; bénéfice inconnu = « — », sa raison sous « Pourquoi ? » ; un graphique
  sans donnée = UNE ligne (« Ouvre Ventes une fois » écrit une seule fois à l'écran, décision du coordinateur) ; le « ⋯ » sur l'axe
  des pilules.
- **Ventes, Annonces** : chaque rangée de filtres sur une ligne, « Comptes » après les sites ; article 40 % (`max-width: 0`, s'abrège
  plutôt que de pousser le tableau à 1 280 volet ouvert), rangées de 64, l'↕ d'une colonne de nombres AVANT son nom.
- **L'île** (`src/natif/Ile.jsx`, `libre`) : reste en haut au centre (décision du 13 déc.) mais ne couvre jamais les lettres du grand
  titre — elle s'arrête 16 px avant, ou passe sous le titre s'il ne lui laisse pas sa largeur minimale.
- **Barre latérale** : « Nouveau » = la pilule, une entrée = le texte d'une rangée, l'active sur la surface d'une carte, titres de
  groupe au style `Lab`. Feuille « Tout le stock » (390) : rien de collé à une barre absente, gouttière de 16.
- **Preuves** : banc `scripts/bancs/ordi-sobre.cjs` (P parité, S rail, F feuille, C colonne, O une phrase, W filtres, H en-têtes,
  X « ⋯ », I île, L, T, E), chaque partie rouge sur le code d'avant ; `PARTIES=` pour n'en lancer qu'une.
- ⚠️ `largeur-ordi` (23 nov., « aucun vide à gauche ») date d'avant la colonne centrée : ses rouges sur L1/L2 contredisent cette
  décision (voir le banc lui-même).

### 15 déc. · Livraison (PR #2094) : ce que la CI a corrigé
- **Aujourd'hui v4 à l'ordinateur** : « N choses à régler » restait sous le titre de l'ancienne grille ; la coque de l'ordinateur ne la pose pas en tête de Messages (`!ordi`). Elle est remise sous le titre de la v4 (`data-tb="alertes"`) : aucune alerte ne disparaît de l'ordinateur.
- Bancs `offres-objectif`, `aujourdhui-portes-27nov`, `chiffres-coherents`, `compta-finitions`, `ce-matin` : à l'ordinateur, l'ÉCRAN décide (`data-v4-journee` sans choix de période ⇒ jugé comme le téléphone : porte des prix dans Argent, « à envoyer » dans Ventes, entrée Messages de la barre latérale) ; un build d'avant garde ses contrôles.
- **Argent, graphique sans vente** : la zone garde sa hauteur (la resserrer quand « rien » arrive après la 1re image faisait remonter l'écran de 262 px — onglets-v3 V1, reproduit au ralenti ×6).
- **Ventes, Annonces** : « Comptes » au bout de la ligne des sites (collé au dernier site, un site lu plus tard le poussait de 143 px — onglets-v3 V1) ; banc ordi-sobre W suit.
- **Barre latérale** : titres de groupe sur 16 px de ligne (à 900 px de haut la colonne défilait de 8 px — navigation-tache J).

## 16 déc. — La vente par e-mail retire SON annonce d'« En ligne » sans recharger (lot vente-mail-direct)

Julien : « comment l'app sait, sans que je recharge, que quand je fais une vente par mail c'est le bon article, et qu'il le retire
des annonces en ligne ? Il peut y avoir plusieurs annonces similaires. » Puis : « il n'y a pas le N° de l'annonce dans le mail » et
« l'extension n'a rien capté ».

- **Ce que porte un e-mail de vente Vinted** (`parseSaleEmail`, api/email-inbound.js) : pseudo, titre, prix, la PHOTO de l'article
  (`images1.vinted.net/t/{dossier}/150x210/{fichier}.jpeg`), un N° seulement s'il est écrit « N°xx » dans le titre, le n° de
  transaction seulement pour une vente Pro (pièce jointe). Aucun identifiant d'annonce.
- **Comment l'annonce est désignée (rien de neuf, vérifié)** : (1) la photo EXACTE — même dossier + même fichier que l'image de
  l'annonce lue dans le dressing (`cleImageVinted`, src/venteMailAnnonce.js) : chaque annonce a SES fichiers, donc 1 sur 50
  identiques ; deux annonces à la même image ⇒ rien ; (2) la marque invisible lue dans la vignette (api/_lib/vente-marque-email.js,
  report de #1666 du 11 déc.) ⇒ le N° de SON dossier, pour les photos marquées par VRM ; (3) sinon rien : la vente reste « à
  confirmer », jamais le titre (audit-identite, audit-vente-email-fraiche F8/F10, audit-double-vente-ailleurs E4c).
- **Marque sur la vignette** : audit-vente-email-marque M10 (16 déc.) JPEG 90 8/8, 85 8/8, 80 7/8, 0 lecture fausse, 0/16 témoins ;
  mesure du 2 déc. (36 vignettes) 31/36 · 26/36 · 20/36 (JPEG 90/80/70), 0 fausse sur 216. Une vignette illisible ne relie rien.
- **Le défaut trouvé** : l'écran Annonces n'appliquait la règle qu'à son montage. Un e-mail rangé PENDANT que l'écran est ouvert
  faisait bien signe (`ventesmail`, src/tempsReel.js — Ventes et la coque relisaient), mais Annonces ne l'écoutait pas : l'annonce
  restait « en ligne » jusqu'à un changement d'écran ou un rechargement. Correctif : Annonces écoute `vrm:neuf` · `ventesmail`,
  relit les e-mails de vente sans la garde de 60 s (`lireVentesEmail(0)`) puis se relit.
- **Banc** `scripts/bancs/vente-mail-annonce-direct.cjs` (CI part 3) : 50 annonces Autry identiques en ligne, Annonces ouvert, puis
  la ligne `email_sale_*` écrite dans la base inventée sans aucun signal dans la page. Main : jamais (rien ne bouge en 35 s) ;
  après : le N° 262 sort d'« En ligne » en 7,4 s (390 et 1512), les 49 autres restent (compteur 134 → 133), aucune navigation ;
  un e-mail sans photo (titre seul) ne sort rien.
- **Autre site** (Leboncoin, Vestiaire, eBay) : le masquage sur Vinted (`masquerAilleursTick`) ne vise que la liste
  `vinted_masquer_ailleurs` (vente PROUVÉE par identité) du compte de l'onglet ; audit-regles-auto P6–P8/M3–M8 et
  audit-double-vente-ailleurs E4c (même titre que 50 annonces ⇒ rien) verts.
- PR #1666 : obsolète (reportée sur main le 11 déc.), à fermer.

## 16 déc. — Les traits d'union (« e - mail », « Micro - entreprise ») : « tnum » rendu aux nombres

**Cause mesurée.** Sous « tnum » (`font-variant-numeric: tabular-nums` ou `font-feature-settings: "tnum"`), Inter remplace
41 glyphes qui ne sont pas des chiffres par leur forme à chasse fixe : trait d'union (942 → 1 328 unités), espace, virgule,
point, deux-points, parenthèses, plus, moins… (table GSUB du fichier `src/design/polices/inter-latin-wght-normal.woff2`,
lue par fontTools). Le « tnum » était posé sur `html body` (`--sb-chiffres`, studio.css) et sur les conteneurs : `.n-rangee`,
`.n-groupe`, `.n-feuille`, `.n-champ-saisie`, `.n-bouton`, les espaces `[data-espace="argent"|"autres"]` (studio-reste.css),
`.sj-journee`, `.sr-ecran`, `.sm-ecran`, `<table>` entiers… Tout le texte en héritait : +2 à +3,5 px par trait d'union.

**Choix.** Corriger la POLICE (retirer le trait d'union de la fonction « tnum » d'Inter) ne suffisait pas : le texte natif est
en police du SYSTÈME (`--n-police` : -apple-system, SF Pro, puis « Inter » installée, pas « Inter VRM »). La règle tient donc
pour toute police : **« tnum » sur l'élément qui porte le nombre, jamais sur un conteneur de texte.**
- `body` : `--sb-texte-traits` (lnum, cv11, kern — sans tnum) ; les boutons `.sb-*` et `.sb-ecran-titre` aussi.
- natif.css : retiré de `.n-bouton`, `.n-affiche`, `.n-faits`, `.n-segmente-choix`, `.n-groupe`, `.n-rangee`, `.n-rangee-corps`,
  `.n-rangee-sous`, `.n-rangee-note`, `.n-feuille`, `.n-toast`, `.n-laterale-entree` ; gardé sur `.n-rangee-valeur`,
  `.n-rangee-detail`, `.n-pastille`, `.n-plaque*`, `.n-fait-valeur`, `.n-segmente-n`, `.n-bouton-nombre`, `.n-affiche-valeur`.
- Tableaux : `:where(th, td:first-child)` sans tnum (couche vrm-natif, spécificité nulle : une règle de cellule gagne) — la
  tête et la colonne de libellés sont du texte ; les colonnes de montants gardent celui de leur `<table>`.
- `.n-champ-saisie` : tnum seulement pour un champ de NOMBRE (`inputmode` decimal/numeric/tel, `type` number/tel).
- Retiré aussi : studio-reste (espaces Argent/Autres, Messages), `.sj-journee`, `.sr-ecran`, `.sm-ecran`, `.vrm-av-corps`,
  `.vrm-fc`, `.rpg-section`, `.vrm-vieux-page`, `.v2l`, la rangée Messages v2.
- Compatible avec les remises locales de #2134 (connexion) et #2140 (feuille Pro) : elles deviennent redondantes, sans conflit.

**Suite (17 déc.).** `jetons-coherence` J4 (texte en tnum) a nommé d'autres sources, retirées : la barre latérale de l'ordinateur
(`v4-ordinateur.css`, `.n-laterale-entree`), `.vrm-sv-tuile-sous`, `.vrm-sv-note`, `.vrm-rpf-delai-txt`, `.vrm-pop-resume`,
`.vrm-ap-ligne-t`, `.vrm-cb-preuve`, `.vg-fil-quand`, `.vrm-set-val` (valeur de réglage d'Argent : « Micro-entreprise »),
`.vrm-sv-brut-compte`. Inventaire des NOMBRES main ↔ branche (12 écrans, 390 et 1512) : 63 feuilles de texte à chiffres ont perdu
le tnum hérité — des phrases (« 20 j sans vente », « Extension 5.375 »), voulu — sauf deux montants rendus à eux-mêmes :
`.n-arg-recu-chiffre` / `.n-arg-m6-v` (Argent ; le chiffre touchable est un `<button>` que le pont `src/coque-native.css` — `all: revert-layer` — renvoie aux
couches : la règle vit DANS la couche, après `.n-arg-grand-touche { font: inherit }` ; banc `visuel-argent` F vert) et `.vrm-sp-rec .vrm-display` (record des stats).

**Preuve.** Banc `traits-union` : rouge sur origin/main (rangée, champ, feuille, tableaux, texte : +2 à +3,5 px), vert après ;
colonnes d'argent alignées avant et après (Argent 2 couples, Statistiques 10) ; `MUTATION=sans-tnum` ⇒ A et N rouges,
`MUTATION=tnum-partout` ⇒ T rouge. Inventaire hors banc (16 écrans + chaque catégorie et sous-page de Paramètres) : 0 mot à
trait d'union élargi sur 125, aucun texte sans chiffre resté sous « tnum ». Reste : ~400 déclarations locales sur des
éléments de NOMBRE (laissées) et des `fontVariantNumeric` en ligne dans le JSX (sur des montants).


## 21 déc. 2026 — Le bouton plein en rayon 12 (une seule forme, partout)

Décision de Julien (« les boutons arrondis comme ça, j'aime pas trop »), relayée par la session de coordination : le rayon
UNIQUE du bouton plein passe de 999 px (la capsule du 17 déc., « audit visuel #4 ») à **12 px**, pour TOUS les boutons pleins :
`.n-v4-plein`, `.n-bouton[data-n-variante="plein"]` (écrans v3/v4, ordinateur, « autres », Messages et fiche, Republier) et les
boutons de page à leur propre classe (`.n-v4a-plein` « Voir N annonces », `.nv-v4-plein` En attente, `.rpg-plein` retrait,
`.vrm-rtv-plein` scanner). Toujours UN rayon : `scripts/audit-bouton-plein.cjs` (P1/P3, `RAYON = '12px'`, quatre familles
ajoutées à sa portée, mutations « capsule 999 remise » et « Voir en 27 ») et `scripts/bancs/bouton-plein.cjs` (B1, rayon calculé
12 px) changent ensemble ; hauteurs (54 / 44) et encre (`--n-v3-actif`) inchangées. Le disque `.sb-btn-plein` (rond d'encre) et
les styles au choix de l'appareil (`[data-style]`, `--g-r-bouton`) ne sont pas des boutons pleins de page : inchangés.
Les autres sessions ne posent plus de rayon sur le bouton plein : il appartient à cette règle.

## 22 déc. · Recherche unique : les écrans et les réglages (branche `claude/recherche-unique-22dec`)

Demande (conversation B, 22 déc., « une seule recherche pour tout VRM »). **Mesuré avant de coder** : la recherche unique
existait déjà presque entière — `src/rechercheUnique.js` (index en mémoire `indexMemo`, aucune lecture `select=data`) et la
loupe `src/ecrans/PanneauRecherche.jsx` (chargée à la demande) : ⌘K / Ctrl+K et « / » à l'ordinateur, loupe du haut au
téléphone, N° par `cleNum` (« Tout sur le N° »), titre/marque/taille (à une lettre près), ventes, achats, colis et retraits
(n° de suivi, code de retrait), acheteurs (pseudo exact), messages, factures, e-mails, stock, retours, actions ; groupes par
type, correspondance exacte en tête, flèches/Entrée/Échap ; jamais de lien par ressemblance (audits recherche-*).
**Le trou** : un RÉGLAGE ne se trouvait pas (une seule action « Réglages » ouvrait Paramètres à la racine ; la recherche de
Paramètres restait dans Paramètres).
**Fait** : `src/rechercheEcransReglages.js` (pur) — 7 écrans (nav.*) et 34 rangées de Paramètres (`reglages.<id>.lib`, mots
courants = ceux de `src/rechercheReglages.js`) ; chaque mot doit commencer un mot du nom ou des mots courants ; rien pour un
N°, un montant, un suivi. Groupe « Écrans et réglages » dans la loupe (lignes `.vrm-recherche-ligne`, donc flèches et
Entrée) : un réglage ouvre SON panneau (`DEMANDE_REGLAGE_SOUS` + `vrm:reglage-sous`), un écran `setTab` ; rien n'est écrit.
Ni la langue (choix caché le 18 déc.) ni « Supprimer mon compte » ; Réglages, Achats, Aujourd'hui restent des actions.
**Recherches par écran gardées** : elles filtrent la liste EN PLACE (Ventes, Annonces, Stock, Paramètres, E-mails…) et des
audits les exigent (`audit-vendeur-generaliste`, `audit-onglets-d`, tests `recherche-brouillons-reglages`) ; ce ne sont pas des
doublons de la loupe. Le menu « Filtres » unique de `claude/niveau-revolut-21dec` (pas fusionné) touche les filtres de liste,
pas la loupe : aucun conflit.
**Trouvé au banc (390 px)** : au téléphone, Aujourd'hui n'a AUCUNE loupe dans sa tête (Scanner, Messages, Menu : 3 ronds au plus,
banc onglets-v3) — la recherche n'y était joignable par aucun toucher. Ajouté : « Chercher dans VRM » en tête du Menu (le rond du
Menu est sur chaque onglet), la même loupe que ⌘K (`vrm:recherche-ouvrir`).
Preuves : `scripts/audit-recherche-ecrans.cjs` (`--prouve` : 10 mutations rouges) ; banc `scripts/bancs/recherche-reglages.cjs`.


## Règle §3 « Onglets de site » du 19 déc. (déplacée de CLAUDE.md §3 le 23 déc., telle quelle — remplacée par la navigation « comme Boursorama »)

| **Onglets de site** | 19 déc. (« pour les personnes qui ont que Vinted, faire un truc global ; plusieurs plateformes, des onglets de plateforme ») + audit design §1.4 : la barre est FIXE (Aujourd'hui · Annonces · Ventes · Achats · Argent), un site n'y entre JAMAIS (un site posé est retiré, Argent revient) ; 2 sites PROUVÉS ou plus ⇒ un groupe « Sites » en tête de Plus et de la colonne (`sitesEspaces`, `src/sitesUtilises.js`) ; l'écran d'un site ne recopie aucune liste, il ouvre l'écran commun filtré ; « en ligne » lu chez Annonces (`audit-onglets-sites`). |

### Déplacé tel quel de CLAUDE.md §3 le 24 déc. (remplacé par la ligne « Onglets de site » du 23 déc., « comme Boursorama »)

| **Onglets de site** | 19 déc. (« pour les personnes qui ont que Vinted, faire un truc global ; plusieurs plateformes, des onglets de plateforme ») + audit design §1.4 : la barre est FIXE (Aujourd'hui · Annonces · Ventes · Achats · Argent), un site n'y entre JAMAIS (un site posé est retiré, Argent revient) ; 2 sites PROUVÉS ou plus ⇒ un groupe « Sites » en tête de Plus et de la colonne (`sitesEspaces`, `src/sitesUtilises.js`) ; l'écran d'un site ne recopie aucune liste, il ouvre l'écran commun filtré ; « en ligne » lu chez Annonces (`audit-onglets-sites`). |

## 24 déc. — L'onglet actif se voit (lot onglet-actif-24dec)

Julien, capture iPhone en sombre (Aujourd'hui) : « Regarde, il y a encore la barre des onglets en bas sans distinction ».
La v4 (9 déc.) avait retiré toute pastille : l'actif ne se lisait qu'à un blanc #FFF contre le gris #9A9AA1 des autres,
même graisse 400. Mesuré sur l'arbre d'avant (banc `scripts/bancs/onglet-actif.cjs`) : fond actif / fond inactif = 1,00:1,
graisse 400 = 400 ; la colonne de l'ordinateur posait la carte #17171A sur #0B0B0D (1,10:1, invisible).

Fait :
- jeton `--n-v3-onglet-actif` (src/natif/v3.css, jusqu'ici `transparent`) : blanc 14 % la nuit, encre #16181D 8,5 % le jour ;
- `src/natif/v4.css` (barre du téléphone) : capsule = `::before` du bouton, en position absolue (aucune boîte ne bouge),
  ≤ 72 × 49, rayon 14, tenue dans la barre ; libellé 600 à l'encre, icône au trait 2 ; fondu 120 ms, aucun sous mouvement réduit.
  Les inactifs inchangés (gris ≥ 4,5:1) ;
- `src/natif/v4-ordinateur.css` : l'entrée active de la colonne prend le même jeton (survol 6 % reste plus léger).
- Mesuré après : fond 1,4:1 (sombre) / 1,2:1 (clair) face aux inactifs, icône et libellé ≥ 15:1, aucun décalage, cible 44.
- Contrôle : banc `onglet-actif` (T1 fond ≥ 1,15:1, T2 contrastes et graisse, T3 un actif et aucun décalage, T4 cible et
  capsule dans la barre ; O1 la colonne) — rouge sur l'arbre d'avant (18 ❌), vert après.
- `onglets-v3.cjs` juge toujours que l'ICÔNE n'a pas de fond (vrai : la capsule est sur le bouton).
## 19 déc. 2026 — Le Stock ne propose plus les vendus (lot `stock-sans-vendus`, branche `claude/stock-sans-vendus-19dec`)

**Julien** : « Le stock me propose de ranger des articles qui sont vendus, c'est débile. Ça devrait proposer que des annonces en
ligne ou des articles pris en photo pas encore postés. Les articles vendus et expédiés doivent être enlevés automatiquement de
l'onglet stock. » Puis : « tout doit être notifié, montré visuellement, avec des animations ».

**La cause (mesurée le 19 déc., lecture seule, comptes anonymisés).** Le Stock ne savait « vendu » que par `vrm_stock_vendus`,
une clé de l'APPAREIL publiée par l'écran Annonces (`src/ecrans/Comptabilite.jsx`) : 0 ligne `main` sur 10 ne la porte (ni
`vinted_nums_physiques`). Sur un appareil où Annonces n'a pas tourné depuis la vente, l'ensemble était vide ou vieux ; or le
dressing lu avant la vente dit encore l'annonce « en ligne » (lecture complète la plus récente, §5) : la paire vendue repartait
dans « À ranger ». Et la sortie automatique des cases (`sortirPartisDuStock`) ne tournait que sur l'écran Ventes. Chez le
vendeur mesuré : 691 fiches numérotées, 447 annonces au dressing dont 260 fermées « vendue », 66 en ligne, 18 cases (2 vendues
et absentes, 3 présentes), 4 N° portés à la fois par une annonce en ligne et une vendue.

**La règle (`src/stockVenteEtat.js`, module pur, exécuté par l'écran et l'audit).** Le Stock lit la PREUVE lui-même
(`lirePreuvesVenteVinted`, <preuve-vente-regle> : transaction → annonce, bordereau → annonce) et l'état d'envoi dans les ventes de
la coque (`aExpedier`, `statutDitParti`, les règles uniques). Par clé de N°, jamais par titre :
- vendue, colis à poster ⇒ jamais « à ranger » ; « À expédier » avec SON N° et SA case (plaque « B2 », 17/700) ;
- vendue, envoi pas lu (autre site, ventes pas lues) ⇒ « À expédier · envoi pas lu », jamais retirée seule ;
- vendue ET partie (statut de la plateforme) ⇒ hors du Stock ; sa CASE se libère seule ici aussi (`libererCasesPartis`, journal
  `vrm_stock_sortis`, « Sortis car partis » existant), jamais une paire « Remettre », jamais si une annonce présente porte ce N° ;
- annulée, retour, paiement échoué ⇒ rien : l'article reste / revient ;
- vente sous ce N° par UNE AUTRE annonce, l'annonce présente publiée après ⇒ « À vérifier » (il reste) ; Vinted dit « vendue »
  sans transaction qui le prouve ⇒ « À vérifier » ;
- une absence ne prouve rien ; preuve pas sue ⇒ l'ancienne publication seule, rien de plus.
« Vendu, à envoyer » de l'étagère compte les mêmes (`aExpCles` ∪ `ev.aExpedier`) : le même nombre que « À expédier ».

**Ce qui se voit.** « À expédier » et « À vérifier » en tête du Stock (téléphone : sous les deux cases ; ordinateur : la forme de
« À ranger », Groupe + Rangee). Pendant l'écran, une ligne qui part glisse de 12 px en s'effaçant puis se replie (420 ms,
cubic-bezier(.32,.72,0,1), en gardant SA place et SA case) ; une qui revient apparaît en fondu (280 ms) ; mouvement réduit =
fondus seuls (`src/stockV2/aexpedier.css`). UN toast (l'île n'en montre qu'un) : « Vendu et expédié · N° 5 retiré du stock »,
ou « Stock à jour · 1 retiré, 1 revenu ». Une vente DÉFAITE avant la relecture de l'annonce est dite « revenue » (jamais
disparue sans un mot). Ce qui a bougé pendant que l'app était fermée : UNE ligne « Depuis ta dernière visite : 3 retirés,
1 revenu » (×), comparée à l'image gardée sur l'appareil (`vrm_stock_vu:<uid>`), jamais une carte. Aucun N° n'est changé.

**Preuves.** `scripts/audit-stock-sans-vendus.cjs` (S1–S14 : en ligne, masquée, en pause Leboncoin, préparée, à poster,
expédiée, annulée, retour, remise en ligne, Vinted sans preuve, preuve pas lue, 50 titres identiques, publication de Ventes,
« depuis ta dernière visite », vente défaite) ; rouge sur origin/main (`AUDIT_RACINE`), 7 mutations rouges. Banc
`scripts/bancs/stock-sans-vendus.cjs` (1512 sombre, 390 sombre, 390 clair ; images de l'animation arrêtées à 0/120/240/330/420 ms
par Web Animations) : rouge sur le build d'origin/main (`BANC_DIST`). Reste : un RETOUR sans case dont l'annonce est fermée
n'apparaît que par `vinted_nums_physiques` (publication d'Annonces, clé de l'appareil) — même famille de cause, pas traitée ici.

### Palette (§3 de CLAUDE.md) — sous-décisions déplacées au train app 7 (24 déc.), telles quelles
- ⚠️⚠️ **23 nov. (Julien : « j'aime pas le noir, je veux du gris clair », « pas d'orange ») : GRIS CLAIR ÉTAGÉ par défaut** (page #DFE1E5, cartes presque blanches, accent ardoise #3D4B5B rare), aucun aplat noir, aucun orange ; gris foncé de vrm.center = mode sombre optionnel.
- ⚠️⚠️ **22 nov. (Julien : « j'aime bien en noir ») : l'ACCENT EST L'ENCRE NOIRE** (#16181D, nuit #F4F4F5 ; héros d'Aujourd'hui à l'encre, vert seulement pour un écart positif, ambre = geste) — `2026-11-22-style-clarte.md`.
- ⚠️⚠️ **23 nov. (Julien : « le gris de l'écran d'accueil ») : le gris-ardoise de vrm.center est l'apparence PAR DÉFAUT** (sans choix posé : nuit #1C1C20 en dégradé, cartes #2A2A2F, texte blanc, héros ardoise #3D4B5B ; « Clair » reste au choix dans Apparence ; banc `contraste-gris`).

> **27 décembre — LE MEUBLE SE VOIT, SES RÈGLES DESSOUS, AUCUN VENDU PROPOSÉ :** Julien : « Dans le meuble, je veux vraiment
> qu'on voit visuellement le meuble, parce que là on ne le voit pas du tout. Qu'on puisse appliquer les règles qu'il y avait
> d'habitude. Et arrête de proposer des [paires] et des articles qui sont déjà vendus. »
> CAUSE du « on ne le voit pas » : depuis le 26 déc., au-delà de 24 cases, le téléphone ne dessinait que les ARTICLES, quatre par ligne, à la
> suite (la case 1 à côté de la 17) ; le meuble ouvert montrait des silhouettes sans photo ni N°. Maintenant `Facade`
> (`src/stockV2/EtagerePhotos.jsx`, `meuble-vu.css`) : montants, planches (chant = adresse de la case), creux, cartons (photo + N°) ;
> « De loin » · « De près » · « Photos » (la grille du 26 déc.). L'ordinateur, le meuble ouvert et « Ranger » ont le même bâti.
> RÈGLES (`ReglesMeuble.jsx`, `meubleVue.js`) sous chaque meuble, un toucher ouvre `Personnaliser` à la règle : cases, max par case, planches
> (colonne par colonne), articles empilés / colonnes en pile, couleurs (meuble et case). Planches jamais réglées sur un meuble pas empilé ⇒ une par
> rangée ; `m.planchesReglees` = il a choisi, même « aucune ». La gravité s'applique à « Enregistrer » (`appliquerReglage`), annulable.
> VENDUS : tant que les ventes se lisent, RIEN n'est proposé (avant : un vendu encore « en ligne » dans le dressing passait) ; livré selon SA
> transaction et sans case ⇒ plus dans « À vérifier » (`partisDit`, la case d'un article rangé n'est jamais libérée là-dessus) ; « Vinted dit
> vendu » se tait quand une annonce plus récente porte ce N° ; la séance « Ranger », l'inventaire (et son tirage du jour), « Arrivés · à
> ranger » (par n° de transaction de l'achat) écartent la vente PROUVÉE. « Pas su » n'est pas « vendu ». Banc `stock-meuble-vu.cjs`.
> ⚠️ La pièce 3D (`RoomPlan`, `Room3D`) n'est montée par aucun écran depuis avant ce lot (constaté, pas changé).


## Déplacé de CLAUDE.md §9 le 28 déc.

- **26 déc. · Julien : « refonte totale dans le style de Vintex, en noir, sobre, minimaliste », app ET extension** ; ⚠️ **puis : « Ne modifie pas sur iPhone, mais sur l'ordi »** ⇒ refonte à l'ORDINATEUR seul, l'iPhone garde son design ; fenêtre Republication refaite, vinted.com, IA (modèle retiré), Observateur 2.3 · `2026-12-26-vintex-et-pannes.md`.

<!-- déplacé tel quel de CLAUDE.md §9 le 30 déc. (lancement), pour tenir sous 60 Ko -->
- **28 déc. · Chaque clic, une fois** : double clic arrêté, clic perdu au redessin refait par signature (`src/clicsSurs.js`) ; rien ne couvre un bouton · `app-chaque-clic`, `audit-clics-surs` · `2026-12-28-app-chaque-clic.md` · geste : aucun.

### 1er janv. 2027 — Feuille « L'extension » et « Lots à proposer » (captures de Julien)
- Six « Chrome (Mac) » pour un seul : chaque dossier d'extension installé crée une identité `ext_appareil_*` / `presence_*` de plus.
  `rangerNavigateurs` (`src/etatExtension/regle.js`) replie un navigateur ÉTEINT quand un autre du même nom, vu plus tard, a une version
  strictement plus récente ; allumé, sans nom ou à version égale : toujours en vue. « En marche » nomme le navigateur allumé et SA version.
  Limite : aucun nom d'ordinateur n'est publié ; deux ordinateurs « Chrome (Mac) » éteints à des versions différentes se replient.
- La feuille : ordinateur dessiné (éclairé en marche), comptes ouverts nommés en tête, gestes en six tuiles avant la liste des comptes,
  « Aucun geste gardé » retiré. Contrôles : `audit-voyant-comptes` N1-N3, banc `voyant-comptes` F11-F12.
- Favoris → « Lots à proposer » : une ligne par article avec sa photo (par n° d'annonce), la raison de l'extension dite une fois (banc
  `ext-accueil-app` L4).
- **Ventes : « Retours et litiges », un seul onglet** (Julien, 1er janv. : « retour et litige, c'est la même chose » ; annule la séparation du
  27 déc. au soir, Achats l'avait déjà fait). Cinq onglets ; un ancien choix ou lien « litiges » ouvre `retours` (`ongletVentesSur`).
  Le panneau de l'extension garde ses deux onglets (Litiges, Retours) : à aligner à la prochaine version de l'extension.
- **« Ce mois » à 0 le 1er janvier** : juste (aucune vente terminée datée de janvier) ; l'état vide propose la période voisine.
- **Ventes : un lot = UNE rangée de la hauteur d'une vente** (Julien, 1er janv. : « ça doit prendre l'épaisseur des ventes classiques, on doit juste
  avoir les images qui se superposent qui sont à côté mais pas deux cases » ; remplace la carte à deux cases du même jour). Deux photos côte à
  côte qui se recouvrent (`PileLot`), ses deux articles à la place du titre (`TitreLot` : N° par identité, titre, taille ; au-delà « +N » et leurs N°).
  Partout : À expédier, En route, Terminées et Toutes (elles disaient « Lot 2 articles » : les lots lus par Comptabilite leur sont publiés par n° de
  transaction, `src/ventes/lotsVentes.js`, aucune lecture de plus), le tableau d'ordinateur. « Prix et parts du lot » et « Relier »
  quittent la rangée : ils sont dans la fiche (prix affiché et bénéfice de chaque article ajoutés). Bancs `vente-lot-deplie`, `vente-lot-partout`.

### 1er janv. 2027 — « 30 derniers jours : 159 € de reçus » et « tu dois les assembler » (Julien)
- **Terminées comptait à la date de VENTE** : une vente de novembre payée en décembre n'était pas dans « 30 derniers jours ». La période compte
  maintenant le jour où l'argent ARRIVE (`src/ventes/bandeTerminees.js` `avecReception`, `situer` ; Vinted : la carte `fetchVersementsVinted`, par SON n° de
  transaction ; Vestiaire : son versement ; eBay, Leboncoin : la commande). « Vendu » devient « Reçu » ; la rangée dit « reçu 12 déc. ».
  Jour pas lu : vendue dans la période ⇒ comptée (l'argent n'arrive jamais avant la vente) ; vendue juste avant ⇒ « N sans date », jamais comptée.
- **Un compte pas relu n'était pas dit sous « Terminées »** (`NoteVentesPasRelues` n'était posée que sur À envoyer et En route) : il y est nommé.
- ⚠️ Pas vérifié sur sa base : 159 € est expliqué par la règle, pas recompté sur ses ventes.
- **Retours et litiges** : deux blocs (« Réclamations », « Retours et litiges ») deviennent UNE liste rangée par avancement (`src/ventes/etapesRetours.js`,
  `RetoursAssembles.jsx`) : réponse attendue · arrivés · en chemin · sans suivi · terminés ; quatre points = le trajet PROUVÉ. Une vente (SON n°) une fois.
- Preuves : `audit-retours-assembles` (7 mutations), `audit-ventes-coherentes` T10–T12 (5 mutations), bancs `ventes-retours`, `ventes-coherentes`.

## 2 janv. 2027 · L'écran ne bouge plus pendant le chargement ; conversation et feuilles ; tous les boutons (branche `claude/v26-ecran-stable`)
Julien : « le squelette de l'application ne bouge pas. C'est que les données à l'intérieur » ; « On ne comprend rien » (capture d'une conversation) ; « tu dois regarder absolument tous les boutons ».
- **Conversation à mi-écran, feuille « ⋯ » flottante** : clavier refermé, Safari garde parfois `visualViewport` réduit. Le clavier n'est cru que si un champ a le focus ET que la zone a perdu de la hauteur (`src/clavierVisible.js`, une règle, quatre lecteurs). Banc `conversation-clavier` : 2 rouges avant, 0 après.
- **Un lien `?tab=`** ouvre directement SON écran (`ongletDuLien`, `src/App.jsx`) : la tête d'« Aujourd'hui » passait d'abord, puis celle du bon écran.
- **La scène du bordereau** (`ArriveeBordereau`) attend que l'écran soit posé (20 s au plus) : elle animait la 1re ligne de Ventes pendant le chargement.
- **Feuilles « Dates » et « Objectif »** : marges de 16 px, « Appliquer » en pilule ; « Proposer une offre » ne touche plus les bords.
- Encart « Pas sûr que ce soit ta vente » retiré des conversations (il ne disait rien à faire).
- Bancs : `tour-feuilles` (chaque bouton visible mesuré, chaque forme de bouton touchée, chaque feuille ouverte mesurée) ; `design-passe` sait répondre dans le désordre (`BANC_LENT_MAX`, `BANC_GRAINE`) comme la vraie base ; `chargement-stable` reconnaît une puce par SA clé.
