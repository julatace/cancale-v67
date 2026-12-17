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
