# 14 déc. 2026 — Onglets par site : la rangée des sites se touche et filtre partout

Julien : « je veux que tu fasses pour les onglets Vinted, Leboncoin, eBay et Vestiaire Collective […] là on ne peut pas
cliquer sur les onglets, ça ne marche pas… des personnes peuvent utiliser que pour Vinted » ; puis « l'utilisateur choisit
de trier les onglets par app ou non (Annonces, Ventes… en général), et ce choix ne doit pas casser les liens entre les
annonces du même article sur plusieurs plateformes ».

## Ce qui était mesuré sur `main` (744b5ab, base inventée 4 sites)

- **Téléphone, Annonces et Ventes (À envoyer / En route)** : AUCUNE rangée de sites. La v4 du 9 déc. l'avait rangée dans la
  feuille Filtres (Annonces) et dans « ⋯ » (Ventes) — invisible.
- **Ordinateur, Ventes** : la rangée naissait avec Leboncoin · Vestiaire · eBay, puis « Vinted » s'insérait devant à la lecture
  de Vinted : chaque pilule glissait d'un cran sous le doigt. Un clic sur eBay choisissait **Vestiaire**, sur Leboncoin
  **Vinted** (sonde au clic réel : `ebay ⇒ data-fp-choix=vestiaire`). C'est le « on ne peut pas cliquer ».
- Annonces, Achats, Colis, Messages, Stock à l'ordinateur : la rangée filtrait déjà (banc filtre-plateformes).

## Ce qui change

- `src/natif/ecrans/Annonces.jsx` : la rangée `BarreSitesComptes` (la même qu'à l'ordinateur) en haut de la page v4 au téléphone.
- `src/natif/ecrans/Ventes.jsx` : la rangée en haut de la page v4 au téléphone (retirée de « ⋯ ») ; la base de la rangée attend
  la lecture de Vinted (`E.lu`) — un site « pas lu » ne fait pas attendre.
- `src/natif/FiltrePlateformes.jsx` : un seul site lu ⇒ sa pilule seule, jamais « Tous les sites » qui redit le même nombre
  (vendeur Vinted seul) ; `useRangement`/`poserRangement` ; en « Tout ensemble » la rangée ne garde que « Comptes ».
- `src/filtrePlateforme.js` : `lireRangement`/`ecrireRangement` (`vrm_onglets_rangement`, cet appareil, 'site' par défaut).
- Paramètres → Apparence → Écrans : interrupteur « Ranger les onglets par site » (`onglets-par-site`, lien profond
  `?tab=settings&reglage=onglets-par-site`). « Tout ensemble » : chaque liste montre tout ; le choix retenu PAR ÉCRAN est
  gardé et revient avec « Ranger par site ». Aucune donnée touchée : les pastilles de site de chaque carte et l'identité d'une
  paire (N°, annonce, photo, §5) ne dépendent pas de ce réglage — un article sur Vinted et Leboncoin reste UNE carte à deux logos.
- Le choix de site reste retenu par écran (`vrm_filtre_plateformes`, inchangé).

## Preuve

`scripts/bancs/onglets-sites.cjs` (390 tactile et 1512, clair et sombre) : touche chaque pilule à son centre (souris / doigt
réels), vérifie `elementFromPoint`, `data-fp-choix`, que la liste ne montre plus que ce site et qu'elle a changé ; rien ne glisse
sous le doigt 4 s après l'arrivée ; choix par écran ; vendeur Vinted seul ; « Tout ensemble » (total = « Tous les sites »,
choix retenu ignoré puis rendu) ; l'interrupteur de Paramètres. Rouge sur le build de `main` (voir la PR).

## Pas fait / à suivre

- Argent n'a pas de rangée de sites (il a « Comptes » et la répartition par site) : pas touché.
- Le réglage est par appareil (comme le choix par écran), pas synchronisé au compte.

## Résultats

- `onglets-sites.cjs` sur cette branche : 390 (clair + sombre) 107 verts / 0 rouge ; 1512 (clair + sombre) 143 verts (le seul rouge
  d'un passage, Colis S4 sous une île de notification, est jugé depuis au critère du doigt : vert).
- Sur le build de `main` : 22 rouges (S1 téléphone, S4 Ventes ordinateur `leboncoin→vinted`, S6, S7, S8).
- `onglets-v3.cjs` (Ventes, Annonces, Achats ; 390 clair/sombre, 1512 sombre) : 0 défaut. V12 traverse désormais un bouton
  (« Imprimer N bordereaux », blanc en sombre par dessin) : il n'est pas le fond de la page — la rangée ajoutée l'avait
  amené sous le point de mesure. La rangée du téléphone prend 6 px de plus que ses 16 (gouttière v4 de 22, V10).
