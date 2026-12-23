# 23 déc. 2026 — Vinted + eBay : audit honnête, corrections, trois architectures à valider

Branche `claude/vinted-ebay-archi-23dec` (partie de `claude/train-ebay-22dec`, #2405, puis VRAI merge de
`claude/train-app-6-23dec`). Pas de PR : c'est l'intendant du train qui embarque.

Julien (23 déc.) : « Est-ce que les vendeurs eBay sont parfaitement au point ? […] la meilleure architecture pour que Vinted et
eBay soient parfaitement dans l'application […] simple pour les 2 […] tous les paramètres eBay dans VRM […] qu'on distingue
bien les 2 […] peut-être changer de couleur quand tu es sur une autre ».

## 1. Réponse courte

**Non, eBay n'est pas « parfaitement au point » pour les autres vendeurs.** Pour Julien (propriétaire de l'installation), le
parcours eBay tient presque entièrement dans VRM (passations `2026-12-22-ebay-fini.md`, `-ebay-poli.md`, `-grille-ebay.md`).
Pour un client, eBay est **fermé (« Bientôt »)** par décision (`api/_lib/plateformes-ouvertes.js`) ; et ce qui manque avant
de l'ouvrir est connu : l'API Logistics (Limited Release), les données de point relais, une mesure sur un vrai compte tiers.
Les deux captures de Julien du 23 déc. (fiche d'un article, formulaire de publication) montraient des défauts réels : corrigés
ici, chacun avec un banc rouge avant / vert après.

## 2. Corrections faites (code)

### Fiche d'un article, bloc eBay (capture privée de Julien, jamais dans le dépôt)
- **Un seul état** : une fin acceptée par eBay est notée (`src/ebay/annoncesRetirees.js`, `vrm_ebay_retirees`, 48 h) et lue
  par la rangée des sites (`appliquerRetireesEbay` dans `src/FichePaire.jsx`) comme par le bloc (`EbayAnnonceCard`). Plus
  jamais « eBay · En ligne » au-dessus de « Annonce supprimée d'eBay ».
- Annonce supprimée : une ligne d'état (« Supprimée d'eBay », écrit une fois), « Remettre en vente » (`remettreSurEbay`, sur
  SON clic, confirmation gardée) et « Changer l'article relié » ; ni Modifier, ni Photos, ni Vidéo, ni ligne d'offres.
- Seuil d'offre lu il y a plus de 24 h : « à confirmer » (au lieu de « lue il y a 12 j ») ; plus de liens « Modifier ·
  Relire » qui doublaient « Modifier l'annonce » (« Changer le seuil » ; « Vérifier sur eBay » seulement s'il faut relire).
- Site fermé à ce compte (Vestiaire pour un client) : « Bientôt », jamais « Publier » (`src/ficheSites.js`, `fermes`).
- Puce « Marque » : la marque du référentiel (`src/ebay/marqueAffichee.js` : « autry » ⇒ « Autry ») ; le texte de l'annonce
  n'est pas touché.
- Banc `scripts/bancs/fiche-ebay-supprimee.cjs` (F1–F7, données inventées).

### Formulaire de publication eBay (capture privée de Julien)
- « Photos préparées dans VRM » ne montre plus les dossiers d'AUTRES articles (une capture d'écran, une page de carnet s'y
  glissaient) : seules les photos de CET article (`ChoixPhotosVrm recents={false}`) ; un autre article se choisit par
  « Déjà photographiés ».
- « Prendre une photo » / « Depuis la galerie » ⇒ le composant partagé `src/enAttente/SourcesPhotos.jsx` (agent
  `addeec12ab3f27e81`, branche `claude/nouvel-article-anime-23dec`, f035f38930, repris tel quel avec ses textes).
- Trois phrases contradictoires ⇒ une consigne, seulement quand elle sert (ordre des photos, ou plus de place).
- Bande défilante : marges et départ aligné. Titre : « Ex. : … » (plus un faux titre réel).
- La fiche amenée en vue s'arrêtait 12 px sous le haut, donc sous l'en-tête collant : `scroll-margin-top` = encoche + 76 px.
- Après le choix d'un article, la liste se replie et le formulaire glissait sous l'en-tête : il est ramené en tête
  (`allerEnTeteFormulaire`, recalé à 0,8 s et 1,6 s). Cause de fond trouvée par la sonde du banc : le formulaire vit dans
  la barre COLLANTE de la liste eBay (`.vrm-pf-collant`, position sticky), il restait épinglé à 51 px quoi qu'on défile ;
  formulaire ouvert ⇒ la barre suit la page (`src/plateformes/plateformes.css`).
