# Architecture multi-sites — l'article, ses annonces, ses chiffres (22 déc. 2026)

Julien (22 déc.) : « il faut une architecture parfaite » ; « dans une annonce on voit les vues et les statistiques, mais ça
peut différer d'une plateforme à l'autre » ; « on ne sait pas ce qui est posté uniquement sur eBay, uniquement sur Leboncoin ».
Ce document dit QUI possède chaque donnée. Les écrans (Annonces, Ventes, la fiche, les statistiques) le suivent ; les règles
vivent dans `src/articles/modele.js` (l'article) et `src/plateformes/presence.js` (sa présence et ses chiffres par site).

## 1. Le modèle

```
                 ┌──────────────────────────── ARTICLE (la paire physique) ───────────────────────────┐
                 │  N° de rangement · achat relié · prix d'achat · état physique · photos d'origine   │
                 │  prix mini · place · bénéfice (vente − achat − frais de LA vente)                  │
                 └───────────┬──────────────────────┬───────────────────────┬────────────────────────┘
                             │ identité (§5)        │                       │
                   ┌─────────▼────────┐   ┌─────────▼────────┐    ┌─────────▼────────┐
                   │ ANNONCE Vinted   │   │ ANNONCE eBay     │    │ ANNONCE Leboncoin│   … une par site ET par compte
                   │ compte, prix,    │   │ compte, prix,    │    │ compte, prix,    │
                   │ état, vues,      │   │ état, observa-   │    │ état, vues,      │
                   │ favoris, date,   │   │ teurs, offres,   │    │ favoris, date,   │
                   │ frais, lien      │   │ date, frais, lien│    │ messages, lien   │
                   └──────────────────┘   └──────────────────┘    └──────────────────┘
```

Deux annonces sont le même article **seulement par identité** : identifiant d'annonce Vinted, lien posé par SON toucher
(`vrm_lbc_liens`, `vrm_ebay_liens`, `vrm_vc_liens`), même N° lu par les règles (référence VRM, SKU `VRM-{n°}`). Jamais le
titre. `construireArticles` (src/articles/modele.js) fait l'union ; deux annonces du même site et du même compte sous un N°
restent deux articles (le seul rouge).

## 2. À qui appartient chaque donnée

| donnée | propriétaire | où elle se lit |
|---|---|---|
| N° de rangement | article | `a.numero` (fiche Vinted, sinon le N° de l'annonce du site) |
| achat relié, prix d'achat | article | `a.achat`, `a.achatRelie` (jamais deviné, §2.5) |
| état physique, taille, photos d'origine | article | `a.condition`, `a.taille`, `a.photo` |
| prix mini, seuil de refus | article | `a.prixMini`, `a.refuse` |
| bénéfice | article, calculé sur LA vente | `a.benefice` (une vente = une annonce) |
| prix affiché | **annonce** | `a.annonces[i].prix` — jamais additionné entre sites |
| état (en ligne, pause, vendue, retirée…) | **annonce** | `a.annonces[i].etat` |
| vues | **annonce** | `a.annonces[i].vues` (Vinted, Leboncoin ; eBay et Vestiaire ne les donnent pas dans leur liste) |
| intérêt (favoris / observateurs / j'aime) | **annonce** | `a.annonces[i].favoris` |
| offres, messages | **annonce** | `a.annonces[i].messages`, les offres de son site |
| date de mise en ligne | **annonce** | `a.annonces[i].depuis` |
| frais | **annonce** (de la vente) | la vente du site |
| lien | **annonce** | `a.annonces[i].url` |

## 3. Un vocabulaire VRM, le mot du site en petit

Chaque site nomme ses chiffres à sa façon. VRM les range sous UN mot, et rappelle le mot du site :

| VRM | Vinted | eBay | Leboncoin | Vestiaire |
|---|---|---|---|---|
| **Intérêt** | favoris | observateurs | favoris | j'aime |
| **Vues** | vues | — ce site ne le donne pas* | vues | — ce site ne le donne pas |
| **Messages** | (conversations) | (messages) | messages | — |

\* eBay donne le trafic par son API d'analyse (statistiques eBay, `src/ebay/stats/regles.js` de `claude/ebay-stats-22dec`) :
il n'est pas mélangé aux vues d'une liste. La table vit dans `CAPACITES_SITE` (src/plateformes/presence.js). Une donnée
qu'un site ne fournit pas s'écrit « — » avec « ce site ne le donne pas » ; une donnée qu'il fournit mais pas lue s'écrit « — »
avec « pas lu ». **Jamais 0.**

## 4. La fiche d'un article

```
 ┌────────────── commun ─────────────────────────────┐
 │ photos · titre · taille · N° · achat · prix mini  │
 │ bénéfice (sur la vente)                           │
 └───────────────────────────────────────────────────┘
 ┌── [logo Vinted] ───────────────┐ ┌── [logo eBay] ─────────────────┐
 │ Prix        85 €               │ │ Prix        89 €               │
 │ Vues        142                │ │ Vues        — ce site ne le…   │
 │ Intérêt     12  (favoris)      │ │ Intérêt     4  (observateurs)  │
 │ En ligne    9 j                │ │ En ligne    3 j                │
 │ État        En ligne           │ │ État        En ligne           │
 │ Ouvrir ›                       │ │ Ouvrir ›                       │
 └────────────────────────────────┘ └────────────────────────────────┘
 Tous sites : vues 142 (sur 1 site qui les donne) · intérêt 16 (2 sites sur 2)   — jamais un prix « tous sites »
```

Les rangées sont les mêmes, dans le même ordre, sur chaque site (`RANGEES_SITE`). Le total « tous sites » n'existe que pour
ce qui s'additionne (vues, intérêt), avec sa couverture ; le prix ne s'additionne jamais (`totalTousSites` refuse `prix`).

## 5. Les listes

- Une ligne = UN article, avec une pastille-logo par site où il est en ligne ou vendu ; vendu sur un site, il dit « retiré »
  ou « à retirer » sur les autres (règle « vendue ailleurs », `vrm_retirer_partout`).
- Plateforme choisie : les chiffres de la ligne sont ceux de CE site (prix, vues, intérêt de son annonce là-bas).
- « Tout » : le prix est celui de l'annonce de référence (la première en vente) ; vues et intérêt sont des totaux AVEC
  couverture (« 16 · 2/2 sites »).
- Le sélecteur de plateforme compte par article (un article sur deux sites compte pour chacun ; « Tout » le compte une fois).
- « Où sont mes articles » : la répartition exacte par combinaison de sites (`repartitionSites`) — « Seulement Vinted »,
  « Vinted + eBay », « Partout ». Un article sur deux sites n'est JAMAIS dans un « Seulement ». Un site pas relu (lecture de
  plus de 24 h, ou ratée) rend tous les compteurs « — » : on ne peut pas dire « seulement Vinted » sans savoir ce qu'il y a
  sur eBay.

## 6. Les statistiques

Même découpage : une statistique d'ANNONCE se lit par site (trafic eBay = `src/ebay/stats/regles.js`, vues Vinted =
la courbe de son annonce) ; une statistique d'ARTICLE (bénéfice, délai de vente) se lit sur la vente. Rien n'est recalculé
ici : une seule règle par notion (§5 de CLAUDE.md).

## 7. La vente

Une vente appartient à UNE annonce, donc à un site. L'article passe « vendu » ; ses autres annonces passent « à retirer »
(encore en ligne ailleurs) puis « retirée » (règle du 9 déc., `2026-12-09-retirer-partout.md`). Le bénéfice se calcule sur
la vente de ce site, avec SES frais.

## 8. Écarts trouvés dans le code (22 déc.) et ce qui a été fait

| écart | où | correction |
|---|---|---|
| E1 · eBay : `vues: nb(x.vues)` — les captures d'avant rangeaient les observateurs (`WatchCount`) sous `vues` | `src/articles/sources.js` `annoncesEbay` | intérêt = `observateursAnnonce(x)`, vues = `null` (eBay ne les donne pas dans sa liste) |
| E2 · la liste additionne `favoris` et `vues` de tous les sites sans dire la couverture, et sous un seul mot | `construireArticles` (`somme`) lu par les rangées | `chiffresLigne(article, site)` : CE site quand il est choisi, sinon total + couverture |
| E3 · la fiche titre « Favoris » (♡) pour chaque site, « — » sans dire si le site le donne | `src/natif/ecrans/Fiche.jsx` | mot du site en petit, « ce site ne le donne pas » (`CAPACITES_SITE`) |
| E4 · au téléphone, un article en ligne sur deux comptes est rangé sous les deux (deux lignes) | `src/natif/ecrans/annoncesComptes.js` | une ligne par article (sous le compte de sa 1re annonce dans l'ordre des sites), les logos de tous ses sites |
| E5 · aucun filtre « uniquement sur ce site », aucune répartition | — | `filtrerPresence`, `repartitionSites` |
| E6 · le tableau de l'ordinateur écrit les sites en texte (« Vinted · eBay ») | `Annonces.jsx` colonne `sites` | pastilles-logo `SitesArticle` |
| E7 · l'espace eBay recopie les listes Annonces et Ventes | `src/ecrans/EspaceEbay.jsx` | ses parties Annonces et Ventes ouvrent l'écran commun filtré sur eBay |

Contrôle : `node scripts/audit-architecture-sites.cjs --prouve` (une donnée de site manquante affichée 0, un prix additionné
entre sites, des vues d'eBay sous l'étiquette Vinted, un article sur deux sites compté dans « seulement » ⇒ rouge).
