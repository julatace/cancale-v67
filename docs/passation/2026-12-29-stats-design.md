# 29 déc. 2026 · Statistiques et Argent : passe de design (lot v18-statsdesign)

Julien : « pas mal, inspiré des gros CRM comme je l'ai demandé, mais tu peux faire mieux en design, améliore tout ».
Passe de DESIGN seule : aucun calcul, aucune règle, aucun chiffre changé (bancs `stats-boutons-app`, `graphes`, audits
`audit-graphes`, `audit-gestion-egalite`, `audit-courbes-points` verts avant ET après, mêmes valeurs).

Ce qui a changé (références : Stripe, Linear, Mercury) :
- **Bulle de valeur** (`Bulle`, `src/graphes/pieces.jsx`) : survol ou toucher d'une courbe ⇒ la valeur EXACTE au point, à côté du viseur
  (Courbe cumulée, Points : comparer, colonnes, reçu, « Vendu et reçu » d'Argent). Même source que la ligne de lecture de l'en-tête,
  `aria-hidden` (l'en-tête `aria-live` la dit), posée en absolu dans la zone (aucune hauteur ne bouge, G3).
- **Grille clairsemée** (`AxeY`) : au-delà de 4 graduations, une sur deux depuis la base ; filets pointillés, la base pleine.
- **Période en étiquette** (`Couv`) : la couverture garde SON texte (« 888 ventes · … · Depuis le début », le séparateur reste dans le
  DOM), la période (posée par `avecPeriode`, `d.periode`) se dessine en étiquette à part.
- **Cartes** : rayon 12, nuit une marche au-dessus de la page (`--gx-carte` #131316), ombre douce au survol ; nom 13/500, chiffre
  en affiche (tnum, -0,035 em) ; squelette qui respire pendant la lecture ; entrée en fondu + 6 px, en cascade sur les 6 premières,
  fondu seul si le mouvement est réduit.
- **Quatre carrés d'Argent** (`src/argent/quatre.css`) : mêmes cartes ; chiffres alignés sur une ligne ; « ▲ % » en pastille verte
  (hausse seule) qui ne sort jamais du carré ; « pas de comparaison » garde sa place, invisible (audit P11 inchangé).
- Petites courbes de la liste plus calmes (aire 7 %, barres au repos gris-teal sourd `#24484B` la nuit).

Pas fait : la vue Statistiques de l'extension (`vrm-gestion.js`) — son CSS est dans le fichier de l'extension ; la toucher exige
une nouvelle version + zip (CLAUDE.md §6) en même temps que la branche 5.818/5.819 : laissée au train d'extension.
Captures : `docs/design/avant-apres/statistiques-*.jpg`, `argent-annee-*.jpg` (base INVENTÉE des bancs).
