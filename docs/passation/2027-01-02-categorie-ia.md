# La catégorie se choisit seule (2 janv. 2027)

Julien : « Ça me demande de trouver la catégorie. Donc ce n'est pas à moi de faire ça. […] c'est à l'intelligence artificielle de tout faire. »

**Ce qu'il a vu** : panneau → « Publier les brouillons ». `publierBrouillon` (background.js) rendait « Vinted refuserait ce brouillon : il manque la catégorie. Choisis dans VRM… » : un brouillon Vinted sans catégorie n'avait que les catégories de ses propres annonces à proposer, et s'arrêtait là.

**Tout ce qui bloquait sur la catégorie** : le brouillon ou la republication sans catégorie · une catégorie refusée par Vinted · une fiche sans catégorie, ou dont le chemin n'est plus dans la liste · la file « à choisir » (jamais réveillée) · la liste de Vinted pas lue, dite comme une question · l'IA et les règles en désaccord (nouvel article, série) · vers eBay, deux familles différentes.

**La règle** : `src/publier/categorieSeule.js` (recopiée dans l'extension par `scripts/recopier-gardes-extension.cjs`). IA en ligne si son offre l'ouvre (le serveur décide) → IA de Chrome prête → mots, marque, taille, ses annonces passées → la feuille la plus proche. Toujours une feuille réelle, « à vérifier ». Sa catégorie ne bouge jamais ; le prix non plus.

- **Extension** (`<categorie-seule-regle>`) : brouillons, republication, dépôt, file, panneau. Une tâche bloquée sur la catégorie repart seule (accord, compte et heure gardés). Liste pas lue ⇒ rien ne part, le geste est dit, et le brouillon confirmé repart seul (10 min entre deux essais, 8 au plus, 24 h).
- **App** (`src/publier/categorieSeuleApp.js`) : nouvel article, série, Republier (VRM répond), fiches bloquées complétées à l'ouverture de « En attente ».
- **Vers eBay automatique** : la mieux notée des catégories d'eBay est prise, « la plus proche » au journal (un toucher la change). Ceci remplace « familles différentes ⇒ une question » du 1er janvier. Les anciennes questions qui portaient des propositions repartent.

**Ce qui reste une question** : eBay n'a aucune catégorie à proposer (rien à inventer).
**Exception gardée** : une annonce EN LIGNE relue sans catégorie (`<copie-pure-regle>`) est une lecture ratée ; rien n'est supprimé.

Preuve : `scripts/audit-categorie-seule.cjs` (9 rouges avant, 23 verts après, 5 mutations). Modifiés : `audit-annonce-vinted` E2, E2b, E5 ; `audit-vinted-vers-ebay` H1 à H3.
**Geste de Julien** : installer la prochaine version de l'extension.
