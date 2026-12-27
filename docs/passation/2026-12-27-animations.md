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

## Où ça en est (27 déc. au soir, travail enregistré en cours de route)
- **Fait** : l'onglet, le catalogue, les scènes, l'audit (14 mutations rouges), le banc, la feuille de style du début, la nouveauté du propriétaire.
- **Vu sur captures, avant et après** (390 px, sombre) : 21 moments du début, sans erreur et sans aucune écriture.
- **Reste à faire** : regarder les autres scènes (extension, quotidien, films, éteintes), puis 1440 px et le mode clair ; faire tourner le banc
  `VUES=onglet` à 1440 (A4, A6, A7) ; relancer `audit-traduction` et `audit-article-pas-paire` (coupés par le temps, machine chargée) ;
  un vrai `vite build` (tué trois fois faute de mémoire : les captures viennent d'un assemblage esbuild, hors du dépôt).
- **Rouge d'avant, pas de ce lot** : `audit-pas-a-confirmer` (`vrm-ui.js`, « Son prix est à confirmer »).
- Pas repris : la page d'accueil publique et l'inscription (déjà noires), les films de `src/demos/`, les visites de l'extension.
