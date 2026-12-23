# 23 déc. — Quatre gestes de l'extension (ext. 5.778.0, branche `claude/ext-gestes-23dec`)

Julien, 23 déc. (« Les 8 ») : programmer sur 30 jours, tout mettre en pause, annuler, actions groupées.
Partie de `claude/ext-pratique-23dec` (5.775, pas encore servie). Les quatre autres idées (meilleures heures, quoi
republier, venir de Vintex/Bleam, aide dans le panneau) sont un autre lot, et `src/RepubProgramme.jsx` n'est pas touché ici.

| idée | ce qui est fait | où |
|---|---|---|
| 1. Programmer sur 30 jours | `vrmAtelierProg` passe en v2 `{ v:2, slots, journal }` : plusieurs créneaux par compte, jusqu'à 30 jours. Chaque créneau est posé par SON toucher. Refusé quand il est trop loin (`trop`), quand il chevauche un autre créneau du même compte (`chevauche`) ou quand il dépasse le plafond du jour (`jour`, `plafondRepubJourProg`). Gestes Décaler / Annuler / Réessayer, plus un journal. Un créneau manqué ne part jamais en retard au-delà de la règle des 10 min : il est noté « pas parti », avec « Réessayer ». Les créneaux v1 sont repris tels quels. L'ordre coffre → brouillon → suppression → mise en ligne ne change pas. | `atelierProgDecaler`, `atelierProgAnnuler`, `atelierProgRelancer`, `atelierProgDepart`, `creneauRefus` (background.js) ; `atelierProgHtml` (vrm-badge.js) |
| 4. Tout mettre en pause | UN toucher, dans le panneau (le bandeau de la file, sur toute page, et Paramètres → compte) ou dans l'app (À distance, sous « Maintenant », par `peutAgir`, geste `pauseTout`). Plus aucune écriture, sur aucun compte ni aucun site : file, favoris, republication, mises en ligne différées, moteurs, commandes de l'app (`attend: 'pause-tout'`). Les lectures continuent. « Reprendre » ne relance rien sans qu'on le voie : ce qui a été sauté est listé (`f.reprise`) et reste à toucher. Les commandes de l'app qui attendaient reprennent dans leur ordre. L'état vit dans `chrome.storage.local` (`vrmFile.tout`) et l'app le lit dans la présence (`pt`, projeté `data->pt`). | `poserPauseTout`, `pauseToutActive`, `noterSauteePause`, `pauseToutVue` ; `src/agir/PauseTout.jsx` |
| 5. Annuler 10 min | Possible après une baisse de prix, un masquage ou une modification d'annonce, et jamais pour une suppression, un message, une offre ou une mise en ligne. L'annonce est relue avant : si elle est vendue ou a changé depuis, rien n'est touché et c'est dit. Une relecture « pas su » n'annule rien. L'état d'avant est remis par le MÊME chemin (`baisserPrixVinted` en remise, `modifierAnnonceVinted`, `masquerCoeur`), dans les plafonds. Une annulation ne s'annule pas. Le geste est fait depuis le panneau seulement, et l'app le classe comme geste de plateforme. | `noterAnnulable`, `annulerGeste`, `annonceChangee` (`vrmAnnulables`) |
| 6. Actions groupées | Elles existaient déjà (17 déc.) : baisser, masquer, démasquer, avec une seule confirmation et un plancher par annonce, sans aucune suppression. Ajouté : le plafond est DIT avant « Lancer » (« Au moins 155 attendront l'heure suivante (45 par heure et par compte) »), calculé avec la cadence de chaque compte moins la réserve de 5. | `attentePlafond` (src/agir/groupees.js), `ActionsGroupees.jsx` |

Garde-fous inchangés : `garde`/`gardeStricte`, 50 actions/h, une requête à la fois, la pause 429/403, et aucune suppression automatique.

## Preuves
- Audits :
  - `audit-ext-gestes` (nouveau, il exécute le vrai `background.js`) : 37 verts. `--prouve` met ses 16 mutations au rouge. Il est rouge aussi sur le code d'avant.
  - `audit-repub-programmee` : 25 verts, `--prouve` 11/11.
  - Aussi verts : `audit-republier-programme`, `audit-file-actions`, `audit-a-distance`, `audit-actions-groupees` (E1–E4 et 3 mutations), `audit-coherence`, `audit-agir-si-connecte`, `audit-actions-app`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-extension-zip` et `audit-web-store`.
- Bancs :
  - `pause-tout-app` (nouveau) : 26 verts, à 390 et 1512, en clair et en sombre.
  - `actions-groupees` : 74 verts (le G6 « plafond dit » est ajouté).
  - `budget-vitesse` : 120 dans le budget.
  - Les captures ont été regardées.
- Déjà rouge sur la base 5.775, pas touché ici : dans `audit-extension-navigateurs`, « la fenêtre de l'icône charge la compat avant popup.js » (Firefox, Safari).

## Version
5.778.0 : `CODE_VERSION`, le manifeste, `EXT_ATTENDUE`, `extension-version.json`, lbc-inject/relay et les zips (zip, Web Store, Orion, Kops).
Capacités `repub30j`, `pausetout` et `annulergeste` dans `EXT_CAPACITES`.

Geste de Julien : installer la 5.778 une fois servie.
