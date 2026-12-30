# 30 déc. 2026 — Achats : six onglets, une rangée pour tout (sauf À retirer)

Julien, maquette approuvée (« ok applique tout ») : « un design pour tout, et arrête de le changer 50 000 fois », « un colis par ligne,
toutes les informations sur cette ligne », « pas de gros blocs », « il y a pas de retiré juste », « enlève Tout », « pourquoi les photos
sont grisées ». Maquettes : `achats-maquette-390-{clair,sombre}.png` (bloc-notes de la session, pas dans le dépôt).

## Ce qui change
- **Onglets** (`src/achats/ongletsAchats.js` `ONGLETS_ACHATS`, téléphone et ordinateur, et l'extension `vrm-badge.js`) :
  En livraison · À retirer · À valider · Vente finalisée · Retour / litige · Annulé. **Plus de « Tous », plus de « Retirés ».**
- Un achat « retiré » : fini ⇒ Vente finalisée ; retiré depuis plus de 21 j sans validation ⇒ « Sûrement finalisés · à relire »
  (dans Vente finalisée) ; coché « retiré » sans achat relié ⇒ À valider (avec « Remettre à retirer »).
- **Retour / litige** : seulement les litiges OUVERTS. Un remboursement PROUVÉ (`etapeRetour` = `rembourse`, lu sur la carte ou le
  reparti) va dans **Annulé** (`partagerRetours`). Jamais déduit d'une absence.
- **Une rangée** (`src/natif/ecrans/RangeeAchat.jsx`, `rangee-achat.css`) : photo 48 px en couleur (deux vignettes pour un lot), titre ·
  taille, logo du transporteur (`marqueDuTransporteur`) · point relais en petit · N°, à droite l'état et la date. ~68 px, liste groupée
  à filets. Mêmes champs : `champsRangee` (AchatsV3.jsx), `CarteRetour` (RetoursUnis.jsx). À l'ordinateur aussi (plus de tableau).
- **À retirer** garde SES cartes (blocPoints, GroupesPrets, au-point) : rien touché.
- **Photos grises** : la cause était `achats-tel.css:109` — `.apt-en-route .apt-photo img { filter: grayscale(1) brightness(.82) }`
  sur `CarteEnRoute`. Retirée ; la rangée force `filter:none; opacity:1`.
- « Retraits par jour » n'est plus rendu dans Achats (le composant `RetraitsJours.jsx` reste).
- Lot acheté : chaque case montre le titre et la taille de SON article (`suiviLot` porte `taille`, lue sur la fiche : `e.size`).

## Preuves
- `scripts/audit-achats-six-onglets.cjs` : un achat inventé par état (payé, en route, au point, livré, retiré récent/ancien, finalisé,
  litige ouvert, remboursé, annulé), chacun dans UN onglet ; rouge sur l'arbre d'avant (`--racine`, 17 rouges) et par mutation
  (`--mutation rembourse|retires|gris|lot`).
- `scripts/bancs/rangee-achat-seule.cjs` : le vrai composant + les vrais jetons, 390/1512 clair/sombre (léger, sans build).
- `scripts/bancs/achats-une-rangee.cjs` : l'écran entier (six onglets, que des `[data-ra]`, photos en couleur ; `AVANT=1` + `SORTIE`
  pour comparer le contenu d'À retirer avec l'arbre d'avant).
- Audits mis à la décision : onglets-achats, v18-achats-iphone, retours-onglet-carte, cases-achats-ventes, achats-telephone, ext-5811,
  colis-vrais, kops-achats ; banc v18-achats-iphone.

## Reste
- L'extension n'a PAS changé de version (le coordinateur l'emballe). Le « remboursé ⇒ Annulé » de l'extension dépend de la case que
  `background.js` donne (non modifié).
