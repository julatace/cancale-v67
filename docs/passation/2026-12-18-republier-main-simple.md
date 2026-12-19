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

## Suite du 18 déc. (bancs repris, revue d'accompagnement, plus aucune liaison proposée)
### Pourquoi Julien voyait « Créer » sans ses photos (main d'avant ce lot)
Sur main, la feuille reprend à `suivi ? 'creer' : 'photos'` : dès qu'un suivi existe (un premier passage, un rechargement), elle
s'ouvre sur l'onglet « Créer », sans les photos filigranées ni « Enregistrer dans Photos ». Ici le pas suit la PREUVE : `pasSimple`
vaut 1 (photos en grand, enregistrables en un toucher) tant qu'elles ne sont pas chez lui (`photosChezLui`), et la rangée « Photos
enregistrées » les rouvre à tout pas.

### Décision de Julien (18 déc., soir) : « tout retrouvé automatiquement par le filigrane ; ça ne doit même pas me proposer une
annonce à relier : c'est elle que je republie »
- Écran simple : AUCUNE proposition de liaison, ni liste ni question (« C'est elle ? » retirée le jour même). La nouvelle se
  retrouve seule par la marque invisible (`liensParMarque`) ⇒ « Annonce republiée retrouvée · N° 152 · Bravo » (pas 4, même si
  l'ancienne n'est pas encore supprimée).
- Retrouvée et l'ancienne encore en ligne (lecture la plus récente ; « pas su » ⇒ rien n'est dit) : « L'ancienne est encore en
  ligne. Supprimée ? » Oui = SON « c'est fait » (noté `supp.voie = 'moi'`, aucune commande) ; Non = « Ouvrir l'ancienne » sur Vinted
  (supprimer reste SON geste, §3). Le pas « Supprime l'ancienne » reste ouvert (jamais coché sans preuve).
- Pas retrouvée : « Pas encore retrouvée · VRM relit seul. », relecture seule (45 s, 20 fois), « Relire » à portée.
- Mode « remettre » (vente annulée) : inchangé, sa liste reste (autre parcours).

### Les bancs de l'ancien parcours, réécrits
Verts ici (Chromium ; `republier-main-galerie` est sous WebKit par défaut, joué ici avec `NAVIGATEUR=chromium`), rouges sur
11096dd419 (avant l'écran simple) : `republier-simple` (≥ 10 rouges), `republier-main-parcours` (≥ 21), `republier-main-file`
(≥ 20), `republier-main-galerie` (3, + G6), `reprise-rechargement` (8), `republier-kit` (2). `republier-retouche` est vert sur les
deux : il juge l'éditeur de retouche, inchangé ; il a seulement appris à rouvrir les photos par « Photos enregistrées ».
`reprise-rechargement` à 1512 : « Republier » puis « À la main » (le choix du 14 déc.). `annonces-actions` (CI, scène M) : plus de
liste « relier » ; la nouvelle 9120 retrouvée par la marque de ses photos, puis le N°42 qui suit seulement l'ancienne partie.
`republier-main-candidates` : K3 (au pas 3, des annonces récentes du même compte : AUCUNE liste ni question), K8 (le pas dit son
geste, ≤ 8 mots), K9 (jamais le mot « relier »), S3 (retrouvée, ancienne supprimée : « Bravo », aucune question), S4 (retrouvée,
ancienne en ligne : Oui / Non ; Non ⇒ items/9500 ; Oui ⇒ noté par lui, aucune commande). Rouge sur origin/main c4e43f5c8f.

Contrôles retirés, chacun parce que la fonction n'existe plus :
- la barre d'étapes `rg3` et `data-main-aller` (« Retour », « Passer ») : plus de navigation entre étapes, le pas suit la preuve
  (W8 de `republier-retouche` juge un pied sans chevauchement ni libellé coupé) ;
- « Supprimer maintenant / à la prochaine ouverture » (suppression par l'extension) : supprimer reste SON geste sur Vinted ;
- la liste « C'est celle-ci », puis la question « C'est elle ? » : décision de Julien ci-dessus (identité seule) ;
- « SON clic relie la nouvelle » (`annonces-actions` M) : remplacé par « retrouvée seule par la marque ».

### Revue d'accompagnement (vendeur qui republie pour la première fois sur iPhone)
- Pas 2 : « Supprime-la, puis touche « C'est fait ». » ; pas 3 : « Ajoute tes photos depuis ta galerie. » puis, Vinted ouvert,
  « Titre copié : colle-le, ajoute tes photos. ».
- Partage refusé (même une photo) : « Partage refusé : télécharge-les plutôt. » et le PLEIN devient « Télécharger plutôt » (au lieu
  de « Enregistrer les photos 1 à 1 », refusé encore) ; le bouton discret en double est retiré (G6, rouge sur 11096dd419).
