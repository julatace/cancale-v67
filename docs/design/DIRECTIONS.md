# Trois directions visuelles à choisir (30 nov. 2026)

Julien : « il y a bcp de design trop simple et moche je veux que ça soit amélioré », « tu dois faire une appli bcp mieux ».
Étape 1 : trois directions NETTEMENT différentes, montrées sur l'app rendue (Aujourd'hui, Ventes, fiche d'une paire),
en sombre (son défaut), à 390 et 1512. Rien n'est en ligne : sans choix, l'app reste identique.

## Comment c'est fait
- `src/natif/directionChoix.js` pose `data-vrm-direction="A|B|C"` sur la racine si `localStorage.vrm_direction` le dit,
  et charge ALORS SEULEMENT la feuille `src/natif/directions/<X>.css`. Aucun attribut, aucune feuille sans choix.
- Chaque feuille redéfinit les jetons `--n-*` (sombre) puis habille les composants natifs (héros, groupes, rangées,
  vignettes, plaque du N°, contrôles, onglets, fiche). Aucune logique, aucun écran réécrit : la direction choisie se
  généralise en promouvant ses jetons dans `src/natif/jetons.css` et ses règles dans les feuilles natives.
- ⚠️ `src/coque-native.css` remet les boutons et les choix segmentés à leur couche (`:is(#vrm-contenu, html) … revert-layer`,
  spécificité d'un id) : une règle de direction sur `.n-bouton` / `.n-segmente` porte donc `:is(#vrm-contenu, html)`.
- Banc : `node scripts/bancs/directions-choix.cjs` (`DIRECTIONS=actuel,A,B,C LARGEURS=390,1512 PHOTOS_BANC=<photos libres> SHOTS=<dossier>`) :
  direction appliquée (et AUCUNE sans choix), ni orange ni ambre ni violet, rien ne déborde, aucune erreur.
  Planches : `SHOTS=<dossier> node scripts/bancs/_planche-directions.cjs`.

## Les trois directions
- **A · Velours** (Apple × Oura × Revolut) — graphite profond éclairé d'une lueur froide en haut, surfaces de verre fumé à
  reflet et ombre longue, chiffres d'affiche immenses ; accent menthe rare (courbe, onglet actif), le plein est une perle claire.
- **B · Vitrine** (Nike × Spotify × PlayStation) — noir de boutique, typographie très grasse et serrée, la photo de la paire
  plein cadre fondue dans le noir avec le titre posé dessus ; l'accent est le blanc (capsule pleine), le N° est un ticket blanc.
- **C · Coffre** (Mercury × Linear × Stripe) — ardoise bleu nuit, cartes à filet lumineux, héros en tableau de bord (grille
  fine, lueur bleue), chiffres fins et tabulaires, N° gravé à chasse fixe ; accent bleu glacier rare.

Règles tenues par les trois : un seul accent rare, ni orange ni violet, rouge = doublon de N° seulement, quatre formes de
bouton, cibles 44 px, textes inchangés.
