# 13 déc. 2026 — Les pop-up en île reviennent, aux couleurs du thème (ile-retour-13dec)

## Ce que Julien a dit
- « Les pop-up ne sont plus pareils qu'avant. Avant, c'était avec les bords arrondis. J'aimais vraiment beaucoup, ils
  n'étaient pas très épais, avec des bords arrondis, une petite animation pas mal. Je crois que ça s'appelait île. »
- Captures vues : « Oui, voilà, c'est des pop-up comme ça. Parfait. Fais ça absolument pour toutes les notifications que
  l'on a dans VRM. […] Et fais-le dans la couleur de VRM en fonction du thème que la personne a choisi. »

## Ce qui est fait
- `src/natif/ile.css` : la tête de l'île d'avant le 12 déc. (commit baaf6d87de) revient — capsule 100 × 30 qui s'ouvre
  sur un ressort à la taille MESURÉE de son contenu, rayon = demi-hauteur (≤ 80 px), contenu en fondu. Remplace la carte
  « notification d'iPhone » du 12 déc. (translucide, pleine largeur, en-tête « VRM maintenant »).
- **Couleurs du thème** : `--ile-fond = --n-carte`, `--ile-encre = --n-encre`, `--ile-rond = --n-carte-2`,
  `--ile-vert = --n-vert` ; les gris de texte sont l'encre en transparence (`color-mix`). Clair ⇒ île claire à ombre
  douce ; sombre ⇒ île sombre. La « feuille en île » (`n-feuille-ile`) suit aussi le thème.
- Gardé du 12 déc. : la place sous un retour d'action (`--n-retour-h`), le centre du contenu à l'ordinateur, la petite île
  d'information qui ne prend aucun toucher, une ligne par article d'un groupe, `aria-live` coupé sous une feuille.
- `src/natif/Ile.jsx` : `HAUT_BOUTONS` + `libre()`, la mesure de largeur, le rond (`Rond`) au lieu de l'icône d'app ;
  plus de pile iOS ni d'en-tête.
- **Toutes les notifications** : vérifié — `toast()` (App), `<Toast>` (src/natif/Toast.jsx), l'accompagnement
  (`AccHote`), les captes de l'extension, les conseils du robot passent TOUS par la même file `src/natif/ile.js`.
  L'île DE L'EXTENSION (vrm-ui.js, sur les pages Vinted) n'a pas été touchée.

## Preuves
- `scripts/bancs/ile-dynamique.cjs` : I1/I2/I6 jugent la capsule opaque aux couleurs DU THÈME (lues sur la page :
  `--n-carte`, `--n-encre`, `--n-vert`), centrée, 232–380 px, ≤ 80 px de haut ; toast = rond « icone ».
- `scripts/bancs/notifs-iphone.cjs` : N1 (rond, pas d'en-tête), N2 (opaque, thème, rayon capsule, centré), N10 (opaque).
- Code d'avant et mutation : voir le récit de la PR.
