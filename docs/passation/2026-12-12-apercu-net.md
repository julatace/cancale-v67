# 12 déc. — L'aperçu avant impression flou (lot apercu-net, branche `claude/apercu-net-12dec`)

## Le signalement
Julien, iPhone, sombre, extension 5.620.0 : Ventes → « Imprimer 1 bordereau ». La feuille « Aperçu avant impression »
s'ouvre, mais l'étiquette est **complètement floue** : page blanche, rien de lisible, le cadre gris du N° et sa poignée
ronde flous aussi. Il ne peut pas vérifier le N°, c'est tout le but de la feuille. Seconde capture du même moment :
Aujourd'hui montre « ••• » à la place des montants, des titres de « Dernières ventes » et du nom du compte.

## La cause (prouvée au banc)
Le **mode stream** était allumé sur son iPhone (`vrm_stream` = '1', propre à l'appareil). Il pose sur la racine
`data-stream="1"` et, programme par défaut (tout caché), `data-stream-bordereaux="1"` ; `index.html` floute alors
`[data-stream-image="bordereau"]` de 14 px. Le canvas de l'aperçu (`SceneTampons`) porte ce marqueur. Le N° est
DESSINÉ DANS le PDF (donc dans le canvas) : le cadre gris par-dessus est vide, il paraît flou parce que tout dessous l'est.
Le banc `apercu-net` reproduit exactement la capture sur le code d'avant (5 canvas sur 5 avec `filter: blur(14px)`).
Hors stream, aucun `filter` ni `backdrop-filter` entre le canvas et la feuille, et le canvas a bien
(taille CSS × min(dpr, 2)) pixels : ce n'est PAS un défaut de rendu.

Pourquoi allumé sans le vouloir, et sans le savoir :
1. **Le 9 déc. (`9f62a54880`, Menu au dessin v4)** a retiré la condition `streamVisible || stream` : l'interrupteur
   « Mode stream » est montré à TOUS dans le Menu du téléphone, rangée entière touchable, juste sous « Cacher les
   montants ». La décision du 6 nov. (« une option qui n'apparaît que si on le sélectionne dans les paramètres »,
   `REGLES_DEFAUT.bouton: false`) n'était plus tenue.
2. **Au téléphone, rien ne disait que le stream était allumé** : le bouton « Stream » (`BoutonStream`) n'est rendu que
   dans la colonne de l'ordinateur ; la pastille d'état n'existait que pour le mode présentation.
Aucune autre voie n'allume le stream : `poserStream` n'est appelé que par un toucher (Menu, Réglages, bouton de la
colonne) ; aucune migration, aucun défaut ne pose `vrm_stream`. Qu'il ait touché la rangée du Menu reste une
déduction (le chemin existe depuis le 9 déc.), pas une preuve.

## Ce qui change
- Menu (téléphone) : l'interrupteur Stream de nouveau caché tant qu'il n'est pas choisi (Réglages → Mode stream →
  bouton) ; allumé, il reste là pour l'éteindre.
- Pastille « Stream » en haut au centre au téléphone quand le mode est allumé (même forme que « Présentation », passe
  avant elle) ; un toucher l'éteint. À l'ordinateur, l'outil « Stream » de la colonne le dit déjà.
- Aperçu avant impression en stream : « Mode stream : aperçu flouté. » + « Montrer » ; « Montrer » rend la page ET les
  vignettes du ruban nettes dans CETTE feuille (le mode reste allumé ailleurs, rien n'est écrit). Les vignettes du ruban
  portent maintenant aussi le marqueur de flou (elles montraient le bordereau en clair pendant un stream).
- Rien sur l'extension.

## Preuves
- Banc `scripts/bancs/apercu-net.cjs` (390 tactile 3× et 1512, clair et sombre) : 46 verts ; sur `origin/main`
  (`git archive`) 12 rouges (pas de note, pas de pastille, interrupteur visible au Menu).
- Mutations : « Montrer » qui ne passe pas `flou` au canvas ⇒ rouge N2 ; `dessinerPdf` sans devicePixelRatio ⇒ rouge N1/N2.
- En CI (part 2) ; `ci-controles.py --diff origin/main` : un ajout seulement.

## Pas vérifié
- Le vrai iPhone (le banc imite l'iPhone sous Chromium ; WebKit absent de ce conteneur).
- `dessinerPdf` plafonne le dpr à 2 : sur un iPhone (dpr 3) le canvas a 2/3 des pixels de l'écran — net à l'œil
  (capture), gardé exprès (mémoire des canvas d'iOS sur un lot de 20 pages).
