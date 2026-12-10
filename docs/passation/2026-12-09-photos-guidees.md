# Photos guidées — 9 décembre 2026

## La demande

Julien : à la prise de photo d'un article, l'appareil photo de VRM (caméra arrière, `getUserMedia`) affiche un **cadre fantôme**
pour chaque vue attendue, **une vue à la fois**, avec le nom de la vue et « il manque : … ». Sneakers : face, côté, arrière,
semelle, étiquette, défauts ; une autre catégorie : sa liste, en mots génériques. Sans IA (§2.9) : on ne juge pas le contenu de
la photo, seulement quelles vues ont été prises. Les photos vont dans le même flux que le studio, dans l'ordre des vues
(couverture en 1re). Caméra refusée / absente ⇒ le dire, proposer la galerie. Rien ne part sur un site sans son geste.

## Ce qui est livré

- **`src/photosGuidees.js`** (module pur, aucun import) : les listes de vues (`VUES_PAR_CATEGORIE` : sneakers, vêtements, luxe,
  sacs, montres, lunettes, livres, jeux, musique, cartes ; `VUES_GENERIQUES` : devant, dos, côté, détail, étiquette, défauts),
  la catégorie (`categorieGuidee` : UNE catégorie cochée qui a sa liste ⇒ elle ; plusieurs ⇒ générique ; rien ⇒ sneakers si
  « Je vends » = sneakers, sinon générique — jamais devinée d'une photo ni d'un titre), la suite (`vueSuivante`, `etatGuide`),
  « il manque » (`vuesManquantes` : les vues OBLIGATOIRES pas prises ; les défauts sont facultatifs), la prise (`poserPrise` :
  reprendre une vue déjà prise envoie l'ancienne photo « En plus », jamais jetée), l'ordre rendu (`ordonnerPrises` : par vue,
  dans une vue par ordre de prise, « En plus » à la fin), `choixApresPrise` (les défauts choisis restent la vue en cours).
- **`src/enAttente/Rafale.jsx` `Appareil`** : nouvelle prop `guide` (la liste de vues). Sans elle, l'appareil est EXACTEMENT
  celui de la rafale (banc `rafale-plus` inchangé). Avec elle : le cadre fantôme SVG de la vue (`CadreFantome`, trait fin
  pointillé, `pointer-events: none`, aucune lecture de l'image — la photo prise reste l'image entière de la caméra), le nom
  de la vue et son rang en haut (« Côté · 2/6 »), « Il manque : … » en une ligne, une case par vue dans la bande (toucher =
  choisir la vue, la miniature une fois prise), le déclencheur seul bouton plein, « Terminer » discret. La vue d'une prise
  est posée AU TOUCHER (ref synchrone) : deux touchers rapides visent deux vues. `Terminer` rend les Blob dans l'ordre des
  vues ; la rafale continue de marcher (après la dernière vue, les photos vont « En plus », dans l'ordre de prise).
- **`src/enAttente/EnAttente.jsx` `Creer`** (le « + » → Photos, « Préparer mes photos ») : l'appareil reçoit les vues du
  vendeur (`vrm_je_vends` lu dans le stockage de l'appareil + `vendCourant()`), relues à chaque ouverture. Les photos
  repartent par le même `ajouter` qu'avant (analyse, marque, `creerArticleEnAttente`) : rien ne part sur un site.
- Caméra refusée / absente : le repli de la rafale (dit + « Choisir dans mes photos ») est gardé ; aucun cadre ni « il
  manque » sur le repli. Sans `getUserMedia`, la feuille garde « Prendre » (appareil du téléphone) et « Choisir ».
- Textes : `pg.*` dans `src/i18n/langues/{fr,en,es,it,de}/enAttente.js` ; « Quoi de neuf » : `photos-guidees`.
- CSS : `src/enAttente/en-attente.css` étendu (`.pg-*`), blanc / noir translucides seulement (ni orange ni violet).

Pas touché : `src/StudioPhoto.jsx` (Annonces → Outils → Studio photo, une paire déjà numérotée, sa propre caméra au cadre
3:4) ni `PhotosArticle.jsx` (ajout de photos à un article existant : l'appareil y reste libre). Brancher le guide dessus
plus tard = passer `guide={…}` à `Appareil` (ou porter le cadre au studio).

## Preuves

- `node scripts/audit-photos-guidees.cjs` (34 verts) EXÉCUTE le vrai module : catégories, suite, « il manque », ordre,
  reprise, défauts ; lit l'appareil et l'écran (ordre par `ordonnerPrises`, vue posée au toucher, repli, rien envoyé) ;
  textes dans les 5 langues. `--prouve` : 7 mutations, toutes rouges. Sur le code d'avant : le module n'existe pas ⇒ rouge.
- `node scripts/bancs/photos-guidees.cjs` : la VRAIE feuille du « + » et le VRAI appareil sous la fausse caméra de Chromium
  (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`), 390 tactile clair et 1512 sombre ; l'ordre reçu par
  la grille est mesuré par l'IDENTITÉ des Blob (prises face, semelle, côté, arrière, défauts ×2 ⇒ grille face, côté, arrière,
  semelle, défauts ×2) ; vendeur de vêtements / plusieurs catégories ; refus et absence de caméra. `--prouve` : 4 mutations.
- `scripts/bancs/rafale-plus.cjs` repassé (l'appareil guidé garde les 15 prises de la rafale, dans l'ordre).
