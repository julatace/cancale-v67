# 23 déc. 2026 — « Photos en vrac » : VRM range les photos par article, l'analyse se voit, il valide

Branche `claude/photos-en-vrac-23dec` (depuis `claude/train-app-6-23dec`) · banc `scripts/bancs/photos-en-vrac.cjs` ·
audit `scripts/audit-photos-en-vrac.cjs` · mesure `scripts/mesure-vrac.cjs` · pour le prochain train app.

## Ce qu'a dit Julien
« Mettre plein de photos en vrac… l'IA les divise par article… 100 photos, des annonces de 10 photos, ça divise le lot en 10,
ça reconnaît quelle photo va avec quel article, et après ça publie tout. » Puis : « il faudrait une analyse de photos, avec une
vraie animation d'analyse pour regarder, pour pouvoir tout diviser parfaitement ».

## Ce qui a changé
« Publier en série » (`src/serie/Serie.jsx`, entrée « + ») devient **« Photos en vrac »** : on ne range plus les photos à la
main (« Même article »), VRM PROPOSE les articles et il valide. Tout le reste de la série est réutilisé tel quel (traitement
des photos, analyse de chaque article par le parcours de « Nouvel article », état tolérant de `src/publier/etatTolerant.js`
quand il est fusionné, N° réservé à la création, file de publication de l'extension dans ses plafonds, rythme au hasard).

1. **Import** (jusqu'à 200 photos, `MAX_PHOTOS_VRAC`) : les photos choisies au « + » partent DROIT dans l'analyse ; aucune
   photo entière n'est décodée avant la publication (miniatures 240 px en `Blob`, chargées à la demande). Rien n'est envoyé.
2. **L'analyse qui se voit** (`src/serie/vrac/Vrac.jsx`) : la pellicule ; chaque photo est **balayée pendant que ses calculs
   tournent** (`src/serie/vrac/lecture.js` annonce chaque étape quand elle FINIT : heure EXIF, miniature, empreinte, marque),
   compteur « 64/100 analysées », le robot dit ce qu'il fait (« Je lis chaque photo… », « Je regroupe par heure de prise de
   vue… », « Je compare les photos entre elles… », « Je coupe aux photos intercalaires… », « Je vérifie N frontières avec
   l'IA… »). Puis les frontières se décident **une à une** et les photos d'un article **glissent dans sa carte au moment où il
   est décidé** (FLIP, Web Animations, 420 ms). Aucune animation d'un résultat déjà connu. Mouvement réduit : fondus seuls.
   **Pause / Reprendre** à tout moment.
3. **Le regroupement PROPOSÉ** (`src/serie/vrac/regrouper.js`, pur), du plus sûr au moins sûr :
   (b) séparateurs : une photo portant une marque VRM lue (l'ancienne marque, qui porte le N° — règle du scanner,
   `lireFiligraneImage`) ouvre un article ; une photo **intercalaire** quasi uniforme (feuille blanche, main sur l'objectif)
   sépare deux articles et est mise de côté ; dès 2 séparateurs, ils font foi ;
   (a) l'ordre et l'heure de prise de vue (EXIF `DateTimeOriginal`, sinon `lastModified`), seuil lu sur CE lot ;
   (c) la ressemblance locale (`src/serie/vrac/empreinte.js` : couleurs de l'article hors fond, dHash), fenêtre de 3 photos ;
   (d) l'IA ne fait que TRANCHER une frontière douteuse, une requête à la fois (`src/serie/vrac/verifierIA.js`).
4. **Validation obligatoire** : une carte par article (« Article 1 · 10 photos »). Déplacer = toucher la photo puis
   l'article (2 touchers) ou glisser ; « Nouvel article dès ici » (couper), « Fusionner avec le précédent » (1 toucher),
   « Photo principale », « Retirer » ; les photos mises de côté se remettent. Un groupe douteux est marqué « À vérifier »
   (raison en une phrase) et **bloque « Valider les N articles »** jusqu'à son toucher (« C'est bon » ou n'importe quel geste
   sur lui). Un article de plus de 20 photos bloque aussi (Vinted : 20 au plus).
5. **Ensuite** : la série (chaque article traité et rempli par le robot), **le prix saisi dans la grille** (`data-se-prix-grille`,
   SA saisie, jamais devinée), « Tout publier » par le chemin existant.
6. **Rien n'est perdu** (`src/serie/vrac/brouillon.js`, IndexedDB de l'appareil) : photos (écrites une fois), lectures,
   groupes, gestes, puis ses saisies dans la grille (prix, titres, envoyés). Rouvrir ⇒ « Reprendre ma série » ; un nouvel import
   pendant une série en cours propose « Reprendre » ou « Commencer avec les N nouvelles ». Tout publié ⇒ brouillon effacé.

Point d'entrée unique, convenu avec l'agent « Créer une annonce » (`claude/nouvel-article-anime-23dec`) :
`ouvrirSerie({ fichiers })` (`src/serie/ouvrir.js`). Sa source « Galerie » l'appelle quand il choisit des photos de plusieurs
articles. Aucun fichier de son parcours n'est modifié ici.

## Les offres
- Tout VRM (19,99) et propriétaire : (a) (b) (c) + (d) par l'IA de Chrome qui lit les images (porte `apiModele` ⇒ offre).
- 9,99 € : (a) (b) (c) seulement (la porte de l'IA refuse ; la série est ouverte dès `extension`, `filigrane`).
- ⚠️ **L'IA en ligne n'est PAS branchée pour (d)** : ses consignes sont fixées par le serveur (`api/_lib/ia-en-ligne.js`,
  empreinte `EMPREINTE_CONSIGNES`) et n'ont pas de « même article ? ». L'ajouter = une nouvelle sorte côté serveur (et la
  config d'empreinte à reposer) : non fait, pour ne pas casser la mise en service de l'IA en ligne.

## Mesure honnête (le taux de bons groupes)
Jeu INVENTÉ (`scripts/_vrac-jeu.cjs`) : 20 lots de 10 articles (~100 photos), chaussures dessinées sous 5 angles sur le même
sol, lumière et cadrage qui varient, 3 blanches et 2 noires semblables, 2 à 12 s entre deux photos d'un article, 25 à 150 s pour
changer d'article. « Bon groupe » = un vrai article retrouvé EXACTEMENT (ni photo en plus ni en moins).
`node scripts/mesure-vrac.cjs` :

| cas | heure seule | visuel seul | séparateur seul | heure + visuel | tous (a+b+c) | faux NON signalés (tous) |
|---|---|---|---|---|---|---|
| heure EXIF, sans piège | 100 % | 15,5 % | 0 % | 100 % | **100 %** | 0 / lot |
| heure EXIF, 2 pièges par lot (un changement d'article en 10–16 s entre deux semblables, une pause de 35–45 s dans un article) | 70 % | 15,5 % | 0 % | 70 % | **70 %** | 0,6 / lot (2,8 groupes « à vérifier ») |
| même chose, importées dans le désordre | 70 % | 0 % | 0 % | 70 % | **70 %** | 0,6 / lot |
| sans heure (dates de fichier identiques) | 0 % | 15,5 % | 0 % | 15,5 % | **15,5 %** | 5,6 / lot |
| heure EXIF + intercalaires | 10 % | 61,5 % | 100 % | 10 % | **100 %** | 0 |
| sans heure + intercalaires | 0 % | 61,5 % | 100 % | 61,5 % | **100 %** | 0 (3 « à vérifier ») |

Ce qu'il faut en retenir, sans arrondir :
- **L'heure de prise de vue fait presque tout** ; avec elle, les erreurs viennent des pièges et sont presque toutes signalées.
- **La ressemblance locale seule est faible** (15 %) : deux angles d'une même paire se ressemblent moins que deux paires
  semblables. Elle sert à SIGNALER les désaccords, pas à décider seule.
- **Avec une feuille blanche entre deux articles : 100 %**, avec ou sans heure. C'est l'astuce dite dans l'écran.
- Sans heure ni intercalaire : à ne pas promettre (15 %) — l'écran signale alors beaucoup de groupes « à vérifier ».
- (d) n'est pas mesurée sur une vraie IA ici (pas d'IA de Chrome dans le conteneur) ; le banc simule ses verdicts.
- ⚠️ **Pas mesuré sur son iPhone** : il faut vérifier que la photothèque d'iOS garde `DateTimeOriginal` dans les JPEG qu'elle
  donne au navigateur (sinon `lastModified`, peut-être identique ⇒ le cas « sans heure »). À regarder à son premier essai.

## Preuves
- `node scripts/audit-photos-en-vrac.cjs` : 19 verts ; `--mutations` : les 12 rougissent (EXIF ignoré, décalage, intercalaire
  trop large, heure ignorée, désordre gardé, doute de pause ignoré, séparateurs sans foi, valider un douteux, plus de 20 photos,
  principale ignorée, geste sans accord, IA pas sûre qui décide).
- `node scripts/bancs/photos-en-vrac.cjs` (390 tactile clair/sombre/mouvement réduit, 1512 clair/sombre ; 70 photos inventées
  encodées en JPEG avec leur EXIF) : import, lecture TENUE (compteur figé, photo balayée et pas « lue », compteur = photos
  vraiment lues), pause, groupes exacts (intercalaires) et mis de côté, déplacer en 2 touchers, fusionner en 1, couper, reprise
  après fermeture (groupes, gestes et prix), prix dans la grille puis retrouvé dans la fiche, « Tout publier » (un N° chacun,
  la file), brouillon effacé, groupe douteux qui bloque « Valider », requête de l'IA TENUE qui bloque, verdict sûr qui tranche ;
  cibles, débordement, couleurs, clés, un seul plein. `--prouve` : 10 mutations rougissent (doute ignoré, animation avant le
  calcul, compteur qui compte la lecture, déplacer cassé, brouillon oublié, IA non attendue, intercalaires ignorés, prix de la
  grille ignoré, dernière photo oubliée, pied sans « Valider »). Sur l'ancien code (`git archive` de la base de la branche),
  le banc ne passe pas (Vrac absent).
- Bugs trouvés par le banc et corrigés : la DERNIÈRE photo lue n'était pas regroupée (copie de référence mise à jour au rendu
  seulement) ; le glissement (FLIP) de 70 photos à la fois étouffait le navigateur (plus de capture ni de toucher possibles) :
  seules les photos à l'écran glissent, 40 au plus.
- ⚠️ **Harnais du banc série réparé** (`outils/serie/banc.jsx`) : depuis la porte d'IA unifiée du train app 6
  (`src/abonnement/porteIa.js`), le banc ne la posait plus ⇒ l'IA simulée n'était jamais appelée ⇒ aucun article « prêt ».
  `publier-serie` était ROUGE sur la base de la branche (8 rouges à 1512 : G, P, R et deux clés `se.format*`/`se.accepterDesc`
  non chargées par le harnais) — ce n'est pas ce chantier ; la porte est maintenant posée. Il reste rouge sur ses propres
  scénarios « 3 relus ⇒ 3 prêts » et ses clés non chargées : à reprendre par la session de la série.
- `audit-robot-conseiller` : `src/serie/vrac/Vrac.jsx` ajouté aux endroits permis du robot ; `audit-traduction` vert ;
  Quoi de neuf : `photos-en-vrac` (5 langues).
- Mesure de vitesse dans le banc (navigateur logiciel, machine partagée) : 70 photos analysées en 15 à 38 s.
- Résultats : 390-clair 55 verts / 0 rouge ; passage complet (5 apparences) 254 verts, les 5 rouges d'alors corrigés depuis (attente
  de la publication au téléphone, fermeture avant l'écriture du brouillon) ; `--prouve` 10/10 sur ce 390-clair vert.
- ⚠️ `budget-vitesse` : NON conclu (coupé à 40 min, machine partagée surchargée). Aucun chemin de démarrage touché (App.jsx
  inchangé, Serie chargée à la demande) ; seules les chaînes `se.vrac.*` s'ajoutent au dictionnaire. À relancer au train.

## Reste à faire
- (d) par l'IA en ligne : une sorte serveur « même article ? » (voir plus haut).
- La marque à clé (1–2 s par photo) n'est pas lue sur un lot de 200 : seule l'ancienne marque (N°) l'est. Le N° lu est AFFICHÉ
  sur la carte de l'article, pas appliqué (la reprise du N° d'une paire republiée reste `src/repriseNumero.js`, par identité).
