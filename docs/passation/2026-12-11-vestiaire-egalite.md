# 11 déc. 2026 · Vestiaire Collective comme Vinted (ext. 5.610.0, branche `claude/vestiaire-egalite-11dec`)

Demande de Julien (11 déc.) : Vestiaire traité comme Vinted — N° sur les ventes et les annonces
(dans l'app ET sur les pages Vestiaire), tampon N° sur les bordereaux, N° repris du filigrane du
studio, prix mini et offres automatiques sous les mêmes gardes, et la liste de ce qui manque encore.

Base : `claude/vestiaire-tout-11dec` (PR #1989, pas encore fusionnée) + `claude/studio-photo-11dec`
(PR #1984, pas encore fusionnée), `main` amené par de vrais `git merge`.

## 1. Mesure de la vraie base (lecture seule, scalaires)

| ligne | ce qu'on y trouve |
|---|---|
| `vc_listings` | 5 annonces, 3 liens posés, capture du 28 nov. ; champs `boost, cleFavoris, cles, compte, favoris, misEnLigne, negos, photo, prix, ref, statut, titre, vuAt, vueDepuis` ; **une seule photo par annonce** (la couverture) ; `ref` non vide : 0 |
| `vc_ventes` | 4 ventes (`compte, productId, ref, bordereau…`) |
| `vc_offres` | 2 |
| `photo_marque_vc` | absente (aucune photo Vestiaire lue par la marque encore) |
| `main` (9 lignes) | `vrm_vc_numeros` : 6 N° posés ; offres auto Vestiaire allumées : 0 ; prix mini Vestiaire : 0 ; fiches du studio marquées : 0 |
| `vc_label_*` | 2 bordereaux |

Constat qui a coûté un défaut : la référence rangée par `vc-inject.js` (`refDe`) est **le numéro nu**
(« 12 »), pas « VRM-12 ». L'ancienne règle du fond (`numeroAnnonceVc`) exigeait « VRM- » et ne
reconnaissait donc JAMAIS une référence : le plancher d'une offre Vestiaire par la référence était
perdu. Corrigé (`/^(?:VRM-?)?([A-Z]{0,3}\d{1,6})$/i`), mutation `ref-forme-ancienne` dans l'audit.

## 2. Ce qui est fait sur cette branche

1. **N° repris du filigrane avant un N° neuf** — `numerosParFiligraneVc` (`src/numerosVestiaire.js`),
   branché dans `numeroterVestiaire` (App.jsx). Ordre : identité (N° déjà posé, référence, lien)
   d'abord, jamais touchée ; puis la marque `k…` lue sur la photo de couverture
   (`photo_marque_vc.marques`) ⇒ le N° de la fiche du studio ; puis N° neuf par `prochainLibre`.
   - photo pas encore lue, annonce de moins de 72 h et une fiche marquée ouverte créée avant ⇒ **on
     attend** (pas de N° neuf qui doublerait celui du carton) ;
   - lecture de `photo_marque_vc` ratée ⇒ on attend s'il y a des fiches marquées, sinon N° neuf ;
   - « pas de marque » lu (`sans`) ⇒ N° neuf ;
   - N° de la fiche déjà porté par une AUTRE annonce Vestiaire présente ⇒ conflit, rien posé ;
   - fiche retirée ⇒ son N° n'est jamais redonné. Aucun titre dans la règle.
2. **Plaque N° sur les pages Vestiaire** — `vc-infos.js` (nouveau, lecture seule) : sur chaque vignette
   d'un article à SON compte (compte de l'onglet), « N° 37 · mini 95 € » ; sur la page d'un article,
   une plaque fixe en bas à gauche. Le fond répond par `infosVcPage` (lit `vc_listings`, `vc_ventes`,
   `main` ; une lecture ratée ⇒ rien affiché, jamais un faux N°). Aucun clic, aucune requête vers
   Vestiaire. Capacité `vcnumpage` (5.610.0).
3. **Référence « 12 »** reconnue par le fond (voir §1).

Déjà présent avant (vérifié, pas refait) : N° dans l'app (Ventes, Annonces), tampon N° sur le
bordereau Vestiaire (`imprimerBordereauVc` → `annotateAndDownloadBordereau(..., {site:'vestiaire'})`),
numérotation par identité (`attribuerNumerosVc`), prix mini posé depuis Annonces
(`vrm_articles_sites['Vestiaire:{id}'].min`), accepter / refuser / contre-offre par la page (5.467,
5.472), offres auto Vestiaire (5.535, `src/offresAutoSites.js` : éteintes par défaut, accepter exige
le prix mini, délai au hasard 3–20 min, chaque offre une fois, garde du compte de l'onglet, pause
403/429, arrêt au captcha, plafond horaire), contre-offre bornée par le plancher sauf SA case +
confirmation (`GesteContreOffre`), baisse par règle Vestiaire, messages aux « j'aime » (5.562).
**Aucune nouvelle écriture chez Vestiaire** n'a été ajoutée : pas de nouvelle liste blanche.

## 3. Ce que Vinted a dans VRM et que Vestiaire n'a pas (inventaire)

| geste Vinted | Vestiaire | pourquoi |
|---|---|---|
| Republication (atelier « Republier ») | absent | Vestiaire modère chaque dépôt (délai, refus possibles) ; recréer une annonce n'y remonte rien de mesuré. Rien construit. |
| Modifier une annonce (« Éditer les annonces ») | absent | aucune requête d'écriture vue ni apprise sur Vestiaire pour la modification ; à apprendre de SON geste comme la suppression (5.539) avant toute promesse. |
| Masquer quand vendue ailleurs | absent | pas de « masquer » mesuré chez Vestiaire. Dans « Retirée partout », Vestiaire reste « à toi » (son geste). |
| Suppression automatique | **refusée** (§3) | irréversible ; la suppression apprise (5.539) reste sur SON toucher. |
| Filigrane sur TOUTES les photos | couverture seulement | `vc_listings` ne garde qu'une photo par annonce ; la marque n'est lue que sur elle. Une couverture changée sans filigrane ⇒ N° neuf (ou attente 72 h). |
| Codes de retrait / « à retirer » | sans objet côté vente | Vestiaire fournit son bordereau ; les achats Vestiaire ne sont pas lus comme ceux de Vinted. |
| Lecture des avis, santé du compte | absent | rien de mesuré sur les pages Vestiaire. |
| Compte restreint (bandeau) | absent | bandeau Vestiaire jamais vu. |

Limites honnêtes : la forme des pages Vestiaire pour la plaque (`a[href*=".shtml"]`, identifiant
`-{5 à 12 chiffres}.shtml`) vient des adresses déjà lues par l'extension, **pas d'une page réelle
regardée** ; si Vestiaire change ses liens, la plaque ne s'affiche pas (rien de faux). Les gestes
d'offre par la page exigent un clic appris une fois.

## 4. Preuves

- `scripts/audit-vestiaire-egalite.cjs` : 48 verts (règle, câblage App, vrai `background.js` par
  `_fond-vm.cjs`, `vc-infos.js` sans clic ni requête, offres jamais sous le mini, moteur éteint par
  défaut, tampon N°) ; sur `origin/main` : 19 rouges ; `--mutations` : 12 mutations, toutes tuées.
- `scripts/bancs/vestiaire-egalite.cjs` : 60 OK à 390 et 1512 px, clair et sombre (Annonces :
  N° 37 repris du filigrane, 12 par la référence, N° neufs distincts ; page Vestiaire inventée avec
  le vrai `vc-infos.js` et le vrai fond : plaques 37 et 41 · mini 95 €, rien pour l'autre vendeur,
  aucune requête vers Vestiaire). Captures regardées.
- Voisins verts : coherence, extension-zip, identite, moteur-offres, offres-auto-sites,
  vc-accepter-offre, numeros-vestiaire, traduction, quoi-de-neuf, vocabulaire-article,
  vestiaire-tout, garde-prix ; `npm run build`.

## 5. Geste de Julien

Installer l'extension **5.610.0** (remplacer le dossier, ⟳ dans chaque Chrome), ouvrir une page
Vestiaire de ses articles : la plaque N° doit apparaître. S'il publie depuis le studio, la couverture
porte le filigrane : le N° du carton est repris.
