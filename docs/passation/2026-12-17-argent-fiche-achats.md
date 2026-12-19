# 17 déc. — Argent, fiche d'un article, Achats, écriture des prix (branche `claude/argent-fiche-achats-17dec`)

Revue « Améliore tout » (captures du jeu « comme Julien », sombre, 390 et 1512). Banc : `scripts/bancs/argent-fiche-achats.cjs`
(27 contrôles ; 23 rouges sur `main` d54d2a71da, 27 verts après).

## La règle des prix (une seule écriture)

- **Partout, un montant s'écrit par `montant()` (`src/format.js`) : avec ses centimes, « 1 467,00 € », « 40,00 € ».** Listes, rangées,
  détails, fiche, détail d'une vente : la même écriture.
- Avant : Argent arrondissait à l'euro au-delà de 1 000 € (`somme`, `centimes: 'jamais'`) ⇒ « 1 467 € » à côté de « 28,00 € » ; la fiche
  (`FichePaire.jsx`) et le détail d'une vente (`Ventes.jsx` `DetailVenteV4`) écrivaient « 40 € ».
- **Grand chiffre (héros)** : le même montant sans le signe « € » (posé à côté, plus petit) — `chiffreHeros` (`ArgentV4.jsx`). Il
  garde ses centimes comme les listes ; il ne les quitterait que si TOUS les héros le faisaient (pas le cas aujourd'hui). Pour ne pas
  être coupé, il rapetisse avec sa colonne (`.n-v4-heros` en `container-type`, `min(64px, 18.5cqi)` : 64 px dès 346 px de large).
- Aucun montant n'a changé : seulement son écriture.
- Pas touché (autres lots ouverts) : le CA d'Aujourd'hui « 181 € » (StatsBranche, #2167) et `eur` d'`AchatsJournee`.

## Argent

- Le « — » d'un bénéfice pas su porte SA raison en clair, visible (`data-arg-raison`), plus sous « Pourquoi ? ».
- **« Ouvre Ventes une fois » après avoir ouvert Ventes : vrai dans le jeu du banc, et vrai chez lui dès qu'un compte n'a pas de ventes
  lues.** `vrm_benefice_jours` (Comptabilite.jsx) n'est PAS publié tant qu'un compte actif est dans `sales.failedUids` ; le jeu « comme
  Julien » a deux comptes sans `harvest_{uid}_sales`. Le consommateur disait donc une fausse raison : il dit maintenant « 2 comptes pas
  lus : ouvre-les sur vinted.fr » (`v4g.pasPublieComptes`), et « Pas encore calculé » sans compte manquant (`v4g.pasCalcule`).
- « sans boutique_runner » (un pseudo brut) ⇒ plus de pseudo. **La phrase « N comptes pas lus : ouvre-les sur vinted.fr » s'écrit UNE fois** (le héros
  du bénéfice), les noms sous « Pourquoi ? » (bulle) ; le vendu partiel dit « une partie pas encore lue », le graphique « Pas encore calculé »,
  plus de « — » seul sous « Ventes finalisées en … ». Les comptes viennent de `venduManque` (App.jsx), qui écarte les comptes exclus ou
  retirés (`compteEcarte`) — banc A7 (une fois) et A8 (compte exclu ni compté ni nommé).
- Année : la rangée « Vendu » comme Mois (`venduA`).
- Le bas de Mois : UNE liste groupée (`v4-argent.css`, fin), « Partager mon mois » dedans (portail dans `[data-arg-partage-slot]`).
- Les pilules Mois · Année · Déclarer à la même hauteur : téléphone (`.n-arg-v4dec` sans 34 px en haut) et ordinateur (la rangée de la
  tête de Statistiques · Déclarer · Factures descend de 40 px, `ordi-sobre.css` §16). #2165 refait Déclarer sans toucher ces lignes.
- La zone du graphique pas calculé garde sa hauteur (CI onglets-v3 V1 « rien ne bouge ») mais devient un panneau, phrase centrée.

## Fiche d'un article

- Photo : rayon 24 (plus une pilule). N° : la plaque seule (`Pourquoi` `plaqueVisible` : la ligne « N° 96 » sans raison n'est plus
  redite ; une ligne « relié par … » reste). « ⋯ » : `IconeV3 points`. Compte du site sur sa propre ligne (plus coupé).
- « Achat — » ouvrait une feuille sans champ : `Feuille.jsx` volait le focus au champ `autoFocus` (son `blur` fermait l'édition). La
  feuille ne prend plus le focus si elle le contient déjà.

## Achats

- Cases du téléphone rondes (rayon 24) comme les pilules de Ventes ; elles restent QUATRE dans la largeur (décision du 13 déc. :
  « des boutons plus petits pour que tout rentre ») — les pilules de Ventes défilent de côté, ce que Julien n'a pas voulu ici.
- Sans photo : la vignette de Ventes (`VignetteV4`, case grise et silhouette).
- Ordinateur : « Contenu pas encore lu » sur sa propre ligne ; « À retirer · 3 » au bord des cartes. La feuille « ⋯ » (#2217) pas touchée.

## Bancs touchés

`fiche-relie` R3 (le N° une fois : plaque OU ligne) ; `onglets-v3` (rayon des cases d'Achats : 24). `argent-graphiques` : les 16 rouges
« aucun montant écrit deux fois » existent déjà sur `main` (ils excluent « 0 € » alors que l'écran écrit « 0,00 € ») — pas de ce lot.
