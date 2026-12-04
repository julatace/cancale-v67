# VRM Relevé — outil de relevé, à part de l'extension VRM (4 déc.)

Julien : « on doit tout pouvoir lire mais ne fais pas ça dans l'extension de base, fais-en une en plus, c'est simplement
pour que tu aies des infos ». L'extension VRM (`vinted-sync-extension/`) et l'app ne sont PAS touchées.

- **Ce qu'elle garde** : tout ce que les pages de vinted.fr, leboncoin.fr et vestiairecollective.com (et leurs
  sous-domaines) reçoivent en JSON — fetch et XHR —, corps complet, avec méthode, adresse complète, statut, type, date ;
  et les données embarquées de chaque page ouverte (`__NEXT_DATA__`, `<script type="application/json">`, `ld+json`,
  `self.__next_f`, `window.__…STATE__`). Regroupé par site.
- **Ce qu'elle ne fait jamais** : aucune requête, aucun clic. `fetch` et `XMLHttpRequest` sont enveloppés en appelant
  toujours ce qui était là avant (l'extension VRM continue de recevoir ses réponses) et lus sur une copie. Aucun en-tête
  (ni Authorization, ni cookie) n'est lu ni gardé.
- **Bornes** : 50 Mo au total (au-delà, refusé et compté dans la fenêtre) ; un corps de plus de 2 Mo est tronqué
  (`tronque: true`, `tailleOrigine`).
- **Où** : la base IndexedDB de l'extension, dans le navigateur. Rien ne part sur le réseau.
- **Fenêtre** : compteur par site, « Tout effacer », « Télécharger le relevé » (un fichier JSON daté par site).
- **Permissions** : `storage`, `downloads`, et les trois sites.

Fabriquer le zip (un seul dossier `vrm-releve/` à la racine ; il ne monte jamais dans le dépôt) :

    outils/vrm-releve/pack.sh /chemin/vers/vrm-releve.zip

Banc : `node scripts/bancs/vrm-releve.cjs` (les deux extensions chargées ensemble ; `--mutation ?` pour les mutations).
