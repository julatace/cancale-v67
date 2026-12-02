# 2 déc. — « B007 » = « B7 » (lot `claude/clenum-lettres`, extension 5.489.0)

Julien : « oui, fais tout bien ». Avant : `cleNum` rendait « 007 » = « 7 » pour un N° sans lettre, mais « B007 » et
« B7 » restaient deux identités (et une dizaine de copies locales le faisaient déjà, d'autres non : l'app n'était pas
d'accord avec elle-même).

## Mesure (lecture seule, vraie base, 2 déc.)
- Endroits de `main` qui portent un N° (`vinted_used_numeros`, `vinted_annonce_numeros`, `vinted_sale_overrides`,
  `vinted_buyprice_by_num`, `vinted_pairs_lost`, `vrm_lbc_liens`, `vinted_bord_links`, `vinted_offvinted_buys`,
  `vinted_garage_grid`, pointage) de tous les vendeurs, le garage 3D (`vrm_room`), et tout champ `numero` des autres
  lignes (hors bordereaux) : **0 numéro à lettres avec un zéro en tête**. Un balayage de toute valeur texte de la forme
  « lettres + 0 + chiffres » ne trouve que des identifiants qui ne sont pas des N° (sauvegardes, pseudos).
- Donc **0 doublon créé** par la règle, **rien à trancher** aujourd'hui.
- Demain, si « B07 » et « B7 » arrivent sur deux fiches : ils ont la même clé, donc `conflitsDeNumeros` les montre
  comme UN numéro porté deux fois et la règle des doublons de toujours (`doublonsAReattribuer` : « pas su » ne change
  rien, garage ou vente annulée ⇒ rien deviné, liste « à écrire sur tes cartons ») s'applique — aucun code neuf de
  réattribution (contrôle B de `audit-numeros-clenum`).

## La règle (une seule)
Majuscules, sans espace / tiret / point / souligné ; tout en chiffres ⇒ sans zéros en tête (« 007 » = « 7 ») ;
lettres + chiffres ⇒ les zéros en tête de la partie numérique retirés (`s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1')`) :
« B007 » = « b 07 » = « B-7 » = « B7 », « AB012 » = « AB12 », « B000 » = « B0 » ; « B », « B0 », « B07X » restent.

## Les copies suivies
- App : ~50 copies (`cleNum`, `cleNumero*`, `cleDefaut`, `cleN`, `cleNumStock`…) changées par un remplacement
  mécanique de la forme ancienne ; six copies qui n'ôtaient que les espaces ôtent aussi tirets et points.
- Extension 5.489.0 : `cleNum` et `cleNumero` du fond, `refVRMTexte` de `lbc.js`, la boucle des réglages ; les copies
  recopiées de l'app régénérées par `recopier-gardes-extension.cjs` (jamais à la main). Zips refaits.
- Serveur : `api/_lib/numerotation.js`, `rappels-perso.js`, `remises-main-propre.js`, `api/ebay.js`.
- Base : `supabase/migrations/052-cle-num-lettres.sql` **écrite, pas appliquée** (vérifiée par un SELECT en lecture
  seule). Facultative tant qu'aucun N° « B0… » n'existe : sans elle, les garde-fous SQL lisent « B07 » ≠ « B7 »
  (plus strict, jamais destructeur).

## Preuves
- `scripts/audit-numeros-clenum.cjs` : batterie écrite dans l'audit (B007, b 07, B7, 007, 7, B, AB012, 0, B0, B000,
  B07X…) sur la règle, sur TOUTES les copies trouvées par leur nom (50), sur le vrai `background.js` exécuté
  (`_fond-vm.cjs`), sur `lbc.js`, sur la copie SQL ; cliquet à zéro sur la forme ancienne. Rouge sur `origin/main`
  (5 rouges) ; `--prouve` : chaque mutation (règle, App, copie locale, recherches, fond, Leboncoin, serveur eBay, base)
  rougit. Deux mutations anciennes qui visaient `App.jsx` (texte parti dans `Comptabilite.jsx`) remises à jour.

## ÉTAT À LA REPRISE
Branche poussée, PR ouverte, **non fusionnée** (consigne : attendre « l'autre session a fini »). Gestes de Julien après
fusion : installer l'extension 5.489.0 ; appliquer la 052 (facultatif).
