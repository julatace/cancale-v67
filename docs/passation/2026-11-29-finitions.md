# 29 nov. — Finitions (lot `finitions-29`, branche `claude/finitions-29`)

Julien : « fais tout, il ne doit pas y avoir de bug ». Extension non touchée. Aucun calcul changé. Données inventées partout.

## 1. eBay · Retours et annulations en style natif

`src/ebayGestion.jsx` (`EbayRetours`) : les demandes ne sont plus des cartes bordées d'avant. Deux groupes natifs
(« Annulations », « Retours »), une `Rangee` par demande (ce qui est demandé, l'acheteur, le montant à rembourser, le
commentaire en note), les gestes en pied (`Bouton` teinte + texte), le motif d'un refus dans un champ natif. Mêmes gestes,
mêmes confirmations, mêmes `data-*` (`data-ebay-annulation`, `data-ebay-retour`, `data-geste`). Le groupe « Retours et
annulations » ne dessine plus de carte vide (un trait) quand les deux listes ont des demandes. Textes neufs par `tr()`
(`ss.ret.*`, 5 langues). CSS : `src/sites/site-soigne.css` (fin). Banc `ebay-apres-vente-ecran` vert.
Captures : `docs/design/avant-apres/finitions-ebay-retours-{avant,apres}.png`.

## 2. « Données · Voir le détail » (BilanSynchronisation) coupé

