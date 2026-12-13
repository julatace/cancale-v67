# 12 déc. — Republier : le bouton qui marche, la photo qui part, une carte claire (extension 5.622.0)

Julien, 12 déc. 09:00, Mac, Chrome, extension 5.620.0, panneau VRM ouvert sur une page membre vinted.fr :
« je veux republier un article le bouton marche pas et c'est quoi ce design de merde on ne comprend rien on a même pas
le rendu de la photo modifiée … rien ne marche ». Puis (par le coordinateur) : « fais quelque chose de plus beau ».

## A. Le bouton gris pour toujours — la cause

« Republier maintenant » restait gris et « Vérification de chaque annonce chez Vinted… » ne finissait jamais.

- La vérification d'avant départ (`atelierVerifier` → `verifierRepub`) n'avait **aucune borne d'ensemble**. Pour chaque
  annonce : `apprendreRecetteVinted` (GET par la page, file `avecVinted`, jusqu'à 90 s d'attente de file), puis
  `reglerAvant` → `grilleTailles` → `grilleParPage` : ouvre l'onglet de travail, va sur /items/new (45 s), étapes du
  formulaire avec 2 reprises, et peut appeler `apprendreElement` qui **attend SON clic 120 s**. Appelée plusieurs fois.
- Le panneau n'avait **aucun délai** : `verifEnCours` restait vrai, le bouton restait éteint, sans raison.
- Le banc `republier-clair` le reproduit sur origin/main : fond muet ⇒ après 61 s le bouton est toujours éteint.
- Son diag `ext_appareil` du 12 déc. (5.620.0) : aucun compteur `recette_*` / `repub_verif_*` ce jour-là (rien de fini).

## A. La correction (aucune garde retirée)

- Fond : `ATELIER_VERIF_DELAI` = 45 s. `atelierVerifier` fait la course entre `verifierRepub` et l'échéance ; ce qui a
  été jugé est GARDÉ (une « à corriger » reste bloquante), le reste devient `pas-verifie` avec sa raison
  (`RAISON_VERIF_DELAI`) ; `verifierRepub` ne commence plus de lecture après l'échéance (`msg.fin`). Diag
  `repub_verif_delai`. `GARDES_APP.lancerPermis` inchangé : « pas vérifiée » ne bloque pas, et chaque article est
  revérifié à son départ (`atelierVerifAvantSuite`) — rien d'incomplet ne part.
- Panneau : `VERIF_PANNEAU_MS` = 60 s, jeton par vérification ; sans réponse ⇒ « pas vérifié » + « Revérifier ».
- Bouton éteint ⇒ SA raison est la ligne d'état (`#rq8-pourquoi-ferme`, `aria-describedby`), avec le geste :
  « Ouvre l'onglet du compte X, puis Revérifier », « Vérification chez Vinted… », « N à corriger »…
- Gardes intactes : onglet/compte (`garde`), 50 actions/h, une requête à la fois, pause 429/403, ordre
  coffre → brouillon → suppression → mise en ligne, liste blanche `ECRITURES_REPUB`.

## B. La photo modifiée se voit

- Nouvelle route du fond `atelierApercuPhoto` : lit la photo (adresse `images*.vinted.net` seulement), la passe par
  **`photoReglee(blob, reglagesPhotoSurs(...))` — la même fonction que l'envoi** — et rend les octets ; le panneau
  les dessine dans une toile (pas d'URL data:, CSP de la page). Réglage neutre ⇒ UNE photo « Photo inchangée » ;
  jamais « mêmes photos ».

## C. Le dessin (v4 noir)

Une carte centrée (≤ 720 px, rayon 20) : « Republier N° 175 », la vignette + N° gravé + nom + prix, une ligne d'état
(point vert = prêt, sinon point neutre + la raison + « Revérifier »), le héros avant → « Ce qui sera publié »
(300 px, rayon 16), une rangée de pilules (Espacement fixe / au hasard ; Photos ⇆ ⇅ Entière 1:1 4:5 3:4 16:9),
« Réglages » et « Pourquoi ? » repliés, Annuler en lien et UN bouton plein « Republier N° 175 ». Pendant : frise
verticale Coffre → Brouillon → Supprimée → En ligne (coche verte, rond qui tourne, heure). Fini : la photo,
« En ligne · il y a 1 min », « Voir sur Vinted ». « Remettre en ligne » : dans la ligne de l'article quand c'est lui,
sinon une petite ligne — plus de carte qui rivalise. L'ancienne feuille « aa » (compteur « 1 republiée ») est retirée ;
« Republier maintenant » retiré du menu des Annonces (doublon).

⚠️ Vert : le panneau v4 n'avait aucun vert (décision du 1er déc., `--n-vert` = l'encre). La demande du 12 déc.
(« seulement le vert pour prêt / fait ») est tenue par un jeton LOCAL `--rq9-ok` (#24A148) sur le point et la coche ;
pour revenir au neutre, une ligne.

## Preuves

- `scripts/audit-republier-clair.cjs` (EXÉCUTE le vrai background.js) : 14 verts, `--prouve` 6/6 mutations rouges.
- `scripts/bancs/republier-clair.cjs` (vrai vrm-badge.js, 1512 sombre, 390 sombre, 390 clair) : 66 contrôles verts ;
  sur origin/main : 60 rouges. Chaque bouton de l'écran a un effet visible (R5), l'après = les pixels exacts de
  `photoReglee` et le miroir de l'avant (R4).
- Audits republier existants verts et inchangés (requêtes Vintex, vérification, programme, main, sans risque…).

## Pas vérifié

Rien sur la vraie session Vinted de Julien : la durée réelle de la vérification, le rendu sur sa vraie photo, la
séquence réelle. À regarder chez lui après installation de 5.622.0.
