# 31 déc. 2026 — revue critique des écrans que personne ne traitait

Demande de Julien : « inspire-toi de ce que je critique pour améliorer d'autres choses dont je ne t'ai pas encore parlé ».
**Critique seulement, aucun code.** Branche `claude/v19-revue`, code lu sur `claude/v19-pub-suite` (extension 5.823.2).

**Comment c'est jugé**
- Captures (données inventées) : `/tmp/claude-0/s/642017485708/scratchpad/cap-v19-revue/` — `tel/` et `neuf/` à 390, `ordi/` à 1440,
  `ext-ordi/` et `ext-tel/` pour l'extension. Elles ne sont pas dans le dépôt. L'app vient de la construction `v19/dist` (31 déc., 17 h 04), pas de la
  toute dernière branche ; l'extension vient du code actuel.
- **[vu]** = visible sur une capture · **[code]** = lu dans le code, pas photographié. Un « — » dû à la base du banc n'est pas compté comme défaut.
- Pas photographié : Modifier une annonce, Publier en série une fois les photos ajoutées, le parcours de démarrage, les confirmations, l'écran Abonnement
  d'un client (le banc le montre en propriétaire). « Tout va bien ? », L'IA, Mes sites et Étiquetage ont été regardés au téléphone ou à l'ordinateur, pas toujours aux deux.
- Hors sujet, déjà pris ailleurs : Annonces, Ventes, Achats, Relier, À retirer, carte, dépenses, Argent, graphique d'Aujourd'hui, Favoris, Messages,
  eBay, Menu, communauté, e-mails, feuille L'extension, scanner et photos, vitesse, hors ligne, ordinateur.

## 1. Les constats, du plus utile au moins utile

### A. À régler avant la publication (10)

**1. L'installation s'arrête au milieu.** Premiers pas, étape « extension » · [code] · effort **petit** (déplier) + fiche de la boutique · **bloquant : oui**
- Gêne : la fiche de la boutique est vide, donc « Ajouter l'extension » télécharge un fichier zip. Les pas (ouvrir le fichier, mode développeur, choisir le
  dossier) restent repliés sous « Comment l'installer ? ». Un nouveau client a un fichier et aucune suite : c'est l'endroit où on perd le plus de monde.
- Proposition : au toucher, le bouton devient « Fichier téléchargé ✓ » et les pas se déplient seuls, un à la fois, avec « J'attends l'extension… » qui se
  coche dès que VRM la voit. Dès que la fiche existe, un seul bouton et plus aucun pas (sa décision du 12 déc.).
- Fichiers : `src/extensionLien.js` (`EXTENSION_STORE_URL`), `src/parcoursNouveau/Demarrage.jsx` (`PasAPas`), `src/parcoursNouveau/regle.js` (`pasReplies`).

**2. « Ouvre Ventes une fois. »** Statistiques, Étiquetage, bilan, clôture, eBay… · `tel/etiquetage.png`, `tel/stats.png`, `ordi/stats.png` · [vu] · effort **gros** · **bloquant : oui, pour Statistiques et Étiquetage**
- Gêne : une quarantaine de textes demandent d'aller ouvrir un autre écran pour qu'un chiffre existe. C'est l'étape inutile type : VRM sait quoi lire et le fait faire par le client.
- Proposition : l'écran qui manque d'une donnée lance lui-même la lecture et dit « Je calcule tes ventes… », puis affiche. En dernier recours seulement, un bouton
  « Calculer » sur place, sans quitter l'écran. Un audit compte ces phrases et ne laisse que descendre leur nombre.
- Fichiers : `src/graphes/Graphes.jsx` (`gx.passu`), `src/graphes/argentPlus.jsx`, `src/argent/releveStats.js`, `src/etiquetage/EcranEtiquetage.jsx`, clés `gx.passu`, `gx.stock.passu`, `etqv.bord.pasSuSous`, `argentPlus.bilan.*`, `clo.communPublication`, `cc.raison.*`.

