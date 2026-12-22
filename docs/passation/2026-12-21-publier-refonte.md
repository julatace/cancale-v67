# 21 déc. 2026 — « Publier cet article » et « Nouvel article » refaits (publier-refonte, ext. 5.750.0)

Branche `claude/publier-refonte-21dec` (partie de `claude/nouvel-article-21dec`, PR #2387, avec `claude/ext-offres-21dec`, PR #2390, ext. 5.746, fusionnée dedans).
PR pour les trains app 4 et extension 8 (pas fusionnée par la session).

## Ce que Julien a dit
« Créer une publication c'est de la merde », « c'est pas du tout guidé, accompagné », « il n'y a pas les catégories comme sur
Vinted », « c'est pas fait par l'IA ». Puis son parcours, mot pour mot dans l'ordre : Nouveau → Publier ; ajouter les photos ;
filigrane automatique avec l'offre à 20 € (Gratuit et Extension voient l'offre) ; analyse IA avec une animation qu'on voit
(Chrome d'ordinateur ; jamais « IA » sur iPhone, les règles à la place) ; description proposée, acceptée ou non ; titre proposé,
accepté ou non ; les champs pré-remplis depuis le vrai arbre de Vinted ; un prix proposé ; Publier (tout de suite si l'extension
est connectée sur ce compte, sinon en file, publié à la prochaine connexion). Il a validé deux animations de référence :
le moment 3 « analyse d'une photo » (coins qui se resserrent, balayage, étiquettes qui filent vers les champs, filigrane VRM bien
visible d'abord, le robot de l'extension présent) et le moment 6 « publier » (frise à tête lumineuse, prix qui défile, « Publier »
qui devient un anneau gradué, la carte de l'annonce qui se retourne). Conseils de design (@matteocourquin) appliqués : tailles en
boutons, libellés au-dessus, erreur pendant la frappe, saisie tolérante, une action principale au pouce, verbe + objet.

## Ce qui est livré
### App — « Nouvel article » (`src/enAttente/EnAttente.jsx`, `FicheGuidee.jsx`, `fiche-guidee.css`)
- 8 étapes, une à la fois, frise + « Étape N sur 8 », Retour : photos → analyse → description → titre → champs → prix → où → prêt.
- Photos : filigrane `filigraneIci()` ⇒ l'interrupteur (Tout VRM) ; sinon la ligne de l'offre (`LigneFiligraneOffre`, composant partagé).
- Analyse (`Analyse grand`) : la photo en grand, le TAMPON « VRM » posé d'abord (seulement si le filigrane sera posé), les coins qui se
  resserrent, le balayage, la photo qui se soulève, le ROBOT (« Analyse de la photo » ⇒ « Article reconnu »), chaque trouvaille
  posée sur la photo puis qui file vers sa ligne ; « Continuer » attend. iPhone : aucun mot « IA » (les règles), banc `ia` le vérifie.
- (« moment 3 », version v3 validée) le ROBOT est celui de l'extension (`src/robot/Robot.jsx`, rendu de `claude/robot-unique-21dec`
  0f2736e3f6 repris) : « Je regarde la photo… » (IA de Chrome) ou « Je remplis ce que je sais » (règles, iPhone : jamais « IA ») ;
  le badge « Analyse IA en cours… » (sinon « Lecture en cours… ») passe au NOM du modèle dès qu'il est LU ; titre et description
  s'écrivent ; chaque champ incertain porte « À vérifier » ; le bouton principal s'allume. Tout suit la VRAIE progression
  (`an.montres` : une ligne n'apparaît qu'une fois sa valeur lue), aucun délai inventé. Le tampon dit « VRM » ; le « · N° » n'y est
  que si le N° est DÉJÀ réservé (il ne l'est qu'à l'enregistrement : jamais un N° deviné, §5). `audit-robot-conseiller` permet
  désormais FicheGuidee.jsx et fiche-guidee.css (demande explicite de Julien).
- Description et titre : `Proposition` (« Proposé par l'IA » / « par VRM »), « Accepter » = le plein, « Modifier » ⇒ la saisie.
- Champs : vrai arbre Vinted ; la TAILLE en grille de boutons (grille servie par Vinted, sinon les pointures 36–47 + « Autre pointure »
  tolérante : « 42.5 », « EU 42 1/2 » ⇒ « 42,5 », `pointurePropre`).
- Prix : `prixPropose` (`src/enAttente/prixPropose.js`) — voir « À confirmer par Julien ».

### App — « Publier cet article » (`src/atelier/Publier.jsx`, `PublierGuide.jsx`, `publier.js`, `atelier-vente.css`)
- 4 étapes (sites → détails par site → prix → vérifier), frise à tête lumineuse ; comptes Vinted ; Leboncoin, Vestiaire, eBay seulement
  dans Tout VRM (`plateformeDansOffre`), sinon UNE rangée verrouillée ; vrai chemin de catégorie (`FeuilleArbre`), colis ; eBay : port
  payé par l'acheteur (§2.8).
- Prix : erreur DITE pendant la frappe (même règle `erreurPrix` qu'à « Continuer ») ; à « Vérifier », SON prix défile jusqu'à sa valeur
  (`ChiffreRoule`, la valeur finale toujours exacte). Bouton « Publier sur Vinted » (verbe + objet) ; pendant l'envoi, un anneau.
- En direct, site par site : la frise « Envoi → Photos envoyées → Brouillon → En ligne » sur les PREUVES du fond (`etapes` de la tâche
  partagée), l'anneau gradué de la publication (coché seulement reconnu partout), et la carte de l'annonce qui se retourne quand le site
  est RELU en ligne (jamais avant), avec SON lien. Refus : la raison du site + le geste. Jamais une impasse : chaque site dit sa suite,
  un bouton plein ferme toujours. Extension pas connectée ⇒ dit avec SON geste (`peutAgir`), rien n'est envoyé.

### Extension 5.750.0 (`publierfrise`)
- `poserDepotAction` (background.js) : l'écran plein de vinted.fr dit champ par champ ce que VRM remplit (`CHAMPS_DEPOT_ECRAN`),
  puis ce qui reste pour lui (« Vérifie la catégorie »), puis « Valider » : refusé ⇒ « Vinted a refusé Valider », SA raison, le geste ;
  l'action finie ⇒ l'écran s'en va (rien de coincé). Seulement pour une action `deposer` du MÊME compte (jamais mélangé).
- Les étapes (`photos`, `brouillon`) écrites dans la tâche partagée sont ATTENDUES avant la fin (course corrigée : la fin écrasait les étapes).
- Panneau « À publier » (vrm-publier.js) : « Rempli par VRM » / « À vérifier » sur chaque champ (taille comprise), le bilan, la frise ;
  aucune pilule (rayon 12, y compris contre la règle `.carte[data-grand] … 999px`), cibles ≥ 40.

## Preuves
- `scripts/bancs/publier-refonte.cjs` (app, le VRAI fond en VM) : S1 parcours complet + moment 6, S2 Gratuit, S3 Valider refusé,
  S4 extension éteinte / arbre jamais lu, S5 ce qui reste ; 390 et 1512, clair et sombre ; `--prouve` (mutations : en ligne sans
  relecture, site verrouillé publié, compte hors offre, fin en impasse, catégorie la plus proche, carte sans relecture, prix qui
  s'arrête faux, bouton sans objet…).
- `scripts/bancs/publier-refonte-ext.cjs` (extension, le VRAI background.js) : écran plein É1–É4, panneau F1–F3 ; `--prouve`
  sur une copie de l'extension (`BANC_EXT`).
- `scripts/bancs/nouvel-article.cjs` : 8 étapes, propositions, prix, filigrane, moment 3 (robot, tampon, étiquettes), tailles en boutons.
- ⚠️ La machine était partagée et chargée (charge 15–20, mémoire pleine) : plusieurs « parcours interrompu » venaient d'un navigateur
  tué (« Target crashed »), pas du code ; relancer une taille à la fois (`BANC_LARGEURS=390-dark`).

## À confirmer par Julien
1. **Le prix proposé** contredit le refus du 11 oct. (« prix conseillé à la mise en ligne », CLAUDE.md §3). Fait au plus étroit :
   la MÉDIANE de SES propres articles de même marque ET même modèle (au moins 2), affichée avec la fourchette, jamais posée seule
   (« Prendre ce prix » = son toucher). Sans son accord, retirer `prixPropose` (une ligne dans EnAttente.jsx).
2. **« Ou sur n'importe lequel des comptes choisis »** (étape 9) n'est PAS fait : une tâche de la file porte UN compte ; elle part à la
   prochaine connexion de l'extension sur CE compte. La file se voit (état, « Annuler ») dans Publier et le panneau.

## Gestes de Julien
Installer l'extension 5.750.0 (remplacer le dossier, ⟳ dans chaque Chrome).

---

# Phase 2 — « Publier en série » (21 déc., soir)

## Ce que Julien a dit
Après la vidéo d'Optisell (TikTok) : « en gros, je vais pouvoir faire ça sur VRM » ; puis « tu fais exactement ce qu'il fait,
modification des photos, modification du fond. Tu fais absolument tout parfaitement. Et ça doit être gratuit, bien sûr, pour moi ».
Décision : le **fond propre** est PERMIS dans ce parcours pour toutes les plateformes (remplace le 17 oct. ici ; CLAUDE.md §3
« Détourage »), éteint par défaut, « Studio » quand il l'allume.

## Ce qui est livré (`src/serie/`)
- **Entrée** : le « + » → « Publier en série » (il choisit ses photos, la feuille s'ouvre avec elles) — `ouvrirSerie`, `HoteSerie`
  (src/App.jsx). Tout VRM (`filigraneIci`) ; Gratuit/Extension ⇒ une ligne de l'offre, rien d'autre.
- **Photos → articles** (`serie.js`) : une photo = un article ; « Même article » (un toucher, `aria-pressed`) ou glisser une photo sur
  la précédente (ordinateur) ; seules des photos CONSÉCUTIVES se regroupent ; « 12 photos · 10 articles » en direct.
- **Traitement local** (`traitement.js`, pixels dans un worker `pixels.worker.js`, repli sur la page) : cadrage 3:4, lumière sur la
  LUMINANCE seule (la mesure d'`autoPhoto.js` refuse un changement suspect), netteté + débruitage légers (même décalage sur les trois
  canaux : la teinte ne bouge pas). « Fond propre » : `masqueLocal` (U²-Net du studio, local), l'article posé au MÊME gabarit sur
  toute la série (74 % du cadre, posé un peu sous le centre), ombre de contact douce, fond dessiné (blanc cassé, gris clair, béton,
  bois clair, dégradé). Préréglages « photo vendeur » : **Studio** (blanc cassé), **Béton**, **Lifestyle clair** (bois clair) —
  un fond + une lumière, aucun contenu inventé. Détourage impossible ⇒ la photo garde son fond, dit sur l'article.
- **Analyse** (`analyse.js`) : la même que Nouvel article (IA du navigateur sur Chrome d'ordinateur, sinon les règles ; catégorie
  rapportée à un vrai nœud ; prix = médiane de SES articles du même modèle, « à vérifier »). Aucune clé, aucun serveur.
- **Grille** : progression « Photos n sur N » + barre ; chaque article : Photos… · Analyse… · À vérifier · Prêt · Envoyé (N°).
  100 photos : vignettes 240 px, `content-visibility`, une photo à la fois, la main rendue entre deux.
- **Relire un article** : avant/après (curseur), le titre proposé (« Accepter le titre » / Modifier), les champs de Nouvel article
  (`ChampsDetails`, `ChampsPrix`), « Valider l'article ».
- **« Tout publier (n) »** : les PRÊTS seulement ; la file lue d'abord (pas lue ⇒ rien écrit, rien réservé) ; jamais plus que la
  place de la file (200) — le reste dit « attendent de la place » ; un N° neuf chacun (`creerArticleEnAttente`), les photos TRAITÉES
  publiées, les ORIGINAUX gardés dans le dossier (`<id>-orig-k`, hors `depot.photos`) ; extension connectée ⇒ part maintenant,
  sinon « plus tard » (la tâche attend son accord au robot), compte interdit ⇒ rien. Les plafonds et délais au hasard sont ceux de
  l'extension (une tâche à la fois, 50/h…) — rien n'est contourné.
- **Un seul article** : la même carte « Fond propre » dans Nouvel article (Tout VRM), même réglage ; les originaux gardés.

## Preuves
- `scripts/bancs/publier-serie.cjs` (390 tactile clair, 1512 sombre ; `--prouve` : 11 mutations) — photos SYNTHÉTIQUES ;
  `ORT_DIST=<dist onnxruntime-web 1.22.0>` fait tourner le VRAI U²-Net (le banc sert le modèle et l'ORT localement) ;
  sans lui, un masque de banc (sol relu par rangée, grandes taches) tient sa place. 22 déc. : 108 verts / 0 rouge ;
  vrai U²-Net : parcours 33 / 0, vidéo 45 / 0 (écart de teinte 0°).
- `nouvel-article` : « Fond propre » proposé avec Tout VRM, éteint par défaut, absent sinon.
- `detourage-reglage` reste vert (25 / 0, sur un `dist/` construit) : la carte Photoroom n'est que sur l'écran Vestiaire.
- `VIDEO=<dossier>` filme la démo à 390 px.
- Trouvé en filmant (corrigé) : la grille s'ouvrait à la hauteur de défilement de l'écran des photos (la progression
  hors de l'écran) ; une autre vue repart maintenant de son haut, et revenir d'un article remet CET article sous les yeux
  (contrôle « la grille s'ouvre EN HAUT » + mutation `grille-pas-en-haut`).

## Version de l'extension
La branche porte le travail d'extension de la Phase 1 sous **5.750.0** (jamais servie). Le train ext 9 (ext-offres,
renuméroté 5.754.0) doit atterrir sur `main` d'abord : alors `git merge origin/main` (un vrai), et le travail de cette
branche prend le PREMIER numéro libre au-dessus de `main` (pas 5.750, pas 5.746) — zip régénéré à ce moment-là.

## La vue « pliée / portée » générée — pas faite, pourquoi
Ce que montre Optisell (l'article plié, porté) est une IMAGE GÉNÉRÉE. Ce qu'il faudrait vraiment :
- un modèle de diffusion d'image à image (Stable Diffusion 1.5/SDXL + ControlNet ou IP-Adapter pour garder l'article) : 2 à 7 Go de
  poids, un GPU de 8 Go ou plus ; dans le navigateur (WebGPU) les essais publics tournent SD-Turbo en 512 px, ~2 Go à télécharger,
  10 à 60 s par image sur un bon PC, impossible sur iPhone, et l'article n'est PAS fidèle (logo, couleur, coutures inventés) ;
- côté serveur : 0,02 à 0,10 $ par image chez un fournisseur (ou un GPU loué), donc payant pour lui (§2.9 l'interdit) ;
- et surtout : une photo d'un état qui n'existe pas (plié, porté) trompe l'acheteur sur l'article réel — refusé (CLAUDE.md §3).
Ce qui est fait à la place : le fond, la lumière, le cadrage et l'ombre — l'article reste celui de SA photo.


## Ligne de CLAUDE.md §9 d'avant l'allègement (22 déc., telle quelle)
- **21 déc. · Publier refait, guidé et suivi en direct (ext. 5.750.0, `publierfrise`, trains app 4 / ext. 8)** : « Nouvel article » en 8 étapes (analyse animée : filigrane, robot, étiquettes ; description et titre proposés, acceptés ou non ; tailles en boutons ; prix tiré de SES articles, ⚠️ à confirmer, §3) ; Publier en 4 étapes, vraie catégorie Vinted, frise sur les preuves, « en ligne » seulement relue ; écran plein champ par champ · `docs/passation/2026-12-21-publier-refonte.md` · geste : extension 5.750.0.
