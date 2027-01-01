# 1er janvier 2027 — ce que voit un client dans chaque état d'abonnement

Banc neuf : `scripts/bancs/etats-client.cjs` (14 états ; `ETATS`, `TAILLES`, `ECRANS` pour filtrer). Il apprend les sommes en Pro, puis les cherche dans tout le document (texte et attributs) en Gratuit et Starter.

**Défaut trouvé** : en Gratuit, Aujourd'hui et Ventes montraient de vraies sommes (vendu du jour, barres, noms lus à voix haute, « À venir », URSSAF, net par vente, valeur des annonces). Règle de Julien du 23 déc. : « tu peux voir le détail, mais pas la somme ».

**Corrigé**
- `useSommes` (`src/abonnement/ChiffreFerme.jsx`) : cadenas hors offre, rien avant la réponse. Serveur muet : dernière offre lue sur l'appareil (champ `sommes`, oui/non, `src/porteHorsLigne.js`).
- URSSAF et « Clôturer l'année » ne sont plus proposés hors offre (leurs écrans sont fermés).
- Un cadenas n'est plus suivi de « pas lu » ; le cadenas blanc sur blanc du téléphone a disparu.
- Paiement fermé : « Paiement pas encore ouvert. VRM reste gratuit pour l'instant… » ; « 3 jours gratuits » n'est plus promis sur une offre fermée.
- Paramètres à l'ordinateur : les trois offres côte à côte (seuil 760 px au lieu de 820).

**Reste**
- `abonnement-propre.cjs` : section `forfait` (tuiles du 21 déc.) remplacée par les cartes du 26 déc. ; `journee gratuit` par le 23 déc. ; `ventes extension` par le 24 déc. ; `compte neuf` à revoir. `parcours-client.cjs` : Leboncoin et Vestiaire cachés depuis le 30 déc. Aucun de ces bancs n'a été modifié.
- Essai fini : la carte dit « Ton abonnement a pris fin » (données du banc ; à vérifier avec la vraie réponse du serveur).
- Serveur muet sans offre gardée : Aujourd'hui montre des cadenas à un abonné dans la carte du mois.
- Essai gratuit quand le paiement est fermé : le serveur l'accepterait, l'écran ne le propose pas. Décision de Julien.
