# 3 déc. 2026 — Le « + » centré, le parcours d'un article en attente, l'aperçu (lot `photos-parcours`)

Branche `claude/photos-parcours`, construite sur `origin/main`. Deux chantiers d'une autre session sont OUVERTS sur le même
sujet et ne sont PAS recopiés ici : #1662 `claude/attente-photos` (les photos dans la fiche : bande, ordre, couverture,
préparation montrée) et #1660 `claude/relier-attente` (« Relier à un achat » ouvre le grand écran Relier, filtre « Pas encore en
ligne »).

## La demande (Julien, 3 déc., extraits mot pour mot)
« Je veux que tu continues à améliorer, préparer mes photos parce qu'on peut toujours pas relier à un achat […] Au publier, bah ça
peut être encore mieux. […] On peut avoir un meilleur rendu, un meilleur accompagnement, un meilleur suivi et un meilleur tout en
fait. Le plus en bas là sur le téléphone, on dirait il a été rajouté un peu à la va-vite. Il est même pas centré. »

## 1. Le « + » de la barre du bas — mesuré, puis corrigé
- **Mesuré sur main** (banc `barre-plus-centre`, app réelle `dist/`) : cinq colonnes ÉGALES autour du « + » (2 onglets à gauche,
  3 à droite) ⇒ le disque à **−27 px (320), −28 px (390), −37 px (430)** du milieu de l'écran. 32 rouges sur main.
- **Corrigé** (`src/natif/BarreOnglets.jsx`) : les deux moitiés de la barre ont la même largeur (colonnes pondérées : 3fr à gauche,
  2fr à droite, le « + » 56 px au centre) ⇒ centre exact à 320, 375, 390, 430, clair et sombre, avec zone sûre d'encoche (34 px).
  Conséquence voulue : « Aujourd'hui » et « Annonces » ont plus de place (84 px à 390), Ventes · Achats · Argent 56 px (45 à 320,
  toujours ≥ 44).
- **Une pièce de la barre** (`src/natif/natif.css`) : un socle creusé de 48 px (matière de la barre, ombre intérieure) reçoit le
  disque ; plus d'ombre portée qui le faisait flotter. Au toucher : le socle et le disque s'enfoncent (140 ms), le « + » fait un
  quart de tour (sauf mouvement réduit).
- (3 déc., consigne « tout minimaliste ») le socle n'est qu'un filet d'un demi-point, plus d'ombre ; la frise est posée sur la
  page sans carte, trait d'un point, rythme de 8, noms d'étape 12/16 ; l'aperçu en 16 px de marge, prix 24, titre 16. Aucun jeton
  partagé ni icône touchés (claude/minimal-partout, claude/icones-minimales).
- Bancs portés sur la règle : `barre-achats` A10, `natif-coque` K1 et `preparer-photos` B (ils exigeaient « 5 onglets égaux » : ils exigent
  maintenant le « + » au milieu et des onglets égaux DE CHAQUE CÔTÉ).

## 2. Le parcours d'un article en attente
- **La règle** (`src/enAttente/parcours.js`, pure) : Photos → N° → Infos → Achat → Publier. Achat « fait » seulement par SON lien
  (`buyFromId`, règle `etatAchat`) ou un prix d'achat qu'il a SAISI — jamais par ressemblance (50 fiches identiques : aucune cochée).
  Publier « fait » seulement si l'annonce est RECONNUE par identité ; « J'ai posté » seul = « en cours ». Photos : connues
  (`depot.photos`, `photosOrigine`, couverture lue), ou annonce postée / reconnue (un site n'accepte pas d'annonce sans photo).
- **La frise** en tête de la fiche (`src/enAttente/Parcours.jsx` `Frise`) : cinq étapes de 44 px au moins, fait = rond plein à
  l'encre secondaire, l'étape en cours = anneau de l'accent (la seule couleur, l'accent reste rare). Chaque étape touchée mène à SON
  geste : Achat (pas fait) ouvre « Relier à un achat » — LE MÊME chemin que la rangée du bloc « Avant de publier » (`relierAchat`) ;
  Infos met le doigt dans le prix ; les autres font défiler jusqu'à leur bloc. Rien n'est fait seul.
