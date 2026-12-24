# Maquettes — refonte visuelle des écrans Vinted (24 déc. 2026)

**But (Julien, 24 déc.)** : refonte VISUELLE à valider des écrans Vinted du quotidien.
« Rempli, mais surtout beau et compréhensible. » Rien n'est fusionné, le train n'est
pas touché. Ces fichiers sont une **maquette** (HTML + CSS autonome), pas l'app.

## Ce qui est montré
Aujourd'hui · Annonces · Ventes · Achats · Messages (+ Argent en bonus), au téléphone
(390) sombre + clair, et à l'ordinateur (1512) en trois volets pour Aujourd'hui,
Annonces et Ventes.

## Fidélité
La maquette reprend les **vraies valeurs de jetons** de l'app au téléphone
(`src/natif/v3.css`, `v4.css`, `touches-couleur.css`) : sombre #0B0B0D / cartes #17171A,
clair #F2F2F4 / cartes blanches, accent = l'encre (blanc en sombre), touches
sauge/glacier/sable, étiquettes pastel (vert = en ligne, teal = en route, sable = geste),
rouge réservé au doublon de N°, « article » et jamais « paire ». Données **inventées**.

## Partis pris (par écran)
- **Aujourd'hui** : héros (vendu de la semaine + sparkline), LE geste du jour en bouton
  plein (Imprimer 6 bordereaux, avec contexte), porte-monnaie compact (2 valeurs réelles
  au lieu de 2 cartes vides « — »), « À faire — 4 » regroupé, bande des dernières ventes
  avec N° + prix sur la photo.
- **Annonces** : liste d'abord (1re ligne haut d'écran), une barre recherche + filtre,
  pilules d'état avec compteur, rangées denses (vignette couleur, N°, taille, logo site,
  prix, étiquette « En ligne »).
- **Ventes** : rangées denses avec cases de sélection, étiquette « À envoyer · limite »,
  barre d'action collante « 6 sélectionnés · Imprimer 6 bordereaux » (plus de gros bouton
  blanc qui mange l'écran, plus de carte lourde par vente).
- **Achats** : 3 compteurs utiles (les 0 en puces discrètes), recherche, rangées avec
  état (À retirer / En route) et vignettes teintées.
- **Messages** : plus de grand vide en haut ; alerte en ligne fine, pilules de filtre,
  avatars colorés + badge compte, points « non lu », vignette article avec N°.
- **Argent** : plus de carte vide ; héros bénéfice (état « estimé » en sable), vendu/reçu
  côte à côte, vrai graphe de l'année, « à venir » (en attente / URSSAF).

## Refaire les captures
```
node gen.cjs                 # régénère out/*.html
node ../../shoot.cjs         # (ou le script de capture du scratchpad)
```
