# Revues design 1, 2, 4 et Samsung — REGARDÉES sur capture (24 déc. 2026, `claude/design-captures-24dec`)

Les revues du matin (`2026-12-24-revue-design-{1,2,4}.md`, banc `samsung-360`) n'avaient pas pu prendre de captures (machine
saturée). Branche partie de `claude/train-app-7-23dec`, vrais merges de revue-design-1, -2, -4, samsung-360, boutons-propres,
revue-design-3, onglet-actif (qui porte equipe-ecritures-libelles). Conflits : `scripts/bancs/README.md` (les deux lignes
gardées), `CLAUDE.md`, `src/nouveautes.js`, `src/nouveautesLangues.js` (les deux entrées gardées).

Méthode : build d'avant (`dist-avant`) → captures de chaque banc REGARDÉES → correction → preuve par injection de la règle dans la
page (même couche) puis par le serveur de développement (`BANC_URL`, vrai code) et le build d'après. Captures avant/après :
`docs/passation/captures-design-captures-24dec/` (données inventées seulement).

## Corrigé (vu avant, vu après)

| défaut vu | correction | capture |
|---|---|---|
| Ventes 1512 : « Date limite · 4 avant demain » sur une ligne (206 px) ⇒ tableau 39 px trop large, la colonne ⋯ collée recouvrait « Imprimer » (« Imprim ») | l'en-tête passe sur deux lignes à toute largeur (`src/natif/ventes-lisibles.css`) ; mesuré : tableau 1467 ≤ cadre 1468 | `ventes-1512-avant-apres.png` |
| Ventes, anneau d'une date ESTIMÉE : « ≈6j » touchait les pointillés des deux côtés | estimée resserrée dans le cercle (`src/natif/anneau-grand.css`) | `anneau-estime-avant-apres.png` |
| Ventes et Annonces 1512 : « À l’instant » flottait seul, 100 px avant le ⟳ | collé à sa droite (`src/natif/tableau.css`) | `annonces-1512-avant-apres.png` |
| Ventes, détail ouvert : « Prix » et « Transporteur » collés (4 px), « 40,00 € » sur le logo, « Achat ↕ N° ↕ » idem | 14 / 10 px avant ces colonnes ; le tableau tient (818 = 818) | `ventes-detail-1512-avant-apres.png` |
| Annonces : « • Lecture seule » écrit sur chaque compte | le cadenas seul (nom et raison au survol / lecteur d’écran), comme Messages (`AnnoncesTableau.jsx`) | `annonces-1512-avant-apres.png` |
| Stock hors connexion (revue 2, prop. 3) : trois phrases dans la carte | une ligne d’état + « N° et publication : au retour du réseau. » (5 langues) ; le conseil et « plus d’un jour » sous « Pourquoi ? » ; `stock-hors-reseau` C reste vert | `stock-hors-connexion-390-avant-apres.png` |
| Compta (revue 2, prop. 4) : « supprimer » en inline-flex à la main, marge −10 px | `.sb-rond` (44 px) | pas de capture (banc `compta-abonnements` muet sur cette machine) |
| Aujourd’hui sur Samsung 360 : « Reçu · mois » coupé en « 1 794 ¢ » | la réserve de 30 px du crayon allait à la 3ᵉ case du DOM (« Reçu », remise en 2ᵉ par `order`) : elle va à la case montrée en dernier (`src/design/verre-journee.css`) | `aujourdhui-samsung-360-chiffres-avant-apres.png` |
| Ventes au téléphone : « À envoyer · 32 » sur trois lignes, « Scan / ner » tassé sous « 27 dates limites à vérifier » | l’enveloppe `.n-bouton-bloc` du bouton ne se tasse plus, le nombre à vérifier passe sous « À envoyer » (`src/scanner/bouton-scanner-colis.css`) | `ventes-390-scanner-avant-apres.png` |
| Espace de site : « Aller à Leboncoin » rayon 8 entre ‹ et ⋯ ronds (boutons-parfaits B3) | capsule (`src/navigation/espaces.css`) | — (aucune base de banc à deux sites montrée ici) |
| Robot `chaque-bouton` : « focus-invisible » sur presque chaque bouton | faux : il pressait Shift, or `src/natif/saisie.js` n’allume les anneaux qu’à une touche de navigation ; avec Tab, « Chercher » a 2 px d’encre ; le fautif d’AUTOTEST (`cb-test anneau`) est toujours attrapé | — |
| Banc `revue-design-1` : « paires » n’ouvrait aucun écran (resté sur Aujourd’hui) | `ECRANS` par défaut `journee,annonces,ventes` | — |

