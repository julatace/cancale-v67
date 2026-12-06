# 30 nov. 2026 — La barre latérale de l'ordinateur et les boutons (`claude/coque-ordi-boutons`)

## La demande (Julien, mot pour mot)
« L'onglet à gauche sur ordi est vraiment dégueulasse avec le nom tout en haut et le nom tout en bas. Je pense que tu peux
faire beaucoup mieux… Je veux que tu améliores les boutons… Les couleurs, c'est franchement pas mal. Après, côté design,
oui, tu peux clairement faire mieux… on n'y est pas du tout au prime de VRM… N'hésite pas à innover. »

Sa capture (Safari, fenêtre ≈ 1000 × 650) : en tête le logo + « DAVID FOURNIER (SHOPCANCALE) » en capitales sur deux lignes
+ un ☰ ; en pied la même chose tronquée + « 11 comptes Vinted · Pro » ; trois petites icônes muettes au-dessus ;
« Aide › Extension » coupé par le bas.

## Ce qui a changé (présentation seule : mêmes destinations, mêmes gestes, mêmes couleurs)
**Barre latérale** (`LateraleNative` dans `src/App.jsx`, styles `src/natif/natif.css` § BarreLaterale) — trois étages :
1. **La marque seule en tête** : le logo VRM (28, coins 7, ombre fine). `NomEntrepriseCoque` (le nom à côté du logo) et
   `NomEntreprise` sont **retirés** : le nom ne s'écrit plus qu'UNE fois, dans la carte du compte. Le ☰ (qui disait « menu »
   alors qu'il réduit la barre) devient l'icône `volet` (une fenêtre et sa colonne) et ne se montre à la souris qu'au survol
   de la barre ou au clavier (focus) ; barre réduite ⇒ toujours visible.
2. **La navigation** : entrées 36 px (32 en fenêtre basse — le plancher souris du contrat), icône 20 + libellé, gouttière
   12 ; titres de groupe 12/600. **Actif = ENFONCÉ + DIODE** (§7) : le voile `--n-teinte` + une ombre intérieure d'un pixel,
   un trait d'accent 3 × 16 à gauche, l'icône à l'accent. Les nombres sont des pastilles serrées (20 de haut, chiffres
   alignés). Un fondu de 16 px au bas de la liste quand elle défile.
3. **UNE carte en pied** (`data-n-carte-compte`, fond `--n-fond`, trait `--n-trait`) : le compte (photo 32, nom, « 3 comptes
   Vinted · Pro », roue ⇒ Paramètres), puis sous un trait fin les **outils NOMMÉS** — chaque icône a son mot (Montants,
   Présenter, Scanner ; Stream garde le sien), cases de même largeur, 44 de haut. « Présenter » est un interrupteur
   (`aria-pressed`) : son nom est désormais le mot visible (`lat.outil.presenter`), la phrase longue en bulle.
4. **Fenêtre basse** : ≤ 820 px de haut tout se serre d'un cran ; ≤ 720 px la carte tient sur UNE rangée (photo du compte —
   nom lu par le lecteur d'écran — puis les outils nommés). Mesuré à 1000 × 650 : les 15 entrées entières, sans défiler
   (liste 546 px pour 546 de contenu ; avant : 562 pour 538, « Aide » coupé).

**Boutons** (passe sur Aujourd'hui, Ventes, Annonces, Messages, Colis, Argent) :
- Aujourd'hui › « Relancer au bon moment » : chaque ligne portait un gros bloc gris « Écrire aux favoris dans l'extension »
  avec la raison « Pas d'extension ici… » répétée trois fois. Désormais un `.sb-touche` court « Écrire » (nom accessible
  « Écrire · N°130 »), la raison dite **une fois** sous la liste (`BoutonExtension` prend `sansRaison`).
- Annonces, Messages (et les autres écrans qui ont LEUR recherche, `ECRANS_AVEC_RECHERCHE`) : la loupe flottante en haut à
  droite doublait le champ de l'écran — retirée là (`RondsBarreHaut sansLoupe`) ; ⌘K / « / » ouvrent toujours la recherche.
- Ventes, Colis (= Ventes), Argent : déjà aux quatre formes (un plein « Imprimer N bordereaux », `.sb-touche`, `.sb-lien`,
  ronds) — rien à corriger sans inventer.

## Preuves
- Captures (regardées) : `docs/design/avant-apres/coque-ordi-*.png` — 1512, 1280, 1000 × 650 et 390 (téléphone
  inchangé), clair et sombre, base inventée avec le nom « Camille Exemple » visible (le cas de Julien).
- Banc neuf `scripts/bancs/coque-ordi.cjs` (O1 nom une fois · O2 enfoncé + diode qui suit l'écran · O3 outils nommés ·
  O4 entrées entières sans défiler, 1000 × 650 compris · O5 ↓, tabulation nommée et cerclée dans l'ordre
  nav → compte → outils · O6 aucun débordement, aucune erreur) : **rouge sur origin/main 8517f41** (O1, O2, O3, O5 ;
  O4 à 1000 × 650), vert après ; mutations `nom`, `diode`, `mot`, `hauteur` rouges.
- Écrans montés (§4.11) : la coque ne change pas d'écran ; `grep -c "tab==="` identique avant / après.
- Relancés après la fusion d'origin/main (le « + » Préparer mes photos reste dans la tête, 36 px en fenêtre basse) :
  `npm run build` ✅ · `audit-boutons`, `audit-icones`, `audit-style-vintex`, `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-vocabulaire-article` ✅ · `accessibilite` 1512 et 390 ✅ · `accessibilite-clavier` ✅ · `largeur-ordi`,
  `rendus-coque`, `iphone-reprise` ✅ · `budget-vitesse` 112/112 ✅ · `coque-ordi` 54/54 ✅ (34 rouges sur 8517f41) ·
  `node --test scripts/tests/*.test.mjs` 596 ✅ · `scripts/tests/*.py` ✅.
- Rouges qui ne viennent PAS de ce lot (mêmes rouges sur origin/main 8517f41, servi par `BANC_DIST`) : `onglets-menu`
  36 rouges (O2/O9 : la tête du téléphone porte le scanner depuis le 24 nov., le banc attend encore l'ancienne tête) ;
  `natif-coque` K8b au téléphone (pire tâche de style 69–85 ms > 50, ~1 920 éléments, machine partagée chargée).

## Idées pour la suite (à décider par Julien)
1. **« Chercher ⌘K » en tête de la barre** : un champ-bouton sous le logo, la recherche globale visible sur TOUS les écrans
   (aujourd'hui elle n'a pas de bouton sur Aujourd'hui ni Ventes à l'ordinateur) ; la loupe flottante disparaîtrait partout.
2. **La cloche dans la barre** : « Notifications » porterait le nombre de non-lues (la même source que la cloche) et l'île
   flottante loupe + cloche en haut à droite disparaîtrait de l'ordinateur — un étage de moins sur chaque écran.
3. **L'état de l'extension dans la carte du compte** : une diode sur la photo (verte = peut agir, grise = lecture seule) à la
   place de l'entrée « État des actions » dans Aide.
4. **Barre réduite automatique sous 1100 px** (le rail d'icônes à 72 px existe déjà) pour rendre la place aux tableaux.
5. **Raccourcis visibles** : au survol d'une entrée, sa touche (« g v » pour Ventes…) en gris à droite — les raccourcis
   existent déjà (`src/raccourcisClavier.js`) mais ne se voient nulle part.