- Banc `scripts/bancs/ebay-photos-vrm.cjs` : scénario « neuf » refait sur la nouvelle règle, scénario « formulaire » ajouté.

Textes nouveaux : `src/i18n/langues/{fr,en,es,it,de}/ficheEbay23.js` (5 langues).

### Preuves (23 déc. soir)
- `node scripts/audit-fiche-ebay-etat.cjs --prouve` : les règles pures (retirée ⇒ plus « en ligne », 48 h, remise, site
  fermé ⇒ « Bientôt » sans « Publier », marque du référentiel), 6/6 mutations attrapées.
- `fiche-ebay-supprimee` : avant (build de 8361c7ab34) 8 rouges sur F1–F7 ; après 13 OK, 0 rouge. Mutations sur une copie
  du build : règle des retirées neutralisée ⇒ F1 rouge ; bloc « supprimée » jamais rendu ⇒ F2, F3 rouges.
  (Le banc pose `vrm_plateformes_affichees` sous sa vraie forme `{sites, at}` pour que la rangée Vestiaire existe.)
- `ebay-photos-vrm` (vendeur propriétaire, feuille « Compte pro » fermée comme lui) : avant 14 rouges (dossiers d'autres
  articles, consignes doublées, faux titre, formulaire sous l'en-tête) ; après : voir le compte rendu de l'intendant.
  Mutations : `recents:!0` ⇒ 3 rouges ; règle de la barre collante retirée ⇒ « sous l'en-tête » rouge.
  Après : 47 OK, 0 rouge.
- « Compte pro détecté » (`src/vu/MomentPro.jsx`) : jamais par-dessus un formulaire de publication ou une feuille ouverte
  (il attend, relu toutes les 5 s) ; fermé une fois ⇒ plus jamais (session, et `vrm_comptes_pro.vus` après rechargement).
  Scénario `compte-pro` du même banc (`BANC_SEUL=compte-pro`), la lecture de « Ma facture » TENUE jusqu'au formulaire ouvert :
  avant, la feuille passait sur le formulaire (rouge) ; après, 6 OK. Mutations : attente retirée ⇒ rouge ; « Plus tard » qui
  ne range plus ⇒ revue sur le parcours ET après rechargement (rouges). (Le rangement d'avant tenait déjà : seul le
  « par-dessus » était faux.)
- Build : les avertissements « Duplicate key » retirés (`src/nouveautesLangues.js` ×4, `src/i18n/langues/*-accueil.js` ×4
  clés × 5 langues, icône `robot` d'`App.jsx`) en gardant la valeur qui s'appliquait (la dernière) ; valeurs exportées
  comparées avant/après : identiques ; audit-traduction 56 verts.

## 3. Audit — les 15 points les plus graves

| # | gravité | où | constat | état |
|---|---|---|---|---|
| 1 | critique | fiche, bloc eBay | « eBay · En ligne » sur la rangée, « supprimée » dans le bloc : deux règles | **corrigé** |
| 2 | critique | tout eBay | client : eBay « Bientôt » ; il manque Logistics, points relais, mesure sur un vrai compte | décision/chantier |
| 3 | haute | fiche, bloc eBay | annonce supprimée : Modifier, Photos, Vidéo, offres restaient | **corrigé** |
| 4 | haute | formulaire eBay | dossiers d'autres articles proposés comme « photos préparées » | **corrigé** |
| 5 | haute | Réglages | réglages eBay éparpillés dans 4 rubriques, dont « Extension et automatismes » (eBay n'utilise pas l'extension) et Colis | option A §4 |
| 6 | haute | fiche, offres | seuil lu il y a 12 j présenté comme actuel | **corrigé** |
| 7 | moyenne | fiche, sites | « Publier » sur un site fermé au compte (Vestiaire) | **corrigé** |
| 8 | moyenne | Menu | vendeur eBay seul : « Extension éteinte, jamais vue ici » (l'extension ne sert pas eBay) | à faire (option A) |
| 9 | moyenne | relier eBay | double fête : carte « Compte ajouté · eBay » ET feuille « … est relié à VRM » empilées | à faire |
| 10 | moyenne | formulaire eBay | appareil/galerie en double du parcours « Nouvel article » ; 3 consignes contradictoires | **corrigé** |
| 11 | moyenne | formulaire eBay | la fiche amenée en vue passait sous l'en-tête collant | **corrigé** |
| 12 | moyenne | écran eBay | « Première lecture » deux fois (titre de section et rangée) | à faire |
| 13 | basse | formulaire eBay | le titre d'exemple ressemblait à une vraie donnée | **corrigé** |
| 14 | basse | fiche, bloc eBay | « Modifier · Relire » + « Modifier l'annonce » ; « Supprimée d'eBay » écrit deux fois (bouton mort) | **corrigé** |
| 15 | basse | bancs | `ebay-seul-parcours` attend eBay dans la barre du bas (contraire au 19 déc.) et « Relier » chez un non-propriétaire | à refaire |

Captures (données inventées) : dossier de travail de la session, `archi/` (fiche avant/après, formulaire avant/après, audit
390/1512 sombre/clair, maquettes des options). Aucune n'est dans le dépôt.

## 4. Trois architectures — À VALIDER par Julien, rien n'est implémenté

**A. Un seul VRM, le site est une étiquette (recommandée).** La barre reste fixe (19 déc.). Chaque article porte ses sites en
pastilles (logo + nom) ; en tête des listes, un filtre « Tous · Vinted · eBay · … » qui n'apparaît qu'à 2 sites prouvés. À
l'ordinateur, trois volets : colonne · liste · fiche avec un bloc par site côte à côte (Vinted | eBay | Leboncoin |
Vestiaire), même forme, mêmes gestes. Réglages : UNE page « eBay » sous Plateformes (compte, vente par défaut, livraison et
étiquettes, automatismes, recherches), sortie d'« Extension ». Vendeur Vinted seul : rien ne change (filtre caché, aucun bloc
eBay). Distinction : logo + nom du site, aucune teinte — donc aucune nouvelle décision de couleur.

**B. Espaces par site, teinte du site.** Un sélecteur Tous / Vinted / eBay teinte l'en-tête et l'accent. Lisible d'un coup
d'œil, MAIS : NOUVELLE décision de Julien contre « un accent, rare » (§7) ; la couleur d'eBay tombe sur l'ambre (= geste à
faire) ou le rouge (= doublon) ; violet et orange refusés ; l'article se coupe en deux « modes » (une paire sur deux sites
vit à deux endroits, contraire au §2.11). Coût : une palette par site dans les jetons, chaque écran à revérifier en
clair/sombre, `audit-style-vintex` à rouvrir.

