# Publication programmée et défauts de « Publier en série » (22 déc. 2026)

Branche `claude/publication-programmee-22dec`, partie de `claude/publier-refonte-21dec` (PR #2394, train extension). Rien fusionné.

## Ce que Julien a demandé (conversation B, vidéo du 22 déc.)
- Défauts vus sur la vidéo : « Prêt » en vert, comptes en pilules, bas des cartes caché par la barre.
- « on attend que l'extension soit connectée, soit on publie à la main » ; choisir le compte ; « à intervalle de 1 à 2 minutes,
  toutes les annonces publiées » ; un petit calendrier, un jour et une plage horaire (« 18 h–21 h »).

## Ce qui est livré
1. **Défauts** (la refonte avait déjà fait « Prêt » sans vert, comptes en tuiles, marge = hauteur de la barre) : tous les états
   d'un article sont du texte + une diode de 6 px (plus aucune `Pastille`, ni vert ni turquoise) ; « Titre accepté » sans vert ;
   marge sûre de l'iPhone (`env(safe-area-inset-bottom)`) sous le corps.
2. **Programmer** (Publier en série → grille → « Programmer » à côté de « Tout publier ») : 7 tuiles de jour, heure de début,
   plage facultative (fin), espacement **au hasard** (1–2 min par défaut, SON min/max) ou **fixe** ; l'aperçu montre CHAQUE heure,
   et c'est exactement ce qui est écrit (tirage à graine ; « Autres heures » retire). Refus dits : moins d'1 min devant soi,
   plus de 7 j, plus de 50 articles, plage trop courte (« seulement N tiennent »).
3. **La file visible** (après « Programmer », et depuis l'écran des photos : « Publications programmées (n) ») : heure, titre, N°,
   état (programmée · attend l'extension · plage passée · en cours · en ligne · annulée…), « Annuler » et « Maintenant » tant que
   rien n'est parti ; plage passée ⇒ « Continuer » (repart dans 1 min, au même rythme) ou « Tout annuler ». Relue toutes les 30 s,
   au retour sur l'onglet et au signal de l'extension.
4. **Exécution** (ext. **5.760.0**, `publierprog`, commit `[ext]`) : chaque article est une tâche de la file `vrm_aussi_file`
   (le même chemin que « Tout publier » : compte choisi = compte de l'onglet seulement, plafonds 50/h, captcha, 403/429) avec
   `prog: { a, e, j, id }`. Bloc `<file-aussi-regle>` : `faProgDue` — jamais avant `a`, jamais après `j`, jamais moins de `e` après
   le départ de la dernière tâche programmée du site (extension revenue en retard ⇒ même rythme, pas tout d'un coup). La tâche
   porte aussi `attendre: true` : une extension d'AVANT 5.760 ne la prend jamais seule (elle l'aurait publiée tout de suite) ;
   `prAttend` (robot) l'écarte, le robot ne la demande donc pas. Extension en retard dans ce navigateur ⇒ la feuille le dit.

## Preuves
- `scripts/audit-publication-programmee.cjs` : 25 verts, 10/10 mutations rougissent (témoin vert), dont le VRAI `background.js`
  (une tâche Leboncoin programmée ne part pas 1 h avant, part à l'heure). Rouge sur `b90795e81e` (le code d'avant).
- Banc `publier-serie` `SEULEMENT=programmation` : 390 clair et 1512 sombre verts, 5 mutations rougissent ; captures regardées.
  Correctif du banc : une mutation de CSS se construisait en JS (échec de build ⇒ jamais prouvée) — elle se construit en CSS.
- `audit-file-aussi`, `audit-publier-pret` (mutation recalée sur la nouvelle forme), `audit-atelier-publier`, `audit-extension-zip`,
  `audit-traduction`, `audit-quoi-de-neuf` (plus la traduction manquante de `ia-chrome-remplit`), `audit-boutons`, `audit-icones`,
  `audit-style-vintex` : verts.

## À faire au train
- **Renuméroter 5.760.0** si le train extension a pris ce numéro ou en sert un plus haut (CODE_VERSION, manifeste, lbc-*.js,
  EXT_ATTENDUE, `EXT_CAPACITES.publierprog`, zips).
- Pas fait : notification « À publier maintenant » quand il publie à la main ; programmer depuis « Publier » (un article) ;
  déplacer une entrée à une autre heure (aujourd'hui : annuler / maintenant / continuer) ; une tâche programmée vendue entre-temps
  n'est annulée qu'à son heure (la vérification de vente se fait quand elle est due).
- Geste de Julien : installer l'extension 5.760 (ou celle du train).
