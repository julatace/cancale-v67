# 17 déc. 2026 — Favoris dans l'app, automatismes clairs

Julien : « Messages favoris : je veux que ce soit beaucoup mieux dans l'application, sur téléphone et sur ordi,
qu'on puisse voir absolument tout depuis l'application. On doit pouvoir mieux sélectionner pour envoyer des
messages aux favoris. Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées,
parce que là honnêtement on ne comprend pas forcément. »
Puis (consigne pour tous les écrans) : « de beaux interrupteurs, un bel accompagnement, de bonnes explications, pas
trop de texte, pouvoir tout contrôler soi-même, intuitif et clair, inspire-toi d'Apple et de l'app actuelle. »

Deux lots, deux PR :
- **A — `claude/favoris-app-17dec`** : le centre des favoris (Messages → Favoris, `?tab=favoris`).
- **B — `claude/automatismes-clairs-17dec`** : l'écran « Automatismes » (`?tab=automatisations`).

## 1. Inventaire : ce qu'il y avait (origin/main 0628e1f1e)

### Favoris (`src/favorisPilote/PiloteFavoris.jsx`, monté par `FavorisDansExtension`, `src/ecrans/Comptabilite.jsx`)
- **Téléphone (v4)** : deux cases (« Cette semaine », « Écrits »), une liste des favoris Vinted (pseudo, article,
  pastille d'état), une case par favori jamais contacté, « Envoyer » + une confirmation (`askConfirm`), le « ⋯ » (modèles,
  réglages du panneau).
- **Ordinateur** : un TABLEAU (`FavorisTableau.jsx`, 7 déc.) — Statut Traitée / Non traitée, « Choisir une action ▾ →
  Répondre aux favoris · N ».
- La file en direct (n/N envoyés, pause de Vinted et son heure de reprise, Pause / Reprendre / Tout arrêter / Relancer).
- **Vestiaire, Leboncoin, eBay** : rien dans cet écran (Vestiaire a son écran, les nombres de favoris Leboncoin/eBay
  vivaient dans Annonces).

### Automatismes (`src/automatisations/EcranAutomatismes.jsx`, 12 déc.)
- Quatre lignes (Favoris, Offres, Baisse de prix, Après la vente) avec « Allumé / Éteint / — », et UN bouton « Régler
  dans l'extension ». Aucun interrupteur dans l'app, aucun chiffre, aucune idée de ce que ça ferait.

## 2. Ce qui était confus (lu dans le code et les captures des bancs)

1. **On ne voyait pas tout** : l'offre faite et son résultat n'étaient nulle part ; la raison d'un « Pas parti » était
   une pastille de 2 mots, sans le geste à faire ; l'heure du prochain message en file n'était pas dite par personne.
2. **Les autres sites absents** : « 5 j'aime sur Vestiaire », « 4 observateurs sur eBay » se lisaient ailleurs ; rien ne
   disait que Leboncoin et eBay ne donnent pas QUI.
3. **Choisir était pauvre** : ni filtre (site, compte, article, depuis quand, déjà écrit, prix), ni « Tout sélectionner »
   dans un filtre, ni « choisir tout un article » ; la borne de 15 se découvrait au refus de l'extension.
4. **Envoyer à l'aveugle** : la confirmation disait « Envoyer à 3 favoris ? » sans dire l'offre qui partirait (ni
   qu'elle serait REMONTÉE au prix mini), ni le rythme, ni combien de temps ça prendrait.
5. **Deux mondes** : un tableau à l'ordinateur, une liste au téléphone, deux vocabulaires (« Traitée » / « Déjà
   contacté »).
6. **Automatismes** : un état sans chiffres ni conséquence (« Allumé » — et alors ?), pour le changer il fallait le
   panneau de l'extension ; aucune garde dite (plancher, plafonds), aucun journal de ce qu'ils ont fait.

## 3. Lot A — le centre des favoris (fait)

Fichiers : `src/favorisPilote/centre.js` (la règle pure), `Centre.jsx` (la vue), `FeuilleEcrire.jsx` (la feuille),
`PiloteFavoris.jsx` (le contenant, les mêmes lectures qu'avant + `favoris_reponses_*`, `vc_aimes`, les annonces
Leboncoin/eBay par `lireAnnoncesEgalite`), `pilote.css` (section « LE CENTRE DES FAVORIS »), `src/i18n/langues/*/favorisCentre.js`.