**C. L'article en ligne, une colonne par site.** À l'ordinateur, Annonces devient un tableau : une ligne par article, une
colonne par site (En ligne · Publier · À retirer · Bientôt), une colonne « À faire ». Au téléphone, une puce par site sous
le titre. Remplit l'écran large, montre tout de suite ce qui manque où. Moins bon au téléphone à 4 sites, et un tableau
large demande un banc 1 000 articles neuf.

**Recommandation : A**, en empruntant à C sa colonne « À faire » à l'ordinateur. A garde l'article au centre, ne demande aucune
couleur nouvelle, ne change rien pour un vendeur Vinted seul, et règle le vrai défaut de compréhension mesuré (réglages eBay
rangés sous « Extension », mention de l'extension à un vendeur eBay seul). B répond à la lettre à « changer de couleur », mais
coûte une décision de palette et casse l'article unique.

## 5. Gestes de Julien
- Choisir A, B ou C (ou demander un mélange) avant toute refonte.
- Dire si eBay s'ouvre aux clients et quand (aujourd'hui « Bientôt »).

## 6. Option D « comme Boursorama » — VALIDÉE par Julien (23 déc., 15 h 30 : « Vas-y, c'est incroyable »)

Idée de Julien (15 h 24) : « comme sur Boursorama, mais avec les onglets : un onglet Ma journée, Vinted, eBay, Stock,
Argent ; Argent avec les statistiques des 2 ; et dans Vinted et eBay, quand on clique dessus, on a annonces, achats,
ventes, […] remplacé par les onglets » ; « pour revenir […] une petite flèche en haut à gauche ». Elle REMPLACE la règle §3
« Onglets de site » du 19 déc. Maquettes HTML aux jetons de VRM (données factices, hors dépôt).

- **Niveau 1** (barre du bas / colonne) : Ma journée · Vinted · eBay · Stock · Argent ; seuls les sites PROUVÉS (`sitesUtilises`).
- **Espace d'un site** : toucher Vinted ou eBay remplace la barre par celle du site ; ‹ en haut à gauche (glisser du bord
  iPhone, retour Android et navigateur) ramène au niveau 1 ; retour sur le dernier onglet ouvert ; poussée latérale courte
  (mouvement réduit ⇒ fondu). Nom + pastille du site, filet de 2 px de sa couleur : repère, jamais aplat ; à côté du nom,
  la pastille de l'AUTRE site (cible de l'animation, place à elle).
  - Vinted : Annonces · Ventes · Achats · Messages · Favoris et offres ; « Plus » : Comptes, Réglages Vinted.
  - eBay : Annonces · Commandes · Messages · Offres · Retours et litiges ; « Plus » : Performances, Réglages eBay.
  - Chaque onglet = l'écran commun FILTRÉ sur le site (aucune copie de liste), segments en tête.