Le résumé (rangée flex 44–48 px) n'avait aucun `align-items` : texte collé au bord du haut, la carte paraissait rognée, et
le chevron (remis en `position: static` par une règle d'avant) suivait le texte. `src/bilanSynchronisation.css` (fin) :
texte centré, chevron au bord. Banc neuf `bilan-sync-bord` (B1 centré ±3 px et ≥ 6 px du bord) : rouge avant (écart 12,5 /
14,5 px, 0 px du bord), vert après, 390 et 1512, clair et sombre.
Captures : `docs/design/avant-apres/finitions-donnees-{avant,apres}.png`.

## 3. Les bancs rouges de main

| banc | avant | cause | après |
|---|---|---|---|
| `accessibilite-feuilles` | 11 ❌ | 2 défauts réels (vignettes des tampons : `aria-label` qui cachait le texte vu, WCAG 2.5.3) + attentes périmées : l'atelier Republier vit dans l'extension (20 nov.), Annonces natif (`data-eg-article`, `.n-ar-corps`, fiche = page poussée), retour de catégorie dans la barre (`data-n-retour-reglages`) | vert ; le texte du nom passe par une suite rognée `tampons.vignette.suite` (5 langues) |
| `natif-galerie` | 9 ❌ (ne se construisait plus) | esbuild ne résolvait pas `/brands/*.svg` (servis par public/) ; règles de source du 19 nov. | vert (258) + `--prouve` vert (33, dont 6 mutations de SOURCE) ; défauts réels corrigés : 4 couleurs en dur ⇒ jetons (`--n-bord-case`, `--n-ombre-pouce`, `--n-contour-vignette`, `--n-voile-touche`), « dégradé » plat de jetons.css ⇒ `none`, règles hors couche sorties dans `src/natif/natif-hors-couche.css` (importé en tête : même place dans la cascade), en-tête d'anciens.js, pastille d'onglet 10 ⇒ 10,5. Exceptions = LISTES CLOSES datées (`!important` contre les règles d'avant hors couche, dégradés du squelette et de la vignette, stockage par appareil) |
| `aujourdhui-moins-texte` M | rouge (passation 28 nov.) | déjà vert sur origin/main (lot `aujourdhui-leger`, #1494) : 130 ≤ 139 | vert, rien à faire |
| `natif-coque` K8b | 2 ❌ | tâche de style au retour sur un écran gardé (90 ms, 1 919 éléments) mesurée sur une machine à charge 30 ; l'écran gardé est DÉTACHÉ exprès (`src/ecransGardes.jsx` : `content-visibility` essayé et refusé le 8 nov.) | **laissé rouge** : vitesse, pas un bug ; à remesurer machine calme |
| `design-passe` | 5 225 « défauts » | jugeait l'échelle du « système » du 14 nov. (13·15·17, #6E6E73, fond Studio) | aligné sur NATIF.md §1 comme `boutons-inventaire` : 32 px à la souris, 400–700, 10,5…48 (+28 titre téléphone), encres = jetons RENDUS ; fiche native `[data-fiche-paire]` ; carte MFA retirée le 21 nov. ⇒ sans objet. **Reste 1 466 écarts RÉELS** dans les écrans d'avant (Paramètres à l'ordinateur 16/13,5 px et gris #484848/#B3BBB6, étiquettes 11,5 ⇒ 12 corrigées) : un lot à part |

## 4. Bancs périmés remis au vert

- `ebay-complet` : Annonces natif ⇒ « Vendre sur eBay » par l'écran du site ; `parametres` porte le colis par défaut
  (28 nov., `ebay-livraison`) ; ventes eBay dans Ventes natif ; guides dans À traiter. + étapes P et R (bugs ci-dessous).
- `ebay-comptes` : sélecteur dans l'écran eBay (section Offres), ventes par `data-toutes-*`, fiche de la vente, écran eBay
  par « Tout l'écran eBay ».
- `vestiaire` : la VRAIE forme des lectures (`in.(…)`, `or=(…)`, projections), un compte Vinted relié, la mesure dans l'écran
  Vestiaire, la boîte de messages unique, Achats › Vestiaire (21 nov. : « jamais lu » ne prend pas de place).
- `ebay-apres-vente-ecran` : Achats · eBay montre les achats sans repli (20 nov.).

## 5. Chasse aux bugs — trouvés, prouvés, corrigés

| # | bug | preuve (rouge avant ⇒ vert après) | correction |
|---|---|---|---|
| 1 | « Publier ailleurs › Préparer sur eBay » : la feuille se fermait sur Annonces, **rien ne s'ouvrait** (la demande n'était lue que par l'écran eBay, qu'Annonces natif ne monte plus) | `ebay-complet` P | `src/App.jsx` : une demande fraîche (< 60 s) eBay / Leboncoin / Vestiaire ouvre l'écran de son site |
| 2 | À l'ordinateur, **aucun chemin** vers l'écran eBay (Vendre sur eBay, brouillons, programmées) | `ebay-complet` D–G à 1512 | `AnnoncesTableau` : « Tout l'écran eBay » quand le tableau est filtré sur un site |
| 3 | Vendeur d'UN seul site (Vestiaire seul) : ni pastilles ni écran du site | `vestiaire` (mesure) | `Annonces.jsx` / `AnnoncesTableau` : le seul site présent a sa porte |
| 4 | Ventes › Toutes : toucher une vente **eBay, Leboncoin ou Vestiaire ne faisait rien** | banc neuf `ventes-toutes-toucher` (4 ❌ ⇒ 32 ✅), `ebay-comptes` | `VentesToutes` : SA fiche (compte, état, N°, Vendu · Pour toi = `montantRecuEbay` / prix / `montantRecuVc`, « Ouvrir la commande sur eBay », « La fiche de l'article ») |
| 5 | « Annonces » rogné de moitié à l'ordinateur (masque `0 -32px` de la barre collée peint sur le titre) | banc neuf `titre-pas-coupe` (pixels comparés) 2 ❌ ⇒ 36 ✅ | `src/design/studio-finition.css` |
| 6 | Cadre VIDE (bordure, 36 px) sous « À envoyer » quand une vente eBay est à envoyer | `ebay-complet` R | `Comptabilite.jsx` : la ligne eBay éteinte ne compte plus comme un geste |
| 7 | Carte « Impossible de charger ces données » en OVALE (rayon d'un contrôle, 999 px) | `vestiaire` (panne) | `styles-premium.css` : rayon de carte |
| 8 | Ventes · eBay (À traiter, Offres…) à 1512 : « Ventes » écrit deux fois, la date entre les deux | `ebay-apres-vente-ecran` 2 ⇒ 1 | `App.jsx` `titreDansCoque` : la coque pose le titre aux deux tailles |
| 9 | Messages : la liste des conversations Vestiaire ratée ⇒ Vestiaire dit « lu » et perd ses conversations (§5) | `vestiaire` (panne) | `FilsTous.jsx` : liste ratée ⇒ « pas su » |
| 10 | Vignettes des tampons : nom accessible ≠ texte vu (WCAG 2.5.3) | `accessibilite-feuilles` 4 ❌ | `TamponsBordereaux.jsx` |
| 11 | « Données · Voir le détail » collé au bord | `bilan-sync-bord` | §2 |
| 13 | Achats · « À vérifier avant le … » : la date limite (« ambre » = l'encre franche depuis le 23–24 nov., « pas d'orange ») ne se distinguait pas la NUIT (même encre que le titre, en 400) | `achats-plus-cd` L/M (nouveau contrôle) 2 ❌ ⇒ ✅ | `natif.css` : un sous-titre « à faire » est en GRAS (le « + le gras » des jetons) |
| 14 | La feuille de la cloche disait « N non lues » au total, un autre nombre que la pastille (§5) | `audit-pastilles-menu` F1–F5 (+ 2 mutations) | `journalNotifs.js` `repartitionNonLues` (la règle de la pastille) ; `CentreNotifs.jsx` : en tête le nombre de la pastille, dessous « Déjà comptées ailleurs : Messages N · Ventes N · Achats N · plus de 7 j N » ; la liste reste complète |
| 12 | Fiche d'un N° numéroté automatiquement (fiche sans titre) : « Sans titre » au-dessus de SON annonce Vinted | banc neuf `fiche-titre-annonce` 6 ❌ ⇒ 14 ✅ | `App.jsx` : le titre lu du dressing (`numData.stats[id].titre`), par identifiant |

Vus et **pas** des bugs : « code 100 000 » (le code de retrait groupé 3+3 pour la lecture, voulu) ; une vente eBay sans
prix dans les bancs (leurs commandes n'ont pas `priceSubtotal`, la vraie API l'a).

## 6. Audits

Tous les audits passés (`lancer-audits`, 898) : verts sauf `audit-facturx` (validateurs officiels absents ici, la CI les
installe). Mis à jour avec la décision : `audit-gestes-fluides` V2 (la vente Vinted ouvre toujours SA fiche ; les autres
sites ont maintenant la leur) ; `audit-boutons-natifs` connaît l'outil « Tout l'écran eBay » de la barre du tableau (même
dessin que « Publier un article » à côté).

Bancs neufs : `bilan-sync-bord`, `ventes-toutes-toucher`, `titre-pas-coupe` (pixels comparés dans la page), `fiche-titre-annonce`.

## 7. Reste

- `design-passe` : 1 466 écarts d'échelle réels dans les écrans d'avant (surtout Paramètres à l'ordinateur) — un lot.
- `natif-coque` K8b (vitesse de l'écran gardé) : à remesurer sur une machine calme.
- Messages dit « eBay : pas pu lire » quand le banc ne sert pas eBay : à vérifier sur un compte SANS eBay.