## Admis (avec raison)

- « Aucun bordereau à imprimer » en bouton gris (revue 1) : déjà dit comme un état depuis le 23 déc. (`.n-v4-plein.is-etat`, transparent, gris).
- Pastille « ○ 0 » / « ● 1 » à côté du logo (revue 1) : c’est le voyant de l’extension voulu par Julien le 20 déc. (diode + nombre de navigateurs allumés, la phrase dans la bulle et le nom accessible).
- Revue 4 : « Réglages » 66/44 px et samsung D3 « Voir » coupé = la ligne de fraîcheur posée en 1×1 pour le lecteur d’écran (`.vrm-fraicheur-hote` absolu, 1 px) : invisible, rien à corriger (essai retiré).
- Revue 4 : barre 3 → 4 onglets au chargement : pas reproduite sur 4 vues (la barre attend `sites`, `data-barre-attente`) ; transitoire du banc (écritures en `[]`).
- Revue 4 : « Automatisations » doublé / « Offres acceptées seules » deux fois : vu une fois dans le banc, pas reproduit en sonde (une seule place, Prix et offres).
- Revue 4 : erreurs de double vérification « en rouge » : `C.danger` est déjà l’encre (#19222C / #F1F4F2) dans le thème minéral.
- Samsung C1 vues de Messages 34 px : la tuile dessinée fait 34 px, sa cible 44 px par `::after` (messages-clair.css, 23 déc.) ; le banc ne compte pas `::after` (revue-design-4 le compte).
- Samsung D3 « 30 colis à envoyer » : `.vrm-lu-seulement` (lecteur d’écran seul).
- Samsung R1 avec la barre du bas (suite défilée) : la barre fixe passe au-dessus de la liste, voulu.

## Repris le 24 déc. au soir (branche `claude/design-restes-24dec`)

| défaut admis | cause | correction |
|---|---|---|
| Achats : deux choix de compte + un segment seul | la feuille « ⋯ » portait un 2e « Tous les comptes » (`SelecteurCompte`, le compte Vinted des AUTRES écrans : Achats ne le lisait pas), le tableau un filtre « Compte » à lui, la rangée une pilule « V 53 » qui ne choisissait rien | UN choix : la rangée Plateformes · Comptes (`FiltreAchats`, la forme de Ventes), « Tous les comptes » dedans ; pilule d'un seul site tue (`seulCache`) ; dans l'espace d'un site, seuls SES comptes (Vinted : + Kops, V-Tools) |
| Ventes au téléphone : « Imprimer » sur le contour | `right: 0` = le bord de la carte (touche 310→374) | `right: 12px` = la marge de la rangée (bord du prix) ; le texte s'arrête toujours 4 px avant (`src/natif/v3.css`) |
| Colonne : barre « appareil photo » vide | deux règles du même jour : `natif.css` (sous 961 px de haut : carré 44, texte caché) et `ordi-sobre.css` (sa ligne à 100 %, `!important`) ⇒ 216 px vides | la règle qui cachait est retirée : « Créer une nouvelle annonce » dit son nom sur sa ligne (13 px, une ligne) ; fonction gardée (Julien, 23 déc. : « je vois pas où est l'endroit pour publier ») |
| (en passant) « ‹ Vinted » de la colonne : nom accessible sans « Vinted » (axe 2.5.3) | `aria-label` « Retour à Ma journée » | « Vinted — Retour à Ma journée » |

## Bancs lancés

`revue-design-1` (plein, vide ; 390/1512 ; clair/sombre ; FICHE) · `_revue-2-captures` (achats, argent, stock ; plein, gratuit) ·
`revue-design-4` (tel, tel-sombre, ordi, ordi-sombre ; E = avertissements « Service Worker » de Playwright seulement) ·
`samsung-360 SUITE=2` (12 verts / 14 rouges avant, tous lus ; `MUTATION=cible` rouge, `MUTATION=debord` rouge) ·
`chaque-bouton AUTOTEST=1` (vert) puis 6 racines tel + ordi-sombre (coupé à 50 min, machine chargée : relevés ci-dessus) ·
`boutons-parfaits` sur le build d’après (390 clair lu : défauts ci-dessus ; la suite coupée, machine chargée) ·
`stock-hors-reseau` avant/après (mêmes 3 rouges d’avant : photos hors réseau, « ambre » retiré le 23 nov.).
Audits verts : traduction, quoi-de-neuf, boutons, couleurs-anciens-écrans, stock-hors-ligne, pluriels-stock-argent, article-pas-paire, style-vintex.
