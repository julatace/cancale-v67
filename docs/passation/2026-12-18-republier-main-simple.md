# 18 déc. 2026 — « Republier à la main » : un écran simple, et jamais la mauvaise annonce

## Ce que Julien a vu
Capture de son iPhone (sombre) : il republie à la main une Puma (« Chaussures de basketball Puma MB.01 Low noir taille 45 »).
À « Étape 2 sur 4 · Supprime l'ancienne annonce », la feuille montre la barre d'étapes ET une liste de suivi, puis QUATRE Nike
avec « C'est celle-ci » (« Nike x Sacai x Ur… 66,00 € · N°386 (auto) »…). Puis : « fais des choses simples… je veux vraiment
que tout soit parfait ».

## Causes
- `candidatsNouvelle` (src/annoncesActions.js) ne regardait ni la marque ni le modèle, et gardait toute annonce SANS date
  (« rien n'est deviné ») : sur un dressing lu sans `created_at_ts`, toutes ses annonces étaient proposées.
- La liste était dessinée dans la section « Fini » même quand l'ancienne était encore en ligne (le titre de l'étape suit la
  première rangée non prouvée, la liste non).
- Les pas à venir « attente / ouvert » portaient le même point plein que le pas en cours.

## Ce qui est fait
1. **Une seule règle de suggestion** : `ecartParRessemblance` / `pointsProches` (src/republieeDisparue.js), lue par
   « Annonces disparues → Republiée ? » ET par `candidatsNouvelle`. Une candidate : même compte ; apparue APRÈS le début
   (`debut` − 2 min, ou, sans date, identifiant plus grand que `idMax`, le plus grand lu au début, posé dans le suivi) ;
   marque différente ⇒ écartée ; taille différente ⇒ écartée ; aucun mot de modèle commun ⇒ écartée ; rangées par proximité.
2. **L'écran simple** (`RepublierSimple`, src/ecrans/Republier.jsx), mode « republier » : trois pas, une phrase chacun
   (coche · anneau · anneau pâle), UN bouton plein qui change avec le pas : préparer/enregistrer les photos → « Ouvrir sur
   Vinted » (l'ancienne ; « C'est fait » discret, SON toucher) → « Ouvrir Vinted » (titre copié ; « Titre, description, prix »
   replié). Plus de barre d'étapes, plus de « Pourquoi ? », plus de contour sur les cartes, plus de « (auto) ».
3. **La nouvelle annonce se retrouve seule par identité** : la marque invisible lue sur SES photos (`liensParMarque`, existant)
   ⇒ « Retrouvée · N° 152 », sans question ; le N° suit (src/repriseNumero.js) et la feuille se ferme seule ~2,6 s après.
   Sans identité : UNE question avec la photo, « C'est elle ? Oui / Non », pour la meilleure candidate ; SON « Non » est
   gardé (`vrm_repub_main_non`, cet appareil). Aucune : « Pas encore vue · publie-la, puis Relire », relu seul (45 s, 20 fois).
4. Mode « remettre » (vente annulée) : inchangé (les quatre étapes d'avant).
5. La suppression par l'extension (« Supprimer maintenant / à la prochaine ouverture ») n'est plus proposée dans l'écran
   simple : supprimer reste SON geste sur Vinted (« Ouvrir sur Vinted », puis « C'est fait » ou la relecture du dressing).

## Preuves
- Banc `scripts/bancs/republier-main-candidates.cjs` (390 sombre « comme Julien » et clair) : 52 contrôles verts ; sur le code
  d'avant (git archive 11096dd419) 10 rouges ; mutations marque / compte / date retirées : chacune rouge sur SON contrôle.
- `audit-annonces-actions` (C2, C2b, C2c), `audit-republier-main` (C7g), `audit-republiee-disparue` verts.
