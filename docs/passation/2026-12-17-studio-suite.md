# 17 déc. 2026 — Studio : la suite après le filigrane, « En préparation » (branche `claude/studio-suite-17dec`)

Julien (capture de son iPhone, sombre : « Filigrane · N° 389 · 8 sur 8 », la photo, la bande, puis rien) :
« j'ai mis le filigrane sur mes photos, et après je suis bloqué ici, on ne me propose plus rien, je ne peux même pas
retrouver mes annonces en cours de création, donc les photos auxquelles j'attribue un numéro… il y a juste l'onglet photos
et pas préparer mes annonces ou dossier avec mes annonces. Pas très bien accompagné, ça doit être mieux fait. »

## 1. Le parcours tel qu'il était (code lu)

« + » → Photos ⇒ l'atelier (`src/atelier/Atelier.jsx`) ouvre le viseur (`Studio.jsx`) → « Terminer » ⇒ l'écran Studio
(bande des photos) → « Enregistrer N photos » ⇒ la feuille (VRM numérote / Je numérote) → « Enregistrer » ⇒ l'écran
**marquage** (titre « Filigrane », « n sur N », la `Gravure`) → l'écran **marquees** (« Dossier N° … », la frise,
« Galerie » et « Terminé » qui fermait tout).

**Le blocage** : la gravure ne passait à l'écran suivant qu'au RETOUR de `creerArticleEnAttente` (App.jsx). Or ce retour
n'arrive qu'après la marque (rapide), PUIS le registre des photos (SHA-256 + empreinte, photo par photo) et le rangement
des photos dans le dossier (`ajouterPhotosDossier` : relecture + écriture de la ligne `studio_photos_{N°}`, des
écritures réseau de plusieurs centaines de Ko). Sur un iPhone, des secondes ; si le réseau cale, sans fin. Pendant ce
temps l'écran « 8 sur 8 » restait muet, sans bouton : exactement sa capture. Et une fois arrivé, « Terminé » fermait
l'atelier sans rien proposer.

Ce qui existait déjà, mais qu'il ne trouvait pas : « Publier » (le « + » : choisir un dossier, puis la fiche),
« Mes articles » (le « + »), « Mes N° en attente » (le « + » et une rangée en tête d'Annonces, une feuille).
Décision du 11 déc. (« aucune poussée vers la fiche produit ») : la suite reste un CHOIX (« Plus tard » à côté).

## 2. Ce qui change

- `creerArticleEnAttente` (App.jsx) appelle `surFiche` dès la marque posée et la fiche dite « marquées » : l'atelier
  montre la suite tout de suite ; registre et rangement continuent, leur issue arrive avec le retour (fusionnée sur la
  même fiche, jamais sur une séance passée — `seance`). Rien d'autre ne change dans la création (N° réservé avant, pool
  d'abord, aucune réattribution, §5).
- Écran du dossier enregistré : la galerie en rond, **« Préparer l'annonce »** (le seul plein) ⇒ la fiche de CET article,
  ses photos filigranées en mémoire ; **« Plus tard »** ⇒ l'accueil du studio. « Je range les photos… » dit le
  rangement en cours (et sur l'écran de la gravure si la fiche n'est pas encore rendue).
- Retour de la fiche ouverte ainsi ⇒ l'accueil du studio (plus la fermeture de tout l'atelier).
- **« En préparation · N »** en tête de l'accueil du studio (`src/atelier/EnPreparation.jsx`, règle pure
  `src/atelier/enPreparation.js`) : les fiches « à poster » du dossier En attente (`dossierEnAttente`, mêmes portes par
  identité), sans publication lancée ; photo (celle de la séance, sinon la vignette du dossier), N° de la fiche, nombre
  de photos, ce qui manque (`prEtat`, la règle du robot). Toucher ⇒ la fiche, amenée sur ce qui manque ; « Prête » ou
  seul le prix manque ⇒ « Où vendre ». 5 rangées, puis « Tout voir » ⇒ Mes articles. Aucune invitation à écrire un N°.
- La liste relit la valeur EN ATTENTE de `save` (`chargerPublie`, ajouté au `M` de l'atelier) : l'article créé à
  l'instant est là, sans attendre les 500 ms de l'écriture.
- Textes : `stu.range`, `stu.preparer`, `stu.plusTard`, `stu.prep.titre`, `stu.prep.tout` en 5 langues ; « Quoi de
  neuf » `studio-suite`.

## 3. Preuve

`scripts/bancs/studio-suite.cjs` : le vrai atelier, le VRAI `creerArticleEnAttente` tiré d'App.jsx (marque à clé,
registre), un magasin qui écrit comme `save`, le rangement RETENU (`window.__tenirRangement`), 390 px sombre « comme
Julien » (`_comme-julien.cjs`, baskets dessinées). A : suite visible pendant le rangement, un seul plein ; P : la fiche
avec ses photos, pas quittée quand le rangement finit ; R : retour ⇒ « En préparation » avec la rangée ; T : la rangée
reprend la fiche sur ce qui manque ; L : « Plus tard » ⇒ les deux articles listés. `--prouve` : 5 mutations, chacune
rougit. Lancé depuis l'arbre de `origin/main` : rouge (l'écran reste « Filigrane · 8 sur 8 », muet).
`scripts/bancs/atelier-studio.cjs` : la mutation « reduit-ignore » suit la nouvelle signature de `Gravure`.

À noter : `atelier-filigrane-reel.cjs` tire `creerArticleEnAttente` sans `descriptionTypePour` /
`prPoserDescriptionType` (ajoutés le 15 déc.) ; `studio-suite.cjs` les fournit.
