# 1er déc. 2026 — « Achetés, pas en ligne » : un nombre vrai

Julien (capture de vrm.center, écran Achats, ordinateur) : « regarde ici rien de bon tu dois tout corriger cela n'a
aucun sens ». La carte disait « 2 001 à confirmer » ; sa feuille listait des dizaines de lignes
« Leboncoin ·536a jamais lu en entier », « Leboncoin ·285d pas relu depuis 8 j », « Vestiaire lu en partie »,
« 124 annonces en ligne pas reliées à un achat » ; derrière, « Mis à jour il y a 20 jours ».

## Mesuré (sa base, lecture seule, projections scalaires, 1er déc.)

| quoi | mesure |
|---|---|
| `lbc_listings.items` | 194 annonces ; 68 portent un `account`, sur **49 comptes** ; 1 seul a une lecture complète rangée (`lectures`) |
| les 48 autres comptes | 1 ou 2 annonces chacun, toutes vues le 19 sept. : annonces d'AUTRES vendeurs relevées en naviguant (déjà mesuré le 4 oct., `comptesLbcProuves`) |
| `lbc_accounts` | 3 entrées = **2 comptes** (l'un écrit deux fois, avec et sans `lbc-account:`) : un « particulier » lu il y a 8 j, un « pro » jamais lu |
| achats Vinted (`orders_purchased`) | 2 691 lignes : 1 999 finalisés (depuis août 2023), 641 remboursés, ~50 en cours |
| liens achat ↔ annonce/vente | **40 en tout** (37 fiches, 3 ventes) |
| ventes Vinted | 2 591 |
| « Mis à jour il y a 20 jours » | la lecture de « Mes commandes » (`harvestTs`, donc `capturedAt` — §4.3 respecté) la plus ancienne parmi les comptes qui ont un achat EN COURS : un compte lu le 11 nov. La date est vraie. |

## Causes

1. **Les « Leboncoin ·xxxx »** : `lireLbcPreuve` (Comptabilite.jsx) prenait pour SES comptes le champ `account` de
   CHAQUE annonce relevée — 48 comptes d'autres vendeurs, nommés par les 4 derniers caractères de leur identifiant,
   tous « jamais lus en entier ». Leurs annonces gonflaient aussi « annonces pas reliées ».
2. **« 2 001 à confirmer »** : la règle (`src/pasEnLigne.js`) tenait un achat Vinted sans lien pour « acheté, pas
   en ligne » tant qu'aucune annonce actuelle n'était reliée à lui. Elle ignorait les VENTES : ses 2 000 achats
   vendus depuis 2023 (ventes jamais reliées) restaient candidats pour toujours — « à confirmer » à cause du moindre
   manque de lecture, et « PROUVÉS pas en ligne » le jour où tout aurait été relu et relié. L'entrée d'Achats écrivait
   ce nombre de doutes.
3. **La feuille** : une ligne par compte et par manque, aucune phrase de geste.

## Correction

- `preuveLbcDe` (src/pasEnLigne.js, pure) : SES comptes = « Mes comptes » (`lbc_accounts`, les mêmes que
  `comptesLbcLies`) ∪ comptes d'une lecture complète ∪ comptes d'une de SES ventes ; un identifiant avec ou sans
  `lbc-account:` = un compte ; un compte écarté (`vrm_comptes_exclus`) n'est pas nommé ; seules SES annonces comptent
  dans « sans identité ». Le nom affiché est celui lu (`Leboncoin · {nom}`), jamais un bout d'identifiant.
- `ventesLibresDe` + `jugerPasEnLigne({ ventesLibres })` : une vente qui n'est reliée à aucun achat (annulées
  écartées) faite le jour de l'achat ou après PEUT être cet achat sans N° ⇒ « peut-être vendu » : ni compté ni « à
  confirmer » (`peutEtreVendus`). Ventes pas lues ⇒ aucun achat sans N° jugé (pas su ≠ oui). Les articles à N°
  (hors plateforme, stock importé) restent jugés par leur N°.
- `nombrePasEnLigne` : le nombre affiché est le PROUVÉ ; « au moins N » dès qu'un doute existe ; rien de prouvé avec
  un doute ⇒ « — » (jamais « au moins 0 »). Même règle pour la carte de Ma journée (« Au moins N articles… »).
- `manquePrincipal` : le manque en UNE ligne (« À relire en entier : Leboncoin (2 comptes), Vestiaire », sinon
  « N achats peut-être vendus (ventes pas reliées) »…). Les sources sont dédoublonnées (un compte = une ligne).
- La feuille : un nombre, une phrase, le manque en une ligne, « Relier mes annonces » quand relier lève le doute,
  la liste prouvée ; seuil, comptes un par un et articles à confirmer sous « Pourquoi ? ».
- Achats, « Mis à jour » : la note dit DE QUEL compte (« Statuts de {compte} lus il y a 20 jours : ouvre « Mes
  commandes » sur ce compte. »). Le chien de garde de fraîcheur (PR #1577) n'est pas dupliqué.

## Preuves

- `node scripts/audit-pas-en-ligne.cjs --prouve` : vert, 22/22 mutations rouges ; le même audit sur `origin/main`
  (git archive) : rouge (2 000 achats vendus « à confirmer », 48 comptes Leboncoin nommés, « 2 036 » sans « au moins »).
- Banc `scripts/bancs/pas-en-ligne.cjs` (390 tactile et 1512, clair et sombre) ; captures dans le scratchpad de la
  session (`achetes-pas-en-ligne/`).

## Limites

- Les ventes Leboncoin, eBay et Vestiaire ne sont pas encore passées comme « ventes libres » (seulement Vinted) :
  un achat Vinted vendu sur un autre site sans lien reste jugé par les annonces et lectures (le côté de la preuve
  « pas en ligne » qui était déjà là). Chez lui, la quasi-totalité des ventes est sur Vinted.
- Pour lui, aujourd'hui, presque tous ses achats Vinted sans N° sont « peut-être vendus » : la liste ne les rendra
  jugeables que s'il relie ses ventes à leurs achats. C'est vrai, pas un défaut d'affichage.
