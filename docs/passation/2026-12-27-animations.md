# 27 déc. — Administration → « Animations », et le style des moments du début

Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur ». Puis : « beaucoup plus
belles et raccord avec la nouvelle application, c'est resté sur l'ancien design ».

- **Le catalogue** : `src/admin/animations/catalogue.js`, dans l'ordre d'un nouveau, puis l'extension, le quotidien, les films, les éteintes.
  Une animation du début ajoutée sans sa ligne ⇒ `audit-v18-animations` rouge (ou sa raison dans `HORS_CATALOGUE`).
- **« Voir »** ouvre un cadre `/apercu-nouveau?anim=<id>&theme=…&appareil=…` : le bac à sable de `src/modeExemple.js` (stockage en mémoire, base
  et `/api` répondus sur place, extension coupée) est posé AVANT tout module, puis `Scenes.jsx` monte le VRAI composant avec des `deps`
  factices, ou la vraie app et son vrai événement. Rien n'est écrit, quel que soit le bouton touché. `donnees=exemple` : la base inventée.
- **L'extension** : `vrm-visite.js`, `vrm-ui.js` (l'île) et `vrm-bilan.js` sont joués tels quels, avec un faux `chrome`
  (`fichiersExtension.js`). Les quatre autres disent où les revoir : ils ont besoin d'une vraie page Vinted.
- **Le style** : UNE feuille, `src/design/debut.css` (couche `vrm-ordi`), chargée par les composants du début, jamais avec l'app. Noir, cadres
  carrés d'1 px, teal pour ce qui avance, 200 à 300 ms, ni ombre, ni dégradé, ni rebond. Le guide « Bien démarrer » (parti avec l'app) porte
  les mêmes règles dans `accompagnement.css`. « Aujourd'hui » n'est pas touché.
- **Preuves** : `scripts/audit-v18-animations.cjs --mutation`, banc `scripts/bancs/administration-animations.cjs` (joue chaque ligne, 390 et 1440 :
  aucune écriture réseau, stockage identique avant/après).
