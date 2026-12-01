# 1er déc. 2026 — Paramètres « pro » (branche `claude/parametres-pro`)

Julien : « pas clair, ça fait trop jeu vidéo, les icônes ne sont pas les mêmes que dans l'onglet à gauche, quand on
descend c'est le côté gauche qui descend pas celui de droite, on ne comprend pas à quoi servent les boutons, Compte eBay
c'est moche. Tout doit être beaucoup mieux, beaucoup plus intuitif. » Puis : appareils avec logos, photos des comptes,
streaming dans Paramètres, flou complet.

## Ce qui a changé

| sujet | avant | après | où |
|---|---|---|---|
| Ordinateur | tout déplié en mosaïque de cartes, sommaire collant qui partait avec la page | DEUX volets de la hauteur de la fenêtre (comme les Réglages du Mac) : à gauche titre, recherche, sections ; à droite UNE section, qui défile seule ; un panneau s'ouvre DANS le volet droit (« ‹ Section ») | `bureauPro()` dans `src/ecrans/Reglages.jsx` ; CSS `src/natif/ecrans/parametres-visuel.css` (couche `vrm-vintex`) |
| Téléphone | 9 tuiles + carte | liste des Réglages d'iPhone (icône, nom, valeur, chevron), « Mon compte » en tête | même fichier, branche `etroit` |
| Icônes | médaillons teintés en dégradé (24 nov.) | l'icône de la barre latérale, au trait, sans fond : Ventes = `bag`, Stock = `home`, Argent = `euro`, comptes = `users`, Automatismes = `spark`, Sécurité des comptes = `shield`, des données = `lock` ; « Mon compte » = la photo du compte | `src/parametres/categories.js` |
| Phrases | 52 phrases de plus de 8 mots | toutes ≤ 8 mots (fr ; en/es/it/de raccourcies aussi) | `src/i18n/langues/*` |
| État des connexions | blocs de texte | « Tes appareils » : logo du navigateur + médaille du système, « Connecté · il y a 3 min » / « Éteint depuis 2 j », le dernier connecté d'abord ; « Dernières lectures » ; le reste replié sous « Détails pour l'assistance » | `src/connexions/Appareils.jsx` (logos SVG au trait, génériques, à l'encre : jamais l'image d'une marque ni ses couleurs) |
| Mes comptes | une rangée de texte par compte | la photo de profil Vinted (`harvest_{uid}_profile`, mesuré : 7 profils sur 18 en ont une), sinon les initiales sur un disque neutre ; Leboncoin, Vestiaire, eBay n'ont AUCUNE photo dans les données (mesuré) ⇒ initiales | `src/comptesPhotos.jsx`, `src/aDistance/EcranADistance.jsx` |
| Streaming | 3 interrupteurs dans Apparence + Présentation/Stream en bas à gauche de la coque | UNE rangée « Streaming et vidéos · Oui/Non » : la question (= `bouton` du programme synchronisé), puis si oui : cacher maintenant, présentation, ce que je cache (montants, acheteurs, adresses/e-mails, codes, son nom et ses comptes, SIRET/IBAN, photos d'étiquettes), photos, mots et aperçu repliés. Les boutons Stream et Présentation de la coque n'existent que si « oui » (ou s'ils sont allumés, pour les éteindre) | `ReglagesStream`, `src/App.jsx` (outils de la barre latérale, Menu du téléphone) |
| eBay | cadre gris, bilan de lecture en tête, deux liens nus en bas | sans cadre ; « Données et argent » en liste groupée (une rangée par repli) avec le bilan de lecture | `src/App.jsx` (`ebayCompteReglage`), `src/ecrans/Ebay.jsx`, `src/sites/site-soigne.css` |
| Flou | la vignette d'un bordereau (`ImpressionSimple`) n'était pas marquée | `data-stream-image="bordereau"` | `src/ImpressionSimple.jsx` |

Anciens liens : `?tab=settings&reglage=presentation` et `stream-on` ouvrent « Streaming et vidéos » (`ALIAS_LIENS`).

## Preuves

- `scripts/bancs/parametres-pro.cjs` (V volets, I icônes, P phrases, A appareils, S stream) : rouge sur origin/main,
  vert après ; `MUTATION=1` remet la colonne en défilement avec la page (V rougit).
- `scripts/bancs/stream-partout.cjs` : mode stream allumé, chaque écran de `ONGLETS_LIENS` (390 clair, 1512 sombre)
  et les principaux (390 sombre, 1512 clair) : aucun montant, e-mail, pseudo, nom, SIRET, code, adresse lisible dans
  le texte, les attributs affichés, les champs ; aucun QR, bordereau, toile ni cadre sans flou. `MUTATION=1` démarque
  les codes de retrait.
- Bancs mis à la nouvelle règle : `visuel-argent` (plus de médaillon), `ecrans-verre-2` (liste, plus de tuiles),
  `parametres-refonte` (une section à la fois à l'ordinateur).

## Reste / à décider

- « Mes comptes » est aussi une entrée du Menu (groupe Aide) : à retirer pour n'avoir qu'UN endroit, une fois
  `claude/nav-favoris` fusionnée (elle touche la ligne voisine).
- Leboncoin, Vestiaire, eBay : la photo de profil n'est pas captée ; à capter par l'extension (autre agent) pour l'afficher.
