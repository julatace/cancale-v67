# 15 déc. — Republier sur Leboncoin, Vestiaire et eBay (repub-sites, ext. 5.665.0)

Julien (15 déc.) : « La republication sur Leboncoin avec toutes les catégories, la republication sur Vestiaire
Collective, sur eBay, tout doit être absolument parfait. » Puis : « il faut TOUTES les catégories de chaque site,
pas seulement les chaussures, avec tous leurs attributs lus chez le site, jamais devinés, et tout doit pouvoir se
préparer aussi depuis l'extension. » §2.11 : mêmes informations, mêmes gestes sur chaque site.

## Ce qui a été mesuré d'abord (lecture seule, 15 déc.)

- **La grille de dépôt de Leboncoin** (ligne `lbc_catalogue` de la base, réponse captée de
  `api.leboncoin.fr/api/adsubmit/dynamic-deposit/config?…&category=<id>&ad_type=sell&account_type=private…`) :
  `definitions.items[]`, chaque question `ITEM_TYPE_QUESTION` avec `identifier`, `decoration.label`,
  `static_rules.mandatory` (présent ⇒ obligatoire), `answer_modelization.representation.codec_type`
  (`CODEC_TYPE_ATTRIBUTES` = un critère de l'annonce, clé `associated_key`) et `multiple_answers.choices[{label, identifier}]`.
  Les critères d'une annonce publiée sont `{key, value, value_label}` : `key` = `associated_key`, `value` = l'`identifier` du choix.
- `lbc_listings` ne porte ni catégorie ni critères : la copie relit la page de l'annonce (déjà le cas depuis 5.539).
- Le chemin « Vinted → Leboncoin » (`buildLbcData`) reste tel quel (voir « Ce qui reste »).

## Avant / après, par site

| | avant (origin/main, 5.661) | après (5.665.0) |
|---|---|---|
| **Leboncoin — catégories** | la copie recopiait texte, prix, photos, N° ; les critères hors chaussures (meuble, téléphone, console…) étaient demandés PENDANT le dépôt, l'annonce déjà supprimée | la grille de dépôt de **la catégorie de l'annonce** est relue chez Leboncoin (`lbcLecture(…,'grille', catégorie)`) AVANT toute suppression ; chaque critère obligatoire est rempli par l'**identifiant** lu sur l'annonce (sinon par le libellé exact s'il est unique) ; pas sûr ⇒ rien n'est supprimé, la question de Leboncoin avec SES options s'affiche dans le panneau (`lbcgrille`) |
| Leboncoin — grille illisible | — | code `grille-lecture`, rien supprimé, dit |
| Leboncoin — ordre | pas dit | celui où il a coché, dit dans la confirmation |
| Leboncoin — espacement | 15–40 s fixe | au choix : 15–40 s · 1–3 min · 5–10 min, toujours **au hasard**, jamais deux fois le même temps |
| Leboncoin — compteur | non | « 1 / 3 republiées » + heure de la prochaine |
| Leboncoin — lot coupé | relancé à la main annonce par annonce | « Coupé : N pas encore faites » + **Reprendre (N)** sur SON toucher, jamais tout seul |
| Leboncoin — dépôt | seuls les critères des chaussures étaient posés par l'extension | `ad.grille` posée par le libellé EXACT du champ (un seul champ, une seule option), sinon rien n'est publié (`grillePasPosee`) |
| **eBay — frais** | toute remise vérifiée « ok » cochée d'office, même payante | seules les remises qu'eBay dit **gratuites** (frais lus = 0) sont cochées ; avec frais ⇒ « Avec frais : à cocher toi-même. » |
| eBay — compteur | non | « 1 / 1 remises en vente » |
| eBay — rechargement | la feuille se fermait | la feuille « Remettre en vente » revient (`src/reprise/`, `ebay-relance`), rien n'est renvoyé |
| eBay — identité, prix, port | déjà : SKU `VRM-{n°}`, prix vu, jamais d'étiquette ni de « livraison gratuite » (`api/_lib/ebay-relance.js`) | inchangé |
| **Vestiaire** | pas de republication | **pas de republication** (voir ci-dessous) |

Le N° de rangement : la copie Leboncoin garde le N° de l'annonce (inchangé, `src/repriseNumero.js` par identité) ;
eBay `RelistFixedPriceItem` garde le SKU. La structure de fiche (`ficheRepubLbc`) reprend les noms de champs de
« Publier préparé » (#2107 : titre, description, categorie, marque, taille, etat, couleurs, prix) plus `attributs`.

## Ce qui reste impossible, et pourquoi

- **Vestiaire Collective** : il n'existe ni « remonter » ni route de recréation mesurée ; toute nouvelle annonce
  repasse la **revue de Vestiaire** (délai non publié, refus possible) et perd ses « j'aime » ; la suppression n'existe
  que comme geste APPRIS de sa propre suppression (`vcsupprime`). Une série « supprimer puis redéposer » risquerait
  des annonces retirées et pas revenues. Rien n'est construit (déjà dit `2026-11-23-plateformes-repub-favoris.md` §2.2,
  `2026-12-11-vestiaire-egalite.md`). Pour le faire : mesurer une route de dépôt Vestiaire complète ET savoir si une
  annonce refusée par la revue peut être rendue.
- **Leboncoin depuis la fiche Vinted** (`buildLbcData`) : les critères hors chaussures sont encore demandés pendant
  le dépôt (pas de suppression dans ce chemin, donc pas de perte). La grille est prête (`grilleDepotLbc`) pour l'y brancher.
- **Comptes Leboncoin pro** : la valeur `account_type` pro n'a pas été mesurée ; un compte pro garde l'ancien chemin.
- **eBay — espacement** : l'API officielle n'en demande pas ; les remises partent une à une, sur SON oui.

## Preuves

- `node scripts/audit-lbc-grille.cjs` : 37 verts ; `--prouve` : 10 mutations, toutes rouges ; sur l'extension
  d'origin/main : 19 rouges. Catégories jouées sur le VRAI background.js : 19 (meuble), 17 (téléphone),
  43 (console), 53 (chaussures). Fixture inventée de la forme mesurée : `scripts/_grille-lbc-fixture.cjs`.
- `node scripts/bancs/repub-lbc-panneau.cjs` : 60 verts (390 et 1512, clair et sombre) ; 16 rouges sur 5.661.
- `scripts/bancs/ebay-series.cjs` scénario **F** (frais, rechargement, compteur, clair et sombre).
- `audit-lbc-repub-seul` (28), `audit-lbc-republier` (26), coherence, extension-zip, fonctions-api, traduction,
  quoi-de-neuf, article-pas-paire, reprise-rechargement : verts.

## Geste de Julien

Installer l'extension **5.665.0**.
