# 21 déc. 2026 — Republier sur Leboncoin : SES photos retouchées dans VRM

Julien a validé que le plan photo de « Republier » (tourner, recadrer, retirer, réordonner, choisi dans la feuille de l'app)
vaut aussi quand il republie sur Leboncoin. Branche `claude/repub-lbc-photos-21dec`, sur `claude/repub-photos-20dec` (#2343).
Capacité `repubretoucheslbc` (EXT_CAPACITES) : **le numéro de version est posé par le train** (seuil provisoire 5.741.0,
`audit-coherence` le dit « atteignable » tant que le manifeste n'est pas monté — c'est attendu, le train renumérote).

## Le chemin

1. Fiche → « Partout » → « Republier » → la rangée **Leboncoin** ouvre la feuille « Republier » de l'app pour Leboncoin
   (`ChoixRepublier site="leboncoin"`, écran `data-rs-lbc`) : l'ordre coffre → suppression → mise en ligne, SES photos,
   « Continuer sur Leboncoin ». Les photos montrées sont celles que la remise publiera (même règle que `copieRepubLbc`) :
   l'article a UNE annonce Vinted en ligne ⇒ la fiche Vinted ; sinon l'annonce Leboncoin (`lbc_listings`, lecture projetée).
2. « Continuer » : SON plan est rangé dans la ligne `vrm_repub_photos_lbc` (sa session, comparer-et-échanger,
   `src/republier/photosLbc.js`), sous l'identifiant de l'annonce Leboncoin ; rien touché ⇒ rien écrit. PUIS le panneau
   s'ouvre (inchangé) : c'est LUI qui y confirme (« sans retour »). L'app ne lance rien.
3. Extension (`planPhotosRepubLbc`, background.js) : dans `republierUneLbc`, après la copie et AVANT `compterAction` et la
   suppression, le plan est relu et vérifié (`adistPlanPhotos`, puis `appliquerPlanPhotos` strict, photo pour photo par
   identité `cleDePhoto`). Lecture ratée, plan illisible ou liste différente ⇒ **rien n'est supprimé, aucune photo touchée**,
   le panneau dit « rouvre « Republier » dans VRM ». Pas de plan (ou plus de 7 jours) ⇒ la republication d'avant, inchangée.
4. Le dépôt : chemin A (fiche Vinted, `publierDepuisApp`) reçoit le plan en argument INTERNE (`interne.photosRepub`, jamais
   d'un message) ; chemin B (`deposerCopieLbc`) le pose sur `vrmPendingAd`. La lecture des octets (`photosDepotLbc`, réponse
   à `photoBytes` de lbc.js) rend chaque photo retouchée par `photoRetouchee` (JPEG 0,95) seulement si la liste demandée est
   exactement celle du plan ; un rendu raté ⇒ cette photo en erreur, jamais l'originale en silence.
5. Le plan est oublié au « fait » seulement (un refus le garde). La confirmation du panneau dit « Photos retouchées dans VRM. »
   quand au moins une annonce du lot a un plan valide (`lr_photos_vrm`, 5 langues).

Gardes inchangées : compte de l'onglet, plafonds, une requête à la fois, pause 403/429, arrêt au captcha, ordre coffre →
brouillon → suppression → mise en ligne, sur SON lancement seulement. Aucune retouche pour tromper (présentation seulement).

## Trouvé en route (éditeur de #2343)

- **Collision de classes** : l'éditeur et la bande de photos utilisaient `vrm-rt-*`, déjà pris par les cartes des retours
  (`styles-retours-cartes.css`, `:root body .vrm-rt { display: flex; margin… }`). À l'ordinateur, retours chargés, l'éditeur
  perdait sa grille (barres collées à gauche). Renommées `vrm-rq-*` (src/republier/*). Ne pas revenir à `vrm-rt`.
- « Annuler » de l'éditeur s'écrivait à l'encre sombre sur le noir en clair (règle `!important` dans une couche) : les encres
  sont redéfinies sur la barre de l'éditeur.
- « Tout remettre » faisait 34 px : 44.

## Preuves

- `scripts/audit-lbc-repub-photos.cjs` (exécute le vrai background.js) : plan appliqué (chemins A et B), refus sur liste
  différente / plan illisible / lecture KO (rien supprimé), sans plan ⇒ inchangé, plan gardé sur refus, plan de 8 jours
  ignoré, dépôt sur liste différente sans retouche, rendu raté dit, ligne du panneau, plan dans un message ignoré.
  Rouge sur l'avant ; `--prouve` : 12 mutations rouges.
- `scripts/bancs/republier-lbc-photos.cjs` : la feuille à 390 et 1512, clair et sombre (L0–L7), rouge sur l'avant
  (la rangée ouvrait le panneau directement).
