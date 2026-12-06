# 3 déc. 2026 — Les pop-up de ce qui est capté, refaits en cartes (branche `claude/popups-beaux`, contient #1680)

Julien, mot pour mot : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui sont captés
c'est vraiment dégueulasse, c'est atroce » ; puis, pour tous les écrans : « simple, minimaliste, beau ; les couleurs
sont bien ».

## Ce qui a changé

- **Une carte par nouveauté** (`src/capteNotif/CarteCapte.jsx`), la même dans le toast et dans « Depuis ta dernière
  visite » : miniature 40 px (la photo de l'article rangée PAR IDENTITÉ — n° de conversation ou de transaction,
  `details.js` ; sans photo, l'icône de la sorte de l'app via `Glyphe`, jamais un carré vide), DEUX lignes : le titre
  (titre de la paire, sinon le pseudo, sinon la nature) + l'heure ; le détail (« Vendu · 80 € » montant en vert,
  « Offre · 45 € », « Acheté · 120 € », le message cité) + compte · site. Rien d'inventé : une offre n'a pas de
  « au lieu de » tant que le prix de l'annonce n'est pas connu par identité (la boîte de Vinted ne le porte pas).
  Règle pure : `contenuCarte` (`details.js`).
- **Toast** (`CapteNotif.jsx`) : arrive par le haut sur un ressort doux (transform ; mouvement réduit ⇒ fondu) ;
  plusieurs ⇒ empilées (2 dos, « +N »), un toucher déplie (voile dépoli, « Replier ») ; glisser vers le haut ou de côté
  ferme (vitesse comptée) ; × 44 px (au survol à la souris) ; part seul après 6 s ; jamais par-dessus une feuille ni une
  saisie ; jamais deux fois la même identité (session) ; un lot ne redit que son reste. Ordinateur : en haut à droite,
  sous l'île. Le geste reste « Ouvrir » (l'élément par `lienDe`) : accepter / répondre restent sur l'écran de l'élément
  (porte `peutAgir`).
- **Les identités arrivent au toast** : par le journal (`vrm:capte-direct` porte maintenant `entrees`) et, même
  navigateur, par le lot de l'extension **5.519.0** (`ids`, 5 par sorte, `lotCaptePublic`). Une extension plus ancienne
  n'envoie que des nombres ⇒ une carte « 2 nouvelles ventes · 1 bordereau » (rien ne casse).
- **Bulle sur vinted.fr** (`vrm-badge.js`, Shadow DOM déjà là) : surface douce sans bordure, graphite la nuit / blanche
  le jour, deux lignes, « Voir » à l'encre ; placement inchangé (près du logo, jamais sur un bouton du site, mesuré).
- Palette : #22262B / #2E3339, vert #5BD68F (jour #17744A) sur le montant d'une vente seulement ; ni bleu, violet,
  orange, ambre. Textes `capte.fort.*`, `capte.plus`, `capte.replier` en 5 langues.

## Preuves

- Banc neuf `scripts/bancs/popups-beaux.cjs` (390 tactile / 1512, clair / sombre, deviceScaleFactor 2) : P1 miniature,
  titre, montant ; P2 pile et dépli ; P3 glisser, jamais deux fois, saisie ; P4 feuille ; P5 palette et 44 px ; P6
  fondu ; film de l'arrivée (animations ralenties ×10 par CDP, une image toutes les 50 ms). Sur le code d'avant
  (`999a22734`) : rouge (aucune miniature, aucun titre, aucun montant).
- Icônes « vides » des bancs : un composant monté SANS App.jsx n'a aucune icône posée (`iconePosee()` faux) ;
  App.jsx pose `Natif.poserIcone(Icon)` au chargement du module — c'était le montage du banc, pas l'app.
- `toast-capte` mis à la nouvelle forme (compte · site ; au téléphone il arrive par le haut comme iOS : l'île n'est
  jugée qu'à l'ordinateur ; mesure après le ressort) ; mutations `feuille` et `unefois` adaptées.

