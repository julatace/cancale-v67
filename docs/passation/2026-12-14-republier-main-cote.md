# 14 déc. 2026 — « Republier » : un bouton, puis le choix ; le filigrane qui se pose ; la galerie

Branche `claude/republier-main-cote`. Geste de Julien : aucun.

## La demande (mot pour mot)

1. « Le bouton republier à la main doit être présent à côté des republiés. Donc on a soit republié avec l'extension
   automatique ou republié à la main. » (Plus tôt : « où est l'atelier republié je ne le vois pas ».)
   Précisé ensuite : « En gros, tu as republié et après, je veux que quand tu appuies sur publier, tu choisisses avec
   l'extension ou à la main. Et après, bien sûr, ça te dit si l'extension est connectée, etc. »
2. « Et après je veux à chaque fois l'animation où le filigrane s'applique sur les nouvelles photos. »
3. « Après, une fois que les photos sont prêtes, ça va directement dans la galerie de l'utilisateur. »

## Ce qui est fait

### 1. UN bouton « Republier », puis LE CHOIX — `src/agir/ChoixRepublier.jsx`
Une feuille (portail, retour du téléphone, plan des confirmations 20000) : « Comment veux-tu republier ? » et deux rangées.
- **Avec l'extension** (l'automatique : `lancerActionSel('recreer')` ⇒ `republierAgir`, la file depuis VRM, sinon le
  panneau) : tenue par la règle de la sélection (`actionsPossibles` recreer : un compte, en ligne) ET par la porte des
  comptes (`useJugerCibles(cibles, 'republier')`). Non ⇒ éteinte, la ligne courte (cadenas, `PasConnectee`) ET le geste à
  faire (`texteRaison`). Un toucher dessus ne lance rien.
- **À la main** (`lancerActionSel('main')` ⇒ la feuille guidée `RepublierALaMain`) : sa règle `actionsPossibles` main.

Ouverte depuis TOUS les « Republier » :
| où | avant | maintenant |
|---|---|---|
| Annonces (feuille des gestes d'un article, glisser, sélection « Republier », barre de l'ordinateur) | `recreer` (éteint sans extension) + « Republier à la main » à part | `recreer` = « Republier », jamais éteint d'avance ⇒ `demanderActionAnnonces('republier')` ⇒ le choix ; l'action `main` retirée de la liste |
| Annonces → À republier en priorité (« Republier N », « Republier » d'une ligne, « plus vues ») | l'automatique direct, éteint sans extension | le choix |
| Plan des articles qui dorment | l'automatique direct | le choix |
| Fiche d'un article (« Republier ») | « à la main » direct (`republier-num`) | le choix (`choix: true` porté par `DEMANDE_REPUB_MAIN`) ; la commande ⌘K « Republier N°x à la main » reste directe (elle dit « à la main ») |
| Ancien écran Vinted → vue « Republier » | « VRM » + « À la main », visibles seulement après avoir coché | UN « Republier · N », visible avant de cocher (éteint, « Coche des annonces à republier. ») |
| Ancien écran → feuille « Actions » | tuile « Republier dans l'extension » + bouton « Republier à la main » | UNE rangée « Republier » ⇒ le choix |
| Studio (la paire au premier plan), articles qui dorment (feuille Agir) | l'automatique direct, éteint sans extension | le choix |

`BoutonRepublierAgir` (src/agir/Agir.jsx) n'est rendu nulle part (`grep -c '<BoutonRepublierAgir'` = 0) : laissé tel quel.

### 2. La pose du filigrane, à chaque fois — `PreparationPhotos` (src/ecrans/Republier.jsx) + `src/republier-feuille.css`
Quand une préparation finit (toutes vérifiées : la marque RELUE sur le JPEG), `data-rgm-revele` se pose sur la grille :
sur chaque VRAIE photo produite (l'aperçu `blob:` du JPEG filigrané), un trait de lumière descend et découvre la photo
(clip-path du haut vers le bas), puis le sceau « Filigrane » se pose. Photo par photo (`animPose(n)` : un pas ≤ 140 ms,
≤ 0,7 s de décalage en tout, + 560 ms ⇒ ~1–1,3 s). Une nouvelle préparation (réglage changé, « Refaire ») la rejoue.
Mouvement réduit : ni trait ni découverte, le sceau en fondu. Le lecteur d'écran entend « Filigrane posé sur N photos. ».

### 3. Droit dans la galerie — `usePhotosReglees({ autoEnvoi })`
Seulement « Republier à la main » avec la marque posée. Une fois la pose jouée, une fois par feuille :
- ordinateur (pas de partage de fichiers) : le téléchargement part seul (un zip au-delà de 4 photos), « N photos téléchargées. » ;
- téléphone : la feuille de partage (« Enregistrer N images » ⇒ Photos) si le navigateur l'autorise encore sans nouveau
  toucher (`navigator.userActivation.isActive`) ; sinon « Ton téléphone demande un toucher : « Enregistrer ». » et LE
  bouton plein reste le geste. Partage fermé : « Partage fermé : rien n'est enregistré. » ; refus : la phrase existante.
  ⚠️ Safari exige un toucher récent pour `navigator.share` : la préparation prend souvent plus que ce délai, la phrase
  « un toucher » sera donc l'issue la plus fréquente sur iPhone (rien d'autre n'est possible sans geste).

## Preuves
- `node scripts/audit-republier-choix.cjs` (29 contrôles) — rouge sur `origin/main` (29/29), `--mutation` : 8/8 rougissent.
- `audit-agir-boutons` (inventaire : la porte de « Republier » est maintenant celle de la voie « Avec l'extension » du
  choix) et `audit-agir-si-connecte` suivent la règle.
- Banc `scripts/bancs/republier-choix.cjs` (390 tactile, 1512, clair et sombre) : le choix, la voie éteinte qui ne lance
  rien, la pose sur les 6 photos produites, le zip seul à l'ordinateur, le partage (ou « un toucher ») au téléphone.
- Banc `republier-main-parcours.cjs` : entre désormais par « Republier » ⇒ « À la main ».
