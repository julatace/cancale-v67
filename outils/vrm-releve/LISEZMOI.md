# VRM Relevé — test : outil de relevé, à part de l'extension VRM (4 déc.)

Julien : « on doit tout pouvoir lire mais ne fais pas ça dans l'extension de base, fais-en une en plus, c'est simplement
pour que tu aies des infos ». L'extension VRM (`vinted-sync-extension/`) et l'app ne sont PAS touchées. Pas dans
`public/`, pas servie par le site.

- **Ce qu'elle note** : la FORME de ce que les pages de vinted.fr, leboncoin.fr et vestiairecollective.com (et leurs
  sous-domaines) reçoivent en JSON — fetch et XHR — : méthode, hôte, chemin (`:id`, `:x`), noms des paramètres, statuts,
  type, clés, types des feuilles, longueur des listes, première et dernière vue ; et la forme des données embarquées de
  chaque page ouverte (`__NEXT_DATA__`, `<script type="application/json">`, `ld+json` ; pour `self.__next_f` et
  `window.__…STATE__`, leur taille seulement). Regroupé par site et par chemin.
- **Jamais une valeur** : ni nom, adresse, e-mail, IBAN, message, montant, identifiant. La règle (`regle.js`, recopiée
  telle quelle dans `page.js`) est appliquée dans la page, puis rejouée par le fond sur ce qui arrive.
- **Ce qu'elle ne fait jamais** : aucune requête, aucun clic. `fetch` et `XMLHttpRequest` sont enveloppés en appelant
  toujours ce qui était là avant (l'extension VRM continue de recevoir ses réponses) et lus sur une copie. Aucun en-tête
  (ni Authorization, ni cookie) n'est lu.
- **Où** : `chrome.storage.local` de l'extension (400 chemins et 200 pages par site au plus). Rien ne part sur le réseau.
- **Fenêtre** : compteur par site, « Tout effacer », « Exporter le relevé » (un fichier JSON daté), « Aide » (5 lignes).
- **Permissions** : `storage` et les trois sites.

Fabriquer le zip (un seul dossier `vrm-releve/` à la racine ; il ne monte jamais dans le dépôt) :

    outils/vrm-releve/pack.sh /chemin/vers/vrm-releve.zip

Banc : `node scripts/bancs/vrm-releve.cjs` (les deux extensions chargées ensemble ; `--mutation ?` pour les mutations).