- **Stock** (articles · emplacements et N° · photos) et **Argent** (vue d'ensemble · bénéfice · déclarations · factures,
  filtre par site) restent tous sites réunis.
- **Messages** : onglet dans chaque espace ; le rond en haut à droite est RETIRÉ dès qu'un onglet Messages est visible
  dans la barre en cours (décision de Julien) ; il reste ailleurs.
- **Modifier la barre** (appui long, Paramètres) : 3 à 5 onglets par barre, glisser-déposer, « Rétablir par défaut »,
  nuage par compte VRM, séparé téléphone / ordinateur ; un onglet retiré reste dans « Plus », la recherche, les liens profonds.
- **Relié ou pas** : pastilles de site sur chaque annonce (pleine en ligne, creuse absente, pointillée en cours), lien par
  IDENTITÉ seulement (§5) ; filtre « Seulement sur Vinted / sur eBay / Sur les deux ».
- **Publier aussi sur l'autre site** : le formulaire de double publication de l'agent `addeec12ab3f27e81` prérempli ; la
  vignette suit un arc vers la pastille de l'autre site dans l'en-tête (FLIP transform/opacity, 600–900 ms, interruptible,
  mouvement réduit ⇒ fondu) ; « en cours » puis pleine seulement RELUE en ligne ; échec ⇒ la vignette revient, motif dit.
- **Réglages par site** (Julien : « toutes les fonctionnalités d'eBay dans eBay […] l'agent IA seulement sur les messages
  eBay et pas sur Vinted ») : « Réglages Vinted » et « Réglages eBay » dans le « Plus » de chaque espace regroupent
  automatismes, agent IA / réponses suggérées (interrupteur PAR SITE), notifications, comptes. Un réglage n'existe qu'à un
  endroit ; Paramètres garde le général (compte VRM, langue, apparence, abonnement, parrainage) + un lien par site. Clés et
  défauts GARDÉS tels quels ; un réglage global devenu par site garde sa valeur actuelle sur chaque site. D'abord
  l'inventaire (clé, lecteur) — `src/parametres/categories.js` en est le point de départ (eBay : 'ebay', 'ebay-compte-ebay',
  'ebay-automatismes', 'ebay-vente', 'ebay-recherches', 'ebay-etiquettes').

### Tous les cas de figure — comportement attendu (un banc par ligne au code)