- **Tout voir, par personne** : qui (pseudo), quand (il y a 3 h), l'article (photo, N°, prix), le message — « Envoyé ·
  14:05 » (seulement RELU, en vert), « En file · vers 14:20 », « Pas parti » + pourquoi + LE geste, « Déjà contacté »,
  « Jamais écrit » —, l'offre (faite / prévue) et son résultat (offre acceptée, contre-offre, réponse ; lus dans
  `favoris_reponses_*`), sinon « — » et « Pourquoi ? ».
- **Par article** (segment Personnes / Articles) : ses personnes et « Choisir les N à écrire ».
- **Les quatre sites** : Vinted en personnes ; Vestiaire en NOMBRES (« qui » reste dans le navigateur, `vc_aimes`) ;
  Leboncoin et eBay : le nombre lu et « pas fourni par Leboncoin / eBay » ; pas lu ⇒ « — » + « pas lu », jamais 0.
- **Choisir comme Mail** : filtres site, compte, article, depuis (24 h, 7 j, 30 j), déjà écrit ou non, prix de–à ;
  « Tout sélectionner » DANS le filtre (15 au plus, le reste dit : « 25 laissés pour le prochain envoi ») ; par personne
  ou par article ; le compte toujours visible (« 5 choisis sur 15 »). Un seul compte vendeur par envoi (comme la file).
- **La feuille « Écrire à N »** : le message (modèles réglés ou un texte avec {pseudo} {article} {prix}, vérifié comme
  l'extension), l'offre (celle de ses réglages, ou 5/10/15/20 % — qui devient SON réglage, dit), l'offre de CHAQUE
  personne — remontée au prix mini / achat + 10 %, ou « ne part pas » si le plancher atteint le prix —, le rythme en
  mots (« 1 message toutes les 20 à 60 s », « environ 13 min pour 15 », « 15 par heure au plus »), « Pourquoi ? ».
- **Envoyer** dépose LA commande `favoris` existante (file serveur, `peutAgir`, l'extension) ; la feuille vaut la
  confirmation (`confirme: true`). Rien ne change dans les plafonds, le rythme, les gardes, l'extension.
- **Ordinateur (≥ 1100)** : trois volets — filtres | liste | détail (la barre « N choisis · Écrire » en tête du détail).
  **Téléphone** : la liste, « Filtres » en feuille, le détail en feuille, la barre de sélection fixée au-dessus des onglets.
- Le tableau d'ordinateur (`FavorisTableau.jsx`) n'est plus rendu (fichier gardé : `audit-pluriels-croises` le lit).

Limites dites :
- L'offre de la feuille ne peut être que celle de ses réglages ou un % qui DEVIENT son réglage (`taux` de la commande
  réécrit le réglage du compte) ; « sans offre » n'existe que si aucune offre n'est réglée. Changer ça touche l'extension.
- 15 personnes par envoi (la carte de la file, `FAVORIS_CARTE_MAX`) : la feuille le dit, ne le contourne pas.

Preuves :
- `node scripts/audit-favoris-centre.cjs --mutation` : exécute le VRAI `background.js` (`_fond-vm.cjs`) — l'offre
  dite = `offreFavoriDetail` (4 000 cas), jamais sous le plancher (extension ET feuille), plancher = `plancherBaisse`,
  temps = `estimerFinSerie`, bornes inchangées (15, 15/h, 50/h, 20–60 s, 2–4 min, 15 s) ; 7 mutations ⇒ rouge.
  Rouge sur origin/main (la règle n'existe pas : import impossible) et sous mutation.
- `node scripts/bancs/favoris-centre.cjs` (390 tactile et 1512, clair et sombre) : sites mêlés, trois volets, détail,
  filtres, tout sélectionner, feuille (rythme, offre remontée, sous le plancher ⇒ ne part pas), UNE commande ; 500
  favoris, 0 favori, pause 429/403, borne de 15, pas d'extension. `--prouve` : mutations du build (borne, plancher).

## 4. Lot B — automatismes clairs

Livré à part : PR #2157 (`claude/automatismes-clairs-17dec`), récit `docs/passation/2026-12-17-automatismes-clairs.md`.
