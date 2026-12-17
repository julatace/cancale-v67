# 17 déc. 2026 — Boutons propres (aucun contour au toucher)

Julien, sur son iPhone, sombre : « surtout les boutons moches de merde qui ont des contours moches quand on clique dessus ».

## Ce qui dessinait ces contours

Mesuré sur origin/main (banc `scripts/bancs/boutons-sans-anneau.cjs`, base inventée, 390 tactile et 1512, sombre) :

1. **Des anneaux de focus après un doigt.** Une feuille qui se ferme rend le focus au bouton qui l'a ouverte
   (`src/natif/modaleAccessible.js`, `Feuille`) ; Safari le dit alors `:focus-visible` et chaque règle d'anneau se dessine :
   le gros anneau blanc de « Filtrer » sur Annonces (2 px d'encre + liseré de 5 px, `src/design/accessibilite.css`), les
   pilules « Vinted · 36 », « Comptes : Tous », les segments « Jour · Semaine · Mois », « Toutes · Offres · Non lues »…
   Chromium ne le reproduit pas (il ne dit pas `:focus-visible` après un toucher) : le banc FORCE donc `:focus` +
   `:focus-visible` sur l'élément actif (DevTools `CSS.forcePseudoState`), ce que Safari dessine.
2. **Un trait blanc de 2 px pour dire « choisi »** : les cases « En cours · Terminées · Annulées · Retours » de Ventes et
   Achats au téléphone (`src/natif/v3.css`, audit #18 du 14 déc.). Et la bascule « En liste / En grille » d'Annonces à
   l'ordinateur avait le même fond choisie ou non.

## Ce qui a changé

- `src/natif/saisie.js` (importé en tête de `src/main.jsx`) pose `html[data-vrm-clavier]` après une touche de navigation
  (Tab, flèches, Entrée, Espace, Échap…) ou quand un champ de texte prend le focus / reçoit une frappe ; le retire au premier
  doigt / clic ailleurs. Il ne change qu'à la bascule (aucun recalcul à chaque toucher).
- `scripts/_anneaux-clavier.cjs` (greffon PostCSS, `vite.config.js`) attache `:where([data-vrm-clavier] *)` derrière chaque
  `:focus` / `:focus-visible` des ~245 feuilles (~960 règles), et derrière `:focus-within` quand la règle ne fait que dessiner.
  Spécificité inchangée (`:where`), +1 Ko compressé sur toutes les feuilles. `VRM_ANNEAUX_PARTOUT=1` le coupe (mesure).
- `src/design/accessibilite.css` : l'anneau clavier devient un filet de 2 px à l'encre du thème, à 2 px du bord, qui épouse
  l'arrondi (plus de liseré de 5 px).
- `src/natif/boutons-parfaits.css` : B20 (filet de sécurité : sans le drapeau, aucun `outline` sur un élément focalisé ;
  plus de surbrillance WebKit), B21 (appui iOS : 0,97 pendant 100 ms, sans contour), B22 (le choisi est plein, jamais cerné).
- `src/natif/v3.css` : les cases de Ventes / Achats choisies prennent un fond gris RELEVÉ (encre à 22 % sur la surface), pas le
  blanc : un blanc aurait fait un second « plein » à côté d'« Imprimer » (boutons-net-plat B7).
- Suite (#2209, 1f68add247) : `saisie.js` retient la NAVIGATION au clavier (Tab partout ; flèches, Entrée, Échap hors d'un
  champ) ; écrire dans un champ lui garde son repère, mais le focus rendu ensuite à un bouton (Calculette, scanner) n'allume
  l'anneau que si l'on navigue au clavier. Favoris : les puces de compte et « + Pseudo » sans trait (`pilote.css`).

## Preuve

- `node scripts/bancs/boutons-sans-anneau.cjs` : 100 verts sur la branche (10 écrans × 390/1512 : A0 touché, A1 aucun anneau,
  A2 choisi par le fond, A3 anneau au clavier, A4 pas de surbrillance, A5 chaque pilule / onglet / segment touché puis
  relu dans l'état focus de Safari : ni bordure visible, ni outline, ni anneau d'ombre — Julien : « change moi ces boutons de merde »). Sur origin/main : A1 rouge sur Aujourd'hui, Annonces,
  Ventes, Achats, Argent, Messages ; A2 rouge sur Ventes et Achats. Mutations : `BANC_MUTATION=anneau` ⇒ A1 rouge ;
  `BANC_MUTATION=clavier` ⇒ A3 rouge.


# Noir vivant (17 déc., PR 2 — branche `claude/noir-vivant-17dec`, sur la PR 1)

Julien : « garder le noir, plus vivant » ; « le mieux réussi est Ma journée ». Tout passe par les JETONS (src/natif/v3.css,
sombre du téléphone), pas écran par écran :

- `--n-v3-encre` (et icône) #F5F5F7 → **#FFFFFF** ; `--n-v3-gris` #8E8E95 → **#9A9AA1** (6,4:1 sur la carte #17171A) ;
  `--n-v3-faible` #5C5C63 → **#8A8A91** (5,2:1 ; il tenait 2,7:1) ; chevrons `--n-v3-gt` → #6E6E76 (3,6:1) ; libellés des
  onglets #9A9AA1. La page #0B0B0D et la carte #17171A ne changent pas (décision de palette du 10 déc.).
- Au téléphone, `--n-encre / --n-texte / --n-encre-2 / --n-encre-3` reçoivent les valeurs v4 (plus le gris verdâtre #A8B1AC de
  jetons.css : Mes comptes, Connexions).
- Le bloc « V13 » (8 déc.) posait des cartes #232327 sur Messages, Réglages, Mes comptes : elles prennent la carte de Ma journée
  (#17171A, surface 2 #202024, filet #26262B).
- Logos des sites dans les LISTES (Annonces, Ventes, rangées) : une petite tuile claire (`--n-v3-logo-fond` #ECECEF, logo #0B0B0D
  la nuit), peinte par une ombre pleine (aucune place prise).
- Noms des comptes (Mes comptes) en 600. Le « — » d'un grand chiffre pas su RESTE gris et fin (décision de Julien du 11 déc. :
  « jamais une grande barre blanche ») — essayé en blanc gras puis retiré.
- Ma journée : seul changement voulu, « Dernières ventes » sans photo = la silhouette de chaussure (`SilhouetteV4`), le logo du
  site sur sa tuile claire en haut à gauche, le N° en petit en bas (plus de grosse lettre « E », « L » — refusée par Julien).
  Banc `imprimer-compte-exact` C7 suit : photo chargée, sinon la silhouette.
- À l'ordinateur, la nuit, le champ de recherche (Annonces, Ventes, Achats…) n'a plus de trait clair : un aplat rond comme les
  pilules, repère au clavier seulement (`boutons-parfaits.css` B23).

## Plus vivant (3ᵉ temps, branche `claude/plus-vivant-17dec`, sur « Noir vivant »)

Quatre gestes, tous par jetons ou composants partagés (src/natif/v3.css, bloc « plus-vivant », en fin de fichier) :

1. **Photos des listes : un seul jeton, `--n-v3-photo-liste` = 56 px** (seul propriétaire ; l'agent de Ventes lit le même jeton),
   posé sur l'image elle-même (Ventes, Achats : `.n-v3-vignette` ; Annonces : `.n-ar-photo`, 50 → 56). **64 a été essayé et
   refusé par le coordinateur** : à 64, Ventes coupait la date (« demain · En atte… ») et repliait plus de titres, Annonces
   tombait de 7 à 6 rangées. Annonces garde sa rangée de 76 (10 px dessus et dessous) et laisse 12 px d'air avant le titre ; le
   pas `LIGNE_ANNONCE` de `src/natif/ecrans/Annonces.jsx` (la liste fenêtrée place ses rangées à ce pas) et la hauteur CSS
   doivent rester égaux.
2. **Un seul style de grand chiffre** (`.n-v4-gros` : Ma journée, Argent) : blanc, 800, serré (`--n-v3-heros-graisse`,
   `--n-v3-heros-serre`).
3. **Une seule surface**, la carte #17171A de Ma journée, sans filet clair (replis d'Argent, état de lecture, rangées).
4. **Le vert ne dit qu'un gain** : il se lit sur `data-signe="+"` (posé à côté des 5 `n-v4-bon` de v4.jsx, Ventes.jsx,
   ArgentV4.jsx ; règles de v4.css et v4-argent.css), nulle part ailleurs.

Banc `scripts/bancs/plus-vivant.cjs` (base de démonstration : semaine +32 %, bénéfice d'Argent réel 578 €) : V1 photos au
jeton (≥ 56) et ≥ 8 px d'air avant le titre ; V1c Ventes et Achats — la date et l'état jamais coupés ; V1d Annonces — 7 rangées
au premier écran de 390, chacune dans sa place (hauteur CSS = pas JS) ; V2 grand chiffre lu blanc 800 serré, le même sur Ma
journée et Argent ; V3 aucun filet clair ; V4 tout vert est un `data-signe="+"` et le gain de la semaine est vert. Rouge sur
« Noir vivant » ; mutations `photo` (64 ⇒ V1c), `petite` (48 ⇒ V1), `air`, `dense` (rangée 88 ⇒ V1d), `heros`, `filet`,
`vert` ⇒ chacune son contrôle rouge.

Captures : avec la barre du bas de Julien (Aujourd'hui · Annonces · Ventes · Vinted · Plus, `vrm_onglets_barre`), jamais la
barre générique.