- **Les pastilles** sur chaque rangée du dossier (`Pastilles`) : cinq points, « Étapes faites : n sur 5 » au lecteur d'écran.
- **L'aperçu de l'annonce** (`Apercu`, bloc « Aperçu de l'annonce ») : photo de couverture 4:5, prix, titre, marque · taille,
  début de la description avec la référence `Réf. VRM-N°` — ce que l'acheteur verra. Puis « Sur les sites » (déjà là) dit l'état
  de chaque site après l'envoi.
- Textes : `src/i18n/langues/*/parcoursAttente.js` (5 langues) ; Quoi de neuf : `photos-parcours`.

## Ce qui dépend des autres chantiers ouverts
- **#1660** : sur main, « Relier à un achat » ouvre la petite feuille `RelierAchatFeuille`, qui n'existe que si l'écran Achats a
  publié ses outils (`useOutilsAchat`) — sinon la rangée se tait : c'est très probablement le « on peut toujours pas relier » de
  Julien. #1660 remplace ce chemin par le grand écran Relier (qui marche toujours). **À la fusion** : `relierAchat` (EnAttente.jsx,
  `Article`) devient `() => ouvrirRelier(f)` ; la mutation `achat-autre-chemin` de `audit-photos-parcours` suit. Le prix du REÇU
  se pose déjà seul (`champsLien` + `vinted_buyprice_by_num`, une saisie jamais écrasée). L'inverse (depuis un achat) existe dans
  Achats → Relier (achat choisi à gauche, type « En attente » à droite).
- **#1662** : la bande de photos (ordre glissable, couverture, préparation montrée) s'insère juste sous l'en-tête de la fiche, au
  même endroit que la frise : conflit de quelques lignes, garder les deux (frise, puis photos, puis aperçu). La couverture relue
  par #1662 (`couv`) peut alors nourrir l'aperçu et l'étape Photos (`nPhotos`).

## Preuves
- `node scripts/bancs/barre-plus-centre.cjs` (dist/) : **88 ✅** ; sur main **56 ✅ 32 ❌** (C1 centrage, C2 moitiés, C5 socle).
- `node scripts/audit-photos-parcours.cjs` : 19 ✅ ; `--prouve` : **7/7 mutations rouges** (achat par titre, posté = publié,
  photos supposées, ordre changé, frise pas rendue, achat par un autre chemin, colonnes égales). Rouge sur main (module absent).
- `scripts/bancs/en-attente.cjs` : 136 ✅ (dont les nouvelles mesures PC : 5 pastilles par rangée, frise 4/5 de N°215 « Publier en
  cours », cinq étapes ≥ 44 px, aperçu prix + référence) ; main : 120 ✅.
- `preparer-photos` 63 ✅ ; `barre-achats` A10 vert (A4/A6 ont rougi une fois sous une machine saturée, disque plein : verts à la
  1re passe, rien à voir avec la barre).
- `audit-traduction`, `audit-icones`, `audit-coherence`, `audit-identite`, `audit-studio`, `audit-quoi-de-neuf`, `audit-boutons`,
  `audit-couleurs-anciens-ecrans` : verts. `npm run build` vert.

## 7 déc. — reprise sur main (tri des vieilles PR)

- **Le « + » de la barre est retiré de ce lot** : depuis le 4 déc. soir (Julien : « mets le + en haut de la page à côté du
  Scan »), la barre du bas est 5 onglets égaux SANS « + » (`src/App.jsx`, `BoutonNouveauHaut`). `BarreOnglets.jsx`,
  `natif.css`, `audit-style-vintex`, les bancs `barre-achats`, `natif-coque`, `preparer-photos` reprennent main ; les bancs
  `barre-plus-centre` et `barre-plus-planche` sont supprimés ; `audit-photos-parcours` perd C2 et sa mutation.
- **Le parcours reste** : la frise, les pastilles du dossier, l'aperçu (photo = la couverture relue de `PhotosArticle`, #1662).
  L'étape Achat et la rangée du bloc « Avant de publier » appellent la MÊME fonction, `ouvrirRelier(f)` (#1660).
- `audit-photos-parcours` 18 verts, `--prouve` 6/6 mutations rouges.