| cas | comportement | écran |
|---|---|---|
| 1 compte Vinted | pas de filtre de compte | espace Vinted |
| 5 comptes Vinted | filtre « Comptes ▾ » en tête ; agir = le compte de la ligne (garde de l'onglet inchangée) | espace Vinted, Comptes dans Plus |
| Vinted + eBay | les deux sites au niveau 1 ; pastilles sur chaque article | partout |
| eBay seul | Ma journée · eBay · Stock · Argent ; aucune mention de l'extension | niveau 1 |
| aucun site relié | Ma journée · Stock · Argent + carte « Relier un site » ; aucun onglet vide | niveau 1 |
| compte ajouté / retiré | la barre se recalcule ; la personnalisation est gardée | niveau 1 |
| eBay fermé aux clients | hors barre ; « Arrive bientôt » dans Réglages → Plateformes ; propriétaire : ouvert | Réglages |
| plusieurs pays eBay | filtre compte/pays ; autre devise écartée des totaux et dite | espace eBay, Argent |
| Gratuit / 9,99 € | barres identiques ; AUCUN total (vendu du mois, vendu aujourd'hui, bénéfice) dans le DOM : à la place la carte « Tes chiffres du mois · dès 19,99 € » ; portes décidées par le serveur | Ma journée, en-tête des onglets, Argent |
| 19,99 / 24,99 / créateur / ancien abonné | totaux visibles ; abonnés d'avant jamais bridés | idem |
| en ligne sur un seul site | une pastille pleine, l'autre creuse ; « Publier aussi sur … » | Annonces |
| sur les deux | deux pastilles pleines | Annonces, Stock |
| vendu sur l'un, en ligne sur l'autre | règle du 9 déc. : eBay quantité 0, Vinted masqué, Leboncoin en pause ; jamais supprimé seul | ligne + « Retirée partout » |
| vendu sur les deux | alerte en tête de Ma journée, annulation guidée | Ma journée |
| prix différents | chaque site son prix ; la fiche montre les deux | fiche |
| photos/titre changés d'un côté | rien recopié seul ; la fiche le dit | fiche |
| republication Vinted | nouvel identifiant : lien et N° suivent par identité (`repriseNumero`) | — |
| supprimée d'un côté | pastille creuse ; un seul état (corrigé le 23 déc.) | fiche |
| brouillon / en vérification / masquée | segments d'Annonces ; masquée = présente, pas « en ligne » | Annonces |
| lot | une annonce, plusieurs N°, jamais divisé | fiche |
| même modèle, plusieurs tailles | aucun lien par ressemblance | — |
| article sans N° | sans plaque ; aucune invitation à écrire un N° | Stock |
| en stock jamais publié | Stock, deux pastilles creuses, « Publier » | Stock |
| extension pas connectée | Vinted en file, pastille « en attente » ; eBay part quand même | animation |
| captcha / pause Vinted | la file s'arrête, dit une fois | Comptes |
| refus d'eBay | la vignette revient, champ fautif dit | formulaire |
| échec d'un seul côté | l'autre reste publié ; la ligne dit ce qui manque | Annonces |
| double clic / retour pendant l'envoi | idempotence (pairId/N°, UUID du brouillon, SKU `VRM-{n°}`) | — |
| réseau coupé | rien dit « publié » ; reprise au retour | — |
| quota du plan | geste éteint + raison du serveur | — |
| lien profond / notification vers un onglet hors barre | ouvre l'espace sur cet onglet quand même | — |
| retour Android / navigateur / glisser iPhone | espace ⇒ niveau 1 | — |
| rotation, iPad, 1280–2560 px | colonne à deux niveaux dès 1024 ; 3 volets dès 1280 | ordinateur |
| allemand long, très grande police | 2 lignes au plus sous l'icône ; au-delà icônes seules + nom accessible | barres |
| lecteur d'écran | barres en `tablist` ; ‹ nommé « Retour à Ma journée » | — |
| « pas su » | « — », jamais 0 ; pastille grise | partout |
| 2 000 annonces | rendu fenêtré actuel, filtre de site sans recalcul lourd | Annonces |
| hors ligne | dernière copie, gestes éteints + raison | — |
| agent IA eBay seul | aucune suggestion côté Vinted | Messages |

### À trancher par Julien (ma recommandation)
1. Personnalisation commune ou séparée téléphone / ordinateur — **séparée**.
2. « Créer une annonce » — **disque « + » au niveau 1 et bas de colonne** ; dans un espace, prérempli sur ce site.
3. Messages au niveau 1 (tous sites) — **pas par défaut**, ajoutable.
4. Leboncoin et Vestiaire une fois ouverts — **un espace chacun**, mêmes règles.
5. Couleur eBay — **bleu-gris doux #8FA8D6** (ni ambre = geste, ni bleu vif interdit).

### Plan de construction (2 à 3 sessions, une branche neuve depuis `main`)
1. Inventaire des réglages par site (clé, lecteur, défaut) + banc « aucune clé perdue ».
2. Coque à deux niveaux (barre + colonne), ‹, glisser, `popstate`, mémoire du dernier onglet, carte des liens profonds
   (notifications, widget, `?tab=`), règle du rond Messages ; ligne §3 de CLAUDE.md remplacée.
3. Espaces Vinted / eBay sur les écrans communs filtrés ; pastilles + filtre ; Réglages par site.
4. Modifier la barre (nuage) ; « Publier aussi sur… » + animation ; cartes d'annonce iPhone de l'agent design
   `aa145dcfecdb11bf6` (ne pas les redessiner).
5. Un banc par ligne du tableau ci-dessus, rouge sur `main`, vert après.

### Interfaces des agents voisins (pour la session qui construira l'option D)
- Double publication (agent `a2e8ed0dc9df243a9`, `claude/publier-deux-sites-23dec`, 09f85f26e1) :
  `ouvrirPublication({ article, sites, depuis, sourceRect })` (src/publier/ouvrirPublication.js) ; à la fin
  `vrm:publication-lancee` { ficheId, numero, sites: { vinted, ebay } ('maintenant'|'file'|'bloque'|'verrou'|'ferme'|'deja'|'porte'|'non'),
  depuis, sourceRect } — l'animation part de `sourceRect`, sans lui un fondu.
- Carte d'article au téléphone (agent `aa145dcfecdb11bf6`, `claude/design-partout-23dec`) : `RangeeArticle` (v4) +
  `sitesVendeur`, `data-carte-tel` sur la page, pastilles `data-site-pastille="{site}:plein|creux|encours"` ; « en cours »
  à alimenter par `a.sitesEnCours = ['ebay']`.
