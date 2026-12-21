# 19 déc. 2026 — Stock : « À ranger » = en ligne + fiches à poster

Branche `claude/stock-a-ranger-19dec`.

## La demande (Julien, mot pour mot)
« améliore le Stock, avec tous les articles à ranger, pour que tout soit parfait, que ça prenne en compte que les articles qui
sont en ligne, ou qui sont en fiche de préparation avant d'être postés ». Puis : « on doit avoir un vrai beau visuel et que ça
soit simple d'utilisation ».

## Ce qui était faux sur `main` (mesuré par le banc, base inventée)
Base : 50 annonces au même titre « Nike Dunk Low 42 » (40 rangées), 3 masquées par Vinted, 1 vendue encore en ligne,
fiches « En attente » (2 ouvertes, 1 retirée, 1 déjà rangée), une paire « remise » à la main, un retour, un N° d'archive B12.
- « À ranger » valait **14** au lieu de **12** : la paire remise et le retour (ni en ligne ni préparés) étaient comptés.
- Annonces pas lues (base en panne) : « À ranger » disait **4** (la remise, le retour, les fiches) — un nombre faux posé comme
  un vrai, au lieu de « — ».
- À l'ordinateur, la liste « À ranger » venait des lignes de l'étagère et le nombre du bouton d'une autre liste (`aRanger`) : les
  deux ne disaient pas la même chose.

## La règle (une seule, un seul propriétaire)
`src/stockARanger.js` — `regleARanger` (module pur), appelée par `src/ecrans/Stock.jsx` ; le téléphone (`StockV4`) et
l'ordinateur (`StockV2`) lisent `s.aRanger` / `s.aRangerInfo`, rien d'autre.
- Groupes : `enligne` (annonce actuelle, règle `<enligne-regle>`), `aposter` (`fichesAPoster`,
  src/etagereStatut.js — fiche « En attente » ou « Rangé à l'arrivée » ouverte, son N° porté par aucune annonce ni vente).
- Jamais : vente prouvée (`vrm_stock_vendus`), « à confirmer » (> 24 h), annonce masquée par Vinted (`is_hidden` : toujours chez
  lui, mais pas « en ligne » ; dite à part dans « ⋯ », décision DJ4 du 11 nov. — le banc `stock-annonces` l'exige), annonce sans N°, l'autre N° d'une même paire,
  article déjà dans une case (lui ou son autre N° par la photo EXACTE — `unParArticle`), retour ou remise ni en ligne ni préparé.
- Pas su : lecture des annonces pas faite ⇒ `n` null (« — » + « Annonces pas lues : nombre inconnu. ») ; une lecture qui
  manque ⇒ « au moins N », et les fiches « à poster » ne sont pas jugées (elles sont peut-être déjà postées là où on n'a
  pas lu) ; « au moins 0 » ne se dit jamais (⇒ « — »).
- Aucun N° n'est écrit, changé ni proposé (§5, règle du 11 déc.).

## L'écran
- Téléphone : sous « Articles · À ranger », deux groupes (titre 15/600 « En ligne · 10 », une ligne grise ≤ 8 mots), 3 articles
  puis « Voir les N autres » ; toucher un article lance « Ranger » sur LUI (« 1 sur 12 », puis « Posée en B7 » : 2 touchers) ;
  la règle sous « Pourquoi ? » (replié). Les meubles dessinés suivent.
- Ordinateur : les mêmes deux groupes (titre + ligne courte dans l'en-tête), « Ranger » au bout de chaque rangée, le bouton
  du haut dit toujours le nombre (« Ranger 12 »), « Pourquoi ? » en dessous.
- Textes : `src/i18n/langues/{fr,en,es,it,de}/stockARanger.js` ; « Quoi de neuf » : `stock-a-ranger`.

## Preuves
- `scripts/bancs/stock-a-ranger.cjs` (390 sombre/clair, 1512 clair/sombre, pas su) : **vert** sur la branche ;
  **11 rouges** sur `origin/main` (copie `git archive`, banc copié dedans) ; **11 rouges** par mutation (`if (f.remise) return
  'enligne'` remis dans `groupeARanger`).
- Audits mis à jour à la nouvelle décision : `audit-stock-etiquetage` (A1 : la règle `regleARanger`, mutation « remise » refusée),
  `audit-stock-juste` (D8 lit aussi src/stockARanger.js).

## Les quatre sites (19 déc., sa question : « ça marche aussi pour Leboncoin, eBay, Vestiaire ? »)
Oui : la règle lit `annoncesActuelles` (Vinted, Leboncoin, eBay, Vestiaire, même `<enligne-regle>`). Ajouté :
- chaque ligne « À ranger » porte la marque de SES sites (`SitesARanger`, `LogoSite` monochrome, `data-ar-sites`) ; une fiche
  à poster n'en a aucune ;
- ce qui n'est pas dans la liste est dit en UNE ligne : « À part : 1 sans N° · 2 masquées » (`ARangerApart`, les mêmes nombres
  que « ⋯ ») ;
- un nombre partiel s'écrit « 5+ » (comme « Articles 8+ » ; « au moins 5 » était coupé à 390 px).
Banc `stock-a-ranger` R6–R8 (base inventée à part) : Leboncoin seul (N°80, référence VRM-80), eBay seul (N°81, SKU VRM-81 porté
par sa fiche), Vestiaire seul (N°82, référence) ⇒ chacun à ranger avec sa marque ; N°42 sur Vinted ET Leboncoin ⇒ UNE ligne,
deux marques ; N°83 vendue sur eBay (preuve publiée `vrm_stock_vendus`) ⇒ absente ; une annonce Leboncoin à référence « carton
bleu » ⇒ « 1 sans N° », jamais rapprochée par le titre ; lecture Leboncoin refusée (500) ⇒ « 4+ », jamais 0 ni « — ».
Mutation (retirer `lbc: lecture.lbc` de l'appel à `annoncesActuelles`) ⇒ 13 rouges. ⚠️ Une annonce Leboncoin SANS aucune
référence ni lien n'est pas « à lui » (`lireLbcEnVente`) : elle n'est ni comptée ni dite — règle d'avant, inchangée.
⚠️ `stock-plateformes` a 4 rouges IDENTIQUES sur `origin/main` et sur la branche (N°61 Leboncoin) : antérieur, pas touché.

## Geste de Julien
Aucun.
