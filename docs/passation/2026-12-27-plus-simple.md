# 27 déc. (v18) — L'extension et l'application, plus simples

Demande de Julien : « Il faut que tout soit plus facile d'accès, beaucoup plus simple d'utilisation, plus compréhensible. »
Parcouru comme un vendeur qui installe VRM aujourd'hui (jamais lu · lu et vide · plein), 1440 et 390, données inventées.

- **États vides** (`vide12`, `pasLu12`, `ko12` dans `vrm-badge.js`, bloc `<simple-regle>`) : ce qui se passe, une phrase, le bouton utile.
  Trois états jamais confondus : pas encore lu (« Lire maintenant » = `relire11`, le bouton « Mis à jour »), pas pu lire (« Réessayer »), rien.
- **Chercher** (Ctrl K, colonne ; loupe au téléphone) : pages, réglages, articles, ventes, messages, questions — dans ce qui est DÉJÀ lu.
- **« ? »** de chaque page : à quoi elle sert, son premier geste, le mot difficile. Fermé d'office, posé par-dessus.
- **Premiers pas** : trois étapes (compte VRM, Vinted, annonces LUES) ; republication d'essai et rythme viennent « ensuite, si tu veux ».
  Un fond qui n'a pas répondu est redemandé (avant : la carte ne revenait pas de la session).
- **Raccourcis** (`data-vers12`) : un nombre de l'Accueil ouvre SA liste filtrée ; nombres sur Messages et Achats.
- **Paramètres** : une phrase par réglage, deux colonnes à l'ordinateur.
- Preuve : `scripts/audit-v18-simple.cjs --prouve` (11 mutations) ; captures : `vue-ext.cjs` avec `NEUF=lire|vide`, `PAS=vrm,vinted`, `TAPE='[Control+k]|colis'`.
- Aucune règle de calcul, aucun garde-fou, aucune requête à Vinted ajoutés.
