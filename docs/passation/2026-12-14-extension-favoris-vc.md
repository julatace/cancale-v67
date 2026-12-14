# 14 déc. — L'observateur qui vérifie les recettes ; favoris Vestiaire ; automatisations (ext. 5.649.0)

Branche `claude/extension-favoris-vc` (depuis `main` ; 5.644–5.646 prises par #2065, #2067, #2069, 5.647 servie par #2071 — ce chantier était la 5.648.0 ; la 5.648.0 a été servie par #2090 (Orion lit toutes les annonces) : ce chantier passe en **5.649.0**, les deux contenus dedans).
Capacité `obsrecettes` = **5.649.0** (`comparerRecettes`).

## Ce que Julien a demandé
1. « Messages aux favoris sur Vestiaire Collective », comme sur Vinted.
2. « Une extension de test spéciale, un observateur qui teste tout sur le site : la publication et les messages aux favoris. »
3. « Que les automatisations soient beaucoup mieux pour l'extension. »
Puis (coordinateur) : « mets tout en ligne » — livrer d'abord ce qui est sûr.

## 1. Favoris Vestiaire : déjà là, rien à refaire
Mesuré dans le dépôt : `vcfavmessages` (5.562 → 5.642) envoie aux « j'aime » Vestiaire sur SON clic, par la file `vrmVcFavFile`
(une action à la fois, compte de l'onglet, plafonds, 403/429 ⇒ pause, défi ⇒ arrêt), conversation `POST apiv2 /chat/channel/` +
message Stream ; le pseudo n'est jamais en base. L'offre à un favori (`POST /products/{id}/negotiations`) ne se rejoue que si
la recette est APPRISE de son propre geste (`vc_offres_recette.favori.appris`, déjà vrai chez lui le 1er déc.). Récits :
`2026-12-12-ext-vc-favoris-robot.md`, `2026-12-12-vc-favoris-comme-vinted.md`, `historique-vestiaire.md` (7 déc.).
Rien n'a été ajouté : le geste natif existe, il est déjà appris, et refaire un chemin sans nouvelle mesure serait deviner.

## 2. L'observateur : un MODE de l'extension, pas une 2ᵉ extension
**Choix** : le mode « Observer Vinted (10 min) » de l'extension VRM (5.440.3), et pas le zip `VRM-Observateur` :
- il est déjà en LECTURE SEULE (aucune requête, aucun clic, aucune touche ; `audit-observation-vinted` le prouve) ;
- il est déjà relié à SON compte VRM et rangé dans `observation_vinted_{compte}_{navigateur}` que l'app lit : le résultat
  arrive dans l'app sans rien installer de plus (`VRM-Observateur` reste local, sans session : il faudrait un fichier à importer) ;
- il voit les écritures de VRM lui-même (même page), ce qui permet de les ÉCARTER (voir plus bas) au lieu de les confondre.

**Ce qui est fait** (`background.js`, bloc « L'OBSERVATEUR QUI VÉRIFIE LES RECETTES ») :
- les corps de VRM sortis en fonctions, mêmes champs qu'avant : `corpsDemandeFavori`, `corpsOffreFavori` (à côté de
  `corpsReplyFavori`), `corpsBrouillonRepub` (à côté de `corpsCompletion`) ; les portes les appellent ;
- `recettesVrm()` bâtit la recette avec ces VRAIES fonctions ; `comparerRecettes(frise, miens, trace)` compare, étape par étape
  (demande, offre, message ; photo, brouillon, mise en ligne), les NOMS de champs et leurs TYPES de ce que la page a envoyé
  quand LUI a fait le geste, à ceux de VRM ;
- seul un geste ACCEPTÉ par Vinted (2xx) sert de modèle (refusé ⇒ « refusée », jamais « conforme ») ; rien vu ⇒ « pas observée » ;
  une publication directe (formulaire « Vendre », `item_upload/items`) ⇒ « autre chemin » (VRM passe par brouillon puis mise
  en ligne, comme Vintex), jamais jugée ;
- les champs DE L'ANNONCE dans le brouillon sont copiés du formulaire de Vinted : comparés seulement à la dernière trace RÉELLE
  de VRM dans ce Chrome (`vrmTraceRepub`), sinon « pas encore vus » ;
- chaque écriture de VRM pendant une observation est notée aux deux portes (`vintedPageFavori`, `vintedPageRepub` :
  `debutEcritureVrmObs`, méthode + chemin en forme + début/fin, `chrome.storage.local`) et n'est jamais prise pour la sienne ;
- le verdict est rangé dans la ligne (`conformite`) et dans « Enregistrer dans un fichier ». Aucune valeur : des noms de champs
  passés par la règle `<observation-regle>`.
- App (Extension → Observer Vinted) : sous chaque observation, « Publication Vinted · recette conforme ✓ » ou « Messages aux
  favoris · recette différente » + « champ receiver_id : number chez Vinted, string chez VRM » (`phrasesConformite`,
  `src/observationVinted.js`, textes `obs.rc.*` en 5 langues, projection `conf:data->conformite`).

**Pas couvert** : Vestiaire (l'observation de l'extension ne regarde que vinted.fr ; sur Vestiaire, les recettes sont de toute
façon APPRISES de son propre geste, donc conformes par construction).

## 3. Automatisations : ce qui a été relu
- `ext_appareil_*` (pannes de lecture signalées, lecture seule, 14 déc.) : un Chrome en **5.620.0** signale `my_orders` 404
  (connu depuis le 23 nov., traité par la 5.485) et `escrow-orders` acheteur 401 (3 fois) — version ancienne ; installer la
  dernière version suffit. Aucune autre panne signalée par les appareils à jour (5.635, 5.643 : liste vide).
- 392 audits qui touchent l'extension lancés : rouges seulement ceux qui attendaient la montée de version (zip, paquets,
  versions publiées — clone superficiel, réparé par `git fetch --unshallow`) et deux audits lents (`ext-contrat-messages` 204 s,
  `marque-cle-lue` 350 s) qui passent sur `main` quand on leur laisse le temps. Aucun défaut réel d'automatisation trouvé à
  corriger dans ce lot ; rien n'a été inventé. Aucun garde-fou retiré.

## Preuves
- `scripts/audit-observateur-recettes.cjs` : vrai content.js + inject.js (Chromium) + vrai background.js (`_fond-vm.cjs`),
  38 verts. Mutations toutes rouges : `vrm-pris`, `refus-modele`, `sans-types`, `sans-manquants`, `recette-main`,
  `porte-muette`, `sans-verdict`. Sur `main` (5.643) : rouge (les fonctions n'existent pas).
- Voisins verts : `audit-observation-vinted`, `audit-favoris-discretion`, `audit-favoris-par-page`, `audit-messages-achats-plus`,
  `audit-favoris-a-verifier-seul`, `audit-tout-interface`.

## Geste de Julien
Installer **5.649.0** ; VRM → Extension → « Observer Vinted (10 min) » ; publier une annonce par brouillon (ou republier à la
main) et écrire à UN favori lui-même sur vinted.fr ; « Envoyer l'observation » ; lire le verdict sous l'observation.
