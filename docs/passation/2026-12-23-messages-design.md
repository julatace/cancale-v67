# 23 déc. — Messages, un écran plus clair (agent messages-design)

Julien (23 déc.) : « les messages, c'est pas ouf, il faut un écran plus clair ». Branche `claude/messages-design-23dec`
(depuis `claude/messages-complet-23dec` + vrai merge de `claude/design-partout-23dec`). Le DESSIN seul : aucune règle d'envoi,
de suggestion, de photo, de porte `peutAgir` ni de plafond n'est touchée.

## Ce qui change
| fichier | quoi |
|---|---|
| `src/messages/messages-clair.css` (nouveau, importé par `FilsTous.jsx`) | la liste : pastille du site sur le coin de la personne, le compte en texte gris (plus de capsule), l'offre en attente en étiquette AMBRE, « à répondre » discret, rangée ~72 px au téléphone (avatar 48, article 48, trois lignes serrées), vues « Toutes · À répondre · Offres · Non lues » en tuiles de 34 px (cible 44) COLLÉES en haut pendant le défilement, la choisie à l'encre (une couche `vrm-mouvement`, limitée à `[data-msg-clair] .vg-ms-vues` : 8 `:root` de couches suivantes la battaient), états vides centrés |
| `src/messages/messages-clair-conv.css` (nouveau, chargé avec la conversation par `chargerCssConversationV4`) | bulles nettes (les siennes à l'ENCRE à droite, l'acheteur à la surface à gauche, ≤ 78–80 %), queue sur la dernière bulle d'une suite, heure GROUPÉE (seulement sur la dernière bulle d'une suite), jour centré ; l'offre en carte (bord ambre, montant 28/700, Refuser · Accepter sur une rangée, Contre-offre dessous ; les enfants du fil ne se tassent plus — la carte `overflow: hidden` rognait ses gestes) ; pied serré (réponse proposée en encart de deux lignes, puces qui défilent, champ 44) ; article en tête compact |
| `src/messages/v4Messages.js` | `AvecCssConversationV4` pose `--vrm-vv-h` / `--vrm-vv-y` (visualViewport) tant qu'une conversation est montée : au téléphone le panneau suit la zone visible, le clavier de l'iPhone ne masque plus le champ |
| `src/ecrans/FilsTous.jsx` | `data-msg-clair`, `data-fils-site-impose` ; la pastille du site (`data-fil-site-pastille`) ; la vignette de l'article prend la photo que la BOÎTE de Vinted donne pour CETTE conversation (`item_photos`) quand la paire n'est pas reliée — affichage seul, jamais une identité (N°, relier : inchangés) ; état vide par site imposé (`mclair.videEbay` / `mclair.videVinted`) et « Voir toutes les conversations » sous une vue vide |
| `src/ecrans/Comptabilite.jsx` | marques `data-conv-article`, `data-conv-titre`, `data-conv-prix`, `data-conv-offre-carte` (aucune logique) |
| `src/natif/Page.jsx`, `src/natif/v4.css` | 3ᵉ palier du titre de barre (19 px, ronds serrés à 0 d'écart, chacun 44 px) : « Annonc… » à 375 px avec cinq ronds n'est plus coupé |
| `src/i18n/langues/*/messages.js` | `mclair.*` (5 langues) |
| `src/nouveautes.js`, `src/nouveautesLangues.js` | « Messages plus clairs » (cible `[data-fil-site-pastille]`) |

## Banc
`scripts/bancs/messages-design.cjs` (base INVENTÉE à la forme réelle : `harvest_{uid}_inbox/_conv_/_listings`, deux comptes, une
offre en attente, pseudo et aperçu très longs ; photos de baskets dessinées) — 390 tactile et 1512, clair et sombre :
L1–L8 (liste), C1–C5 (conversation, clavier simulé), O1 (deux volets), T (aucun titre coupé à 375/390 sur les 5 écrans).
Rouge sur la base d'avant (9 rouges à 390 clair : rangées 91 px, 1re rangée à 323 px, titre « Annonces » coupé à 375…), vert après.
`SHOTS=<dossier>` écrit les captures ; `PROBE=` / `PROBE_LISTE=` évaluent une expression dans la page (diagnostic).

## Reste / à trancher
- La recherche au téléphone reste derrière la loupe de la barre (maquette v4 du 9 déc. validée) ; elle se colle avec les vues quand
  elle est ouverte. Le filtre Site + Compte reste dans la feuille « ⋯ » au téléphone (collé en haut du volet à l'ordinateur).
- Les bulles « moi » passent à l'encre (la maquette v4 du 9 déc. les mettait à la surface 2, presque comme celles de l'acheteur) :
  à confirmer par Julien sur capture.
