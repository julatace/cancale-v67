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