Version : prévue 5.516.0 ; `main` ayant servi entre-temps la 5.517.0 (favoris-reprendre), la fusion porte **5.518.0**, puis **5.519.0** après la 5.518.0 de messages-beaux (#1682)
(contenu 5.517.0 + les identités du lot + la bulle).

## Geste de Julien

Installer l'extension **5.519.0** (remplacer le dossier, ⟳ dans chaque Chrome) : sans elle, le toast d'un lot du même
navigateur reste une carte de nombres (les cartes riches viennent quand même par le journal).

## Île — la suite du même jour : Julien refuse les cartes, choisit l'île dynamique

Julien, devant la galerie des douze styles (`scratchpad/popups/galerie`) : « Île dynamique je veux que des pop up comme ça
donc applique à tout ». Les cartes ci-dessus sont REMPLACÉES (la feuille « Depuis ta dernière visite » garde ses cartes :
c'est une liste, pas un pop-up).

### L'app : une file, une île (`src/natif/ile.js`, `src/natif/Ile.jsx`, `src/natif/ile.css`)
- `ile.js` : la file (`montrerIle`, `majIle`, `retirerIle`, `abonnerIle`), `dureeIle` (2,8 s pour une ligne, +65 ms par
  signe, 10 s au plus ; 5 s pour un échec ou une île qui porte un bouton), le ressort `linear()` de la galerie (`ressort`).
  Une même `cle` remplace celle qui attend, ou rafraîchit celle qui est ouverte (un lot capté qui grandit).
- `Ile.jsx` : monté UNE fois (dans `Toaster`, App.jsx) ; une île à la fois : capsule 100 × 30 ⇒ s'ouvre sur le ressort à la
  taille MESURÉE de son contenu (232 à 380 px), contenu posé 0,15 s après (fondu + net) ; se resserre en capsule puis
  s'efface ; la suivante s'ouvre. En haut au centre ; coque ordinateur : centre de la zone à droite de la barre latérale.
  Rond 40 px : photo par identité · initiale · icône (`Glyphe`) ; petite ligne grise, ligne forte blanche, montant à droite,
  VERT #5BD68F seulement pour l'argent d'une vente. Pilule #000 jour et nuit (comme l'iPhone). Toucher = `ouvrir` (sinon la
  referme), balayer haut/côté la renvoie, Échap ; souris, doigt, focus clavier, onglet caché arrêtent le temps ; boutons
  (`actions`) de 44 px ; `attendre` : ne s'ouvre pas sous une feuille ou une page poussée. Zone `aria-live` toujours montée.
  Mouvement réduit : ouverte d'emblée, fondu. Hors `@layer` (une règle de bouton globale ne doit pas gagner).
- Converti : `toast()` d'App.jsx (≈ 100 appels, `vrm:toast` compris : l'icône du rond dit le ton, jamais une couleur) ;
  `<Toast/>` (src/natif/Toast.jsx : mêmes props, « Annuler » devient un bouton de l'île ; Annonces, Aujourd'hui, À distance,
  Completer, toast des N°) ; ce que l'extension capte (`CapteNotif.jsx` décide QUOI dire et le confie à l'île,
  `ileDeCapte`) ; les événements poussés (`PopEvenements.jsx`, `ileDeEvenement` : « Vendu 65 € · titre » ⇒ « Vendu »,
  titre, 65 € — montant LU dans le titre du serveur, jamais calculé ; « Où est-elle ? » reste un bouton).
  `pop-evenements.css` supprimé ; la partie toast de `capte.css` retirée.
- Laissé exprès : `AccHote` (src/ui/Accompagne.jsx : progression « 3 / 8 » + « Tout arrêter », échec + « Réessayer » —
  un geste en cours, pas un message passager ; il garde la pile `.vrm-toasts`) ; confirmations et feuilles (elles
  demandent) ; « Depuis ta dernière visite » (une liste) ; la barre de la galerie du propriétaire (GaleriePops : un outil).

### L'extension 5.519.0 (jamais servie : le numéro de la branche reste)
- `vrm-ui.js` : `CSS_ILE`, `ileHtml`, `ileMesurer`, `ileOuvrir`, `ileFermer`, et `ile(texte, opts)` (message de PAGE en
  haut au centre, une file, emoji de tête ⇒ icône). `lbc.js`, `vc-depot.js`, `ebay.js` : leur `toast()` passe par
  `VRM_UI.ile` (l'ancien gabarit reste en repli si vrm-ui.js manque).
- `vrm-badge.js` : « VRM a capté » est l'île (dans l'ombre) ; sa place : en haut au centre d'abord, sinon autour du logo —
  toujours là où elle ne recouvre aucun bouton ni lien du site (mesuré à sa taille OUVERTE), sinon elle attend. Un toucher
  = « Voir » (lien sûr de la même origine) ; Entrée/Espace/Échap au clavier. Les anciennes règles `.capte` sont retirées.
- Laissé : l'écran plein du travail (vrm-action.js), le panneau, les questions et confirmations.

### Preuves
- Banc neuf `scripts/bancs/ile-dynamique.cjs` (vrais composants, 390 tactile / 1512, sombre ; 390 clair réduit ;
  `vrm-ui.js` tel quel) : **42 verts** ; sur `origin/main` (archive) : rouge (aucune île, aucun `VRM_UI.ile`) ; mutation
  « montant toujours vert » ⇒ rouge (I2). Planche : `PLANCHE=<png>`. Il remplace `popups-beaux.cjs` (retiré).
- Audits verts : traduction, quoi-de-neuf, icones, coherence, extension-zip, popup-capte, ou-est-la-paire,
  extension-feuille, extension-ui, arrivee-capte, carte-extension, couleurs-app, tdz, variables, boutons, portee-modules,
  notifs-belles, extension-navigateurs ; `vite build` OK.
- `capte-en-direct` adapté : il monte `<Ile/>` et note CHAQUE île passée (par clé `data-capte-toast`, l'île réutilise
  son nœud), puisqu'elles passent une à une.
- `toast-capte` RETIRÉ : il mesurait la croix, « Voir » et la pile de l'ancien toast, qui n'existent plus ; ce qu'il
  gardait (un toucher ouvre, 44 px, en haut loin de la barre du bas) est tenu par `ile-dynamique`.
- Bancs anciens hors CI non repris (`popup-capte`, `galerie-pops`, `visuel-jeu`, `wcag-aa`, `textes-visibles`) : à relancer
  avant de s'y fier, ils peuvent encore chercher les cartes.
