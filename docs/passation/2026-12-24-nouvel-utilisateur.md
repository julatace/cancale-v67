# 24 déc. — Le parcours d'un nouvel utilisateur (« rien lu » ≠ 0, ≠ raté)

Revue qualité du parcours d'un compte NEUF (profils vus, aucun dressing, aucune vente, aucun achat, aucun autre site).
Règle : un compte neuf ne voit jamais un « 0 » qui veut dire « pas su », ni une heure de mise à jour qui n'a pas eu lieu,
ni un ✓ sans preuve, ni la même phrase deux fois.

## La cause et la règle
- `src/rienLu.js` : `rienLuDe(captures, autres)` — `true` seulement si les captures Vinted sont LUES et qu'aucune n'est
  un dressing, des ventes ou des achats, ET que Leboncoin, Vestiaire et eBay sont lus et vides ; une seule capture ⇒ `false` ;
  pas encore su ⇒ `undefined`. `useRienLu()` relit au signal `vrm:ext`. `useGesteRienLu()` : extension présente dans CE
  navigateur ⇒ « Ouvrir Vinted », sinon « Brancher l'extension » (Premiers pas).
- `fetchVintedListings` (App.jsx) : `fetchHarvest` rend `null` (aucune ligne = jamais capté) ⇒ le résultat porte `jamais: true`.
  Annonces ne le range plus dans « VRM n'a pas pu lire » (`manque`) : un seul état « Pas encore lu » + son geste, compteurs,
  heure et barre des sites retirés ; quelques comptes jamais lus parmi d'autres ⇒ une ligne au pied (`egalite.jamaisLu.pied`).

## Écrans
- Aujourd'hui (`Aujourdhui.jsx`, `Branche.jsx`, `TeteDroite.jsx`) : `data-v4-rien-lu`, VideV4 « Rien n'est encore lu » +
  LE plein (le premier geste), « Créer » ; plus de « Mis à jour », ni Imprimer à 0, ni tuiles, ni graphiques.
- Argent (`Compta.jsx`, `EtatLecture.jsx`) : même état ; ni « Ouvre Ventes une fois », ni « Ventes en cours de lecture ».
- Premiers pas (`usePremiersPas.js`, `lusDressingVentes`) : l'étape vinted.fr exige un dressing, des ventes ou des achats lus
  (le profil `_profile` seul ne la coche plus).
- Paramètres (`v4-parametres.css`) : l'adresse du compte passe à la ligne. 1512 fenêtre basse (`natif.css`, ≤ 960 px de haut) :
  « Créer une nouvelle annonce » en carré 44 px, jamais coupé.
- Ventes (onglets-v3 V1) : « Coût d'achat · N/M » arrivait après « Imprimer N bordereaux » et le poussait de 86 px : il vient
  dessous quand le bouton est là.

## Preuves
- Banc `scripts/bancs/compte-neuf.cjs` (N1–N7 ; 390 sombre/clair, Samsung 360 × 780, 1512 sombre/clair, et avec données) : vert.
- Code d'avant (98c3eca095) : 39 rouges. Mutations : `_jamais` retiré ⇒ N2 rouge ; `lus: br.lus` ⇒ N4 rouge ; Ventes remis ⇒
  onglets-v3 V1 rouge (0,0210).
- Restent hors lot : onglets-v3 Ventes V8 « 4 ronds » (déjà là avant), 1512-clair V1 0,0004 ; audit-logique-ecrans A2
  (`se.vrac.articleN`, rouge sur la base aussi).