**3. Trois onglets de l'extension peuvent être vides, sans aucun bouton.** Statistiques, Comptabilité, Stock · `ext-ordi/statistiques.png`, `comptabilite.png`, `stock.png` · [vu] · effort **petit** · **bloquant : oui**
- Gêne : quand l'offre n'est pas lue, la page entière est la ligne « — Offre pas lue : réessaie dans un moment », et rien pour réessayer. « Offre » est du vocabulaire interne.
- Proposition : la même carte que Parrainage : « VRM ne répond pas », bouton « Réessayer », nouvel essai seul après 10 s, et la dernière page connue grisée avec sa date si elle existe.
- Fichiers : `vinted-sync-extension/vrm-badge.js` (`page9`, ligne 12388), `vrm-ui.js` (`of_pas_su`).

**4. « 1 automatisme tourne » et « Aucune automatisation allumée » en même temps.** Extension · `ext-ordi/automatisations.png`, `parametres.png`, `accueil.png` · [vu] · effort **petit** · **bloquant : oui**
- Gêne : la page Automatisations compte « Retirer partout », Paramètres l'exclut, l'Accueil dit « Aucune ». Trois endroits, deux réponses.
- Proposition : une seule fonction de comptage. « Retirer partout » est toujours actif : le dire à part (« Toujours actif »), jamais dans le nombre.
- Fichiers : `vrm-badge.js` (`nOn` ligne 9269, `allumees` ligne 9445, carte « Ce qui tourne » de l'Accueil).

**5. « 20 sur 20 activées » alors que rien n'arrive sur ce téléphone.** Notifications · `tel/notifs.png`, `tel/choixnotifs.png` · [vu] · effort **petit** · **bloquant : oui**
- Gêne : le bouton « Activer sur cet appareil » est encore là, gris, au-dessus de « 20 sur 20 activées ». Le client croit être prévenu.
- Proposition : tant que l'appareil n'est pas abonné, une seule carte : « Ce téléphone ne reçoit rien » + « Activer » en plein ; le reste estompé avec « 20 types prêts ». Une fois activé, la carte disparaît et une notification d'essai part.
- Fichiers : `src/ecrans/Reglages.jsx` (`PushSetting`, `PushPrefsSetting`), `src/notifications/ChoixNotifs.jsx`.

**6. L'offre Starter se vend par ce qu'elle n'a pas.** Tarifs et Abonnement, au téléphone · `tel/tarifs.png` · [vu] · effort **petit** · **bloquant : oui**
- Gêne : la carte repliée montre quatre lignes, dont deux croix (négociation, stock et comptabilité). Republication et messages aux favoris sans quota, sa vraie raison d'être, sont cachés sous « Tout voir ».
- Proposition : quatre lignes propres à chaque offre, les gains d'abord. Starter : republications sans quota, messages favoris sans quota, comptes, automatisations. Les croix seulement dans « Tout voir ».
- Fichiers : `src/abonnement/CartesOffres.jsx` (`LIGNES_COURTES`, `courtes`).

**7. La même page dit « Annonces pas encore lues » et « 178 / 214 ».** Statistiques · `ordi/stats.png` · [vu] · effort **moyen** · **bloquant : oui**
- Gêne : la case « Stock en vente » dit que les annonces ne sont pas lues ; plus bas, « Annonces en favori 83 % · 178 / 214 » les a lues. On ne sait plus quoi croire.
- Proposition : les six cases et les graphiques lisent la même publication. Si seuls les prix d'achat manquent : « 214 articles · prix d'achat à compléter », et le toucher ouvre la saisie.
- Fichiers : la bande des six cases (`src/natif/CoupDoeil.jsx`, `src/coupDoeil.js`, clés `cg.*`), `src/graphes/Graphes.jsx` (`useValeurStock`), `src/argent/quatre.js`.

**8. L'étape 1 de « Créer une annonce » parle d'autre chose que des photos.** Publier · `tel/publier.png` · [vu] · effort **moyen** · **bloquant : oui**
- Gêne : avant la première photo, il faut lire « L'état : Normal / Critique / Toujours » (mots incompréhensibles), une carte « Reconnaître tes photos plus tard » et un interrupteur « Marquer mes photos » qui parlent de la même chose. « Continuer » est allumé alors qu'il n'y a aucune photo.
- Proposition : l'étape 1 = trois tuiles, puis les vignettes. L'état passe à l'étape des détails, avec de vrais mots : « Selon la photo », « Sévère », « Toujours très bon état ». Le marquage devient un réglage dans Paramètres, allumé par défaut comme aujourd'hui, expliqué une seule fois. « Continuer » dit « Ajoute au moins une photo ».
- Fichiers : `src/enAttente/EnAttente.jsx`, `Nouveau.jsx`, `PreparerPhotos.jsx`, `src/publier/ChoixEtatIA.jsx`, clés `etatia.*`.

**9. Un compte neuf voit quatre écrans vides différents, et aucun ne l'accompagne.** `neuf/journee.png`, `annonces.png`, `stats.png`, `stock.png` · [vu] · effort **moyen** · **bloquant : oui**
- Gêne : un titre à gauche ici, centré là, un bouton rectangle, un bouton capsule ; les trois quarts de l'écran sont noirs. « Relier un compte » ne dit pas ce qu'il faut (l'extension, sur ordinateur) ni en combien de temps.
- Proposition : un seul composant d'écran vide : dessin, une phrase, un bouton, puis les trois étapes restantes cochables (« Ajouter l'extension · Ouvrir Vinted · Voir tes ventes »). Sous le bouton : « Voir avec des exemples », déjà disponible.
- Fichiers : `src/natif/Vide.jsx`, `src/natif/v4.jsx` (`VideV4`), et les quatre écrans qui les appellent. La mise en page d'« Aujourd'hui » sur iPhone avec des données ne change pas.

**10. « Leboncoin et Vestiaire : bientôt » suivi de « Réessaie dans un moment ».** Extension, sur un site fermé · `ext-tel/390-sombre-panneau-leboncoin.png` · [vu] · effort **petit** · **bloquant : oui**
- Gêne : deux messages contraires dans la même carte, et le reste de la page vide.
- Proposition : « Leboncoin arrive bientôt. VRM ne lit rien ici. » et un bouton « Ouvrir Vinted ». « Réessaie » ne s'affiche jamais sur un site fermé.
- Fichiers : `vrm-ui.js` (`of_site_pas_su`), `vrm-badge.js` (carte de site fermé).

### B. Grand gain, juste après (14)

**11. Onze endroits répondent à « est-ce que ça marche ? ».** Paramètres · `ordi/reglages.png`, `tel/sante.png`, `tel/connexions.png`, `tel/messites.png`, `tel/adistance.png` · [vu] · effort **gros** · bloquant : non
- Gêne : Mes sites, Mes comptes, Sites affichés, Mes navigateurs, À distance, Tout va bien ?, État des connexions, Santé des données, Santé des comptes, Discrétion, Sécurité des comptes. Impossible de savoir lequel ouvrir.
- Proposition : une page « Mes comptes » : une rangée par compte (site, nom, dernière lecture, un seul état, un seul geste), puis « Mon ordinateur ». Les autres deviennent les sections de la fiche du compte. Aucun réglage retiré ; les anciens liens y mènent.
- Fichiers : `src/parametres/categoriesV4.js`, `src/ecrans/Reglages.jsx`, `src/ToutVaBien.jsx`, `src/connexions/EcranConnexions.jsx`, `src/aDistance/EcranADistance.jsx`.

**12. Chaque automatisation prend deux rangées, et rien ne dit ce qui tourne.** App · `tel/autos.png`, `ordi/autos.png` · [vu] · effort **moyen** · bloquant : non
- Gêne : une rangée pour l'interrupteur, une pour « Régler », répétée jusqu'à trente fois. L'écran s'ouvre sur « Comment protéger tes prix ? », pas sur l'état. L'extension fait mieux.
- Proposition : reprendre le dessin de l'extension : en tête « 3 tournent · prochain geste à 14 h 20 · 12 aujourd'hui », les allumées en cartes, le reste en lignes d'une seule hauteur (toute la ligne ouvre le réglage). La protection des prix ne s'affiche que si une règle allumée en a besoin.
- Fichiers : `src/automatisations/EcranAutomatismes.jsx`, `tableau.js`, `automatismes.css`.

**13. On ne voit pas pour quel compte une automatisation est allumée.** App · `tel/autos.png` · [vu] · effort **moyen** · bloquant : non
- Gêne : avec plusieurs comptes, « Éteint » ne dit pas lequel ; il faut ouvrir chaque réglage.
- Proposition : les photos des comptes allumés à droite de la ligne (trois au plus, puis « +2 »), et un filtre par compte en tête, le même que dans Ventes.
- Fichiers : `src/automatisations/EcranAutomatismes.jsx`, `ReglagesRegle.jsx`.

**14. « L'IA » et « Automatisations » règlent la même chose à deux endroits.** Extension · `ext-ordi/activite.png`, `automatisations.png` · [vu] · effort **moyen** · bloquant : non
- Gêne : « Écrire aux favoris » et « Messages auto aux favoris », « Répondre aux offres » et « Accepter les offres » : même geste, noms différents, deux interrupteurs. C'est l'onglet dont on ne sait pas à quoi il sert.
- Proposition : les interrupteurs restent dans Automatisations seulement. L'onglet devient « Activité » : ce que VRM a fait, fait et va faire, avec « Annuler ». Un lien « Régler » par ligne.
- Fichiers : `vrm-badge.js` (`iaTroisHtml9`, `activiteHtml9`), `vrm-ui.js`. Vérifier avec Julien : il a demandé un écran où « on doit voir tout ce que l'IA fait ».

**15. 103 articles à ranger, 15 places libres, et VRM ne le remarque pas.** Stock · `tel/stock.png`, `ordi/stock.png` · [vu] · effort **petit** · bloquant : non
- Gêne : les deux chiffres sont côte à côte ; c'est au client de comprendre qu'il manque 88 places.
- Proposition : une ligne : « Il te manque 88 places » + « Ajouter une étagère » (préremplie comme la dernière). Et : « 30 cases se libèrent quand tes ventes partent ».
- Fichiers : `src/stockV2/StockV4.jsx`, `TableauStock.jsx` (`placesMeuble`).

**16. En série, trois validations par article.** Publier en série · [code] · effort **petit** · bloquant : non
- Gêne : « Accepter le titre », « Accepter la description », puis « Valider l'article ». À 20 articles, 60 touchers.
- Proposition : « Valider » accepte ce qui est à l'écran et passe au suivant. Les champs sûrs portent une coche ; seuls les doutes demandent un geste. En haut : « 12 sur 20 ».
- Fichiers : `src/serie/Serie.jsx` (lignes 770-780, `valider`). Garder la règle : une valeur à vérifier n'est pas « prête » sans son toucher.

**17. En série, la même photo « avant / après » deux fois, le même avertissement deux fois.** [code] · effort **petit** · bloquant : non
- Gêne : un comparateur en tête, puis deux vignettes « Avant » et « Après » dans « Détourage et fond » ; « détourage impossible » est écrit aux deux endroits.
- Proposition : le comparateur seul, le choix du fond juste dessous, l'avertissement une fois.
- Fichiers : `src/serie/Serie.jsx` (lignes 763-767 et 793-800).

**18. Trois sélecteurs de période et le même montant trois fois.** Statistiques · `ordi/stats.png`, `ext-ordi` · [vu] · effort **moyen** · bloquant : non
- Gêne : « Mois · Année · Depuis le début » en onglets, puis encore en boutons, puis en étiquette à côté du total. Le titre dit « Décembre, comparé à novembre » pendant que le graphique dit « Depuis le début ». Avec une seule année, total, « 2026 » et « Meilleure année » sont le même nombre.
- Proposition : une période en tête, qui commande tout l'écran, et la phrase de comparaison la suit. « Meilleure année » n'apparaît qu'à partir de deux années.
- Fichiers : `src/graphes/Graphes.jsx`, `src/graphes/pieces.jsx`, `src/natif/CoupDoeil.jsx`.

**19. « Récupéré », « Argent qui arrive », « En route » : on ne sait pas ce qu'on lit.** Statistiques · `tel/stats.png` · [vu] · effort **petit** · bloquant : non
- Gêne : « Récupéré 1 943 € · 41 articles » : de l'argent, ou des colis ? Au téléphone, six grandes cases repoussent le premier graphique sous la barre du bas.
- Proposition : deux groupes nommés. « Mes achats » : payés, en route, à retirer, retirés. « Mon argent » : reçu, à recevoir. Deux lignes compactes ; toucher un chiffre montre les articles qui le composent.
- Fichiers : `src/natif/CoupDoeil.jsx`, `src/coupDoeil.js`, clés `cg.*`. Coordonner avec v19-achats (Argent).

**20. Plus de quarante analyses, aucune conclusion.** Statistiques et Analyses · [code] · effort **moyen** · bloquant : non
- Gêne : une vingtaine de graphiques et une vingtaine de questions, au même niveau. Trois parlent de remise (« Combien me coûtent les offres », « Combien ai-je cédé », « Quel % de mon premier prix »).
- Proposition : en tête, « Ce que tes chiffres disent » : trois phrases au plus, chacune avec son nombre, sa base (« sur 38 ventes ») et son geste. Le reste sous « Toutes mes analyses ». Fusionner les trois remises. Les cinq statistiques de la partie 3 alimentent ces phrases.
- Fichiers : `src/argent/AnalysesArgent.jsx`, `ConstatsArgent.jsx`, `src/graphes/Graphes.jsx`.

**21. Ce qu'il faut régler est en bas.** « Tout va bien ? » · `tel/sante.png` · [vu] · effort **petit** · bloquant : non
- Gêne : l'en-tête dit « 3 choses à régler », puis viennent quatre lignes à « — », puis seulement les trois choses. « L'extension est en retard » est écrit deux fois pour deux Chrome sans les distinguer. Un vide reste à la place des icônes.
- Proposition : les gestes d'abord ; une ligne « 4 points pas vérifiés · Réessayer » ensuite ; chaque navigateur avec son compte et sa dernière visite ; un navigateur jamais revu depuis 30 jours proposé à « Oublier ».
- Fichiers : `src/ToutVaBien.jsx`, `src/styles-tout-va-bien.css`.

**22. « Premiers pas » : 11 étapes, « Installer l'extension » deux fois, deux verbes.** `tel/premierspas.png` · [vu] · effort **moyen** · bloquant : non
- Gêne : la carte dit « Brancher », la liste « Installer l'extension » puis « Brancher VRM ». Les étapes faites occupent autant de place que celles à faire. « Constaté par VRM » trois fois.
- Proposition : une étape à la fois, en grand, avec son temps (« 2 min ») ; les faites repliées (« 3 faites ») ; les gestes facultatifs après, sans compter dans la barre. « 1 sur 4 » se finit, « 3 sur 11 » décourage.
- Fichier : `src/premiersPas/PremiersPas.jsx`.

**23. La republication à la main explique plus qu'elle ne guide.** Republier · [code] · effort **moyen** · bloquant : non
- Gêne : « Sur Vinted, connecté sur… », « VRM ne supprime rien : c'est toi », « Une fois supprimée… », « Le N° passe dessus dès que… » : chaque pas a sa phrase, son « Pourquoi ? » et souvent sa note.
- Proposition : un pas = une image, un verbe, un bouton. La fin tient en une ligne : « Republié · N° 124 gardé ». Les explications dans l'aide du pas.
- Fichiers : `src/ecrans/Republier.jsx` (lignes 1430-1930), clés `rg.*`, `rg2.*`, `rgs.*`.

**24. « L'IA » : que des zéros et trois blocs vides.** App · `tel/ia.png` · [vu] · effort **petit** · bloquant : non
- Gêne : quatre cases à 0 ou « — », « Aucune réponse », « Rien pour l'instant », un bouton blanc « En 30 jours 0 » qui ne ressemble à aucun autre.
- Proposition : éteinte ou sans activité, une seule carte : ce que l'IA ferait, un exemple de réponse, « Allumer pour un compte ». Les cases n'apparaissent qu'avec un premier geste.
- Fichier : `src/ia/JournalIA.jsx`.

### C. Utile, plus petit (12)

**25. « Pourquoi ? » jusqu'à trois fois par écran.** `tel/adistance.png`, `tel/connexions.png` · [vu] · effort **petit** · bloquant : non. Un seul « ? » à côté du titre, qui réunit les explications. Fichiers : `src/natif/Actions.jsx` (`Pourquoi`), écrans À distance, Connexions, Étiquetage, Mes sites.

**26. Bouton « Pause » dans une bande grise.** À distance · `tel/adistance.png` · [vu] · effort **petit** · bloquant : non. Il coupe la carte en deux. Le mettre à droite de son titre, comme un interrupteur. Fichier : `src/aDistance/EcranADistance.jsx`.

**27. Réglage d'automatisation : la même phrase trois fois, puis un bouton fermé.** Ordinateur · `ordi/autos.png` · [vu] · effort **petit** · bloquant : non. « Un message à chaque nouveau favori » dans la liste, en sous-titre et dans « Si tu l'allumes maintenant ». Montrer à la place l'aperçu du vrai message et son compte. En bas, « Extension pas connectée sur ce compte » doit proposer « Ouvrir Vinted avec ce compte ». Fichier : `src/automatisations/FeuilleGuide.jsx`.

**28. « Nouvel article », « Créer une nouvelle annonce », « Publier en masse », « Photos en vrac », « série ».** Publier · `tel/serie.png` · [vu] · effort **petit** · bloquant : non. Un seul verbe : « Créer une annonce » et « Créer plusieurs annonces ». Et un seul gros bouton après le choix des photos : VRM range par article, « Une photo = un article » devient un interrupteur. Fichiers : `src/serie/Serie.jsx`, clés `se.*`, `pmasse.*`.

**29. Choix du compte trop tard en série.** [code] · effort **petit** · bloquant : non. Il arrive sous le fond et la destination ; on peut préparer 20 articles pour le mauvais compte. Le mettre en tête de la feuille, avec la photo du compte. Fichier : `src/serie/Serie.jsx` (ligne 722).

**30. Tes notifications : vingt aperçus à faire défiler.** `tel/choixnotifs.png` · [vu] · effort **petit** · bloquant : non. Deux à trois types par écran, donc sept à huit écrans pour tout voir. Une ligne par type ; l'aperçu et « Tester » s'ouvrent au toucher. En tête, trois choix : « Essentielles », « Toutes », « Je choisis ». Un exemple cite encore Leboncoin. Fichier : `src/notifications/ChoixNotifs.jsx`.

**31. Modifier plusieurs annonces : pas de compte affiché, pas de résumé.** [code] · effort **moyen** · bloquant : non. Avant d'enregistrer : « 12 annonces · 2 comptes · prix de 45 à 40 € en moyenne », le nom du compte sur chaque ligne, l'ancien prix barré. « Descriptions pas lues » doit avoir un bouton « Lire ». Fichier : `src/agir/ModifierAnnonces.jsx`.

**32. Stock vide : une demi-carte et « Articles 0 ».** Compte neuf · `neuf/stock.png` · [vu] · effort **petit** · bloquant : non. Rien n'a été lu : « 0 » est faux, et la moitié droite est vide. N'afficher que « Installe ton stock » et un meuble dessiné. À l'ordinateur, trois boutons se valent (« Installer mon stock », « Assistant de rangement », « Créer un meuble ») : garder le premier. Fichiers : `StockV4.jsx`, `StockV2.jsx`.

**33. Connexion : cinq façons d'aller ailleurs.** `tel/connexion.png`, `tel/inscription.png` · [vu] · effort **petit** · bloquant : non. « Créer un compte », puis « Pas encore de compte ? » qui mène à une découverte. À l'inscription, prénom, pays et parrainage avant d'avoir vu l'app ; Google arrive sous l'écran parce qu'un choix du 15 nov. l'a mis sous le formulaire : en raccourcissant celui-ci, il redevient visible sans revenir sur ce choix. Le parrainage dans « J'ai un code », prénom et pays plus tard (le pays est nécessaire à la compta, pas au compte). Les 18 ans restent. Boutons à la même forme que l'app. Fichier : `src/ecrans/Connexion.jsx`.

**34. Fenêtre de l'icône : « connecté » dit trois fois, le bouton utile au milieu.** Extension · `ext-tel/390-sombre-fenetre-reliee.png` · [vu] · effort **moyen** · bloquant : non. Robot, « Connecté », Vinted « Connecté », puis une liste de contrôle ; « Navigateur · inconnu » et « Version à jour » sans coche inquiètent. En tête : un état, « Ouvrir le panneau », ce qui reste à faire. La liste seulement en cas de souci. Fichiers : `popup.js`, `vrm-accueil.js`.

**35. « Mettre à jour » à côté d'une flèche qui fait la même chose, et une Aide à deux endroits.** Extension · `ext-ordi/parametres.png` · [vu] · effort **petit** · bloquant : non. Le texte devient un état (« Lu il y a 5 min », sinon « Pas encore lu ») et la flèche le geste. « Aide de l'extension » est aussi la première tuile de Paramètres : la retirer de là. Fichier : `vrm-badge.js`.

**36. Boîtes grises du navigateur et vieux textes.** [code] · effort **petit** · bloquant : non. Quitter un groupe, fermer un groupe ou retirer un membre ouvre la boîte de Chrome, pas la feuille de VRM : `src/communaute/Accompagnement.jsx` (à passer à l'agent communauté). Textes périmés : l'aide explique un « chiffre en ambre » (plus d'orange depuis le 23 nov.), « Santé des comptes » promet la modération (retirée le 17 déc.), le journal dit « L'extension 5.670 ou plus le publie » : `src/aideFiches.js` (`stats-ambre`), clés `reglages.santecomptes.desc`, `ac.journal.passuSous`.

**À confirmer sur un vrai iPhone avant de corriger** : dans l'extension à 390, la page Annonces colle « 11 articles » et « 1 brouillon à publier » au bord, sans carte
(`ext-tel/390-sombre-annonces.png`), et le message non lu dépasse de sa carte sur l'Accueil. Le banc peut ne pas charger toutes les feuilles de style.

## 2. Dix animations utiles

Règles : `transform` et `opacity` seulement, jetons du dépôt (`--mvt-*`, `--n-ressort`), jamais sur un geste répété cent fois, fondu seul si le mouvement est réduit, rien ne pousse le reste.

| # | où | pourquoi | mouvement et durée |
|---|---|---|---|
| 1 | Première lecture des comptes (démarrage) | explique l'attente, moment rare | chaque compteur monte à sa valeur lue, une coche se trace à la fin ; 400 ms par compteur |
| 2 | « Ajouter l'extension » → « Extension vue » | prouve que l'étape est faite, sans toucher | le bouton devient coche, l'étape suivante glisse de 8 px ; 280 ms |
| 3 | Stock : poser un article | dit où il est parti | la vignette va vers sa case, la case s'allume une fois ; 320 ms |
| 4 | Stock : colis parti | dit que la case est libre | la vignette s'efface (160 ms), le nombre de places change ; 200 ms |
| 5 | Série : « Valider » → article suivant | sens de la progression | l'article sort à gauche, le suivant entre ; 220 ms, sortie 150 ms |
| 6 | Publier : site par site | état | attente → envoi → en ligne : le point se remplit, puis coche ; 240 ms par changement, aucune boucle si rien ne se passe |
| 7 | Automatisation allumée | dit où elle est passée | la ligne monte dans « Ce qui tourne » ; 280 ms |
| 8 | Statistiques : changement de période | évite le saut | l'ancienne courbe s'efface, la nouvelle apparaît à la même hauteur, sans se dessiner ; 180 ms |
| 9 | Notification d'essai | montre ce qui va arriver | la bulle descend du haut de l'aperçu ; 320 ms, une fois |
| 10 | Suppression ou arrêt sans retour | évite l'erreur | maintenir 900 ms, le fond se remplit ; relâcher annule en 200 ms ; clavier : confirmation classique |

Écarté : rangées qui apparaissent une à une dans Paramètres, courbe qui se dessine à chaque visite, robot animé en continu, mouvement sur la recherche ou les onglets. Vus trop souvent, ils ralentissent.

## 3. Cinq statistiques vraiment utiles à un revendeur

Une base existe pour toutes. Il manque la conclusion et le geste. Seuil minimum affiché, « — » en dessous, jamais un rapprochement par ressemblance.

| # | la question | ce qui s'affiche | donnée source | geste |
|---|---|---|---|---|
| 1 | **Quoi racheter ?** | par marque et taille : bénéfice par article × vitesse. « Rapporte 18 €, part en 6 j, sur 9 ventes » | `quoiRacheter.js` ; `vrm_stats_ventes`, prix d'achat relié, dates de mise en ligne | ouvrir la calculette d'achat avec le prix maximum |
| 2 | **Jusqu'à combien payer ?** | prix d'achat maximum = prix de vente médian de SES ventes − frais − sa marge | mêmes ventes, frais, `ouVendre.js`, sa marge choisie | copier le plafond ; dit « 3 ventes au moins » sinon |
| 3 | **Qu'est-ce qui dort, et combien ça bloque ?** | « 23 articles de plus de 60 j · 540 € d'achats bloqués, prix connu pour 19 » | `vrm_stats_stock`, `argentDort.js`, prix d'achat | baisser ou republier la sélection |
| 4 | **Vues sans favoris, ou favoris sans vente ?** | trois groupes : pas vue (photo, republier), vue sans favori (prix, photo), favoris sans vente (offre) | `conversionAnnonces.js` : vues, favoris, âge (30 vues au moins) | le bon geste par groupe |
| 5 | **Mes messages aux favoris rapportent-ils ?** | « 120 messages → 14 réponses → 6 ventes · remise moyenne 8 % », par modèle de message | file et journal des favoris (`api/_lib/favoris-file.js`, `favorisVentes.js`), ventes reliées par n° de transaction ou d'annonce | garder ou remplacer un message |

Prudence sur la 5 : une vente après un message n'est pas prouvée due au message. Écrire « vendus ensuite », jamais « grâce à ».

## 4. Dans quel ordre

1. Une journée, petits efforts : 3, 4, 5, 6, 10, 15, 17, 21.
2. Avant la publication, plus longs : 1, 8, 9, 7, puis 2 pour Statistiques et Étiquetage.
3. Ensuite : 12 + 13 ensemble, 18 + 19 + 20 ensemble, 11 à part (le plus gros).

Chaque refonte se montre à Julien en captures avant mise en ligne. À lui demander : le 14 (que devient l'onglet « L'IA » de l'extension) et le 33 (prénom et pays après l'inscription).
