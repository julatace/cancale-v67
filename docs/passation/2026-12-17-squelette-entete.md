# 17 déc. 2026 — Ce qui est là d'office, dès la première image (squelette-entete)

Julien : « Pourquoi tu mets pas les choses qui sont là d'office ? » Avant ce lot, la forme d'attente du démarrage
(index.html `.vrm-boot-sq`, quand aucune copie de l'écran n'existe : première ouverture, autre compte, copie écartée)
était entièrement grise : une barre à la place du titre, trois ronds vides, cinq onglets gris. Pendant jusqu'à 8 s
(bande « avant » de Messages), on ne savait même pas sur quel écran on était.

## Ce qui change

- `public/demarrage-titres.js` (nouveau, **fabriqué** par `node scripts/audit-demarrage-titres.cjs --ecrire`, jamais
  modifié à la main) tourne juste après la forme d'attente, avant le premier dessin. Pour l'écran du lien (`?tab=`), il écrit :
  - le **vrai titre** (même clé que la tête v4 : `nav.journee.court`, `nav.ventes`, `nav.achats`, `nav.annonces`,
    `nav.compta`, `nav.messages`, `menu.favorisCourt`, `nav.emails`, `nav.garage`), dans la langue de l'appareil
    (choisie, puis notée, puis celle du navigateur : la règle de `src/i18n/index.js`, sans jamais rien écrire) ;
  - au téléphone, ses **ronds** (retour, chercher, scanner, filtres, messages, « ⋯ » de la coque à 34 px, grille du Menu)
    avec les tracés de la tête v3 (src/natif/v3.jsx `TRACES_V3`, App.jsx `rondMenu` / `rondGrille`) ; sans leurs pastilles ;
  - au téléphone, la **barre d'onglets** (icônes + libellés, l'onglet de l'écran allumé) — seulement quand elle est SÛRE :
    rien de choisi dans `vrm_onglets_barre` (ou le choix = la barre d'aujourd'hui) et aucun compte eBay gardé sur
    l'appareil (`vrm_barre_ebay:*` = 1). Sinon elle reste grise : « pas su » ne vaut pas « la barre par défaut ».
  - à l'ordinateur, le titre à la place de la colonne de l'écran (largeur max 1180 ou 880, centrée dans la coque),
    mesurée à 1100, 1280 et 1512. E-mails n'est pas posé (son titre porte sa phrase d'aide).
- Places et tailles : celles de la tête v4 mesurées sur le vrai design (`BANC_DESIGN_V2=defaut`, sombre) — titre
  700 34 px, interligne 41, à 22 px ; en haut à 21 px (onglets) ou sous la barre à 70 / 68 px (Messages, Favoris,
  E-mails / Stock) ; ronds de 44 à 19,5 px, posés depuis la droite (19, 67, 115) ; barre de 54 px, icônes 23 px,
  libellés 10,5 / 13 px. Pour les écrans à titre « dessous », le corps gris descend de 45 px (la ligne du titre).
- `public/demarrage-theme.js` : `?tab=favoris` a maintenant une forme (« liste ») ; Paramètres n'en a toujours pas
  (audit chargement-sans-vide D7 : jamais une forme fausse).
- Ce qui reste gris, exprès : les lignes, les chiffres, les compteurs des puces, les pastilles des ronds (messages non lus).

## Ce qui n'est PAS fait (et pourquoi)

