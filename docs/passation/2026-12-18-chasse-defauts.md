# Chasse aux défauts — 18 déc. 2026 (`claude/chasse-defauts-18dec`)

Julien (18 déc.) : « trouve d'autres choses à améliorer : un bouton pas beau, des bugs visuels, des choses pas accessibles
facilement » ; puis : « des incohérences, deux boutons qui font la même chose, qui ne sont pas au même endroit ».

## Méthode
Le `dist/` de `origin/main` rendu « comme Julien » (`scripts/bancs/_comme-julien.cjs`, données inventées) : 32 écrans à 390
tactile sombre, 10 à 390 clair et 10 à 1512 sombre, chaque capture regardée, plus des mesures dans la page (cibles,
contraste, débordements, chevauchements, « n/d »). Le script de balayage et le rapport complet (classé par gravité, avec le
tableau « geste → où il est → nom ») sont restés hors du dépôt (captures) ; le rapport est recopié dans la PR.

## Corrigé (banc `scripts/bancs/chasse-defauts.cjs`, rouge sur origin/main)
- **F1** Favoris pas lus : plus de « 0 favori · 0 à écrire » à côté de « Favoris pas lus » (§5) — `src/favorisPilote/Centre.jsx`.
- **V1** Aujourd'hui : la rangée qui ouvre Ventes dit « À envoyer », le mot du groupe qu'elle ouvre (`v4.aj.expedier`).
- **P1** Prix du marché : les milliers séparés (`eur2`, `toLocaleString` de la langue) — `src/ecrans/PrixMarche.jsx`.
- **A1** Connexions de l'extension : apostrophes typographiques « ’ » (`src/i18n/langues/fr/connexions.js`).
- **L1** Rangée des sites : la pilule Vinted ALLUMÉE dessinait un rectangle plein « ▮ 30 » au lieu du V. Cause : une règle de
  la couche `vrm-v3` (`src/natif/visuel/inventaire.css`) peignait `background: currentColor !important` sur `.n-logo-site`
  — le réglage des anciens logos-masques ; la marque est aujourd'hui un dessin SVG (`MarqueSite`), le fond couvrait la boîte
  entière (la couche `vrm-v3` passe avant `vrm-natif` pour les `!important`, d'où l'échec du garde-fou de marque-site.css).
  Désormais : boîte sans fond, le dessin prend l'encre de la pilule.

## Laissé en proposition (voir la PR)
Pop-up « Vendue sur Vinted » qui recouvre le titre de la fiche à 1512 ; rangée collée sans fond sous le titre de Ventes au
défilement ; deux retours sur Prix du marché ; « étagère »/« meuble » ; trois chemins « Mon compte » à 1512 ; place de la
recherche différente sur chaque écran ; « Terminées »/« Finalisés » ; avatars de Messages différents entre 390 et 1512.

## Suite (18 déc. soir, « fais tout bien » — branche `claude/chasse-defauts-suite-18dec`)
Banc : les parties M1 et S2–S6 de `scripts/bancs/chasse-defauts.cjs` (rouges sur origin/main 7fafad314d, vertes après).
- **M1 le même mot** : « à expédier » ne s'écrit plus nulle part (eBay : tuile, bande, « N colis/commandes à … », Santé des
  données, Stock « Vendu, à … », loupe Vestiaire, scanner) — « à envoyer », le mot de Ventes ; l'état d'une vente dans la loupe
  (`Loupe.jsx`), la recherche (`PanneauRecherche.jsx`) et le scanner passe par `motEtatVente` (« À envoyer », « En route »).
  `etapeVente` garde ses étiquettes internes (audits) ; `vt.expedier` reste « À expédier » : c'est l'ancien mot que la mutation
  d'`audit-statut-commandes` remet dans la liste native (non rendu). Stock vide : « Aucun meuble · Créer un meuble » (5 langues),
  le mot de l'ordinateur et de « Mes meubles » (banc `bugs-iphone-10dec` B12 suit le nouveau mot).
- **S2** la ligne « Ventes en cours de lecture » (comptes VINTED) se tait sur l'écran d'un autre site (Ventes · eBay, Leboncoin,
  Vestiaire ; Achats, Messages idem) : elle doublait le « pas encore lu » du site (`App.jsx`, montage d'`EtatLecture`).
- **S3** Aujourd'hui à l'ordinateur : l'île « Mis à jour à hh:mm » se tait dès que l'en-tête est monté (`.n-tb-lu`), avant sa
  première heure (`VeilleTempsReel.jsx`) — avant : les deux heures côte à côte.
- **S4** Paramètres à l'ordinateur : la carte du compte choisie se voit choisie (surface 2) — « Mon compte » à droite est SON détail.
- **S5** Automatismes au téléphone : la rangée « ouvre + interrupteur à part » prend le retrait de 14 px des autres (`complements.css`).
- **S6** Prix du marché : « XT-6 », « Gel-Kayano »… (`NOMS_MODELES`) ; un seul bord à gauche (carte sans marge, page à 22 px au
  téléphone comme le grand titre de la coque).

Pas touché : « Rien à envoyer » de Ventes · eBay quand eBay n'est pas lu (la règle du « lu » d'eBay est à mesurer d'abord) ; le
« ‹ Mes ventes » de Prix du marché (ce n'est pas un doublon du rond : il mène à Statistiques · Mes ventes, le rond à l'écran
d'avant) ; le pop-up « Vendue sur » (décision du 13 déc., à Julien) ; les chantiers des autres (statuts, statistiques, scanner…).
