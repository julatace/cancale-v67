# 18 déc. 2026 — Identité des sites, direction A « Enseigne » : les cases ne sont plus vides

Branche `claude/identite-sites-a-18dec`. Directions B et C abandonnées (choix de la direction A).

## Le défaut
Dans la direction A, le nombre d'Annonces monte dans l'enseigne : la case Annonces restait vide, et la case
Achats n'avait qu'un nombre seul.

## Ce qui est livré
- Case **Annonces** : les 3 dernières photos des annonces LUES (Vinted : la lecture du dressing,
  `fetchVintedListings({harvestOnly:true})` ; Leboncoin : `lbcListingsSession` filtrée par `annonceLbcEnVente`).
  Pendant la lecture : 3 carrés gris. Rien lu ou aucune photo : « Voir la liste ». Aucune autre source.
- Case **Achats** : son nombre reste ; une pile de 3 vignettes en haut à droite. Des achats sont au point
  relais : ceux-là ; sinon les derniers achats (non annulés, triés par `tsCommande`).
- Nombre « pas su » : « — » et sa raison sur la case (`data-esc-raison`) : « Touche pour relire » (ventes, achats), sinon « Pas encore lu » ; banc I8d (rouge sur e2d8d04).
- Les règles sont dans `src/ecrans/espaceNombres.js` (`apercuPhotos`, `pileAchats`) : seulement des https, 3 au
  plus, sans doublon ; `null` = pas su, `[]` = lu sans photo.
- La hauteur de l'enseigne est réservée (172 px), et des clés React séparent l'attente des photos : aucun saut
  de mise en page.

## Preuves
- `scripts/bancs/identite-sites.cjs` I8/I8b/I8c (aucune case vide, 3 photos, Achats nombre ou « — » +
  raison) : rouge sur `9a24533b38`, 62 OK à 390 et 1512.
- `scripts/audit-espace-carre.cjs` E25-E26, `--prouve` 16/16 mutations prises.
- `espace-site-carre` : restent K0 (lbc/vide) et K16 (silhouette de #2212), qui existaient avant et ne
  viennent pas de ce lot.

Geste de Julien : aucun.