- **Les puces Tous / Offres / Non lus de Messages** ne sont pas dans la forme du démarrage : au-dessus d'elles, la rangée
  « À vérifier » dépend des données (présente ou pas) ; les poser à une hauteur fixe les ferait sauter dans un cas sur deux.
  Elles arrivent avec la copie (#2192) ou avec l'écran.
- **La barre latérale de l'ordinateur** reste grise (son ordre suit le choix de la barre et les sites reliés).
- **Dans l'app** (un écran chargé à la demande), la tête est celle de la COQUE (`TetePage`, App.jsx), rendue hors du
  morceau paresseux : le vrai titre y est déjà pendant que le corps attend (`MorceauAttente` → `Squelette`). Aucun
  changement nécessaire ; le banc le vérifie (T1 : la première image dans l'app aussi).

## Vérifications

- `node scripts/audit-demarrage-titres.cjs` — E1 à E8 (fichier à jour des dictionnaires, 5 langues, exécution en bac à
  sable : titre, ronds, barre sûre ou grise, langue, écrans sans forme, places à l'ordinateur, ordre des scripts).
  Mutations : formule de la colonne faussée ⇒ E7b rouge ; règle eBay retirée ⇒ E6 rouge.
- `scripts/bancs/ouverture-apres-mise-en-ligne.cjs` : T1 (« le titre est sur la première image, à sa place finale,
  ± 1 px ») joué aussi dans le parcours SANS copie (`autre`) ; `BANC_LARGEUR=1512` pour l'ordinateur.
  Résultats et bandes : voir la PR.

## Suite du 17 déc. — chaque bloc gris à la place de son vrai bloc, les parties fixes touchables

Coordination : le squelette de Ventes dessinait une grille 2 × 2 et un bouton de 0,6 à 1,5 s, puis l'écran vrai arrivait
avec une autre forme (pilules des sites, rangée d'onglets d'état, « Imprimer », liste) — un saut. Et l'attente commune
(`src/AttenteEcran.jsx`, `.vrm-attente-cache`) cachait tout l'écran vrai jusqu'à ~2,5 s : « Comptes » n'était même pas touchable.

- **Formes remesurées** (390, sombre, vrai design) : `src/Squelette.jsx` `V4.ventes` / `V4.achats` / `V4.annonces` (et
  `V4.journee` : le choix Jour · Semaine · Mois sous les photos, plus deux cases), la MÊME table dans index.html
  (`.bs-v4-*`). Une rangée de liste = sa boîte (`data-sq-repere="rangee"`, transparente), sa vignette 50, deux traits ;
  le fond pâle de la liste sans repère (sa hauteur suit les données).
- **Les noms des onglets d'état sont écrits** (« En cours · Terminées · Annulées · Retours et litiges », « En cours ·
  Finalisés · Annulés · Retours », « En ligne · Brouillons · Toutes ») avec les classes de l'écran (`n-v3-tuile`,
  `n-segmente`) : même largeur dans chaque langue ; leurs nombres restent gris. Le dictionnaire de l'app arrive APRÈS le
  squelette : les noms viennent de `public/demarrage-titres.js` (`window.__vrmTextesEtats`, même langue), sinon de
  `tr` si la clé est déjà là (`connu`, src/i18n/index.js) — jamais une clé. Dans la forme d'avant l'app, la rangée reste
  invisible tant que ses noms ne sont pas écrits (`data-vrm-boot-etats`).
- **CLS 0 au démarrage** : `public/demarrage-theme.js` pose `data-vrm-boot-ecran` dans `<head>` ; la place du titre est
  réservée dès la première image (le titre écrit ensuite ne pousse plus le corps : 0,031 mesuré à 1512 avant).
- **Parties fixes touchables** : pendant l'attente, `.n-fsc-colle` (Sites · Comptes) et tout `[data-attente-tot]` (les
  onglets d'état de Ventes, Achats, Annonces) sont montrés et touchables à leur place (src/styles-attente.css), leurs
  nombres transparents ; l'hôte n'est plus `aria-hidden` alors ; l'attente coupe ce qui dépasse (`overflow-y: clip`).
- ⚠️ PR #2214 (en-tête de Ventes et Annonces refait : une rangée d'état, sites et comptes dans un rond de la tête) : si
  elle arrive sur `main`, remesurer `V4.ventes` / `V4.annonces` (et index.html) ; le banc `squelette-a-sa-place` le dit.
  Marquer sa rangée d'état `data-attente-tot`.

Bancs : `scripts/bancs/squelette-a-sa-place.cjs` (S1 à 0,8 s, S2 toute image, S3 forme requise ; ± 4 px ; rouge avant :
11 défauts) et `scripts/bancs/parties-fixes-touchables.cjs` (P1 « Comptes » touchable < 1 s après `load`, P2 la feuille
s'ouvre pendant la lecture, P3 même place + CLS 0 ; rouge avant : 5/5 jamais touchable avant l'écran prêt). P1 mesuré
1,1 à 1,6 s sur la machine partagée (le temps du morceau de l'écran) : voir la PR.

### Trois retouches mesurées (fin du 17 déc.)

- **Jamais une forme sans son titre** : `public/demarrage-titres.js` est chargé dans `<head>` (après le thème). Une page
  peut être PEINTE pendant que l'analyseur attend (mesuré : T1 « autre » à 390, première image à 61–94 ms sans texte) ;
  le script pose `data-vrm-boot-attend`, garde la forme invisible tant qu'elle n'est pas écrite entière (sa barre du
  bas), puis la remplit par un observateur (appelé avant toute peinture) et pose `data-vrm-boot-pose`. Script absent ⇒
  rien n'est caché ; erreur ⇒ `-pose` quand même. `audit-demarrage-titres` E8 le joue (script parti avant la forme).
  Le banc ouverture T1 ne compte plus une forme invisible comme image peinte.
- **Annonces à l'ordinateur** : `src/design/studio-paires.css` met `.vrm-attente` en `static !important` dans
  `@layer vrm-premium` dès que « À faire » est monté ; un `!important` de couche passe devant tout `!important` hors
  couche. La règle qui garde l'attente pour repère vit donc dans la même couche, plus forte (P2 et CLS 0 revenus).
- **Onglets d'état de Ventes** : le bouton vrai centre son corps (36 px dans 44) ; la tuile de la forme le pose 4 px plus
  bas (le nom sautait de 4 px à l'arrivée de l'écran, sous la tolérance du banc).

### SA barre du bas dès la première image (coordinateur : « la barre reste grise jusqu'à ~3,5 s »)

- L'app note la barre qu'elle a DESSINÉE (`src/barreDessin.js`, clé `vrm_barre_dessin` : langue, libellés, écran allumé par
  chaque onglet `data-nav-cible`, tracé de chaque icône), une écriture par changement, 400 ms après le rendu, sous try/catch.
- La forme d'attente la redessine dès la première image (même langue, 2 à 6 onglets ; nombre de colonnes ajusté). Le tracé
  est relu par une liste blanche (balises et attributs de dessin, valeurs sans guillemet, parenthèse ni deux-points) : jamais
  injecté tel quel ; une icône refusée reste grise, son libellé écrit. Sans copie (première visite) ou autre langue : la règle
  d'avant (la barre d'aujourd'hui si elle est sûre, sinon grise).
- Une autre identité qui se connecte efface les clés `vrm_` (App.jsx, changement de vendeur) : sa barre se note à sa
  première ouverture.
- Limite connue : sur Messages (écran sous « Plus »), la forme n'allume aucun onglet ; l'app allume « Plus » à son arrivée.
- Preuves : `audit-demarrage-titres` E10 (liste blanche, onglet allumé, colonnes, autre langue ; rouge sur le script
  d'avant et en retirant le contrôle des attributs) ; banc `barre-des-la-premiere-image` (B1 grise sans copie, B2 notée,
  B3 ses libellés visibles dès la première image peinte — 121 ms — et dès 100 ms ; rouge sur le build d'avant : 3 défauts).
