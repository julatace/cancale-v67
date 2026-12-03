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
