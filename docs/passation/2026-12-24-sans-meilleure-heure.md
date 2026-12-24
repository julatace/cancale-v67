# 24 déc. 2026 — Vinted sans « meilleure heure » ni « délai de vente par site » (`claude/sans-meilleure-heure-24dec`)

Décision de Julien du 23 déc. (`2026-12-23-demandes-julien.md` §4 et §17) : la « meilleure heure » de publication (eBay et
Vinted), l'écran « délai de vente par site » et toute suggestion « où / quand ça se vend le mieux » sont **retirés — ne jamais
les refaire**. eBay était fait (lot ebay-innov, `audit-sans-meilleure-heure-ebay`), l'extension aussi (train ext 18, audits
`audit-ext-conseils` H7/H8). Ce lot fait l'APP côté Vinted.

## Retiré
- **Programmer** (`src/RepubProgramme.jsx`) : `<MeilleureHeure>` (idée 158 du 14 nov.) et `<ChoixMeilleurMoment>` (« Au meilleur
  moment », ia-trois-idees du 22 déc.). Le champ « date et heure » reste : SON choix.
- **Republier** (`src/natif/ecrans/RepublierPriorite.jsx`, `src/ecrans/AnnoncesEgalite.jsx`) : les « meilleures heures » sous
  chaque compte (`HeuresCompte`, idée 2 de « Les 8 ») et la ligne `vrm_heures_vente` qu'on publiait pour le panneau
  (`useHeuresComptes`). Plus rien ne l'écrit ; l'extension 5.800 ne la lit plus.
- Modules : `src/meilleureHeure/` (4 fichiers), `src/iaConseils/meilleuresHeures.js`, la grille jour × heure de
  `quandTuVends` (ne servait qu'à eux), la `meilleureHeure` de `src/statsVendeur.js` (« Mes chiffres » ne désigne plus d'heure :
  les barres par heure restent, aucune n'est mise en avant).
- « Publier un groupe » (`src/iaConseils/publierGroupe.js`, composant pas rendu à ce jour) : le mode « au meilleur moment » ;
  « étaler » suit la plage préférée seule ; un ancien réglage « meilleur » retombe sur « tout de suite ».
- **Délai de vente par site** : `src/VitesseSites.jsx`, `src/vitesseSites.js`, `src/vitesse-sites.css`, les textes
  `vitesseSites.js` (5 langues) ; plus rendu dans la fiche (App.jsx), « Publier ailleurs », Argent → Statistiques.
  `src/lectureAutresSites.js` reste (Statistiques et le relevé d'Argent la lisent).
- Textes (5 langues) : `mh.*`, `mhc.*`, `ia3.mm.*`, `ia3.pg.mode.meilleur`, `ia3.pg.refus.sans-conseil`, les `ebh.*` morts de
  la « meilleure heure » eBay (sauf `ebh.publie.programme`, encore lu). Styles `.vrm-mh*`, `.n-mhc*`.
- Quoi de neuf : `heures-par-compte` et `vitesse-par-site` retirées ; `ia-trois-conseils` dit « deux conseils » ; nouvelle
  ligne `sans-meilleure-heure`.

## Gardé (à trancher par Julien s'il le veut)
- « Mes chiffres » → Quand tu vends : « Ton meilleur jour : … » (le jour le plus fort est souligné) et « Pays fort » ;
  Statistiques : « Meilleur jour » (record) et la carte « Quand tu vends » (barres neutres). Ce sont des chiffres, pas une
  suggestion d'heure ; non retirés sans sa demande.
- La calculette « Où cette paire te rapporte le plus » (`OuVendre`) : le net de chaque site au même prix, aucune vitesse.
- L'aide de l'extension (`src/aideExtension/aide.js`, question `heures`, recopiée dans `vrm-ui.js`) : côté extension,
  à retirer dans un train d'extension (recopie `audit-ext-conseils --recopie` + nouvelle version).

## Preuve
`scripts/audit-sans-meilleure-heure-ebay.cjs` : sections V (Vinted, app), D (délai par site), L (textes, Quoi de neuf) et
12 mutations nouvelles (chaque morceau remis ⇒ ROUGE). Sur l'arbre d'avant (`d4755cac0`) : 7 rouges (V1, V2, V3, D1, D2,
L1, L2). `audit-ext-conseils` : la section H (règle de l'app) retirée ; à la fusion avec le train ext 18, garder SES H7/H8.
Le banc `repub-programmee.cjs` (panneau) n'est pas touché ici : le train ext 18 le refait (il importait
`src/meilleureHeure/meilleureHeure.js` : rouge tant que ce train n'est pas fusionné).
